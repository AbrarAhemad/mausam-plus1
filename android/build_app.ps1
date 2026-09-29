# MAUSAM+ Android Automated Build Script
# This script builds the Debug APK and Release AAB bundle for Google Play.

param(
    [string]$BuildType = "all" # "debug", "release", or "all"
)

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "  MAUSAM+ Android Build Automation Tool  " -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan

$androidDir = $PSScriptRoot

if (-not (Test-Path "$androidDir\gradlew.bat")) {
    Write-Error "gradlew.bat not found in $androidDir"
    exit 1
}

Push-Location $androidDir

try {
    if ($BuildType -eq "debug" -or $BuildType -eq "all") {
        Write-Host "`n[1/2] Building Debug APK (app-debug.apk)..." -ForegroundColor Yellow
        cmd.exe /c "gradlew.bat assembleDebug"
        if ($LASTEXITCODE -eq 0) {
            Write-Host "SUCCESS: Debug APK built successfully at app\build\outputs\apk\debug\app-debug.apk" -ForegroundColor Green
        } else {
            Write-Host "Note: If Android SDK environment variable (ANDROID_HOME) is not configured, set ANDROID_HOME path first." -ForegroundColor Yellow
        }
    }

    if ($BuildType -eq "release" -or $BuildType -eq "all") {
        Write-Host "`n[2/2] Building Release Android App Bundle (app-release.aab)..." -ForegroundColor Yellow
        cmd.exe /c "gradlew.bat bundleRelease"
        if ($LASTEXITCODE -eq 0) {
            Write-Host "SUCCESS: Release AAB built successfully at app\build\outputs\bundle\release\app-release.aab" -ForegroundColor Green
        }
    }
} finally {
    Pop-Location
}

Write-Host "`nBuild script process finished." -ForegroundColor Cyan
