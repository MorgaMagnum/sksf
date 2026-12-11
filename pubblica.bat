@echo off
rem Doppio click: pubblica index.html e data.js su GitHub Pages.
cd /d "%~dp0"
git add index.html data.js immagini.js copertine.mjs puntate.js puntate.mjs partite.js partite.mjs steam-nuovi.js steam-nuovi.mjs CLAUDE.md .claude/commands pubblica.bat
git diff --cached --quiet && (echo Niente da pubblicare. & pause & exit /b 0)
git commit -m "chore: aggiorna serate %date%" || (echo Commit fallito. & pause & exit /b 1)
git push || (echo Push fallito: controlla connessione o login GitHub. & pause & exit /b 1)
echo Fatto. Il sito si aggiorna in circa un minuto.
pause
