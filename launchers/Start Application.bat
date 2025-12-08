@echo off
setlocal

REM Start backend server in background
start "Backend" /min cmd /c "cd /d "%~dp0app\backend" && npm start"

REM Start frontend in background
start "Frontend" /min cmd /c "cd /d "%~dp0app\frontend" && npm start"

REM Start tray app (Electron) in background
start "TrayApp" /min cmd /c "cd /d "%~dp0tray-app" && npx electron ."

REM Wait a few seconds for servers to start
ping 127.0.0.1 -n 6 > nul

REM Open browser to frontend
start "" "http://localhost:3000"

exit /b 0
