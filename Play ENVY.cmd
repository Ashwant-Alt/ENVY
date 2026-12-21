@echo off
setlocal
title ENVY - Willowbank Valley
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo ENVY requires Node.js 22 or newer for local play.
  echo See README.md for details.
  pause
  exit /b 1
)
node.exe tools\serve.mjs --play
if errorlevel 1 pause
