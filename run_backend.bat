@echo off
title SBOM Security Tool - Backend (Flask)
echo ======================================================================
echo Starting SBOM Security Tool Backend Server on http://127.0.0.1:5000
echo ======================================================================
cd /d "%~dp0backend"
py -3 app.py
pause
