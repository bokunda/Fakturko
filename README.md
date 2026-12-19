# Fakturko

Jednostavan generator faktura za preduzetnike u Srbiji. Izabereš pružaoca usluga, klijenta, račun i usluge, a dobiješ A4 fakturu sa **NBS IPS QR kodom** za plaćanje, spremnu za PDF.

*A simple invoice generator for Serbian sole proprietors: saved templates, live A4 preview, NBS IPS QR payment code, print to PDF. Static site, no backend, data stays in your browser.*

![Fakturko](docs/screenshot.png)

## Mogućnosti

- **Sačuvani šabloni:** agencije (logo, sajt), pružaoci usluga, računi, klijenti i usluge. Biraju se klikom, mogu da se pretražuju, dodaju, menjaju i brišu.
- **Broj fakture** `YYYYMMDD/N`: datum i redni broj fakture tog dana se predlažu sami, a mogu i ručno da se izmene.
- **IPS QR kod** po NBS standardu (`K:PR`): račun, primalac, iznos, platilac, šifra plaćanja i svrha. Pre prikaza se proveravaju kontrolni broj računa (MOD 97), iznos i šifra plaćanja.
- **Štampa u PDF** preko pregledača. Tekst ostaje pravi tekst i može da se selektuje, a slova č, ć, š, đ i ž rade. Ime fajla se predlaže samo (`agencija_20261127_1.pdf`).
- **Izvoz i uvoz** svih podataka u JSON fajl, kao rezervna kopija.
- Bez servera i bez naloga: podaci se čuvaju u `localStorage` pregledača.

## Pokretanje

Nema instalacije ni build koraka:

```sh
python -m http.server 5173
# otvori http://localhost:5173
```

### Tvoji podaci

Aplikacija na početku nudi izmišljene podatke iz [js/config.example.js](js/config.example.js). Da budu tvoji:

```sh
cp js/config.example.js js/config.js
# upiši svoje podatke u js/config.js
```

`js/config.js` je u `.gitignore` i učitava se posle primera, pa ima prednost. Logo može biti putanja ili `data:` URI. Podaci iz konfiguracije se ubacuju samo pri prvom otvaranju. Posle toga ih menjaš u samoj aplikaciji.

## Struktura

```
index.html              forma (levo) + živi A4 pregled (desno)
css/style.css           tema aplikacije (svetla/tamna), izgled fakture, @media print
js/config.example.js    predefinisani podaci (primer)
js/store.js             sloj za podatke (localStorage), jedino mesto koje zna gde su podaci
js/ips.js               NBS IPS QR payload i SVG
js/app.js               UI: šabloni, stavke, prikaz fakture, štampa
js/vendor/qrcode.js     qrcode-generator 1.4.4 (MIT, Kazuhiko Arase)
deploy/                 nginx sajt sa lozinkom, deploy skripta za server
```

## Hostovanje

Ovo je statički sajt, pa radi na bilo kom web serveru, GitHub Pages, Netlify ili Cloudflare Pages. Pošto faktura sadrži poslovne podatke, preporuka je da aplikacija bude iza prijave.

Uz repo ide primer za sopstveni server (nginx + HTTP basic auth + Let's Encrypt):

1. Na server postavi [deploy/fakturko-deploy](deploy/fakturko-deploy) kao `/usr/local/bin/fakturko-deploy` i [deploy/nginx-fakturko.conf](deploy/nginx-fakturko.conf) kao nginx sajt (zameni `__SERVER_NAME__`).
2. Lozinka: `printf 'korisnik:%s\n' "$(openssl passwd -apr1)" > /etc/nginx/fakturko.htpasswd`
3. HTTPS: `certbot --nginx -d <domen>`
4. Deploy ključ ograniči na skriptu, u `authorized_keys`:
   `command="/usr/local/bin/fakturko-deploy",restrict ssh-ed25519 AAAA...`

**CI/CD:** [.github/workflows/deploy.yml](.github/workflows/deploy.yml) na svaki push na `main` proveri JS i postavi aplikaciju. Potrebna podešavanja su opisana na vrhu tog fajla. Bez promenljive `DEPLOY_ENABLED=true` radi se samo provera koda, pa fork-ovi rade bez dodatnih koraka.

Ručno: `SSH_TARGET=deploy@primer.rs SSH_KEY=~/.ssh/kljuc sh deploy/deploy.sh`

## Napomene

- Podaci žive samo u pregledaču u kom ih uneseš. Povremeno napravi **Izvezi podatke**.
- Šifra plaćanja je podrazumevano **221**. Proveri sa knjigovođom da li ti treba druga.
- Naziv primaoca u IPS QR-u može imati najviše 70 znakova. Podešava se po računu (Račun → ✎).
- Tekst napomene o PDV-u važi za preduzetnike koji nisu u sistemu PDV-a. Izmeni ga ako to nije tvoj slučaj.

## Licenca

[MIT](LICENSE)
