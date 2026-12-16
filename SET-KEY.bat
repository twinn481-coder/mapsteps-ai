@echo off
title MAPSTEPS AI - save API key
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\set-ai-key.ps1" -FromClipboard
echo.
echo ---------------------------------------------------------------
echo Neu bao "Clipboard does not contain an API key": hay copy key
echo (Ctrl+C) o trang OpenAI truoc, roi chay lai file nay.
echo ---------------------------------------------------------------
pause
