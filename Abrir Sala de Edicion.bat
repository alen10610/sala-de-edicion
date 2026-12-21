@echo off
rem Abre la Sala de Edicion. Si la Sala pide reiniciarse (cambio de version), vuelve a arrancar sola.
cd /d "%~dp0"
title Sala de Edicion - servidor
set SALA_REINICIABLE=1
call npm run build
start "" http://localhost:4321
:inicio
node server/index.js
if %errorlevel%==3 (
  echo Reiniciando la Sala...
  goto inicio
)
pause
