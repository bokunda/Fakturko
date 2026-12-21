#!/usr/bin/env node
/* Fakturko CLI i API: faktura iz JSON-a u PDF ili HTML, na tvom računaru ili serveru.
 * Bez npm zavisnosti. Koristi isti kod kao aplikacija (js/i18n.js, js/ips.js, js/invoice.js).
 * PDF pravi lokalni Chrome, Edge ili Chromium (headless). Ništa se ne čuva i ništa se ne šalje dalje.
 *
 * Fakturko CLI and API: invoice JSON to PDF or HTML, on your own machine or server.
 * No npm dependencies. PDF via a locally installed Chrome/Edge/Chromium. Nothing is stored or sent anywhere. */
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import vm from 'node:vm';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
const APP_URL = process.env.FAKTURKO_APP_URL || 'https://fakturko.bitcrafta.com/';

/* ---------- Isti kod kao u pregledaču ---------- */
function loadEngine() {
  const ctx = { console, TextEncoder, TextDecoder, btoa, atob, URL };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const f of ['js/vendor/qrcode.js', 'js/i18n.js', 'js/ips.js', 'js/invoice.js']) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  }
  return ctx.Invoice;
}
const Invoice = loadEngine();

// Fontovi kao data URI: HTML nema nijedan spoljni zahtev (CSP default-src 'none')
let cssCache = null;
function css() {
  if (cssCache) return cssCache;
  const fonts = fs.readFileSync(path.join(ROOT, 'css/fonts.css'), 'utf8').replace(/url\(\.\.\/fonts\/([\w.-]+\.woff2)\)/g, (_, f) =>
    `url(data:font/woff2;base64,${fs.readFileSync(path.join(ROOT, 'fonts', f)).toString('base64')})`);
  const inv = fs.readFileSync(path.join(ROOT, 'css/invoice.css'), 'utf8');
  return (cssCache = fonts + '\n' + inv + `
html, body { margin: 0; background: #fff; }
.sheet { min-height: 296mm; }
.sheet + .sheet { break-before: page; }`);
}

