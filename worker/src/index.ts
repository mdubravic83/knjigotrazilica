import Anthropic from "@anthropic-ai/sdk";
import { AiRefusal, makeClient, plan, summarize, type Audience, type Country, type Prefs, type Turn, type Usage } from "./ai";
import { CITY_LIBS, libraryLinks, searchAll, type Item } from "./sources";
import { sendWeekly } from "./report";

export interface Env {
  ANTHROPIC_API_KEY: string;
  OPENALEX_API_KEY?: string;
  ADMIN_KEY?: string; // potpisivanje sesija + izravan pristup /stats
  ADMIN_PASSWORD?: string; // lozinka za admin prijavu
  ADMIN_EMAIL?: string; // korisničko ime (email) za admin prijavu — tajna, ne u javnom repou
  RESEND_API_KEY?: string; // tjedni sažetak e-poštom (neobavezno)
  REPORT_FROM?: string; // pošiljatelj sažetka, npr. "LibrIQ <izvjestaj@libriq.eu>" (domena potvrđena u Resendu)
  MODEL: string;
  ALLOWED_ORIGINS: string; // zarezom odvojeno
  DAILY_LIMIT_PER_IP: string;
  DAILY_LIMIT_TOTAL: string;
  PRICE_IN_PER_MTOK: string; // USD
  PRICE_OUT_PER_MTOK: string; // USD
  USAGE: KVNamespace;
  BURST: RateLimit;
}

const MAX_QUESTION = 400;
const MAX_HISTORY = 3;
const RECENT_KEEP = 200;

// Dnevni zapis statistike (jedan KV ključ po danu → 1 zapis po pitanju; KV free tier = 1000 zapisa/dan).
export interface DayStats {
  n: number; // pitanja obrađena AI-jem (bez predmemorije)
  cached: number;
  in: number; // input tokeni
  out: number; // output tokeni
  recent: { t: string; q: string; dl: number; total: number; followup: boolean }[];
  src?: Record<string, { ok: number; err: number }>; // zdravlje izvora
}

const SESSION_DAYS = 30;
const MAX_LOGIN_FAILS = 10; // po IP-u dnevno

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function hmac(secret: string, msg: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function makeSession(env: Env) {
  const exp = Date.now() + SESSION_DAYS * 86400000;
  return `${exp}.${await hmac(env.ADMIN_KEY!, `admin:${exp}`)}`;
}

async function isAdmin(req: Request, env: Env) {
  if (!env.ADMIN_KEY) return false;
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return false;
  if (safeEqual(token, env.ADMIN_KEY)) return true;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return safeEqual(sig, await hmac(env.ADMIN_KEY, `admin:${exp}`));
}

async function handleLogin(req: Request, env: Env, h: Record<string, string>) {
  if (!env.ADMIN_PASSWORD || !env.ADMIN_KEY || !env.ADMIN_EMAIL) return json({ error: "Admin prijava nije podešena." }, 503, h);
  const ip = await ipHash(env, req);
  const { success } = await env.BURST.limit({ key: `login:${ip}` });
  if (!success) return json({ error: "Previše pokušaja. Pričekaj minutu." }, 429, h);
  const failKey = `loginfail:${today()}:${ip}`;
  const fails = Number((await env.USAGE.get(failKey)) ?? 0);
  if (fails >= MAX_LOGIN_FAILS) return json({ error: "Previše neuspjelih prijava danas. Pokušaj sutra." }, 429, h);
  let email = "";
  let password = "";
  try {
    const b = (await req.json()) as { email?: unknown; password?: unknown };
    email = String(b.email ?? "").trim().toLowerCase();
    password = String(b.password ?? "");
  } catch {
    /* prazno */
  }
  // Obje provjere uvijek se izvrše (bez kratkog spoja), a poruka ne otkriva što je bilo krivo.
  const emailOk = safeEqual(email, env.ADMIN_EMAIL.trim().toLowerCase());
  const passOk = safeEqual(password, env.ADMIN_PASSWORD);
  if (!(emailOk && passOk)) {
    await env.USAGE.put(failKey, String(fails + 1), { expirationTtl: 60 * 60 * 48 });
    return json({ error: "Pogrešan email ili lozinka." }, 401, h);
  }
  return json({ token: await makeSession(env), days: SESSION_DAYS }, 200, { ...h, "Cache-Control": "no-store" });
}

type Ui = "hr" | "en";
const L = (ui: Ui, hr: string, en: string) => (ui === "en" ? en : hr);

const today = () => new Date().toISOString().slice(0, 10);
const originOk = (origin: string | null, env: Env) =>
  !!origin && env.ALLOWED_ORIGINS.split(",").map((s) => s.trim()).includes(origin);

function cors(origin: string | null, env: Env): Record<string, string> {
  const allowed = env.ALLOWED_ORIGINS.split(",").map((s) => s.trim());
  return {
    "Access-Control-Allow-Origin": originOk(origin, env) ? origin! : allowed[0],
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function json(body: unknown, status: number, headers: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, "Content-Type": "application/json; charset=utf-8" },
  });
}

