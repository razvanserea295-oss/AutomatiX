@echo off
:: ============================================================
::  Promix LC - pune site-ul de taiere laser pe
::  https://laser.automatix.online (o singura data; se poate repeta)
::  Ruleaza pe serverul care ruleaza deja automatix.online.
:: ============================================================

setlocal
cd /d "%~dp0"

title Promix LC - instalare laser.automatix.online

powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass ^
  -File "%~dp0promix-lc-site\deploy\install-windows.ps1"

echo.
echo Apasa o tasta ca sa inchizi.
pause >nul
endlocal
