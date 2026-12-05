// Tjedni sažetak statistike e-poštom vlasniku (ADMIN_EMAIL) preko Resenda.
// Pitanja su anonimna (bez IP-a), isto što se vidi u admin dashboardu.
import type { DayStats, Env } from "./index";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const hrDate = (iso: string) => `${Number(iso.slice(8, 10))}.${Number(iso.slice(5, 7))}.`;

export async function sendWeekly(env: Env): Promise<{ sent: boolean; error?: string }> {
  if (!env.RESEND_API_KEY || !env.REPORT_FROM || !env.ADMIN_EMAIL)
    return { sent: false, error: "Sažetak nije podešen (RESEND_API_KEY, REPORT_FROM, ADMIN_EMAIL)." };

  // Zadnjih 7 punih dana (jučer unatrag).
  const days: string[] = [];
  for (let i = 7; i >= 1; i--) days.push(new Date(Date.now() - i * 86400000).toISOString().slice(0, 10));
  const docs = await Promise.all(
    days.map(async (d) => ((await env.USAGE.get(`day:${d}`, "json")) as DayStats | null) ?? { n: 0, cached: 0, in: 0, out: 0, recent: [] }),
  );

  const pin = Number(env.PRICE_IN_PER_MTOK);
  const pout = Number(env.PRICE_OUT_PER_MTOK);
  const n = docs.reduce((a, d) => a + d.n, 0);
  const cached = docs.reduce((a, d) => a + d.cached, 0);
  const cost = docs.reduce((a, d) => a + (d.in * pin + d.out * pout) / 1e6, 0);

  const all = docs.flatMap((d) => d.recent);
  const freq = new Map<string, { q: string; c: number }>();
  for (const r of all) {
    const k = r.q.toLowerCase().replace(/\s+/g, " ").trim();
    const e = freq.get(k) ?? { q: r.q, c: 0 };
    e.c++;
    freq.set(k, e);
  }
  const top = [...freq.values()].filter((e) => e.c > 1).sort((a, b) => b.c - a.c).slice(0, 10);
  const zeroSeen = new Set<string>();
  const zero = all
    .filter((r) => r.dl === 0 && !r.followup)
    .filter((r) => {
      const k = r.q.toLowerCase();
      if (zeroSeen.has(k)) return false;
      zeroSeen.add(k);
      return true;
    })
    .slice(-15);

  const src: Record<string, { ok: number; err: number }> = {};
  for (const d of docs)
    for (const [k, v] of Object.entries(d.src ?? {})) {
      const e = (src[k] ??= { ok: 0, err: 0 });
      e.ok += v.ok;
      e.err += v.err;
    }
  const bad = Object.entries(src)
    .filter(([, v]) => v.err > 0)
    .sort((a, b) => b[1].err / (b[1].ok + b[1].err) - a[1].err / (a[1].ok + a[1].err));

  const range = `${hrDate(days[0])}–${hrDate(days[6])}`;
  const perDay = days.map((d, i) => `${hrDate(d)} ${docs[i].n}${docs[i].cached ? ` (+${docs[i].cached})` : ""}`).join(" · ");

  const lines = [
    `Knjigotražilica, tjedan ${range}`,
    ``,
    `Pitanja: ${n} (+${cached} iz predmemorije)`,
    `Trošak AI: $${cost.toFixed(3)}`,
    `Po danima: ${perDay}`,
    ``,
    `Izvori s greškama: ${bad.length ? bad.map(([k, v]) => `${k} ${v.err}/${v.ok + v.err}`).join(", ") : "nema"}`,
    ``,
    `Najčešća pitanja:`,
    ...(top.length ? top.map((e) => `  ${e.c}× ${e.q}`) : ["  (nijedno se nije ponovilo)"]),
    ``,
    `Bez ičega za preuzimanje:`,
    ...(zero.length ? zero.map((r) => `  ${r.q}`) : ["  (nema)"]),
  ];
  const html = `<div style="font:15px/1.5 system-ui,sans-serif;color:#17181c;max-width:640px">
<h2 style="font:700 20px Georgia,serif;margin:0 0 8px">Knjigotražilica · tjedan ${esc(range)}</h2>
<p style="margin:0 0 12px"><b>${n}</b> pitanja (+${cached} iz predmemorije) · trošak AI <b>$${cost.toFixed(3)}</b></p>
<p style="margin:0 0 12px;color:#5a5c66">${esc(perDay)}</p>
<h3 style="font-size:16px;margin:16px 0 4px">Izvori s greškama</h3>
<p style="margin:0">${bad.length ? bad.map(([k, v]) => `${esc(k)} ${v.err}/${v.ok + v.err}`).join(", ") : "nema"}</p>
<h3 style="font-size:16px;margin:16px 0 4px">Najčešća pitanja</h3>
${top.length ? `<ul style="margin:0;padding-left:18px">${top.map((e) => `<li>${e.c}× ${esc(e.q)}</li>`).join("")}</ul>` : "<p style=\"margin:0\">Nijedno se nije ponovilo.</p>"}
<h3 style="font-size:16px;margin:16px 0 4px">Bez ičega za preuzimanje</h3>
${zero.length ? `<ul style="margin:0;padding-left:18px">${zero.map((r) => `<li>${esc(r.q)}</li>`).join("")}</ul>` : "<p style=\"margin:0\">Nema.</p>"}
<p style="margin:20px 0 0;color:#5a5c66;font-size:13px">Cijela statistika: admin stranica Knjigotražilice.</p></div>`;

  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.REPORT_FROM, to: [env.ADMIN_EMAIL], subject: `Knjigotražilica: tjedni sažetak ${range}`, text: lines.join("\n"), html }),
  });
  if (!r.ok) {
    const body = await r.text().catch(() => "");
    return { sent: false, error: `Resend ${r.status}: ${body.slice(0, 200)}` };
  }
  return { sent: true };
}
