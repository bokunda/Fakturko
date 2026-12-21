/* Brzi testovi bez zavisnosti: node cli/test.mjs (ili npm test). PDF se ne testira (traži Chrome). */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fakturko.mjs');
const run = (args, input) => execFileSync(process.execPath, [CLI, ...args], { input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] });

const example = JSON.parse(run(['example']));
assert.equal(example.provider.name.length > 0, true);

// HTML: broj, iznos, QR, bez spoljnih zahteva
const html = run(['-', '--html', '-o', '-'], JSON.stringify(example));
assert.match(html, /20261220\/1/);
assert.match(html, /120&nbsp;000,00|120\u00a0000,00/);
assert.match(html, /aria-label="IPS QR kod"/);
assert.doesNotMatch(html, /(src|href)="https?:/);
assert.match(html, /default-src 'none'/);

// Predračun, devize, engleski
const fx = { ...example, type: 'proforma', currency: 'EUR', lang: 'en', account: { iban: 'RS35160000000012345654', swift: 'DBDBRSBG' }, items: [{ name: 'Dev', qty: 2, price: 50 }] };
const fxHtml = run(['-', '--html', '-o', '-'], JSON.stringify(fx));
assert.match(fxHtml, /Proforma invoice/);
assert.match(fxHtml, /P-20261220\/1/);
assert.match(fxHtml, /RS35160000000012345654/);
assert.match(fxHtml, /100\.00/);
assert.doesNotMatch(fxHtml, /IPS QR kod/); // QR samo za dinare

// HTML iz ulaza se escapuje
const xss = run(['-', '--html', '-o', '-'], JSON.stringify({ ...example, client: { name: '<img src=x onerror=alert(1)>' } }));
assert.doesNotMatch(xss, /<img src=x/);

// Neispravan ulaz: izlazni kod 1 i poruka
assert.throws(() => run(['-', '--html', '-o', '-'], '{"items":[]}'), /provider\.name is required/);
assert.throws(() => run(['-', '--html', '-o', '-'], JSON.stringify({ ...example, agency: { logo: '/etc/passwd' } }).replace('"/etc/passwd"', '"data:text/html,x"')), /agency\.logo/);

// Link: podaci posle # su isti JSON
const url = run(['link', '-', '--base', 'https://example.test/'], JSON.stringify(example)).trim();
assert.match(url, /^https:\/\/example\.test\/#invoice=[A-Za-z0-9_-]+$/);
const decoded = JSON.parse(Buffer.from(url.split('=')[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
assert.deepEqual(decoded, example);

// Fajl iz Windows PowerShell-a: UTF-16 ili UTF-8 sa BOM-om
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fk-test-')), bomFile = path.join(tmp, 'i.json');
for (const enc of ['utf16le', 'utf8']) {
  fs.writeFileSync(bomFile, '\ufeff' + JSON.stringify(example), enc);
  assert.match(run([bomFile, '--html', '-o', '-']), /Petar Petrović/);
}
run(['example', '-o', bomFile]);
assert.deepEqual(JSON.parse(fs.readFileSync(bomFile, 'utf8')), example);
fs.rmSync(tmp, { recursive: true });

console.log('ok');
