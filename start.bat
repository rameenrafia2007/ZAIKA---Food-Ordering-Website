@echo off
cd /d "%~dp0"
if not exist .env (
  copy .env.example .env >nul
  echo A .env file was created. Open it, type your PostgreSQL password in DB_PASSWORD, save it, then run start.bat again.
  notepad .env
  pause
  exit /b
)
if not exist node_modules call npm install
start "" http://localhost:3000
call npm start
pause
