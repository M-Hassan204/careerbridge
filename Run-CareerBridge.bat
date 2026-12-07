@echo off
title Career Bridge Launcher

set "PROJECT=%~dp0"
set "PROJECT=%PROJECT:~0,-1%"

start "Career Bridge API" powershell.exe -NoExit -Command "Set-Location '%PROJECT%'; dotnet run --project backend/CareerBridge.Api --launch-profile http"

start "Career Bridge Frontend" powershell.exe -NoExit -Command "Set-Location '%PROJECT%'; npm.cmd run dev --prefix frontend"

echo.
echo Career Bridge is starting...
echo Open http://localhost:5173 in your browser.
pause
