// Pretraga legalnih izvora. Svaki izvor vraća normalizirane zapise; greška ili
// timeout jednog izvora ne ruši ostale (vraća prazan niz + oznaku greške).

export type Access = "download" | "read_online" | "borrow" | "catalog";

export interface Item {
  source: string;
  title: string;
  authors: string[];
  year?: number;
  language?: string;
  access: Access;
  url: string; // stranica zapisa
  download?: string; // izravna poveznica na datoteku, ako postoji
  format?: string;
  kind: "book" | "article" | "text" | "audio";
}

export interface SourceResult {
  source: string;
  items: Item[];
  error?: string;
}

const UA = "libriq/1.0 (+https://mdubravic83.github.io/knjigotrazilica/)";
const PER_SOURCE = 5;

async function get(url: string, timeoutMs = 9000): Promise<Response> {
  const res = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "application/json, application/atom+xml, */*" },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res;
}

const decode = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

const tag = (xml: string, name: string) => {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  return m ? decode(m[1]) : "";
};

const enc = encodeURIComponent;

// --- Project Gutenberg (OPDS) ---------------------------------------------
async function gutenberg(q: string): Promise<Item[]> {
  const xml = await (await get(`https://www.gutenberg.org/ebooks/search.opds/?query=${enc(q)}`)).text();
  const out: Item[] = [];
  for (const entry of xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? []) {
    const id = entry.match(/<id>https:\/\/www\.gutenberg\.org\/ebooks\/(\d+)\.opds<\/id>/)?.[1];
    if (!id) continue;
    out.push({
      source: "Project Gutenberg",
      title: tag(entry, "title"),
      authors: [tag(entry, "content")].filter(Boolean),
      access: "download",
      url: `https://www.gutenberg.org/ebooks/${id}`,
      download: `https://www.gutenberg.org/ebooks/${id}.epub3.images`,
      format: "EPUB, Kindle, HTML, TXT",
      kind: "book",
    });
    if (out.length >= PER_SOURCE) break;
  }
  return out;
}

// --- Open Library -----------------------------------------------------------
interface OLDoc {
  key: string;
  title: string;
  author_name?: string[];
  first_publish_year?: number;
  ebook_access?: string;
  ia?: string[];
  language?: string[];
}
async function openLibrary(q: string): Promise<Item[]> {
  const fields = "key,title,author_name,first_publish_year,ebook_access,ia,language";
  const data = (await (
    await get(`https://openlibrary.org/search.json?q=${enc(q)}&limit=${PER_SOURCE + 3}&fields=${fields}`)
  ).json()) as { docs?: OLDoc[] };
  return (data.docs ?? []).slice(0, PER_SOURCE + 3).map((d): Item => {
    const ia = d.ia?.[0];
    const access: Access =
      d.ebook_access === "public" ? "download" : d.ebook_access === "borrowable" ? "borrow" : "catalog";
    return {
      source: "Open Library",
      title: d.title,
      authors: d.author_name?.slice(0, 3) ?? [],
      year: d.first_publish_year,
      language: d.language?.slice(0, 3).join(", "),
      access,
      url: `https://openlibrary.org${d.key}`,
      download: access === "download" && ia ? `https://archive.org/details/${ia}` : undefined,
      format: access === "download" ? "PDF, EPUB" : undefined,
      kind: "book",
    };
  });
}

