@echo off
cd /d "%~dp0"
set "TEMP=%CD%\.cache"
set "TMP=%TEMP%"
node scripts\start.mjs
if errorlevel 1 (
  echo Check the local installation and logs.
  pause
  exit /b 1
)
echo Keep the local services running while using KitRelay.
pause