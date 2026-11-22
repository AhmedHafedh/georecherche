<#
.SYNOPSIS
    Script de lancement de la plateforme GeoRecherche (Next.js 15).
.DESCRIPTION
    Vérifie Node.js / pnpm, installe les dépendances si nécessaire,
    lance le serveur en mode développement (par défaut) ou production,
    attend que l'application réponde en HTTP, puis ouvre le navigateur.
.EXAMPLE
    .\lancer.ps1
    .\lancer.ps1 -Mode prod
    .\lancer.ps1 -Mode dev -Port 3001 -NoBrowser
#>
param(
    [ValidateSet("dev", "prod")]
    [string]$Mode = "dev",

    [int]$Port = 3000,

    [switch]$NoBrowser
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$Host.UI.RawUI.WindowTitle = "GeoRecherche - Lancement ($Mode)"

Set-Location -Path $PSScriptRoot
$appUrl = "http://localhost:$Port"
$pidFile = Join-Path $PSScriptRoot ".pid"

Write-Host ""
Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host "         GEORECHERCHE - LANCEMENT DE LA PLATEFORME ($($Mode.ToUpper()))" -ForegroundColor Yellow
Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host ""

# 1. Vérifier si le port est déjà utilisé
$existingConn = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
if ($existingConn) {
    $existingPid = $existingConn.OwningProcess | Select-Object -First 1
    Write-Host "[INFO] L'application écoute déjà sur le port $Port (PID: $existingPid)." -ForegroundColor Green
    Write-Host "       URL : $appUrl" -ForegroundColor Cyan
    if (-not $NoBrowser) {
        Start-Process $appUrl
    }
    Write-Host "       Pour arrêter le serveur : .\stop.ps1 ou stop.bat" -ForegroundColor Yellow
    exit 0
}

# 2. Vérifier Node.js et détecter le gestionnaire de paquets
function Test-Cmd($name) {
    return $null -ne (Get-Command $name -ErrorAction SilentlyContinue)
}

if (-not (Test-Cmd "node")) {
    Write-Host "[ERREUR] Node.js n'est pas installé ou absent du PATH." -ForegroundColor Red
    exit 1
}

$pkg = if (Test-Cmd "pnpm") { "pnpm" } elseif (Test-Cmd "npm") { "npm" } else { $null }
if (-not $pkg) {
    Write-Host "[ERREUR] Aucun gestionnaire de paquets (pnpm ou npm) détecté." -ForegroundColor Red
    exit 1
}

Write-Host "[*] Node.js : $(node -v) | Gestionnaire : $pkg | Mode : $Mode | Port : $Port" -ForegroundColor Cyan

# 3. Installer les dépendances si node_modules est absent
if (-not (Test-Path (Join-Path $PSScriptRoot "node_modules"))) {
    Write-Host "[*] Dossier node_modules absent — installation des dépendances..." -ForegroundColor Yellow
    & $pkg install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[ERREUR] Échec de l'installation des dépendances." -ForegroundColor Red
        exit 1
    }
}

# 4. Vérifier / construire le build en mode production
if ($Mode -eq "prod") {
    $buildId = Join-Path $PSScriptRoot ".next\BUILD_ID"
    if (-not (Test-Path $buildId)) {
        Write-Host "[*] Build de production absent — compilation en cours..." -ForegroundColor Yellow
        if ($pkg -eq "pnpm") { & pnpm build } else { & npm run build }
        if ($LASTEXITCODE -ne 0) {
            Write-Host "[ERREUR] Échec du build de production." -ForegroundColor Red
            exit 1
        }
    }
    $runCmd = if ($pkg -eq "pnpm") { "pnpm start -p $Port" } else { "npm run start -- -p $Port" }
} else {
    $runCmd = if ($pkg -eq "pnpm") { "pnpm dev -p $Port" } else { "npm run dev -- -p $Port" }
}

# 5. Lancer le serveur Next.js dans une fenêtre dédiée
Write-Host "[*] Démarrage : $runCmd" -ForegroundColor Cyan
$psi = New-Object System.Diagnostics.ProcessStartInfo
$psi.FileName = "cmd.exe"
$psi.Arguments = "/k title GeoRecherche Server ($Mode) && $runCmd"
$psi.WorkingDirectory = $PSScriptRoot
$psi.UseShellExecute = $true
$psi.WindowStyle = [System.Diagnostics.ProcessWindowStyle]::Normal
[void][System.Diagnostics.Process]::Start($psi)

# 6. Attendre que le serveur écoute sur le port
Write-Host "[*] Attente de la disponibilité sur $appUrl..." -ForegroundColor Gray
$ready = $false
for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Seconds 1
    $conn = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
    if ($conn) {
        $serverPid = $conn.OwningProcess | Select-Object -First 1
        Set-Content -Path $pidFile -Value $serverPid -NoNewline
        $ready = $true
        break
    }
}

Write-Host ""
if ($ready) {
    Write-Host "======================================================================" -ForegroundColor Green
    Write-Host "  [SUCCÈS] GeoRecherche est en ligne !" -ForegroundColor Green
    Write-Host "  Mode           : $Mode" -ForegroundColor White
    Write-Host "  Site (FR)      : $appUrl" -ForegroundColor Cyan
    Write-Host "  Site (AR RTL)  : $appUrl/ar" -ForegroundColor Cyan
    Write-Host "  Connexion      : $appUrl/login" -ForegroundColor White
    Write-Host "  Console Admin  : $appUrl/dashboard" -ForegroundColor White
    Write-Host ""
    Write-Host "  Pour arrêter   : .\stop.ps1 ou stop.bat" -ForegroundColor Yellow
    Write-Host "======================================================================" -ForegroundColor Green
} else {
    Write-Host "[AVERTISSEMENT] Le serveur démarre encore. Vérifiez la fenêtre du serveur." -ForegroundColor Yellow
}

if (-not $NoBrowser) {
    Start-Process $appUrl
}
