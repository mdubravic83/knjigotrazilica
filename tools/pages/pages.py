#!/usr/bin/env python3
"""Generira stranice projekta LibrIQ iz zajedničkog predloška: python3 tools/pages/pages.py

Sadržaj: ABOUT/ROADMAP/SUPPORT ovdje, pravne stranice u legal_content.py.
Stranica s oznakom TODO (<mark class="todo">) objavljuje se kao nacrt (noindex)."""
import sys

import os
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", ".."))
SVG = open(os.path.join(HERE, "brand-svg.html")).read()
DRAFT = "--final" not in sys.argv  # nacrt: noindex dok vlasnik ne odobri tekst

NAV = [
    ("o-projektu", "O projektu", "About"),
    ("plan-razvoja", "Plan razvoja", "Roadmap"),
    ("podrzi", "Podrži i sudjeluj", "Support & join"),
]


LEGAL_LINKS = ""  # poveznice na pravne stranice, tek kad nisu nacrt


def page(slug, title_hr, title_en, desc_hr, body, draft=False):
    nav = "".join(
        f'<a href="/{s}"{" aria-current=page" if s == slug else ""}><span data-l="hr">{h}</span><span data-l="en">{e}</span></a>'
        for s, h, e in NAV
    )
    robots = '<meta name="robots" content="noindex,nofollow">\n' if draft else ""
    return f"""<!doctype html>
<html lang="hr" data-title-hr="{title_hr} · LibrIQ" data-title-en="{title_en} · LibrIQ">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
{robots}<title>{title_hr} · LibrIQ</title>
<meta name="description" content="{desc_hr}">
<link rel="canonical" href="https://libriq.eu/{slug}">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#faf7f0" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#1f3a5f" media="(prefers-color-scheme: dark)">
<meta property="og:type" content="website">
<meta property="og:site_name" content="LibrIQ">
<meta property="og:title" content="{title_hr} · LibrIQ">
<meta property="og:description" content="{desc_hr}">
<meta property="og:url" content="https://libriq.eu/{slug}">
<meta property="og:image" content="https://libriq.eu/og-image.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="logo.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="manifest" href="manifest.webmanifest">
<link rel="stylesheet" href="/fonts.css">
<script>
try{{var t=localStorage.getItem("kt-theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}}catch(e){{}}
(function(){{var l=null;try{{l=localStorage.getItem("kt-lang")}}catch(e){{}}
if(l!=="hr"&&l!=="en"){{l=(navigator.languages||[navigator.language||""]).some(function(x){{return /^(hr|bs|sr|sh|cnr|sl|mk)\\b/i.test(x)}})?"hr":"en"}}
document.documentElement.lang=l}})();
</script>
<link rel="stylesheet" href="page.css">
</head>
<body>
<header class="top gut"><div class="bar">
  <a class="brand" href="/" aria-label="LibrIQ">{SVG}<span>Libr<span class="iq">IQ</span></span></a>
  <a class="tb" href="/"><span data-l="hr">Pretraga</span><span data-l="en">Search</span></a>
  <button type="button" class="tb" id="langBtn">EN</button>
  <button type="button" class="tb" id="themeBtn" aria-label="Tema"></button>
</div></header>
<main class="gut"><div class="col">
<nav class="pages" aria-label="LibrIQ">{nav}</nav>
{body}
</div></main>
<footer class="gut"><div class="col">
  <p><b>Libr<span class="iq">IQ</span></b> · <span data-l="hr">projekt</span><span data-l="en">a project of</span> <a href="https://institut-ime.hr">Instituta za medije</a></p>
  <p><a href="/">LibrIQ.eu</a> · <a href="https://github.com/mdubravic83/knjigotrazilica"><span data-l="hr">Otvoreni kod</span><span data-l="en">Open source</span></a> · <span data-l="hr">Licenca koda</span><span data-l="en">Code licence</span> AGPL-3.0</p>
{LEGAL_LINKS}
</div></footer>
<script src="page.js"></script>
</body>
</html>
"""