function htmlDocument(invoices) {
  const lang = invoices[0].lang === 'en' ? 'en' : 'sr-Latn';
  const sheets = invoices.map((d) => `<article class="sheet">${Invoice.render(d).html}</article>`).join('\n');
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:">
<title>${Invoice.esc(invoices.map((d) => d.number).join(', '))}</title>
<style>${css()}</style>
</head>
<body>
${sheets}
</body>
</html>
`;
}

/* ---------- PDF preko lokalnog Chrome-a ---------- */
function findChrome() {
  const env = process.env.CHROME_PATH || process.env.FAKTURKO_CHROME;
  if (env) return env;
  const pf = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean);
  const candidates = process.platform === 'win32'
    ? pf.flatMap((p) => [path.join(p, 'Google/Chrome/Application/chrome.exe'), path.join(p, 'Microsoft/Edge/Application/msedge.exe'), path.join(p, 'Chromium/Application/chrome.exe')])
    : process.platform === 'darwin'
      ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge']
      : ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/snap/bin/chromium', '/usr/bin/microsoft-edge'];
  return candidates.find((c) => fs.existsSync(c)) || null;
}

async function toPdf(html) {
  const chrome = findChrome();
  if (!chrome) throw new UserError('Chrome, Edge or Chromium not found. Set CHROME_PATH, or use --html.');
  const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'fakturko-'));
  try {
    const src = path.join(dir, 'invoice.html'), out = path.join(dir, 'invoice.pdf');
    await fsp.writeFile(src, html);
    const args = [
      '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
      '--disable-dev-shm-usage', '--disable-background-networking',
      `--user-data-dir=${path.join(dir, 'profile')}`, '--no-pdf-header-footer', '--virtual-time-budget=2000',
      `--print-to-pdf=${out}`,
      ...(process.env.FAKTURKO_NO_SANDBOX === '1' ? ['--no-sandbox'] : []),
      pathToFileURL(src).href,
    ];
    await new Promise((resolve, reject) => {
      const p = spawn(chrome, args, { stdio: ['ignore', 'ignore', 'pipe'] });
      let err = '';
      p.stderr.on('data', (b) => { if (err.length < 4000) err += b; });
      const timer = setTimeout(() => { p.kill('SIGKILL'); reject(new Error('PDF timeout')); }, 60000);
      p.on('error', (e) => { clearTimeout(timer); reject(e); });
      p.on('close', (code) => { clearTimeout(timer); fs.existsSync(out) ? resolve() : reject(new Error(`Chrome exited with ${code}: ${err.trim().split('\n').pop() || ''}`)); });
    });
    return await fsp.readFile(out);
  } finally {
    await fsp.rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}

/* ---------- Ulaz ---------- */
class UserError extends Error {}

function parseInput(text) {
  let data;
  try { data = JSON.parse(text); } catch (e) { throw new UserError('Invalid JSON: ' + e.message); }
  const list = Array.isArray(data) ? data : [data];
  if (!list.length) throw new UserError('No invoices in input');
  if (list.length > 50) throw new UserError('At most 50 invoices per call');
  const errors = list.flatMap((d, i) => Invoice.validate(d).map((e) => (list.length > 1 ? `[${i}] ` : '') + e));
  if (errors.length) { const err = new UserError('Invalid invoice:\n  ' + errors.join('\n  ')); err.errors = errors; throw err; }
  return list;
}

// CLI: logo može biti putanja do fajla (relativno u odnosu na JSON). API to ne dozvoljava.
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
function inlineLogos(list, baseDir) {
  for (const d of list) {
    const logo = d?.agency?.logo;
    if (logo && !logo.startsWith('data:')) {
      const f = path.resolve(baseDir, logo), mime = MIME[path.extname(f).toLowerCase()];
      if (!mime) throw new UserError(`Logo must be ${Object.keys(MIME).join(', ')}: ${logo}`);
      d.agency = { ...d.agency, logo: `data:${mime};base64,${fs.readFileSync(f).toString('base64')}` };
    }
  }
  return list;
}

const readStdin = async () => { const chunks = []; for await (const c of process.stdin) chunks.push(c); return Buffer.concat(chunks).toString('utf8'); };
// Windows PowerShell 5.1 (> i Set-Content) piše UTF-16 ili UTF-8 sa BOM-om
const decode = (b) => new TextDecoder(b[0] === 0xff && b[1] === 0xfe ? 'utf-16le' : 'utf-8').decode(b);
const readArg = async (f) => (f === '-' ? readStdin() : decode(await fsp.readFile(f)));
const safeName = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.-]+/g, '_').replace(/^_+|_+$/g, '') || 'faktura';
const defaultName = (list, ext) => (list.length === 1 ? `faktura_${safeName(list[0].number)}` : `fakture_${list.length}`) + ext;

const EXAMPLE = {
  type: 'invoice', date: '2026-12-20', seq: 1, place: 'Beograd', dueDays: 10, currency: 'RSD', lang: 'sr',
  agency: { name: 'Primer Studio', website: 'www.primer.rs' },
  provider: {
    name: 'Petar Petrović Preduzetnik Računarsko programiranje Primer Studio Beograd',
    pib: '100000001', mb: '60000001', address: 'Knez Mihailova 1, 11000 Beograd', email: 'kontakt@primer.rs', signer: 'Petar Petrović, Preduzetnik',
  },
  account: { number: '160-0000000123456-54', payee: 'Petar Petrović PR Primer Studio, Beograd' },
  client: { name: 'PRIMER KLIJENT DOO', pib: '100000002', mb: '20000002', address: 'Bulevar oslobođenja 10, Novi Sad' },
  items: [{ name: 'Konsultantske usluge', unit: '1', qty: 1, price: 120000 }],
  ips: true, paymentCode: '221',
};

/* ---------- API ---------- */
function serve({ port, host }) {
  const token = process.env.FAKTURKO_TOKEN || '';
  const maxBody = 2 * 1024 * 1024;
  const concurrency = Math.max(1, +process.env.FAKTURKO_CONCURRENCY || 2);
  const perMinute = process.env.FAKTURKO_RATE_LIMIT == null ? 60 : +process.env.FAKTURKO_RATE_LIMIT; // 0 = bez ograničenja
  let running = 0; const queue = [];
  const slot = () => new Promise((res, rej) => { if (running < concurrency) { running++; res(); } else if (queue.length < 20) queue.push(res); else rej(Object.assign(new Error('busy'), { status: 503 })); });
  const release = () => { const next = queue.shift(); if (next) next(); else running--; };
  // Brojač po IP adresi živi samo u memoriji i briše se svakog minuta; IP se nigde ne beleži.
  let hits = new Map();
  setInterval(() => { hits = new Map(); }, 60000).unref();

  const send = (res, status, body, type = 'application/json; charset=utf-8', extra = {}) => {
    res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...extra });
    res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body, null, 2));
  };
  const readBody = (req) => new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > maxBody) { reject(Object.assign(new Error('Body too large (max 2 MB)'), { status: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });

  const server = http.createServer(async (req, res) => {
    const t0 = Date.now(), url = new URL(req.url, 'http://x');
    res.on('finish', () => console.log(`${req.method} ${url.pathname} ${res.statusCode} ${Date.now() - t0}ms`)); // bez tela, bez IP adrese
    try {
      if (req.method === 'GET' && url.pathname === '/health') return send(res, 200, { ok: true, version: VERSION });
      if (req.method === 'GET' && url.pathname === '/') return send(res, 200, API_HELP, 'text/plain; charset=utf-8');
      if (req.method === 'GET' && url.pathname === '/example') return send(res, 200, EXAMPLE);
      if (!['/invoice', '/validate', '/link'].includes(url.pathname)) return send(res, 404, { error: 'Not found' });
      if (req.method !== 'POST') return send(res, 405, { error: 'Use POST' }, undefined, { Allow: 'POST' });
      if (token && req.headers.authorization !== `Bearer ${token}`) return send(res, 401, { error: 'Unauthorized' });
      if (perMinute > 0) {
        const ip = req.socket.remoteAddress || '';
        const n = (hits.get(ip) || 0) + 1; hits.set(ip, n);
        if (n > perMinute) return send(res, 429, { error: 'Too many requests' }, undefined, { 'Retry-After': '60' });
      }
      if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) return send(res, 415, { error: 'Content-Type must be application/json' });

      const body = await readBody(req);
      let list;
      try { list = parseInput(body); } catch (e) { if (e instanceof UserError) return send(res, 400, { error: e.message.split('\n')[0], errors: e.errors || [] }); throw e; }
      const invoices = list.map(Invoice.normalize);

      if (url.pathname === '/validate') return send(res, 200, { ok: true, invoices: invoices.map((d) => ({ number: d.number, total: Invoice.total(d.items), currency: d.currency, ips: Invoice.render(d).ips })) });
      if (url.pathname === '/link') return send(res, 200, { urls: list.map((d) => Invoice.link(APP_URL, d)) });

      const html = htmlDocument(invoices);
      if (url.searchParams.get('format') === 'html') {
        return send(res, 200, html, 'text/html; charset=utf-8', { 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:" });
      }
      await slot();
      let pdf;
      try { pdf = await toPdf(html); } finally { release(); }
      return send(res, 200, pdf, 'application/pdf', { 'Content-Disposition': `inline; filename="${defaultName(invoices, '.pdf')}"` });
    } catch (e) {
      if (!res.headersSent) send(res, e.status || 500, { error: e.status ? e.message : 'Internal error' });
      if (!e.status) console.error(e.message);
    }
  });
  server.requestTimeout = 90000;
  server.listen(port, host, () => {
    console.log(`Fakturko API ${VERSION} on http://${host}:${port}  (PDF: ${findChrome() || 'Chrome not found, only ?format=html works'})`);
    if (!token) console.log('No FAKTURKO_TOKEN set: anyone who can reach this port can use it.');
  });
  for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => server.close(() => process.exit(0)));
}

