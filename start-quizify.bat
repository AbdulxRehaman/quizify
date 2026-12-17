@echo off
title Quizify Launcher (MERN Stack)
cd /d "%~dp0"

echo ==============================================
echo   Quizify - Starting Server and Frontend
echo ==============================================
echo.
echo Note: MongoDB must be running on 127.0.0.1:27017
echo       or configured via MONGO_URI in server\.env
echo.

node start.js --open

if %ERRORLEVEL% NEQ 0 (
  echo.
  echo Quizify could not start ^(exit code %ERRORLEVEL%^).
  echo Check the [SERVER] / [DB ERROR] messages above.
  pause
)
