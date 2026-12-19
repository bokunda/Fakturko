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
      fields: [{ k: 'number', l: 'fld.number', req: true }, { k: 'bank', l: 'fld.bank' }, { k: 'payee', l: 'fld.payee' }],
      main: (x) => x.number, sub: (x) => x.bank,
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
  const today = () => new Date().toISOString().slice(0, 10);
  const addDays = (iso, n) => {
    if (!iso) return '';
    const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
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
      date: today(), serviceDate: today(), seq: Store.lastSeq(today()) + 1, due: 10, number: '', numberManual: false,
      place: prov?.place || '',
      items: [{ name: svc?.name || '', unit: svc?.unit || '1', qty: 1, price: 0 }],
      ...I18N.defaults(I18N.lang), invLang: I18N.lang,
      ips: true, sf: '221',
    };
  }
  let st = Object.assign(defaults(), Store.getDraft() || {});
  if (!I18N.LANGS.includes(st.invLang)) st.invLang = 'sr'; // stari nacrti su bili na srpskom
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
        <label class="field">${t('items.price')}<input data-k="price" inputmode="decimal" value="${esc(it.price)}"></label>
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
  function render() {
    const ag = Store.get('agencies', st.agencyId) || {};
    const pr = Store.get('providers', st.providerId) || {};
    const ac = Store.get('accounts', st.accountId) || {};
    const cl = Store.get('clients', st.clientId);
    const total = st.items.reduce((s, it) => s + num(it.qty) * num(it.price), 0);
    const due = Math.max(0, Math.round(num(st.due)));
    const L = st.invLang;
    const it_ = (k, v) => I18N.tr(L, k, v); // tekst na fakturi
    const fmtDate = (iso) => I18N.date(L, iso), fmtMoney = (n) => I18N.money(L, n);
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
      hint.hidden = ips.ok || !ac.number; // bez izabranog računa poruka samo smeta (prazna aplikacija)
      hint.textContent = ips.ok ? '' : t('ips.hidden', { errors: ips.errors.map((e) => t('ips.err.' + e)).join(', ') });
      if (ips.ok) qrHtml = `<div class="inv-qr">${IPS.svg(ips.text)}<div><b>IPS QR</b><span>${it_('inv.qr')}</span></div></div>`;
    } else hint.hidden = true;

    // isti redosled za obe strane; prikazuje se samo ono što je uneto
    const details = (x) => kv(it_('inv.pib'), x.pib) + kv(it_('inv.mb'), x.mb) + kv(it_('inv.address'), x.address, false) + kv(it_('inv.phone'), x.phone) + kv(it_('inv.email'), x.email);
    const kv = (k, v, mono = true) => (v ? `<div class="kv"><span>${k}</span><span${mono ? ' class="mono"' : ''}>${nl2br(v)}</span></div>` : '');
    $('#sheet').innerHTML = `
      <header class="inv-head">
        <div class="inv-logo">${ag.logo ? `<img src="${esc(ag.logo)}" alt="${esc(ag.name)}">` : `<span class="inv-logo-text">${esc(ag.name || '')}</span>`}</div>
        <dl class="inv-meta">
          <div><dt>${it_('inv.date')}</dt><dd>${fmtDate(st.date)}</dd></div>
          <div><dt>${it_('inv.serviceDate')}</dt><dd>${fmtDate(st.serviceDate)}</dd></div>
          <div><dt>${it_('inv.place')}</dt><dd>${esc(st.place)}</dd></div>
        </dl>
      </header>

      <div class="inv-title"><span>${it_('inv.title')}</span><strong class="mono">${esc(invoiceNo())}</strong></div>

      <div class="inv-parties">
        <section>
          <h3>${it_('inv.provider')}</h3>
          <p class="inv-party-name">${nl2br(pr.name)}</p>
          ${details(pr)}
        </section>
        <section>
          <h3>${it_('inv.client')}</h3>
          ${cl ? `<p class="inv-party-name">${esc(cl.name)}</p>${details(cl)}`
              : `<p class="inv-missing">${it_('inv.missingClient')}</p>`}
        </section>
      </div>

      <table class="inv-items">
        <thead><tr><th>${it_('inv.name')}</th><th>${it_('inv.unit')}</th><th>${it_('inv.qty')}</th><th>${it_('inv.amount')}</th></tr></thead>
        <tbody>${st.items.map((it) => `<tr><td>${esc(it.name)}</td><td>${esc(it.unit)}</td><td>${esc(it.qty)}</td><td>${fmtMoney(num(it.qty) * num(it.price))}</td></tr>`).join('')}</tbody>
      </table>
      <div class="inv-total"><span>${it_('inv.total')}</span><strong class="mono">${fmtMoney(total)}</strong></div>

      <div class="inv-notes">
        <section class="inv-pay">
          <h4>${it_('inv.payment')}</h4>
          <div class="inv-pay-grid">
            <div><span>${it_('inv.account')}</span><strong class="mono">${esc(ac.number || '—')}</strong></div>
            <div><span>${it_('inv.dueDate')}</span><strong>${fmtDate(addDays(st.date, due))}</strong></div>
          </div>
          <p class="inv-pay-note">${it_('inv.payNote', { days: due, words: I18N.words(L, due) })}</p>
        </section>
        ${st.tax ? `<section><h4>${it_('inv.taxHead')}</h4><p>${nl2br(st.tax)}</p></section>` : ''}
        ${st.comment ? `<section><h4>${it_('inv.commentHead')}</h4><p>${nl2br(st.comment)}</p></section>` : ''}
      </div>

      <div class="inv-bottom">
        ${qrHtml}
        <div class="inv-sign">
          <div>${esc(ag.name || '')}</div>
          <div class="inv-sign-line"></div>
          <div>${esc(pr.signer || '')}</div>
        </div>
      </div>
      <footer class="inv-foot"><span>${esc(ag.website || '')}</span><span>${esc(ag.name || '')} · ${it_('inv.title')} ${esc(invoiceNo())}</span></footer>`;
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

  // Jezik aplikacije
  function applyLang() {
    I18N.apply();
    document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === I18N.lang)));
    renderPickers(); renderItems(); render(); renderNotices();
    if (dlg.open) { $('#mgr-title').textContent = t(COLS[mgrCol].title); renderList(); $('#mgr-form').hidden = true; }
  }
  document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => { I18N.setLang(b.dataset.lang); applyLang(); }));

  applyLang();
  document.fonts?.ready.then(fitSheet);
})();
