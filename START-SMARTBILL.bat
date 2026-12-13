@echo off
title SmartBill Pro Launcher
echo.
echo  =====================================================
echo   SMARTBILL PRO - Shopping Bill Generator System
echo  =====================================================
echo.

REM Step 1: Start MongoDB if not already listening on 27017
netstat -ano | findstr ":27017 " | findstr "LISTENING" >nul 2>&1
if errorlevel 1 (
  echo  [1/3] Starting MongoDB on port 27017...
  if not exist "D:\ShoppingBill\data\db" mkdir "D:\ShoppingBill\data\db"
  start "MongoDB" "D:\ShoppingBill\tools\mongodb\bin\mongod.exe" --dbpath "D:\ShoppingBill\data\db" --port 27017 --logpath "D:\ShoppingBill\data\mongod.log" --logappend
  timeout /t 4 /nobreak > nul
) else (
  echo  [1/3] MongoDB already running on port 27017.
)

REM Step 2: Start Java Spring Boot Backend if not already listening on 8080
netstat -ano | findstr ":8080 " | findstr "LISTENING" >nul 2>&1
if errorlevel 1 (
  echo  [2/3] Starting Spring Boot Backend on port 8080...
  start "SmartBill Backend" cmd /k "set JAVA_HOME=C:\Program Files\Java\jdk-25.0.4.1 && \"C:\Program Files\Java\jdk-25.0.4.1\bin\java.exe\" -jar \"D:\ShoppingBill\smartbill-backend\target\smartbill-backend-1.0.0.jar\""
  echo         Waiting for backend & seeding (12 seconds)...
  timeout /t 12 /nobreak > nul
) else (
  echo  [2/3] Backend already running on port 8080.
)

REM Step 3: Start React Frontend Dev Server
netstat -ano | findstr ":5173 " | findstr "LISTENING" >nul 2>&1
if errorlevel 1 (
  echo  [3/3] Starting React Frontend on port 5173...
  start "SmartBill Frontend" cmd /k "set PATH=D:\ShoppingBill\tools\node;%PATH% && cd /d D:\ShoppingBill\smartbill-frontend && npm run dev"
  timeout /t 4 /nobreak > nul
) else (
  echo  [3/3] Frontend already running on port 5173.
)

echo.
echo  =====================================================
echo   SmartBill Pro is running!
echo.
echo   App URL       : http://localhost:5173
echo   Backend API   : http://localhost:8080/api
echo   MongoDB URI   : mongodb://localhost:27017/smartbill_db
echo.
echo   Default Login Credentials:
echo     Admin       : admin@smartbill.com   / admin123
echo     Cashier     : cashier@smartbill.com / cashier123
echo  =====================================================
echo.
pause
