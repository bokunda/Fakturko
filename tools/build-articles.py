"""Generiše clanci/*.html, clanci/index.html, sitemap.xml i robots.txt.
Pokretanje iz korena repoa:  python tools/build-articles.py
Članci se pišu ovde (lista A), a HTML se generiše i komituje."""
import json, os, html

SITE = 'https://fakturko.bitcrafta.com/'
DATE = '2026-12-19'  # podrazumevano, ako članak nema svoj datum
MESECI = ['januar', 'februar', 'mart', 'april', 'maj', 'jun', 'jul', 'avgust', 'septembar', 'oktobar', 'novembar', 'decembar']
def sr_date(iso):
    y, m, d = iso.split('-')
    return f'{int(d)}. {MESECI[int(m) - 1]} {y}.'

A = []

A.append(dict(
slug='kako-napraviti-fakturu-preduzetnik',
date='2026-11-30',
title='Kako napraviti fakturu kao preduzetnik: šta sve mora da piše',
desc='Koji podaci idu na fakturu preduzetnika van sistema PDV-a, kako da numerišeš fakture i koje greške najčešće vraćaju fakturu na ispravku.',
lede='Faktura je kratak dokument, ali svaki podatak na njoj ima svrhu. Evo šta preduzetnik van sistema PDV-a stavlja na fakturu i kako da je napraviš za par minuta.',
body='''
<p>Ako si preduzetnik, paušalac ili na knjigama, i nisi u sistemu PDV-a, faktura ti služi kao dokaz da si izvršio uslugu i osnov po kom te klijent plaća. Klijentov knjigovođa će je proknjižiti, a banka je ponekad traži kad stigne uplata iz inostranstva. Zato je važno da sadrži sve podatke i da je numerisana bez rupa.</p>

<h2>Podaci koje faktura treba da sadrži</h2>
<h3>O tebi (pružaocu usluge)</h3>
<ul>
<li><b>Pun naziv preduzetnika</b>, onako kako piše u rešenju APR-a, na primer „Petar Petrović PR Računarsko programiranje Primer Beograd“.</li>
<li><b>Adresa sedišta.</b></li>
<li><b>PIB</b> (poreski identifikacioni broj) i <b>MB</b> (matični broj).</li>
<li><b>Broj tekućeg računa</b> na koji klijent uplaćuje.</li>
<li>Kontakt (telefon, email) nije obavezan, ali olakšava klijentu da te pronađe.</li>
</ul>
<h3>O klijentu</h3>
<ul>
<li>Naziv firme, adresa, PIB i MB. Ako je klijent fizičko lice, dovoljni su ime i adresa.</li>
</ul>
<h3>O samoj fakturi</h3>
<ul>
<li><b>Broj fakture</b>, jedinstven i u kontinuitetu.</li>
<li><b>Datum izdavanja</b> i <b>datum prometa</b> (kada je usluga izvršena), kao i <b>mesto prometa</b>.</li>
<li><b>Opis usluge</b>, jedinica mere, količina, cena i iznos.</li>
<li><b>Ukupan iznos za uplatu</b> i valuta.</li>
<li><b>Rok plaćanja.</b></li>
<li><b>Napomena o PDV-u.</b> Preduzetnik koji nije u sistemu PDV-a ne obračunava PDV i to navodi na fakturi, obično ovako: „Po osnovu Zakona o PDV-u, član 33, stav 1, preduzetnik nije u sistemu PDV-a.“</li>
</ul>
<p class="note">Tačan spisak zavisi od tvog statusa i od propisa koji važe u trenutku izdavanja. Kad praviš šablon, pokaži ga jednom svom knjigovođi. Posle toga ga samo koristiš.</p>

<h2>Kako da numerišeš fakture</h2>
<p>Najvažnije je da brojevi idu redom i da nijedan ne nedostaje. Često se koristi format <code>redni broj/godina</code> (npr. <code>12/2026</code>) ili format sa datumom, <code>YYYYMMDD/N</code>, gde je N redni broj fakture izdate tog dana (npr. <code>20261127/1</code>). Drugi format odmah pokazuje kad je faktura izdata, i ne moraš da pamtiš poslednji broj iz prošlog meseca.</p>
<p>Ako pogrešiš na izdatoj fakturi, ne briši je i ne koristi isti broj za drugu. Dogovori se sa klijentom i knjigovođom: obično se izdaje knjižno odobrenje ili nova faktura uz storno stare.</p>

<h2>Da li su potrebni pečat i potpis?</h2>
<p>Preduzetnici i firme u Srbiji više nisu obavezni da koriste pečat. Na fakturi se često piše napomena „Faktura je važeća bez pečata i potpisa“. Ako klijent iz nekog razloga traži potpis, potpiši odštampanu fakturu ili PDF.</p>

<h2>Najčešće greške</h2>
<ul>
<li>Skraćen ili pogrešan naziv preduzetnika, koji se ne slaže sa APR-om.</li>
<li>Pogrešan PIB klijenta, zbog kog njihov knjigovođa vraća fakturu.</li>
<li>Pogrešan broj računa ili pogrešna cifra u kontrolnom broju, pa uplata ne prolazi.</li>
<li>Nedostaje datum prometa ili napomena o PDV-u.</li>
<li>Preskočen broj fakture ili dva puta isti broj.</li>
</ul>

<h2>Kako to izgleda u Fakturku</h2>
<p>U <a href="../">Fakturku</a> jednom uneseš svoje podatke, račun i klijente, a oni ostaju sačuvani u pregledaču. Za svaku novu fakturu izabereš klijenta, upišeš iznos i dobiješ A4 fakturu sa svim poljima iz ovog spiska, brojem po formatu <code>YYYYMMDD/N</code> i napomenom o PDV-u. Aplikacija proverava kontrolni broj računa i na fakturu dodaje <a href="ips-qr-kod-na-fakturi.html">IPS QR kod</a>, pa klijent plaća bez prepisivanja.</p>
''',
related=['ips-qr-kod-na-fakturi', 'sef-e-fakture-preduzetnik'],
))

