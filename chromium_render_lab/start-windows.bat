@echo off
cd /d "%~dp0"
where ffmpeg >nul 2>nul
if errorlevel 1 (
 echo FFmpeg not found. Install with: winget install --id Gyan.FFmpeg -e
 pause
 exit /b 1
)
py -m pip install -r requirements.txt
if errorlevel 1 goto failed
py server.py
:failed
pause
