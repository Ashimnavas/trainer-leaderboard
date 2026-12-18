@echo off
title ABware - Ashim M N (HDMI TV Display)
cd /d "%~dp0"
echo Starting ABware - Ashim M N on http://localhost:4173 ...
start "" http://localhost:4173
"C:\Program Files\nodejs\npm.cmd" run preview -- --port 4173 --host
pause