A.append(dict(
slug='ips-qr-kod-na-fakturi',
date='2026-12-03',
title='IPS QR kod na fakturi: šta je i zašto ga dodati',
desc='Šta je NBS IPS QR kod, koje podatke sadrži, kako ga klijent koristi za plaćanje i kako da ga dodaš na fakturu besplatno.',
lede='IPS QR kod pretvara uplatu fakture u jedan sken: klijent ga uslika u aplikaciji banke i nalog je popunjen. Evo kako radi i šta treba da sadrži.',
body='''
<p>IPS je sistem Narodne banke Srbije za instant plaćanja. Novac stiže za par sekundi, bilo kog dana i u bilo koje doba. NBS je propisala i standard za QR kod koji nosi podatke za plaćanje. Kad je takav kod na fakturi, klijent ne mora da prepisuje broj računa, iznos i poziv na broj, pa nema ni grešaka pri prepisivanju.</p>

<h2>Šta sadrži IPS QR kod</h2>
<p>Kod je običan tekst sa poljima odvojenim uspravnom crtom. Za račune i fakture koristi se oznaka <code>K:PR</code>. Primer:</p>
<pre>K:PR|V:01|C:1|R:160000000012345654|N:Petar Petrović PR Primer, Beograd|I:RSD120000,00|P:PRIMER KLIJENT DOO|SF:221|S:Faktura 20261219/1</pre>
<div class="table-wrap"><table>
<thead><tr><th>Polje</th><th>Značenje</th></tr></thead>
<tbody>
<tr><td>K:PR</td><td>Vrsta koda: račun ili faktura.</td></tr>
<tr><td>V:01</td><td>Verzija standarda.</td></tr>
<tr><td>C:1</td><td>Znakovni skup (UTF-8), pa rade i slova č, ć, š, đ, ž.</td></tr>
<tr><td>R:</td><td>Račun primaoca, 18 cifara bez crtica. Srednji deo se dopunjuje nulama do 13 cifara.</td></tr>
<tr><td>N:</td><td>Naziv i adresa primaoca, najviše 70 znakova.</td></tr>
<tr><td>I:</td><td>Valuta i iznos, sa decimalnim zarezom, npr. <code>RSD120000,00</code>.</td></tr>
<tr><td>P:</td><td>Platilac (opciono).</td></tr>
<tr><td>SF:</td><td><a href="sifra-placanja-na-fakturi.html">Šifra plaćanja</a>, tri cifre.</td></tr>
<tr><td>S:</td><td>Svrha plaćanja (opciono).</td></tr>
</tbody></table></div>

<h2>Zašto se isplati</h2>
<ul>
<li><b>Brže plaćanje.</b> Klijentu je dovoljno da skenira kod i potvrdi nalog. Fakture koje se lako plaćaju se ređe zaborave.</li>
<li><b>Manje grešaka.</b> Pogrešna cifra u računu ili iznosu je najčešći razlog zašto uplata kasni ili se vraća.</li>
<li><b>Ništa ne košta.</b> Kod je samo tekst po javnom standardu NBS-a. Ne treba ti ugovor sa bankom ni posebna usluga.</li>
</ul>

<h2>Na šta da paziš</h2>
<ul>
<li><b>Kontrolni broj računa.</b> Poslednje dve cifre računa su kontrolni broj (MOD 97). Ako ne odgovara, aplikacija banke odbija kod. Pre štampe proveri da je račun prepisan tačno.</li>
<li><b>Dužina naziva.</b> Pun naziv preduzetnika često ima više od 70 znakova. Za QR kod koristi skraćeni naziv sa mestom, npr. „Petar Petrović PR Primer, Beograd“.</li>
<li><b>Iznos veći od nule.</b> Kod za fakturu bez iznosa nema smisla. Ako je usluga besplatna, isključi QR.</li>
<li><b>Samo dinari.</b> IPS je domaći sistem, pa kod radi za uplate u dinarima sa računa u Srbiji. <a href="faktura-za-inostranog-klijenta.html">Klijentu iz inostranstva</a> ne pomaže.</li>
</ul>

<h2>Kako da dodaš IPS QR na fakturu</h2>
<p><a href="../">Fakturko</a> dodaje IPS QR kod na svaku fakturu u dinarima. Naziv primaoca, račun, iznos, klijenta i šifru plaćanja uzima sa same fakture, a kao svrhu upisuje broj fakture. Pre prikaza proverava kontrolni broj računa, dužinu naziva i šifru plaćanja. Ako nešto ne valja, umesto koda se prikaže poruka šta treba ispraviti, pa ne možeš da pošalješ kod koji banka ne prihvata. Sve se radi u pregledaču, bez slanja podataka bilo kome.</p>
''',
related=['sifra-placanja-na-fakturi', 'kako-napraviti-fakturu-preduzetnik'],
))

A.append(dict(
slug='faktura-za-inostranog-klijenta',
date='2026-12-07',
title='Faktura za inostranog klijenta: na šta da paziš',
desc='Kako da izdaš fakturu stranom klijentu kao preduzetnik iz Srbije: jezik fakture, PDV napomena, valuta, devizni račun i podaci za međunarodnu uplatu.',
lede='Mnogi preduzetnici iz Srbije rade za klijente iz inostranstva. Faktura je ista po strukturi, ali nekoliko detalja mora biti drugačije.',
body='''
<p>Ako radiš za firmu iz EU, SAD ili druge zemlje, i dalje izdaješ fakturu kao preduzetnik iz Srbije. Razlika je u jeziku, valuti i načinu plaćanja. Klijent mora da razume šta plaća, a banka da zna gde da pošalje novac.</p>

<h2>Jezik: engleski ili dvojezično</h2>
<p>Stranom klijentu fakturu najčešće šalješ na engleskom. Neki preduzetnici prave dvojezične fakture, srpski i engleski na istom dokumentu, da bi ista faktura služila i klijentu i tvom knjigovođi. Pitaj knjigovođu da li mu je dovoljna faktura na engleskom.</p>
<p>Osnovni pojmovi na engleskom:</p>
<div class="table-wrap"><table>
<thead><tr><th>Srpski</th><th>Engleski</th></tr></thead>
<tbody>
<tr><td>Faktura</td><td>Invoice</td></tr>
<tr><td>Datum prometa</td><td>Date of supply</td></tr>
<tr><td>Mesto prometa</td><td>Place of supply</td></tr>
<tr><td>Pružalac usluga</td><td>Service provider</td></tr>
<tr><td>PIB / MB</td><td>Tax ID / Registration No.</td></tr>
<tr><td>Rok plaćanja</td><td>Due date / Payment terms</td></tr>
<tr><td>Ukupno za uplatu</td><td>Total due</td></tr>
</tbody></table></div>

<h2>PDV napomena</h2>
<p>Ako nisi u sistemu PDV-a, ne obračunavaš PDV ni stranom klijentu. To treba da piše i na engleskoj fakturi, npr. „Not subject to VAT: the sole proprietor is not registered for VAT under Article 33(1) of the Serbian VAT Act.“ Klijentima iz EU ta rečenica govori da na fakturu ne treba dodavati srpski PDV. Kako će oni sami prijaviti uslugu kod svoje poreske uprave, njihova je stvar.</p>

<h2>Valuta i plaćanje</h2>
<p>Uplate iz inostranstva najčešće stižu u evrima ili dolarima, na <b>devizni račun</b> u tvojoj banci. Na fakturi za takvu uplatu treba da budu:</p>
<ul>
<li><b>IBAN</b> tvog deviznog računa (počinje sa <code>RS35…</code>),</li>
<li><b>SWIFT/BIC</b> kod tvoje banke,</li>
<li>naziv i adresa banke,</li>
<li>valuta i iznos u toj valuti.</li>
</ul>
<p>Banka će ti obično tražiti fakturu ili ugovor kao osnov uplate, pa je sačuvaj u PDF-u. <a href="ips-qr-kod-na-fakturi.html">IPS QR kod</a> ovde ne pomaže, jer radi samo za dinarske uplate unutar Srbije.</p>
<p>Za KPO knjigu i limite iznos u stranoj valuti preračunavaš u dinare. Više o tome u članku o <a href="kpo-knjiga-i-limiti-pausal-pdv.html">KPO knjizi i limitima od 6 i 8 miliona</a>.</p>

<h2>Paušalci i jedan strani klijent</h2>
<p>Ako si paušalac i radiš uglavnom za jednog klijenta, informiši se o <b>testu samostalnosti</b>. On proverava da li je tvoj odnos sa klijentom zapravo radni odnos, a od ishoda zavisi kako se oporezuje prihod, i kada je klijent iz inostranstva. Više u članku <a href="test-samostalnosti-preduzetnik.html">Test samostalnosti za preduzetnike: 9 kriterijuma</a>.</p>

<h2>Kako u Fakturku</h2>
<p>U <a href="../">Fakturku</a> polje „Jezik fakture“ prebacuje fakturu na engleski, a aplikacija može da ostane na srpskom. Oznake, datumi (<code>19 Dec 2026</code>), format iznosa i napomene se prevode sami. Klijenta iz inostranstva sačuvaš kao i svakog drugog, a PIB polje možeš iskoristiti za njegov VAT broj.</p>
<p>Valutu biraš na samoj fakturi: EUR, USD, GBP ili CHF. Na računu sačuvaš IBAN, SWIFT i naziv banke, i oni se pojavljuju u bloku za plaćanje. Ako upišeš srednji kurs NBS, faktura u arhivi dobija i iznos u dinarima, pa se računa u KPO knjigu i limite. Kurs se ne štampa na fakturi.</p>
''',
related=['test-samostalnosti-preduzetnik', 'kpo-knjiga-i-limiti-pausal-pdv'],
modified='2026-12-20',
))

