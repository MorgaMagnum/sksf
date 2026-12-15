---
description: Aggiorna catalogo ed eventi in data.js con ricerca web
---
   - 10-20 film e serie in arrivo nei prossimi 3 mesi in linea con i gusti, e qualche videogioco in arrivo, con `uscita` verificata
Aggiorna `data.js` seguendo le regole in `CLAUDE.md`.

1. Leggi `data.js` per sapere cosa c'è già.
2. Togli da `eventi` quelli con data passata.
3. Con ricerca web trova, per l'Italia, ad oggi:
   - 3-6 serie, docuserie o reality di tendenza in linea con i gusti (trash, scandalo, umorismo nero, mondo esplorato, impegnato)
   - 2-4 party game multiplayer nuovi o di tendenza giocabili in 3-8
   - i prossimi grandi eventi (premiazioni, finali sportive, presentazioni videogiochi, Sanremo) nei prossimi 3 mesi, con data e ora italiana verificate
   - se capita, qualcosa di Hello Kitty / Sanrio
   $ARGUMENTS
4. Aggiungi solo ciò che non esiste già (controlla id e titolo). Non toccare `storico`.
   I party/co-op game appena usciti o in arrivo vanno con `nuovo: true`; togli `nuovo` a quelli usciti da più di 6 mesi. Per serie, docu e film nuovi metti `uscita: "YYYY-MM-DD"` (data verificata).
5. Esegui `node steam-nuovi.mjs` (ultimi multiplayer su Steam), `node partite.mjs` (prossime partite), `node puntate.mjs` (ultime puntate YouTube) , `node copertine.mjs` e poi `node voti.mjs` (voti Rotten Tomatoes) e controlla che ogni fonte corrisponda alla voce giusta (altrimenti aggiungi `cerca`).
6. Esegui la verifica indicata in `CLAUDE.md`.
7. Riassumi in poche righe cosa hai aggiunto e tolto, con le fonti degli eventi. Ricorda che per andare online serve `/pubblica`.
