/* Fakturko — NBS IPS QR ("PR" — QR kod na računu/fakturi).
 * Format: K:PR|V:01|C:1|R:<18 cifara>|N:<primalac>|I:RSD<iznos>|P:<platilac>|SF:<šifra>|S:<svrha>
 * QR: byte mode, UTF-8, nivo korekcije M. */
(function () {
  const clean = (s) => String(s || '').replace(/[|\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();

  // "160-123456-54" → "160000000012345654" (srednji deo dopunjen nulama do 13 cifara)
  function normalizeAccount(acc) {
    const parts = String(acc || '').trim().split('-');
    if (parts.length === 3) return parts[0] + parts[1].padStart(13, '0') + parts[2];
    return String(acc || '').replace(/\D/g, '');
  }

  // Kontrolni broj računa: ISO 7064 MOD 97-10 (poslednje 2 cifre)
  function accountValid(r) {
    if (!/^\d{18}$/.test(r)) return false;
    return 98 - Number((BigInt(r.slice(0, 16)) * 100n) % 97n) === Number(r.slice(16));
  }

  function build({ account, payee, amount, payer, code, purpose }) {
    const errors = [];
    const R = normalizeAccount(account);
    if (!accountValid(R)) errors.push('broj računa nije ispravan');
    const N = clean(payee).slice(0, 70);
    if (!N) errors.push('nedostaje naziv primaoca');
    const amt = Math.round((+amount || 0) * 100) / 100;
    if (!(amt > 0)) errors.push('iznos mora biti veći od 0');
    const SF = String(code || '').trim();
    if (!/^[12]\d\d$/.test(SF)) errors.push('šifra plaćanja mora imati 3 cifre (npr. 221)');

    const fields = [
      'K:PR', 'V:01', 'C:1',
      'R:' + R,
      'N:' + N,
      'I:RSD' + amt.toFixed(2).replace('.', ','),
    ];
    const P = clean(payer).slice(0, 70);
    if (P) fields.push('P:' + P);
    fields.push('SF:' + SF);
    const S = clean(purpose).slice(0, 35);
    if (S) fields.push('S:' + S);
    return { ok: errors.length === 0, errors, text: fields.join('|') };
  }

  // SVG (jedna putanja) iz qrcode-generator matrice
  function svg(text) {
    const qr = qrcode(0, 'M');
    qr.addData(text, 'Byte');
    qr.make();
    const n = qr.getModuleCount(), q = 2; // tihа zona 2 modula (štampa na beloj pozadini)
    let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x + q} ${y + q}h1v1h-1z`;
    const s = n + 2 * q;
    return `<svg viewBox="0 0 ${s} ${s}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" role="img" aria-label="IPS QR kod"><rect width="${s}" height="${s}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
  }

  qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
  window.IPS = { build, svg, normalizeAccount, accountValid };
})();
