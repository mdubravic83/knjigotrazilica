import Anthropic from "@anthropic-ai/sdk";
import { AiRefusal, makeClient, plan, summarize } from "./ai";
import { libraryLinks, searchAll, type Item } from "./sources";

interface Env {
  ANTHROPIC_API_KEY: string;
  OPENALEX_API_KEY?: string;
  MODEL: string;
  ALLOWED_ORIGINS: string; // zarezom odvojeno
  DAILY_LIMIT_PER_IP: string;
  DAILY_LIMIT_TOTAL: string;
  USAGE: KVNamespace;
  BURST: RateLimit;
}

const MAX_QUESTION = 400;

function cors(origin: string | null, env: Env): Record<string, string> {
  const allowed = env.ALLOWED_ORIGINS.split(",").map((s) => s.trim());
  const ok = origin && allowed.includes(origin);
  return {
    "Access-Control-Allow-Origin": ok ? origin : allowed[0],
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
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

// Dnevni brojači u KV-u (približni — KV je eventualno konzistentan, dovoljno za zaštitu kredita).
async function bump(env: Env, ip: string): Promise<string | null> {
  const day = new Date().toISOString().slice(0, 10);
  const ipKey = `ip:${day}:${ip}`;
  const totKey = `total:${day}`;
  const [ipN, totN] = await Promise.all([env.USAGE.get(ipKey), env.USAGE.get(totKey)]);
  const ipCount = Number(ipN ?? 0);
  const totCount = Number(totN ?? 0);
  if (totCount >= Number(env.DAILY_LIMIT_TOTAL)) return "Dnevni limit pitanja za cijelu stranicu je potrošen. Pokušaj sutra.";
  if (ipCount >= Number(env.DAILY_LIMIT_PER_IP)) return "Potrošio si današnja pitanja. Pokušaj sutra ili koristi obične pretrage ispod.";
  const ttl = { expirationTtl: 60 * 60 * 48 };
  await Promise.all([env.USAGE.put(ipKey, String(ipCount + 1), ttl), env.USAGE.put(totKey, String(totCount + 1), ttl)]);
  return null;
}

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url);
    const h = cors(req.headers.get("Origin"), env);

    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
    if (url.pathname === "/health") return json({ ok: true }, 200, h);
    if (url.pathname !== "/ask" || req.method !== "POST") return json({ error: "Nije pronađeno" }, 404, h);

    const origin = req.headers.get("Origin");
    if (!origin || !env.ALLOWED_ORIGINS.split(",").map((s) => s.trim()).includes(origin)) {
      return json({ error: "Nedozvoljeno podrijetlo zahtjeva" }, 403, h);
    }

    let question = "";
    try {
      const body = (await req.json()) as { question?: unknown };
      question = typeof body.question === "string" ? body.question.trim() : "";
    } catch {
      /* prazno */
    }
    if (question.length < 2) return json({ error: "Upiši pitanje." }, 400, h);
    if (question.length > MAX_QUESTION) return json({ error: `Pitanje je predugo (najviše ${MAX_QUESTION} znakova).` }, 400, h);

    // Cache istih pitanja 6 h (ne troši kredit ni limit).
    const norm = question.toLowerCase().replace(/\s+/g, " ");
    const cacheKey = new Request(`https://cache.knjigotrazilica/ask?q=${encodeURIComponent(norm)}`);
    const cache = caches.default;
    const hit = await cache.match(cacheKey);
    if (hit) return json({ ...((await hit.json()) as object), cached: true }, 200, h);

    const ip = req.headers.get("CF-Connecting-IP") ?? "unknown";
    const { success } = await env.BURST.limit({ key: ip });
    if (!success) return json({ error: "Previše pitanja zaredom. Pričekaj minutu." }, 429, h);
    const limitMsg = await bump(env, ip);
    if (limitMsg) return json({ error: limitMsg }, 429, h);

    try {
      const client = makeClient(env.ANTHROPIC_API_KEY);
      const p = await plan(client, env.MODEL, question);
      const results = await searchAll(p.search_terms, { openAlexKey: env.OPENALEX_API_KEY, wants: p.wants });

      // Prednost slobodnim preuzimanjima, pa posudbi, pa katalogu.
      const rank: Record<Item["access"], number> = { download: 0, read_online: 1, borrow: 2, catalog: 3 };
      const items = results
        .flatMap((r) => r.items)
        .sort((a, b) => rank[a.access] - rank[b.access])
        .slice(0, 40);

      const a = await summarize(client, env.MODEL, question, p, items);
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
      return json(payload, 200, h);
    } catch (err) {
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
