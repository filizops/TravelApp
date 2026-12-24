(function () {
  const P = window.Planner;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nuovoId = k => `${k}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const PAESI = new Map(MONDO.map(p => [p.id, p]));
  const nomePaese = id => PAESI.get(id)?.n || String(id || '');
  const bandiera = id => /^[A-Z]{2}$/.test(id) ? String.fromCodePoint(...[...id].map(c => 127397 + c.charCodeAt(0))) : '🌍';
  const data = (s, opz = { day: 'numeric', month: 'short' }) => new Intl.DateTimeFormat('it-IT', { ...opz, timeZone: 'UTC' }).format(P.ms(s));
  const periodo = (da, a) => da === a ? data(da, { day: 'numeric', month: 'short', year: 'numeric' }) : `${data(da)} – ${data(a, { day: 'numeric', month: 'short', year: 'numeric' })}`;
  const eData = s => /^\d{4}-\d{2}-\d{2}$/.test(s);
  const CONTINENTI = { EU: 'Europa', AS: 'Asia', AF: 'Africa', NA: 'Nord e Centro America', SA: 'Sud America', OC: 'Oceania' };
  const MEZZI = { treno: '🚆 treno', auto: '🚗 auto', volo: '✈️ volo' };

  const viaggi = () => Store.tutti('viaggio').filter(v => eData(v.da) && eData(v.a)).sort((x, y) => x.da.localeCompare(y.da));
  // Un paese è visitato se l'hai grattato/aggiunto o se c'è un viaggio già iniziato.
  function visitati() {
    const s = new Set(Store.tutti('paese').map(x => x.paese));
    for (const v of viaggi()) if (v.da <= P.oggi()) s.add(v.paese);
    s.delete('');
    return s;
  }
  const opzioniPaesi = sel => MONDO.filter(p => p.c).map(p => `<option value="${p.id}"${p.id === sel ? ' selected' : ''}>${esc(p.n)}</option>`).join('');

  /* ---------- finestre ---------- */
  const velo = $('#velo'), finestra = $('#finestra');
  let primaDellaFinestra = null;
  function apri(html) {
    primaDellaFinestra = document.activeElement;
    finestra.innerHTML = html; velo.hidden = false;
    $('button, input, select, textarea', finestra)?.focus();
  }
  function chiudi() { velo.hidden = true; finestra.innerHTML = ''; primaDellaFinestra?.focus?.(); }
  velo.addEventListener('pointerdown', e => { if (e.target === velo) chiudi(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !velo.hidden) chiudi(); });
  const btnChiudi = '<button type="button" data-azione="chiudi">Chiudi</button>';

  async function copia(testo, bottone) {
    try { await navigator.clipboard.writeText(testo); bottone.textContent = 'Copiato ✓'; }
    catch (e) { const t = $('textarea', finestra); t?.select(); bottone.textContent = 'Seleziona il testo e copia'; }
  }

  /* ---------- pagina 1: i viaggi ---------- */
  let anno = +P.oggi().slice(0, 4);
  function disegnaViaggi() {
    const tutti = viaggi();
    const anni = [...new Set([...tutti.map(v => +v.da.slice(0, 4)), +P.oggi().slice(0, 4), anno])].sort();
    const lista = tutti.filter(v => +v.da.slice(0, 4) === anno);
    const fatti = lista.filter(v => v.da <= P.oggi());
    const giorni = fatti.reduce((n, v) => n + P.giorni(v.da, v.a), 0);
    const tipoDi = v => catalogo().find(d => d.nome === v.luogo)?.tipo || 'città';
    const ultimo = fatti[fatti.length - 1] || lista[0];
    const schede = lista.slice().reverse().map(v => `
      <article class="cover viaggio">
        ${copertina(v.luogo, tipoDi(v))}
        <div class="sopra"><span class="bandiera">${bandiera(v.paese)}</span>${v.da > P.oggi() ? '<span class="etichetta">in programma</span>' : `<span class="etichetta">${P.giorni(v.da, v.a)} giorni</span>`}</div>
        <div class="sotto">
          <h3>${esc(v.luogo)}</h3>
          <p>${periodo(v.da, v.a)}${v.con ? ', con ' + esc(v.con) : ''}</p>
          ${v.voto ? `<p class="stelle" aria-label="${+v.voto} stelle su 5">${'★'.repeat(Math.min(5, +v.voto))}</p>` : ''}
          ${v.nota ? `<p>${esc(v.nota)}</p>` : ''}
          <p><button class="piccolo vetro" data-azione="modifica" data-id="${esc(v.id)}">Modifica</button></p>
        </div>
      </article>`).join('');
    $('#pagina-viaggi').innerHTML = `
      <div class="cover eroe">
        ${ultimo ? copertina(ultimo.luogo, tipoDi(ultimo)) : copertina('', 'mare')}
        <div class="sotto">
          <h1>${Store.get('profilo-nome') ? `Il ${anno} di ${esc(Store.get('profilo-nome').nome)}` : `Il tuo ${anno} in viaggio`}</h1>
          <div class="numeri sole">
            <div><b>${fatti.length}</b><span>viaggi</span></div>
            <div><b>${giorni}</b><span>giorni in giro</span></div>
            <div><b>${new Set(fatti.map(v => v.paese)).size}</b><span>paesi nel ${anno}</span></div>
            <div><b>${visitati().size}</b><span>paesi nella vita</span></div>
          </div>
        </div>
      </div>
      <div class="riga tra" style="margin:18px 0 14px">
        <select id="anno" aria-label="Anno" style="width:auto">${anni.map(a => `<option${a === anno ? ' selected' : ''}>${a}</option>`).join('')}</select>
        <button class="primario" data-azione="nuovo">+ Aggiungi viaggio</button>
      </div>
      ${lista.length ? `<div class="griglia">${schede}</div>` : `
        <div class="vuoto"><h3>Nessun viaggio nel ${anno}</h3>
          <p class="tenue">Aggiungi il primo, anche un weekend fuori porta vale.</p>
        </div>`}`;
  }

  function moduloViaggio(v = {}) {
    apri(`<h2 style="margin-top:0">${v.id ? 'Modifica viaggio' : 'Nuovo viaggio'}</h2>
      <form id="modulo-viaggio" data-id="${esc(v.id || '')}">
        <div class="campi">
          <label>Dove<input name="luogo" required maxlength="80" value="${esc(v.luogo)}" placeholder="Lisbona"></label>
          <label>Paese<select name="paese" required><option value="">Scegli…</option>${opzioniPaesi(v.paese)}</select></label>
          <label>Dal<input type="date" name="da" required value="${esc(v.da)}"></label>
          <label>Al<input type="date" name="a" required value="${esc(v.a)}"></label>
          <label>Con chi<input name="con" maxlength="80" value="${esc(v.con)}"></label>
          <label>Voto<select name="voto"><option value="">—</option>${[5, 4, 3, 2, 1].map(n => `<option value="${n}"${+v.voto === n ? ' selected' : ''}>${'★'.repeat(n)}</option>`).join('')}</select></label>
        </div>
        <label>Ricordo<textarea name="nota" rows="2" maxlength="500">${esc(v.nota)}</textarea></label>
        <p id="errore" role="alert" style="color:var(--corallo)"></p>
        <div class="riga tra">
          <div class="riga"><button class="primario">Salva</button>${btnChiudi}</div>
          ${v.id ? `<button type="button" class="link" data-azione="elimina" data-id="${esc(v.id)}">Elimina</button>` : ''}
        </div>
      </form>`);
  }

  /* ---------- pagina 2: planisfero ---------- */
  let vista = { x: 0, y: 0, w: 1000, h: 500 };
  const svgMappa = () => $('#mondo');
  // il riquadro della cartina è largo sul computer e alto sul telefono
  const proporzione = () => { const r = svgMappa().getBoundingClientRect(); return r.width ? r.height / r.width : .5; };
  function inquadra(cx, cy, w) {
    vista = { x: cx - w / 2, y: cy - w * proporzione() / 2, w, h: 0 };
    applicaVista();
  }
  function applicaVista() {
    vista.w = Math.min(1000, Math.max(60, vista.w)); vista.h = vista.w * proporzione();
    vista.x = Math.max(0, Math.min(1000 - vista.w, vista.x));
    vista.y = vista.h >= 500 ? (500 - vista.h) / 2 : Math.max(0, Math.min(500 - vista.h, vista.y));
    svgMappa().setAttribute('viewBox', `${vista.x} ${vista.y} ${vista.w} ${vista.h}`);
  }
  function zoom(f, cx = vista.x + vista.w / 2, cy = vista.y + vista.h / 2) {
    const w = Math.min(1000, Math.max(60, vista.w * f)), r = w / vista.w;
    vista = { x: cx - (cx - vista.x) * r, y: cy - (cy - vista.y) * r, w, h: vista.h * r };
    applicaVista();
  }

  function creaMappa() {
    $('#pagina-mappa').innerHTML = `
      <div class="atlante">
      <div class="riga tra"><h1>Il mio mondo</h1>
        <div class="riga"><select id="cerca-paese" aria-label="Gratta un paese" style="width:auto;max-width:240px"><option value="">Gratta un paese…</option>${opzioniPaesi()}</select></div>
      </div>
      <p class="tenue">Tocca un paese dorato e grattalo per scoprirlo.</p>
      <div class="numeri sole" id="numeri-mappa"></div>
      <div class="mappa-box">
        <svg id="mondo" viewBox="0 0 1000 500" role="img" aria-label="Planisfero dei paesi visitati">
          <defs><linearGradient id="foglia" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="120" y2="70" spreadMethod="reflect">
            <stop offset="0" stop-color="#b8923c"/><stop offset=".5" stop-color="#ecd58c"/><stop offset="1" stop-color="#c4a04a"/>
          </linearGradient></defs>
          ${MONDO.map(p => `<path class="paese ${p.c || 'neutro'}" data-paese="${p.id}" d="${p.d}"><title>${esc(p.n)}</title></path>`).join('')}
        </svg>
        <div class="zoom"><button data-azione="piu" aria-label="Ingrandisci">+</button><button data-azione="meno" aria-label="Riduci">−</button><button data-azione="europa">Europa</button><button data-azione="tutto">Mondo</button></div>
      </div>
      </div>
      <div id="sotto-mappa"></div>`;

    const svg = svgMappa(), dita = new Map();
    let mosso = 0, premuto = null;
    const punto = e => {
      const r = svg.getBoundingClientRect(), s = Math.min(r.width / vista.w, r.height / vista.h);
      return { x: vista.x + (e.clientX - r.left - (r.width - vista.w * s) / 2) / s, y: vista.y + (e.clientY - r.top - (r.height - vista.h * s) / 2) / s, s };
    };
    svg.addEventListener('pointerdown', e => {
      svg.setPointerCapture(e.pointerId); dita.set(e.pointerId, e);
      if (dita.size === 1) { mosso = 0; premuto = e.target.dataset.paese; } else mosso = 99;
    });
    svg.addEventListener('pointermove', e => {
      const p = dita.get(e.pointerId);
      if (!p) return;
      if (dita.size === 1) {
        const s = punto(e).s, dx = e.clientX - p.clientX, dy = e.clientY - p.clientY;
        mosso += Math.abs(dx) + Math.abs(dy);
        vista.x -= dx / s; vista.y -= dy / s; applicaVista();
      } else {
        const altro = [...dita.values()].find(d => d.pointerId !== e.pointerId);
        const prima = Math.hypot(p.clientX - altro.clientX, p.clientY - altro.clientY);
        const ora = Math.hypot(e.clientX - altro.clientX, e.clientY - altro.clientY);
        const c = punto({ clientX: (e.clientX + altro.clientX) / 2, clientY: (e.clientY + altro.clientY) / 2 });
        if (ora > 0) zoom(prima / ora, c.x, c.y);
      }
      dita.set(e.pointerId, e);
    });
    const molla = e => {
      dita.delete(e.pointerId);
      if (e.type === 'pointerup' && mosso < 8 && premuto && PAESI.get(premuto)?.c) grattaPaese(premuto);
      if (!dita.size) premuto = null;
    };
    svg.addEventListener('pointerup', molla);
    svg.addEventListener('pointercancel', molla);
    // sul telefono si parte dall'Europa, sul computer dal mondo intero
    requestAnimationFrame(() => { if (proporzione() > .7) inquadra(530, 130, 330); else inquadra(500, 250, 1000); });
    svg.addEventListener('wheel', e => { e.preventDefault(); const c = punto(e); zoom(e.deltaY > 0 ? 1.2 : 1 / 1.2, c.x, c.y); }, { passive: false });
  }

  function disegnaMappa() {
    if (!svgMappa()) creaMappa();
    const visti = visitati();
    for (const el of svgMappa().querySelectorAll('.paese')) el.classList.toggle('visto', visti.has(el.dataset.paese));
    const lista = [...visti].map(id => PAESI.get(id)).filter(Boolean).sort((a, b) => a.n.localeCompare(b.n, 'it'));
    const sovrani = lista.filter(p => p.c);
    $('#numeri-mappa').innerHTML = `
      <div><b>${sovrani.length}</b><span>paesi scoperti</span></div>
      <div><b>${(sovrani.length / 195 * 100).toFixed(sovrani.length && sovrani.length < 20 ? 1 : 0).replace('.', ',')}%</b><span>del mondo</span></div>
      <div><b>${new Set(sovrani.map(p => p.c)).size}/6</b><span>continenti</span></div>`;
    $('#sotto-mappa').innerHTML = `
      <h2>Per continente</h2>
      <div class="barre">${Object.entries(CONTINENTI).map(([c, nome]) => {
        const tot = MONDO.filter(p => p.c === c).length, n = sovrani.filter(p => p.c === c).length;
        return `<div class="barra ${c}"><p class="riga tra"><span>${nome}</span><span class="tenue">${n} di ${tot}</span></p><div><i style="width:${n / tot * 100}%"></i></div></div>`;
      }).join('')}</div>
      <h2>Dove sei stato</h2>
      ${lista.length ? `<div class="pillole">${lista.map(p => `<span class="pillola ${p.c || ''}">${bandiera(p.id)} ${esc(p.n)}${Store.get('paese-' + p.id) ? `<button data-azione="togli-paese" data-id="${p.id}" aria-label="Rimuovi ${esc(p.n)}">×</button>` : ''}</span>`).join('')}</div>` : '<p class="tenue">La mappa è ancora tutta da grattare.</p>'}`;
  }

  function grattaPaese(id) {
    const p = PAESI.get(id);
    if (!p) return;
    const visto = visitati().has(id);
    apri(`<h2 style="margin-top:0">${bandiera(id)} ${esc(p.n)}</h2>
      <p class="tenue" id="esito">${visto ? 'Già scoperto!' : 'Gratta la patina dorata con il dito o il mouse.'}</p>
      <div class="gratta ${p.c}"><svg aria-hidden="true"><path d="${p.d}"/></svg>${visto ? '' : '<canvas></canvas>'}</div>
      <div class="riga">${visto ? '' : `<button data-azione="segna" data-id="${id}">Segna senza grattare</button>`}${btnChiudi}</div>`);

    // Inquadra la parte principale del paese (la più grande, non le isole lontane).
    const svg = $('.gratta svg', finestra), path = $('path', svg);
    const pezzi = p.d.split(/(?=M)/).map(d => {
      const n = d.match(/-?\d*\.?\d+/g).map(Number), xs = n.filter((_, i) => i % 2 === 0), ys = n.filter((_, i) => i % 2);
      return { x: Math.min(...xs), y: Math.min(...ys), X: Math.max(...xs), Y: Math.max(...ys) };
    });
    const area = r => (r.X - r.x) * (r.Y - r.y);
    const g = pezzi.reduce((a, b) => area(b) > area(a) ? b : a);
    const cx = (g.x + g.X) / 2, cy = (g.y + g.Y) / 2, w = Math.max(g.X - g.x, (g.Y - g.y) * 4 / 3, 2) * 1.35;
    svg.setAttribute('viewBox', `${cx - w / 2} ${cy - w * 3 / 8} ${w} ${w * 3 / 4}`);

    const tela = $('canvas', finestra);
    if (!tela) return;
    const r = tela.getBoundingClientRect();
    tela.width = Math.round(r.width); tela.height = Math.round(r.height);
    const ctx = tela.getContext('2d');
    // patina: sagoma dorata del paese su fondo trasparente
    const m = svg.getScreenCTM(), grad = ctx.createLinearGradient(0, 0, tela.width, tela.height);
    [[0, '#b8923c'], [.35, '#f1dc96'], [.6, '#c4a04a'], [1, '#e8cf82']].forEach(([o, c]) => grad.addColorStop(o, c));
    ctx.save();
    ctx.setTransform(m.a, 0, 0, m.d, m.e - r.left, m.f - r.top);
    const sagoma = new Path2D(path.getAttribute('d'));
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.restore();
    ctx.fillStyle = grad; ctx.fill(sagoma); ctx.strokeStyle = grad; ctx.lineWidth = 3 / m.a; ctx.stroke(sagoma);
    ctx.restore();

    const conta = () => {
      const px = ctx.getImageData(0, 0, tela.width, tela.height).data;
      let n = 0;
      for (let i = 3; i < px.length; i += 16) if (px[i] > 128) n++;
      return n;
    };
    const iniziale = conta();
    let ultimo = null, fatto = false;
    const gratta = e => {
      const b = tela.getBoundingClientRect(), qui = [e.clientX - b.left, e.clientY - b.top];
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 46; ctx.lineCap = 'round'; ctx.strokeStyle = '#000';
      ctx.beginPath(); ctx.moveTo(...(ultimo || qui)); ctx.lineTo(qui[0] + .1, qui[1]); ctx.stroke();
      ultimo = qui;
    };
    const controlla = () => {
      ultimo = null;
      if (fatto || conta() > iniziale * .45) return;
      fatto = true; tela.remove();
      $('#esito', finestra).textContent = `Scoperto! ${p.n} è sulla tua mappa 🎉`;
      $('[data-azione="segna"]', finestra)?.remove();
      Store.metti({ id: 'paese-' + id, k: 'paese', paese: id });
    };
    tela.addEventListener('pointerdown', e => { tela.setPointerCapture(e.pointerId); gratta(e); });
    tela.addEventListener('pointermove', e => { if (e.buttons) gratta(e); });
    tela.addEventListener('pointerup', controlla);
    tela.addEventListener('pointercancel', controlla);
  }

  /* ---------- pagina 3: proposte ---------- */
  const BASE = { modo: 'weekend', mesi: 4, da: '', a: '', budget: 0, soloNuovi: false, amici: false, quanti: 4, tipi: [], preferite: [], escluse: [], sogni: [], note: '', auto: false };
  let filtri = { ...BASE };
  const leggiPref = () => { filtri = { ...BASE, ...(Store.get('pref') || {}) }; };
  const salvaPref = () => Store.metti({ ...filtri, id: 'pref', k: 'pref' });
  const sognoComeMeta = s => ({ nome: s.nome, paese: s.paese, tipo: 'sogno', mezzo: 'volo', ore: 0, min: +s.min || 3, max: (+s.min || 3) + 7, da: null, a: null, mesi: [], iata: '', perche: 'Un tuo viaggio dei sogni', cose: s.note || '' });
  const catalogo = () => [...DESTINAZIONI, ...filtri.sogni.filter(s => !DESTINAZIONI.some(d => d.nome === s.nome)).map(sognoComeMeta)];
  const trovaMeta = nome => catalogo().find(d => d.nome === nome);
  const prezzo = d => d.da ? `${d.da}–${d.a} €` : '';
  const scelte = new Map(); // chiave -> proposta selezionata per gli amici
  let mostrate = new Map();

  function finestreLibere() {
    const domani = P.piu(P.oggi(), 1);
    if (filtri.modo === 'periodo') {
      if (!eData(filtri.da) || !eData(filtri.a) || filtri.a < filtri.da || filtri.da < domani) return [];
      const feste = [];
      for (let d = filtri.da; d <= filtri.a && feste.length < 8; d = P.piu(d, 1)) { const f = P.festivita(+d.slice(0, 4))[d]; if (f) feste.push(f); }
      return [{ da: filtri.da, a: filtri.a, giorni: P.giorni(filtri.da, filtri.a), feste, ferie: [], ponte: false }];
    }
    // si parte dal mese prossimo se quello in corso sta finendo
    return P.weekend(domani, P.piu(domani, Math.round(filtri.mesi * 30.5)));
  }

  function disegnaProposte() {
    leggiPref();
    const sezione = $('#pagina-proposte');
    // non ridisegnare mentre si sta scrivendo
    if (sezione.contains(document.activeElement) && document.activeElement.matches('textarea, input[type="text"]')) return;
    const gustiAperti = $('#gusti')?.open;
    const tuttoCatalogo = catalogo(), preferite = new Set([...filtri.preferite, ...filtri.sogni.map(s => s.nome)]), escluse = new Set(filtri.escluse);
    const occupati = new Set(Store.tutti('occupato').map(x => x.da));
    const tutte = finestreLibere();
    const soloPonti = filtri.modo === 'ponti';
    const finestre = tutte.filter(f => !soloPonti || f.ponte);
    const sett = P.settimana(P.oggi());
    const visti = visitati(), usate = new Map();
    mostrate = new Map();

    const blocchi = finestre.map(f => {
      const titolo = f.giorni <= 3 ? `Weekend ${periodo(f.da, f.a)}` : periodo(f.da, f.a);
      const segni = [...f.feste.map(n => `<span class="segno">${esc(n)}</span>`), f.ferie.length ? `<span class="segno">con ${f.ferie.length === 1 ? '1 giorno' : f.ferie.length + ' giorni'} di ferie (${f.ferie.map(d => data(d)).join(', ')})</span>` : ''].join('');
      if (filtri.modo !== 'periodo' && occupati.has(f.da)) {
        return `<div class="quando"><h2 class="tenue"><s>${titolo}</s></h2><button class="piccolo" data-azione="libera" data-id="${f.da}">Sono di nuovo libero</button></div>`;
      }
      const prop = P.proponi(f, tuttoCatalogo, {
        budget: +filtri.budget, tipi: filtri.tipi, preferite, escluse, soloNuovi: filtri.soloNuovi, visitati: visti,
        seme: sett, usate, quante: filtri.modo === 'periodo' ? 9 : 3,
      });
      const schede = prop.map(({ d, stagione }) => {
        const chiave = `${f.da}_${f.a}_${d.nome}`;
        const prop = { chiave, da: f.da, a: f.a, nome: d.nome };
        mostrate.set(chiave, prop);
        return schedaProposta(prop, d, stagione);
      }).join('');
      return `<div class="quando"><h2>${titolo}</h2><span class="tenue">${f.giorni} giorni</span>${segni}${filtri.modo !== 'periodo' ? `<button class="piccolo" data-azione="occupa" data-id="${f.da}">Qui non posso</button>` : ''}</div>
        ${schede ? `<div class="griglia scorri">${schede}</div>` : '<p class="tenue">Nessuna meta con questi filtri: prova ad alzare il budget o a cambiare tipo.</p>'}`;
    }).join('');

    const salvate = Store.tutti('salvata').filter(s => s.a >= P.oggi() && trovaMeta(s.nome)).sort((a, b) => a.da.localeCompare(b.da));
    const tipi = [...new Set(DESTINAZIONI.map(d => d.tipo))].sort();
    const elenco = (chiave, vuoto) => filtri[chiave].length
      ? `<div class="pillole">${filtri[chiave].map(n => `<span class="pillola">${esc(n)}<button data-azione="togli-${chiave}" data-id="${esc(n)}" aria-label="Rimuovi ${esc(n)}">×</button></span>`).join('')}</div>`
      : `<p class="tenue">${vuoto}</p>`;
    const scegli = (chiave, testo) => `<select data-aggiungi="${chiave}" aria-label="${testo}"><option value="">${testo}</option>${DESTINAZIONI.map(d => d.nome).filter(n => !filtri[chiave].includes(n)).sort((a, b) => a.localeCompare(b, 'it')).map(n => `<option>${esc(n)}</option>`).join('')}</select>`;
    // per ogni sogno: il primo periodo libero abbastanza lungo
    const libere = P.weekend(P.piu(P.oggi(), 1), P.piu(P.oggi(), 365)).filter(f => !occupati.has(f.da));
    const quandoSogno = s => {
      const gia = libere.find(f => f.giorni >= s.min);
      if (gia) return `Ci sta nel ${periodo(gia.da, gia.a)}`;
      const lungo = libere.slice().sort((a, b) => b.giorni - a.giorni)[0];
      return lungo ? `Con ${s.min - lungo.giorni} giorni di ferie in più attorno al ${data(lungo.da)} ce la fai` : '';
    };
    const sogni = filtri.sogni.map(s => `<article class="proposta"><div class="cover">${copertina(s.nome, 'sogno')}<div class="sopra"><span class="bandiera">${bandiera(s.paese)}</span></div><div class="sotto"><h3>${esc(s.nome)}</h3></div></div>
      <div class="corpo">${s.note ? `<p>${esc(s.note)}</p>` : ''}<p class="tenue">Almeno ${+s.min} giorni. ${quandoSogno(s)}</p><div class="azioni"><button class="piccolo" data-azione="togli-sogno" data-id="${esc(s.nome)}">Rimuovi</button></div></div></article>`).join('');
    const sel = (v, t) => `<option value="${v}"${String(filtri.budget) === String(v) ? ' selected' : ''}>${t}</option>`;

    sezione.innerHTML = `
      <h1>Dove si va?</h1>
      <p class="tenue">Si parte da Milano. Selezione della settimana ${esc(sett.split('-S')[1])}, cambia ogni lunedì.</p>
      <div class="pannello">
        <div class="riga scelta">
          ${[['weekend', 'I miei weekend'], ['ponti', 'Solo ponti'], ['periodo', 'Ho un periodo libero']].map(([v, t]) => `<button data-azione="modo" data-id="${v}" aria-pressed="${filtri.modo === v}">${t}</button>`).join('')}
        </div>
        <div class="campi">
          ${filtri.modo === 'periodo' ? `
            <label>Libero dal<input type="date" data-filtro="da" min="${P.piu(P.oggi(), 1)}" value="${esc(filtri.da)}"></label>
            <label>al<input type="date" data-filtro="a" min="${esc(filtri.da || P.piu(P.oggi(), 1))}" value="${esc(filtri.a)}"></label>` : `
            <label>Quanto avanti<select data-filtro="mesi">${[2, 3, 4, 6, 9, 12].map(n => `<option value="${n}"${+filtri.mesi === n ? ' selected' : ''}>${n} mesi</option>`).join('')}</select></label>`}
          <label>Budget a persona<select data-filtro="budget">${sel(0, 'Qualsiasi')}${sel(200, 'fino a 200 € circa')}${sel(400, 'fino a 400 € circa')}${sel(800, 'fino a 800 € circa')}${sel(1500, 'fino a 1.500 € circa')}</select></label>
                    <label>Quanti siete<select data-filtro="quanti">${[1, 2, 3, 4, 5, 6, 7, 8, 10].map(n => `<option${+filtri.quanti === n ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
        </div>
        <div class="riga">
          <label class="spunta"><input type="checkbox" data-filtro="soloNuovi"${filtri.soloNuovi ? ' checked' : ''}> Solo paesi nuovi (più l’Italia)</label>
          <label class="spunta"><input type="checkbox" data-filtro="amici"${filtri.amici ? ' checked' : ''}> Viaggio con amici</label>
        </div>
        <details id="gusti"${gustiAperti ? ' open' : ''}><summary>I miei gusti: cosa amo, mete preferite, sogni</summary>
          <h3>Che viaggi mi piacciono</h3>
          <div class="riga">${tipi.map(t => `<label class="spunta"><input type="checkbox" data-tipo="${t}"${filtri.tipi.includes(t) ? ' checked' : ''}> ${t}</label>`).join('')}</div>
          <p class="tenue">Nessuna spunta = di tutto.</p>
          <label>Raccontalo all’agente<textarea data-filtro="note" rows="2" maxlength="400" placeholder="Es. mi piace camminare e mangiare bene, niente resort, voli al massimo 3 ore nei weekend">${esc(filtri.note)}</textarea></label>
          <h3>Mete preferite</h3>${elenco('preferite', 'Le preferite compaiono più spesso.')}<p>${scegli('preferite', 'Aggiungi una preferita…')}</p>
          <h3>Mai proporre</h3>${elenco('escluse', 'Nessuna esclusione.')}<p>${scegli('escluse', 'Escludi una meta…')}</p>
          <h3>Aggiungi un viaggio dei sogni</h3>
          <form id="modulo-sogno" class="campi">
            <label>Dove<input type="text" name="nome" required maxlength="60" placeholder="Patagonia"></label>
            <label>Paese<select name="paese" required><option value="">Scegli…</option>${opzioniPaesi()}</select></label>
            <label>Giorni minimi<input type="number" name="min" min="2" max="40" value="7" required></label>
            <label>Perché<input type="text" name="note" maxlength="120"></label>
            <button class="primario">Aggiungi sogno</button>
          </form>
        </details>
      </div>
      ${window.claude ? `<div class="pannello" id="agente">${htmlAgente()}</div>` : ''}
      ${sogni ? `<h2>Viaggi dei sogni</h2><div class="griglia">${sogni}</div>` : ''}
      ${salvate.length ? `<h2>Salvate da te</h2><div class="griglia">${salvate.map(s => {
        mostrate.set(s.chiave, { chiave: s.chiave, da: s.da, a: s.a, nome: s.nome });
        return schedaProposta(s, trovaMeta(s.nome), false, true);
      }).join('')}</div>` : ''}
      ${blocchi || `<div class="vuoto" style="margin-top:20px">${filtri.modo === 'periodo' ? 'Scegli le date (da domani in poi) e ti propongo le mete.' : 'Nessun ponte in questo intervallo: prova a guardare più avanti.'}</div>`}
      <p class="tenue" style="margin-top:24px">I prezzi sono stime indicative a persona per viaggio e alloggio: controlla quelli veri dai link di ogni proposta.</p>
      ${filtri.amici ? `<div class="barra-amici riga tra"><span>${scelte.size ? `${scelte.size} ${scelte.size === 1 ? 'proposta scelta' : 'proposte scelte'}` : 'Spunta le mete da proporre agli amici'}</span><button class="primario" data-azione="invito"${scelte.size ? '' : ' disabled style="opacity:.5"'}>Crea il messaggio</button></div>` : ''}`;
  }

  function schedaProposta(prop, d, stagione, salvata) {
    const chiave = esc(prop.chiave), idSalva = idSalvata(prop.chiave);
    const notti = P.giorni(prop.da, prop.a) - 1;
    const voli = `https://www.google.com/travel/flights?q=${encodeURIComponent(`Flights from Milan to ${d.iata || d.nome} on ${prop.da} through ${prop.a}`)}`;
    const percorso = `https://www.google.com/maps/dir/?api=1&origin=Milano&destination=${encodeURIComponent(d.nome)}&travelmode=${d.mezzo === 'treno' ? 'transit' : 'driving'}`;
    const hotel = `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(d.nome)}&checkin=${prop.da}&checkout=${prop.a}&group_adults=${+filtri.quanti}`;
    return `<article class="proposta">
      <div class="cover">
        ${copertina(d.nome, d.tipo)}
        <div class="sopra"><span class="bandiera">${bandiera(d.paese)}</span><span class="etichetta">${esc(d.tipo)}</span></div>
        <div class="sotto"><h3>${esc(d.nome)}</h3><p>${esc(d.perche)}</p></div>
      </div>
      <div class="corpo">
        ${d.da ? `<p><span class="prezzo">${prezzo(d)}</span> <span class="tenue">a persona, stima</span></p>` : ''}
        <p>${MEZZI[d.mezzo]}${d.ore ? `, circa ${String(d.ore).replace('.', ',')} h` : ''}${stagione ? ' <b style="color:var(--ok)">Periodo ideale</b>' : ''}</p>
        <p class="tenue">${esc(d.cose)}</p>
        ${salvata ? `<p class="tenue">${periodo(prop.da, prop.a)}</p>` : ''}
        <p class="riga">
          <a href="${d.mezzo === 'volo' ? voli : percorso}" target="_blank" rel="noopener">${d.mezzo === 'volo' ? 'Vedi i voli' : 'Come arrivare'}</a>
          ${notti ? `<a href="${hotel}" target="_blank" rel="noopener">Vedi alloggi</a>` : ''}
        </p>
        <div class="azioni riga">
          ${filtri.amici ? `<label class="spunta"><input type="checkbox" data-scelta="${chiave}"${scelte.has(prop.chiave) ? ' checked' : ''}> Proponi agli amici</label>` : ''}
          <button class="piccolo primario" data-azione="prenota" data-id="${chiave}">Ci vado!</button>
          <button class="piccolo" data-azione="${Store.get(idSalva) ? 'dimentica' : 'salva'}" data-id="${chiave}">${Store.get(idSalva) ? '♥ Salvata' : '♡ Salva'}</button>
          <button class="piccolo link tenue" data-azione="escludi" data-id="${esc(d.nome)}">Non mi interessa</button>
        </div>
      </div>
    </article>`;
  }

  function invito() {
    const lista = [...scelte.values()].map(s => ({ ...s, d: trovaMeta(s.nome) })).filter(s => s.d).sort((a, b) => a.da.localeCompare(b.da));
    const testo = `Ragazzi, partiamo? ✈️🧳\n\n${lista.map((s, i) => `${i + 1}. ${bandiera(s.d.paese)} ${s.nome}, ${periodo(s.da, s.a)}\n${s.d.perche}. ${s.d.da ? `Circa ${prezzo(s.d)} a testa (stima).` : ''}`).join('\n\n')}\n\nQuale votate? Rispondete con il numero 👇`;
    apri(`<h2 style="margin-top:0">Invito per gli amici</h2>
      <div class="cartolina"><h3>Ragazzi, partiamo? ✈️</h3>
        <ol>${lista.map(s => `<li><b>${bandiera(s.d.paese)} ${esc(s.nome)}</b> · ${periodo(s.da, s.a)}<br><span class="tenue">${esc(s.d.perche)}${s.d.da ? ` · ${prezzo(s.d)} circa` : ''}</span></li>`).join('')}</ol>
      </div>
      <label>Messaggio (puoi modificarlo)<textarea id="messaggio" rows="7">${esc(testo)}</textarea></label>
      <p class="riga">
        <a class="bottone primario" id="whatsapp" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(testo)}">Invia su WhatsApp</a>
        <button data-azione="copia-messaggio">Copia</button>${btnChiudi}
      </p>`);
    $('#messaggio').addEventListener('input', e => { $('#whatsapp').href = 'https://wa.me/?text=' + encodeURIComponent(e.target.value); });
  }

  /* ---------- agente: cerca offerte sul web tramite Claude ---------- */
  let claudeAI = null, controllo = null, messaggioAgente = '', autoProvato = false;
  const webUrl = u => typeof u === 'string' && /^https?:\/\//i.test(u);

  function htmlAgente() {
    const r = Store.get('offerte-ultime');
    const offerte = (r?.lista || []).map(o => `<article class="proposta"><div class="corpo">
      <h3>${esc(o.titolo)}</h3><p class="tenue">${esc(o.quando)}</p><p>${esc(o.dettagli)}</p>
      <p class="prezzo">${esc(o.prezzo)}</p>
      <div class="azioni">${webUrl(o.url) ? `<a href="${esc(o.url)}" target="_blank" rel="noopener">Apri la fonte</a>` : ''}</div></div></article>`).join('');
    return `<h2 style="margin-top:0">Il tuo agente di viaggio</h2>
      ${claudeAI ? `<p class="tenue">Cerca sul web offerte per i tuoi prossimi periodi liberi, seguendo i tuoi gusti. Usa il tuo account Claude.</p>
        <p class="riga">${controllo ? '<button data-azione="ferma">Ferma</button>' : '<button class="primario" data-azione="cerca">Cerca offerte adesso</button>'}
        <label class="spunta"><input type="checkbox" data-filtro="auto"${filtri.auto ? ' checked' : ''}> Cerca da solo ogni settimana, quando apro questa pagina</label></p>`
        : '<p class="tenue">La ricerca di offerte dal vivo funziona nella versione pubblicata su claude.ai. Qui trovi le proposte calcolate dall’app.</p>'}
      <p role="status">${esc(messaggioAgente)}</p>
      ${offerte ? `<p class="tenue">Ultima ricerca: ${data(r.il, { day: 'numeric', month: 'long' })}. Prezzi trovati sul web: verifica sempre sul sito prima di contarci.</p><div class="griglia">${offerte}</div>` : ''}`;
  }
  const aggiornaAgente = () => { const el = $('#agente'); if (el) el.innerHTML = htmlAgente(); };

  async function cercaOfferte() {
    if (!claudeAI || controllo) return;
    leggiPref();
    const occupati = new Set(Store.tutti('occupato').map(x => x.da));
    const periodi = finestreLibere().filter(f => !occupati.has(f.da)).slice(0, 6);
    if (!periodi.length) { messaggioAgente = 'Prima scegli un periodo libero.'; aggiornaAgente(); return; }
    controllo = new AbortController();
    messaggioAgente = 'Sto cercando sul web, può volerci un minuto…';
    aggiornaAgente();
    // Si inviano solo date e gusti di viaggio: niente nomi, ricordi o viaggi passati.
    const richiesta = `Sei un agente di viaggio. Oggi è il ${P.oggi()}. Si parte da Milano, ${+filtri.quanti} persone.
Periodi liberi: ${periodi.map(f => `${f.da} → ${f.a}`).join('; ')}.
Tipi preferiti: ${filtri.tipi.join(', ') || 'tutti'}. Budget a persona: ${+filtri.budget ? filtri.budget + ' euro' : 'libero'}.
Mete preferite: ${filtri.preferite.join(', ') || 'nessuna'}. Viaggi dei sogni: ${filtri.sogni.map(s => s.nome).join(', ') || 'nessuno'}. Da non proporre: ${filtri.escluse.join(', ') || 'nessuna'}.
Note: ${filtri.note || 'nessuna'}.
Cerca sul web offerte, tariffe o pacchetti attuali adatti a questi periodi. Riporta solo cose che hai davvero trovato, con l'URL della pagina: non inventare prezzi. Se il prezzo non è riferito a quelle date scrivilo nei dettagli.
Rispondi SOLO con JSON: {"offerte":[{"titolo":"","quando":"","prezzo":"","dettagli":"","url":""}]} con al massimo 6 offerte, testi in italiano.`;
    try {
      const out = await claudeAI.json(richiesta, { webSearch: true, signal: controllo.signal, cache: false });
      const testo = v => String(v ?? '').slice(0, 300);
      const lista = (Array.isArray(out?.offerte) ? out.offerte : []).slice(0, 6)
        .map(o => ({ titolo: testo(o?.titolo), quando: testo(o?.quando), prezzo: testo(o?.prezzo), dettagli: testo(o?.dettagli), url: webUrl(o?.url) ? o.url.slice(0, 600) : '' }))
        .filter(o => o.titolo);
      messaggioAgente = lista.length ? '' : 'Non ho trovato offerte affidabili: prova ad allargare date o budget.';
      controllo = null;
      if (lista.length) Store.metti({ id: 'offerte-ultime', k: 'offerte', il: P.oggi(), lista });
    } catch (e) {
      messaggioAgente = e?.name === 'AbortError' || e?.code === 'aborted' ? 'Ricerca fermata.'
        : e?.code === 'rate_limited' ? 'Hai raggiunto il limite per ora: riprova più tardi.'
        : 'La ricerca non è riuscita: riprova.';
    }
    controllo = null;
    aggiornaAgente();
  }

  // Ricerca automatica: al massimo una per settimana, solo se attivata, con i dati già sincronizzati.
  function forseCerca() {
    if (autoProvato || !claudeAI || pagina() !== 'proposte' || Store.stato !== 'cloud' || !filtri.auto) return;
    autoProvato = true;
    const ultima = Store.get('offerte-ultime')?.il;
    if (!ultima || P.settimana(ultima) !== P.settimana(P.oggi())) cercaOfferte();
  }

  async function avviaAgente() {
    if (!window.claude?.use) return;
    try {
      const s = await window.claude.use('sample');
      if (s && (await s.limits()).webSearch) { claudeAI = s; aggiornaAgente(); forseCerca(); }
    } catch (e) { /* agente non disponibile */ }
  }

  /* ---------- navigazione ed eventi ---------- */
  const PAGINE = { viaggi: disegnaViaggi, mappa: disegnaMappa, proposte: disegnaProposte };
  const pagina = () => Object.hasOwn(PAGINE, location.hash.slice(1)) ? location.hash.slice(1) : 'viaggi';
  function disegna() {
    const qui = pagina();
    for (const nome of Object.keys(PAGINE)) $('#pagina-' + nome).hidden = nome !== qui;
    for (const a of document.querySelectorAll('nav a')) {
      if (a.dataset.pagina === qui) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    }
    PAGINE[qui]();
    if (!window.claude) {
      const io = Store.profili().find(p => p.attivo), b = $('#account');
      b.hidden = false;
      b.textContent = Store.get('profilo-nome') ? io.nome.charAt(0).toUpperCase() : '+';
      b.setAttribute('aria-label', 'Account: ' + io.nome);
    }
    forseCerca();
    $('#stato-dati').textContent = {
      cloud: 'Dati sincronizzati nel tuo spazio privato.',
      locale: 'Dati salvati su questo dispositivo.',
      errore: 'Sincronizzazione non riuscita: i dati restano su questo dispositivo.',
    }[Store.stato];
  }
  addEventListener('hashchange', () => { disegna(); scrollTo(0, 0); });

  const idSalvata = chiave => 'salvata-' + Math.round(P.caso(chiave) * 1e9).toString(36);
  const AZIONI = {
    chiudi,
    nuovo: () => moduloViaggio(),
    modifica: id => moduloViaggio(Store.get(id)),
    elimina: (id, b) => {
      if (b.dataset.sicuro) { Store.togli(id); chiudi(); }
      else { b.dataset.sicuro = '1'; b.textContent = 'Confermi? Tocca di nuovo per eliminare'; }
    },
    piu: () => zoom(1 / 1.5),
    meno: () => zoom(1.5),
    tutto: () => inquadra(500, 250, 1000),
    europa: () => inquadra(530, 105, 190),
    segna: id => { Store.metti({ id: 'paese-' + id, k: 'paese', paese: id }); chiudi(); },
    'togli-paese': id => Store.togli('paese-' + id),
    modo: id => { filtri.modo = id; scelte.clear(); salvaPref(); },
    escludi: n => { filtri.escluse = [...new Set([...filtri.escluse, n])]; filtri.preferite = filtri.preferite.filter(x => x !== n); salvaPref(); },
    'togli-preferite': n => { filtri.preferite = filtri.preferite.filter(x => x !== n); salvaPref(); },
    'togli-escluse': n => { filtri.escluse = filtri.escluse.filter(x => x !== n); salvaPref(); },
    'togli-sogno': n => { filtri.sogni = filtri.sogni.filter(x => x.nome !== n); salvaPref(); },
    cerca: () => cercaOfferte(),
    ferma: () => controllo?.abort(),
    occupa: id => Store.metti({ id: 'occupato-' + id, k: 'occupato', da: id }),
    libera: id => Store.togli('occupato-' + id),
    salva: id => { const p = mostrate.get(id); if (p) Store.metti({ id: idSalvata(id), k: 'salvata', ...p }); },
    dimentica: id => Store.togli(idSalvata(id)),
    prenota: id => {
      const p = mostrate.get(id), d = p && trovaMeta(p.nome);
      if (d) moduloViaggio({ luogo: d.nome, paese: d.paese, da: p.da, a: p.a });
    },
    invito,
    'copia-messaggio': (_, b) => copia($('#messaggio').value, b),
    backup: () => apri(`<h2 style="margin-top:0">Copia di sicurezza</h2>
      <p class="tenue">Copia il testo e conservalo. Per ripristinare, incolla qui una copia e premi “Importa”.</p>
      <textarea id="copia" rows="8">${esc(Store.esporta())}</textarea>
      <p id="esito" role="status"></p>
      <div class="riga"><button class="primario" data-azione="copia-backup">Copia</button><button data-azione="importa">Importa</button>${btnChiudi}</div>`),
    'copia-backup': (_, b) => copia($('#copia').value, b),
    importa: () => {
      try { Store.importa($('#copia').value); $('#esito').textContent = 'Importato ✓'; }
      catch (e) { $('#esito').textContent = 'Il testo non è una copia valida.'; }
    },
  };

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-azione]');
    if (b && Object.hasOwn(AZIONI, b.dataset.azione)) AZIONI[b.dataset.azione](b.dataset.id, b);
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'anno') { anno = +t.value; disegnaViaggi(); }
    else if (t.id === 'cerca-paese') { if (t.value) grattaPaese(t.value); t.value = ''; }
    else if (t.dataset.filtro) {
      filtri[t.dataset.filtro] = t.type === 'checkbox' ? t.checked : t.value;
      if (t.dataset.filtro === 'da' || t.dataset.filtro === 'a') scelte.clear();
      salvaPref();
    } else if (t.dataset.tipo) {
      filtri.tipi = t.checked ? [...filtri.tipi, t.dataset.tipo] : filtri.tipi.filter(x => x !== t.dataset.tipo);
      salvaPref();
    } else if (t.dataset.aggiungi && t.value) {
      const k = t.dataset.aggiungi, altra = k === 'preferite' ? 'escluse' : 'preferite';
      filtri[altra] = filtri[altra].filter(x => x !== t.value);
      filtri[k] = [...filtri[k], t.value];
      salvaPref();
    } else if (t.dataset.scelta) {
      const p = mostrate.get(t.dataset.scelta);
      if (t.checked && p) scelte.set(p.chiave, p); else scelte.delete(t.dataset.scelta);
      disegnaProposte();
    }
  });
  document.addEventListener('submit', e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    if (e.target.id === 'modulo-account') { if (f.nome.trim()) Store.crea(f.nome.trim()); return; }
    if (e.target.id === 'modulo-nome') {
      if (f.nome.trim()) { chiudi(); Store.metti({ id: 'profilo-nome', k: 'profilo', nome: f.nome.trim() }); }
      return;
    }
    if (e.target.id === 'modulo-sogno') {
      document.activeElement.blur();
      filtri.sogni = [...filtri.sogni.filter(s => s.nome !== f.nome.trim()), { nome: f.nome.trim(), paese: f.paese, min: +f.min, note: f.note.trim() }];
      salvaPref();
      return;
    }
    if (e.target.id !== 'modulo-viaggio') return;
    if (f.a < f.da) { $('#errore').textContent = 'La data di ritorno è prima della partenza.'; return; }
    anno = +f.da.slice(0, 4);
    const id = e.target.dataset.id || nuovoId('viaggio');
    chiudi();
    Store.metti({ id, k: 'viaggio', luogo: f.luogo.trim(), paese: f.paese, da: f.da, a: f.a, con: f.con.trim(), voto: f.voto, nota: f.nota.trim() });
  });

  function finestraAccount() {
    const lista = Store.profili();
    apri(`<h2 style="margin-top:0">Account</h2>
      ${lista.map(p => `<div class="riga tra" style="margin:8px 0">
        <button data-azione="usa-account" data-id="${esc(p.id)}"${p.attivo ? ' class="primario" aria-current="true"' : ''}>${esc(p.nome)}${p.attivo ? ' ✓' : ''}</button>
        ${p.id && !p.attivo ? `<button class="link tenue" data-azione="elimina-account" data-id="${esc(p.id)}">Elimina</button>` : ''}</div>`).join('')}
      <form id="modulo-nome" class="campi"><label>Il nome di questo account<input type="text" name="nome" required maxlength="30" value="${esc(Store.get('profilo-nome')?.nome)}"></label><button>Salva nome</button></form>
      <form id="modulo-account" class="campi"><label>Nuovo account<input type="text" name="nome" required maxlength="30" placeholder="Nome"></label><button class="primario">Crea account</button></form>
      <p class="tenue">Gli account restano su questo dispositivo e non hanno password.</p>${btnChiudi}`);
  }
  Object.assign(AZIONI, {
    account: finestraAccount,
    'usa-account': id => { if (Store.profili().find(p => p.id === id)?.attivo) chiudi(); else Store.usa(id); },
    'elimina-account': (id, b) => {
      if (b.dataset.sicuro) { Store.elimina(id); finestraAccount(); }
      else { b.dataset.sicuro = '1'; b.textContent = 'Cancella tutti i suoi viaggi? Tocca di nuovo'; }
    },
  });

  // #importa=... porta i dati nel telefono: il frammento non viene inviato al server
  function daLink() {
    if (!location.hash.startsWith('#importa=')) return;
    const b64 = location.hash.slice(9).replace(/-/g, '+').replace(/_/g, '/');
    history.replaceState(null, '', location.pathname);
    try {
      const testo = new TextDecoder().decode(Uint8Array.from(atob(b64), c => c.charCodeAt(0)));
      const n = JSON.parse(testo).length;
      apri(`<h2 style="margin-top:0">Carico i tuoi viaggi?</h2><p>Il link contiene ${+n} elementi da aggiungere a questo dispositivo.</p>
        <textarea id="dalink" hidden>${esc(testo)}</textarea>
        <div class="riga"><button class="primario" data-azione="conferma-link">Carica</button>${btnChiudi}</div>`);
    } catch (e) { apri(`<p>Questo link non è valido.</p>${btnChiudi}`); }
  }
  AZIONI['conferma-link'] = () => { Store.importa($('#dalink').value); chiudi(); };
  addEventListener('hashchange', () => { daLink(); disegna(); });

  daLink();
  disegna();
  Store.avvia(disegna);
  avviaAgente();
})();
