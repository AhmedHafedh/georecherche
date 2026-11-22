@echo off
chcp 65001 > nul
setlocal enabledelayedexpansion

title GeoRecherche - Lancement de la plateforme
cd /d "%~dp0"

set "MODE=dev"
set "PORT=3000"
if /I "%~1"=="prod" set "MODE=prod"
if /I "%~1"=="production" set "MODE=prod"
if not "%~2"=="" set "PORT=%~2"

echo.
echo ======================================================================
echo          GEORECHERCHE - LANCEMENT DE LA PLATEFORME (!MODE!)
echo ======================================================================
echo.

REM 1. Verifier si le port est deja actif
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :!PORT! ^| findstr LISTENING') do (
    echo [INFO] GeoRecherche est deja en ligne sur le port !PORT! ^(PID: %%a^).
    echo [*] Ouverture de http://localhost:!PORT! ...
    start http://localhost:!PORT!
    goto :eof
)

REM 2. Verifier node_modules
if not exist "node_modules" (
    echo [*] Installation des dependances...
    call pnpm install
    if errorlevel 1 (
        call npm install
    )
)

REM 3. Preparer la commande selon le mode (sans "--" avec pnpm !)
set "RUN_CMD="
call pnpm --version >nul 2>&1
if !errorlevel! equ 0 (
    if /I "!MODE!"=="prod" (
        if not exist ".next\BUILD_ID" (
            echo [*] Compilation du build de production...
            call pnpm build
            if errorlevel 1 (
                echo [ERREUR] Echec du build de production.
                pause
                exit /b 1
            )
        )
        set "RUN_CMD=pnpm start -p !PORT!"
    ) else (
        set "RUN_CMD=pnpm dev -p !PORT!"
    )
) else (
    if /I "!MODE!"=="prod" (
        if not exist ".next\BUILD_ID" (
            echo [*] Compilation du build de production...
            call npm run build
            if errorlevel 1 (
                echo [ERREUR] Echec du build de production.
                pause
                exit /b 1
            )
        )
        set "RUN_CMD=npm run start -- -p !PORT!"
    ) else (
        set "RUN_CMD=npm run dev -- -p !PORT!"
    )
)

echo [*] Demarrage du serveur : !RUN_CMD!
start "GeoRecherche Next.js Server" cmd /k "!RUN_CMD!"

echo [*] Attente de l'ouverture du port !PORT!...
set "ATTEMPTS=0"
:wait_loop
ping -n 2 127.0.0.1 > nul
set /a ATTEMPTS+=1

for /f "tokens=5" %%a in ('netstat -aon ^| findstr :!PORT! ^| findstr LISTENING') do (
    echo %%a> .pid
    echo.
    echo ======================================================================
    echo   [SUCCES] GeoRecherche est en ligne ! ^(PID: %%a^)
    echo   - Site ^(FR^)     : http://localhost:!PORT!
    echo   - Site ^(AR RTL^) : http://localhost:!PORT!/ar
    echo   - Connexion     : http://localhost:!PORT!/login
    echo   - Console Admin : http://localhost:!PORT!/dashboard
    echo.
    echo   Pour arreter : executez stop.bat ou .\stop.ps1
    echo ======================================================================
    echo.
    start http://localhost:!PORT!
    goto :eof
)

if !ATTEMPTS! lss 30 goto :wait_loop

echo [INFO] Ouverture de http://localhost:!PORT! ...
start http://localhost:!PORT!
endlocal
