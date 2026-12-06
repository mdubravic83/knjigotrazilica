# LibrIQ

**Voda znanja, put do slobode.** · [LibrIQ.eu](https://libriq.eu)

LibrIQ pomaže pronaći knjige, znanstvene radove, članke i zvučne knjige koje se mogu
**legalno i besplatno** čitati ili posuditi. Pitaš svojim riječima, a LibrIQ pretraži
izvore javnog dobra, otvorenog pristupa i kataloge knjižnica u Hrvatskoj i regiji.

*LibrIQ* = *libri* (knjige) + *libertas* (sloboda) + *ibrik* (posuda iz koje se toči voda),
a **IQ** stoji za znanje i razumijevanje: pretragu koja shvati što tražiš.

Nositelj projekta je **[Institut za medije](https://institut-ime.hr)**.
Projekt je besplatan, bez reklama i bez praćenja korisnika.

> *English:* LibrIQ is a free, ad-free search assistant that finds books, papers, articles and
> audiobooks you can read or borrow **legally and for free**: public-domain and open-access
> sources plus library catalogues in Croatia and the region. Run by Institut za medije (Zagreb).
> Contributions are welcome, see [CONTRIBUTING.md](CONTRIBUTING.md).

## Kako radi

1. **Razumijevanje.** AI (Claude Haiku) iz pitanja zaključi što korisnik traži: djelo, autora ili
   temu. Kod dvosmislenih pitanja ponudi izbor.
2. **Upiti po katalozima.** Za svaku vrstu izvora složi poseban upit: međunarodni izvori
   (izvorni ili engleski naslov), domaća izdanja, znanstveni radovi, hrvatske knjižnice (ZaKi,
   NSK, BUKINET), COBISS (BiH, Srbija, Crna Gora, Slovenija, Sj. Makedonija) i WorldCat.
3. **Pretraga** Project Gutenberga, Open Libraryja, Internet Archivea (samo slobodna djela),
   Wikizvora/Wikisourcea, OpenAlexa, arXiva i LibriVoxa.
4. **Odgovor.** AI preporuči samo ono što je pretraga stvarno našla i nikad ne izmišlja
   naslove. Za zaštićena djela uputi na knjižnice. Piratske izvore nikad ne predlaže.

Ostalo: napredna pretraga (autor, država, grad, godine, publika, samo besplatno), 26 gradskih
knjižnica, upute za e-posudbu, „Moja polica", hrvatsko i englesko sučelje, instalacija na
mobitel (PWA), dijeljenje pretrage linkom.

## Privatnost

Bilježe se samo pitanja i broj rezultata, **bez IP adrese** (radi poboljšanja izvora).
Polica, grad i postavke žive samo u pregledniku korisnika. Pitanja se obrađuju AI modelom
(Anthropic Claude) preko Cloudflare Workera.

## Struktura

| Put | Što je |
|---|---|
| `index.html` | cijela stranica (HTML, CSS, JS, prijevodi u objektu `T`) |
| `o-projektu.html`, `plan-razvoja.html`, `podrzi.html` | stranice projekta (`page.css`, `page.js`) |
| `worker/` | Cloudflare Worker: `/ask` (AI + pretraga), admin statistika, tjedni sažetak |
| `worker/src/ai.ts` | promptovi i sheme (razumijevanje, upiti po katalozima, odgovor) |
| `worker/src/sources.ts` | izvori, gradske knjižnice (`CITY_LIBS`), poveznice na kataloge |
| `site/wrangler.toml` | Worker `libriq` koji poslužuje stranicu na libriq.eu |
| `brand/` | varijante loga (aktivna je A7); `brand/use.sh <id>` postavlja ikone |

## Pokretanje lokalno

```bash
python3 -m http.server 8788        # stranica na http://localhost:8788 (koristi javni API)
cd worker && npm ci && npx wrangler dev   # vlastiti Worker (treba ANTHROPIC_API_KEY u .dev.vars)
```

Objava (samo održavatelji): `cd worker && npx wrangler deploy` i `cd site && npx wrangler deploy`.
Tajne se postavljaju s `npx wrangler secret put …` i nikad ne idu u repozitorij.

## Sudjelovanje i podrška

- Kod, ideje, prijave grešaka: [CONTRIBUTING.md](CONTRIBUTING.md) i [Issues](../../issues).
- Plan razvoja: [libriq.eu/plan-razvoja](https://libriq.eu/plan-razvoja).
- Podrška i donacije: [libriq.eu/podrzi](https://libriq.eu/podrzi).

Kod se razvija uz pomoć AI alata (Claude Code); svaku promjenu pregledava i objavljuje održavatelj.

## Licenca

[GNU AGPL-3.0](LICENSE) © 2026 Institut za medije. Tko pokrene izmijenjenu verziju kao javnu
uslugu, mora objaviti i njezin izvorni kod. Logo i ime LibrIQ nisu obuhvaćeni licencom koda.