ABOUT = """
<div data-l="hr">
<h1>O projektu</h1>
<p class="lead">Libr<span class="iq">IQ</span> je besplatan pomoćnik za pronalaženje knjiga, znanstvenih radova, članaka i zvučnih knjiga koje se mogu legalno čitati ili posuditi.</p>

<h2>Kako je počelo</h2>
<p>LibrIQ je nastao iz jedne obiteljske potrage. Netko od naših najbližih tražio je knjigu, a pitanje je bilo jednostavno: gdje je možemo pročitati, legalno i bez plaćanja?</p>
<p>Odgovor nije bio jednostavan. Stara djela slobodna su za čitanje, ali razasuta po desetcima stranica, većinom na stranim jezicima. Novije knjige čekaju na policama gradskih knjižnica, ali njihovi katalozi traže točan naslov prijevoda. A internetska tražilica najlakše odvede na piratske stranice.</p>
<p>Tako je nastao mali alat za obitelj i prijatelje: pitaš svojim riječima, a on umjesto tebe pretraži legalne izvore i knjižnice. Kad su ga počeli koristiti i drugi, postalo je jasno da ista potreba postoji posvuda. Iz obiteljske potrage izrastao je projekt.</p>

<h2>Misija</h2>
<p class="quote">Znanje je moć koja ljudima otvara puteve slobode i razvoja.</p>
<p>LibrIQ olakšava pristup znanju: pomaže pronaći legalne i javno dostupne knjige, znanstvene radove, članke i zvučne knjige. Želimo da svijet bude bolji, a ljudi slobodniji od ropstva neznanja.</p>

<h2>Vizija</h2>
<p>Svijet u kojem je do knjige i znanja lakše doći poštenim putem nego piratskim. Za to su nam važni:</p>
<ul>
  <li><b>Poštovanje autora i njihovih prava.</b> Iza svake knjige stoje godine nečijeg rada. Za zaštićena djela LibrIQ vodi u knjižnicu, a ne na neovlaštene kopije.</li>
  <li><b>Legalnost i poštenje.</b> Preporučujemo samo javno dobro, otvoreni pristup i posudbu kroz knjižnice.</li>
  <li><b>Sigurnost.</b> Piratske stranice često šire viruse i druge zlonamjerne programe. Legalni izvori čuvaju i čitatelja i njegov uređaj.</li>
  <li><b>Čitanje i učenje za sve.</b> Kad je znanje lakše pronaći, više se čita i više uči.</li>
</ul>

<h2>Za koga</h2>
<p>LibrIQ je napravljen prije svega za Hrvatsku i regiju: pretražuje gradske knjižnice u Hrvatskoj i kataloge knjižnica u Bosni i Hercegovini, Srbiji, Crnoj Gori, Sloveniji i Sjevernoj Makedoniji. Koristiti ga može svatko, bilo gdje, na hrvatskom ili engleskom.</p>

<h2>Tko stoji iza</h2>
<p>Nositelj projekta je <a href="https://institut-ime.hr">Institut za medije</a>, udruga koja istražuje medije i njihovu ulogu u demokratskom društvu.</p>
<div class="people">
  <div class="card"><b>prof. dr. sc. Sead Alić</b><span>predsjednik Instituta za medije</span></div>
  <div class="card"><b>Mirsad Dubravić</b><span>tajnik Instituta za medije, razvoj LibrIQ-a</span></div>
</div>

<h2>Otvoreno o umjetnoj inteligenciji</h2>
<p>LibrIQ koristi umjetnu inteligenciju (Claude, tvrtke Anthropic) na dva mjesta:</p>
<ul>
  <li><b>U aplikaciji</b> AI razumije pitanje, složi pretragu za svaki katalog i sažme rezultate. Preporučuje samo ono što je pretraga stvarno pronašla i nikad ne izmišlja naslove.</li>
  <li><b>U razvoju</b> AI pomaže pisati kod. Svaku promjenu pregledava, testira i objavljuje čovjek.</li>
</ul>

<h2>Što LibrIQ nije</h2>
<p>LibrIQ ne čuva knjige, ništa ne prodaje, nema oglasa i ne prati korisnike. Bilježe se samo pitanja i broj rezultata, bez IP adrese, kako bismo poboljšavali izvore.</p>
<p><a class="btn" href="/podrzi">Podrži i sudjeluj</a><a class="btn ghost" href="/plan-razvoja">Plan razvoja</a></p>
</div>

<div data-l="en">
<h1>About</h1>
<p class="lead">Libr<span class="iq">IQ</span> is a free assistant for finding books, research papers, articles and audiobooks you can read or borrow legally.</p>

<h2>How it started</h2>
<p>LibrIQ began with a family search. Someone close to us was looking for a book, and the question was simple: where can we read it, legally and without paying?</p>
<p>The answer was not simple. Classic works are free to read, but scattered across dozens of sites, mostly in other languages. Newer books sit on the shelves of city libraries, but their catalogues need the exact title of the translation. And a search engine leads most easily to pirate sites.</p>
<p>So a small tool was made for family and friends: you ask in your own words, and it searches legal sources and libraries for you. When others started using it, it became clear the same need exists everywhere. A family search grew into a project.</p>

<h2>Mission</h2>
<p class="quote">Knowledge is power that opens paths to freedom and growth.</p>
<p>LibrIQ makes knowledge easier to reach: it helps people find legal and publicly available books, research papers, articles and audiobooks. We want a better world and people free from the bondage of ignorance.</p>

<h2>Vision</h2>
<p>A world where reaching a book or knowledge honestly is easier than through piracy. What matters to us:</p>
<ul>
  <li><b>Respect for authors and their rights.</b> Every book is years of someone's work. For copyrighted works LibrIQ points to libraries, not unauthorised copies.</li>
  <li><b>Legality and honesty.</b> We only recommend the public domain, open access and library lending.</li>
  <li><b>Safety.</b> Pirate sites often spread viruses and other malware. Legal sources protect both the reader and their device.</li>
  <li><b>Reading and learning for everyone.</b> When knowledge is easier to find, people read and learn more.</li>
</ul>

<h2>Who it is for</h2>
<p>LibrIQ is made first of all for Croatia and the region: it searches city libraries in Croatia and library catalogues in Bosnia and Herzegovina, Serbia, Montenegro, Slovenia and North Macedonia. Anyone can use it, anywhere, in Croatian or English.</p>

<h2>Who is behind it</h2>
<p>The project is run by <a href="https://institut-ime.hr">Institut za medije</a> (Institute for Media), an association that studies media and their role in a democratic society.</p>
<div class="people">
  <div class="card"><b>Prof. Sead Alić, PhD</b><span>President, Institut za medije</span></div>
  <div class="card"><b>Mirsad Dubravić</b><span>Secretary, Institut za medije; develops LibrIQ</span></div>
</div>

<h2>Open about artificial intelligence</h2>
<p>LibrIQ uses artificial intelligence (Claude, by Anthropic) in two places:</p>
<ul>
  <li><b>In the app</b>, AI understands the question, builds a search for each catalogue and summarises the results. It only recommends what the search actually found and never invents titles.</li>
  <li><b>In development</b>, AI helps write code. A person reviews, tests and publishes every change.</li>
</ul>

<h2>What LibrIQ is not</h2>
<p>LibrIQ does not store books, sells nothing, shows no ads and does not track users. Only questions and result counts are logged, without IP addresses, to improve the sources.</p>
<p><a class="btn" href="/podrzi">Support &amp; join</a><a class="btn ghost" href="/plan-razvoja">Roadmap</a></p>
</div>
"""

