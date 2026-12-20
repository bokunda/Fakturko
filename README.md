# Fakturko

A simple invoice generator for sole proprietors (*preduzetnici*) in Serbia. Pick the provider, client, bank account and services, and get an A4 invoice with an **NBS IPS QR payment code**, ready to save as PDF.

*Jednostavan generator faktura za preduzetnike u Srbiji: sačuvani šabloni, A4 pregled, NBS IPS QR kod, štampa u PDF.*

![Fakturko](docs/screenshot.png)

> The app is available in **Serbian and English** (SR / EN switch in the top bar). The invoice language is a separate option, so you can work in one language and invoice a foreign client in the other.

## Features

- **Saved templates**: agencies (logo, website), service providers, bank accounts, clients and services. Pick with a click, search, add, edit and delete.
- **Invoice number** `YYYYMMDD/N`: date plus the sequence number for that day, suggested automatically and editable by hand.
- **IPS QR code** following the NBS (National Bank of Serbia) standard (`K:PR`): account, payee, amount, payer, payment code and purpose. Before the code is shown, the account check digits (MOD 97), the amount and the payment code are validated.
- **Proformas and advance invoices** (*predračun*, *avansni račun*), numbered separately (`P-20261127/1`, `A-20261127/1`).
- **Foreign currency invoices** (EUR, USD, GBP, CHF) with IBAN, SWIFT and bank details on the invoice. An optional NBS middle rate gives the RSD amount for the archive and the KPO book. The IPS QR code is only shown for RSD.
- **Archive** of issued documents: every printed document is saved, with search and filters by year and type. Mark invoices as paid (overdue ones are highlighted), reopen them, duplicate them for next month or turn a proforma into an invoice.
- **Turnover limits**: progress toward the flat-rate tax limit (6,000,000 RSD per calendar year) and the VAT limit (8,000,000 RSD in any 12 months), from invoices and advance invoices in the archive.
- **Client share**: each client's share of turnover in the last 12 months, highlighted at 70% (one of the nine criteria of the *test samostalnosti*, the independence test).
- **KPO book** (*knjiga o ostvarenom prometu paušalno oporezovanih obveznika*) for a year, as CSV (opens in Excel) or printed.
- **Print to PDF** through the browser. Text stays real, selectable text and Serbian characters (č, ć, š, đ, ž) work. The file name is suggested automatically (`agency_20261127_1.pdf`).
- **Two languages**: Serbian and English, for both the app and the invoice. Default texts (VAT note, comment) follow the invoice language unless you edited them.
- **Automation**: a CLI, a self-hosted API (Docker), links that open an invoice in the app, and many invoices from a CSV file. See [Automation](#automation-cli-api-links-and-csv).
- **Export and import** of all data as a JSON file, for backups.
- No server, no accounts, no cookies, no third-party requests (fonts are self-hosted): invoice data is stored in the browser's `localStorage`. Optional self-hosted Umami counts anonymous visits.
- Backup reminder when you have issued invoices but have not exported your data for 30 days.

## Getting started

No installation and no build step:

```sh
python -m http.server 5173
# open http://localhost:5173
```

### Your own details

The app starts empty: add your details in the app, or click **Popuni primerom** (Fill with example) to try it with the fictional data from [js/config.example.js](js/config.example.js).

For a **private** instance you can pre-fill your details: copy `js/config.example.js` to `js/config.js` (git-ignored), rename `FAKTURKO_EXAMPLE` to `FAKTURKO_CONFIG` and edit. Config data is only seeded the first time the app opens. **Never deploy a personal `js/config.js` to a public site**: every visitor can download it. The deploy script and workflow ship an empty config by default.

## Automation: CLI, API, links and CSV

Every way of making an invoice uses the same renderer ([js/invoice.js](js/invoice.js)) as the web app, so the PDF is the same. None of them sends invoice data to us:

| Way | Where it runs | Good for |
|---|---|---|
| [CLI](#cli) | your machine | scripts, monthly invoices from cron |
| [API (Docker)](#api-docker) | your own server | other apps and services that need a PDF |
| [Link](#link-to-the-web-app) | the visitor's browser | "open this invoice in Fakturko" from another tool |
| [CSV](#many-invoices-from-csv) | the web app, in your browser | many clients at once |

### Invoice JSON

One format for all of them. Only `provider.name`, `client.name` and `items` are required.

```json
{
  "type": "invoice",
  "date": "2026-12-20",
  "seq": 1,
  "place": "Beograd",
  "dueDays": 10,
  "currency": "RSD",
  "lang": "sr",
  "agency": { "name": "Primer Studio", "website": "www.primer.rs", "logo": "logo.png" },
  "provider": { "name": "Petar Petrović PR Primer Studio Beograd", "pib": "100000001", "mb": "60000001", "address": "Knez Mihailova 1, Beograd", "signer": "Petar Petrović" },
  "account": { "number": "160-0000000123456-54", "payee": "Petar Petrović PR Primer Studio, Beograd" },
  "client": { "name": "PRIMER KLIJENT DOO", "pib": "100000002", "address": "Bulevar oslobođenja 10, Novi Sad" },
  "items": [{ "name": "Konsultantske usluge", "unit": "1", "qty": 1, "price": 120000 }],
  "ips": true,
  "paymentCode": "221"
}
```

| Field | Default | Notes |
|---|---|---|
| `type` | `invoice` | `invoice`, `proforma` (*predračun*) or `advance` (*avansni račun*) |
| `number` | `date/seq` | e.g. `20261220/1`; proformas get `P-`, advance invoices `A-` |
| `seq` | `1` | sequence number for the day, used when `number` is missing |
| `date`, `serviceDate` | today, `date` | `YYYY-MM-DD` |
| `place` | `provider.place` | place of supply |
| `dueDays` | `10` | payment term in days |
| `currency` | `RSD` | `RSD`, `EUR`, `USD`, `GBP`, `CHF` |
| `lang` | `sr` | invoice language: `sr` or `en` |
| `agency.logo` | none | `data:image/...;base64,...`. The CLI also accepts a file path, relative to the JSON file. |
| `account` | | `number` for RSD; `iban`, `swift` and `bankInfo` for foreign currency |
| `ips`, `paymentCode` | `true`, `221` | NBS IPS QR code, shown only for valid RSD invoices |
| `tax`, `comment` | default texts | in the invoice language; `""` leaves the section out |

An array of invoices makes one PDF with one invoice per page (max 50).

### CLI

Needs Node.js 18+ and, for PDF, Chrome, Edge or Chromium (set `CHROME_PATH` if it is not found). No npm dependencies.

```sh
npx github:bokunda/Fakturko example > invoice.json     # example to edit
npx github:bokunda/Fakturko invoice.json                # -> faktura_20261220_1.pdf
npx github:bokunda/Fakturko invoice.json -o out.pdf
npx github:bokunda/Fakturko invoice.json --html         # HTML instead of PDF, no browser needed
cat invoice.json | npx github:bokunda/Fakturko - -o -   # stdin to stdout
npx github:bokunda/Fakturko link invoice.json           # link that opens it in the web app
```

From a clone: `node cli/fakturko.mjs ...`. Tests: `npm test`.

### API (Docker)

Run the API on your own server. It keeps nothing: each request is rendered in a temporary folder that is deleted right after, and the log has only the method, path, status and duration (no body, no IP address).

```sh
docker run --rm -p 8080:8080 -e FAKTURKO_TOKEN=change-me ghcr.io/bokunda/fakturko
# or build it yourself: docker build -t fakturko . && docker run --rm -p 8080:8080 fakturko

curl -X POST localhost:8080/invoice \
  -H 'Authorization: Bearer change-me' -H 'Content-Type: application/json' \
  --data @invoice.json -o invoice.pdf
```

| Endpoint | Returns |
|---|---|
| `POST /invoice` | PDF (`?format=html` for HTML). Body: one invoice or an array. |
| `POST /validate` | number, total and IPS QR status, or `400` with a list of errors |
| `POST /link` | links that open the invoices in the web app |
| `GET /example`, `GET /health` | example JSON, health check |

| Variable | Default | |
|---|---|---|
| `FAKTURKO_TOKEN` | none | if set, requests need `Authorization: Bearer <token>`. Set it whenever the port is reachable by others. |
| `FAKTURKO_RATE_LIMIT` | `60` | requests per minute per IP, counted in memory only; `0` turns it off |
| `FAKTURKO_CONCURRENCY` | `2` | PDFs rendered at the same time (others wait, up to 20) |
| `FAKTURKO_APP_URL` | `https://fakturko.bitcrafta.com/` | base for `/link` |

Without Docker: `node cli/fakturko.mjs serve --port 8080` (listens on `127.0.0.1` unless you pass `--host`). The generated HTML has a `default-src 'none'` content security policy, so the headless browser makes no network requests and runs no scripts. Logos must be `data:` URIs; file paths are refused.

### Link to the web app

`https://fakturko.bitcrafta.com/#invoice=<base64url(JSON)>` opens the invoice in the app, ready to check and print. The part after `#` is never sent to the server. The app removes it from the address bar after reading, saves new clients and providers as templates, and keeps the invoice exactly as it came in the link. Make links with `fakturko link invoice.json` or `POST /link`.

### Many invoices from CSV

In the app: **Arhiva → Više iz CSV-a** (Archive → Many from CSV). Each row is one line item; rows with the same `invoice` value are one invoice. The provider, account and agency are the ones selected in the form. You see every invoice before printing; they are all printed at once and saved to the archive with consecutive numbers. The separator (`;`, `,` or tab) and the number format (`120.000,00` or `120,000.00`) are detected.

Columns: `invoice`, `type`, `date`, `serviceDate`, `dueDays`, `currency`, `lang`, `number`, `client.name`, `client.pib`, `client.mb`, `client.address`, `client.email`, `client.phone`, `item.name`, `item.unit`, `item.qty`, `item.price`, `comment`. Only `client.name` and `item.name` are required. The app has a downloadable example.

## Project structure

```
index.html              form (left) + live A4 preview (right)
css/style.css           app theme (light/dark), invoice layout, @media print
js/config.example.js    example data ("Fill with example")
js/i18n.js              translations (sr / en), date and number formats
js/store.js             data layer (localStorage), the only place that knows where data lives
js/ips.js               NBS IPS QR payload and SVG
js/invoice.js           invoice JSON: defaults, validation, HTML (shared by the app, CLI and API)
css/invoice.css         the A4 invoice (shared by the app, CLI and API)
cli/fakturko.mjs        CLI and HTTP API (no dependencies), cli/test.mjs tests
Dockerfile              API image (Node + Chromium)
js/app.js               UI: templates, line items, invoice rendering, printing
js/vendor/qrcode.js     qrcode-generator 1.4.4 (MIT, Kazuhiko Arase)
clanci/                 SEO articles (Serbian), generated by tools/build-articles.py
fonts/                  IBM Plex Sans/Mono, self-hosted (SIL OFL)
deploy/                 nginx site + security headers, server deploy script
```

## Hosting

It is a static site, so it runs on any web server, GitHub Pages, Netlify or Cloudflare Pages. Since invoices contain business data, it is a good idea to put the app behind a login.

The repo includes an example setup for your own server (nginx + HTTP basic auth + Let's Encrypt):

1. Install [deploy/fakturko-deploy](deploy/fakturko-deploy) on the server as `/usr/local/bin/fakturko-deploy`, [deploy/nginx-fakturko.conf](deploy/nginx-fakturko.conf) as an nginx site (replace `__SERVER_NAME__`) and [deploy/fakturko-headers.conf](deploy/fakturko-headers.conf) as `/etc/nginx/snippets/fakturko-headers.conf` (CSP, HSTS and other security headers).
2. Optional password (private instance): uncomment `auth_basic` and run `printf 'user:%s\n' "$(openssl passwd -apr1)" > /etc/nginx/fakturko.htpasswd`
3. HTTPS: `certbot --nginx -d <domain>`
4. Restrict the deploy key to the script, in `authorized_keys`:
   `command="/usr/local/bin/fakturko-deploy",restrict ssh-ed25519 AAAA...`

**CI/CD:** on every push to `main`, [.github/workflows/deploy.yml](.github/workflows/deploy.yml) checks the JS and deploys the app. The required secrets and variables are listed at the top of that file. Without the `DEPLOY_ENABLED=true` variable only the code check runs, so forks work with no extra setup.

**Analytics (optional):** self-hosted Umami, no cookies, see [deploy/umami/](deploy/umami/README.md).

Manual deploy: `SSH_TARGET=deploy@example.com SSH_KEY=~/.ssh/key sh deploy/deploy.sh`

## Notes

- Data lives only in the browser where you entered it. Use **Izvezi podatke** (Export data) regularly.
- The default payment code (*šifra plaćanja*) is **221**. Check with your accountant whether you need a different one.
- The payee name in the IPS QR code is limited to 70 characters. Set it per account (Račun → ✎).
- The default VAT note is for sole proprietors outside the VAT system. Change it if that does not apply to you.
- Limits and the KPO book are calculated from the archive by document date, and are only as complete as the archive. They are a guide, not a replacement for your accountant.
- Each archived document keeps a copy of the provider, account and client details from the day it was issued, so a reprint matches the original even if you later edit or delete a template. The logo is not copied; it comes from the current agency template. Duplicating a document uses the current templates.

## License

[MIT](LICENSE)
