@echo off
cd /d "%~dp0"
call npm run build
start "" http://localhost:4321
npm run servidor
