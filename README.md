# Libriq

*Voda znanja, put do slobode.* — *libri* (knjige) + *libertas* (sloboda) + *ibrik* (posuda iz koje se toči voda).
Logo: `logo.svg` (izvor svih ikona). Boje: bakar `#a4521c` / `#e59a5b` (tamno), tamnoplava `#1f3a5f`, papir `#faf7f0`.
Repo i Worker se i dalje zovu `knjigotrazilica` (URL-ovi); domena libriq.eu dolazi kasnije.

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
- **Gradske knjižnice**: 26 ZaKi kataloga (Zagreb, Split, Rijeka, Pula, Karlovac, Dubrovnik…) s izravnom
  pretragom, Osijek i Zadar kao poveznica. „Moj grad" (pamti se u pregledniku) stavlja tu knjižnicu prvu,
  a AI je nudi uz odgovor. Popis je u `index.html` (`CITIES`) i `worker/src/sources.ts` (`CITY_LIBS`), isti id-jevi.
- **E-posudba**: dijalog s uputama za ZaKi Book (e-knjige i zvučne e-knjige za članove knjižnica).
- **Moja polica**: „☆ Spremi" kod rezultata, sprema se samo u pregledniku (`kt-shelf`), može se kopirati kao popis.
- **English**: gumb EN/HR u zaglavlju; prijevodi su u objektu `T` u `index.html`. Worker vraća poruke greške na engleskom (`ui: "en"`).
- **Tjedni sažetak**: cron ponedjeljkom 7:00 UTC šalje sažetak na `ADMIN_EMAIL` preko Resenda.
  Treba `npx wrangler secret put RESEND_API_KEY` i `npx wrangler secret put REPORT_FROM`
  (npr. `Libriq <izvjestaj@libriq.eu>`, domena potvrđena u Resendu). Gumb „Pošalji sažetak sada" je u adminu.