const API_HELP = `Fakturko API: invoice JSON in, PDF out. Nothing is stored.

POST /invoice            JSON invoice (or an array, max 50) -> PDF
POST /invoice?format=html                                     -> HTML
POST /validate           -> number, total, IPS QR status, or 400 with errors
POST /link               -> link that opens the invoice in the Fakturko web app
GET  /example            -> example invoice JSON
GET  /health

Format: https://github.com/bokunda/Fakturko#invoice-json
`;

const HELP = `Fakturko ${VERSION}: invoice JSON to PDF or HTML. Nothing leaves your machine.

Usage:
  fakturko <invoice.json | -> [-o out.pdf] [--html]   make a PDF (or HTML) from JSON (one invoice or an array)
  fakturko link <invoice.json | -> [--base URL]       print a link that opens the invoice in the web app
  fakturko example [-o invoice.json]                  print (or save) an example invoice JSON
  fakturko serve [--port 8080] [--host 127.0.0.1]     run the HTTP API (see README)

PDF needs Chrome, Edge or Chromium (set CHROME_PATH if it is not found).
Format: https://github.com/bokunda/Fakturko#invoice-json
`;

/* ---------- Komande ---------- */
async function main(argv) {
  const opt = (name, def) => { const i = argv.indexOf(name); if (i < 0) return def; const v = argv[i + 1]; argv.splice(i, 2); return v; };
  const flag = (name) => { const i = argv.indexOf(name); if (i < 0) return false; argv.splice(i, 1); return true; };
  if (!argv.length || flag('-h') || flag('--help')) return process.stdout.write(HELP);
  if (flag('-v') || flag('--version')) return console.log(VERSION);
  const cmd = argv[0];

  if (cmd === 'example') {
    const to = opt('-o', opt('--out', '-')), json = JSON.stringify(EXAMPLE, null, 2) + '\n';
    return to === '-' ? process.stdout.write(json) : fsp.writeFile(to, json);
  }
  if (cmd === 'serve') {
    const port = +opt('--port', process.env.PORT || 8080), host = opt('--host', process.env.HOST || '127.0.0.1');
    return serve({ port, host });
  }
  if (cmd === 'link') {
    const base = opt('--base', APP_URL), file = argv[1];
    if (!file) throw new UserError('Usage: fakturko link <invoice.json | ->');
    const list = inlineLogos(parseInput(await readArg(file)), file === '-' ? process.cwd() : path.dirname(path.resolve(file)));
    for (const d of list) console.log(Invoice.link(base, d));
    return;
  }

  const out = opt('-o', opt('--out', null)), asHtml = flag('--html'), file = argv[0];
  const list = inlineLogos(parseInput(await readArg(file)), file === '-' ? process.cwd() : path.dirname(path.resolve(file)));
  const invoices = list.map(Invoice.normalize);
  for (const d of invoices) {
    const r = Invoice.render(d);
    if (!r.ips.skipped && !r.ips.ok) console.error(`${d.number}: IPS QR not shown (${r.ips.errors.join(', ')})`);
  }
  const html = htmlDocument(invoices);
  const target = out || defaultName(invoices, asHtml ? '.html' : '.pdf');
  if (target === '-') return process.stdout.write(asHtml ? html : await toPdf(html));
  await fsp.writeFile(target, asHtml ? html : await toPdf(html));
  console.error(`${target} (${invoices.map((d) => d.number).join(', ')})`);
}

main(process.argv.slice(2)).catch((e) => {
  console.error(e instanceof UserError ? e.message : 'Error: ' + e.message);
  process.exit(1);
});
