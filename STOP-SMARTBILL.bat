@echo off
title SmartBill Pro - Stop All Services
echo Stopping SmartBill Pro services...

REM Kill the Spring Boot Java process
taskkill /FI "WINDOWTITLE eq SmartBill Backend*" /F >nul 2>&1

REM Kill the Vite dev server
taskkill /FI "WINDOWTITLE eq SmartBill Frontend*" /F >nul 2>&1

REM Kill MongoDB
taskkill /IM mongod.exe /F >nul 2>&1

echo All SmartBill Pro services have been stopped.
pause