A.append(dict(
slug='sifra-placanja-na-fakturi',
date='2026-12-10',
title='Šifra plaćanja na fakturi: 221, 289 i ostale',
desc='Šta je šifra plaćanja na nalogu za uplatu, šta znače prva i ostale cifre i koju šifru preduzetnik obično stavlja na fakturu za usluge.',
lede='Šifra plaćanja su tri cifre na nalogu za uplatu koje govore banci i Narodnoj banci o kakvoj se uplati radi. Na fakturi je predlažeš ti, a platilac je može promeniti.',
body='''
<p>Svaki nalog za plaćanje u Srbiji ima šifru plaćanja. Ona služi za statistiku Narodne banke Srbije i ne utiče na to da li će novac stići. Ipak, dobro je da bude tačna, a kad je upisana u <a href="ips-qr-kod-na-fakturi.html">IPS QR kod</a> na fakturi, klijent ne mora da je bira.</p>

<h2>Kako se čita šifra</h2>
<ul>
<li><b>Prva cifra</b> je oblik plaćanja: <code>1</code> za gotovinu, <code>2</code> za bezgotovinsko plaćanje, <code>3</code> za obračunsko. Za uplatu po fakturi gotovo uvek je <code>2</code>.</li>
<li><b>Druge dve cifre</b> su osnov plaćanja, na primer promet robe i usluga, zarade ili porezi.</li>
</ul>

<h2>Šifre koje se najčešće sreću</h2>
<div class="table-wrap"><table>
<thead><tr><th>Šifra</th><th>Osnov</th><th>Kada</th></tr></thead>
<tbody>
<tr><td>221</td><td>Promet robe i usluga, finalna potrošnja</td><td>U praksi najčešća šifra za plaćanje faktura za usluge.</td></tr>
<tr><td>220</td><td>Promet robe i usluga, međufazna potrošnja</td><td>Kad kupac nabavlja robu ili uslugu za dalju proizvodnju ili prodaju.</td></tr>
<tr><td>289</td><td>Transakcije po nalogu građana</td><td>Kad uplatu šalje fizičko lice.</td></tr>
<tr><td>290</td><td>Druge transakcije</td><td>Kad nijedna druga šifra ne odgovara.</td></tr>
</tbody></table></div>
<p class="note">Ovo je kratak izbor. Ceo spisak šifara objavljuje Narodna banka Srbije i on se povremeno menja. Ako nisi siguran koja šifra odgovara tvom poslu, pitaj knjigovođu. Za većinu preduzetnika koji fakturišu usluge firmama to je 221.</p>

<h2>Da li je greška u šifri problem?</h2>
<p>Uplata sa „pogrešnom“ šifrom će i dalje stići na tvoj račun. Šifra je statistički podatak, a ne uslov za prenos novca. Ipak, neke banke i knjigovođe vode računa o šiframa zbog izveštaja, pa je bolje da na fakturi bude odgovarajuća.</p>

<h2>Šifra plaćanja u Fakturku</h2>
<p><a href="../">Fakturko</a> podrazumevano koristi šifru 221, a u polju „Šifra plaćanja“ možeš upisati drugu. Šifra ide u IPS QR kod na fakturi. Aplikacija proverava da li ima tačno tri cifre i da li počinje sa 1 ili 2, kako propisuje IPS standard.</p>
''',
related=['ips-qr-kod-na-fakturi', 'kako-napraviti-fakturu-preduzetnik'],
))