ROADMAP = """
<div data-l="hr">
<h1>Plan razvoja</h1>
<p class="lead">Što je napravljeno, na čemu radimo i što planiramo. Redoslijed ovisi o vremenu i sredstvima, a prijedlozi su dobrodošli.</p>

<h2>Napravljeno</h2>
<ul class="road done">
  <li><div>AI pretraga koja prvo razumije pitanje, a kod nejasnih pitanja ponudi izbor</div></li>
  <li><div>Posebni upiti za svaki katalog: međunarodne izvore, domaća izdanja, znanstvene radove i knjižnice</div></li>
  <li><div>26 gradskih knjižnica u Hrvatskoj, NSK i BUKINET, COBISS za BiH, Srbiju, Crnu Goru, Sloveniju i Sj. Makedoniju te WorldCat</div></li>
  <li><div>Napredna pretraga: autor, država, grad, godina izdanja, publika, samo besplatno</div></li>
  <li><div>Upute za besplatnu e-posudbu e-knjiga i zvučnih knjiga u knjižnicama</div></li>
  <li><div>Moja polica, dijeljenje pretrage linkom, hrvatsko i englesko sučelje</div></li>
  <li><div>Instalacija na mobitel kao aplikacija</div></li>
</ul>

<h2>U izradi</h2>
<ul class="road now">
  <li><div>Otvoreni kod i poziv suradnicima</div></li>
  <li><div>Donacije preko Instituta za medije</div></li>
  <li><div>Suradnja s knjižnicama: bolja pretraga njihovih kataloga</div></li>
</ul>

<h2>Planirano</h2>
<ul class="road">
  <li><div><b>Više knjižnica po gradovima</b> u Hrvatskoj i regiji (npr. Osijek i Zadar, gradske knjižnice u BiH i Srbiji)</div></li>
  <li><div><b>Dostupnost u knjižnici</b>: je li knjiga trenutno na polici, ako nam knjižnice to omoguće</div></li>
  <li><div><b>Lektira</b>: brzi put do školske lektire u knjižnici i u javnom dobru</div></li>
  <li><div><b>Dan javnog dobra</b>: svakog 1. siječnja popis autora čija djela postaju slobodna</div></li>
  <li><div><b>Više jezika</b> sučelja iz regije</div></li>
  <li><div><b>Pristupačnost</b> za slabovidne i korisnike čitača zaslona</div></li>
  <li><div><b>Radionice</b> medijske i informacijske pismenosti: kako prepoznati legalan i siguran izvor</div></li>
</ul>

<h2>Predloži nešto</h2>
<p>Imaš ideju, znaš za dobar izvor ili si naišao/la na grešku? Javi nam na <a href="https://github.com/mdubravic83/knjigotrazilica/issues/new/choose">GitHubu</a> ili preko <a href="https://institut-ime.hr/contact/">kontakta Instituta</a>.</p>
<p><a class="btn" href="/podrzi">Podrži i sudjeluj</a></p>
</div>

<div data-l="en">
<h1>Roadmap</h1>
<p class="lead">What is done, what we are working on and what we plan. The order depends on time and resources, and suggestions are welcome.</p>

<h2>Done</h2>
<ul class="road done">
  <li><div>AI search that first understands the question and offers choices when it is ambiguous</div></li>
  <li><div>A separate query for each catalogue: international sources, local editions, research papers and libraries</div></li>
  <li><div>26 city libraries in Croatia, NSK and BUKINET, COBISS for Bosnia and Herzegovina, Serbia, Montenegro, Slovenia and North Macedonia, and WorldCat</div></li>
  <li><div>Advanced search: author, country, city, publication year, audience, free only</div></li>
  <li><div>How-to for free library e-book and audiobook lending</div></li>
  <li><div>My shelf, shareable search links, Croatian and English interface</div></li>
  <li><div>Installable on phones as an app</div></li>
</ul>

<h2>In progress</h2>
<ul class="road now">
  <li><div>Open source code and a call for contributors</div></li>
  <li><div>Donations through Institut za medije</div></li>
  <li><div>Working with libraries to search their catalogues better</div></li>
</ul>

<h2>Planned</h2>
<ul class="road">
  <li><div><b>More city libraries</b> in Croatia and the region (e.g. Osijek and Zadar, city libraries in Bosnia and Herzegovina and Serbia)</div></li>
  <li><div><b>Library availability</b>: whether a book is on the shelf right now, if libraries allow it</div></li>
  <li><div><b>School reading lists</b>: a quick way to required reading in libraries and the public domain</div></li>
  <li><div><b>Public Domain Day</b>: every 1 January, the authors whose works become free</div></li>
  <li><div><b>More interface languages</b> from the region</div></li>
  <li><div><b>Accessibility</b> for people with low vision and screen reader users</div></li>
  <li><div><b>Workshops</b> on media and information literacy: how to recognise a legal and safe source</div></li>
</ul>

<h2>Suggest something</h2>
<p>Have an idea, know a good source or found a bug? Tell us on <a href="https://github.com/mdubravic83/knjigotrazilica/issues/new/choose">GitHub</a> or through the <a href="https://institut-ime.hr/contact/">Institute's contact page</a>.</p>
<p><a class="btn" href="/podrzi">Support &amp; join</a></p>
</div>
"""

