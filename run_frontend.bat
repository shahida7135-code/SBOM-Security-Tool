@echo off
title SBOM Security Tool - Frontend (Vite)
echo ======================================================================
echo Starting SBOM Security Tool Frontend Server on http://localhost:5173
echo ======================================================================
cd /d "%~dp0frontend"
npm run dev
pause
