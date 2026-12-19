/* Fakturko — primer konfiguracije (izmišljeni podaci).
 *
 * Svoje podatke upiši u js/config.js (kopija ovog fajla). Taj fajl je u .gitignore
 * i učitava se posle ovog, pa njegove vrednosti imaju prednost.
 * Logo može biti putanja (assets/logo.png) ili data: URI.
 *
 * Example configuration with fictional data. Copy to js/config.js (git-ignored)
 * and put your own details there. */
window.FAKTURKO_CONFIG = {
  seed: {
    agencies: [
      { id: 'ag-primer', name: 'Primer Studio', website: 'www.primer.rs', logo: '' },
    ],
    providers: [
      {
        id: 'pr-primer',
        name: 'Petar Petrović Preduzetnik Računarsko programiranje Primer Studio Beograd',
        pib: '100000001',
        mb: '60000001',
        address: 'Knez Mihailova 1, 11000 Beograd',
        phone: '+381 60 0000000',
        email: 'kontakt@primer.rs',
        place: 'Beograd',
        signer: 'Petar Petrović, Preduzetnik',
      },
    ],
    accounts: [
      { id: 'ac-primer', number: '160-0000000123456-54', bank: 'Dinarski račun', payee: 'Petar Petrović PR Primer Studio, Beograd' },
    ],
    clients: [
      { id: 'cl-primer', name: 'PRIMER KLIJENT DOO', address: 'Bulevar oslobođenja 10,\nNovi Sad', mb: '20000002', pib: '100000002' },
    ],
    services: [{ id: 'sv-konsult', name: 'Konsultantske usluge', unit: '1' }],
  },
};
