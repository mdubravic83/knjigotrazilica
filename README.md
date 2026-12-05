# Knjigotražilica

Jedna stranica za pretragu legalnih izvora knjiga: javno dobro (Gutenberg, Wikizvor…),
knjižnični katalozi (NSK, BUKINET, COBISS+ BiH/SRB/CG/SLO, WorldCat) i otvoreni pristup
(DOAB, OAPEN, Hrčak, arXiv…). Stranica samo otvara pretragu na stranici izvora; ništa ne
preuzima i nema backend.

## Objava na GitHub Pages

1. Napravi javni repozitorij (npr. `knjigotrazilica`) i pushaj ovu mapu.
2. Settings → Pages → Source: *Deploy from a branch* → `main` / `(root)`.
3. Nakon minute stranica je na `https://<korisnik>.github.io/knjigotrazilica/`.

Dodavanje izvora: u `index.html` uredi niz `DRAWERS` (svaki izvor ima `n` naziv,
`w` opis, `t` oznake i `u` funkciju koja od upita složi URL pretrage, ili `h` za običan link).

## AI pretraga („Pitaj")

Polje „Pitaj" šalje pitanje Cloudflare Workeru (`worker/`), koji:
1. s Claudeom (Haiku 5.5) složi 1–3 upita (ispravlja pravopis, dodaje engleske naslove),
2. paralelno pretraži Gutenberg, Open Library, Internet Archive (samo javno dobro / slobodne
   licence), OpenAlex, arXiv i Wikizvor/Wikisource,
3. s Claudeom sažme što je stvarno dostupno, a za zaštićena djela uputi na knjižnice.

Zaštita kredita: 5 pitanja/min i 20/dan po IP-u, 300/dan ukupno (`worker/wrangler.toml`),
ista pitanja 6 h iz predmemorije, zahtjevi samo s `mdubravic83.github.io`.

Objava Workera: `cd worker && npx wrangler deploy` (lokalno, nakon `npx wrangler login`).
Tajne: `npx wrangler secret put ANTHROPIC_API_KEY` (i neobavezno `OPENALEX_API_KEY`).

## Dodatno

- **Dopitivanje**: nakon odgovora polje „Dopitaj" šalje i zadnja 3 pitanja/odgovora kao kontekst.
- **Filteri**: vrsta (knjige, članci, zvučne knjige) i jezik (HR/BS/SR, EN, DE).
- **Dijeljenje**: link oblika `#pitaj=...&vrsta=...&jezik=...` otvara stranicu i odmah postavlja pitanje.
- **Instalacija na mobitel** (PWA): `manifest.webmanifest`, `sw.js`, ikone `icon-*.png`.
- **Admin**: `admin.html` (nije povezana s javnom stranicom) — prijava lozinkom (`ADMIN_PASSWORD`, sesija 30 dana,
  potpisana s `ADMIN_KEY`), dashboard: pitanja po danima, trošak, zdravlje izvora, pitanja bez rezultata.
  administratorski ključ iz `~/.config/knjigotrazilica/admin-key` (tajna `ADMIN_KEY` u Workeru).
  Bilježe se samo pitanja i brojevi rezultata, bez IP adrese.
