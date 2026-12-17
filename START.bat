@echo off
title Rana Mobile - Start
cd /d "%~dp0"
echo ============================================
echo   RANA MOBILE - Server Start ho raha hai
echo ============================================
echo.
if not exist "backend\.env" (
  echo [ERROR] backend\.env file nahi mili.
  echo Pehle ready-pack ZIP extract karo, phir START.bat chalao.
  pause
  exit /b 1
)
if not exist "backend\node_modules" (
  echo Backend packages install ho rahe hain...
  cd backend && call npm install && cd ..
)
if not exist "frontend\node_modules" (
  echo Frontend packages install ho rahe hain...
  cd frontend && call npm install && cd ..
)
echo Backend start ho raha hai - port 5000
start "Rana Backend" cmd /k "cd /d %~dp0backend && npm run dev"
timeout /t 3 /nobreak >nul
echo Frontend start ho raha hai - port 5173
start "Rana Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"
timeout /t 5 /nobreak >nul
start http://localhost:5173
echo.
echo Website khul gayi hai: http://localhost:5173
echo Backend check:        http://localhost:5000/api/health
echo.
echo Band karne ke liye dono kaale terminal band kar do.
pause
