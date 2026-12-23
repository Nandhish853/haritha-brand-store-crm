@echo off
setlocal

echo =====================================================================
echo   STOPPING HARITHA ENTERPRISES CRM SERVICE (PORT 3000)
echo =====================================================================
echo.

powershell -NoProfile -ExecutionPolicy Bypass -Command "$conns = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue; if ($conns) { foreach ($c in $conns) { Write-Host '[INFO] Terminating process PID:' $c.OwningProcess; Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue }; Write-Host '[SUCCESS] Haritha Enterprises CRM server has been stopped.' } else { Write-Host '[INFO] No server process was found running on port 3000.' }"

echo.
pause
