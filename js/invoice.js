/* Fakturko — faktura kao podatak: format (JSON), provera i HTML lista.
 * Isti kod koriste aplikacija u pregledaču, CLI i API (cli/fakturko.mjs), pa je faktura svuda ista.
 * Zavisi od I18N (js/i18n.js) i IPS (js/ips.js). Bez DOM-a: radi i u Node-u.
 *
 * Format (sva polja osim provider, client i items su opciona):
 * {
 *   "type": "invoice" | "proforma" | "advance",      // faktura, predračun, avansni račun
 *   "number": "20261220/1",                            // ako nedostaje: datum + "/" + seq (P-/A- za predračun/avans)
 *   "seq": 1, "date": "2026-12-20", "serviceDate": "2026-12-20", "place": "Beograd", "dueDays": 10,
 *   "currency": "RSD" | "EUR" | "USD" | "GBP" | "CHF", "lang": "sr" | "en",
 *   "agency":   { "name", "website", "logo" },          // logo: data:image/...;base64,...
 *   "provider": { "name", "pib", "mb", "address", "phone", "email", "place", "signer" },
 *   "account":  { "number", "payee", "iban", "swift", "bankInfo" },
 *   "client":   { "name", "pib", "mb", "address", "phone", "email" },
 *   "items":    [{ "name", "unit", "qty", "price" }],
 *   "ips": true, "paymentCode": "221",
 *   "tax": "...", "comment": "..."                     // ako nedostaju: podrazumevani tekst na jeziku fakture; "" = bez
 * }
 */