// --- Internet Archive (samo slobodni tekstovi, bez zbirki za posudbu) -------
interface IADoc {
  identifier: string;
  title?: string | string[];
  creator?: string | string[];
  year?: string | number;
  language?: string | string[];
}
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
async function internetArchive(q: string): Promise<Item[]> {
  const query = `(${q}) AND mediatype:texts AND NOT collection:inlibrary AND NOT collection:printdisabled AND NOT collection:digitallibraryindia AND (year:[1 TO 1930] OR licenseurl:*)`;
  // Samo stara djela (javno dobro) ili ona s eksplicitnom slobodnom licencom — korisnički
  // uploadi novijih knjiga bez licence nisu legalno slobodni.
  const fl = ["identifier", "title", "creator", "year", "language"].map((f) => `fl[]=${f}`).join("&");
  const data = (await (
    await get(`https://archive.org/advancedsearch.php?q=${enc(query)}&${fl}&rows=${PER_SOURCE}&output=json`)
  ).json()) as { response?: { docs?: IADoc[] } };
  return (data.response?.docs ?? []).map((d) => ({
    source: "Internet Archive",
    title: first(d.title) ?? d.identifier,
    authors: [first(d.creator)].filter((x): x is string => !!x),
    year: d.year ? Number(d.year) || undefined : undefined,
    language: first(d.language),
    access: "download" as const,
    url: `https://archive.org/details/${d.identifier}`,
    format: "PDF, EPUB, TXT",
    kind: "text" as const,
  }));
}

// --- OpenAlex (članci i knjige u otvorenom pristupu) ------------------------
interface OAWork {
  id: string;
  display_name: string;
  publication_year?: number;
  type?: string;
  language?: string;
  authorships?: { author?: { display_name?: string } }[];
  best_oa_location?: { pdf_url?: string | null; landing_page_url?: string | null } | null;
  open_access?: { oa_url?: string | null };
}
async function openAlex(q: string, apiKey?: string): Promise<Item[]> {
  const select = "id,display_name,publication_year,type,language,authorships,best_oa_location,open_access";
  const key = apiKey ? `&api_key=${enc(apiKey)}` : "";
  const data = (await (
    await get(
      `https://api.openalex.org/works?search=${enc(q)}&filter=is_oa:true&per-page=${PER_SOURCE}&select=${select}${key}`,
    )
  ).json()) as { results?: OAWork[] };
  return (data.results ?? []).map((w) => {
    const pdf = w.best_oa_location?.pdf_url ?? undefined;
    const landing = w.best_oa_location?.landing_page_url ?? w.open_access?.oa_url ?? w.id;
    return {
      source: "OpenAlex (otvoreni pristup)",
      title: w.display_name,
      authors: (w.authorships ?? []).slice(0, 3).map((a) => a.author?.display_name ?? "").filter(Boolean),
      year: w.publication_year,
      language: w.language,
      access: pdf ? ("download" as const) : ("read_online" as const),
      url: landing,
      download: pdf,
      format: pdf ? "PDF" : undefined,
      kind: w.type === "book" || w.type === "book-chapter" ? ("book" as const) : ("article" as const),
    };
  });
}

// --- arXiv ------------------------------------------------------------------
async function arxiv(q: string): Promise<Item[]> {
  const xml = await (
    await get(`https://export.arxiv.org/api/query?search_query=all:${enc(q.includes(" ") ? `"${q}"` : q)}&max_results=${PER_SOURCE}`)
  ).text();
  return (xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? []).map((e) => {
    const abs = tag(e, "id").replace(/^http:/, "https:");
    return {
      source: "arXiv",
      title: tag(e, "title"),
      authors: (e.match(/<name>([\s\S]*?)<\/name>/g) ?? []).slice(0, 3).map((n) => decode(n.replace(/<\/?name>/g, ""))),
      year: Number(tag(e, "published").slice(0, 4)) || undefined,
      access: "download" as const,
      url: abs,
      download: abs.replace("/abs/", "/pdf/"),
      format: "PDF",
      kind: "article" as const,
    };
  });
}

