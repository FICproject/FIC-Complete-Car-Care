$ErrorActionPreference = "Stop"
$ProjectDir = $PSScriptRoot
Set-Location $ProjectDir

Write-Host "1. Checking dependencies..." -ForegroundColor Cyan
if (-not (Test-Path "$ProjectDir\node_modules\react")) {
    npm install
}

Write-Host "2. Starting ADB and detecting connected Android devices..." -ForegroundColor Cyan
adb start-server | Out-Null
$devices = adb devices | Select-String "device$" | ForEach-Object { ($_ -split "\s+")[0] }

if (-not $devices -or $devices.Count -eq 0) {
    Write-Host "ERROR: No Android device or emulator detected." -ForegroundColor Red
    Write-Host "Please connect your physical Android phone (with USB Debugging enabled) or start an emulator, then re-run." -ForegroundColor Yellow
    exit 1
}

foreach ($id in $devices) {
    Write-Host "   Found device: $id -> Forwarding port 8081..." -ForegroundColor Green
    adb -s $id reverse tcp:8081 tcp:8081
}

Write-Host "3. Starting Metro bundler in a background window for Fast Refresh..." -ForegroundColor Cyan
Get-NetTCPConnection -LocalPort 8081 -ErrorAction SilentlyContinue | ForEach-Object {
    Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue
}
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$ProjectDir'; npx metro serve --port 8081 --reset-cache"

Write-Host "4. Building and installing Debug APK (via X: drive to avoid 260-char CMake limit)..." -ForegroundColor Cyan
subst X: /D 2>$null
subst X: "$ProjectDir"
Push-Location X:\
.\android\gradlew.bat -p android installDebug
Pop-Location

Write-Host "5. Launching CCCP Customer App..." -ForegroundColor Cyan
foreach ($id in $devices) {
    adb -s $id shell am force-stop com.cccpcustomer
    adb -s $id shell am start -n com.cccpcustomer/.MainActivity
}

Write-Host "Done! Metro is running in the background window for automatic Fast Refresh." -ForegroundColor Green
