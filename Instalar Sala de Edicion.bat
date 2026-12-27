@echo off
rem Instalador de la Sala de Edicion: doble clic. Abre la ventana (instalador-visual.ps1).
if not exist "%~dp0instalar.ps1" (
  echo.
  echo Primero descomprimi el ZIP: clic derecho en el archivo, "Extraer todo".
  echo Despues abri este instalador desde la carpeta extraida.
  echo.
  pause
  exit /b 1
)
start "Instalador de la Sala" /min powershell -NoProfile -STA -ExecutionPolicy Bypass -File "%~dp0instalador-visual.ps1"
