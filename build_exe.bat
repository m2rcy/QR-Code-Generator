@echo off
setlocal
cd /d "%~dp0"

set "CSC=C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if not exist "%CSC%" (
    set "CSC=C:\Windows\Microsoft.NET\Framework\v4.0.30319\csc.exe"
)

if not exist "%CSC%" (
    echo [ERROR] .NET C# compiler ^(csc.exe^) not found.
    exit /b 1
)

echo Building QrStudio.exe...
if exist "assets\app.ico" (
    "%CSC%" /nologo /target:winexe /optimize+ /win32icon:"assets\app.ico" /out:"QrStudio.exe" /reference:System.dll /reference:System.Windows.Forms.dll "src\Launcher.cs"
) else (
    "%CSC%" /nologo /target:winexe /optimize+ /out:"QrStudio.exe" /reference:System.dll /reference:System.Windows.Forms.dll "src\Launcher.cs"
)

if errorlevel 1 (
    echo [ERROR] Build failed.
    exit /b 1
)

echo [OK] QrStudio.exe built successfully.
endlocal