A.append(dict(
slug='sef-e-fakture-preduzetnik',
date='2026-12-14',
title='SEF i e-fakture: kada preduzetniku ne treba PDF',
desc='Kada preduzetnik mora da izdaje elektronske fakture kroz SEF, a kada je dovoljna PDF faktura. Pregled po statusu (PDV obveznik ili ne) i kupcu.',
lede='Od uvođenja sistema elektronskih faktura (SEF) mnogi preduzetnici se pitaju da li uopšte smeju da šalju PDF fakturu. Odgovor zavisi od dve stvari: da li si u sistemu PDV-a i kome izdaješ fakturu.',
body='''
<p class="note">Pravila o e-fakturama su se menjala od uvođenja SEF-a i mogu se menjati i dalje. Ovaj članak daje opštu sliku. Pre nego što odlučiš kako izdaješ fakture, proveri aktuelna pravila na zvaničnom sajtu <a href="https://efaktura.mfin.gov.rs" rel="noopener">efaktura.mfin.gov.rs</a> ili sa knjigovođom.</p>

<h2>Šta je SEF</h2>
<p>SEF (Sistem elektronskih faktura) je državni sistem preko kog se fakture izdaju, primaju i čuvaju u elektronskom obliku. Faktura poslata kroz SEF je struktuiran dokument, a ne PDF. Kupac je prima u svoj SEF nalog, prihvata ili odbija, i sve to vidi i Poreska uprava.</p>

<h2>Kada SEF po pravilu jeste obavezan</h2>
<ul>
<li><b>Fakture prema javnom sektoru</b>: ministarstva, opštine, javna preduzeća, škole. Ovde je e-faktura obavezna za praktično sve, pa i za preduzetnike van PDV-a.</li>
<li><b>Ako si u sistemu PDV-a</b> i fakturišeš drugim firmama i preduzetnicima u Srbiji.</li>
</ul>

<h2>Kada je dovoljna PDF faktura</h2>
<ul>
<li><b>Preduzetnik van sistema PDV-a koji fakturiše privatnim firmama</b> po pravilima koja su važila u vreme pisanja nije obavezan da tu fakturu izdaje kroz SEF. Može da izda papirnu ili PDF fakturu, a može i da koristi SEF dobrovoljno.</li>
<li><b>Fakture klijentima iz inostranstva</b> ne idu kroz SEF (vidi <a href="faktura-za-inostranog-klijenta.html">fakturu za inostranog klijenta</a>).</li>
<li><b>Fakture fizičkim licima</b> (građanima) ne idu kroz SEF.</li>
</ul>

<h2>Kratak pregled</h2>
<div class="table-wrap"><table>
<thead><tr><th>Ti si</th><th>Kupac je</th><th>Faktura</th></tr></thead>
<tbody>
<tr><td>van PDV-a</td><td>privatna firma u Srbiji</td><td>PDF/papir je dovoljan, SEF opciono</td></tr>
<tr><td>van PDV-a</td><td>javni sektor</td><td>SEF</td></tr>
<tr><td>van PDV-a</td><td>firma iz inostranstva</td><td>PDF</td></tr>
<tr><td>u PDV-u</td><td>firma u Srbiji</td><td>SEF</td></tr>
<tr><td>bilo ko</td><td>fizičko lice</td><td>PDF/papir</td></tr>
</tbody></table></div>

<h2>Gde je tu Fakturko</h2>
<p><a href="../">Fakturko</a> pravi PDF fakture i ne šalje ništa na SEF. Namenjen je slučajevima iz tabele gde je PDF dovoljan, a najčešći je preduzetnik van PDV-a koji radi za domaće firme ili klijente iz inostranstva. Ako ti treba e-faktura za javni sektor, izdaj je direktno u SEF-u. Podatke za nju (iznos, opis, klijenta) možeš da prepišeš iz Fakturka.</p>
''',
related=['kako-napraviti-fakturu-preduzetnik', 'faktura-za-inostranog-klijenta'],
))

A.append(dict(
slug='kpo-knjiga-i-limiti-pausal-pdv',
date='2026-12-17',
title='KPO knjiga i limiti od 6 i 8 miliona: vodič za paušalce',
desc='Šta je KPO knjiga i kako se popunjava, šta znače limit od 6 miliona za paušal i 8 miliona za PDV, kako se računaju i kako da pratiš koliko ti je ostalo.',
lede='Paušalac ne vodi poslovne knjige, ali mora da zna koliko je fakturisao. KPO knjiga je ta evidencija, a od nje zavise dva limita: 6 miliona za paušal i 8 miliona za PDV.',
body='''
<p>Paušalno oporezivanje je jednostavno: porez i doprinose ti utvrđuje Poreska uprava rešenjem, nezavisno od toga koliko zaradiš. Ali status paušalca i status van sistema PDV-a imaju granice, a jedini način da znaš gde si u odnosu na njih je da uredno upisuješ promet. Za to služi KPO knjiga.</p>

<h2>Dva limita, dve različite stvari</h2>
<p>Ova dva limita se često mešaju, a računaju se drugačije i imaju različite posledice.</p>
<div class="table-wrap"><table>
<thead><tr><th>Limit</th><th>Iznos</th><th>Period</th><th>Ako ga pređeš</th></tr></thead>
<tbody>
<tr><td>Paušal</td><td>6.000.000 RSD</td><td>kalendarska godina (1. januar do 31. decembar)</td><td>gubiš pravo na paušalno oporezivanje</td></tr>
<tr><td>PDV</td><td>8.000.000 RSD</td><td>bilo kojih 12 meseci zaredom</td><td>moraš da uđeš u sistem PDV-a</td></tr>
</tbody></table></div>

<h3>Limit za paušal: 6 miliona u godini</h3>
<p>Preduzetnik koji u prethodnoj ili tekućoj kalendarskoj godini ostvari promet veći od 6.000.000 dinara ne može da bude paušalac. Ovde se gleda kalendarska godina, pa se brojač 1. januara vraća na nulu. Ako limit pređeš, prelaziš na drugi način oporezivanja (najčešće samooporezivanje uz poslovne knjige). Od kada to važi i šta treba da prijaviš, dogovori se sa knjigovođom čim vidiš da se približavaš granici, a ne posle.</p>

<h3>Limit za PDV: 8 miliona u bilo kojih 12 meseci</h3>
<p>Ovaj limit nije vezan za kalendarsku godinu. Gleda se svakih 12 meseci zaredom, kao pokretni prozor. Ako si od marta prošle do februara ove godine fakturisao više od 8.000.000 dinara, limit je pređen, iako ni u jednoj kalendarskoj godini nisi stigao do 8 miliona. Tada moraš da podneseš evidencionu prijavu za PDV u roku koji propisuje zakon i od tada obračunavaš PDV.</p>
<p>Zato je korisno da pratiš oba broja: zbir od početka godine i zbir za poslednjih 12 meseci.</p>
<p class="note">Ako radiš za klijente iz inostranstva, pitaj knjigovođu da li se taj promet računa u limit od 8 miliona. Odgovor zavisi od toga gde je, po Zakonu o PDV-u, mesto prometa tvoje usluge. Za limit od 6 miliona za paušal računa se sav promet.</p>

<h2>Koliko je to mesečno?</h2>
<p>Lakše je pratiti limit kad znaš prosečan mesečni iznos do kog si siguran. Iznosi u evrima su okvirni, po kursu od oko 117 dinara za evro.</p>
<div class="table-wrap"><table>
<thead><tr><th>Limit</th><th>Godišnje</th><th>Prosečno mesečno</th><th>Okvirno u evrima, mesečno</th></tr></thead>
<tbody>
<tr><td>Paušal</td><td>6.000.000 RSD</td><td>500.000 RSD</td><td>oko 4.270 EUR</td></tr>
<tr><td>PDV</td><td>8.000.000 RSD</td><td>oko 667.000 RSD</td><td>oko 5.700 EUR</td></tr>
</tbody></table></div>
<p>Ako fakturišeš u evrima, kurs utiče na to koliko si blizu limita. Kad dinar oslabi, ista faktura u evrima vredi više dinara, pa se limitu približavaš brže nego što misliš.</p>

<h2>Šta je KPO knjiga</h2>
<p>KPO je skraćenica za <b>knjigu o ostvarenom prometu paušalno oporezovanih obveznika</b>. To je jednostavna tabela u koju paušalac upisuje svaku izdatu fakturu. Porez se ne računa iz nje (on je unapred određen rešenjem), ali Poreska uprava iz nje vidi koliki ti je promet, pa i da li si u granicama limita.</p>
<p>Obrazac KPO ima pet kolona:</p>
<div class="table-wrap"><table>
<thead><tr><th>Kolona</th><th>Šta se upisuje</th></tr></thead>
<tbody>
<tr><td>1</td><td>Redni broj upisa</td></tr>
<tr><td>2</td><td>Datum i opis knjiženja, na primer „Faktura br. 20261127/1, Klijent DOO“</td></tr>
<tr><td>3</td><td>Prihod od delatnosti od prodaje proizvoda</td></tr>
<tr><td>4</td><td>Prihod od delatnosti od izvršenih usluga</td></tr>
<tr><td>5</td><td>Svega prihodi od delatnosti (zbir kolona 3 i 4)</td></tr>
</tbody></table></div>
<p>Ako pružaš usluge, kao većina IT paušalaca, konsultanata i dizajnera, iznos ide u kolonu 4, a isti iznos ponavljaš u koloni 5. Kolona 3 ostaje prazna.</p>

<h3>Primer</h3>
<div class="table-wrap"><table>
<thead><tr><th>1</th><th>2</th><th>3</th><th>4</th><th>5</th></tr></thead>
<tbody>
<tr><td>1</td><td>15. 1. 2026, Faktura br. 20260115/1, Primer Klijent DOO</td><td></td><td>150.000,00</td><td>150.000,00</td></tr>
<tr><td>2</td><td>16. 2. 2026, Faktura br. 20260216/1, Primer Klijent DOO</td><td></td><td>150.000,00</td><td>150.000,00</td></tr>
<tr><td>3</td><td>2. 3. 2026, Faktura br. 20260302/1, Foreign Client Ltd (2.000,00 EUR)</td><td></td><td>234.400,00</td><td>234.400,00</td></tr>
</tbody></table></div>

<h2>Kako se upisuju fakture</h2>
<ul>
<li><b>Jedna faktura, jedan red.</b> Upisuj redom, bez preskakanja, najbolje odmah kad izdaš fakturu.</li>
<li><b>Iznos u dinarima.</b> KPO se vodi u dinarima, i kad fakturišeš u stranoj valuti. Iznos se preračunava po srednjem kursu NBS. Za koji datum (izdavanja fakture ili uplate), dogovori se sa knjigovođom i drži se toga dosledno.</li>
<li><b>Predračun se ne upisuje.</b> Predračun nije poreska isprava, pa ne ulazi u promet. Upisuje se faktura.</li>
<li><b>Avans pa konačna faktura.</b> Ako izdaješ avansni račun, a zatim konačnu fakturu umanjenu za avans, upisuju se oba dokumenta, pa zbir odgovara ukupnoj vrednosti posla. Ako konačna faktura nije umanjena za avans, isti iznos ćeš upisati dva puta.</li>
<li><b>Storno i ispravke</b> se ne rešavaju brisanjem reda, nego novim upisom (na primer knjižnim odobrenjem). Pitaj knjigovođu kako da ga upišeš.</li>
</ul>
<p class="note">Ovaj članak opisuje uobičajenu praksu. Detalji (kada tačno upisuješ promet, kako preračunavaš devize, kako čuvaš knjigu) zavise od propisa koji važe u trenutku i od tvoje situacije. Proveri ih jednom sa knjigovođom, pa samo ponavljaj.</p>

<h2>Najčešće greške</h2>
<ul>
<li>KPO se popunjava jednom godišnje, iz sećanja i izvoda, pa neka faktura izostane.</li>
<li>Prati se samo kalendarska godina, pa promaši trenutak kada je pređen limit od 8 miliona u poslednjih 12 meseci.</li>
<li>Devizne fakture se upisuju u evrima umesto u dinarima.</li>
<li>Predračuni se upisuju kao promet.</li>
<li>Avans i konačna faktura se upišu tako da je isti novac uračunat dva puta.</li>
</ul>

<h2>Kako u Fakturku</h2>
<p><a href="../">Fakturko</a> svaku odštampanu fakturu čuva u <b>arhivi</b> u tvom pregledaču. Na vrhu arhive su dve trake: koliko si fakturisao u ovoj kalendarskoj godini u odnosu na 6 miliona i koliko u poslednjih 12 meseci u odnosu na 8 miliona. Traka postaje žuta na 80% limita i crvena kad ga pređeš.</p>
<p>Iz arhive jednim klikom dobijaš <b>KPO knjigu</b> za izabranu godinu, kao CSV fajl za Excel ili spremnu za štampu, sa svih pet kolona i zbirom. Za <a href="faktura-za-inostranog-klijenta.html">fakture u evrima ili dolarima</a> upišeš srednji kurs NBS ili iznos u dinarima, pa i one ulaze u KPO i limite. Predračuni se ne računaju, a avansni računi se računaju, po pravilima iz ovog članka.</p>
<p>Sve to ostaje u tvom pregledaču, bez naloga i bez slanja podataka na server. Zato redovno pravi rezervnu kopiju preko „Izvezi podatke“.</p>
''',
related=['faktura-za-inostranog-klijenta', 'kako-napraviti-fakturu-preduzetnik'],
))

