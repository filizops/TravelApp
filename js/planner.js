// Logica pura: date, festività italiane (Milano), finestre libere e proposte settimanali.
(function (radice) {
  const GIORNO = 86400000;
  // Le date sono stringhe AAAA-MM-GG, calcolate in UTC per non avere sorprese con l'ora legale.
  const ms = s => Date.parse(s + 'T00:00:00Z');
  const iso = t => new Date(t).toISOString().slice(0, 10);
  const piu = (s, n) => iso(ms(s) + n * GIORNO);
  const giorni = (da, a) => Math.round((ms(a) - ms(da)) / GIORNO) + 1;
  const dow = s => new Date(ms(s)).getUTCDay(); // 0 = domenica
  const oggi = () => {
    const d = new Date();
    return iso(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  };

  function pasqua(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100;
    const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mese = Math.floor((h + l - 7 * m + 114) / 31);
    return iso(Date.UTC(y, mese - 1, ((h + l - 7 * m + 114) % 31) + 1));
  }

  function festivita(y) {
    const f = {
      [`${y}-01-01`]: 'Capodanno', [`${y}-01-06`]: 'Epifania', [`${y}-04-25`]: 'Liberazione',
      [`${y}-05-01`]: 'Primo Maggio', [`${y}-06-02`]: 'Repubblica', [`${y}-08-15`]: 'Ferragosto',
      [`${y}-11-01`]: 'Ognissanti', [`${y}-12-07`]: 'Sant’Ambrogio', [`${y}-12-08`]: 'Immacolata',
      [`${y}-12-25`]: 'Natale', [`${y}-12-26`]: 'Santo Stefano',
    };
    if (y >= 2026) f[`${y}-10-04`] = 'San Francesco';
    f[piu(pasqua(y), 1)] = 'Pasquetta';
    return f;
  }
  const festa = s => festivita(+s.slice(0, 4))[s];
  const nonLavorativo = s => dow(s) === 0 || dow(s) === 6 || !!festa(s);

  // Weekend (ven sera – dom) allungati da festività e ponti di un giorno di ferie.
  function weekend(da, fino) {
    const out = [];
    let sab = da;
    while (dow(sab) !== 6) sab = piu(sab, 1);
    for (; sab <= fino; sab = piu(sab, 7)) {
      let inizio = piu(sab, -1), fine = piu(sab, 1);
      const feste = new Set(), ferie = [];
      // prima del venerdì
      if (festa(inizio)) feste.add(festa(inizio));
      for (;;) {
        const p = piu(inizio, -1);
        if (nonLavorativo(p)) { inizio = p; }
        else if (festa(piu(p, -1))) { ferie.push(p); inizio = piu(p, -1); }
        else break;
        if (festa(inizio)) feste.add(festa(inizio));
      }
      // se si parte prima del venerdì, anche il venerdì intero va preso di ferie
      const ven = piu(sab, -1);
      if (inizio < ven && !nonLavorativo(ven)) ferie.push(ven);
      // dopo la domenica
      for (;;) {
        const n = piu(fine, 1);
        if (nonLavorativo(n)) { fine = n; }
        else if (festa(piu(n, 1))) { ferie.push(n); fine = piu(n, 1); }
        else break;
        if (festa(fine)) feste.add(festa(fine));
      }
      if (festa(sab)) feste.add(festa(sab));
      if (inizio < da) continue;
      const prec = out[out.length - 1];
      if (prec && inizio <= prec.fine) continue;
      out.push({ da: inizio, a: fine, giorni: giorni(inizio, fine), feste: [...feste], ferie, ponte: giorni(inizio, fine) > 3 });
    }
    return out;
  }

  // Numero casuale ma stabile a partire da un testo: stessa settimana, stesse proposte.
  function caso(testo) {
    let h = 2166136261;
    for (let i = 0; i < testo.length; i++) h = Math.imul(h ^ testo.charCodeAt(i), 16777619);
    h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
    return (h >>> 0) / 4294967296;
  }

  // Settimana ISO, es. "2027-S03"
  function settimana(s) {
    const gio = piu(s, 3 - ((dow(s) + 6) % 7));
    const y = gio.slice(0, 4);
    return `${y}-S${String(Math.floor((ms(gio) - ms(y + '-01-01')) / GIORNO / 7) + 1).padStart(2, '0')}`;
  }

  /**
   * Proposte per una finestra libera.
   * opz: { budget, tipi, preferite:Set, escluse:Set, soloNuovi, visitati:Set, seme, usate:Map, quante }
   */
  function proponi(finestra, destinazioni, opz = {}) {
    const n = finestra.giorni;
    const mese = +piu(finestra.da, Math.floor(n / 2)).slice(5, 7);
    const usate = opz.usate || new Map();
    const lista = destinazioni
      .filter(d => d.min <= n)
      // con pochi giorni niente viaggi lunghi da raggiungere
      .filter(d => (d.ore || 0) <= (n <= 3 ? 3.5 : n <= 5 ? 5 : n <= 8 ? 10 : 24))
      .filter(d => !opz.budget || d.da <= opz.budget)
      .filter(d => !opz.tipi || !opz.tipi.length || opz.tipi.includes(d.tipo) || (opz.preferite && opz.preferite.has(d.nome)))
      .filter(d => !opz.escluse || !opz.escluse.has(d.nome))
      .filter(d => !opz.soloNuovi || !opz.visitati || !opz.visitati.has(d.paese) || d.paese === 'IT')
      .map(d => {
        let p = d.mesi.includes(mese) ? 3 : 0;
        if (opz.preferite && opz.preferite.has(d.nome)) p += 3; // le tue preferite passano avanti
        p += caso(`${opz.seme}|${finestra.da}|${d.nome}`) * 2.5;
        p -= (usate.get(d.nome) || 0) * 2.5;          // non ripetere sempre le stesse
        if (n >= 6 && d.max >= n - 2) p += 1.2;        // con tanti giorni, meglio le mete che li riempiono
        if (d.max < n) p -= (n - d.max) * 0.6;
        return { d, p, stagione: d.mesi.includes(mese) };
      })
      .sort((x, y) => y.p - x.p);
    const scelte = lista.slice(0, opz.quante || 3);
    for (const s of scelte) usate.set(s.d.nome, (usate.get(s.d.nome) || 0) + 1);
    return scelte;
  }

  const Planner = { ms, iso, piu, giorni, dow, oggi, pasqua, festivita, weekend, settimana, proponi, caso };
  if (typeof module !== 'undefined') module.exports = Planner;
  else radice.Planner = Planner;
})(this);
