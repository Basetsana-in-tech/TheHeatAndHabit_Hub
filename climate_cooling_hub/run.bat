@echo off
REM ===========================================================================
REM South Africa Climate Resilience & Cooling Spaces Hub Launcher
REM ===========================================================================

cd /d "%~dp0"

IF EXIST "venv\Scripts\python.exe" (
    "venv\Scripts\python.exe" main.py %*
) ELSE (
    python main.py %*
)

pause
