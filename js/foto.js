// Foto disponibili in foto/ (generate con Canva). Se una manca, la scheda usa un paesaggio disegnato.
window.FOTO = [];
(function () {
  const PER_META = { 'Marrakech': 'marrakech', 'Palermo': 'palermo', 'USA on the road': 'arizona', 'Malta': 'malta', 'Giappone': 'giappone', 'Lapponia e aurora': 'aurora' };
  const PER_TIPO = { 'città': 'citta', mare: 'malta', montagna: 'alpi', natura: 'aurora', gusto: 'vigne', benessere: 'terme', cultura: 'giappone', sogno: 'arizona' };
  window.copertina = function (nome, tipo) {
    const k = [PER_META[nome], PER_TIPO[tipo] || 'citta'].find(x => x && FOTO.includes(x));
    const scena = { mare: 'mare', montagna: 'monti', natura: 'monti', gusto: 'colli', benessere: 'monti', cultura: 'deserto', sogno: 'deserto' }[tipo] || 'città';
    return k ? `<img src="foto/${k}.jpg" alt="" loading="lazy">` : disegno(scena);
  };
  // Paesaggio a strati, usato quando non c'è la foto.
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
