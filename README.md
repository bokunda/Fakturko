# Fakturko

A simple invoice generator for sole proprietors (*preduzetnici*) in Serbia. Pick the provider, client, bank account and services, and get an A4 invoice with an **NBS IPS QR payment code**, ready to save as PDF.

*Jednostavan generator faktura za preduzetnike u Srbiji: sačuvani šabloni, A4 pregled, NBS IPS QR kod, štampa u PDF.*

![Fakturko](docs/screenshot.png)

> The app is available in **Serbian and English** (SR / EN switch in the top bar). The invoice language is a separate option, so you can work in one language and invoice a foreign client in the other.

## Features

- **Saved templates**: agencies (logo, website), service providers, bank accounts, clients and services. Pick with a click, search, add, edit and delete.
- **Invoice number** `YYYYMMDD/N`: date plus the sequence number for that day, suggested automatically and editable by hand.
- **IPS QR code** following the NBS (National Bank of Serbia) standard (`K:PR`): account, payee, amount, payer, payment code and purpose. Before the code is shown, the account check digits (MOD 97), the amount and the payment code are validated.
- **Print to PDF** through the browser. Text stays real, selectable text and Serbian characters (č, ć, š, đ, ž) work. The file name is suggested automatically (`agency_20261127_1.pdf`).
- **Two languages**: Serbian and English, for both the app and the invoice. Default texts (VAT note, comment) follow the invoice language unless you edited them.
- **Export and import** of all data as a JSON file, for backups.
- No server and no accounts: data is stored in the browser's `localStorage`.

## Getting started

No installation and no build step:

```sh
python -m http.server 5173
# open http://localhost:5173
```

### Your own details

On first start the app offers fictional data from [js/config.example.js](js/config.example.js). To use your own:

```sh
cp js/config.example.js js/config.js
# put your details in js/config.js
```

`js/config.js` is git-ignored and loads after the example, so its values take precedence. A logo can be a path or a `data:` URI. Config data is only seeded the first time the app opens; after that you edit it inside the app.

## Project structure

```
index.html              form (left) + live A4 preview (right)
css/style.css           app theme (light/dark), invoice layout, @media print
js/config.example.js    seed data (example)
js/i18n.js              translations (sr / en), date and number formats
js/store.js             data layer (localStorage), the only place that knows where data lives
js/ips.js               NBS IPS QR payload and SVG
js/app.js               UI: templates, line items, invoice rendering, printing
js/vendor/qrcode.js     qrcode-generator 1.4.4 (MIT, Kazuhiko Arase)
deploy/                 nginx site with a password, server deploy script
```

## Hosting

It is a static site, so it runs on any web server, GitHub Pages, Netlify or Cloudflare Pages. Since invoices contain business data, it is a good idea to put the app behind a login.

The repo includes an example setup for your own server (nginx + HTTP basic auth + Let's Encrypt):

1. Install [deploy/fakturko-deploy](deploy/fakturko-deploy) on the server as `/usr/local/bin/fakturko-deploy`, and [deploy/nginx-fakturko.conf](deploy/nginx-fakturko.conf) as an nginx site (replace `__SERVER_NAME__`).
2. Password: `printf 'user:%s\n' "$(openssl passwd -apr1)" > /etc/nginx/fakturko.htpasswd`
3. HTTPS: `certbot --nginx -d <domain>`
4. Restrict the deploy key to the script, in `authorized_keys`:
   `command="/usr/local/bin/fakturko-deploy",restrict ssh-ed25519 AAAA...`

**CI/CD:** on every push to `main`, [.github/workflows/deploy.yml](.github/workflows/deploy.yml) checks the JS and deploys the app. The required secrets and variables are listed at the top of that file. Without the `DEPLOY_ENABLED=true` variable only the code check runs, so forks work with no extra setup.

Manual deploy: `SSH_TARGET=deploy@example.com SSH_KEY=~/.ssh/key sh deploy/deploy.sh`

## Notes

- Data lives only in the browser where you entered it. Use **Izvezi podatke** (Export data) regularly.
- The default payment code (*šifra plaćanja*) is **221**. Check with your accountant whether you need a different one.
- The payee name in the IPS QR code is limited to 70 characters. Set it per account (Račun → ✎).
- The default VAT note is for sole proprietors outside the VAT system. Change it if that does not apply to you.

## License

[MIT](LICENSE)
