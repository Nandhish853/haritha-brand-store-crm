@echo off
setlocal enabledelayedexpansion

echo =====================================================================
echo   BRAND STORE VISITOR MANAGEMENT SYSTEM - WINDOWS INSTALLER
echo =====================================================================
echo.

:: 1. Check Node.js
where node >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Node.js is not installed or not found in system PATH.
    echo Please download and install Node.js 18 or higher from: https://nodejs.org/
    echo After installing, restart your command prompt and run install.bat again.
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('node -v') do set NODE_VERSION=%%i
echo [INFO] Detected Node.js: %NODE_VERSION%

:: 2. Check NPM
where npm >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] npm is not installed or not in PATH.
    pause
    exit /b 1
)

:: 3. Configure .env file
if not exist ".env" (
    echo [INFO] Creating .env from .env.example...
    copy ".env.example" ".env" >nul
    echo [INFO] .env file created with local SQLite configuration.
) else (
    echo [INFO] Existing .env configuration detected.
)

:: 4. Install npm dependencies
echo.
echo [INFO] Installing required npm packages...
call npm install
if %ERRORLEVEL% neq 0 (
    echo [ERROR] npm install encountered errors.
    pause
    exit /b 1
)

:: 5. Initialize Prisma Client & SQLite Database
echo.
echo [INFO] Generating Prisma client and synchronizing database schema...
call npx prisma generate
call npx prisma db push
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Database synchronization failed.
    pause
    exit /b 1
)

:: 6. Seed default retail stores and initial sample dataset
echo.
echo [INFO] Populating store branches (Whitefield, Battarahalli, Basavanagudi) and sample data...
call node scripts/seed.js

echo.
echo =====================================================================
echo   INSTALLATION COMPLETED SUCCESSFULLY!
echo =====================================================================
echo.
echo You can now run:
echo   - setup.bat  : To configure your master administrator account
echo   - start.bat  : To launch the application on http://localhost:3000
echo.
pause
