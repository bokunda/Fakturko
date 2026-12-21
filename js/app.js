/* Fakturko — UI: forma, izbor/čuvanje šablona, pregled i štampa fakture. */
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nl2br = (s) => esc(s).replace(/\n/g, '<br>');

  const t = (k, v) => I18N.t(k, v);

  /* ---------- Šeme kolekcija (šabloni) ---------- */
  const COLS = {
    agencies: {
      title: 'col.agencies', one: 'pick.agencies',
      fields: [
        { k: 'name', l: 'fld.name', req: true },
        { k: 'website', l: 'fld.website' },
        { k: 'logo', l: 'fld.logo', type: 'image' },
      ],
      main: (x) => x.name, sub: (x) => x.website,
    },
    providers: {
      title: 'col.providers', one: 'pick.providers',
      fields: [
        { k: 'name', l: 'fld.fullName', type: 'textarea', req: true },
        { k: 'pib', l: 'fld.pib' }, { k: 'mb', l: 'fld.mb' },
        { k: 'address', l: 'fld.address' },
        { k: 'phone', l: 'fld.phone' }, { k: 'email', l: 'fld.email' },
        { k: 'place', l: 'fld.place' },
        { k: 'signer', l: 'fld.signer' },
      ],
      main: (x) => x.signer || x.name, sub: (x) => [x.pib && 'PIB ' + x.pib, x.address].filter(Boolean).join(' · '),
    },
    accounts: {
      title: 'col.accounts', one: 'pick.accounts',
      fields: [
        { k: 'number', l: 'fld.number' }, { k: 'bank', l: 'fld.bank' }, { k: 'payee', l: 'fld.payee' },
        { k: 'iban', l: 'fld.iban' }, { k: 'swift', l: 'fld.swift' }, { k: 'bankInfo', l: 'fld.bankInfo', type: 'textarea' },
      ],
      main: (x) => x.number || x.iban, sub: (x) => [x.bank, x.number && x.iban, x.swift].filter(Boolean).join(' · '),
    },
    clients: {
      title: 'col.clients', one: 'pick.clients',
      fields: [
        { k: 'name', l: 'fld.name', req: true },
        { k: 'pib', l: 'fld.pib' }, { k: 'mb', l: 'fld.mb' },
        { k: 'address', l: 'fld.address', type: 'textarea' },
        { k: 'phone', l: 'fld.phone' }, { k: 'email', l: 'fld.email' },
      ],
      main: (x) => x.name, sub: (x) => [x.pib && 'PIB ' + x.pib, (x.address || '').replace(/\n/g, ' ')].filter(Boolean).join(' · '),
    },
    services: {
      title: 'col.services', one: 'one.services',
      fields: [{ k: 'name', l: 'fld.serviceName', req: true }, { k: 'unit', l: 'fld.unit' }],
      main: (x) => x.name, sub: (x) => x.unit && t('sub.unit', { unit: x.unit }),
    },
  };
  const PICK_KEY = { agencies: 'agencyId', providers: 'providerId', accounts: 'accountId', clients: 'clientId' };

  /* ---------- Formatiranje ---------- */
  const addDays = (iso, n) => {
    if (!iso) return '';
    const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n);
    return isoDate(d);
  };
  const isoDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = () => isoDate(new Date()); // lokalni datum (toISOString je UTC, pa posle ponoći daje juče)
  const num = (v) => parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.')) || 0;

  /* ---------- Stanje (nacrt fakture) ---------- */
  function defaults() {
    const prov = Store.list('providers')[0];
    const svc = Store.list('services')[0];
    return {
      agencyId: Store.list('agencies')[0]?.id || null,
      providerId: prov?.id || null,
      accountId: Store.list('accounts')[0]?.id || null,
      clientId: Store.list('clients')[0]?.id || null,
      date: today(), serviceDate: today(), seq: Store.lastSeq(today(), 'invoice') + 1, due: 10, number: '', numberManual: false,
      place: prov?.place || '',
      items: [{ name: svc?.name || '', unit: svc?.unit || '1', qty: 1, price: 0 }],
      ...I18N.defaults(I18N.lang), invLang: I18N.lang,
      ips: true, sf: '221',
      docType: 'invoice', currency: 'RSD', rate: '', archiveId: null,
    };
  }
  let st = Object.assign(defaults(), Store.getDraft() || {});
  if (!I18N.LANGS.includes(st.invLang)) st.invLang = 'sr'; // stari nacrti su bili na srpskom
  if (!pick('clients')) st.clientId = Store.list('clients')[0]?.id || null;
  const persist = () => Store.setDraft(st);

  // Izabrana stavka šablona. Dokument otvoren iz arhive nosi kopiju podataka strana (st.parties)
  // iz trenutka izdavanja, pa ponovna štampa izgleda isto i kad se šablon kasnije promeni ili obriše.
  // Logo se ne kopira (veličina); uzima se iz trenutnog šablona agencije.
  function pick(col) {
    const id = st[PICK_KEY[col]], snap = st.parties?.[col], live = Store.get(col, id);
    if (snap && snap.id === id) return col === 'agencies' ? { ...snap, logo: live?.logo || '' } : snap;
    return live;
  }
  function snapshotParties() {
    const out = {};
    for (const col of Object.keys(PICK_KEY)) {
      const x = pick(col);
      if (x) { const { logo, ...rest } = x; out[col] = structuredClone(rest); }
    }
    return out;
  }

  // Broj = datum + redni broj u danu (npr. 20261127/1). Ručna izmena ima prednost.
  // Predračuni i avansni računi imaju prefiks i posebno brojanje (P-20261127/1, A-20261127/1).
  const PREFIX = { proforma: 'P-', advance: 'A-' };
  const noOf = (s) => (s.numberManual && s.number) || (PREFIX[s.docType] || '') + (s.date || today()).replace(/-/g, '') + '/' + (s.seq || 1);
  const invoiceNo = () => noOf(st);
  const nextSeq = (date, type = st.docType) => (Store.lastSeq(date, type) || 0) + 1;
  const isFx = () => (st.currency || 'RSD') !== 'RSD';
  const totalOf = (items) => items.reduce((s, it) => s + num(it.qty) * num(it.price), 0);
  const round2 = (n) => Math.round(n * 100) / 100;
  const docName = (type, l = I18N.lang) => I18N.tr(l, 'doc.' + (type || 'invoice'));
  const fileName = () => {
    const ag = pick('agencies');
    const slug = (ag?.name || 'faktura').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-');
    return `${slug}_${invoiceNo().replace('/', '_')}`;
  };

  /* ---------- Forma ---------- */
  const bind = (id, key, isNum) => {
    const el = $('#' + id);
    el.value = st[key] ?? '';
    el.addEventListener('input', () => { st[key] = isNum ? num(el.value) : el.value; persist(); render(); });
  };

  function renderPickers() {
    document.querySelectorAll('.picker').forEach((b) => {
      const col = b.dataset.col, item = pick(col);
      b.querySelector('.picker-value').innerHTML = item
        ? `<strong>${esc(COLS[col].main(item))}</strong>${COLS[col].sub(item) ? `<small>${esc(COLS[col].sub(item))}</small>` : ''}`
        : `<em>${t('pick.empty')}</em>`;
      b.classList.toggle('empty', !item);
    });
    $('#services-list').innerHTML = Store.list('services').map((s) => `<option value="${esc(s.name)}"></option>`).join('');
  }

  function renderItems() {
    $('#items').innerHTML = st.items.map((it, i) => `
      <div class="item" data-i="${i}">
        <label class="field span">${t('items.name')}<input list="services-list" data-k="name" value="${esc(it.name)}"></label>
        <label class="field">${t('items.unit')}<input data-k="unit" value="${esc(it.unit)}"></label>
        <label class="field">${t('items.qty')}<input data-k="qty" inputmode="decimal" value="${esc(it.qty)}"></label>
        <label class="field">${t('items.price', { cur: st.currency || 'RSD' })}<input data-k="price" inputmode="decimal" value="${esc(it.price)}"></label>
        <button type="button" class="icon-btn del" title="${t('items.remove')}" aria-label="${t('items.remove')}" ${st.items.length < 2 ? 'disabled' : ''}>✕</button>
      </div>`).join('');
  }

  $('#items').addEventListener('input', (e) => {
    const row = e.target.closest('.item'); if (!row) return;
    const it = st.items[+row.dataset.i], k = e.target.dataset.k;
    it[k] = e.target.value;
    if (k === 'name') {
      const s = Store.list('services').find((x) => x.name === e.target.value);
      if (s && s.unit) { it.unit = s.unit; row.querySelector('[data-k=unit]').value = s.unit; }
    }
    persist(); render();
  });
  $('#items').addEventListener('click', (e) => {
    if (!e.target.closest('.del')) return;
    st.items.splice(+e.target.closest('.item').dataset.i, 1);
    persist(); renderItems(); render();
  });
  $('#btn-add-item').addEventListener('click', () => {
    st.items.push({ name: '', unit: '1', qty: 1, price: 0 });
    persist(); renderItems(); render();
    $('#items .item:last-child input').focus();
  });

  /* ---------- Pregled fakture ---------- */
  // Trenutni nacrt u formatu fakture (js/invoice.js) — isti format koriste CLI, API, link i CSV
  function currentInvoice() {
    const strip = (x) => { if (!x) return {}; const { id, ...rest } = x; return rest; };
    return Invoice.normalize({
      type: st.docType || 'invoice', number: invoiceNo(), date: st.date, serviceDate: st.serviceDate, place: st.place,
      dueDays: Math.max(0, Math.round(num(st.due))), currency: st.currency || 'RSD', lang: st.invLang,
      agency: strip(pick('agencies')), provider: strip(pick('providers')), account: strip(pick('accounts')), client: strip(pick('clients')),
      items: st.items, ips: !!st.ips, paymentCode: st.sf, tax: st.tax || '', comment: st.comment || '',
    });
  }

  function render() {
    const ac = pick('accounts') || {};
    const type = st.docType || 'invoice', cur = st.currency || 'RSD', fx = isFx();
    const noEl = $('#f-number');
    if (document.activeElement !== noEl) noEl.value = invoiceNo();
    $('#btn-auto-no').hidden = !st.numberManual;
    $('#rate-field').hidden = !fx;
    $('#f-rate-label').textContent = t('f.rate', { cur });
    $('#fx-hint').hidden = !fx || type === 'advance' || !!ac.iban || !st.accountId;

    const r = Invoice.render(currentInvoice());
    $('#sheet').innerHTML = r.html;

    // Napomena ispod IPS polja: devize (info) ili zašto QR nije prikazan
    const hint = $('#ips-hint');
    hint.classList.toggle('info', r.ips.skipped === 'fx');
    if (r.ips.skipped === 'fx') { hint.hidden = false; hint.textContent = t('ips.fx'); }
    else if (r.ips.skipped) hint.hidden = true;
    else {
      hint.hidden = r.ips.ok || !ac.number; // bez izabranog računa poruka samo smeta (prazna aplikacija)
      hint.textContent = r.ips.ok ? '' : t('ips.hidden', { errors: r.ips.errors.map((e) => t('ips.err.' + e)).join(', ') });
    }
    fitSheet();
  }

  function fitSheet() {
    const fit = $('#sheet-fit'), sheet = $('#sheet');
    sheet.classList.remove('multi');
    sheet.style.minHeight = '0';
    const A4 = 297 * 96 / 25.4; // px
    sheet.classList.toggle('multi', sheet.offsetHeight > A4 + 1);
    sheet.style.minHeight = '';
    const scale = Math.min(1, fit.clientWidth / sheet.offsetWidth);
    sheet.style.transform = `scale(${scale})`;
    fit.style.height = sheet.offsetHeight * scale + 'px';
  }
  window.addEventListener('resize', fitSheet);

  /* ---------- Menadžer šablona (izbor / pretraga / dodavanje) ---------- */
  const dlg = $('#manager');
  let mgrCol = null;

  function openManager(col) {
    mgrCol = col;
    $('#mgr-title').textContent = t(COLS[col].title);
    $('#mgr-search').value = '';
    $('#mgr-form').hidden = true;
    renderList();
    dlg.showModal();
    $('#mgr-search').focus();
  }

  function renderList() {
    const q = $('#mgr-search').value.trim().toLowerCase();
    const def = COLS[mgrCol], sel = st[PICK_KEY[mgrCol]];
    const items = Store.list(mgrCol).filter((x) => !q || def.fields.some((f) => f.type !== 'image' && String(x[f.k] || '').toLowerCase().includes(q)));
    $('#mgr-list').innerHTML = items.length
      ? items.map((x) => `
        <li class="${x.id === sel ? 'selected' : ''}">
          <button type="button" class="mgr-pick" data-id="${x.id}">
            <strong>${esc(def.main(x))}</strong>${def.sub(x) ? `<small>${esc(def.sub(x))}</small>` : ''}
          </button>
          <button type="button" class="icon-btn" data-edit="${x.id}" title="${t('mgr.edit')}" aria-label="${t('mgr.edit')}">✎</button>
          <button type="button" class="icon-btn" data-del="${x.id}" title="${t('mgr.delete')}" aria-label="${t('mgr.delete')}">🗑</button>
        </li>`).join('')
      : `<li class="mgr-empty">${q ? t('mgr.noResults') : t('mgr.empty')} ${t('mgr.hint')}</li>`;
  }

  function openForm(item) {
    const def = COLS[mgrCol], f = $('#mgr-form');
    f.hidden = false;
    f.dataset.id = item?.id || '';
    f.innerHTML = `<h4>${item ? t('mgr.edit') : t('mgr.newTitle')}: ${esc(t(def.one))}</h4>` + def.fields.map((fd) => {
      const v = esc(item?.[fd.k] || '');
      if (fd.type === 'textarea') return `<label class="field">${t(fd.l)}<textarea name="${fd.k}" rows="2" ${fd.req ? 'required' : ''}>${v}</textarea></label>`;
      if (fd.type === 'image') return `<div class="field">${t(fd.l)}<div class="logo-field">
          <img class="logo-prev" src="${v}" alt="" ${v ? '' : 'hidden'}>
          <input type="hidden" name="${fd.k}" value="${v}">
          <label class="btn ghost small">${t('mgr.pickImage')}<input type="file" accept="image/*" hidden data-img="${fd.k}"></label>
        </div></div>`;
      return `<label class="field">${t(fd.l)}<input name="${fd.k}" value="${v}" ${fd.req ? 'required' : ''}></label>`;
    }).join('') + `<div class="mgr-actions"><button type="button" class="btn ghost small" data-cancel>${t('mgr.cancel')}</button><button type="submit" class="btn primary small">${t('mgr.save')}</button></div>`;
    f.querySelector('input,textarea').focus();
  }

  $('#mgr-search').addEventListener('input', renderList);
  $('#mgr-new').addEventListener('click', () => openForm(null));
  $('#mgr-close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

  function choose(id) {
    if (mgrCol === 'services') {
      const s = Store.get('services', id);
      const blank = st.items.find((it) => !it.name);
      if (blank) Object.assign(blank, { name: s.name, unit: s.unit || '1' });
      else st.items.push({ name: s.name, unit: s.unit || '1', qty: 1, price: 0 });
      renderItems();
    } else {
      st[PICK_KEY[mgrCol]] = id;
      if (mgrCol === 'providers') { const p = Store.get('providers', id); if (p?.place) { st.place = p.place; $('#f-place').value = p.place; } }
    }
    persist(); renderPickers(); render(); renderNotices(); dlg.close();
  }

  $('#mgr-list').addEventListener('click', (e) => {
    const pick = e.target.closest('[data-id]'), ed = e.target.closest('[data-edit]'), del = e.target.closest('[data-del]');
    if (pick) choose(pick.dataset.id);
    if (ed) openForm(Store.get(mgrCol, ed.dataset.edit));
    if (del) {
      const x = Store.get(mgrCol, del.dataset.del);
      if (!confirm(t('mgr.confirmDelete', { name: COLS[mgrCol].main(x) }))) return;
      Store.remove(mgrCol, x.id);
      if (st[PICK_KEY[mgrCol]] === x.id) { st[PICK_KEY[mgrCol]] = null; persist(); }
      renderList(); renderPickers(); render();
    }
  });

  $('#mgr-form').addEventListener('click', (e) => { if (e.target.closest('[data-cancel]')) e.currentTarget.hidden = true; });
  $('#mgr-form').addEventListener('change', (e) => {
    const k = e.target.dataset.img; if (!k || !e.target.files[0]) return;
    const file = e.target.files[0];
    if (file.size > 400 * 1024) { alert(t('err.logoSize')); return; }
    const r = new FileReader();
    r.onload = () => {
      const form = e.currentTarget || $('#mgr-form');
      form.querySelector(`input[name="${k}"]`).value = r.result;
      const img = form.querySelector('.logo-prev'); img.src = r.result; img.hidden = false;
    };
    r.readAsDataURL(file);
  });
  $('#mgr-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.currentTarget, item = { id: f.dataset.id || undefined };
    new FormData(f).forEach((v, k) => { item[k] = String(v).trim(); });
    const saved = Store.upsert(mgrCol, item);
    if (st.parties?.[mgrCol]?.id === saved.id) delete st.parties[mgrCol]; // izmena šablona važi i za otvoreni dokument
    choose(saved.id);
  });

  document.querySelectorAll('[data-col]').forEach((b) => b.addEventListener('click', () => openManager(b.dataset.col)));

  /* ---------- Akcije ---------- */
  $('#btn-print').addEventListener('click', () => {
    const blank = !st.clientId && totalOf(st.items) === 0; // prazan list se ne arhivira
    if (!blank && !archiveCurrent()) return;
    const prev = document.title;
    document.title = fileName(); // predlog imena PDF fajla
    window.print();
    document.title = prev;
    if (!st.numberManual) Store.markIssued(st.date, st.seq, st.docType);
    renderNotices();
  });

  $('#form').addEventListener('submit', (e) => e.preventDefault());

  // Dobrodošlica (prazna aplikacija) i podsetnik za rezervnu kopiju
  function renderNotices() {
    $('#welcome').hidden = Store.list('providers').length > 0;
    const last = Store.lastExport();
    const stale = !last || Date.now() - new Date(last).getTime() > 30 * 864e5;
    const show = Store.issuedCount() > 0 && stale;
    $('#backup-note').hidden = !show;
    if (show) $('#backup-text').textContent = last ? t('backup.old', { date: I18N.date(I18N.lang, last.slice(0, 10)) }) : t('backup.never');
  }
  $('#btn-start').addEventListener('click', () => { openManager('providers'); openForm(null); });
  $('#btn-example').addEventListener('click', () => {
    const ex = Store.loadExample();
    const first = (col) => ex[col]?.[0]?.id || null;
    Object.assign(st, { agencyId: first('agencies'), providerId: first('providers'), accountId: first('accounts'), clientId: first('clients') });
    const p = Store.get('providers', st.providerId); if (p?.place) { st.place = p.place; $('#f-place').value = p.place; }
    const svc = ex.services?.[0];
    if (svc && !st.items.some((it) => it.name)) st.items = [{ name: svc.name, unit: svc.unit || '1', qty: 1, price: 120000 }];
    persist(); renderPickers(); renderItems(); render(); renderNotices();
  });
  $('#btn-backup').addEventListener('click', () => $('#btn-export').click());

  $('#btn-export').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([Store.exportJSON()], { type: 'application/json' }));
    a.download = `fakturko-backup-${today()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    renderNotices();
  });

  $('#file-import').addEventListener('change', async (e) => {
    const file = e.target.files[0]; if (!file) return;
    try {
      Store.importJSON(await file.text());
      location.reload();
    } catch (err) { alert(t('err.import') + err.message); }
    e.target.value = '';
  });

  $('#btn-reset').addEventListener('click', () => {
    Object.assign(st, I18N.defaults(st.invLang));
    $('#f-comment').value = st.comment; $('#f-tax').value = st.tax;
    persist(); render();
  });

  /* ---------- Start ---------- */
  $('#f-number').addEventListener('input', (e) => {
    st.number = e.target.value.trim(); st.numberManual = !!st.number; persist(); render();
  });
  $('#btn-auto-no').addEventListener('click', () => { st.numberManual = false; st.number = ''; persist(); render(); });
  $('#f-date').addEventListener('change', (e) => {
    // novi datum → sledeći slobodan redni broj za taj dan
    st.seq = nextSeq(e.target.value); $('#f-seq').value = st.seq; persist(); render();
  });
  $('#btn-new').addEventListener('click', () => {
    Object.assign(st, {
      date: today(), serviceDate: today(), seq: nextSeq(today()), number: '', numberManual: false, archiveId: null, parties: null,
      items: [{ name: Store.list('services')[0]?.name || '', unit: Store.list('services')[0]?.unit || '1', qty: 1, price: 0 }],
    });
    persist(); syncForm();
  });
  // Sva polja forme iz stanja (posle nove fakture ili otvaranja iz arhive)
  const FIELDS = { 'f-date': 'date', 'f-service-date': 'serviceDate', 'f-seq': 'seq', 'f-place': 'place', 'f-due': 'due', 'f-comment': 'comment', 'f-tax': 'tax', 'f-sf': 'sf', 'f-inv-lang': 'invLang', 'f-doc-type': 'docType', 'f-currency': 'currency', 'f-rate': 'rate' };
  function syncForm() {
    for (const [id, k] of Object.entries(FIELDS)) $('#' + id).value = st[k] ?? '';
    $('#f-ips').checked = !!st.ips;
    renderPickers(); renderItems(); render(); renderNotices();
  }
  bind('f-date', 'date'); bind('f-service-date', 'serviceDate'); bind('f-seq', 'seq', true);
  bind('f-rate', 'rate');
  $('#f-doc-type').value = st.docType;
  $('#f-doc-type').addEventListener('change', (e) => {
    st.docType = e.target.value;
    if (!st.numberManual) { st.seq = nextSeq(st.date); $('#f-seq').value = st.seq; }
    persist(); render();
  });
  $('#f-currency').value = st.currency;
  $('#f-currency').addEventListener('change', (e) => { st.currency = e.target.value; persist(); renderItems(); render(); });
  bind('f-place', 'place'); bind('f-due', 'due', true); bind('f-comment', 'comment'); bind('f-tax', 'tax'); bind('f-sf', 'sf');
  $('#f-ips').checked = !!st.ips;
  $('#f-ips').addEventListener('change', (e) => { st.ips = e.target.checked; persist(); render(); });
  // Jezik fakture: podrazumevani tekstovi prate jezik, ručno izmenjeni ostaju
  $('#f-inv-lang').value = st.invLang;
  $('#f-inv-lang').addEventListener('change', (e) => {
    const from = I18N.defaults(st.invLang), to = I18N.defaults(e.target.value);
    if (st.tax === from.tax) st.tax = to.tax;
    if (st.comment === from.comment) st.comment = to.comment;
    st.invLang = e.target.value;
    $('#f-comment').value = st.comment; $('#f-tax').value = st.tax;
    persist(); render();
  });

  /* ---------- Arhiva izdatih dokumenata ---------- */
  const FLAT_LIMIT = 6e6, VAT_LIMIT = 8e6; // paušal (kalendarska godina), PDV (bilo kojih 12 meseci)
  const arc = $('#archive');
  const counts = (r) => r.type !== 'proforma'; // u promet ulaze fakture i avansni računi
  const rsdOf = (r) => (r.currency && r.currency !== 'RSD' ? (r.rsd ?? null) : r.total);
  const moneyCur = (n, cur) => I18N.money(I18N.lang, n) + ' ' + (cur || 'RSD');

  // Čuva trenutni dokument u arhivi (pri štampi). Isti broj iste vrste = isti dokument.
  // Zapis u arhivi iz nacrta (st ili nacrt iz CSV-a); rec = postojeći zapis koji se menja
  function recordOf(s, parties, rec) {
    const type = s.docType || 'invoice', cur = s.currency || 'RSD';
    const total = round2(totalOf(s.items)), rate = num(s.rate);
    const { archiveId, parties: _p, ...draft } = s;
    return {
      id: rec?.id, type, no: noOf(s), date: s.date,
      due: type === 'advance' ? '' : addDays(s.date, Math.max(0, Math.round(num(s.due)))),
      client: parties.clients?.name || '',
      currency: cur, total,
      rsd: cur !== 'RSD' ? (rate > 0 ? round2(total * rate) : rec?.rsd ?? null) : total,
      paid: rec ? rec.paid : type === 'advance', paidDate: rec ? rec.paidDate : (type === 'advance' ? s.serviceDate : ''),
      issuedAt: new Date().toISOString(),
      draft: structuredClone(draft), parties: structuredClone(parties),
    };
  }

  function archiveCurrent() {
    const no = invoiceNo(), type = st.docType || 'invoice';
    let rec = st.archiveId && Store.getInvoice(st.archiveId);
    if (rec && (rec.no !== no || rec.type !== type)) rec = null; // promenjen broj → novi dokument
    if (!rec) {
      const same = Store.findInvoice(type, no);
      if (same) {
        if (!confirm(t('arc.replace', { doc: docName(type), no }))) return false;
        rec = same;
      }
    }
    const saved = Store.saveInvoice(recordOf(st, snapshotParties(), rec));
    st.archiveId = saved.id;
    persist();
    return true;
  }

  function filtered() {
    const q = $('#arc-search').value.trim().toLowerCase(), y = $('#arc-year').value, ty = $('#arc-type').value;
    return Store.invoices()
      .filter((r) => (!y || r.date.startsWith(y)) && (!ty || r.type === ty) && (!q || (r.no + ' ' + r.client).toLowerCase().includes(q)))
      .sort((a, b) => b.date.localeCompare(a.date) || b.no.localeCompare(a.no, undefined, { numeric: true }));
  }

  function renderLimits() {
    const now = today(), year = now.slice(0, 4), from = addDays(now, -365); // poslednjih 12 meseci, uključujući danas
    const docs = Store.invoices().filter(counts);
    const sum = (pred) => docs.filter(pred).reduce((s, r) => s + (rsdOf(r) || 0), 0);
    const flat = sum((r) => r.date.startsWith(year)), vat = sum((r) => r.date > from && r.date <= now);
    const missing = docs.filter((r) => rsdOf(r) == null && (r.date > from || r.date.startsWith(year))).length;
    const bar = (label, hint, value, limit) => {
      const pct = value / limit * 100;
      return `<div class="limit ${pct >= 100 ? 'over' : pct >= 80 ? 'warn' : ''}">
        <div class="limit-top"><b>${label}</b><span class="mono">${moneyCur(value)}</span></div>
        <div class="limit-bar" data-pct="${Math.min(100, pct).toFixed(1)}"><i></i></div>
        <div class="limit-sub"><span>${hint}</span><span>${pct >= 100 ? t('lim.over', { amount: moneyCur(value - limit) }) : t('lim.left', { amount: moneyCur(limit - value) })}</span></div>
      </div>`;
    };
    const lim = (n) => moneyCur(n);
    $('#limits').innerHTML =
      bar(t('lim.flat', { year }), t('lim.flatHint', { limit: lim(FLAT_LIMIT) }), flat, FLAT_LIMIT) +
      bar(t('lim.vat'), t('lim.vatHint', { limit: lim(VAT_LIMIT) }), vat, VAT_LIMIT) +
      (missing ? `<p class="hint">${t('lim.missing', { n: missing })}</p>` : '') +
      sharesHtml(docs.filter((r) => r.date > from && r.date <= now), vat) +
      `<p class="muted limit-note">${t('lim.note')}</p>`;
    // širina trake preko CSSOM (CSP ne dozvoljava style atribute u HTML-u)
    document.querySelectorAll('.limit-bar').forEach((b) => { b.firstElementChild.style.width = b.dataset.pct + '%'; });
  }

  // Udeo klijenata u prometu za poslednjih 12 meseci (kriterijum 70% iz testa samostalnosti)
  const SHARE_LIMIT = 70;
  function sharesHtml(docs, total) {
    if (!(total > 0)) return '';
    const by = new Map();
    for (const r of docs) {
      const k = (r.client || '—').trim(), key = k.toLowerCase();
      const cur = by.get(key) || { name: k, sum: 0 };
      cur.sum += rsdOf(r) || 0;
      by.set(key, cur);
    }
    const list = [...by.values()].sort((a, b) => b.sum - a.sum).slice(0, 5);
    return `<div class="shares">
      <div class="limit-top"><b>${t('share.title')}</b></div>
      ${list.map((c) => {
        const pct = c.sum / total * 100;
        return `<div class="share ${pct >= SHARE_LIMIT ? 'over' : pct >= SHARE_LIMIT - 10 ? 'warn' : ''}">
          <span class="share-name">${esc(c.name)}</span>
          <div class="limit-bar" data-pct="${pct.toFixed(1)}"><i></i></div>
          <span class="mono share-pct">${pct.toFixed(0)}%</span>
        </div>`;
      }).join('')}
      <p class="muted share-note">${t('share.note', { limit: SHARE_LIMIT })} <a href="clanci/test-samostalnosti-preduzetnik.html" target="_blank" rel="noopener">${t('share.more')}</a></p>
    </div>`;
  }

  function renderArchive() {
    renderLimits();
    const now = today(), list = filtered(), L = I18N.lang;
    const fd = (iso) => I18N.date(L, iso);
    $('#arc-list').innerHTML = list.length ? list.map((r) => {
      const fx = r.currency && r.currency !== 'RSD';
      const late = !r.paid && r.type === 'invoice' && r.due && r.due < now;
      const days = late ? Math.round((new Date(now) - new Date(r.due)) / 864e5) : 0;
      const status = r.paid ? (r.paidDate ? t('arc.paidOn', { date: fd(r.paidDate) }) : '')
        : r.due ? (late ? t('arc.overdue', { days }) : t('arc.due', { date: fd(r.due) })) : '';
      return `<div class="arc-row ${late ? 'late' : ''} ${r.id === st.archiveId ? 'current' : ''}" data-id="${r.id}">
        <div class="arc-no"><strong class="mono">${esc(r.no)}</strong><small class="badge ${r.type}">${docName(r.type)}</small></div>
        <div class="arc-client"><span>${esc(r.client || '—')}</span><small>${fd(r.date)}</small></div>
        <div class="arc-amount"><span class="mono">${moneyCur(r.total, r.currency)}</span>
          ${fx ? `<input class="mono" data-rsd inputmode="decimal" placeholder="${t('arc.rsd')}" title="${t('arc.rsd')}" value="${r.rsd != null ? esc(I18N.money('sr', r.rsd).replace(/\u00a0/g, '')) : ''}">` : ''}</div>
        <div class="arc-status">
          ${r.type === 'proforma' ? '' : `<label class="check"><input type="checkbox" data-paid ${r.paid ? 'checked' : ''}> ${t('arc.paid')}</label>`}
          <small class="${late ? 'late-text' : ''}">${status}</small>
        </div>
        <div class="arc-actions">
          <button type="button" class="link" data-open>${t('arc.open')}</button>
          <button type="button" class="link" data-dup>${t(r.type === 'proforma' ? 'arc.toInvoice' : 'arc.duplicate')}</button>
          <button type="button" class="icon-btn" data-del title="${t('arc.delete')}" aria-label="${t('arc.delete')}">🗑</button>
        </div>
      </div>`;
    }).join('') : `<p class="mgr-empty">${Store.invoices().length ? t('arc.noResults') : t('arc.empty')}</p>`;

    const inSum = list.filter(counts);
    const total = inSum.reduce((s, r) => s + (rsdOf(r) || 0), 0);
    const unpaid = list.filter((r) => r.type === 'invoice' && !r.paid).reduce((s, r) => s + (rsdOf(r) || 0), 0);
    $('#arc-sum').textContent = list.length ? t('arc.sum', { n: list.length, total: moneyCur(total) }) + (unpaid ? ' · ' + t('arc.unpaid', { amount: moneyCur(unpaid) }) : '') : '';
    $('#kpo-year').textContent = t('kpo.forYear', { year: kpoYear() });
  }

  function openArchive() {
    const years = [...new Set(Store.invoices().map((r) => r.date.slice(0, 4)).concat(today().slice(0, 4)))].sort().reverse();
    const sel = $('#arc-year'), prev = sel.value;
    sel.innerHTML = `<option value="">${t('arc.allYears')}</option>` + years.map((y) => `<option>${y}</option>`).join('');
    sel.value = years.includes(prev) ? prev : today().slice(0, 4);
    renderArchive();
    if (!arc.open) arc.showModal();
  }

  // Otvaranje ili dupliranje dokumenta iz arhive menja trenutni nacrt
  function loadRecord(r, dup) {
    if (!st.archiveId && totalOf(st.items) > 0 && !confirm(t('arc.replaceDraft'))) return;
    const next = Object.assign(defaults(), structuredClone(r.draft || {}));
    if (dup) {
      const type = r.type === 'proforma' ? 'invoice' : r.type;
      Object.assign(next, { docType: type, date: today(), serviceDate: today(), number: '', numberManual: false, archiveId: null, rate: '', parties: null }); // kurs je za novi datum, podaci strana iz šablona
      next.seq = (Store.lastSeq(today(), type) || 0) + 1;
    } else Object.assign(next, { archiveId: r.id, parties: structuredClone(r.parties || null) });
    st = next;
    persist(); syncForm(); arc.close();
  }

  $('#btn-archive').addEventListener('click', openArchive);
  $('#arc-close').addEventListener('click', () => arc.close());
  arc.addEventListener('click', (e) => { if (e.target === arc) arc.close(); });
  ['arc-search', 'arc-year', 'arc-type'].forEach((id) => $('#' + id).addEventListener('input', renderArchive));
  $('#arc-list').addEventListener('click', (e) => {
    const row = e.target.closest('.arc-row'); if (!row) return;
    const r = Store.getInvoice(row.dataset.id);
    if (e.target.closest('[data-open]')) loadRecord(r, false);
    if (e.target.closest('[data-dup]')) loadRecord(r, true);
    if (e.target.closest('[data-del]')) {
      if (!confirm(t('arc.confirmDelete', { doc: docName(r.type), no: r.no }))) return;
      Store.removeInvoice(r.id);
      if (st.archiveId === r.id) { st.archiveId = null; persist(); }
      renderArchive();
    }
  });
  $('#arc-list').addEventListener('change', (e) => {
    const row = e.target.closest('.arc-row'); if (!row) return;
    if (e.target.matches('[data-paid]')) Store.updateInvoice(row.dataset.id, { paid: e.target.checked, paidDate: e.target.checked ? today() : '' });
    if (e.target.matches('[data-rsd]')) { const v = e.target.value.trim(); Store.updateInvoice(row.dataset.id, { rsd: v ? round2(num(v.includes(',') ? v.replace(/[.\s]/g, '') : v)) : null }); }
    renderArchive();
  });

  /* ---------- KPO knjiga (obrazac je uvek na srpskom) ---------- */
  const kpoYear = () => $('#arc-year').value || today().slice(0, 4);
  function kpoRows(year) {
    return Store.invoices().filter((r) => counts(r) && r.date.startsWith(year))
      .sort((a, b) => a.date.localeCompare(b.date) || a.no.localeCompare(b.no, undefined, { numeric: true }))
      .map((r, i) => ({
        rb: i + 1, date: I18N.date('sr', r.date),
        desc: I18N.tr('sr', 'kpo.desc', { doc: docName(r.type, 'sr'), no: r.no, client: r.client || '—' }) + (r.currency && r.currency !== 'RSD' ? ` (${I18N.money('sr', r.total)} ${r.currency})` : ''),
        amount: rsdOf(r),
      }));
  }
  function kpoCheck(rows, year) {
    if (!rows.length) { alert(t('kpo.empty', { year })); return false; }
    const missing = rows.filter((r) => r.amount == null).length;
    if (missing) alert(t('kpo.missing', { n: missing }));
    return true;
  }
  const kpoProvider = () => pick('providers') || Store.list('providers')[0] || {};

  $('#btn-kpo-csv').addEventListener('click', () => {
    const year = kpoYear(), rows = kpoRows(year);
    if (!kpoCheck(rows, year)) return;
    const S = (k) => I18N.tr('sr', k), pr = kpoProvider();
    const cell = (v) => (/[;"\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v));
    const amt = (n) => (n == null ? '' : n.toFixed(2).replace('.', ','));
    const sum = rows.reduce((s, r) => s + (r.amount || 0), 0);
    const lines = [
      [S('kpo.form'), S('kpo.head')],
      [S('kpo.taxpayer'), (pr.name || '').replace(/\n/g, ' ')], [S('kpo.pib'), pr.pib || ''], [S('kpo.year'), year], [],
      ['1', '2', '3', '4', '5'],
      [S('kpo.c1'), S('kpo.c2'), S('kpo.c3'), S('kpo.c4'), S('kpo.c5')],
      ...rows.map((r) => [r.rb, `${r.date} ${r.desc}`, '', amt(r.amount), amt(r.amount)]),
      ['', S('kpo.total'), '', amt(sum), amt(sum)],
    ];
    const csv = '\ufeff' + lines.map((l) => l.map(cell).join(';')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `kpo-${year}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  $('#btn-kpo-print').addEventListener('click', () => {
    const year = kpoYear(), rows = kpoRows(year);
    if (!kpoCheck(rows, year)) return;
    const S = (k) => I18N.tr('sr', k), pr = kpoProvider();
    const m = (n) => (n == null ? '—' : I18N.money('sr', n));
    const sum = rows.reduce((s, r) => s + (r.amount || 0), 0);
    $('#kpo').innerHTML = `
      <header class="kpo-head">
        <div><small>${S('kpo.form')}</small><h1>${S('kpo.head')}</h1></div>
        <dl>
          <div><dt>${S('kpo.taxpayer')}</dt><dd>${nl2br(pr.name || '')}</dd></div>
          ${pr.pib ? `<div><dt>${S('kpo.pib')}</dt><dd class="mono">${esc(pr.pib)}</dd></div>` : ''}
          ${pr.address ? `<div><dt>${S('kpo.address')}</dt><dd>${esc(pr.address)}</dd></div>` : ''}
          <div><dt>${S('kpo.year')}</dt><dd class="mono">${year}</dd></div>
        </dl>
      </header>
      <table>
        <thead>
          <tr><th>${S('kpo.c1')}</th><th>${S('kpo.c2')}</th><th>${S('kpo.c3')}</th><th>${S('kpo.c4')}</th><th>${S('kpo.c5')}</th></tr>
          <tr class="kpo-nums"><th>1</th><th>2</th><th>3</th><th>4</th><th>5</th></tr>
        </thead>
        <tbody>${rows.map((r) => `<tr><td>${r.rb}</td><td>${r.date} ${esc(r.desc)}</td><td></td><td class="mono">${m(r.amount)}</td><td class="mono">${m(r.amount)}</td></tr>`).join('')}</tbody>
        <tfoot><tr><td></td><td>${S('kpo.total')}</td><td></td><td class="mono">${m(sum)}</td><td class="mono">${m(sum)}</td></tr></tfoot>
      </table>`;
    const prev = document.title;
    document.title = `kpo-${year}`;
    document.body.classList.add('print-kpo');
    window.print();
    document.body.classList.remove('print-kpo');
    document.title = prev;
  });

  /* ---------- Uvoz: faktura iz linka (#invoice=...) i više faktura iz CSV-a ---------- */
  // Stranu (klijenta, pružaoca...) traži među šablonima; ako je nema, čuva je kao novi šablon.
  const norm = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const TEMPLATE_KEY = {
    agencies: (x) => norm(x.name),
    providers: (x) => norm(x.pib || x.name),
    accounts: (x) => (x.number ? IPS.normalizeAccount(x.number) : norm(x.iban).replace(/\s/g, '')),
    clients: (x) => norm(x.pib || x.name),
  };
  const COL_OF = { agency: 'agencies', provider: 'providers', account: 'accounts', client: 'clients' };
  // Isti PIB = ista strana; ako jednoj strani PIB nedostaje, poredi se naziv.
  const sameParty = (col, x, y) => (['providers', 'clients'].includes(col) && x.pib && y.pib
    ? norm(x.pib) === norm(y.pib)
    : ['providers', 'clients'].includes(col) ? norm(x.name) === norm(y.name) : TEMPLATE_KEY[col](x) === TEMPLATE_KEY[col](y));
  function ensureTemplate(col, x) {
    if (!TEMPLATE_KEY[col](x)) return null;
    const found = Store.list(col).find((y) => sameParty(col, x, y));
    return found ? found.id : Store.upsert(col, structuredClone(x)).id;
  }

  // Normalizovana faktura (Invoice) → nacrt aplikacije. Strane iz fakture idu u kopiju (parties),
  // pa se faktura prikazuje tačno onako kako je stigla, i kad se razlikuje od sačuvanog šablona.
  function draftFrom(d, raw, keepCurrent) {
    const next = defaults(), parties = {};
    for (const [k, col] of Object.entries(COL_OF)) {
      const x = raw[k] && typeof raw[k] === 'object' ? d[k] : null;
      if (x && TEMPLATE_KEY[col](x)) {
        const id = ensureTemplate(col, x);
        next[PICK_KEY[col]] = id;
        const { logo, ...rest } = x;
        parties[col] = { ...structuredClone(rest), id };
      } else if (keepCurrent) {
        next[PICK_KEY[col]] = st[PICK_KEY[col]]; // npr. agencija koja nije u linku: ostaje izabrana
        if (st.parties?.[col]) parties[col] = st.parties[col];
      }
    }
    return Object.assign(next, {
      docType: d.type, date: d.date, serviceDate: d.serviceDate, place: d.place, due: d.dueDays,
      currency: d.currency, invLang: d.lang, rate: '', archiveId: null, parties,
      items: d.items.map((it) => ({ name: it.name, unit: it.unit, qty: it.qty, price: it.price })),
      ips: d.ips, sf: d.paymentCode, tax: d.tax, comment: d.comment,
      number: raw.number ? d.number : '', numberManual: !!raw.number,
      seq: raw.seq ? d.seq : nextSeq(d.date, d.type),
    });
  }

  function importFromHash() {
    const m = location.hash.match(/^#invoice=(.*)$/s); // i neispravan link se čisti iz adrese
    if (!m) return;
    history.replaceState(null, '', location.pathname + location.search); // podaci ne ostaju u adresi
    let raw;
    try { raw = JSON.parse(Invoice.b64url.decode(m[1])); } catch (e) { alert(t('link.invalid') + e.message); return; }
    const errors = Invoice.validate(raw);
    if (errors.length) { alert(t('link.invalid') + errors.join('\n')); return; }
    if (!st.archiveId && totalOf(st.items) > 0 && !confirm(t('arc.replaceDraft'))) return;
    st = draftFrom(Invoice.normalize(raw), raw, true);
    persist(); syncForm();
    $('#link-note').hidden = false;
  }
  window.addEventListener('hashchange', importFromHash);
  $('#link-note-close').addEventListener('click', () => { $('#link-note').hidden = true; });

  /* CSV: jedan red = jedna stavka; isti „invoice“ = ista faktura. Pružalac, račun i agencija iz forme. */
  const CSV_COLUMNS = ['invoice', 'type', 'date', 'serviceDate', 'dueDays', 'currency', 'lang', 'number',
    'client.name', 'client.pib', 'client.mb', 'client.address', 'client.email', 'client.phone',
    'item.name', 'item.unit', 'item.qty', 'item.price', 'comment'];
  function parseCsv(text) {
    text = text.replace(/^\ufeff/, '');
    const first = text.split(/\r?\n/, 1)[0];
    const sep = [';', '\t', ','].map((c) => [c, first.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
      else if (c === '"') q = true;
      else if (c === sep) { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    const nonEmpty = rows.filter((r) => r.some((c) => c.trim()));
    if (nonEmpty.length < 2) throw new Error(t('batch.noRows'));
    const head = nonEmpty[0].map((h) => h.trim());
    const known = new Map(CSV_COLUMNS.map((c) => [c.toLowerCase(), c]));
    const keys = head.map((h) => known.get(h.toLowerCase()) || null);
    if (!keys.includes('item.name') || !keys.includes('client.name')) throw new Error(t('batch.needCols'));
    return nonEmpty.slice(1).map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] || '').trim()]).filter(([k]) => k)));
  }
  // „120.000,00“, „120000.50“, „1,5“ → broj
  const amount = (s) => {
    s = String(s || '').replace(/\s/g, '');
    s = /,\d{1,2}$/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    return parseFloat(s) || 0;
  };

  let batch = [];
  function buildBatch(rows) {
    const groups = new Map();
    rows.forEach((r, i) => { const k = r.invoice || '#' + i; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); });
    const strip = (x) => { if (!x) return undefined; const { id, ...rest } = x; return rest; };
    const used = {}; // dodeljeni redni brojevi u ovoj seriji, po vrsti i datumu
    return [...groups.values()].map((rs) => {
      const h = rs[0];
      const raw = {
        type: h.type || undefined, date: h.date || st.date, serviceDate: h.serviceDate || h.date || st.serviceDate,
        dueDays: h.dueDays !== '' && h.dueDays != null ? amount(h.dueDays) : num(st.due), currency: h.currency || undefined,
        lang: h.lang || st.invLang, number: h.number || undefined, place: st.place,
        agency: strip(pick('agencies')), provider: strip(pick('providers')), account: strip(pick('accounts')),
        client: Object.fromEntries(['name', 'pib', 'mb', 'address', 'email', 'phone'].map((k) => [k, h['client.' + k] || '']).filter(([, v]) => v)),
        items: rs.map((r) => ({ name: r['item.name'], unit: r['item.unit'] || '1', qty: r['item.qty'] ? amount(r['item.qty']) : 1, price: amount(r['item.price']) })),
        ips: !!st.ips, paymentCode: st.sf, tax: st.tax || '', comment: h.comment || st.comment || '',
      };
      const errors = Invoice.validate(raw);
      const d = Invoice.normalize(raw);
      if (!raw.number && !errors.length) {
        const k = d.type + ':' + d.date;
        used[k] = used[k] || Store.lastSeq(d.date, d.type);
        d.seq = raw.seq = ++used[k];
        d.number = Invoice.number({ ...d, number: '' });
      }
      return { raw, d, errors };
    });
  }

  function renderBatch() {
    const L = I18N.lang, ok = batch.filter((b) => !b.errors.length);
    $('#batch-list').innerHTML = !Store.list('providers').length || !st.providerId ? `<p class="hint">${t('batch.noProvider')}</p>`
      : !batch.length ? `<p class="mgr-empty">${t('batch.empty')}</p>`
      : `<div class="table-scroll"><table class="batch-table"><tbody>${batch.map((b) => `<tr class="${b.errors.length ? 'bad' : ''}">
          <td class="mono">${b.errors.length ? '—' : esc(b.d.number)}</td><td>${esc(b.d.client.name || '—')}</td><td>${I18N.date(L, b.d.date)}</td>
          <td class="mono num">${I18N.money(L, Invoice.total(b.d.items))} ${b.d.currency}</td>
          <td>${b.errors.length ? `<span class="late-text">${esc(b.errors.join('; '))}</span>` : `<span class="muted">${t('batch.ok')}</span>`}</td></tr>`).join('')}</tbody></table></div>`;
    $('#batch-sum').textContent = batch.length ? t('batch.sum', { n: batch.length, bad: batch.length - ok.length }) : '';
    const btn = $('#batch-print');
    btn.disabled = !ok.length;
    btn.textContent = t('batch.print', { n: ok.length });
  }

  $('#btn-batch').addEventListener('click', () => { batch = []; $('#batch-file').value = ''; renderBatch(); $('#batch').showModal(); });
  $('#batch-close').addEventListener('click', () => $('#batch').close());
  $('#batch-file').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { batch = buildBatch(parseCsv(await f.text())); } catch (err) { batch = []; alert(t('batch.err') + err.message); }
    renderBatch();
  });
  $('#batch-template').addEventListener('click', () => {
    const rows = [CSV_COLUMNS,
      ['1', 'invoice', today(), today(), '10', 'RSD', 'sr', '', 'PRIMER KLIJENT DOO', '100000002', '20000002', 'Bulevar oslobođenja 10, Novi Sad', '', '', 'Konsultantske usluge', '1', '1', '120000,00', ''],
      ['1', 'invoice', today(), today(), '10', 'RSD', 'sr', '', 'PRIMER KLIJENT DOO', '100000002', '20000002', 'Bulevar oslobođenja 10, Novi Sad', '', '', 'Održavanje', 'sat', '4', '5000,00', ''],
      ['2', 'invoice', today(), today(), '15', 'EUR', 'en', '', 'Foreign Client Ltd', '', '', 'Main St 1, Berlin', '', '', 'Software development', 'h', '20', '50,00', '']];
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map((c) => (/[;"\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = 'fakturko-primer.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  });
  $('#batch-print').addEventListener('click', () => {
    const ok = batch.filter((b) => !b.errors.length);
    if (!ok.length) return;
    const sheets = $('#batch-sheets');
    sheets.innerHTML = ok.map((b) => `<article class="sheet">${Invoice.render(b.d).html}</article>`).join('');
    const prev = document.title;
    document.title = `fakture_${today()}`;
    document.body.classList.add('print-batch');
    window.print();
    document.body.classList.remove('print-batch');
    document.title = prev;
    sheets.innerHTML = '';
    // posle štampe: svaka faktura u arhivu, klijenti u šablone, redni brojevi zauzeti
    for (const b of ok) {
      const draft = draftFrom(b.d, b.raw, true);
      Store.saveInvoice(recordOf(draft, draft.parties, Store.findInvoice(b.d.type, b.d.number)));
      if (!draft.numberManual) Store.markIssued(draft.date, draft.seq, draft.docType);
    }
    alert(t('batch.done', { n: ok.length }));
    batch = []; renderBatch(); $('#batch').close();
    renderPickers(); renderNotices();
    if (!st.numberManual) { st.seq = nextSeq(st.date); persist(); syncForm(); }
  });

  // Jezik aplikacije
  function applyLang() {
    I18N.apply();
    document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === I18N.lang)));
    renderPickers(); renderItems(); render(); renderNotices();
    if (arc.open) openArchive();
    if (dlg.open) { $('#mgr-title').textContent = t(COLS[mgrCol].title); renderList(); $('#mgr-form').hidden = true; }
  }
  document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => { I18N.setLang(b.dataset.lang); applyLang(); }));

  applyLang();
  importFromHash();
  document.fonts?.ready.then(fitSheet);
})();
