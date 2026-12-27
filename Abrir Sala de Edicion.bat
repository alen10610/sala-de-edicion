@echo off
rem Abre la Sala de Edicion con su icono al lado del reloj (ver abrir-sala.ps1).
start "" /min powershell -NoProfile -STA -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0abrir-sala.ps1"
