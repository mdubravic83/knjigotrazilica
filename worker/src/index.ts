import Anthropic from "@anthropic-ai/sdk";
import { AiRefusal, makeClient, plan, summarize, type Prefs, type Turn, type Usage } from "./ai";
import { libraryLinks, searchAll, type Item } from "./sources";

interface Env {
  ANTHROPIC_API_KEY: string;
  OPENALEX_API_KEY?: string;
  ADMIN_KEY?: string;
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
interface DayStats {
  n: number; // pitanja obrađena AI-jem (bez predmemorije)
  cached: number;
  in: number; // input tokeni
  out: number; // output tokeni
  recent: { t: string; q: string; dl: number; total: number; followup: boolean }[];
}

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

// Limit po IP-u (KV, približno — dovoljno za zaštitu kredita).
async function checkIp(env: Env, ip: string): Promise<string | null> {
  const key = `ip:${today()}:${ip}`;
  const n = Number((await env.USAGE.get(key)) ?? 0);
  if (n >= Number(env.DAILY_LIMIT_PER_IP)) return "Potrošio si današnja pitanja. Pokušaj sutra ili koristi obične pretrage ispod.";
  await env.USAGE.put(key, String(n + 1), { expirationTtl: 60 * 60 * 48 });
  return null;
}

async function readDay(env: Env, day: string): Promise<DayStats> {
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
  return { lang, kind };
}

const LANG_CODES: Record<Exclude<Prefs["lang"], "any">, RegExp> = {
  hr: /^(hr|bs|sr|hrv|bos|srp|scr|croatian|bosnian|serbian)/i,
  en: /^(en|eng|english)/i,
  de: /^(de|ger|deu|german)/i,
};

async function handleStats(req: Request, env: Env, h: Record<string, string>) {
  const auth = req.headers.get("Authorization") ?? "";
  const given = auth.replace(/^Bearer\s+/i, "");
  if (!env.ADMIN_KEY || given.length !== env.ADMIN_KEY.length) return json({ error: "Neispravan ključ" }, 401, h);
  let diff = 0;
  for (let i = 0; i < given.length; i++) diff |= given.charCodeAt(i) ^ env.ADMIN_KEY.charCodeAt(i);
  if (diff !== 0) return json({ error: "Neispravan ključ" }, 401, h);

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
    if (url.pathname !== "/ask" || req.method !== "POST") return json({ error: "Nije pronađeno" }, 404, h);
    if (!originOk(origin, env)) return json({ error: "Nedozvoljeno podrijetlo zahtjeva" }, 403, h);

    let body: Record<string, unknown> = {};
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      /* prazno */
    }
    const question = typeof body.question === "string" ? body.question.trim() : "";
    if (question.length < 2) return json({ error: "Upiši pitanje." }, 400, h);
    if (question.length > MAX_QUESTION) return json({ error: `Pitanje je predugo (najviše ${MAX_QUESTION} znakova).` }, 400, h);
    const history = parseHistory(body.history);
    const prefs = parsePrefs(body.prefs);

    // Predmemorija 6 h: isto pitanje + isti kontekst + isti filteri.
    const norm = JSON.stringify([question.toLowerCase().replace(/\s+/g, " "), history.map((t) => t.q.toLowerCase()), prefs]);
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(norm));
    const keyHex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
    const cacheKey = new Request(`https://cache.knjigotrazilica/ask/${keyHex}`);
    const cache = caches.default;
    const hit = await cache.match(cacheKey);
    if (hit) {
      ctx.waitUntil(recordDay(env, (d) => void d.cached++).catch(() => {}));
      return json({ ...((await hit.json()) as object), cached: true }, 200, h);
    }

    const ip = req.headers.get("CF-Connecting-IP") ?? "unknown";
    const { success } = await env.BURST.limit({ key: ip });
    if (!success) return json({ error: "Previše pitanja zaredom. Pričekaj minutu." }, 429, h);
    if ((await readDay(env, today())).n >= Number(env.DAILY_LIMIT_TOTAL)) {
      return json({ error: "Dnevni limit pitanja za cijelu stranicu je potrošen. Pokušaj sutra." }, 429, h);
    }
    const ipMsg = await checkIp(env, ip);
    if (ipMsg) return json({ error: ipMsg }, 429, h);

    const usage: Usage = { input: 0, output: 0 };
    try {
      const client = makeClient(env.ANTHROPIC_API_KEY);
      const p = await plan(client, env.MODEL, question, history, prefs, usage);
      const results = await searchAll(p.search_terms, { openAlexKey: env.OPENALEX_API_KEY, wants: p.wants });

      // Prednost: željeni jezik, zatim slobodna preuzimanja, pa posudba, pa katalog.
      const rank: Record<Item["access"], number> = { download: 0, read_online: 1, borrow: 2, catalog: 3 };
      const langRe = prefs.lang !== "any" ? LANG_CODES[prefs.lang] : null;
      const score = (it: Item) => rank[it.access] + (langRe && !(it.language && langRe.test(it.language)) ? 4 : 0);
      const items = results
        .flatMap((r) => r.items)
        .sort((a, b) => score(a) - score(b))
        .slice(0, 40);

      const a = await summarize(client, env.MODEL, question, history, prefs, p, items, usage);
      const payload = {
        answer: a.answer,
        terms: p.search_terms,
        picks: a.picks.map((pk) => ({ ...items[pk.id], reason: pk.reason })),
        others: items.filter((_, i) => !a.picks.some((pk) => pk.id === i)).slice(0, 20),
        libraries: a.suggest_libraries || items.every((i) => i.access !== "download") ? libraryLinks(p.search_terms[0]) : [],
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
        }).catch((e) => console.error("stats", e instanceof Error ? e.message : String(e))),
      );
      return json(payload, 200, h);
    } catch (err) {
      if (usage.input) ctx.waitUntil(recordDay(env, (d) => { d.in += usage.input; d.out += usage.output; }).catch(() => {}));
      if (err instanceof AiRefusal) return json({ error: "Na ovo pitanje ne mogu odgovoriti." }, 422, h);
      if (err instanceof Anthropic.RateLimitError) return json({ error: "AI je trenutno preopterećen. Pokušaj za minutu." }, 503, h);
      if (err instanceof Anthropic.AuthenticationError) {
        console.error("Anthropic auth error");
        return json({ error: "AI usluga nije ispravno podešena." }, 500, h);
      }
      if (err instanceof Anthropic.APIError) {
        console.error("Anthropic API error", err.status);
        return json({ error: "AI usluga trenutno ne radi." }, 502, h);
      }
      console.error("Unexpected", err instanceof Error ? err.message : String(err));
      return json({ error: "Nešto je pošlo po zlu." }, 500, h);
    }
  },
} satisfies ExportedHandler<Env>;
