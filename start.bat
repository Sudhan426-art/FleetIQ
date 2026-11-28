@echo off
title FleetIQ Launcher
cd /d "%~dp0"

echo ======================================================
echo   FleetIQ - Starting AI Service & Web Application...
echo ======================================================

if not exist "backend\FleetIQ.API\bin\Debug\net10.0\FleetIQ.API.exe" (
    echo Building ASP.NET Core backend...
    dotnet build "backend\FleetIQ.API\FleetIQ.API.csproj"
)

echo [1/3] Starting Python AI/ML Service on port 8000...
start "FleetIQ AI Service" /min /D "%~dp0ai-service" "%~dp0ai-service\.venv\Scripts\python.exe" -m uvicorn main:app --host 127.0.0.1 --port 8000

echo [2/3] Starting FleetIQ Web + API Server on port 5050...
start "FleetIQ Web Server" /min /D "%~dp0backend\FleetIQ.API" "%~dp0backend\FleetIQ.API\bin\Debug\net10.0\FleetIQ.API.exe" --environment Development --urls http://127.0.0.1:5050

echo [3/3] Waiting for FleetIQ Web Server to be ready...
powershell -NoProfile -Command "for ($i=0; $i -lt 30; $i++) { try { Invoke-WebRequest -Uri 'http://127.0.0.1:5050' -UseBasicParsing -TimeoutSec 1 | Out-Null; exit 0 } catch { Start-Sleep -Seconds 1 } }; exit 1"

if %errorlevel% neq 0 (
    echo ERROR: FleetIQ Web Server did not start on port 5050. Check the minimized FleetIQ Web Server window for errors.
    pause
    exit /b 1
)

echo Opening FleetIQ at http://127.0.0.1:5050 ...
start http://127.0.0.1:5050

echo.
echo FleetIQ is running!
echo Single Website Link: http://127.0.0.1:5050
echo Demo Login: admin@fleetiq.ai / FleetIQ@2026
echo.
pause
