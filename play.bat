@echo off
title Game Hub Local Server (Stockfish 19 Enabled)
cd /d "%~dp0"
echo Starting local server at http://127.0.0.1:8765/index.html ...
echo Keep this window open while playing. Close it when finished.
start "" "http://127.0.0.1:8765/index.html"
python -m http.server 8765 --bind 127.0.0.1
if errorlevel 1 (
  npx --yes serve -l 8765 .
)
pause
