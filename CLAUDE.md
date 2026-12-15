# Stasera che si fa?

Web app statica (`index.html` + `data.js`) che suggerisce serate a un gruppo di 3-8 amici (1-2 ragazze). Pubblicata su GitHub Pages. Niente build, niente dipendenze.

## Gusti del gruppo (usali per scegliere cosa aggiungere)
- Videogiochi e party game one-shot multiplayer (giocabili in 3-8, ideali se gratis o economici)
- Dirette di grandi eventi: premiazioni (Grammy, Oscar, Game Awards, Sanremo), sport di alto livello
- Serie e docu trash/scandalistici (Ferragni, Corona, Jersey Shore, Appuntamenti Nudi UK)
- "Mondo esplorato" e video che scandalizzano (Human Safari, Louis Theroux, Dark Tourist)
- Umorismo nero (stand-up, film, giochi cattivi)
- Serie impegnative viste insieme (Dark)
- Visual novel e dating sim (anche spinte) da giocare in gruppo per ridere: tipo `romance`
- Mistero: complotti, alieni/UFO, casi irrisolti, paranormale (anche il trash alla Giacobbo): tipo `mistero`
- Animazione: per adulti (Arcane, Cyberpunk: Edgerunners, Resident Evil), Disney/Pixar, Ghibli e anime: tipo `animazione`
- Una del gruppo ama Hello Kitty / Sanrio: tieni sempre qualche voce `cute`

## Schema `data.js`
Il file è `window.DATA = { items, eventi, storico }`: JS, non JSON (serve per aprirlo da file://).
- `items[]`: `{ id, titolo, tipo, mood: [], min, max, dove, durata, nota }`
  - `id`: kebab-case, unico. Prima di aggiungere, controlla che id e titolo non esistano già.
  - `tipo`: `gioco | romance | mistero | animazione | cinema | serie | talk | video | evento | sport`
  - `mood`: uno o più tra `trash | scandalo | nero | impegnato | leggero | cute | adrenalina`
  - `min`/`max`: persone (3-8). Per film e serie usa 3-8. Per i giochi rispetta i limiti reali del gioco.
  - `nuovo: true` (facoltativo, solo giochi): compare nella riga "Multiplayer: nuove uscite". La data di uscita la prende `copertine.mjs` da Steam. Togli `nuovo` quando un gioco ha più di ~6 mesi.
  - `uscita: "YYYY-MM-DD"` (facoltativo): data di uscita verificata di serie, film e docu nuovi. Serve ai filtri "Novità della settimana/del mese" (per i giochi la data arriva da Steam).
  - `cerca` (facoltativo): titolo esatto da cercare su Steam/Wikipedia quando quello italiano non trova la copertina giusta.
  - Copertine: dopo aver aggiunto voci esegui `node copertine.mjs` (scrive `immagini.js`; non modificarlo a mano). Controlla nell'output che la fonte corrisponda alla voce; se no, aggiungi `cerca` e rilancia con `--tutte`.
  - Se nessuna fonte trova nulla, `copertine.mjs` usa la miniatura del primo video YouTube "titolo trailer". Se il video è sbagliato, metti `ytq: "ricerca YouTube esatta"`.
  - `img` (facoltativo): percorso di un'immagine propria, es. `img/dark.jpg`. Senza `img` la copertina viene generata. Non scaricare locandine ufficiali (copyright).
  - `dove`: piattaforma in Italia (Netflix, Prime Video, RaiPlay, Steam, YouTube…). Se non sei sicuro scrivi "streaming vari".
- `eventi[]`: `{ titolo, voce, data: "YYYY-MM-DD", ora: "HH:MM" | "notte" | "da confermare", tipo, dove, nota }`
  - `voce` (facoltativo): id della voce in `items`; la sua copertina mostra la prossima data. Le voci `evento` senza data mostrano "Data da annunciare".
  - Data e ora in **ora italiana** (per eventi USA spesso è la notte del giorno dopo: scrivilo in `nota`).
  - Solo date verificate con ricerca web, mai inventate. Aggiorna il commento "Verificati il …".
- `storico[]`: `{ id, data: "YYYY-MM-DD", voto: 1-5, nota }`: `id` deve esistere in `items`.

## Regole di estrazione (in `index.html`, non cambiarle senza chiedere)
Voto ≤2 = non esce più. Fatto negli ultimi 30 giorni = non esce. Voto ≥4 = probabilità doppia.

## Voti
Quando l'utente dice cose tipo "ieri abbiamo fatto Jackbox, voto 4": aggiungi una voce in `storico` con la data reale (calcola "ieri" da oggi). Se la cosa non è nel catalogo, aggiungila prima in `items`.

## Verifica dopo ogni modifica
`node -e "global.window={};require('./data.js');const d=window.DATA;const ids=d.items.map(i=>i.id);if(new Set(ids).size!==ids.length)throw 'id duplicati';console.log(ids.length,'items ok')"`
Poi apri `index.html?test` nel browser: in console deve comparire "Self-check OK".

## Nuove puntate (YouTube)
Le voci con `yt` (`"@handle"` del canale, oppure `true` per cercarlo per titolo) compaiono nella riga "Nuove puntate".
`node puntate.mjs` legge i feed RSS pubblici di YouTube e scrive `puntate.js` (non modificarlo a mano). Controlla nell'output che il nome del canale sia quello giusto; se no metti l'handle esatto e rilancia con `--rifai-canali`.
Il sito è statico: le puntate sono aggiornate a quando hai lanciato lo script e pubblicato.

## Partite (sport)
Le voci sport con `espn` (es. `"soccer/ita.1"`, `"basketball/nba"`) e `filtro` facoltativo (regex sul nome partita, es. derby) mostrano le partite vere. `node partite.mjs` legge il calendario pubblico ESPN per i prossimi 14 giorni e scrive `partite.js` (non modificarlo a mano). Orari mostrati in ora italiana.

## Appena usciti su Steam
`node steam-nuovi.mjs` scrive `steam-nuovi.js`: gli ultimi 30 giochi multiplayer usciti su Steam (solo giochi, con recensioni), dalla ricerca pubblica dello store. Link solo allo store Steam.

## Statistiche visite
Umami Cloud (script in `<head>` di `index.html`, conta solo `morgamagnum.github.io`). Visitatori e attivi adesso si vedono su https://cloud.umami.is con l'account dell'utente. Il Website ID è pubblico; eventuali chiavi API non vanno mai nella repo.

## In arrivo e classifica Rotten Tomatoes
- Le voci con `uscita` futura non escono a sorte e compaiono nelle righe "Film e serie in arrivo" (le 20 più vicine) e "Videogiochi in arrivo" (le 10 più vicine). Quando escono tornano normali da sole.
- `node voti.mjs` legge il voto Rotten Tomatoes dalla pagina Wikipedia inglese della voce (quella di `copertine.mjs`, o `cerca: "wiki:..."`) e scrive `voti.js` (non modificarlo a mano). Lancialo dopo `copertine.mjs`. `--tutte` rifà tutto, `--test` controlla il riconoscimento del voto.