A.append(dict(
slug='test-samostalnosti-preduzetnik',
date='2026-12-20',
title='Test samostalnosti za preduzetnike: 9 kriterijuma i kako da ga proveriš',
desc='Šta je test samostalnosti, kojih 9 kriterijuma proverava, šta se dešava ako ga ne prođeš i kako da sam proveriš svoj odnos sa klijentom, i sa stranim klijentom.',
lede='Ako radiš kao preduzetnik uglavnom za jednog klijenta, test samostalnosti proverava da li je to zaista preduzetništvo ili prikriveni radni odnos. Evo šta proverava i kako da ga proveriš za svoj slučaj.',
body='''
<p>Preduzetništvo, a posebno paušal, poreski je povoljnije od zaposlenja. Zato je država uvela test samostalnosti. On razlikuje preduzetnika koji zaista vodi svoj posao od zaposlenog koji je registrovao preduzetničku radnju samo da bi poslodavac i on plaćali manje poreza. Test se primenjuje od 2020. godine i propisan je Zakonom o porezu na dohodak građana. Ministarstvo finansija je objavilo i smernice za njegovu primenu.</p>

<h2>Kako test radi</h2>
<p>Test se radi za svaki odnos preduzetnika sa jednim nalogodavcem (klijentom). Klijent i lica povezana sa njim, na primer firme iz iste grupe, posmatraju se zajedno. Proverava se <b>9 kriterijuma</b> u periodu od 12 meseci. Ako je u tom odnosu ispunjeno <b>5 ili više</b> kriterijuma, smatra se da preduzetnik nije samostalan.</p>

<h2>Devet kriterijuma</h2>
<p>Kriterijumi su ovde opisani jednostavnim rečima. Tačne formulacije i izuzeci su u zakonu i smernicama.</p>
<div class="table-wrap"><table>
<thead><tr><th>#</th><th>Kriterijum je ispunjen ako…</th></tr></thead>
<tbody>
<tr><td>1</td><td>klijent određuje tvoje radno vreme, odmor ili godišnji odmor;</td></tr>
<tr><td>2</td><td>radiš u prostorijama klijenta (osim kada priroda posla to zahteva, uz naknadu);</td></tr>
<tr><td>3</td><td>klijent organizuje ili plaća tvoju obuku i stručno usavršavanje;</td></tr>
<tr><td>4</td><td>klijent te je našao preko oglasa za posao, kao da traži zaposlenog;</td></tr>
<tr><td>5</td><td>klijent ti obezbeđuje alat, opremu i sredstva za rad;</td></tr>
<tr><td>6</td><td>od tog klijenta (i povezanih lica) ostvaruješ 70% ili više ukupnog prihoda u 12 meseci;</td></tr>
<tr><td>7</td><td>posao moraš da radiš lično i ne smeš da angažuješ druge;</td></tr>
<tr><td>8</td><td>klijent snosi rizik i odgovornost prema trećim licima za tvoj posao;</td></tr>
<tr><td>9</td><td>ugovor ti zabranjuje da radiš za druge u istoj delatnosti.</td></tr>
</tbody></table></div>
<p>Najčešći scenario kod IT paušalaca: jedan klijent (6), njegov laptop (5), dogovoreno radno vreme i sastanci u fiksnim terminima (1), zabrana rada za konkurenciju (9) i posao koji moraš lično da obaviš (7). To je već pet kriterijuma.</p>

<h2>Šta ako ne prođeš test</h2>
<p>Ako je ispunjeno 5 ili više kriterijuma, prihod od tog klijenta se ne oporezuje kao preduzetnički (paušalni) prihod, nego kao <b>drugi prihod</b>. To znači porez i doprinose po znatno većoj stopi nego na paušalu, praktično blizu opterećenja zarade.</p>
<ul>
<li><b>Domaći klijent:</b> obavezu da obračuna i plati porez i doprinose ima klijent, kao isplatilac prihoda.</li>
<li><b>Strani klijent:</b> strana firma ne plaća porez u Srbiji, pa porez i doprinose obračunava i plaća sam preduzetnik, preko poreske prijave.</li>
</ul>
<p>Test se odnosi na pojedinačni odnos. Ako imaš više klijenata, a samo kod jednog nisi samostalan, drugačije se oporezuje samo prihod od tog jednog.</p>
<p class="note">Rokovi, obrasci i stope zavise od propisa koji važe u trenutku i od tvoje situacije. Ako sumnjaš da ne prolaziš test, ne čekaj kontrolu. Sedi sa knjigovođom i prođi kriterijume za svakog klijenta.</p>

<h2>Strani klijent ne znači da test ne važi</h2>
<p>Česta zabluda je da se test ne odnosi na preduzetnike koji rade za firmu iz inostranstva. Odnosi se. Razlika je samo u tome ko plaća porez ako test ne prođeš: kod stranog klijenta to si ti. Zato preduzetnici koji rade za jednog stranog klijenta treba da budu posebno pažljivi.</p>

<h2>Kako da sam proveriš svoj odnos</h2>
<ol>
<li><b>Za svakog klijenta posebno</b> prođi svih 9 kriterijuma i zapiši koji su ispunjeni.</li>
<li><b>Izračunaj udeo u prihodu.</b> Saberi fakture tom klijentu u poslednjih 12 meseci i podeli ukupnim prometom za isti period. Ako je 70% ili više, kriterijum 6 je ispunjen.</li>
<li><b>Pročitaj ugovor.</b> Zabrana konkurencije, lični rad i obaveza radnog vremena često su upisani u ugovor, i to je prvo što se gleda.</li>
<li><b>Pogledaj kako stvarno radiš.</b> Ugovor nije dovoljan ako u praksi radiš kao zaposleni: fiksno radno vreme, odobravanje odmora, oprema klijenta.</li>
<li><b>Ako si na granici</b> (4 ili 5 kriterijuma), razgovaraj sa klijentom o promenama: sopstvena oprema, sloboda u organizaciji vremena, ugovor bez zabrane rada za druge.</li>
</ol>

<h2>Kako u Fakturku</h2>
<p>Za kriterijum 6 treba ti udeo jednog klijenta u ukupnom prometu. U <a href="../">Fakturku</a> otvori <b>Arhivu</b>, izaberi godinu i ispod liste vidiš ukupan promet. Zatim u pretragu upiši ime klijenta, i zbir ispod liste pokazuje promet samo od njega. Kad podeliš ta dva broja, imaš udeo. Za fakture u evrima upiši iznos u dinarima ili kurs, da bi i one ušle u zbir.</p>
<p>Godina iz filtera je kalendarska, a test gleda 12 meseci. Kad se približiš 70%, uradi tačan obračun za odgovarajući period. Više o praćenju prometa piše u članku o <a href="kpo-knjiga-i-limiti-pausal-pdv.html">KPO knjizi i limitima od 6 i 8 miliona</a>.</p>
''',
related=['faktura-za-inostranog-klijenta', 'kpo-knjiga-i-limiti-pausal-pdv'],
))

