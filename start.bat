@echo off
echo ================================
echo   PokerApp - Iniciando servidor
echo ================================

cd /d "%~dp0server"
call npm install
start "Poker Server" cmd /k "npm run dev"

timeout /t 3

cd /d "%~dp0client"
call npm install
start "Poker Client" cmd /k "npm run dev"

echo.
echo ================================
echo  Servidor: http://localhost:3001
echo  Cliente:  http://localhost:5173
echo ================================
echo Abre http://localhost:5173 en tu navegador
pause
