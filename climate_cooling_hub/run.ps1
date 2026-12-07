# South Africa Climate Resilience & Cooling Spaces Hub Launcher (PowerShell)
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ScriptDir

$VenvPython = Join-Path $ScriptDir "venv\Scripts\python.exe"

if (Test-Path $VenvPython) {
    & $VenvPython main.py $args
} else {
    python main.py $args
}
