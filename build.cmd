@echo off
rem Build malzeit: install the browser app's packages, build it into web\dist, and pack the
rem release zip into release\. Needs Node.js 22.12 or later and Python 3.9 or later.
rem npm is a batch file itself, so it is run with "call" to come back here afterwards.
setlocal
set "ROOT=%~dp0"
where npm >nul 2>nul
if errorlevel 1 goto no_node
set "PY="
where py >nul 2>nul
if not errorlevel 1 set "PY=py -3"
if defined PY goto build
where python >nul 2>nul
if not errorlevel 1 set "PY=python"
if not defined PY goto no_python
:build
pushd "%ROOT%web"
call npm ci
if errorlevel 1 goto failed
call npm run build
if errorlevel 1 goto failed
popd
%PY% "%ROOT%dev\package.py"
exit /b
:failed
popd
exit /b 1
:no_node
echo Building malzeit needs Node.js 22.12 or later, and npm was not found. 1>&2
exit /b 1
:no_python
echo Building malzeit needs Python 3.9 or later, and neither py nor python was found. 1>&2
exit /b 1
