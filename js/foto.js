// Foto vere delle mete, chieste a Wikipedia dal browser. Se non arrivano, resta il paesaggio disegnato.
// La pagina Claude (artifact) blocca i siti esterni: lì si vede solo il disegno.
(function () {
  // meta -> voce di en.wikipedia con una bella foto
  const VOCI = {
    'Lago d’Orta': 'Lake Orta', 'Langhe e Alba': 'Langhe', 'Cinque Terre': 'Cinque Terre', 'Venezia': 'Venice', 'Firenze': 'Florence',
    'Bologna': 'Bologna', 'Courmayeur': 'Courmayeur', 'Bormio e le terme': 'Bormio', 'St. Moritz col Bernina Express': 'Bernina railway',
    'Nizza e Costa Azzurra': 'Nice', 'Zurigo': 'Zürich', 'Lubiana e Bled': 'Lake Bled', 'Parigi': 'Paris', 'Londra': 'London',
    'Amsterdam': 'Amsterdam', 'Berlino': 'Berlin', 'Copenaghen': 'Nyhavn', 'Vienna': 'Vienna', 'Praga': 'Prague', 'Budapest': 'Budapest',
    'Cracovia': 'Kraków', 'Barcellona': 'Barcelona', 'Siviglia': 'Seville', 'Valencia': 'Valencia', 'Lisbona': 'Lisbon', 'Porto e Douro': 'Porto',
    'Dublino e le scogliere': 'Cliffs of Moher', 'Edimburgo e Highlands': 'Edinburgh', 'Atene': 'Acropolis of Athens', 'Istanbul': 'Istanbul',
    'Malta': 'Valletta', 'Palermo': 'Palermo', 'Cagliari e il sud Sardegna': 'Cagliari', 'Puglia e Salento': 'Polignano a Mare',
    'Isole Eolie': 'Aeolian Islands', 'Creta': 'Crete', 'Canarie (Tenerife)': 'Teide', 'Lapponia e aurora': 'Aurora', 'Islanda': 'Gullfoss',
    'Marrakech': 'Marrakesh', 'Il Cairo e il Nilo': 'Giza pyramid complex', 'Giordania': 'Petra', 'Capo Verde': 'Sal, Cape Verde',
    'New York': 'New York City', 'Giappone': 'Kyoto', 'Thailandia': 'Bangkok', 'Vietnam': 'Hạ Long Bay', 'Maldive': 'Malé',
    'Perù': 'Machu Picchu', 'Sudafrica': 'Cape Town', 'Costa Rica': 'Arenal Volcano', 'USA on the road': 'Monument Valley',
  };
  const CHIAVE = 'rotte.foto.v1';
  let memoria = {};
  try { memoria = JSON.parse(localStorage.getItem(CHIAVE)) || {}; } catch (e) { /* senza memoria */ }
  const inCorso = new Map();
  const valida = u => typeof u === 'string' && /^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(u) && !/\.svg|flag|coat_of_arms|locator|_map/i.test(u);

  function cerca(voce) {
    if (memoria[voce]) return Promise.resolve(memoria[voce]);
    if (!inCorso.has(voce)) inCorso.set(voce, fetch('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(voce.replace(/ /g, '_')))
      .then(r => r.ok ? r.json() : null)
      .then(j => {
        const piccola = j?.thumbnail?.source;
        if (!valida(piccola)) return null;
        // Wikimedia accetta solo alcune larghezze: 960 se l'originale è abbastanza grande
        const w = j.originalimage?.width || 0, misura = w > 960 ? 960 : w > 500 ? 500 : 0;
        const grande = misura ? piccola.replace(/\/\d+px-/, `/${misura}px-`) : piccola;
        const foto = { grande, piccola, pagina: j.content_urls?.desktop?.page || '' };
        memoria[voce] = foto;
        try { localStorage.setItem(CHIAVE, JSON.stringify(memoria)); } catch (e) { /* pazienza */ }
        return foto;
      }).catch(() => null));
    return inCorso.get(voce);
  }

  async function riempi(el) {
    const foto = await cerca(el.dataset.voce);
    if (!foto || !el.isConnected) return;
    const img = new Image();
    img.alt = '';
    img.onload = () => {
      el.replaceWith(img);
      const cover = img.closest('.cover');
      if (cover && /^https:\/\/en\.wikipedia\.org\//.test(foto.pagina)) {
        const a = Object.assign(document.createElement('a'), { className: 'credito', href: foto.pagina, target: '_blank', rel: 'noopener', textContent: 'Foto: Wikipedia' });
        cover.append(a);
      }
    };
    img.onerror = () => { if (img.src !== foto.piccola) img.src = foto.piccola; };
    img.src = foto.grande;
  }

  // carica solo le copertine che stanno per comparire sullo schermo
  const visibile = new IntersectionObserver(voci => {
    for (const v of voci) if (v.isIntersecting) { visibile.unobserve(v.target); riempi(v.target.querySelector('.segnaposto')); }
  }, { rootMargin: '400px' });
  if (!window.claude) new MutationObserver(() => {
    for (const el of document.querySelectorAll('.segnaposto:not([data-visto])')) { el.dataset.visto = '1'; visibile.observe(el.parentElement); }
  }).observe(document.documentElement, { childList: true, subtree: true });

  window.copertina = function (nome, tipo) {
    const scena = { mare: 'mare', montagna: 'monti', natura: 'monti', gusto: 'colli', benessere: 'monti', cultura: 'deserto', sogno: 'deserto' }[tipo] || 'città';
    const voce = VOCI[nome] || nome;
    return voce ? `<span class="segnaposto" data-voce="${voce.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`)}">${disegno(scena)}</span>` : disegno(scena);
  };
  // Paesaggio a strati, usato finché non c'è la foto.
  function disegno(scena) {
    const forme = {
      mare: '<path d="M0 190Q80 165 160 190T320 190T480 190V300H0Z" fill="#1565a8"/><path d="M0 230Q80 205 160 230T320 230T480 230V300H0Z" fill="#0c3f73"/>',
      monti: '<path d="M0 250L110 100L190 210L270 70L400 250Z" fill="#3d5a8c"/><path d="M235 122L270 70L305 120L285 110L270 126L255 108Z" fill="#fff"/><path d="M0 300V230L120 190L260 240L400 200V300Z" fill="#132a52"/>',
      colli: '<path d="M0 210Q100 140 220 205T400 180V300H0Z" fill="#4d8a4a"/><path d="M0 260Q140 190 280 250T400 240V300H0Z" fill="#2c5c36"/>',
      deserto: '<path d="M0 220H60V140H130V220H230V110H275V220H400V300H0Z" fill="#a8432c"/><path d="M0 300V250Q200 220 400 255V300Z" fill="#6d2418"/>',
      'città': '<path d="M20 300V170H80V300ZM95 300V130Q125 80 155 130V300ZM170 300V190H240V300ZM255 300V100H290V300ZM305 300V160H380V300Z" fill="#14285a"/>',
    };
    return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" class="disegno ${scena === 'città' ? 'citta' : scena}"><rect width="400" height="300" fill="var(--cielo-1)"/><circle cx="300" cy="90" r="42" fill="#ffc233"/>${forme[scena]}</svg>`;
  }
})();
