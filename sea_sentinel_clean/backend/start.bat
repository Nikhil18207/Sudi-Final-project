@echo off
echo ============================================
echo   Sea Sentinel Backend  (FastAPI + WS)
echo   ws://localhost:8080/ws
echo ============================================
echo.
cd /d "%~dp0"
call venv\Scripts\activate
echo Starting backend on http://localhost:8080 ...
echo.
python app.py
pause
