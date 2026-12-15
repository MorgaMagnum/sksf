@echo off
rem Doppio click: pubblica index.html e data.js su GitHub Pages.
cd /d "%~dp0"
rem versione nei link ai file dati: i browser non tengono la copia vecchia
node -e "const f=require('fs'),p='index.html';f.writeFileSync(p,f.readFileSync(p,'utf8').replace(/\.js\?v=\d+/g,'.js?v='+Date.now()))"
git add index.html data.js immagini.js copertine.mjs puntate.js puntate.mjs partite.js partite.mjs steam-nuovi.js steam-nuovi.mjs voti.js voti.mjs CLAUDE.md .claude/commands pubblica.bat img
git diff --cached --quiet && (echo Niente da pubblicare. & pause & exit /b 0)
git commit -m "chore: aggiorna serate %date%" || (echo Commit fallito. & pause & exit /b 1)
git push || (echo Push fallito: controlla connessione o login GitHub. & pause & exit /b 1)
echo Fatto. Il sito si aggiorna in circa un minuto.
pause
