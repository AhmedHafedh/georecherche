# ======================================================================
#          GEORECHERCHE - ARRET DE LA PLATEFORME UNIVERSITAIRE
# ======================================================================

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$Host.UI.RawUI.WindowTitle = "GeoRecherche - Arrêt de la plateforme"

Set-Location -Path $PSScriptRoot

Write-Host ""
Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host "          GEORECHERCHE - ARRÊT DE LA PLATEFORME UNIVERSITAIRE         " -ForegroundColor Yellow
Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host ""

$killed = $false
$pidPath = Join-Path $PSScriptRoot ".pid"

# 1. Tenter d'arrêter via le fichier .pid
if (Test-Path $pidPath) {
    $recordedPid = (Get-Content -Path $pidPath -Raw).Trim()
    if ($recordedPid -match '^\d+$') {
        Write-Host "[*] Arrêt du processus enregistré dans .pid (PID: $recordedPid)..." -ForegroundColor Cyan
        try {
            Stop-Process -Id ([int]$recordedPid) -Force -ErrorAction Stop
            $killed = $true
        } catch {
            # Déjà arrêté
        }
    }
    Remove-Item -Path $pidPath -Force -ErrorAction SilentlyContinue
}

# 2. Vérifier et fermer tout processus écoutant sur le port 3000
$connections = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
if ($connections) {
    foreach ($conn in $connections) {
        $pId = $conn.OwningProcess
        Write-Host "[*] Fermeture du processus actif sur le port 3000 (PID: $pId)..." -ForegroundColor Yellow
        try {
            Stop-Process -Id $pId -Force -ErrorAction SilentlyContinue
            $killed = $true
        } catch {
            # Ignorer si déjà arrêté
        }
    }
}

Write-Host ""
if ($killed) {
    Write-Host "======================================================================" -ForegroundColor Green
    Write-Host "  [SUCCÈS] La plateforme GeoRecherche a été arrêtée avec succès.     " -ForegroundColor Green
    Write-Host "  Le port 3000 est désormais libéré.                                 " -ForegroundColor Green
    Write-Host "======================================================================" -ForegroundColor Green
} else {
    Write-Host "======================================================================" -ForegroundColor Gray
    Write-Host "  [INFO] Aucun processus GeoRecherche actif n'a été détecté.          " -ForegroundColor Gray
    Write-Host "  La plateforme était déjà arrêtée.                                  " -ForegroundColor Gray
    Write-Host "======================================================================" -ForegroundColor Gray
}
Write-Host ""
Start-Sleep -Seconds 2
