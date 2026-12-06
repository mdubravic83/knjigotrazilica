# Sadržaj pravnih stranica. TODO(...) označava podatke koje vlasnik još treba potvrditi.
def T(x):
    return f'<mark class="todo">{x}</mark>'

INST_HR = "Institut za medije za Srednju i Jugoistočnu Europu (IME)"

LEGAL = f"""
<div data-l="hr">
<h1>Pravne informacije</h1>
<p class="lead">Podaci o pružatelju usluge, uvjeti korištenja i postupak za nositelje autorskih prava.</p>

<h2>Pružatelj usluge</h2>
<dl class="bank">
  <dt>Naziv</dt><dd>{INST_HR}</dd>
  <dt>Pravni oblik</dt><dd>udruga</dd>
  <dt>Sjedište</dt><dd>Petrovogorska 16A, 10000 Zagreb, Hrvatska</dd>
  <dt>OIB</dt><dd>27105220463</dd>
  <dt>Registar udruga RH</dt><dd>{T("registarski broj")}</dd>
  <dt>Registar neprofitnih organizacija</dt><dd>{T("RNO broj")}</dd>
  <dt>Osoba ovlaštena za zastupanje</dt><dd>{T("ime i funkcija")}</dd>
  <dt>Kontakt</dt><dd>{T("e-adresa")} · <a href="https://institut-ime.hr/contact/">institut-ime.hr</a></dd>
  <dt>Žiro račun</dt><dd>HR90 2484 0081 1073 8885 0, Raiffeisenbank Austria d.d.</dd>
  <dt>Razvoj i tehničko uređivanje</dt><dd>Mirsad Dubravić, tajnik Instituta</dd>
</dl>
<p>LibrIQ je neprofitni projekt Instituta i ništa ne prodaje.</p>

<h2>Uvjeti korištenja</h2>
<ul>
  <li><b>Besplatno i nekomercijalno.</b> Korištenje LibrIQ-a je besplatno, bez registracije i bez oglasa.</li>
  <li><b>Što LibrIQ radi.</b> LibrIQ pretražuje javno dostupne izvore i kataloge te prikazuje poveznice na njih. Na LibrIQ-u nisu pohranjene knjige ni drugi sadržaji trećih strana.</li>
  <li><b>Samo legalni izvori.</b> Preporučujemo isključivo djela u javnom dobru, radove u otvorenom pristupu i posudbu kroz knjižnice. Piratske izvore svjesno ne prikazujemo.</li>
  <li><b>Umjetna inteligencija može pogriješiti.</b> Odgovore sastavlja AI model na temelju rezultata pretrage. Prije oslanjanja na odgovor provjeri izvor, uvjete korištenja djela i status autorskih prava.</li>
  <li><b>Vanjske stranice.</b> Za sadržaj, dostupnost i pravila stranica na koje vode poveznice odgovorni su njihovi vlasnici.</li>
  <li><b>Bez jamstva.</b> Uslugu pružamo „kakva jest”, bez jamstva neprekidne dostupnosti, potpunosti ili točnosti rezultata.</li>
  <li><b>Primjereno korištenje.</b> Nije dopušteno automatizirano masovno slanje upita, zaobilaženje ograničenja ni korištenje usluge za nezakonite svrhe. Za zaštitu usluge vrijede dnevna ograničenja broja pitanja.</li>
  <li><b>Izmjene.</b> Uvjete možemo mijenjati. Vrijedi inačica objavljena na ovoj stranici.</li>
  <li><b>Mjerodavno pravo.</b> Primjenjuje se pravo Republike Hrvatske.</li>
</ul>

<h2>Autorska prava i prijava sporne poveznice</h2>
<p>Poštujemo prava autora i nakladnika. Ako smatrate da poveznica ili opis na LibrIQ-u vodi na sadržaj koji krši vaša prava, javite nam se na {T("e-adresa")} i navedite:</p>
<ul>
  <li>poveznicu ili pitanje na LibrIQ-u na koje se prijava odnosi,</li>
  <li>djelo i osnovu vašeg prava,</li>
  <li>vaše podatke za kontakt.</li>
</ul>
<p>Prijavu ćemo provjeriti bez odgode i spornu poveznicu ili izvor ukloniti iz LibrIQ-a.</p>

<h2>Licence</h2>
<p>Izvorni kod LibrIQ-a objavljen je pod licencom <a href="https://github.com/mdubravic83/knjigotrazilica/blob/main/LICENSE">GNU AGPL-3.0</a>. Ime LibrIQ i logo pripadaju Institutu i nisu obuhvaćeni licencom koda. Fontovi Newsreader i Public Sans objavljeni su pod licencom SIL Open Font License 1.1. Bibliografski podaci u rezultatima potječu iz navedenih izvora i podliježu njihovim uvjetima.</p>

<h2>Donacije</h2>
<p>Donacije prima Institut i koristi ih namjenski za razvoj i održavanje LibrIQ-a, u skladu sa statutom i propisima o financijskom poslovanju neprofitnih organizacija. Donacija ne daje pravo na protučinidbu. Na zahtjev izdajemo potvrdu o primljenoj donaciji.</p>

<h2>Pristupačnost</h2>
<p>Trudimo se da LibrIQ bude upotrebljiv svima: stranica radi na mobitelu, podržava povećanje teksta, tamni način i čitače zaslona. Ako naiđete na prepreku, javite nam se i ispravit ćemo je.</p>
<p class="meta">Posljednja izmjena: 6. prosinca 2026.</p>
</div>

<div data-l="en">
<h1>Legal information</h1>
<p class="lead">Provider details, terms of use and the procedure for rights holders. The Croatian version prevails.</p>

<h2>Service provider</h2>
<dl class="bank">
  <dt>Name</dt><dd>{INST_HR}</dd>
  <dt>Legal form</dt><dd>association (udruga)</dd>
  <dt>Registered office</dt><dd>Petrovogorska 16A, 10000 Zagreb, Croatia</dd>
  <dt>Personal ID no. (OIB)</dt><dd>27105220463</dd>
  <dt>Register of Associations</dt><dd>{T("registration no.")}</dd>
  <dt>Register of Non-profit Organisations</dt><dd>{T("RNO no.")}</dd>
  <dt>Legal representative</dt><dd>{T("name and role")}</dd>
  <dt>Contact</dt><dd>{T("email")} · <a href="https://institut-ime.hr/contact/">institut-ime.hr</a></dd>
  <dt>Bank account</dt><dd>HR90 2484 0081 1073 8885 0, Raiffeisenbank Austria d.d.</dd>
  <dt>Development and technical editing</dt><dd>Mirsad Dubravić, Secretary of the Institute</dd>
</dl>
<p>LibrIQ is a non-profit project of the Institute and sells nothing.</p>

<h2>Terms of use</h2>
<ul>
  <li><b>Free and non-commercial.</b> LibrIQ is free to use, with no sign-up and no ads.</li>
  <li><b>What LibrIQ does.</b> LibrIQ searches publicly available sources and catalogues and shows links to them. No books or other third-party content are stored on LibrIQ.</li>
  <li><b>Legal sources only.</b> We only recommend public-domain works, open-access works and library lending. We do not knowingly show pirate sources.</li>
  <li><b>AI can make mistakes.</b> Answers are written by an AI model from the search results. Check the source, the terms of use and the copyright status before relying on an answer.</li>
  <li><b>External sites.</b> Linked sites are responsible for their own content, availability and rules.</li>
  <li><b>No warranty.</b> The service is provided "as is", without any guarantee of uninterrupted availability, completeness or accuracy.</li>
  <li><b>Fair use.</b> Automated bulk queries, circumventing limits and unlawful use are not allowed. Daily question limits protect the service.</li>
  <li><b>Changes.</b> We may change these terms. The version published on this page applies.</li>
  <li><b>Governing law.</b> The law of the Republic of Croatia applies.</li>
</ul>

<h2>Copyright and reporting a link</h2>
<p>We respect the rights of authors and publishers. If you believe a link or description on LibrIQ leads to content that infringes your rights, write to {T("email")} with:</p>
<ul>
  <li>the link or question on LibrIQ concerned,</li>
  <li>the work and the basis of your right,</li>
  <li>your contact details.</li>
</ul>
<p>We will review the report without delay and remove the link or source from LibrIQ.</p>

<h2>Licences</h2>
<p>LibrIQ's source code is published under the <a href="https://github.com/mdubravic83/knjigotrazilica/blob/main/LICENSE">GNU AGPL-3.0</a>. The LibrIQ name and logo belong to the Institute and are not covered by the code licence. The Newsreader and Public Sans fonts are under the SIL Open Font License 1.1. Bibliographic data in the results come from the listed sources and are subject to their terms.</p>

<h2>Donations</h2>
<p>Donations are received by the Institute and used specifically for developing and running LibrIQ, in line with its statute and the rules on financial operations of non-profit organisations. A donation does not entitle the donor to anything in return. We issue a confirmation of the donation on request.</p>

<h2>Accessibility</h2>
<p>We want LibrIQ to work for everyone: it works on phones and supports text zoom, dark mode and screen readers. If you run into a barrier, tell us and we will fix it.</p>
<p class="meta">Last updated: 6 December 2026.</p>
</div>
"""

