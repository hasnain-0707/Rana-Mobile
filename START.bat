@echo off
title Rana Mobile - Start
cd /d "%~dp0frontend"
echo ============================================
echo   RANA MOBILE - Website Start ho rahi hai
echo   (Backend ki zaroorat nahi)
echo ============================================
echo.
if not exist "node_modules" (
  echo Packages install ho rahe hain, thoda intezaar...
  call npm install
)
start "Rana Mobile Website" cmd /k "npm run dev"
timeout /t 5 /nobreak >nul
start http://localhost:5173
echo.
echo Website: http://localhost:5173
echo Admin:   http://localhost:5173/admin  (password: rana123)
echo.
echo Band karne ke liye kaala terminal band kar do.
pause
