@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 24 first & pause & exit /b 1)
if not exist node_modules (call npm ci || (pause & exit /b 1))
echo Open http://127.0.0.1:3000 after the server starts
echo For staff see .data\initial-logins.json
call npm start
pause
