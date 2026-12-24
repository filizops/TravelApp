// Dati dell'utente. Sempre salvati nel browser; se la pagina è pubblicata come artifact Claude,
// vengono anche sincronizzati tra dispositivi nello spazio privato dell'utente.
(function () {
  // Più account sullo stesso dispositivo, ognuno con la sua memoria. Il primo usa la chiave storica.
  const chiaveDi = id => 'rotte.v1' + (id ? '.' + id : '');
  const leggi = (k, altrimenti) => { try { return JSON.parse(localStorage.getItem(k)) ?? altrimenti; } catch (e) { return altrimenti; } };
  const altri = () => leggi('rotte.profili', []);
  const scelto = window.claude ? '' : leggi('rotte.profilo', '');
  const attivo = altri().includes(scelto) ? scelto : '';
  const CHIAVE = chiaveDi(attivo);
  let dati = {};      // id -> elemento { id, k: 'viaggio'|'paese'|'salvata'|'occupato'|'pref', ... }
  let inAttesa = {};  // id -> true (da scrivere) | false (da cancellare) nel cloud
  try {
    const s = JSON.parse(localStorage.getItem(CHIAVE) || '{}');
    dati = s.dati || {};
    inAttesa = s.inAttesa || {};
  } catch (e) { /* memoria del browser non disponibile */ }

  let col = null, pronto = false, ascolta = () => {}, stato = 'locale';
  let coda = Promise.resolve();

  const salvaLocale = () => {
    try { localStorage.setItem(CHIAVE, JSON.stringify({ dati, inAttesa })); } catch (e) { /* pazienza */ }
  };

  function invia(id) {
    if (!col || !pronto) return;
    coda = coda.then(async () => {
      if (!(id in inAttesa)) return;
      const scrivi = inAttesa[id], valore = dati[id];
      if (scrivi) await col.doc(id).set(valore);
      else await col.doc(id).delete();
      if (inAttesa[id] === scrivi && dati[id] === valore) { delete inAttesa[id]; salvaLocale(); }
    }).catch(() => { stato = 'errore'; ascolta(); });
  }

  const Store = {
    get stato() { return stato; },
    tutti: k => Object.values(dati).filter(x => x.k === k),
    get: id => dati[id],
    metti(el) {
      dati[el.id] = el; inAttesa[el.id] = true; salvaLocale(); invia(el.id); ascolta();
    },
    togli(id) {
      delete dati[id]; inAttesa[id] = false; salvaLocale(); invia(id); ascolta();
    },
    esporta: () => JSON.stringify(Object.values(dati)),
    importa(testo) {
      const lista = JSON.parse(testo);
      if (!Array.isArray(lista)) throw new Error('formato');
      for (const el of lista) {
        if (el && typeof el.id === 'string' && /^[\w.~:@+-]+$/.test(el.id) && typeof el.k === 'string') Store.metti(el);
      }
    },
    profili: () => ['', ...altri()].map(id => ({
      id, attivo: id === attivo,
      nome: (id === attivo ? dati : leggi(chiaveDi(id), {}).dati || {})['profilo-nome']?.nome || 'Il mio account',
    })),
    // Cambiare account ricarica la pagina, così non resta niente di quello precedente.
    usa(id) { localStorage.setItem('rotte.profilo', JSON.stringify(id)); location.reload(); },
    crea(nome) {
      const id = Date.now().toString(36);
      localStorage.setItem(chiaveDi(id), JSON.stringify({ dati: { 'profilo-nome': { id: 'profilo-nome', k: 'profilo', nome } }, inAttesa: {} }));
      localStorage.setItem('rotte.profili', JSON.stringify([...altri(), id]));
      Store.usa(id);
    },
    elimina(id) {
      if (!id || id === attivo) return;
      localStorage.removeItem(chiaveDi(id));
      localStorage.setItem('rotte.profili', JSON.stringify(altri().filter(x => x !== id)));
    },
    async avvia(alCambio) {
      ascolta = alCambio;
      if (!window.claude || !window.claude.use) return;
      try {
        const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
        const uid = user && await user.id();
        if (!db || !uid) return;
        col = db.collection('data/users/' + uid);
        col.onSnapshot(snap => {
          if (snap.metadata.fromCache) return;
          const nuovi = {};
          for (const d of snap.docs) nuovi[d.id] = { ...d.data() };
          for (const [id, scrivi] of Object.entries(inAttesa)) {
            if (scrivi) nuovi[id] = dati[id]; else delete nuovi[id];
          }
          dati = nuovi;
          const primo = !pronto;
          pronto = true; stato = 'cloud';
          salvaLocale();
          if (primo) Object.keys(inAttesa).forEach(invia);
          ascolta();
        }, () => { stato = 'errore'; ascolta(); });
      } catch (e) { /* resta in locale */ }
    },
  };
  window.Store = Store;
})();
