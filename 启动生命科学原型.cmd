@echo off
setlocal
title Life Sciences - Local Preview
pushd "%~dp0docs" || goto :missing
if not exist "index.html" goto :missing
where python.exe >nul 2>&1 || goto :no_python
set "PREVIEW_URL=http://127.0.0.1:8765/"

rem Reuse the port only when it serves this exact page.
python -c "import os, pathlib, urllib.request; page = urllib.request.urlopen(os.environ['PREVIEW_URL'], timeout=2); raise SystemExit(page.read() != pathlib.Path('index.html').read_bytes())" >nul 2>&1
if not errorlevel 1 goto :open

echo Starting preview at %PREVIEW_URL%
echo Keep this window open while using the preview. Ctrl+C stops the server.
rem Bind before opening the browser so the first request can connect.
python -c "import os, http.server, webbrowser; server = http.server.ThreadingHTTPServer(('127.0.0.1', 8765), http.server.SimpleHTTPRequestHandler); webbrowser.open(os.environ['PREVIEW_URL']); server.serve_forever()"
if errorlevel 1 goto :stopped
exit /b 0

:open
start "" "%PREVIEW_URL%"
exit /b 0

:missing
echo Could not find docs\index.html next to this launcher.
goto :error
:no_python
echo Python 3 is required. Add python.exe to PATH and try again.
goto :error
:stopped
echo Preview stopped. If port 8765 is in use by another app, close it and retry.
:error
pause
exit /b 1
