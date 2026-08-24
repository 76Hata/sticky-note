#Requires -Version 5.1
<#
.SYNOPSIS
  Move previous version artifacts from release/ into release/OLD/.
#>
$ErrorActionPreference = 'Stop'
$Root = Resolve-Path (Join-Path $PSScriptRoot '..')
Set-Location $Root

$package = Get-Content (Join-Path $Root 'package.json') -Raw | ConvertFrom-Json
$version = [string]$package.version
if (-not $version) {
  Write-Error 'package.json version is missing.'
}

$release = Join-Path $Root 'release'
if (-not (Test-Path $release)) {
  Write-Host 'No release folder yet. Skip archive.'
  exit 0
}

$old = Join-Path $release 'OLD'
New-Item -ItemType Directory -Force -Path $old | Out-Null

$patterns = @(
  'StickyNote-Portable-*.exe',
  'StickyNote-Setup-*.exe',
  'StickyNote-Setup-*.exe.blockmap',
  'StickyNote-*-mac.*',
  'StickyNote-*.AppImage'
)

$moved = 0
foreach ($pattern in $patterns) {
  Get-ChildItem -Path $release -File -Filter $pattern -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -notlike "*$version*" } |
    ForEach-Object {
      $destination = Join-Path $old $_.Name
      if (Test-Path $destination) {
        Remove-Item -Force -- $destination
      }
      Move-Item -LiteralPath $_.FullName -Destination $destination
      Write-Host "Archived $($_.Name) -> release/OLD/"
      $moved += 1
    }
}

if ($moved -eq 0) {
  Write-Host "No older release artifacts to archive (current version $version)."
} else {
  Write-Host "Archived $moved file(s) into release/OLD/."
}
