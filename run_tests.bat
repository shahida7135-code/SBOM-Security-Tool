@echo off
title SBOM Security Tool - Automated Test Suites
echo ======================================================================
echo Running SBOM Security Tool Backend Automated Tests
echo ======================================================================
cd /d "%~dp0backend"
py -3 -m unittest discover -s tests -p "test_*.py" -v
pause
