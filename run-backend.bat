@echo off
setlocal
set "ROOT=%~dp0"
set "BACKEND=%ROOT%smartbill-backend"
set "JAR=%BACKEND%\target\smartbill-backend-1.0.0.jar"
set "MAVEN=%ROOT%tools\maven\bin\mvn.cmd"
set "JAVA_EXE="

call :IsPortOpen 8080
if not errorlevel 1 (
    echo SmartBill backend is already running at http://localhost:8080.
    exit /b 0
)

if not defined JAVA_HOME if exist "C:\Program Files\Java\jdk-25.0.4.1\bin\java.exe" set "JAVA_HOME=C:\Program Files\Java\jdk-25.0.4.1"
if defined JAVA_HOME (
    if exist "%JAVA_HOME%\bin\java.exe" (
        set "JAVA_EXE=%JAVA_HOME%\bin\java.exe"
    ) else (
        set "JAVA_HOME="
    )
)
if not defined JAVA_EXE (
    for /f "delims=" %%J in ('where java 2^>nul') do if not defined JAVA_EXE set "JAVA_EXE=%%J"
)
if not defined JAVA_EXE (
    echo ERROR: Java was not found. Set JAVA_HOME to a JDK or add java.exe to PATH.
    exit /b 1
)

powershell -NoProfile -Command "$jar = Get-Item -LiteralPath '%JAR%' -ErrorAction SilentlyContinue; $inputs = @(Get-Item -LiteralPath '%BACKEND%\pom.xml' -ErrorAction SilentlyContinue) + @(Get-ChildItem -LiteralPath '%BACKEND%\src\main' -Recurse -File -ErrorAction SilentlyContinue | Where-Object { $_.Extension -in '.java','.properties' }); $latest = $inputs | Sort-Object LastWriteTimeUtc -Descending | Select-Object -First 1; if ($null -eq $jar -or $null -eq $latest -or $latest.LastWriteTimeUtc -gt $jar.LastWriteTimeUtc) { exit 1 }" >nul 2>&1
if errorlevel 1 (
    if not exist "%MAVEN%" (
        echo ERROR: The backend JAR is missing or out of date, and Maven was not found at "%MAVEN%".
        exit /b 1
    )
    echo Building the latest backend sources...
    call "%MAVEN%" -f "%BACKEND%\pom.xml" -DskipTests package
    if errorlevel 1 (
        echo ERROR: Backend build failed. Review the Maven output above.
        exit /b 1
    )
)

call "%ROOT%run-mongo.bat"
if errorlevel 1 exit /b 1

if not exist "%JAR%" (
    echo ERROR: Backend JAR was not created at "%JAR%".
    exit /b 1
)

echo Starting SmartBill backend on port 8080...
"%JAVA_EXE%" -jar "%JAR%"
exit /b %errorlevel%

:IsPortOpen
powershell -NoProfile -Command "if (Get-NetTCPConnection -State Listen -LocalPort %1 -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }" >nul 2>&1
exit /b %errorlevel%
