@echo off
chcp 65001 > nul
setlocal enabledelayedexpansion

title GeoRecherche - Arret de la plateforme
echo.
echo ======================================================================
echo          GEORECHERCHE - ARRET DE LA PLATEFORME UNIVERSITAIRE
echo ======================================================================
echo.

cd /d "%~dp0"
set "KILLED=0"

REM 1. Tenter d'arreter via le fichier .pid
if exist ".pid" (
    set /p APP_PID=<.pid
    if defined APP_PID (
        echo [*] Arret du processus principal enregistre - PID !APP_PID!
        taskkill /F /T /PID !APP_PID! >nul 2>&1
        if !errorlevel! equ 0 (
            set "KILLED=1"
        )
    )
    del /f /q .pid >nul 2>&1
)

REM 2. Rechercher et arreter tout processus ecoutant sur le port 3000
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3000 ^| findstr LISTENING') do (
    echo [*] Fermeture du processus actif sur le port 3000 - PID %%a
    taskkill /F /T /PID %%a >nul 2>&1
    if !errorlevel! equ 0 (
        set "KILLED=1"
    )
)

echo.
if "!KILLED!"=="1" (
    echo ======================================================================
    echo   [SUCCES] La plateforme GeoRecherche a ete arretee avec succes.
    echo   Le port 3000 est desormais libere.
    echo ======================================================================
) else (
    echo ======================================================================
    echo   [INFO] Aucun processus GeoRecherche actif n'a ete detecte sur le port 3000.
    echo   La plateforme etait deja arretee.
    echo ======================================================================
)
echo.
ping -n 3 127.0.0.1 > nul
endlocal
