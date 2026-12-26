@echo off
title DisasterSafe Launcher

cd /d "%~dp0"

echo Starting DisasterSafe Backend...
start "DisasterSafe Backend" cmd /k "call venv\Scripts\activate.bat && python backend\app.py"

timeout /t 3 /nobreak >nul

echo Starting DisasterSafe Frontend...
start "DisasterSafe Frontend" cmd /k "python -m http.server 5500 --directory frontend"

timeout /t 3 /nobreak >nul

start http://127.0.0.1:5500/index.html

exit
