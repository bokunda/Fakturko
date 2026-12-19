/* Fakturko — primer podataka (izmišljeni), za dugme „Popuni primerom“.
 *
 * Za sopstvenu instancu sa predefinisanim podacima: kopiraj u js/config.js (u .gitignore),
 * promeni FAKTURKO_EXAMPLE u FAKTURKO_CONFIG i upiši svoje podatke.
 * Logo može biti putanja (assets/logo.png) ili data: URI.
 *
 * Example data (fictional) for the "Fill with example" button. For a self-hosted instance
 * with your own seed data, copy to js/config.js, rename to FAKTURKO_CONFIG and edit. */
window.FAKTURKO_EXAMPLE = {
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