A.append(dict(
slug='automatizacija-faktura-csv-cli',
date='2026-12-21',
title='Automatizacija faktura: više faktura odjednom iz CSV-a i komandne linije',
desc='Kako da iz jedne Excel tabele napraviš sve mesečne fakture odjednom i kako da ih praviš automatski iz komandne linije, sa gotovim primerima.',
lede='Ako svakog meseca prekucavaš iste fakture za iste klijente, to može da radi tabela ili skripta. Evo dva načina, jedan bez programiranja i jedan za one koji vole terminal.',
body='''
<p>Mesečno održavanje, pretplata, zakup, paušalna naknada: klijent je isti, iznos je isti, menja se samo datum. Za dve takve fakture dovoljno je da u Fakturku dupliraš prošlomesečnu. Kad ih je deset, bolje je da ih napraviš sve odjednom.</p>

<h2>CSV ili komandna linija?</h2>
<div class="table-wrap"><table>
<thead><tr><th></th><th>CSV u pregledaču</th><th>Komandna linija (CLI)</th></tr></thead>
<tbody>
<tr><td>Za koga</td><td>za svakoga ko koristi Excel</td><td>za programere i one koji vole terminal</td></tr>
<tr><td>Instalacija</td><td>nije potrebna</td><td>Node.js 18+ i Chrome, Edge ili Chromium</td></tr>
<tr><td>Rezultat</td><td>jedan PDF sa svim fakturama</td><td>poseban PDF za svaku fakturu, ili jedan za sve</td></tr>
<tr><td>Brojevi</td><td>dodeljuju se sami</td><td>zadaješ ih ti ili tvoja skripta</td></tr>
<tr><td>Arhiva i KPO</td><td>fakture se same upisuju</td><td>ne upisuju se same</td></tr>
<tr><td>Bez klika</td><td>ne</td><td>da, po rasporedu</td></tr>
</tbody></table></div>
<p>U oba slučaja faktura izgleda isto kao ona iz aplikacije, a podaci sa nje ostaju na tvom računaru.</p>

<h2>Način 1: sve fakture iz jedne tabele</h2>
<ol>
<li>U <a href="../">Fakturku</a> izaberi <b>pružaoca usluga i račun</b>. Oni idu na sve fakture iz tabele.</li>
<li>Otvori <b>Arhiva → Više iz CSV-a</b> i klikni na <b>Preuzmi primer CSV-a</b>.</li>
<li>Otvori primer u Excelu, LibreOffice-u ili Google tabelama i upiši svoje klijente i stavke.</li>
<li>Sačuvaj ga kao CSV i izaberi ga u istom prozoru. Pre štampe vidiš broj, klijenta i iznos svake fakture, kao i greške.</li>
<li>Klikni na <b>Štampaj</b> i u prozoru za štampu izaberi „Sačuvaj kao PDF“.</li>
</ol>

<h3>Kako izgleda tabela</h3>
<p>Svaki red je jedna stavka. Redovi sa istom vrednošću u koloni <code>invoice</code> čine jednu fakturu, pa podatke o klijentu upisuješ samo u prvi od njih:</p>
<pre>invoice;date;dueDays;client.name;client.pib;client.address;item.name;item.qty;item.price
1;2027-01-04;10;PRIMER KLIJENT DOO;100000002;Bulevar oslobođenja 10, Novi Sad;Održavanje sajta;1;60000,00
1;;;;;;Dodatni sati;4;5000,00
2;2027-01-04;15;DRUGI KLIJENT DOO;100000003;Cara Dušana 5, Niš;Konsultacije;3;8000,00</pre>
<p>Ovo su dve fakture: prva sa dve stavke i ukupno 80.000 dinara, druga sa jednom i ukupno 24.000 dinara. Obavezne su samo kolone <code>client.name</code> i <code>item.name</code>. Ako datum ili rok izostaviš, uzimaju se iz forme.</p>

<h3>Na šta da paziš</h3>
<ul>
<li><b>Naša slova.</b> U Excelu izaberi format „CSV UTF-8“. Običan CSV ume da pokvari č, ć, š, ž i đ.</li>
<li><b>Iznosi.</b> Piši <code>120000</code> ili <code>120.000,00</code>. Nemoj <code>120.000</code> bez decimala, jer se to čita kao 120.</li>
<li><b>Datumi.</b> Format je <code>2027-01-04</code>. Excel ga nekad sam promeni, pa proveri pre čuvanja.</li>
<li><b>Devizne fakture.</b> Račun je isti za celu tabelu. Zato dinarske i devizne fakture stavi u dva fajla i pre svakog izaberi odgovarajući račun.</li>
<li><b>Otkazana štampa.</b> Fakture se upisuju u arhivu i ako u prozoru za štampu klikneš na „Otkaži“. U tom slučaju ih obriši iz arhive.</li>
</ul>

<h2>Način 2: komandna linija</h2>
<p>Fakturko ima i alat za komandnu liniju. Podatke o fakturi čita iz JSON fajla i od njih pravi PDF, bez otvaranja aplikacije. Prvo napravi primer:</p>
<pre>npx github:bokunda/Fakturko example -o faktura.json</pre>
<p>U fajlu <code>faktura.json</code> zameni podatke svojima, pa napravi PDF:</p>
<pre>npx github:bokunda/Fakturko faktura.json -o faktura.pdf</pre>
<p>Ako u podacima nešto nedostaje, na primer naziv klijenta, alat ispiše grešku i ne napravi PDF. Sva polja su opisana u <a href="https://github.com/bokunda/Fakturko#invoice-json" rel="noopener">uputstvu na GitHub-u</a>.</p>

<h3>Mesečne fakture jednom komandom</h3>
<p>Podatke podeli u dva fajla. U <code>osnova.json</code> ide ono što je uvek isto: tvoji podaci i račun.</p>
<pre>{
  "place": "Beograd",
  "dueDays": 10,
  "provider": {
    "name": "Petar Petrović PR Primer Studio Beograd",
    "pib": "100000001",
    "mb": "60000001",
    "address": "Knez Mihailova 1, Beograd"
  },
  "account": {
    "number": "160-0000000123456-54",
    "payee": "Petar Petrović PR Primer Studio, Beograd"
  }
}</pre>
<p>U <code>klijenti.json</code> ide spisak klijenata i onoga što im naplaćuješ:</p>
<pre>[
  {
    "client": { "name": "PRIMER KLIJENT DOO", "pib": "100000002", "address": "Bulevar oslobođenja 10, Novi Sad" },
    "items": [{ "name": "Održavanje sajta", "qty": 1, "price": 60000 }]
  },
  {
    "client": { "name": "DRUGI KLIJENT DOO", "pib": "100000003", "address": "Cara Dušana 5, Niš" },
    "items": [{ "name": "Konsultacije", "unit": "sat", "qty": 3, "price": 8000 }]
  }
]</pre>
<p>Skripta <code>mesecne.mjs</code> ih spaja, upisuje današnji datum i redni broj i pravi poseban PDF za svakog klijenta:</p>
<pre>import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

const citaj = (f) =&gt; JSON.parse(fs.readFileSync(f, 'utf8'));
const osnova = citaj('osnova.json');
const klijenti = citaj('klijenti.json');

const d = new Date();
const datum = [d.getFullYear(), d.getMonth() + 1, d.getDate()]
  .map((n) =&gt; String(n).padStart(2, '0')).join('-');
fs.mkdirSync(datum, { recursive: true });

klijenti.forEach((klijent, i) =&gt; {
  const faktura = { ...osnova, ...klijent, date: datum, seq: i + 1 };
  const ime = `${datum}/faktura-${i + 1}`;
  fs.writeFileSync(`${ime}.json`, JSON.stringify(faktura, null, 2));
  const r = spawnSync(`npx --yes github:bokunda/Fakturko ${ime}.json -o ${ime}.pdf`,
    { shell: true, stdio: 'inherit' });
  if (r.status !== 0) process.exitCode = 1;
});</pre>
<p>Pokreni je iz foldera u kom su sva tri fajla:</p>
<pre>node mesecne.mjs</pre>
<p>Dobijaš folder sa današnjim datumom i u njemu fakture <code>faktura-1.pdf</code>, <code>faktura-2.pdf</code> i tako redom.</p>
<p class="note">Skripta broji od 1. Ako si tog dana već izdao neku fakturu, promeni početni broj da se brojevi ne ponove. O numerisanju piše u članku <a href="kako-napraviti-fakturu-preduzetnik.html">Kako napraviti fakturu kao preduzetnik</a>.</p>

<h3>Pokretanje po rasporedu</h3>
<p>Na Linux-u i macOS-u dodaj red u <code>crontab -e</code>. Ovaj pokreće skriptu svakog prvog u mesecu u 8 ujutru:</p>
<pre>0 8 1 * * cd /home/petar/fakture &amp;&amp; node mesecne.mjs</pre>
<p>Ako cron ne nalazi <code>node</code> ili <code>npx</code>, dodaj njihov folder u <code>PATH</code> na vrhu crontab-a. Na Windows-u isto radi Task Scheduler: napravi mesečni zadatak koji pokreće <code>node</code> sa argumentom <code>mesecne.mjs</code>, a kao početni folder upiši onaj u kom su fajlovi.</p>
<p>Neka skripta samo pripremi fakture, a ti ih pregledaj pre slanja. Pogrešan iznos je lakše ispraviti dok faktura još nije kod klijenta.</p>

<h2>Ne zaboravi KPO knjigu i limite</h2>
<p>Fakture iz CSV-a se same upisuju u arhivu, pa ulaze u <a href="kpo-knjiga-i-limiti-pausal-pdv.html">KPO knjigu i limite od 6 i 8 miliona</a>. Fakture iz komandne linije nastaju van pregledača i arhiva ne zna za njih. Imaš dva rešenja:</p>
<ul>
<li>Vodi ih u svojoj evidenciji, na primer u istoj tabeli iz koje ih praviš.</li>
<li>Napravi link koji otvara popunjenu fakturu u aplikaciji. Kad je odatle odštampaš, upisuje se u arhivu:</li>
</ul>
<pre>npx github:bokunda/Fakturko link faktura.json</pre>
<p>Link sadrži sve podatke sa fakture, pa ga deli samo sa onima kojima bi poslao i samu fakturu.</p>
''',
related=['kako-napraviti-fakturu-preduzetnik', 'kpo-knjiga-i-limiti-pausal-pdv'],
))