// --- Wikizvor / Wikisource ----------------------------------------------------
async function wikisource(q: string, lang: "hr" | "en"): Promise<Item[]> {
  const data = (await (
    await get(
      `https://${lang}.wikisource.org/w/api.php?action=query&list=search&srsearch=${enc(q)}&srlimit=${PER_SOURCE}&srnamespace=0&format=json`,
    )
  ).json()) as { query?: { search?: { title: string }[] } };
  return (data.query?.search ?? []).map((s) => ({
    source: lang === "hr" ? "Wikizvor (hr)" : "Wikisource (en)",
    title: s.title,
    authors: [],
    language: lang,
    access: "download" as const,
    url: `https://${lang}.wikisource.org/wiki/${enc(s.title.replace(/ /g, "_"))}`,
    download: `https://ws-export.wmcloud.org/?lang=${lang}&format=epub&page=${enc(s.title)}`,
    format: "EPUB, PDF",
    kind: "text" as const,
  }));
}

// --- LibriVox (zvučne knjige u javnom dobru) ----------------------------------
interface LVBook {
  id: string;
  title: string;
  language?: string;
  url_librivox?: string;
  url_zip_file?: string;
  totaltime?: string;
  authors?: { first_name?: string; last_name?: string }[];
}
async function librivox(q: string): Promise<Item[]> {
  const fields = enc("{id,title,authors,url_librivox,url_zip_file,language,totaltime}");
  // API traži naslov po početku (^) i autora po točnom prezimenu, pa probamo svaku dužu riječ kao prezime.
  const words = [...new Set(q.split(/[\s,.;:-]+/).filter((w) => w.length >= 4))].slice(0, 3);
  const urls = [
    `https://librivox.org/api/feed/audiobooks/?title=${enc("^" + q)}&format=json&limit=${PER_SOURCE}&fields=${fields}`,
    ...words.map((w) => `https://librivox.org/api/feed/audiobooks/?author=${enc(w)}&format=json&limit=${PER_SOURCE}&fields=${fields}`),
  ];
  const settled = await Promise.allSettled(urls.map(async (u) => ((await (await get(u)).json()) as { books?: LVBook[] }).books ?? []));
  const books = settled.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  const seen = new Set<string>();
  return books
    .filter((b) => b.url_librivox && !seen.has(b.id) && seen.add(b.id))
    .slice(0, PER_SOURCE)
    .map((b) => ({
      source: "LibriVox",
      title: b.title,
      authors: (b.authors ?? []).map((a) => [a.first_name, a.last_name].filter(Boolean).join(" ")).filter(Boolean),
      language: b.language,
      access: "download" as const,
      url: b.url_librivox!,
      download: b.url_zip_file,
      format: `MP3${b.totaltime ? ", " + b.totaltime : ""}`,
      kind: "audio" as const,
    }));
}

export type Wants = "books" | "articles" | "audio" | "any";

export interface SearchQueries {
  international: string[];
  local: string[];
  scholarly: string[];
}

