$ErrorActionPreference='Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
node scripts/start.mjs
if($LASTEXITCODE -ne 0){throw 'KitRelay startup failed.'}