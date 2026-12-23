@echo off
setlocal enabledelayedexpansion

echo =====================================================================
echo   STARTING HARITHA ENTERPRISES VISITOR MANAGEMENT CRM
echo =====================================================================
echo.

where node >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Node.js is not found. Please install Node.js (v18+).
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo [WARNING] node_modules not found. Running npm install...
    call npm install
)

if not exist ".env" (
    echo [INFO] Generating .env configuration from .env.example...
    copy ".env.example" ".env" >nul
)

echo [INFO] Verifying Prisma Client generation...
call npx prisma generate >nul 2>&1

echo.
echo =====================================================================
echo   HARITHA ENTERPRISES CRM RUNNING AT:
echo   - Main Application Portal  : http://localhost:3000
echo   - Public WhatsApp Form     : http://localhost:3000/visitor-form
echo   - Salesperson Login        : http://localhost:3000/salesperson/login
echo   - Admin Secure Login       : http://localhost:3000/login
echo   - Branches: Whitefield / Battarahalli / Basavanagudi
echo =====================================================================
echo.
echo Opening default web browser...
start http://localhost:3000

echo Press Ctrl+C in this terminal window to stop the server at any time.
echo Alternatively, run stop.bat to terminate port 3000.
echo.

call npm run dev

