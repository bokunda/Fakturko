/* Fakturko — prevodi (sr / en).
 * Jezik aplikacije: I18N.lang (pamti se u localStorage, odvojeno od podataka).
 * Jezik fakture je posebna opcija na samoj fakturi (st.invLang) i koristi I18N.tr(lang, key). */
(function () {
  const STR = {
    sr: {
      'app.tagline': 'generator faktura',
      'welcome.title': 'Napravi fakturu za par minuta',
      'welcome.text': 'Dodaj svoje podatke (pružaoca usluga, račun i klijenta) i faktura je spremna za PDF. Možeš i da prvo pogledaš kako izgleda sa izmišljenim podacima.',
      'welcome.start': 'Dodaj svoje podatke',
      'welcome.example': 'Popuni primerom',
      'privacy.short': 'Podaci sa faktura ostaju u tvom pregledaču. Brojimo samo anonimne posete, bez kolačića.',
      'disclaimer': 'Fakturko ne zamenjuje knjigovođu. Proveri da li tvoje fakture moraju da idu kroz SEF.',
      'foot.articles': 'Članci',
      'foot.powered': 'Napravio',
      'backup.never': 'Još nisi napravio rezervnu kopiju podataka. Ako se obrišu podaci pregledača, nestaju i šabloni.',
      'backup.old': 'Poslednja rezervna kopija je od {date}.',
      'backup.now': 'Izvezi sada',
      'app.lang': 'Jezik aplikacije',
      'btn.new': 'Nova faktura',
      'btn.export': 'Izvezi podatke',
      'btn.import': 'Uvezi',
      'btn.print': 'Štampaj / PDF',
      'sec.parties': 'Strane',
      'sec.invoice': 'Faktura',
      'sec.items': 'Stavke',
      'sec.notes': 'Napomene',
      'pick.agencies': 'Agencija',
      'pick.providers': 'Pružalac usluga',
      'pick.accounts': 'Račun',
      'pick.clients': 'Klijent',
      'pick.empty': 'Izaberi ili dodaj…',
      'f.number': 'Broj fakture',
      'f.autoNo': 'vrati automatski',
      'f.date': 'Datum fakture',
      'f.seq': 'Redni broj u danu',
      'f.serviceDate': 'Datum prometa',
      'f.place': 'Mesto prometa',
      'f.due': 'Rok plaćanja (dana)',
      'f.sf': 'Šifra plaćanja',
      'f.invLang': 'Jezik fakture',
      'f.ips': 'IPS QR kod za plaćanje na fakturi',
      'f.comment': 'Komentar / opis usluge',
      'f.tax': 'Napomena o poreskom rešenju',
      'f.reset': 'Vrati podrazumevane vrednosti',
      'items.saved': 'Sačuvane usluge',
      'items.add': '+ Dodaj stavku',
      'items.name': 'Naziv usluge',
      'items.unit': 'Jedinica',
      'items.qty': 'Količina',
      'items.price': 'Cena (RSD)',
      'items.remove': 'Ukloni stavku',
      'preview': 'Pregled fakture',
      'mgr.close': 'Zatvori',
      'mgr.search': 'Pretraži…',
      'mgr.new': '+ Novo',
      'mgr.edit': 'Izmeni',
      'mgr.delete': 'Obriši',
      'mgr.noResults': 'Nema rezultata.',
      'mgr.empty': 'Još nema sačuvanih stavki.',
      'mgr.hint': 'Klikni „+ Novo“ da dodaš.',
      'mgr.newTitle': 'Novo',
      'mgr.cancel': 'Otkaži',
      'mgr.save': 'Sačuvaj i izaberi',
      'mgr.pickImage': 'Izaberi sliku',
      'mgr.confirmDelete': 'Obrisati „{name}“?',
      'col.agencies': 'Agencije', 'col.providers': 'Pružaoci usluga', 'col.accounts': 'Računi', 'col.clients': 'Klijenti', 'col.services': 'Usluge',
      'one.services': 'Usluga',
      'fld.name': 'Naziv', 'fld.website': 'Sajt', 'fld.logo': 'Logo', 'fld.fullName': 'Pun naziv',
      'fld.pib': 'PIB', 'fld.mb': 'MB', 'fld.address': 'Adresa', 'fld.phone': 'Telefon', 'fld.email': 'Email',
      'fld.place': 'Mesto prometa (podrazumevano)', 'fld.signer': 'Potpisnik',
      'fld.number': 'Broj računa', 'fld.bank': 'Opis / banka', 'fld.payee': 'Naziv primaoca za IPS QR (do 70 znakova)',
      'fld.serviceName': 'Naziv usluge', 'fld.unit': 'Jedinica', 'sub.unit': 'Jedinica: {unit}',
      'ips.hidden': 'QR kod se ne prikazuje: {errors}.',
      'ips.err.account': 'broj računa nije ispravan',
      'ips.err.payee': 'nedostaje naziv primaoca',
      'ips.err.amount': 'iznos mora biti veći od 0',
      'ips.err.code': 'šifra plaćanja mora imati 3 cifre (npr. 221)',
      'err.logoSize': 'Logo je veći od 400 KB. Izaberi manju sliku.',
      'err.import': 'Uvoz nije uspeo: ',
      'err.save': 'Čuvanje nije uspelo (možda je logo prevelik): ',
      'err.badFile': 'Neispravan fajl',

      // faktura
      'inv.title': 'Faktura',
      'inv.date': 'Datum fakture', 'inv.serviceDate': 'Datum prometa', 'inv.place': 'Mesto prometa',
      'inv.provider': 'Pružalac usluga', 'inv.client': 'Klijent', 'inv.missingClient': 'Izaberi klijenta',
      'inv.pib': 'PIB', 'inv.mb': 'MB', 'inv.address': 'Adresa', 'inv.phone': 'Telefon', 'inv.email': 'Email',
      'inv.name': 'Naziv usluge', 'inv.unit': 'Jedinica', 'inv.qty': 'Količina', 'inv.amount': 'Iznos',
      'inv.total': 'Ukupno za uplatu (RSD)',
      'inv.payment': 'Napomena o plaćanju', 'inv.account': 'Račun primaoca', 'inv.dueDate': 'Rok plaćanja',
      'inv.payNote': 'Molimo Vas da iznos uplatite na dinarski račun u roku od {days} ({words}) dana od navedenog datuma fakture.',
      'inv.taxHead': 'Napomena o poreskom rešenju', 'inv.commentHead': 'Komentar / opis usluge',
      'inv.qr': 'Skenirajte kod u mobilnoj aplikaciji banke i platite bez prepisivanja podataka.',
      'inv.defaultTax': 'Po osnovu Zakona o PDV-u, Član 33, stav 1 preduzetnik nije u sistemu PDV-a.',
      'inv.defaultComment': 'Faktura je važeća bez pečata i potpisa.',
    },
    en: {
      'app.tagline': 'invoice generator',
      'welcome.title': 'Make an invoice in minutes',
      'welcome.text': 'Add your details (provider, bank account and client) and the invoice is ready to save as PDF. Or first see how it looks with made-up data.',
      'welcome.start': 'Add your details',
      'welcome.example': 'Fill with example',
      'privacy.short': 'Invoice data stays in your browser. We only count anonymous visits, no cookies.',
      'disclaimer': 'Fakturko does not replace an accountant. Check whether your invoices must go through SEF.',
      'foot.articles': 'Articles (Serbian)',
      'foot.powered': 'Made by',
      'backup.never': 'You have not backed up your data yet. If the browser data is cleared, your templates are gone.',
      'backup.old': 'Your last backup is from {date}.',
      'backup.now': 'Export now',
      'app.lang': 'App language',
      'btn.new': 'New invoice',
      'btn.export': 'Export data',
      'btn.import': 'Import',
      'btn.print': 'Print / PDF',
      'sec.parties': 'Parties',
      'sec.invoice': 'Invoice',
      'sec.items': 'Line items',
      'sec.notes': 'Notes',
      'pick.agencies': 'Agency',
      'pick.providers': 'Provider',
      'pick.accounts': 'Account',
      'pick.clients': 'Client',
      'pick.empty': 'Choose or add…',
      'f.number': 'Invoice number',
      'f.autoNo': 'reset to automatic',
      'f.date': 'Invoice date',
      'f.seq': 'Number of the day',
      'f.serviceDate': 'Date of supply',
      'f.place': 'Place of supply',
      'f.due': 'Payment term (days)',
      'f.sf': 'Payment code',
      'f.invLang': 'Invoice language',
      'f.ips': 'IPS QR payment code on the invoice',
      'f.comment': 'Comment / description',
      'f.tax': 'Tax note',
      'f.reset': 'Restore default texts',
      'items.saved': 'Saved services',
      'items.add': '+ Add line item',
      'items.name': 'Service',
      'items.unit': 'Unit',
      'items.qty': 'Quantity',
      'items.price': 'Price (RSD)',
      'items.remove': 'Remove line item',
      'preview': 'Invoice preview',
      'mgr.close': 'Close',
      'mgr.search': 'Search…',
      'mgr.new': '+ New',
      'mgr.edit': 'Edit',
      'mgr.delete': 'Delete',
      'mgr.noResults': 'No results.',
      'mgr.empty': 'Nothing saved yet.',
      'mgr.hint': 'Click “+ New” to add one.',
      'mgr.newTitle': 'New',
      'mgr.cancel': 'Cancel',
      'mgr.save': 'Save and select',
      'mgr.pickImage': 'Choose image',
      'mgr.confirmDelete': 'Delete “{name}”?',
      'col.agencies': 'Agencies', 'col.providers': 'Providers', 'col.accounts': 'Accounts', 'col.clients': 'Clients', 'col.services': 'Services',
      'one.services': 'Service',
      'fld.name': 'Name', 'fld.website': 'Website', 'fld.logo': 'Logo', 'fld.fullName': 'Full legal name',
      'fld.pib': 'Tax ID (PIB)', 'fld.mb': 'Reg. No. (MB)', 'fld.address': 'Address', 'fld.phone': 'Phone', 'fld.email': 'Email',
      'fld.place': 'Place of supply (default)', 'fld.signer': 'Signatory',
      'fld.number': 'Account number', 'fld.bank': 'Description / bank', 'fld.payee': 'Payee name for IPS QR (up to 70 characters)',
      'fld.serviceName': 'Service name', 'fld.unit': 'Unit', 'sub.unit': 'Unit: {unit}',
      'ips.hidden': 'QR code not shown: {errors}.',
      'ips.err.account': 'the account number is not valid',
      'ips.err.payee': 'the payee name is missing',
      'ips.err.amount': 'the amount must be greater than 0',
      'ips.err.code': 'the payment code must have 3 digits (e.g. 221)',
      'err.logoSize': 'The logo is larger than 400 KB. Choose a smaller image.',
      'err.import': 'Import failed: ',
      'err.save': 'Saving failed (the logo may be too large): ',
      'err.badFile': 'Invalid file',

      // invoice
      'inv.title': 'Invoice',
      'inv.date': 'Invoice date', 'inv.serviceDate': 'Date of supply', 'inv.place': 'Place of supply',
      'inv.provider': 'Service provider', 'inv.client': 'Client', 'inv.missingClient': 'Select a client',
      'inv.pib': 'Tax ID', 'inv.mb': 'Reg. No.', 'inv.address': 'Address', 'inv.phone': 'Phone', 'inv.email': 'Email',
      'inv.name': 'Description', 'inv.unit': 'Unit', 'inv.qty': 'Qty', 'inv.amount': 'Amount',
      'inv.total': 'Total due (RSD)',
      'inv.payment': 'Payment details', 'inv.account': 'Payee account', 'inv.dueDate': 'Due date',
      'inv.payNote': 'Please transfer the amount to the RSD account above within {days} ({words}) days of the invoice date.',
      'inv.taxHead': 'Tax note', 'inv.commentHead': 'Comment / description',
      'inv.qr': 'Scan the code in your bank’s mobile app to pay without retyping the details.',
      'inv.defaultTax': 'Not subject to VAT: the sole proprietor is not registered for VAT under Article 33(1) of the Serbian VAT Act.',
      'inv.defaultComment': 'This invoice is valid without a stamp or signature.',
    },
  };

  const LANGS = Object.keys(STR);
  const KEY = 'fakturko:lang';
  let lang = 'sr';
  try { const s = localStorage.getItem(KEY); if (LANGS.includes(s)) lang = s; } catch (e) { /* bez localStorage */ }

  const fill = (s, vars) => String(s).replace(/\{(\w+)\}/g, (_, k) => (vars && k in vars ? vars[k] : ''));
  const tr = (l, key, vars) => fill((STR[l] && STR[l][key]) ?? STR.sr[key] ?? key, vars);

  // Brojevi rečima (rok plaćanja u danima)
  const WORDS = {
    sr: {
      ones: ['nula', 'jedan', 'dva', 'tri', 'četiri', 'pet', 'šest', 'sedam', 'osam', 'devet', 'deset', 'jedanaest', 'dvanaest', 'trinaest', 'četrnaest', 'petnaest', 'šesnaest', 'sedamnaest', 'osamnaest', 'devetnaest'],
      tens: ['', '', 'dvadeset', 'trideset', 'četrdeset', 'pedeset', 'šezdeset', 'sedamdeset', 'osamdeset', 'devedeset'], sep: ' ',
    },
    en: {
      ones: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'],
      tens: ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'], sep: '-',
    },
  };
  function words(l, n) {
    const w = WORDS[l] || WORDS.sr;
    if (n < 20) return w.ones[n];
    if (n < 100) return w.tens[Math.floor(n / 10)] + (n % 10 ? w.sep + w.ones[n % 10] : '');
    return String(n);
  }

  const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function date(l, iso) {
    if (!iso) return '';
    const [y, m, d] = iso.split('-');
    return l === 'en' ? `${+d} ${MONTHS_EN[+m - 1]} ${y}` : `${+d}. ${+m}. ${y}`;
  }
  function money(l, n) {
    const [i, f] = (Math.round((+n || 0) * 100) / 100).toFixed(2).split('.');
    return l === 'en' ? i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + f : i.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + ',' + f;
  }

  // Statički tekst u HTML-u: data-i18n (tekst), data-i18n-ph (placeholder), data-i18n-aria (aria-label i title)
  function apply(root = document) {
    document.documentElement.lang = lang === 'sr' ? 'sr-Latn' : lang;
    root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = tr(lang, el.dataset.i18n); });
    root.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = tr(lang, el.dataset.i18nPh); });
    root.querySelectorAll('[data-i18n-aria]').forEach((el) => { const v = tr(lang, el.dataset.i18nAria); el.setAttribute('aria-label', v); el.title = v; });
  }

  window.I18N = {
    LANGS,
    get lang() { return lang; },
    setLang(l) {
      if (!LANGS.includes(l)) return;
      lang = l;
      try { localStorage.setItem(KEY, l); } catch (e) { /* bez localStorage */ }
      apply();
    },
    t: (key, vars) => tr(lang, key, vars),
    tr, words, date, money, apply,
    defaults: (l) => ({ tax: tr(l, 'inv.defaultTax'), comment: tr(l, 'inv.defaultComment') }),
  };
})();