// Svaki izvor dobiva upite složene za njega (međunarodni naslovi, domaći naslovi, stručni pojmovi).
export async function searchAll(
  q: SearchQueries,
  opts: { openAlexKey?: string; wants?: Wants } = {},
): Promise<SourceResult[]> {
  const w = opts.wants ?? "any";
  const intl = q.international;
  const both = [...new Set([...intl, ...q.local])].slice(0, 4);
  const sch = q.scholarly.length ? q.scholarly : intl.slice(0, 2);
  const all: [string, (q: string) => Promise<Item[]>, Wants[], string[]][] = [
    ["Project Gutenberg", gutenberg, ["books", "any"], intl],
    // Standard Ebooks blokira zahtjeve s Cloudflareovih IP-ova (403); ostaje kao poveznica na stranici.
    ["Open Library", openLibrary, ["books", "any"], both],
    ["Internet Archive", internetArchive, ["books", "any"], both],
    ["Wikizvor (hr)", (x) => wikisource(x, "hr"), ["books", "any"], q.local.length ? q.local : intl.slice(0, 1)],
    ["Wikisource (en)", (x) => wikisource(x, "en"), ["books", "any"], intl],
    ["OpenAlex", (x) => openAlex(x, opts.openAlexKey), ["articles", "books", "any"], sch],
    // arXiv je samo znanost/tehnika; za pitanja o knjigama daje šum, pa samo uz stručne upite.
    ["arXiv", arxiv, ["articles", "any"], w === "articles" ? sch : q.scholarly],
    ["LibriVox", librivox, ["audio", "books", "any"], intl],
  ];
  const jobs = all
    .filter(([, , ws, terms]) => ws.includes(w) && terms.length > 0)
    .map(([n, f, , terms]) => [n, f, terms] as [string, (q: string) => Promise<Item[]>, string[]]);
  return Promise.all(
    jobs.map(async ([name, fn, terms]): Promise<SourceResult> => {
      const settled = await Promise.allSettled(terms.map((t) => fn(t)));
      const items: Item[] = [];
      const seen = new Set<string>();
      for (const s of settled) {
        if (s.status !== "fulfilled") continue;
        for (const it of s.value) {
          if (!it.title || seen.has(it.url)) continue;
          seen.add(it.url);
          items.push(it);
        }
      }
      const failed = settled.every((s) => s.status === "rejected");
      return {
        source: name,
        items: items.slice(0, PER_SOURCE + 2),
        error: failed ? String((settled[0] as PromiseRejectedResult).reason?.message ?? "greška") : undefined,
      };
    }),
  );
}

// ZaKi katalozi gradskih knjižnica (KGZ, Rijeka, Split…) — pojam ide u URL rezultata.
const zaki = (host: string, q: string) =>
  `https://${host}/pagesResults/rezultati.aspx?searchById=1&sort=0&spid0=1&spv0=${q}&mdid0=0&vzid0=0&currentPage=1`;

// Gradske knjižnice sa ZaKi katalogom (provjereno 2026-12-05) — "Moj grad" na stranici.
// Isti id-jevi kao CITIES u index.html.
export const CITY_LIBS: Record<string, { name: string; host: string }> = {
  zagreb: { name: "Knjižnice grada Zagreba", host: "katalog.kgz.hr" },
  rijeka: { name: "Gradska knjižnica Rijeka", host: "katalog.gkr.hr" },
  split: { name: "Gradska knjižnica Marka Marulića Split", host: "katalog.gkmm.hr" },
  pula: { name: "Gradska knjižnica i čitaonica Pula", host: "katalog.gkc-pula.hr" },
  "slavonski-brod": { name: "Gradska knjižnica Slavonski Brod", host: "katalog.gksb.hr" },
  karlovac: { name: "Gradska knjižnica Karlovac", host: "katalog.gkka.hr" },
  sibenik: { name: "Gradska knjižnica „Juraj Šižgorić” Šibenik", host: "sibenik.zaki.com.hr" },
  dubrovnik: { name: "Dubrovačke knjižnice", host: "katalog.dkd.hr" },
  cakovec: { name: "Knjižnica „Nikola Zrinski” Čakovec", host: "katalog.kcc.hr" },
  pozega: { name: "Gradska knjižnica Požega", host: "katalog.gkpz.hr" },
  samobor: { name: "Gradska knjižnica Samobor", host: "samobor.zaki.com.hr" },
  djakovo: { name: "Gradska knjižnica i čitaonica Đakovo", host: "djakovo.zaki.com.hr" },
  "ivanic-grad": { name: "Gradska knjižnica Ivanić-Grad", host: "ivanic-grad.zaki.com.hr" },
  krapina: { name: "Gradska knjižnica Krapina", host: "krapina.zaki.com.hr" },
  kutina: { name: "Knjižnica i čitaonica Kutina", host: "kutina.zaki.com.hr" },
  novska: { name: "Gradska knjižnica „Ante Jagar” Novska", host: "novska.zaki.com.hr" },
  opatija: { name: "Gradska knjižnica i čitaonica Opatija", host: "opatija.zaki.com.hr" },
  rovinj: { name: "Gradska knjižnica Rovinj", host: "rovinj.zaki.com.hr" },
  umag: { name: "Gradska knjižnica Umag", host: "umag.zaki.com.hr" },
  porec: { name: "Gradska knjižnica Poreč", host: "porec.zaki.com.hr" },
  crikvenica: { name: "Gradska knjižnica Crikvenica", host: "crikvenica.zaki.com.hr" },
  gospic: { name: "Knjižnica Gospić", host: "gospic.zaki.com.hr" },
  knin: { name: "Narodna knjižnica Knin", host: "knin.zaki.com.hr" },
  zupanja: { name: "Gradska knjižnica Županja", host: "zupanja.zaki.com.hr" },
};