BY = {a['slug']: a for a in A}

def page(title, desc, url, body_html, jsonld, og_type='article'):
    t = html.escape(title); d = html.escape(desc)
    return f'''<!doctype html>
<html lang="sr-Latn">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>{t} | Fakturko</title>
  <meta name="description" content="{d}">
  <link rel="canonical" href="{url}">
  <meta name="theme-color" content="#1d4e6e">
  <link rel="icon" href="../favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="../apple-touch-icon.png">
  <meta property="og:type" content="{og_type}">
  <meta property="og:site_name" content="Fakturko">
  <meta property="og:locale" content="sr_RS">
  <meta property="og:url" content="{url}">
  <meta property="og:title" content="{t}">
  <meta property="og:description" content="{d}">
  <meta property="og:image" content="{SITE}og-image.png">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">{json.dumps(jsonld, ensure_ascii=False)}</script>
  <!-- analytics -->
  <link rel="stylesheet" href="../css/fonts.css">
  <link rel="stylesheet" href="../css/article.css">
</head>
<body>
  <header class="top"><div class="top-inner">
    <a class="brand" href="../"><img src="../favicon.svg" alt="">Fakturko</a>
    <a class="cta-small" href="../">Napravi fakturu</a>
  </div></header>
  <main class="wrap">
{body_html}
  </main>
  <footer class="foot"><div class="foot-inner">
    <span>Fakturko ne zamenjuje knjigovođu. Članci su opšte informacije, a ne pravni ili poreski savet.</span>
    <span><a href="./">Svi članci</a> · <a href="https://github.com/bokunda/Fakturko" rel="noopener">GitHub</a></span>
    <a href="https://bitcrafta.com/sr/projekti/fakturko/?utm_source=fakturko&amp;utm_medium=referral&amp;utm_campaign=powered_by_articles" rel="noopener" class="powered"><span>Napravila</span> <img src="../assets/bitcrafta-logo.webp" alt="Bitcrafta" width="123" height="16" loading="lazy"></a>
  </div></footer>
</body>
</html>
'''

