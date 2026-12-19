/* Fakturko — UI: forma, izbor/čuvanje šablona, pregled i štampa fakture. */
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nl2br = (s) => esc(s).replace(/\n/g, '<br>');

  const DEFAULT_TAX = 'Po osnovu Zakona o PDV-u, Član 33, stav 1 preduzetnik nije u sistemu PDV-a.';
  const DEFAULT_COMMENT = 'Faktura je važeća bez pečata i potpisa.';

  /* ---------- Šeme kolekcija (šabloni) ---------- */
  const COLS = {
    agencies: {
      title: 'Agencije', one: 'Agencija',
      fields: [
        { k: 'name', l: 'Naziv', req: true },
        { k: 'website', l: 'Sajt' },
        { k: 'logo', l: 'Logo', type: 'image' },
      ],
      main: (x) => x.name, sub: (x) => x.website,
    },
    providers: {
      title: 'Pružaoci usluga', one: 'Pružalac usluga',
      fields: [
        { k: 'name', l: 'Pun naziv', type: 'textarea', req: true },
        { k: 'pib', l: 'PIB' }, { k: 'mb', l: 'MB' },
        { k: 'address', l: 'Adresa' },
        { k: 'phone', l: 'Telefon' }, { k: 'email', l: 'Email' },
        { k: 'place', l: 'Mesto prometa (podrazumevano)' },
        { k: 'signer', l: 'Potpisnik' },
      ],
      main: (x) => x.signer || x.name, sub: (x) => [x.pib && 'PIB ' + x.pib, x.address].filter(Boolean).join(' · '),
    },
    accounts: {
      title: 'Računi', one: 'Račun',
      fields: [{ k: 'number', l: 'Broj računa', req: true }, { k: 'bank', l: 'Opis / banka' }, { k: 'payee', l: 'Naziv primaoca za IPS QR (do 70 znakova)' }],
      main: (x) => x.number, sub: (x) => x.bank,
    },
    clients: {
      title: 'Klijenti', one: 'Klijent',
      fields: [
        { k: 'name', l: 'Naziv', req: true },
        { k: 'pib', l: 'PIB' }, { k: 'mb', l: 'MB' },
        { k: 'address', l: 'Adresa', type: 'textarea' },
        { k: 'phone', l: 'Telefon' }, { k: 'email', l: 'Email' },
      ],
      main: (x) => x.name, sub: (x) => [x.pib && 'PIB ' + x.pib, (x.address || '').replace(/\n/g, ' ')].filter(Boolean).join(' · '),
    },
    services: {
      title: 'Usluge', one: 'Usluga',
      fields: [{ k: 'name', l: 'Naziv usluge', req: true }, { k: 'unit', l: 'Jedinica' }],
      main: (x) => x.name, sub: (x) => x.unit && 'Jedinica: ' + x.unit,
    },
  };
  const PICK_KEY = { agencies: 'agencyId', providers: 'providerId', accounts: 'accountId', clients: 'clientId' };

  /* ---------- Formatiranje ---------- */
  const today = () => new Date().toISOString().slice(0, 10);
  const fmtDate = (iso) => { if (!iso) return ''; const [y, m, d] = iso.split('-'); return `${+d}. ${+m}. ${y}`; };
  const fmtMoney = (n) => {
    const [i, f] = (Math.round((+n || 0) * 100) / 100).toFixed(2).split('.');
    return i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ',' + f;
  };
  const addDays = (iso, n) => {
    if (!iso) return '';
    const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const num = (v) => parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.')) || 0;
  const ONES = ['nula', 'jedan', 'dva', 'tri', 'četiri', 'pet', 'šest', 'sedam', 'osam', 'devet', 'deset', 'jedanaest', 'dvanaest', 'trinaest', 'četrnaest', 'petnaest', 'šesnaest', 'sedamnaest', 'osamnaest', 'devetnaest'];
  const TENS = ['', '', 'dvadeset', 'trideset', 'četrdeset', 'pedeset', 'šezdeset', 'sedamdeset', 'osamdeset', 'devedeset'];
  const words = (n) => (n < 20 ? ONES[n] : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '') : String(n));

  /* ---------- Stanje (nacrt fakture) ---------- */
  function defaults() {
    const prov = Store.list('providers')[0];
    const svc = Store.list('services')[0];
    return {
      agencyId: Store.list('agencies')[0]?.id || null,
      providerId: prov?.id || null,
      accountId: Store.list('accounts')[0]?.id || null,
      clientId: Store.list('clients')[0]?.id || null,
      date: today(), serviceDate: today(), seq: Store.lastSeq(today()) + 1, due: 10, number: '', numberManual: false,
      place: prov?.place || '',
      items: [{ name: svc?.name || '', unit: svc?.unit || '1', qty: 1, price: 0 }],
      comment: DEFAULT_COMMENT, tax: DEFAULT_TAX,
      ips: true, sf: '221',
    };
  }
  let st = Object.assign(defaults(), Store.getDraft() || {});
  if (!Store.get('clients', st.clientId)) st.clientId = Store.list('clients')[0]?.id || null;
  const persist = () => Store.setDraft(st);

  // Broj = datum + redni broj u danu (npr. 20261127/1). Ručna izmena ima prednost.
  const autoNo = () => (st.date || today()).replace(/-/g, '') + '/' + (st.seq || 1);
  const invoiceNo = () => (st.numberManual && st.number) || autoNo();
  const nextSeq = (date) => (Store.lastSeq(date) || 0) + 1;
  const fileName = () => {
    const ag = Store.get('agencies', st.agencyId);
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
      const col = b.dataset.col, item = Store.get(col, st[PICK_KEY[col]]);
      b.querySelector('.picker-value').innerHTML = item
        ? `<strong>${esc(COLS[col].main(item))}</strong>${COLS[col].sub(item) ? `<small>${esc(COLS[col].sub(item))}</small>` : ''}`
        : '<em>Izaberi ili dodaj…</em>';
      b.classList.toggle('empty', !item);
    });
    $('#services-list').innerHTML = Store.list('services').map((s) => `<option value="${esc(s.name)}"></option>`).join('');
  }

  function renderItems() {
    $('#items').innerHTML = st.items.map((it, i) => `
      <div class="item" data-i="${i}">
        <label class="field span">Naziv usluge<input list="services-list" data-k="name" value="${esc(it.name)}"></label>
        <label class="field">Jedinica<input data-k="unit" value="${esc(it.unit)}"></label>
        <label class="field">Količina<input data-k="qty" inputmode="decimal" value="${esc(it.qty)}"></label>
        <label class="field">Cena (RSD)<input data-k="price" inputmode="decimal" value="${esc(it.price)}"></label>
        <button type="button" class="icon-btn del" title="Ukloni stavku" aria-label="Ukloni stavku" ${st.items.length < 2 ? 'disabled' : ''}>✕</button>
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
  function render() {
    const ag = Store.get('agencies', st.agencyId) || {};
    const pr = Store.get('providers', st.providerId) || {};
    const ac = Store.get('accounts', st.accountId) || {};
    const cl = Store.get('clients', st.clientId);
    const total = st.items.reduce((s, it) => s + num(it.qty) * num(it.price), 0);
    const due = Math.max(0, Math.round(num(st.due)));
    const noEl = $('#f-number');
    if (document.activeElement !== noEl) noEl.value = invoiceNo();
    $('#btn-auto-no').hidden = !st.numberManual;

    // IPS QR (NBS): primalac = naziv iz računa, ili pružalac + adresa
    let qrHtml = '';
    const hint = $('#ips-hint');
    if (st.ips) {
      const ips = IPS.build({
        account: ac.number,
        payee: ac.payee || [pr.name, pr.address].filter(Boolean).join(', '),
        amount: total,
        payer: cl?.name,
        code: st.sf,
        purpose: 'Faktura ' + invoiceNo(),
      });
      hint.hidden = ips.ok;
      hint.textContent = ips.ok ? '' : 'QR kod se ne prikazuje: ' + ips.errors.join(', ') + '.';
      if (ips.ok) qrHtml = `<div class="inv-qr">${IPS.svg(ips.text)}<div><b>IPS QR</b><span>Skenirajte kod u mobilnoj aplikaciji banke i platite bez prepisivanja podataka.</span></div></div>`;
    } else hint.hidden = true;

    // isti redosled za obe strane; prikazuje se samo ono što je uneto
    const details = (x) => kv('PIB', x.pib) + kv('MB', x.mb) + kv('Adresa', x.address, false) + kv('Telefon', x.phone) + kv('Email', x.email);
    const kv = (k, v, mono = true) => (v ? `<div class="kv"><span>${k}</span><span${mono ? ' class="mono"' : ''}>${nl2br(v)}</span></div>` : '');
    $('#sheet').innerHTML = `
      <header class="inv-head">
        <div class="inv-logo">${ag.logo ? `<img src="${esc(ag.logo)}" alt="${esc(ag.name)}">` : `<span class="inv-logo-text">${esc(ag.name || '')}</span>`}</div>
        <dl class="inv-meta">
          <div><dt>Datum fakture</dt><dd>${fmtDate(st.date)}</dd></div>
          <div><dt>Datum prometa</dt><dd>${fmtDate(st.serviceDate)}</dd></div>
          <div><dt>Mesto prometa</dt><dd>${esc(st.place)}</dd></div>
        </dl>
      </header>

      <div class="inv-title"><span>Faktura</span><strong class="mono">${esc(invoiceNo())}</strong></div>

      <div class="inv-parties">
        <section>
          <h3>Pružalac usluga</h3>
          <p class="inv-party-name">${nl2br(pr.name)}</p>
          ${details(pr)}
        </section>
        <section>
          <h3>Klijent</h3>
          ${cl ? `<p class="inv-party-name">${esc(cl.name)}</p>${details(cl)}`
              : '<p class="inv-missing">Izaberi klijenta</p>'}
        </section>
      </div>

      <table class="inv-items">
        <thead><tr><th>Naziv usluge</th><th>Jedinica</th><th>Količina</th><th>Iznos</th></tr></thead>
        <tbody>${st.items.map((it) => `<tr><td>${esc(it.name)}</td><td>${esc(it.unit)}</td><td>${esc(it.qty)}</td><td>${fmtMoney(num(it.qty) * num(it.price))}</td></tr>`).join('')}</tbody>
      </table>
      <div class="inv-total"><span>Ukupno za uplatu (RSD)</span><strong class="mono">${fmtMoney(total)}</strong></div>

      <div class="inv-notes">
        <section class="inv-pay">
          <h4>Napomena o plaćanju</h4>
          <div class="inv-pay-grid">
            <div><span>Račun primaoca</span><strong class="mono">${esc(ac.number || '—')}</strong></div>
            <div><span>Rok plaćanja</span><strong>${fmtDate(addDays(st.date, due))}</strong></div>
          </div>
          <p class="inv-pay-note">Molimo Vas da iznos uplatite na dinarski račun u roku od ${due} (${words(due)}) dana od navedenog datuma fakture.</p>
        </section>
        ${st.tax ? `<section><h4>Napomena o poreskom rešenju</h4><p>${nl2br(st.tax)}</p></section>` : ''}
        ${st.comment ? `<section><h4>Komentar / opis usluge</h4><p>${nl2br(st.comment)}</p></section>` : ''}
      </div>

      <div class="inv-bottom">
        ${qrHtml}
        <div class="inv-sign">
          <div>${esc(ag.name || '')}</div>
          <div class="inv-sign-line"></div>
          <div>${esc(pr.signer || '')}</div>
        </div>
      </div>
      <footer class="inv-foot"><span>${esc(ag.website || '')}</span><span>${esc(ag.name || '')} · Faktura ${esc(invoiceNo())}</span></footer>`;
    fitSheet();
  }

  function fitSheet() {
    const fit = $('#sheet-fit'), sheet = $('#sheet');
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
    $('#mgr-title').textContent = COLS[col].title;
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
          <button type="button" class="icon-btn" data-edit="${x.id}" title="Izmeni" aria-label="Izmeni">✎</button>
          <button type="button" class="icon-btn" data-del="${x.id}" title="Obriši" aria-label="Obriši">🗑</button>
        </li>`).join('')
      : `<li class="mgr-empty">${q ? 'Nema rezultata.' : 'Još nema sačuvanih stavki.'} Klikni „+ Novo“ da dodaš.</li>`;
  }

  function openForm(item) {
    const def = COLS[mgrCol], f = $('#mgr-form');
    f.hidden = false;
    f.dataset.id = item?.id || '';
    f.innerHTML = `<h4>${item ? 'Izmeni' : 'Novo'}: ${esc(def.one)}</h4>` + def.fields.map((fd) => {
      const v = esc(item?.[fd.k] || '');
      if (fd.type === 'textarea') return `<label class="field">${fd.l}<textarea name="${fd.k}" rows="2" ${fd.req ? 'required' : ''}>${v}</textarea></label>`;
      if (fd.type === 'image') return `<div class="field">${fd.l}<div class="logo-field">
          <img class="logo-prev" src="${v}" alt="" ${v ? '' : 'hidden'}>
          <input type="hidden" name="${fd.k}" value="${v}">
          <label class="btn ghost small">Izaberi sliku<input type="file" accept="image/*" hidden data-img="${fd.k}"></label>
        </div></div>`;
      return `<label class="field">${fd.l}<input name="${fd.k}" value="${v}" ${fd.req ? 'required' : ''}></label>`;
    }).join('') + `<div class="mgr-actions"><button type="button" class="btn ghost small" data-cancel>Otkaži</button><button type="submit" class="btn primary small">Sačuvaj i izaberi</button></div>`;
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
    persist(); renderPickers(); render(); dlg.close();
  }

  $('#mgr-list').addEventListener('click', (e) => {
    const pick = e.target.closest('[data-id]'), ed = e.target.closest('[data-edit]'), del = e.target.closest('[data-del]');
    if (pick) choose(pick.dataset.id);
    if (ed) openForm(Store.get(mgrCol, ed.dataset.edit));
    if (del) {
      const x = Store.get(mgrCol, del.dataset.del);
      if (!confirm(`Obrisati „${COLS[mgrCol].main(x)}“?`)) return;
      Store.remove(mgrCol, x.id);
      if (st[PICK_KEY[mgrCol]] === x.id) { st[PICK_KEY[mgrCol]] = null; persist(); }
      renderList(); renderPickers(); render();
    }
  });

  $('#mgr-form').addEventListener('click', (e) => { if (e.target.closest('[data-cancel]')) e.currentTarget.hidden = true; });
  $('#mgr-form').addEventListener('change', (e) => {
    const k = e.target.dataset.img; if (!k || !e.target.files[0]) return;
    const file = e.target.files[0];
    if (file.size > 400 * 1024) { alert('Logo je veći od 400 KB. Izaberi manju sliku.'); return; }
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
    choose(saved.id);
  });

  document.querySelectorAll('[data-col]').forEach((b) => b.addEventListener('click', () => openManager(b.dataset.col)));

  /* ---------- Akcije ---------- */
  $('#btn-print').addEventListener('click', () => {
    const prev = document.title;
    document.title = fileName(); // predlog imena PDF fajla
    window.print();
    document.title = prev;
    if (!st.numberManual) Store.markIssued(st.date, st.seq);
  });

  $('#btn-export').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([Store.exportJSON()], { type: 'application/json' }));
    a.download = `fakturko-backup-${today()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  $('#file-import').addEventListener('change', async (e) => {
    const file = e.target.files[0]; if (!file) return;
    try {
      Store.importJSON(await file.text());
      location.reload();
    } catch (err) { alert('Uvoz nije uspeo: ' + err.message); }
    e.target.value = '';
  });

  $('#btn-reset').addEventListener('click', () => {
    st.comment = DEFAULT_COMMENT; st.tax = DEFAULT_TAX;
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
      date: today(), serviceDate: today(), seq: nextSeq(today()), number: '', numberManual: false,
      items: [{ name: Store.list('services')[0]?.name || '', unit: Store.list('services')[0]?.unit || '1', qty: 1, price: 0 }],
    });
    ['f-date', 'f-service-date', 'f-seq'].forEach((id) => { $('#' + id).value = st[{ 'f-date': 'date', 'f-service-date': 'serviceDate', 'f-seq': 'seq' }[id]]; });
    persist(); renderItems(); render();
  });
  bind('f-date', 'date'); bind('f-service-date', 'serviceDate'); bind('f-seq', 'seq', true);
  bind('f-place', 'place'); bind('f-due', 'due', true); bind('f-comment', 'comment'); bind('f-tax', 'tax'); bind('f-sf', 'sf');
  $('#f-ips').checked = !!st.ips;
  $('#f-ips').addEventListener('change', (e) => { st.ips = e.target.checked; persist(); render(); });
  renderPickers(); renderItems(); render();
  document.fonts?.ready.then(fitSheet);
})();
