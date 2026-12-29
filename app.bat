@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist node_modules call npm.cmd install
if errorlevel 1 goto end
call npm.cmd run app
:end
if errorlevel 1 pause