(function (root) {
  const I18N = root.I18N, IPS = root.IPS;
  const TYPES = ['invoice', 'proforma', 'advance'];
  const CURRENCIES = ['RSD', 'EUR', 'USD', 'GBP', 'CHF'];
  const PREFIX = { proforma: 'P-', advance: 'A-' };
  const LIMITS = { items: 200, text: 2000 };

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nl2br = (s) => esc(s).replace(/\n/g, '<br>');
  const num = (v) => (typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.')) || 0);
  const isoOk = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !isNaN(new Date(s + 'T12:00:00Z'));
  const addDays = (iso, n) => {
    if (!isoOk(iso)) return '';
    const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  };
  const localToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const total = (items) => Math.round((items || []).reduce((s, it) => s + num(it.qty) * num(it.price), 0) * 100) / 100;
  const number = (d) => d.number || (PREFIX[d.type] || '') + String(d.date || '').replace(/-/g, '') + '/' + (d.seq || 1);
  const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  const str = (x) => (x == null ? '' : String(x));

  // Popunjava podrazumevane vrednosti; ne menja ulaz.
  function normalize(input) {
    const d = obj(input);
    const lang = I18N.LANGS.includes(d.lang) ? d.lang : 'sr';
    const def = I18N.defaults(lang);
    const date = isoOk(d.date) ? d.date : localToday();
    const provider = obj(d.provider);
    const out = {
      type: TYPES.includes(d.type) ? d.type : 'invoice',
      seq: Math.max(1, Math.round(num(d.seq)) || 1),
      date, serviceDate: isoOk(d.serviceDate) ? d.serviceDate : date,
      place: str(d.place ?? provider.place),
      dueDays: Math.max(0, Math.round(d.dueDays == null ? 10 : num(d.dueDays))),
      currency: CURRENCIES.includes(String(d.currency || '').toUpperCase()) ? String(d.currency).toUpperCase() : 'RSD',
      lang,
      agency: obj(d.agency), provider, account: obj(d.account), client: obj(d.client),
      items: (Array.isArray(d.items) ? d.items : []).map((it) => ({ name: str(obj(it).name), unit: str(obj(it).unit ?? '1') || '1', qty: obj(it).qty ?? 1, price: obj(it).price ?? 0 })),
      ips: d.ips !== false,
      paymentCode: str(d.paymentCode ?? '221'),
      tax: d.tax == null ? def.tax : str(d.tax),
      comment: d.comment == null ? def.comment : str(d.comment),
    };
    out.number = str(d.number) || number(out);
    return out;
  }

  // Greške u ulazu (prazna lista = ispravno). Poruke su na engleskom (API/CLI).
  function validate(input) {
    const d = obj(input), e = [];
    if (!input || typeof input !== 'object' || Array.isArray(input)) return ['the invoice must be a JSON object'];
    if (!str(obj(d.provider).name).trim()) e.push('provider.name is required');
    if (!str(obj(d.client).name).trim()) e.push('client.name is required');
    if (!Array.isArray(d.items) || !d.items.length) e.push('items must be a non-empty array');
    else if (d.items.length > LIMITS.items) e.push(`at most ${LIMITS.items} items`);
    else d.items.forEach((it, i) => { if (!str(obj(it).name).trim()) e.push(`items[${i}].name is required`); });
    for (const k of ['date', 'serviceDate']) if (d[k] != null && !isoOk(d[k])) e.push(`${k} must be YYYY-MM-DD`);
    if (d.type != null && !TYPES.includes(d.type)) e.push('type must be one of: ' + TYPES.join(', '));
    if (d.currency != null && !CURRENCIES.includes(String(d.currency).toUpperCase())) e.push('currency must be one of: ' + CURRENCIES.join(', '));
    if (d.lang != null && !I18N.LANGS.includes(d.lang)) e.push('lang must be one of: ' + I18N.LANGS.join(', '));
    const logo = obj(d.agency).logo;
    if (logo && !/^data:image\/(png|jpeg|gif|webp|svg\+xml);base64,[A-Za-z0-9+/=\s]+$/.test(logo)) e.push('agency.logo must be a data:image/...;base64 URI');
    const long = (v) => typeof v === 'string' && v.length > LIMITS.text;
    if (Object.values(d).some(long) || ['agency', 'provider', 'account', 'client'].some((p) => Object.entries(obj(d[p])).some(([k, v]) => k !== 'logo' && long(v)))) e.push(`text fields are limited to ${LIMITS.text} characters`);
    return e;
  }

  // HTML unutrašnjosti A4 lista (<article class="sheet">). Ulaz: normalizovana faktura.
  function render(d) {
    const ag = d.agency || {}, pr = d.provider || {}, ac = d.account || {}, cl = d.client || null;
    const type = d.type, cur = d.currency, fx = cur !== 'RSD', L = d.lang, due = d.dueDays;
    const sum = total(d.items), no = d.number;
    const it_ = (k, v) => I18N.tr(L, k, v);
    const fmtDate = (iso) => I18N.date(L, iso), fmtMoney = (n) => I18N.money(L, n);
    const title = it_('inv.title.' + type);

    // IPS QR (NBS): samo dinari i ne za avansni račun; primalac = naziv iz računa, ili pružalac + adresa
    let ips = { shown: false, ok: false, errors: [], skipped: !d.ips ? 'off' : fx ? 'fx' : type === 'advance' ? 'advance' : null };
    let qrHtml = '';
    if (!ips.skipped) {
      const r = IPS.build({
        account: ac.number,
        payee: ac.payee || [pr.name, pr.address].filter(Boolean).join(', '),
        amount: sum, payer: cl?.name, code: d.paymentCode,
        purpose: (type === 'proforma' ? 'Predracun ' : 'Faktura ') + no,
      });
      ips = { ...ips, ok: r.ok, errors: r.errors, shown: r.ok };
      if (r.ok) qrHtml = `<div class="inv-qr">${IPS.svg(r.text)}<div><b>IPS QR</b><span>${it_('inv.qr')}</span></div></div>`;
    }

    // Plaćanje: dinarski račun ili IBAN/SWIFT za devizne uplate. Avansni račun je već plaćen.
    const payCell = (label, value, cls = '') => (value ? `<div class="${cls}"><span>${label}</span><strong class="mono">${esc(value)}</strong></div>` : '');
    let pay = '';
    if (type !== 'advance') {
      const cells = fx && ac.iban
        ? payCell(it_('inv.iban'), ac.iban, 'acc') + payCell(it_('inv.swift'), ac.swift)
        : payCell(it_('inv.account'), ac.number || ac.iban || '—', 'acc');
      pay = `
        <section class="inv-pay">
          <h4>${it_('inv.payment')}</h4>
          <div class="inv-pay-grid">
            ${cells}
            <div><span>${it_('inv.dueDate')}</span><strong>${fmtDate(addDays(d.date, due))}</strong></div>
          </div>
          ${fx && ac.bankInfo ? `<p class="inv-pay-bank"><span>${it_('inv.bank')}</span> ${esc(ac.bankInfo).replace(/\n/g, ', ')}</p>` : ''}
          <p class="inv-pay-note">${it_(fx ? 'inv.payNoteFx' : 'inv.payNote', { days: due, words: I18N.words(L, due), cur })}</p>
          ${type === 'proforma' ? `<p class="inv-pay-note">${it_('inv.proformaNote')}</p>` : ''}
        </section>`;
    }
    const docNote = type === 'advance' ? `<section><h4>${it_('inv.noteHead')}</h4><p>${it_('inv.advanceNote')}</p></section>` : '';

    // isti redosled za obe strane; prikazuje se samo ono što je uneto
    const kv = (k, v, mono = true) => (v ? `<div class="kv"><span>${k}</span><span${mono ? ' class="mono"' : ''}>${nl2br(v)}</span></div>` : '');
    const details = (x) => kv(it_('inv.pib'), x.pib) + kv(it_('inv.mb'), x.mb) + kv(it_('inv.address'), x.address, false) + kv(it_('inv.phone'), x.phone) + kv(it_('inv.email'), x.email);
    const logoOk = ag.logo && /^(data:image\/|assets\/|https?:)/.test(ag.logo);

    const html = `
      <header class="inv-head">
        <div class="inv-logo">${logoOk ? `<img src="${esc(ag.logo)}" alt="${esc(ag.name)}">` : `<span class="inv-logo-text">${esc(ag.name || '')}</span>`}</div>
        <dl class="inv-meta">
          <div><dt>${it_('inv.date')}</dt><dd>${fmtDate(d.date)}</dd></div>
          ${type === 'proforma' ? '' : `<div><dt>${it_(type === 'advance' ? 'inv.advanceDate' : 'inv.serviceDate')}</dt><dd>${fmtDate(d.serviceDate)}</dd></div>`}
          <div><dt>${it_('inv.place')}</dt><dd>${esc(d.place)}</dd></div>
        </dl>
      </header>

      <div class="inv-title"><span>${title}</span><strong class="mono">${esc(no)}</strong></div>

      <div class="inv-parties">
        <section>
          <h3>${it_('inv.provider')}</h3>
          <p class="inv-party-name">${nl2br(pr.name)}</p>
          ${details(pr)}
        </section>
        <section>
          <h3>${it_('inv.client')}</h3>
          ${cl && cl.name ? `<p class="inv-party-name">${esc(cl.name)}</p>${details(cl)}`
              : `<p class="inv-missing">${it_('inv.missingClient')}</p>`}
        </section>
      </div>

      <table class="inv-items">
        <thead><tr><th>${it_('inv.name')}</th><th>${it_('inv.unit')}</th><th>${it_('inv.qty')}</th><th>${it_('inv.amount')}</th></tr></thead>
        <tbody>${d.items.map((it) => `<tr><td>${esc(it.name)}</td><td>${esc(it.unit)}</td><td>${esc(it.qty)}</td><td>${fmtMoney(num(it.qty) * num(it.price))}</td></tr>`).join('')}</tbody>
      </table>
      <div class="inv-total"><span>${it_(type === 'advance' ? 'inv.totalAdvance' : 'inv.total', { cur })}</span><strong class="mono">${fmtMoney(sum)}</strong></div>

      <div class="inv-notes">
        ${pay}
        ${docNote}
        ${d.tax ? `<section><h4>${it_('inv.taxHead')}</h4><p>${nl2br(d.tax)}</p></section>` : ''}
        ${d.comment ? `<section><h4>${it_('inv.commentHead')}</h4><p>${nl2br(d.comment)}</p></section>` : ''}
      </div>

      <div class="inv-bottom">
        ${qrHtml}
        <div class="inv-sign">
          <div>${esc(ag.name || '')}</div>
          <div class="inv-sign-line"></div>
          <div>${esc(pr.signer || '')}</div>
        </div>
      </div>
      <footer class="inv-foot"><span>${esc(ag.website || '')}</span><span>${esc(ag.name || '')} · ${title} ${esc(no)}</span></footer>`;
    return { html, ips, total: sum, number: no, title };
  }

  // Link ka aplikaciji sa fakturom u delu posle „#“ (pregledač ga ne šalje serveru).
  const b64url = {
    encode(text) {
      const bytes = new TextEncoder().encode(text);
      let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    },
    decode(s) {
      const bin = atob(String(s).replace(/-/g, '+').replace(/_/g, '/'));
      return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
    },
  };
  const link = (base, data) => String(base).replace(/#.*$/, '') + '#invoice=' + b64url.encode(JSON.stringify(data));

  root.Invoice = { TYPES, CURRENCIES, PREFIX, normalize, validate, render, total, number, addDays, num, esc, link, b64url };
})(typeof window !== 'undefined' ? window : globalThis);
