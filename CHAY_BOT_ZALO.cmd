@echo off
chcp 65001 >nul
setlocal EnableExtensions
title Bot Nova AI - Zalo Bot API Chinh Thuc (NovaPop V4.0)

echo ===================================================================
echo   BOT NOVA AI - TICH HOP ZALO BOT API CHINH THUC (NOVAPOP V4.0)
echo   getUpdates + sendMessage + SQLite ERP/CRM + Phan quyen RBAC
echo ===================================================================
echo.

cd /d "%~dp0"

REM === 1. Tu dong kiem tra & xu ly loi duong dan Node.js tai D:\T3 ===
set "NODE_BIN="
if exist "D:\T3\node.exe" (
  set "PATH=D:\T3;%PATH%"
  set "NODE_BIN=D:\T3\node.exe"
) else (
  where.exe node.exe >nul 2>&1
  if not errorlevel 1 (
    for /f "delims=" %%i in ('where.exe node.exe') do if not defined NODE_BIN set "NODE_BIN=%%i"
  ) else if exist "C:\Program Files\nodejs\node.exe" (
    set "PATH=C:\Program Files\nodejs;%PATH%"
    set "NODE_BIN=C:\Program Files\nodejs\node.exe"
  )
)

if not defined NODE_BIN (
  echo [LOI] Khong tim thay Node.js tren may (da kiem tra D:\T3, PATH va Program Files).
  echo [i] Vui long cai Node.js v22+ hoac kiem tra lai thu muc D:\T3.
  pause
  exit /b 1
)

echo [OK] Node.js: %NODE_BIN%
"%NODE_BIN%" --version

REM Kiem tra ho tro node:sqlite
"%NODE_BIN%" -e "import('node:sqlite').then(()=>process.exit(0)).catch(()=>process.exit(1))" >nul 2>&1
if errorlevel 1 (
  echo [LOI] Phien ban Node.js hien tai khong ho tro node:sqlite. Can Node.js v22.5+ (D:\T3 dang la v26).
  pause
  exit /b 1
)

REM === 2. Kiem tra tep .env & Bot Token (KHONG in Token ra man hinh) ===
if not exist "%~dp0.env" (
  if exist "%~dp0.env.example" (
    copy "%~dp0.env.example" "%~dp0.env" >nul
    echo [+] Da tu dong tao tep .env tu .env.example.
  )
)

"%NODE_BIN%" -e "import { loadEnvFile } from './backend/env.js'; loadEnvFile(); process.exit((process.env.ZALO_BOT_TOKEN || '').trim() ? 0 : 2);"
if errorlevel 2 (
  echo.
  echo [!] CHUA NHAP BOT TOKEN ZALO TRONG TEP .env!
  echo     1. Mo tep: %~dp0.env
  echo     2. Dan Bot Token lay tu Zalo Bot Creator vao dong: ZALO_BOT_TOKEN=...
  echo     3. Luu tep .env roi chay lai CHAY_BOT_ZALO.cmd.
  echo.
  set /p OPEN_ENV="Ban co muon mo tep .env bang Notepad ngay bay gio khong? (Y/N): "
  if /I "%OPEN_ENV%"=="Y" start "" notepad "%~dp0.env"
  pause
  exit /b 1
)

echo.
echo [+] Dang khoi dong Bot Nova AI (ket noi Zalo Bot API)...
echo [i] Giu cua so nay mo de Bot tu dong tra loi tin nhan Zalo. Nhan Ctrl+C de dung.
echo.
"%NODE_BIN%" zalo_bot.mjs
echo.
pause
endlocal
