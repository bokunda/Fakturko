/* Fakturko — storage layer.
 * Sve čitanje/pisanje podataka ide kroz ovaj objekat, tako da se kasnije
 * localStorage može zameniti API-jem (npr. Supabase) bez izmena u UI-ju. */
(function () {
  const KEY = 'fakturko:v1';

  // Predefinisani podaci dolaze iz js/config.js (ili js/config.example.js) — vidi README.
  const SEED = (window.FAKTURKO_CONFIG && window.FAKTURKO_CONFIG.seed) || {};

  // Povećaj kada dodaš nove predefinisane stavke — dodaju se i postojećim korisnicima
  // (samo one koje nedostaju po id-ju, jednom po verziji).
  const SEED_VERSION = 3;

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { console.warn('Ne mogu da pročitam podatke', e); }
    return { ...structuredClone(SEED), draft: null, seedVersion: SEED_VERSION };
  }

  function migrateSeed(d) {
    if ((d.seedVersion || 1) >= SEED_VERSION) return false;
    for (const [col, items] of Object.entries(SEED)) {
      d[col] = d[col] || [];
      const key = (x) => String(x.name || x.number || '').trim().toLowerCase();
      for (const it of items) {
        // preskoči ako već postoji (isti id ili isti naziv/broj, npr. ručno dodat)
        const same = d[col].find((x) => x.id === it.id);
        if (same) { for (const k in it) if (!(k in same)) same[k] = it[k]; } // nova polja na postojećoj stavci
        else if (!d[col].some((x) => key(x) === key(it))) d[col].push(structuredClone(it));
      }
    }
    d.seedVersion = SEED_VERSION;
    return true;
  }

  // Logo predefinisane agencije je ranije bio putanja (assets/...); sada dolazi iz konfiguracije.
  function migrateLogos(d) {
    let changed = false;
    for (const ag of d.agencies || []) {
      const seed = (SEED.agencies || []).find((x) => x.id === ag.id);
      if (seed && seed.logo && /^assets\//.test(ag.logo || '') && ag.logo !== seed.logo) { ag.logo = seed.logo; changed = true; }
    }
    return changed;
  }

  let db = load();
  if (migrateSeed(db) | migrateLogos(db)) save();

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(db)); }
    catch (e) { alert('Čuvanje nije uspelo (možda je logo prevelik): ' + e.message); }
  }

  const uid = (p) => p + '-' + Math.random().toString(36).slice(2, 9);

  window.Store = {
    list: (col) => db[col] || [],
    get: (col, id) => (db[col] || []).find((x) => x.id === id) || null,
    upsert(col, item) {
      db[col] = db[col] || [];
      if (!item.id) item.id = uid(col.slice(0, 2));
      const i = db[col].findIndex((x) => x.id === item.id);
      if (i >= 0) db[col][i] = item; else db[col].push(item);
      save();
      return item;
    },
    remove(col, id) {
      db[col] = (db[col] || []).filter((x) => x.id !== id);
      save();
    },
    // Poslednji izdati redni broj po datumu — za automatsko numerisanje.
    lastSeq: (date) => (db.issued || {})[date] || 0,
    markIssued(date, seq) {
      db.issued = db.issued || {};
      db.issued[date] = Math.max(db.issued[date] || 0, seq);
      save();
    },
    getDraft: () => db.draft,
    setDraft(d) { db.draft = d; save(); },
    exportJSON: () => JSON.stringify(db, null, 2),
    importJSON(text) {
      const data = JSON.parse(text);
      if (!data || typeof data !== 'object' || !Array.isArray(data.providers)) throw new Error('Neispravan fajl');
      db = data;
      save();
    },
  };
})();