// IP adresa se nikad ne sprema: koristi se samo jednosmjerni sažetak s dnevnom soli,
// pa se ni iz brojača ne može doznati adresa niti povezati isti korisnik kroz dane.
async function ipHash(env: Env, req: Request): Promise<string> {
  const ip = req.headers.get("CF-Connecting-IP") ?? "unknown";
  const data = new TextEncoder().encode(`${ip}|${today()}|${env.ADMIN_KEY ?? "knjigotrazilica"}`);
  const d = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(d).slice(0, 16)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Limit po korisniku (KV, približno — dovoljno za zaštitu kredita).
async function checkIp(env: Env, ip: string, ui: Ui): Promise<string | null> {
  const key = `ip:${today()}:${ip}`;
  const n = Number((await env.USAGE.get(key)) ?? 0);
  if (n >= Number(env.DAILY_LIMIT_PER_IP)) return L(ui, "Potrošio si današnja pitanja. Pokušaj sutra ili koristi obične pretrage ispod.", "You have used up today's questions. Try again tomorrow or use the catalogue searches below.");
  await env.USAGE.put(key, String(n + 1), { expirationTtl: 60 * 60 * 48 });
  return null;
}

export async function readDay(env: Env, day: string): Promise<DayStats> {
  return ((await env.USAGE.get(`day:${day}`, "json")) as DayStats | null) ?? { n: 0, cached: 0, in: 0, out: 0, recent: [] };
}

async function recordDay(env: Env, mut: (d: DayStats) => void) {
  const day = today();
  const d = await readDay(env, day);
  mut(d);
  d.recent = d.recent.slice(-RECENT_KEEP);
  await env.USAGE.put(`day:${day}`, JSON.stringify(d), { expirationTtl: 60 * 60 * 24 * 120 });
}

function parseHistory(v: unknown): Turn[] {
  if (!Array.isArray(v)) return [];
  return v
    .slice(-MAX_HISTORY)
    .filter((t): t is Record<string, unknown> => !!t && typeof t === "object")
    .map((t) => ({
      q: String(t.q ?? "").slice(0, MAX_QUESTION),
      answer: String(t.answer ?? "").slice(0, 600),
      terms: Array.isArray(t.terms) ? t.terms.slice(0, 3).map((x) => String(x).slice(0, 80)) : [],
    }))
    .filter((t) => t.q);
}

function parsePrefs(v: unknown): Prefs {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const lang = ["hr", "en", "de"].includes(String(o.lang)) ? (o.lang as Prefs["lang"]) : "any";
  const kind = ["books", "articles", "audio"].includes(String(o.kind)) ? (o.kind as Prefs["kind"]) : "any";
  const p: Prefs = { lang, kind };
  // Napredni filteri: dodaju se samo kad su postavljeni (ključ predmemorije ostaje isti za obična pitanja).
  const author = typeof o.author === "string" ? o.author.replace(/\s+/g, " ").trim().slice(0, 80) : "";
  if (author.length >= 2) p.author = author;
  const year = (v: unknown) => {
    const n = Number(v);
    return Number.isInteger(n) && n >= 1000 && n <= 2100 ? n : undefined;
  };
  const yf = year(o.yearFrom), yt = year(o.yearTo);
  if (yf) p.yearFrom = yf;
  if (yt) p.yearTo = yt;
  if (p.yearFrom && p.yearTo && p.yearFrom > p.yearTo) [p.yearFrom, p.yearTo] = [p.yearTo, p.yearFrom];
  if (["hr", "ba", "rs", "me", "si", "mk", "world"].includes(String(o.country))) p.country = o.country as Country;
  if (["kids", "school", "academic"].includes(String(o.audience))) p.audience = o.audience as Audience;
  if (o.freeOnly === true) p.freeOnly = true;
  return p;
}

const LANG_CODES: Record<Exclude<Prefs["lang"], "any">, RegExp> = {
  hr: /^(hr|bs|sr|hrv|bos|srp|scr|croatian|bosnian|serbian)/i,
  en: /^(en|eng|english)/i,
  de: /^(de|ger|deu|german)/i,
};

async function handleStats(req: Request, env: Env, h: Record<string, string>) {
  if (!(await isAdmin(req, env))) return json({ error: "Prijava je istekla ili nije valjana." }, 401, h);

  const days: string[] = [];
  for (let i = 0; i < 31; i++) days.push(new Date(Date.now() - i * 86400000).toISOString().slice(0, 10));
  const docs = await Promise.all(days.map((d) => readDay(env, d)));
  const pin = Number(env.PRICE_IN_PER_MTOK);
  const pout = Number(env.PRICE_OUT_PER_MTOK);
  return json(
    {
      model: env.MODEL,
      limits: { perIp: Number(env.DAILY_LIMIT_PER_IP), total: Number(env.DAILY_LIMIT_TOTAL) },
      days: days
        .map((day, i) => ({
          day,
          questions: docs[i].n,
          cached: docs[i].cached,
          tokensIn: docs[i].in,
          tokensOut: docs[i].out,
          costUsd: (docs[i].in * pin + docs[i].out * pout) / 1e6,
          recent: i < 7 ? docs[i].recent.slice().reverse() : [],
          src: i < 7 ? docs[i].src ?? {} : {},
        }))
        .filter((d) => d.questions || d.cached),
    },
    200,
    { ...h, "Cache-Control": "no-store" },
  );
}

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url);
    const origin = req.headers.get("Origin");
    const h = cors(origin, env);

    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
    if (url.pathname === "/health") return json({ ok: true }, 200, h);
    if (url.pathname === "/stats" && req.method === "GET") return handleStats(req, env, h);
    if (url.pathname === "/admin/login" && req.method === "POST") {
      if (!originOk(origin, env)) return json({ error: "Nedozvoljeno podrijetlo zahtjeva" }, 403, h);
      return handleLogin(req, env, h);
    }
    if (url.pathname === "/admin/report" && req.method === "POST") {
      if (!(await isAdmin(req, env))) return json({ error: "Prijava je istekla ili nije valjana." }, 401, h);
      const r = await sendWeekly(env);
      return json(r, r.sent ? 200 : 400, { ...h, "Cache-Control": "no-store" });
    }
    if (url.pathname !== "/ask" || req.method !== "POST") return json({ error: "Nije pronađeno" }, 404, h);
    if (!originOk(origin, env)) return json({ error: "Nedozvoljeno podrijetlo zahtjeva" }, 403, h);

    let body: Record<string, unknown> = {};
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      /* prazno */
    }
    const ui: Ui = body.ui === "en" ? "en" : "hr";
    const city = typeof body.city === "string" && Object.hasOwn(CITY_LIBS, body.city) ? body.city : undefined;
    const question = typeof body.question === "string" ? body.question.trim() : "";
    if (question.length < 2) return json({ error: L(ui, "Upiši pitanje.", "Type a question.") }, 400, h);
    if (question.length > MAX_QUESTION)
      return json({ error: L(ui, `Pitanje je predugo (najviše ${MAX_QUESTION} znakova).`, `The question is too long (max ${MAX_QUESTION} characters).`) }, 400, h);
    const history = parseHistory(body.history);
    const prefs = parsePrefs(body.prefs);
    const noClarify = body.noClarify === true; // korisnik je odabrao "traži ovako"

    // Predmemorija 6 h: isto pitanje + isti kontekst + isti filteri.
    const norm = JSON.stringify(["v8", ui, noClarify, question.toLowerCase().replace(/\s+/g, " "), history.map((t) => t.q.toLowerCase()), prefs, city ?? ""]);
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(norm));
    const keyHex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
    const cacheKey = new Request(`https://cache.knjigotrazilica/ask/${keyHex}`);
    const cache = caches.default;
    const hit = await cache.match(cacheKey);
    if (hit) {
      ctx.waitUntil(recordDay(env, (d) => void d.cached++).catch(() => {}));
      return json({ ...((await hit.json()) as object), cached: true }, 200, h);
    }

    const ip = await ipHash(env, req);
    const { success } = await env.BURST.limit({ key: ip });
    if (!success) return json({ error: L(ui, "Previše pitanja zaredom. Pričekaj minutu.", "Too many questions in a row. Wait a minute.") }, 429, h);
    if ((await readDay(env, today())).n >= Number(env.DAILY_LIMIT_TOTAL)) {
      return json({ error: L(ui, "Dnevni limit pitanja za cijelu stranicu je potrošen. Pokušaj sutra.", "The daily question limit for the whole site has been reached. Try again tomorrow.") }, 429, h);
    }
    const ipMsg = await checkIp(env, ip, ui);
    if (ipMsg) return json({ error: ipMsg }, 429, h);

    const usage: Usage = { input: 0, output: 0 };
    try {
      const client = makeClient(env.ANTHROPIC_API_KEY);
      const p = await plan(client, env.MODEL, question, history, prefs, usage);
      // Engleski UI: odgovor uvijek na engleskom, bez obzira na jezik pitanja.
      if (ui === "en") p.reply_language = "en (English; write the whole answer and every reason in English)";
      // ZaKi katalozi blokiraju Cloudflare IP-jeve (429), pa stanje u knjižnicama ne čitamo uživo;
      // poveznice koriste upit prilagođen hrvatskim katalozima (hrvatski naslov prijevoda).
      // Nejasno pitanje: prvo pitaj korisnika (pretraga se ne radi, štedi vrijeme i izvore).
      if (p.clarify && !noClarify) {
        const payload = { understanding: p.understanding, clarify: p.clarify };
        ctx.waitUntil(cache.put(cacheKey, new Response(JSON.stringify(payload), { headers: { "Cache-Control": "max-age=21600" } })));
        ctx.waitUntil(
          recordDay(env, (d) => {
            d.n++;
            d.in += usage.input;
            d.out += usage.output;
            d.recent.push({ t: new Date().toISOString().slice(11, 16), q: question.slice(0, 200), dl: -1, total: 0, followup: history.length > 0 });
          }).catch(() => {}),
        );
        return json(payload, 200, h);
      }
      const Q = p.queries;
      const results = await searchAll(Q, { openAlexKey: env.OPENALEX_API_KEY, wants: p.wants });
      const libTerm = Q.hr_libraries[0];

      // Prednost: željeni jezik, zatim slobodna preuzimanja, pa posudba, pa katalog.
      const rank: Record<Item["access"], number> = { download: 0, read_online: 1, borrow: 2, catalog: 3 };
      const langRe = prefs.lang !== "any" ? LANG_CODES[prefs.lang] : null;
      const fold = (x: string) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").toLowerCase();
      const authorWords = prefs.author ? fold(prefs.author).split(/[^a-z0-9]+/).filter((w) => w.length > 2) : [];
      const byAuthor = (it: Item) => authorWords.length > 0 && authorWords.some((w) => fold(it.authors.join(" ")).includes(w));
      const score = (it: Item) =>
        rank[it.access] + (langRe && !(it.language && langRe.test(it.language)) ? 4 : 0) + (authorWords.length && !byAuthor(it) ? 3 : 0);
      const inYears = (it: Item) => !it.year || ((!prefs.yearFrom || it.year >= prefs.yearFrom) && (!prefs.yearTo || it.year <= prefs.yearTo));
      const freeOk = (it: Item) => !prefs.freeOnly || it.access === "download" || it.access === "read_online";
      const seen = new Set<string>();
      const items = results
        .flatMap((r) => r.items)
        .filter((it) => inYears(it) && freeOk(it))
        .filter((it) => {
          const k = `${it.title.toLowerCase().replace(/\W+/g, " ").trim()}|${it.year ?? ""}`;
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        })
        .sort((a, b) => score(a) - score(b))
        .slice(0, 40);

      const a = await summarize(client, env.MODEL, question, history, prefs, p, items, usage);
      const payload = {
        answer: a.answer,
        understanding: p.understanding,
        terms: [...new Set([...Q.international, ...Q.local, ...Q.scholarly])],
        libraryTerm: libTerm,
        libraryTerms: Q.hr_libraries,
        picks: a.picks.map((pk) => ({ ...items[pk.id], reason: pk.reason })),
        // Samo zapisi koje je AI ocijenio relevantnima (izvori vraćaju i nevezano, npr. Wikisource full-text).
        others: a.related.map((i) => items[i]).slice(0, 20),
        libraries: a.suggest_libraries || items.every((i) => i.access !== "download") ? libraryLinks({ hr: libTerm, regional: Q.regional_libraries[0], world: Q.worldcat }, city, prefs.country) : [],
        sources: results.map((r) => ({ source: r.source, count: r.items.length, error: r.error })),
      };
      ctx.waitUntil(
        cache.put(cacheKey, new Response(JSON.stringify(payload), { headers: { "Cache-Control": "max-age=21600" } })),
      );
      ctx.waitUntil(
        recordDay(env, (d) => {
          d.n++;
          d.in += usage.input;
          d.out += usage.output;
          // Bilježi se samo pitanje (bez IP-a) radi poboljšanja izvora.
          d.recent.push({
            t: new Date().toISOString().slice(11, 16),
            q: question.slice(0, 200),
            dl: items.filter((i) => i.access === "download").length,
            total: items.length,
            followup: history.length > 0,
          });
          d.src ??= {};
          for (const r of results) {
            const e = (d.src[r.source] ??= { ok: 0, err: 0 });
            if (r.error) e.err++;
            else e.ok++;
          }
        }).catch((e) => console.error("stats", e instanceof Error ? e.message : String(e))),
      );
      return json(payload, 200, h);
    } catch (err) {
      if (usage.input) ctx.waitUntil(recordDay(env, (d) => { d.in += usage.input; d.out += usage.output; }).catch(() => {}));
      if (err instanceof AiRefusal) return json({ error: L(ui, "Na ovo pitanje ne mogu odgovoriti.", "I can't answer this question.") }, 422, h);
      if (err instanceof Anthropic.RateLimitError) return json({ error: L(ui, "AI je trenutno preopterećen. Pokušaj za minutu.", "The AI is overloaded right now. Try again in a minute.") }, 503, h);
      if (err instanceof Anthropic.AuthenticationError) {
        console.error("Anthropic auth error");
        return json({ error: L(ui, "AI usluga nije ispravno podešena.", "The AI service is not configured correctly.") }, 500, h);
      }
      if (err instanceof Anthropic.APIError) {
        console.error("Anthropic API error", err.status);
        return json({ error: L(ui, "AI usluga trenutno ne radi.", "The AI service is not working right now.") }, 502, h);
      }
      console.error("Unexpected", err instanceof Error ? err.message : String(err));
      return json({ error: L(ui, "Nešto je pošlo po zlu.", "Something went wrong.") }, 500, h);
    }
  },

  // Tjedni sažetak (cron u wrangler.toml) — šalje se samo ako su RESEND_API_KEY i REPORT_FROM postavljeni.
  async scheduled(_ev: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(
      sendWeekly(env).then((r) => {
        if (!r.sent) console.log("weekly report skipped:", r.error);
      }),
    );
  },
} satisfies ExportedHandler<Env>;
