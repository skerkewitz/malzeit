@echo off
rem Start the malzeit server. All arguments go to the server; malzeit.cmd --help lists them.
rem The Python launcher "py" is the usual way Python is found on Windows; "python" is the fallback.
setlocal
set "RUN=%~dp0server\run.py"
where py >nul 2>nul
if errorlevel 1 goto try_python
py -3 "%RUN%" %*
exit /b
:try_python
where python >nul 2>nul
if errorlevel 1 goto no_python
python "%RUN%" %*
exit /b
:no_python
echo malzeit needs Python 3.9 or later, and neither py nor python was found. 1>&2
exit /b 1
