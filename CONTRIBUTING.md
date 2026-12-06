# Kako sudjelovati u LibrIQ-u

Hvala što želiš pomoći! LibrIQ je besplatan projekt [Instituta za medije](https://institut-ime.hr)
i svaka pomoć vrijedi, ne samo kod.

*English summary: issues and pull requests are welcome in English or Croatian. Keep sources
legal, never add piracy sites, never commit secrets.*

## Načini pomoći

- **Prijavi grešku ili predloži ideju:** otvori [Issue](../../issues/new/choose).
- **Knjižničari:** javite nam kako pouzdano pretraživati vaš katalog (oblik URL-a pretrage,
  kako vodite prijevode i imena autora) ili koji izvor nedostaje.
- **Novi legalan izvor:** javni katalog, repozitorij otvorenog pristupa ili zbirka javnog dobra
  s javnom pretragom ili API-jem.
- **Prijevodi:** sučelje je na hrvatskom i engleskom (objekt `T` u `index.html`).
- **Kod:** pogledaj Issues s oznakom `good first issue`.

## Pravila

1. **Samo legalni izvori.** Nikad ne dodajemo piratske stranice (Z-Library, LibGen, Anna's
   Archive, Sci-Hub i slične) ni poveznice na neovlaštene kopije.
2. **Bez tajni u repozitoriju.** API ključevi idu u `npx wrangler secret put` ili `.dev.vars`
   (već je u `.gitignore`).
3. **Privatnost.** Ne bilježimo IP adrese ni osobne podatke korisnika.
4. **Jednostavnost.** Stranica je statični HTML bez build koraka; Worker je TypeScript.
   Prije pull requesta pokreni `cd worker && npx tsc --noEmit -p .`.
5. Komentari i dokumentacija mogu biti na hrvatskom ili engleskom; prati okolni kod.

## Pull request

1. Napravi fork i granu (`git checkout -b moja-promjena`).
2. Opiši što mijenjaš i zašto. Za promjene izgleda priloži snimku zaslona.
3. Održavatelj pregledava, testira i objavljuje.

Sudjelovanjem pristaješ da se tvoj doprinos objavi pod licencom [AGPL-3.0](LICENSE).
