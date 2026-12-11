@echo off
setlocal
cd /d "%~dp0"
title DKV Creative Studio - Local

echo =============================================
echo   DKV Creative Studio - Windows local runner
echo =============================================
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo ERROR: Node.js tidak ditemukan.
  echo Pasang Node.js LTS terlebih dahulu, lalu tutup dan buka kembali Command Prompt.
  echo Rekomendasi project: Node.js 20.19+.
  pause
  exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
  echo ERROR: npm tidak ditemukan. Pasang Node.js LTS yang menyertakan npm.
  pause
  exit /b 1
)

for /f "delims=" %%V in ('node --version') do echo Node.js terdeteksi: %%V

if not exist "node_modules\vite\bin\vite.js" (
  echo.
  echo Dependensi belum siap. Menjalankan npm ci...
  call npm ci
  if errorlevel 1 (
    echo.
    echo ERROR: instalasi dependensi gagal. Periksa koneksi internet dan versi Node.js.
    pause
    exit /b 1
  )
)

if not exist ".env.local" (
  if exist ".env.example" (
    copy /Y ".env.example" ".env.local" >nul
    echo File .env.local dibuat dari .env.example.
  ) else (
    echo Catatan: .env.local belum ada. Aplikasi dapat dibuka dalam mode setup/preview.
  )
)

findstr /C:"your-project-ref" /C:"your-supabase-publishable-or-anon-key" ".env.local" >nul 2>&1
if not errorlevel 1 (
  echo.
  echo Supabase belum dikonfigurasi. Edit .env.local untuk memakai backend:
  echo   VITE_SUPABASE_URL=https://project-ref-anda.supabase.co
  echo   VITE_SUPABASE_ANON_KEY=publishable-atau-anon-key-anda
  echo Jangan masukkan service_role key ke file ini.
  echo Tanpa Supabase, layar setup/preview akan tampil dan fitur akun tidak berfungsi.
)

echo.
echo Menjalankan Vite. Buka http://localhost:5173 di browser.
echo Tekan Ctrl+C di jendela ini untuk menghentikan server.
echo.
call npm run dev -- --host 0.0.0.0
set "APP_EXIT=%ERRORLEVEL%"
if not "%APP_EXIT%"=="0" (
  echo.
  echo Server berhenti dengan kode %APP_EXIT%. Periksa pesan error di atas.
  pause
)
exit /b %APP_EXIT%
