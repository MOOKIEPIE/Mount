$ErrorActionPreference = 'Stop'

Write-Host 'Mount Windows installer build' -ForegroundColor Red
Write-Host 'Checking prerequisites...'

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    throw 'Node.js 22+ is required. Install it from https://nodejs.org/ and reopen PowerShell.'
}
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    throw 'npm was not found. Reinstall Node.js 22+ with npm enabled.'
}
if (-not (Get-Command cargo -ErrorAction SilentlyContinue)) {
    throw 'Rust stable is required. Install it from https://rustup.rs/ and reopen PowerShell.'
}

Write-Host 'Installing packages...'
npm install
if ($LASTEXITCODE -ne 0) { throw 'npm install failed.' }

Write-Host 'Running tests...'
npm test
if ($LASTEXITCODE -ne 0) { throw 'Mount tests failed. Installer build stopped.' }

Write-Host 'Building Mount installer...'
npm run tauri:build
if ($LASTEXITCODE -ne 0) { throw 'Tauri build failed. See the compiler output above.' }

$installer = Join-Path $PSScriptRoot 'src-tauri\target\release\bundle\nsis'
Write-Host "`nBuild complete. Installer files are in: $installer" -ForegroundColor Green
Get-ChildItem $installer -Filter '*.exe' | Select-Object FullName, Length