// Poveznice na kataloge knjižnica (nemaju javni API) — za posudbu novijih djela.
// Knjižnica korisnikova grada (ako ga je odabrao) ide prva i označena je s mine: true.
export interface LibraryQueries {
  hr: string;
  regional: string;
  world: string;
}

// COBISS+ skupni katalozi (svaki pokriva knjižnice cijele države).
const COBISS: Record<string, { name: string; path: string }> = {
  ba: { name: "COBISS+ Bosna i Hercegovina", path: "bh/bs" },
  rs: { name: "COBISS+ Srbija", path: "sr/sr" },
  me: { name: "COBISS+ Crna Gora", path: "cg/cnr" },
  si: { name: "COBISS+ Slovenija", path: "si/sl" },
  mk: { name: "COBISS+ Sjeverna Makedonija", path: "mk/mk" },
};

// term = upit kojim je poveznica složena (stranica ga prikazuje kad se razlikuje od glavnog).
// mine: "city" = knjižnica odabranog grada, "country" = katalog odabrane države.
export function libraryLinks(lq: LibraryQueries, city?: string, country?: string) {
  const hr = enc(lq.hr);
  const rg = enc(lq.regional);
  const wd = enc(lq.world);
  type Link = { name: string; url: string; term: string; mine?: "city" | "country" };
  const cityLib: Link[] = city && CITY_LIBS[city] ? [{ name: CITY_LIBS[city].name, url: zaki(CITY_LIBS[city].host, hr), mine: "city", term: lq.hr }] : [];
  const croatia: Link[] = [
    { name: "NSK katalog (Zagreb)", url: `https://katalog.nsk.hr/discovery/search?vid=385BUKINET_ZANSK:VU1&lang=hr&query=any,contains,${hr}`, term: lq.hr },
    { name: "BUKINET (hrvatske sveučilišne knjižnice)", url: `https://katalog.bukinet.hr/discovery/search?vid=385BUKINET_NETWORK:VU1_UNION&lang=hr&query=any,contains,${hr}`, term: lq.hr },
    ...["zagreb", "rijeka", "split"]
      .filter((c) => c !== city)
      .map((c) => ({ name: CITY_LIBS[c].name, url: zaki(CITY_LIBS[c].host, hr), term: lq.hr })),
  ];
  const cobiss = (id: string, mine?: boolean): Link => ({
    name: COBISS[id].name,
    url: `https://plus.cobiss.net/cobiss/${COBISS[id].path}/bib/search?q=${rg}`,
    term: lq.regional,
    ...(mine ? { mine: "country" as const } : {}),
  });
  const world: Link = { name: "WorldCat (svijet)", url: `https://search.worldcat.org/search?q=${wd}`, term: lq.world };

  if (country && COBISS[country]) {
    const rest = ["ba", "rs"].filter((c) => c !== country).map((c) => cobiss(c));
    return [cobiss(country, true), ...cityLib, ...croatia.slice(0, 2), ...rest, world];
  }
  if (country === "world") return [{ ...world, mine: "country" as const }, ...cityLib, ...croatia.slice(0, 2), cobiss("ba"), cobiss("rs")];
  return [...cityLib, ...croatia, cobiss("ba"), cobiss("rs"), world];
}