os.makedirs('clanci', exist_ok=True)
for a in A:
    url = f"{SITE}clanci/{a['slug']}.html"
    pub, mod = a.get('date', DATE), a.get('modified', a.get('date', DATE))
    meta = f"Objavljeno {sr_date(pub)}" + (f", ažurirano {sr_date(mod)}" if mod != pub else '')
    rel = ''.join(f'<li><a href="{r}.html">{html.escape(BY[r]["title"])}</a></li>' for r in a['related'])
    body = f'''    <nav class="crumbs"><a href="../">Fakturko</a> / <a href="./">Članci</a></nav>
    <article>
      <h1>{html.escape(a['title'])}</h1>
      <p class="lede">{html.escape(a['lede'])}</p>
      <p class="meta">{meta}</p>
{a['body']}
      <div class="cta"><p><b>Napravi fakturu za par minuta.</b> Besplatno, bez registracije, sa IPS QR kodom. Podaci ostaju u tvom pregledaču.</p><a class="btn" href="../">Otvori Fakturko</a></div>
      <div class="related"><b>Pročitaj i:</b><ul>{rel}</ul></div>
    </article>'''
    ld = {"@context": "https://schema.org", "@type": "Article", "headline": a['title'], "description": a['desc'],
          "inLanguage": "sr", "datePublished": pub, "dateModified": mod, "mainEntityOfPage": url,
          "image": SITE + "og-image.png",
          "author": {"@type": "Organization", "name": "Bitcrafta", "url": "https://www.bitcrafta.com"},
          "publisher": {"@type": "Organization", "name": "Bitcrafta", "url": "https://www.bitcrafta.com"}}
    open(f"clanci/{a['slug']}.html", 'w', encoding='utf8', newline='\n').write(page(a['title'], a['desc'], url, body, ld))

items = ''.join(f'<li><a href="{a["slug"]}.html">{html.escape(a["title"])}</a><p>{html.escape(a["desc"])}</p></li>' for a in sorted(A, key=lambda a: a.get('date', DATE), reverse=True))
body = f'''    <nav class="crumbs"><a href="../">Fakturko</a> / Članci</nav>
    <h1>Članci o fakturisanju za preduzetnike</h1>
    <p class="lede">Kratki vodiči o fakturama, IPS QR kodu, šiframa plaćanja, KPO knjizi, limitima, testu samostalnosti, SEF-u i automatizaciji, za preduzetnike u Srbiji.</p>
    <ul class="list">{items}</ul>'''
ld = {"@context": "https://schema.org", "@type": "CollectionPage", "name": "Članci o fakturisanju za preduzetnike", "url": SITE + "clanci/", "inLanguage": "sr"}
open('clanci/index.html', 'w', encoding='utf8', newline='\n').write(page('Članci o fakturisanju za preduzetnike', 'Vodiči za preduzetnike u Srbiji: kako napraviti fakturu, IPS QR kod, šifre plaćanja, fakture za inostrane klijente, KPO knjiga, limiti za paušal i PDV, test samostalnosti, SEF i automatizacija.', SITE + 'clanci/', body, ld, og_type='website'))

LAST = max([DATE] + [a.get('modified', a.get('date', DATE)) for a in A])
urls = [(SITE, LAST), (SITE + 'clanci/', LAST)] + [(f"{SITE}clanci/{a['slug']}.html", a.get('modified', a.get('date', DATE))) for a in A]
sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'  <url><loc>{u}</loc><lastmod>{d}</lastmod></url>\n' for u, d in urls) + '</urlset>\n'
open('sitemap.xml', 'w', encoding='utf8', newline='\n').write(sm)
open('robots.txt', 'w', encoding='utf8', newline='\n').write(f'User-agent: *\nAllow: /\n\nSitemap: {SITE}sitemap.xml\n')
print('generated', len(A), 'articles')