PRIVACY = f"""
<div data-l="hr">
<h1>Privatnost</h1>
<p class="lead">LibrIQ ne traži prijavu, ne koristi kolačiće za praćenje, nema oglasa ni analitike. Ovdje piše točno što se obrađuje i zašto.</p>

<h2>Voditelj obrade</h2>
<p>{INST_HR}, Petrovogorska 16A, 10000 Zagreb, OIB 27105220463. Kontakt za pitanja o osobnim podacima: {T("e-adresa")}.</p>

<h2>Što obrađujemo</h2>
<h3>1. Pitanja koja postaviš</h3>
<p>Tekst pitanja, odabrani filteri i grad šalju se našem poslužitelju radi pretrage. Za poboljšanje izvora čuvamo tekst pitanja i broj pronađenih rezultata do 120 dana, <b>bez imena i bez IP adrese</b>. Odgovor na isto pitanje privremeno se čuva do 6 sati da se ne bi ponovno obrađivao.</p>
<p><b>Ne upisuj osobne podatke u pitanja.</b> Ako ih ipak upišeš, mogu završiti u spomenutom zapisu pitanja.</p>

<h3>2. IP adresa</h3>
<p>IP adresa je tehnički nužna za isporuku stranice i odgovora. Ne spremamo je. Za dnevno ograničenje broja pitanja koristimo jednosmjerni sažetak IP adrese koji se mijenja svaki dan i briše nakon 48 sati, pa se iz njega adresa ne može doznati.</p>

<h3>3. Podaci u tvom pregledniku</h3>
<p>Tema, jezik, grad, država, filteri, zadnje pretrage i „Moja polica” spremaju se samo u tvom pregledniku (lokalna pohrana). Ne šaljemo ih nikamo, osim grada i filtera uz pitanje. Brišeš ih brisanjem podataka stranice u pregledniku. To nisu kolačići za praćenje i za njih ne treba privola jer su nužni za funkcije koje sam/a biraš.</p>

<h3>4. Donacije</h3>
<p>Kod uplate Institut od banke dobiva ime i podatke o računu uplatitelja. Te podatke koristimo samo za evidenciju donacija i potvrde, a čuvamo ih u rokovima propisanim za knjigovodstvene isprave neprofitnih organizacija.</p>

<h3>5. Kontakt i prijave</h3>
<p>Ako nam pišeš e-poštom ili prijaviš grešku na GitHubu, obrađujemo podatke koje pošalješ samo da bismo odgovorili. Za GitHub vrijede pravila GitHuba.</p>

<h2>Pravna osnova</h2>
<ul>
  <li>pružanje usluge, zaštita od zlouporabe i poboljšanje izvora: legitimni interes (čl. 6. st. 1. t. (f) GDPR-a);</li>
  <li>evidencija donacija: pravna obveza (čl. 6. st. 1. t. (c) GDPR-a).</li>
</ul>

<h2>Izvršitelji obrade</h2>
<ul>
  <li><b>Cloudflare, Inc.</b>: poslužitelji, isporuka stranice i zaštita od napada.</li>
  <li><b>Anthropic PBC</b>: AI model Claude koji obrađuje tekst pitanja i rezultata. Prema Anthropicovim uvjetima za poslovne korisnike, podaci poslani preko API-ja ne koriste se za treniranje modela.</li>
</ul>
<p>Oba pružatelja mogu obrađivati podatke izvan Europskog gospodarskog prostora (u SAD-u), uz zaštitne mjere iz poglavlja V. GDPR-a. Pretraga šalje sam upit (bez podataka o tebi) javnim katalozima i izvorima navedenima u rezultatima. Fontovi i sve ostalo učitavaju se izravno s LibrIQ-a.</p>

<h2>Tvoja prava</h2>
<p>Imaš pravo na pristup, ispravak, brisanje i ograničenje obrade te pravo na prigovor. Budući da pitanja ne povezujemo s osobom, često te ne možemo prepoznati u zapisima. Ako nam pošalješ točan tekst pitanja i približno vrijeme, potražit ćemo ga i obrisati. Pritužbu možeš podnijeti Agenciji za zaštitu osobnih podataka (AZOP), Selska cesta 136, 10000 Zagreb, <a href="https://azop.hr">azop.hr</a>.</p>
<p class="meta">Posljednja izmjena: 6. prosinca 2026.</p>
</div>

<div data-l="en">
<h1>Privacy</h1>
<p class="lead">LibrIQ requires no sign-up and uses no tracking cookies, ads or analytics. This page says exactly what is processed and why. The Croatian version prevails.</p>

<h2>Controller</h2>
<p>{INST_HR}, Petrovogorska 16A, 10000 Zagreb, Croatia, OIB 27105220463. Contact for data protection questions: {T("email")}.</p>

<h2>What we process</h2>
<h3>1. Your questions</h3>
<p>The question text, chosen filters and city are sent to our server to run the search. To improve the sources we keep the question text and the number of results for up to 120 days, <b>without names or IP addresses</b>. The answer to the same question is cached for up to 6 hours.</p>
<p><b>Do not put personal data in your questions.</b> If you do, it may end up in that question log.</p>

<h3>2. IP address</h3>
<p>Your IP address is technically needed to deliver the page and answers. We do not store it. For the daily question limit we use a one-way hash of the IP address that changes every day and is deleted after 48 hours, so the address cannot be recovered from it.</p>

<h3>3. Data in your browser</h3>
<p>Theme, language, city, country, filters, recent searches and "My shelf" are stored only in your browser (local storage). We send none of it anywhere, except the city and filters with a question. You remove them by clearing the site's data in your browser. These are not tracking cookies and need no consent, as they are needed for features you choose.</p>

<h3>4. Donations</h3>
<p>For a bank transfer, the Institute receives the payer's name and account details from the bank. We use them only to record donations and issue confirmations, and keep them for the periods required for accounting records of non-profit organisations.</p>

<h3>5. Contact and reports</h3>
<p>If you email us or report an issue on GitHub, we process what you send only to reply. GitHub's own terms apply on GitHub.</p>

<h2>Legal basis</h2>
<ul>
  <li>providing the service, preventing abuse and improving sources: legitimate interest (Art. 6(1)(f) GDPR);</li>
  <li>recording donations: legal obligation (Art. 6(1)(c) GDPR).</li>
</ul>

<h2>Processors</h2>
<ul>
  <li><b>Cloudflare, Inc.</b>: hosting, delivery and attack protection.</li>
  <li><b>Anthropic PBC</b>: the Claude AI model that processes question and result text. Under Anthropic's commercial terms, data sent through the API is not used to train models.</li>
</ul>
<p>Both may process data outside the European Economic Area (in the US), with safeguards under Chapter V of the GDPR. The search sends only the query (no data about you) to the public catalogues and sources shown in the results. Fonts and everything else load directly from LibrIQ.</p>

<h2>Your rights</h2>
<p>You have the right of access, rectification, erasure and restriction, and the right to object. Since questions are not linked to a person, we often cannot identify you in the logs. If you send us the exact question text and approximate time, we will find and delete it. You can lodge a complaint with the Croatian Personal Data Protection Agency (AZOP), Selska cesta 136, 10000 Zagreb, <a href="https://azop.hr">azop.hr</a>.</p>
<p class="meta">Last updated: 6 December 2026.</p>
</div>
"""