SUPPORT = """
<div data-l="hr">
<h1>Podrži i sudjeluj</h1>
<p class="lead">LibrIQ je besplatan i takav će ostati, bez oglasa i bez praćenja. Ali razvoj i održavanje traže vrijeme i sredstva.</p>

<h2>Na što idu sredstva</h2>
<ul>
  <li><b>Obrada pitanja umjetnom inteligencijom</b>: svako pitanje ima malu cijenu.</li>
  <li><b>Poslužitelji i domena.</b></li>
  <li><b>Razvoj i održavanje</b>: novi katalozi, ispravci kad knjižnice promijene svoje stranice, nove mogućnosti.</li>
  <li><b>Suradnja s knjižnicama i radionice</b> medijske i informacijske pismenosti.</li>
</ul>

<h2>Doniraj</h2>
<p>Donacije prima <a href="https://institut-ime.hr">Institut za medije</a>, nositelj projekta, i koristi ih namjenski za razvoj i održavanje LibrIQ-a.</p>
<div class="card pay">
  <h3>Uplata na račun</h3>
  <dl class="bank">
    <dt>Primatelj</dt><dd>IME – Institut za medije<br>Petrovogorska 16A, 10000 Zagreb</dd>
    <dt>IBAN</dt><dd><code id="iban-hr">HR90 2484 0081 1073 8885 0</code> <button type="button" class="copy" data-copy="HR9024840081107388850" data-done="Kopirano">Kopiraj</button></dd>
    <dt>Banka</dt><dd>Raiffeisenbank Austria d.d., Zagreb · SWIFT/BIC <code>RZBHHR2X</code></dd>
    <dt>Model i poziv na broj</dt><dd>HR99</dd>
    <dt>Opis plaćanja</dt><dd>Donacija za LibrIQ</dd>
    <dt>OIB</dt><dd>27105220463</dd>
  </dl>
  <div class="codes">
    <figure><img src="img/donacija-hub3.png" alt="2D kod za plaćanje (HUB3) s podacima za donaciju" width="686" height="146"><figcaption>Skeniraj u mobilnom bankarstvu hrvatske banke (Uplatnica / Plati skeniranjem). Iznos upiši sam/a.</figcaption></figure>
    <figure class="qr"><img src="img/donacija-epc.svg" alt="QR kod za SEPA uplatu (EPC)" width="180" height="180"><figcaption>Za banke u drugim zemljama EU (SEPA QR).</figcaption></figure>
  </div>
  <h3>Kartica</h3>
  <p class="pending">Plaćanje karticom uskoro.</p>
</div>

<h2>Pridruži se</h2>
<p>Ne treba znati programirati da bi se pomoglo.</p>
<h3>Knjižničari</h3>
<p>Pomozite nam bolje pretraživati vaš katalog: kako vodite prijevode i imena autora, koji izvori nedostaju, kako najlakše doći do e-posudbe.</p>
<h3>Programeri</h3>
<p>Kod je otvoren (licenca AGPL-3.0). Upute su u <a href="https://github.com/mdubravic83/knjigotrazilica/blob/main/CONTRIBUTING.md">CONTRIBUTING.md</a>, a zadaci u <a href="https://github.com/mdubravic83/knjigotrazilica/issues">Issues</a>.</p>
<h3>Prevoditelji, testeri i čitatelji</h3>
<p>Prevedite sučelje, javite grešku ili predložite legalan izvor koji poznajete.</p>
<h3>Partneri</h3>
<p>Knjižnice, škole, udruge, nakladnici otvorenog pristupa i fondovi koji podržavaju čitanje, pristup znanju i medijsku pismenost.</p>
<p><a class="btn" href="https://github.com/mdubravic83/knjigotrazilica">Kod na GitHubu</a><a class="btn ghost" href="https://institut-ime.hr/contact/">Kontakt Instituta</a></p>
</div>

<div data-l="en">
<h1>Support &amp; join</h1>
<p class="lead">LibrIQ is free and will stay free, with no ads and no tracking. But developing and running it takes time and resources.</p>

<h2>Where support goes</h2>
<ul>
  <li><b>AI processing of questions</b>: every question has a small cost.</li>
  <li><b>Servers and the domain.</b></li>
  <li><b>Development and maintenance</b>: new catalogues, fixes when libraries change their sites, new features.</li>
  <li><b>Working with libraries and workshops</b> on media and information literacy.</li>
</ul>

<h2>Donate</h2>
<p>Donations are received by <a href="https://institut-ime.hr">Institut za medije</a>, which runs the project, and are used specifically for developing and running LibrIQ.</p>
<div class="card pay">
  <h3>Bank transfer</h3>
  <dl class="bank">
    <dt>Recipient</dt><dd>IME – Institut za medije<br>Petrovogorska 16A, 10000 Zagreb</dd>
    <dt>IBAN</dt><dd><code id="iban-en">HR90 2484 0081 1073 8885 0</code> <button type="button" class="copy" data-copy="HR9024840081107388850" data-done="Copied">Copy</button></dd>
    <dt>Bank</dt><dd>Raiffeisenbank Austria d.d., Zagreb · SWIFT/BIC <code>RZBHHR2X</code></dd>
    <dt>Reference</dt><dd>HR99</dd>
    <dt>Payment description</dt><dd>Donacija za LibrIQ (donation for LibrIQ)</dd>
    <dt>OIB</dt><dd>27105220463</dd>
  </dl>
  <div class="codes">
    <figure><img src="img/donacija-hub3.png" alt="HUB3 payment barcode with the donation details" width="686" height="146"><figcaption>Scan with a Croatian mobile banking app. Enter the amount yourself.</figcaption></figure>
    <figure class="qr"><img src="img/donacija-epc.svg" alt="SEPA payment QR code (EPC)" width="180" height="180"><figcaption>For banks in other EU countries (SEPA QR).</figcaption></figure>
  </div>
  <h3>Card</h3>
  <p class="pending">Card payments coming soon.</p>
</div>

<h2>Join us</h2>
<p>You don't need to code to help.</p>
<h3>Librarians</h3>
<p>Help us search your catalogue better: how you record translations and author names, which sources are missing, the easiest way to e-lending.</p>
<h3>Developers</h3>
<p>The code is open (AGPL-3.0 licence). See <a href="https://github.com/mdubravic83/knjigotrazilica/blob/main/CONTRIBUTING.md">CONTRIBUTING.md</a> and the <a href="https://github.com/mdubravic83/knjigotrazilica/issues">Issues</a>.</p>
<h3>Translators, testers and readers</h3>
<p>Translate the interface, report a bug or suggest a legal source you know.</p>
<h3>Partners</h3>
<p>Libraries, schools, associations, open-access publishers and funds that support reading, access to knowledge and media literacy.</p>
<p><a class="btn" href="https://github.com/mdubravic83/knjigotrazilica">Code on GitHub</a><a class="btn ghost" href="https://institut-ime.hr/contact/">Contact the Institute</a></p>
</div>
"""

