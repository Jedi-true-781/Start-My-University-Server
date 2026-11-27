@echo off
REM Starts the Paper server. Run from the project root: start.bat
REM
REM Before this works you need server\paper.jar - see SETUP_GUIDE.md
REM Phase 1, or run scripts\download-paper.ps1.

setlocal
set SCRIPT_DIR=%~dp0
set SERVER_DIR=%SCRIPT_DIR%server
set JAR_FILE=%SERVER_DIR%\paper.jar

if not exist "%JAR_FILE%" (
    echo server\paper.jar not found.
    echo Run: powershell -ExecutionPolicy Bypass -File scripts\download-paper.ps1
    echo (or download it by hand - see SETUP_GUIDE.md Phase 1)
    exit /b 1
)

if not exist "%SERVER_DIR%\eula.txt" (
    echo server\eula.txt not found.
    echo Copy server\eula.txt.template to server\eula.txt, read the EULA link inside it,
    echo and change eula=false to eula=true yourself if you agree. The server will not
    echo start without this - that's Mojang's rule, not this script's.
    exit /b 1
)

cd "%SERVER_DIR%"

REM -Xms/-Xmx: starting memory / max memory. 2G is a reasonable default
REM for a small server; raise -Xmx if you have more RAM and more players.
REM Remove --nogui if you want the server's graphical console window.
java -Xms1G -Xmx2G -jar paper.jar --nogui

endlocal
