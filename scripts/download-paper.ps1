# Windows PowerShell equivalent of download-paper.sh.
# Same honesty note as the shell script: the exact PaperMC API response
# shape here is best-effort from documentation, not verified by actually
# running it (this was written in a sandbox that could not reach
# papermc.io). If it errors out, download manually from
# https://papermc.io/downloads/paper and save the file as server\paper.jar
# - that always works and only takes a minute.
#
# Usage:
#   powershell -ExecutionPolicy Bypass -File scripts\download-paper.ps1 26.3

param(
    [string]$McVersion = "26.3"
)

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ServerDir = Join-Path $ScriptDir "..\server"
$OutFile = Join-Path $ServerDir "paper.jar"

Write-Host "Looking up the latest Paper build for Minecraft $McVersion..."

try {
    $builds = Invoke-RestMethod -Uri "https://fill.papermc.io/v3/projects/paper/versions/$McVersion/builds"
    $latest = $builds[-1]
    $downloadEntry = $latest.downloads.PSObject.Properties |
        Where-Object { $_.Name -match "server|application" } |
        Select-Object -First 1
    if (-not $downloadEntry) {
        $downloadEntry = $latest.downloads.PSObject.Properties | Select-Object -First 1
    }
    $url = $downloadEntry.Value.url

    if (-not $url) {
        throw "No download URL found in API response."
    }

    Write-Host "Downloading: $url"
    New-Item -ItemType Directory -Force -Path $ServerDir | Out-Null
    Invoke-WebRequest -Uri $url -OutFile $OutFile
    Write-Host "Saved to $OutFile"
    Write-Host "Next: run start.bat from the project root."
}
catch {
    Write-Host "Automatic download failed: $_"
    Write-Host "FALLBACK (always works):"
    Write-Host "  1. Open https://papermc.io/downloads/paper in your browser."
    Write-Host "  2. Select Minecraft version $McVersion."
    Write-Host "  3. Click Download, save the file as: $OutFile"
}
