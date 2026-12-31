@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 22 and then reopen this file.
  pause
  exit /b 1
)
if not exist node_modules\.bin\vite.cmd (
  call npm ci
  if errorlevel 1 goto failed
)
echo Opening SpendSense at http://localhost:5173 with project spendsense-bb10a.
echo Close any previous SpendSense server first. Keep this window open.
call npm run local
if errorlevel 1 goto failed
exit /b 0
:failed
echo Check the message above. If port 5173 is busy stop the previous server with Ctrl+C.
pause
exit /b 1
