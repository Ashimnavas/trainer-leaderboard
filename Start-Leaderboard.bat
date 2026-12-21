@echo off
title Trainer Leaderboard - By ANware (HDMI TV Display)
cd /d "%~dp0"
echo Starting Trainer Leaderboard - By ANware on http://localhost:4173 ...
start "" http://localhost:4173
"C:\Program Files\nodejs\npm.cmd" run preview -- --port 4173 --host
pause
