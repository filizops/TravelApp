# Rotte

App di viaggi in tre pagine:

1. **I miei viaggi**: i viaggi dell'anno.
2. **Planisfero**: i paesi visitati nella vita, da “grattare”.
3. **Proposte**: mete per weekend, ponti e periodi liberi, con preferite, viaggi dei sogni e invito per gli amici.

## Come si prova

Apri `index.html` in un browser: non serve installare nulla. Test: `node --test`.

## Dati e limiti

- I dati restano nel browser (GitHub Pages); nella versione artifact Claude si sincronizzano tra dispositivi.
- Le foto arrivano da Wikipedia quando apri la pagina.
- La ricerca di offerte funziona solo dentro Claude.
- I prezzi in `js/data-destinazioni.js` sono stime indicative, non tariffe in tempo reale. La partenza è Milano.
- La cartina usa i dati Natural Earth (dominio pubblico) tramite `world-atlas`.
