@echo off
setlocal
set VERSION=8.13
set BASE=%USERPROFILE%\.gradle\mplayer-bootstrap
set DIST=%BASE%\gradle-%VERSION%
set ARCHIVE=%BASE%\gradle-%VERSION%-bin.zip
if not exist "%DIST%\bin\gradle.bat" (
  if not exist "%BASE%" mkdir "%BASE%"
  powershell -NoProfile -ExecutionPolicy Bypass -Command "$ProgressPreference='SilentlyContinue'; Invoke-WebRequest -Uri 'https://services.gradle.org/distributions/gradle-%VERSION%-bin.zip' -OutFile '%ARCHIVE%'; Expand-Archive -LiteralPath '%ARCHIVE%' -DestinationPath '%BASE%' -Force"
  if errorlevel 1 exit /b 1
  del "%ARCHIVE%" 2>nul
)
call "%DIST%\bin\gradle.bat" %*
endlocal
