@echo off
chcp 65001 > nul
setlocal enabledelayedexpansion

title GeoRecherche - Demarrage de la plateforme
echo.
echo ======================================================================
echo          GEORECHERCHE - DEMARRAGE DE LA PLATEFORME UNIVERSITAIRE
echo ======================================================================
echo.

cd /d "%~dp0"

REM 1. Verifier si le port 3000 est deja utilise
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3000 ^| findstr LISTENING') do (
    echo [INFO] Le port 3000 est deja actif - PID %%a
    echo [INFO] GeoRecherche est deja en cours d'execution !
    echo.
    echo Ouverture de l'application dans votre navigateur : http://localhost:3000
    start http://localhost:3000
    echo Pour arreter l'application, executez stop.bat
    echo.
    pause
    goto :eof
)

REM 2. Detecter le gestionnaire de paquets disponible et fonctionnel
set "CMD_RUN="

call pnpm --version >nul 2>&1
if !errorlevel! equ 0 (
    set "CMD_RUN=pnpm dev"
    goto :lancer
)

call npm --version >nul 2>&1
if !errorlevel! equ 0 (
    set "CMD_RUN=npm run dev"
    goto :lancer
)

call bun --version >nul 2>&1
if !errorlevel! equ 0 (
    set "CMD_RUN=bun dev"
    goto :lancer
)

call npx --version >nul 2>&1
if !errorlevel! equ 0 (
    set "CMD_RUN=npx next dev"
    goto :lancer
)

echo [ERREUR] Aucun gestionnaire de paquets [pnpm, npm, bun, npx] fonctionnel n'a ete trouve.
echo Veuillez vous assurer que Node.js est installe et configure dans le PATH.
pause
exit /b 1

:lancer
echo [*] Gestionnaire utilise : !CMD_RUN!
echo [*] Lancement du serveur Next.js...
echo.

start "GeoRecherche Next.js Server" cmd /k "!CMD_RUN!"

REM Attendre l'activation du serveur sur le port 3000
echo [*] Initialisation du serveur web...
set "ATTEMPTS=0"

:loop
ping -n 2 127.0.0.1 > nul
set /a ATTEMPTS+=1

for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3000 ^| findstr LISTENING') do (
    echo %%a > .pid
    echo.
    echo ======================================================================
    echo   [SUCCES] GeoRecherche est maintenant en ligne !
    echo   PID du processus : %%a
    echo   URL de la plateforme : http://localhost:3000
    echo.
    echo   - Espace Public : http://localhost:3000
    echo   - Version Arabe : http://localhost:3000/ar
    echo   - Espace Admin  : http://localhost:3000/dashboard
    echo.
    echo   Pour arreter la plateforme a tout moment : lancez stop.bat
    echo ======================================================================
    echo.
    start http://localhost:3000
    ping -n 3 127.0.0.1 > nul
    goto :eof
)

if !ATTEMPTS! lss 30 goto :loop

echo [AVERTISSEMENT] Le serveur prend plus de temps a demarrer que prevu.
echo Ouverture de votre navigateur vers http://localhost:3000...
start http://localhost:3000

endlocal