PAGES = [
    ("o-projektu", "O projektu", "About", "Kako je nastao LibrIQ, misija, vizija i tko stoji iza projekta.", ABOUT),
    ("plan-razvoja", "Plan razvoja", "Roadmap", "Što je u LibrIQ-u napravljeno, na čemu radimo i što planiramo.", ROADMAP),
    ("podrzi", "Podrži i sudjeluj", "Support & join", "Kako podržati LibrIQ donacijom ili se pridružiti projektu.", SUPPORT),
]
import importlib.util, os
_spec = importlib.util.spec_from_file_location("legal_content", os.path.join(os.path.dirname(__file__), "legal_content.py"))
_lc = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(_lc)
# Pravne stranice ostaju nacrt dok god sadrže nepotvrđene podatke (TODO).
PAGES += [
    ("pravne-informacije", "Pravne informacije", "Legal information", "Podaci o pružatelju usluge, uvjeti korištenja i prijava sporne poveznice.", _lc.LEGAL),
    ("privatnost", "Privatnost", "Privacy", "Koje podatke LibrIQ obrađuje, zašto i koja su tvoja prava.", _lc.PRIVACY),
]
if "mark class=\"todo\"" not in _lc.LEGAL + _lc.PRIVACY:
    LEGAL_LINKS = '  <p><a href="/pravne-informacije"><span data-l="hr">Pravne informacije</span><span data-l="en">Legal information</span></a> · <a href="/privatnost"><span data-l="hr">Privatnost</span><span data-l="en">Privacy</span></a></p>'
for slug, th, te, d, body in PAGES:
    draft = "mark class=\"todo\"" in body
    open(f"{ROOT}/{slug}.html", "w").write(page(slug, th, te, d, body, draft))
    print("napisano", slug, "(NACRT, ima TODO)" if draft else "")
