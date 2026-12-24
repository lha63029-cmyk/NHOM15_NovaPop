@echo off
chcp 65001 >nul
setlocal EnableExtensions
title NovaPop V4.0 Enterprise Ultimate - May chu cuc bo SQLite

echo ===================================================================
echo   NOVAPOP V4.0 ENTERPRISE ULTIMATE (NHOM 15 - CNTT 18-03)
echo   Van phong AI 3D · ERP · CRM · HRM · 8 AI Agents · SQLite · n8n
echo ===================================================================
echo.

cd /d "%~dp0"

REM Tu dong bo sung duong dan Node.js neu chua co trong PATH Windows
where.exe node.exe >nul 2>&1
if errorlevel 1 (
  if exist "D:\T3\node.exe" (
    set "PATH=D:\T3;%PATH%"
  ) else if exist "C:\Program Files\nodejs\node.exe" (
    set "PATH=C:\Program Files\nodejs;%PATH%"
  )
)

where.exe node.exe >nul 2>&1
if errorlevel 1 (
  echo [!] Khong tim thay Node.js tren may nay.
  echo [+] Dang mo truc tiep ban chay doc lap NovaPop.html...
  if exist "%~dp0NovaPop.html" (
    start "" "%~dp0NovaPop.html"
  ) else (
    echo [LOI] Khong tim thay tep NovaPop.html!
    pause
  )
  exit /b 0
)

REM Kiem tra neu cong 3015 da chay san thi mo trinh duyet ngay
netstat -ano | findstr /R /C:":3015 .*LISTENING" >nul 2>&1
if not errorlevel 1 (
  echo [OK] May chu NovaPop dang chay san tai http://localhost:3015
  start "" "http://localhost:3015"
  timeout /t 2 >nul
  exit /b 0
)

echo [+] Dang khoi dong may chu cuc bo tai http://localhost:3015 ...
echo [i] Giu cua so nay mo trong khi trinh chieu. Nhan Ctrl+C de dung.
echo.
start "" /b cmd /c "timeout /t 1 /nobreak >nul & start "" "http://localhost:3015""
node server.mjs
pause
endlocal
