@echo off
rem Instalador de la Sala de Edicion: doble clic. Ver instalar.ps1.
if not exist "%~dp0instalar.ps1" (
  echo.
  echo Primero descomprimi el ZIP: clic derecho en el archivo, "Extraer todo".
  echo Despues abri este instalador desde la carpeta extraida.
  echo.
  pause
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0instalar.ps1"
