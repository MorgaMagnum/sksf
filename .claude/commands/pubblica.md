---
description: Pubblica la versione online su GitHub Pages
---
1. Esegui la verifica di `data.js` indicata in `CLAUDE.md`. Se fallisce, fermati e spiega.
2. Mostra `git status --short`. Se non ci sono modifiche, dillo e fermati.
3. `git add index.html data.js immagini.js copertine.mjs puntate.js puntate.mjs partite.js partite.mjs steam-nuovi.js steam-nuovi.mjs CLAUDE.md .claude/commands pubblica.bat`
4. Commit con messaggio `chore: aggiorna serate AAAA-MM-GG` (data di oggi) seguito da una riga di riepilogo delle modifiche.
5. `git push`.
6. Rispondi con l'URL del sito (`gh repo view --json homepageUrl -q .homepageUrl`, oppure `https://<utente>.github.io/<repo>/`) e ricorda che si aggiorna in circa un minuto.
