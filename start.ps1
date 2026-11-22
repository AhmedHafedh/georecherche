# ======================================================================
#          GEORECHERCHE - DEMARRAGE DE LA PLATEFORME UNIVERSITAIRE
# ======================================================================

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$Host.UI.RawUI.WindowTitle = "GeoRecherche - Démarrage de la plateforme"

Set-Location -Path $PSScriptRoot

Write-Host ""
Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host "         GEORECHERCHE - DÉMARRAGE DE LA PLATEFORME UNIVERSITAIRE      " -ForegroundColor Yellow
Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host ""

# 1. Vérifier si le port 3000 est déjà utilisé
$activeConnection = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
if ($activeConnection) {
    $existingPid = $activeConnection.OwningProcess | Select-Object -First 1
    Write-Host "[INFO] Le port 3000 est déjà actif (PID: $existingPid)." -ForegroundColor Green
    Write-Host "[INFO] GeoRecherche est déjà en cours d'exécution !" -ForegroundColor Green
    Write-Host ""
    Write-Host "Ouverture du navigateur vers : http://localhost:3000" -ForegroundColor Cyan
    Start-Process "http://localhost:3000"
    Write-Host "Pour arrêter l'application, exécutez .\stop.ps1 (ou stop.bat)." -ForegroundColor Yellow
    exit 0
}

# 2. Détecter le gestionnaire de paquets fonctionnel
$pkgManager = $null
$commandArgs = $null

function Test-Executable($cmdName) {
    try {
        $out = & $cmdName --version 2>$null
        return ($LASTEXITCODE -eq 0 -and $out)
    } catch {
        return $false
    }
}

if (Test-Executable "pnpm") {
    $pkgManager = "pnpm"
    $commandArgs = "dev"
} elseif (Test-Executable "npm") {
    $pkgManager = "npm"
    $commandArgs = "run dev"
} elseif (Test-Executable "bun") {
    $pkgManager = "bun"
    $commandArgs = "dev"
} elseif (Test-Executable "npx") {
    $pkgManager = "npx"
    $commandArgs = "next dev"
}

if (-not $pkgManager) {
    Write-Host "[ERREUR] Aucun gestionnaire de paquets (pnpm, npm, bun, npx) fonctionnel n'a été détecté dans le PATH." -ForegroundColor Red
    Write-Host "Veuillez vérifier votre installation de Node.js." -ForegroundColor Red
    exit 1
}

Write-Host "[*] Gestionnaire détecté : $pkgManager $commandArgs" -ForegroundColor Cyan
Write-Host "[*] Lancement du serveur Next.js en arrière-plan..." -ForegroundColor Cyan

# 3. Lancer le processus
$processInfo = New-Object System.Diagnostics.ProcessStartInfo
$processInfo.FileName = "cmd.exe"
$processInfo.Arguments = "/k $pkgManager $commandArgs"
$processInfo.WorkingDirectory = $PSScriptRoot
$processInfo.UseShellExecute = $true
$processInfo.WindowStyle = [System.Diagnostics.ProcessWindowStyle]::Normal
$process = [System.Diagnostics.Process]::Start($processInfo)

# 4. Attente de la liaison au port 3000
Write-Host "[*] Attente de la disponibilité du serveur..." -ForegroundColor Gray
$attempts = 0
$serverReady = $false

while ($attempts -lt 30 -and -not $serverReady) {
    Start-Sleep -Seconds 1
    $attempts++
    $conn = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
    if ($conn) {
        $serverReady = $true
        $serverPid = $conn.OwningProcess | Select-Object -First 1
        Set-Content -Path (Join-Path $PSScriptRoot ".pid") -Value $serverPid
        
        Write-Host ""
        Write-Host "======================================================================" -ForegroundColor Green
        Write-Host "  [SUCCÈS] GeoRecherche est maintenant en ligne !" -ForegroundColor Green
        Write-Host "  PID du processus : $serverPid" -ForegroundColor Yellow
        Write-Host "  URL Locale       : http://localhost:3000" -ForegroundColor Cyan
        Write-Host "  Espace Public    : http://localhost:3000" -ForegroundColor White
        Write-Host "  Version Arabe    : http://localhost:3000/ar" -ForegroundColor White
        Write-Host "  Espace Admin     : http://localhost:3000/dashboard" -ForegroundColor White
        Write-Host ""
        Write-Host "  Pour arrêter l'application : .\stop.ps1 (ou stop.bat)" -ForegroundColor Yellow
        Write-Host "======================================================================" -ForegroundColor Green
        Write-Host ""
        
        Start-Process "http://localhost:3000"
        exit 0
    }
}

Write-Host "[*] Ouverture du navigateur vers http://localhost:3000..." -ForegroundColor Cyan
Start-Process "http://localhost:3000"
