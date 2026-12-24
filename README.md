# Rotte

App di viaggi in tre pagine:

1. **I miei viaggi**: i viaggi dell'anno.
2. **Planisfero**: i paesi visitati nella vita, da “grattare”.
3. **Proposte**: mete per weekend, ponti e periodi liberi, con preferite, viaggi dei sogni e invito per gli amici.

## Come si prova

Apri `index.html` in un browser: non serve installare nulla. Test: `node --test`.

## Dati e limiti

- I dati restano nel browser; nella versione pubblicata come artifact Claude si sincronizzano tra dispositivi.
- I prezzi in `js/data-destinazioni.js` sono stime indicative, non tariffe in tempo reale. La partenza è Milano.
- La ricerca di offerte sul web funziona solo nella versione pubblicata su claude.ai.
- La cartina usa i dati Natural Earth (dominio pubblico) tramite `world-atlas`.
