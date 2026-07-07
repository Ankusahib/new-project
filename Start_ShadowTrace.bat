@echo off
title ShadowTrace Platform
color 0A

echo.
echo  =============================================
echo   ShadowTrace - Dark Web Intelligence Platform
echo  =============================================
echo.

set PYTHON=C:\Users\hp\AppData\Local\Python\bin\python3.exe

echo [1/3] Backend environment check...
cd /d "%~dp0backend"
:: Stopped running seed_data.py to prevent fake data injection
echo.

:: Start FastAPI backend
echo [2/3] Starting FastAPI backend on port 8000...
start "ShadowTrace Backend" cmd /k "cd /d %~dp0backend && %PYTHON% -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload"
timeout /t 3 /nobreak >nul

:: Start Vite frontend
echo [3/3] Starting React frontend on port 5173...
start "ShadowTrace Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"
timeout /t 4 /nobreak >nul

echo.
echo  ✅ ShadowTrace is running!
echo  ─────────────────────────────────────────────
echo  Frontend : http://localhost:5173
echo  Backend  : http://localhost:8000
echo  API Docs : http://localhost:8000/docs
echo  ─────────────────────────────────────────────
echo  Demo Login:
echo    Email    : analyst@shadowtrace.io
echo    Password : shadow2024
echo  ─────────────────────────────────────────────
echo.

start http://localhost:5173
pause
