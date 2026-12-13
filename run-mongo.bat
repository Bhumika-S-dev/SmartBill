@echo off
setlocal
set "ROOT=%~dp0"
set "MONGOD=%ROOT%tools\mongodb\bin\mongod.exe"
set "DB_DIR=%ROOT%data\db"

if not exist "%MONGOD%" (
    echo ERROR: MongoDB was not found at "%MONGOD%".
    exit /b 1
)

if not exist "%DB_DIR%" mkdir "%DB_DIR%"

call :IsPortOpen 27017
if not errorlevel 1 (
    echo MongoDB is already running on port 27017.
    exit /b 0
)

echo Starting MongoDB on port 27017...
start "SmartBill MongoDB" "%MONGOD%" --dbpath "%DB_DIR%" --port 27017 --logpath "%ROOT%data\mongod.log" --logappend

for /l %%i in (1,1,30) do (
    call :IsPortOpen 27017
    if not errorlevel 1 (
        echo MongoDB is ready on port 27017.
        exit /b 0
    )
    timeout /t 1 /nobreak >nul
)

echo ERROR: MongoDB did not become ready. Check "%ROOT%data\mongod.log".
exit /b 1

:IsPortOpen
powershell -NoProfile -Command "if (Get-NetTCPConnection -State Listen -LocalPort %1 -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }" >nul 2>&1
exit /b %errorlevel%
