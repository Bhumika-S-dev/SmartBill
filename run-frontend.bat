@echo off
setlocal
set "ROOT=%~dp0"
set "FRONTEND=%ROOT%smartbill-frontend"
set "NPM=%ROOT%tools\node\npm.cmd"
set "PATH=%ROOT%tools\node;%PATH%"

call :IsPortOpen 5173
if not errorlevel 1 (
    echo SmartBill frontend is already running at http://localhost:5173.
    exit /b 0
)

if not exist "%NPM%" (
    echo ERROR: npm was not found at "%NPM%".
    exit /b 1
)
if not exist "%FRONTEND%\package.json" (
    echo ERROR: Frontend project was not found at "%FRONTEND%".
    exit /b 1
)

if not exist "%FRONTEND%\node_modules" (
    echo Installing frontend dependencies from package-lock.json...
    pushd "%FRONTEND%"
    call "%NPM%" ci
    if errorlevel 1 (
        popd
        echo ERROR: Frontend dependency installation failed.
        exit /b 1
    )
    popd
)

echo Starting SmartBill frontend on port 5173...
pushd "%FRONTEND%"
call "%NPM%" run dev -- --host localhost
set "EXIT_CODE=%errorlevel%"
popd
exit /b %EXIT_CODE%

:IsPortOpen
powershell -NoProfile -Command "if (Get-NetTCPConnection -State Listen -LocalPort %1 -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }" >nul 2>&1
exit /b %errorlevel%
