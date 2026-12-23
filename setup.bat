@echo off
setlocal enabledelayedexpansion

echo =====================================================================
echo   BRAND STORE CRM - SECURE ONBOARDING SETUP WIZARD
echo =====================================================================
echo.

where node >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Node.js is required to run setup.
    pause
    exit /b 1
)

if not exist ".env" (
    echo [INFO] Generating .env configuration...
    copy ".env.example" ".env" >nul
)

echo [INFO] Ensuring database schema is up-to-date...
call npx prisma generate >nul 2>&1
call npx prisma db push >nul 2>&1

echo.
echo Choose an option for administrator setup:
echo.
echo   [1] Interactive CLI Admin Setup (Create admin credentials here)
echo   [2] Web Setup Wizard (Launch browser to http://localhost:3000/setup)
echo.
set /p SETUP_CHOICE="Enter choice [1 or 2, default: 2]: "

if "%SETUP_CHOICE%"=="1" (
    echo.
    echo -------------------------------------------------------------
    echo   ADMINISTRATOR ACCOUNT PROVISIONING
    echo -------------------------------------------------------------
    set /p ADMIN_NAME="Enter Administrator Full Name: "
    set /p ADMIN_USER="Enter Admin Username: "
    set /p ADMIN_EMAIL="Enter Admin Email: "
    set /p ADMIN_PASS="Enter Admin Password (min 8 chars): "

    node -e "const { PrismaClient } = require('@prisma/client'); const bcrypt = require('bcryptjs'); const prisma = new PrismaClient(); async function main() { const hash = await bcrypt.hash('%ADMIN_PASS%', 10); const u = await prisma.user.upsert({ where: { username: '%ADMIN_USER%'.toLowerCase().trim() }, update: { passwordHash: hash }, create: { name: '%ADMIN_NAME%', username: '%ADMIN_USER%'.toLowerCase().trim(), email: '%ADMIN_EMAIL%'.toLowerCase().trim(), passwordHash: hash, role: 'ADMIN', isActive: true } }); console.log('\n[SUCCESS] Master Admin ' + u.name + ' (@' + u.username + ') configured successfully!'); } main().catch(console.error).finally(() => prisma.$disconnect());"

    echo.
    echo Admin account ready! You can now start the server with start.bat.
) else (
    echo.
    echo Starting temporary web server for setup wizard...
    start http://localhost:3000/setup
    call npm run dev
)

pause
