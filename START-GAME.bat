@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Math Fight - GIU CUA SO NAY MO
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  May nay chua cai Node.js. Dang mo trang tai... Cai ban "LTS" roi bam lai file nay.
  start https://nodejs.org/en/download
  pause
  exit /b
)
echo.
echo  Dang khoi dong Math Fight... (dong cua so nay la tro choi se tat)
echo  Neu Windows hoi Firewall, bam "Allow access".
echo.
start "" /min cmd /c "timeout /t 3 >nul & start http://localhost:3000/tv"
node server.js
echo.
echo  May chu da dung. Neu thay loi o tren, chup lai gui cho Claude.
pause
