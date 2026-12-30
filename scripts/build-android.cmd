@echo off
rem Builds the Android app from a short drive letter, because the native (CMake/ninja)
rem build fails when the project path is longer than 260 characters on Windows.
rem Usage: scripts\build-android.cmd [gradle task]   (default: assembleDebug)

setlocal
set "TASK=%~1"
if "%TASK%"=="" set "TASK=assembleDebug"

for %%I in ("%~dp0..") do set "ROOT=%%~fI"
set "SKY_PROJECT_ROOT=%ROOT%"
set "DRIVE=R:"

if not exist %DRIVE%\ (
  subst %DRIVE% "%ROOT%"
  if errorlevel 1 (
    echo Could not map %DRIVE% - free the drive letter or edit scripts\build-android.cmd
    exit /b 1
  )
)

pushd %DRIVE%\android
if errorlevel 1 (
  echo Could not open %DRIVE%\android
  exit /b 1
)
call "%DRIVE%\android\gradlew.bat" %TASK% --console=plain
set "RESULT=%ERRORLEVEL%"
popd

if "%RESULT%"=="0" (
  echo.
  echo Build OK. Output is under android\app\build\outputs\
)
exit /b %RESULT%
