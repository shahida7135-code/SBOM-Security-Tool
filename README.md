# SBOM-Based Software Supply Chain Security & Vulnerability Assessment Tool

A production-grade, educational Software Composition Analysis (SCA) and Software Supply Chain Security platform built for a **B.Tech Computer Science & Engineering (Cyber Security)** final-year project.

This tool automates the discovery of open-source software dependencies, generates compliant **CycloneDX v1.5 JSON** Software Bills of Materials (SBOM), queries authoritative vulnerability feeds (**OSV.dev** and **NVD**) for real-time CVE detection, calculates risk posture using standard **CVSS v3.1** thresholds, and generates executive security audit reports in **PDF** and **CSV** formats.

---

## 1. System Architecture

```mermaid
flowchart TD
    User["Security Analyst / Developer"] -->|Uploads Archive (.zip) or Manifest| WebUI["React + TypeScript + Tailwind CSS Frontend"]
    WebUI -->|REST API Requests| FlaskApp["Python Flask Backend Server"]

    subgraph Backend Pipeline
        FlaskApp --> SafeExt["Safe ZIP Extractor (Anti-Zip Slip Defense)"]
        SafeExt --> Parser["Dependency Manifest Parser (Python / JS)"]
        Parser -->|Discovered Dependencies| SBOMGen["CycloneDX 1.5 SBOM Generator & Schema Validator"]
        Parser -->|Packages & Versions| Scanner["Vulnerability Scanner (OSV.dev / NVD)"]
        Scanner -->|Live CVE & Advisory Records| RiskEngine["Risk Prioritizer & CVSS v3.1 Analyzer"]
        RiskEngine --> DB[(SQLite Database: Scans, Deps, Vulns)]
        SBOMGen --> FileStore[Disk Storage: JSON SBOMs]
        RiskEngine --> ReportGen["Report Generator (ReportLab PDF & CSV)"]
        ReportGen --> FileStore
    end

    FileStore -->|Download CycloneDX JSON / PDF / CSV| WebUI
```

---

## 2. Technology Stack Matrix

| Layer | Technologies Used | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 18, TypeScript, Tailwind CSS, Vite | Responsive cybersecurity dashboard and interactive views |
| **Icons & Visuals** | Lucide React, Recharts | Data visualization (donut charts, bar charts, telemetry) |
| **Backend API** | Python 3.11+ / 3.14, Flask, Flask-CORS | REST API endpoints, asynchronous background scanning |
| **SBOM Standard** | CycloneDX v1.5 JSON, `cyclonedx-python-lib` | Official SBOM generation, component graph & PURLs |
| **Schema Validation** | CycloneDX JSON Validator & `jsonschema` | Authoritative validation against official CycloneDX specs |
| **Vulnerability Data** | OSV.dev (Open Source Vulnerabilities) API | Real-world vulnerability queries for PyPI and npm |
| **CVSS Computation** | `cvss` Python library | Base score calculation from official CVSS v3.1 vectors |
| **Database** | SQLite 3 (`sqlite3`) | Persistent scan history, dependencies, and CVE records |
| **Report Generation** | ReportLab (PDF) & Python `csv` | Executive security audit reports & raw spreadsheet exports |
| **Security Controls** | Canonical Path Checking, AST TOML parsing | Zip Slip defense, Zip bomb defense, zero code execution |

---

## 3. Supported Manifests & Ecosystems

1. **Python (PyPI)**
   - `requirements.txt`: Pinned (`==`), range constraints (`>=`, `~=`), comments, environment markers.
   - `pyproject.toml`: PEP 621 `[project.dependencies]` and Poetry `[tool.poetry.dependencies]`.
   - `Pipfile.lock`: Exact package resolutions.
   - `poetry.lock`: Locked dependency definitions.
2. **JavaScript / Node.js (npm)**
   - `package.json`: Direct dependencies and development dependencies.
   - `package-lock.json`: Lockfile v1, v2, and v3 (nested package resolutions with direct vs. transitive distinction).
3. **ZIP Project Archives**
   - Safe multi-file extraction with directory traversal detection (anti-Zip Slip) and file size quota enforcement.

---

## 4. Authoritative CVSS v3.1 Severity Thresholds

Severity ratings strictly follow FIRST / NIST standards:

| Severity Level | CVSS v3.1 Base Score Range | Action Required |
| :--- | :--- | :--- |
| **CRITICAL** | `9.0 – 10.0` | Immediate emergency patch / mitigation required. |
| **HIGH** | `7.0 – 8.9` | High priority remediation in current development sprint. |
| **MEDIUM** | `4.0 – 6.9` | Scheduled remediation with next planned release. |
| **LOW** | `0.1 – 3.9` | Low operational risk; review during routine maintenance. |
| **UNRATED** | No CVSS score provided in advisory | Tracked separately for manual threat modeling. |

---

## 5. Prerequisites & System Setup (Windows)

### Prerequisites:
- Python 3.11+ (Python 3.14 verified)
- Node.js v18+ and npm

### Step 1: Clone or Navigate to Project
```powershell
cd C:\Users\shahi\.gemini\antigravity\scratch\sbom-security-tool
```

### Step 2: Set Up Backend Virtual Environment
```powershell
cd backend
py -3 -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
```

### Step 3: Install Frontend Dependencies
```powershell
cd ..\frontend
npm install
```

### Step 4: Environment Variables (Optional)
Copy `.env.example` to `.env` in the root folder:
```powershell
cp .env.example .env
```
*Note: OSV.dev API queries do not require an API key and are fully functional out of the box.*

---

## 6. Running the Application

### Option A: Using Quick Launch Batch Scripts (Windows)
1. Double-click `run_backend.bat` (Starts Flask on `http://127.0.0.1:5000`)
2. Double-click `run_frontend.bat` (Starts Vite on `http://localhost:5173`)
3. Open your browser at: **`http://localhost:5173`**

### Option B: Using PowerShell / Terminal
**Terminal 1 (Backend):**
```powershell
cd backend
py -3 app.py
```

**Terminal 2 (Frontend):**
```powershell
cd frontend
npm run dev
```

---

## 7. Running Automated Test Suites

The backend includes a comprehensive suite of automated unit tests covering parser logic, anti-Zip Slip defense, CycloneDX SBOM schema validation, CVSS threshold calculation, and Flask REST endpoints:

```powershell
# Using the Windows batch script:
.\run_tests.bat

# Or directly via Python unittest:
cd backend
py -3 -m unittest discover -s tests -p "test_*.py" -v
```

All 13 unit tests execute in under 1 second:
```
test_dashboard_stats_endpoint (tests.test_api.TestAPIEndpoints) ... ok
test_health_endpoint (tests.test_api.TestAPIEndpoints) ... ok
test_requirements_txt_parsing (tests.test_parser.TestProjectParser) ... ok
test_package_json_parsing (tests.test_parser.TestProjectParser) ... ok
test_zip_slip_traversal_detection (tests.test_safe_extraction.TestSafeExtraction) ... ok
test_cyclonedx_generation_and_validation (tests.test_sbom.TestSBOMGenerator) ... ok
test_cvss_threshold_mapping (tests.test_vulnerability_and_risk.TestVulnerabilityAndRisk) ... ok
...
----------------------------------------------------------------------
Ran 13 tests in 0.986s

OK
```

---

## 8. Step-by-Step Demonstration Guide

### Quick Demonstration Fixtures Provided:
Pre-built demonstration fixtures are located in `sample-projects/`:
- `sample-projects/legacy-ecommerce-service.zip`: Full ZIP archive with legacy packages (`requests 2.19.0`, `urllib3 1.26.4`, `Flask 0.12.2`, `Pillow 8.2.0`).
- `sample-projects/node-vulnerable-demo/package.json`: Node.js manifest with vulnerable `lodash`, `axios`, and `jsonwebtoken`.
- `sample-projects/python-clean-demo/requirements.txt`: Modern hardened package manifest.

### Performing Your First Security Audit:
1. Open the UI at `http://localhost:5173`.
2. Click **"New Scan"** in the sidebar.
3. Click any of the **1-Click Test Data** buttons (e.g., *"Python (Vulnerable)"*), or drag-and-drop `sample-projects/legacy-ecommerce-service.zip`.
4. Click **"Initiate Security Audit & SBOM Generation"**.
5. Watch the live 6-step progress stepper:
   - *1. Upload & Validation*
   - *2. Safe Extraction & Anti-Zip Slip*
   - *3. Manifest & Dependency Parsing*
   - *4. CycloneDX 1.5 SBOM Generation*
   - *5. OSV.dev Vulnerability Lookup*
   - *6. Risk Analysis & Audit Finalized*
6. Explore the generated audit:
   - **Security Reports**: View the Security Posture Score (0-100), Letter Grade (A-F), and Prioritized Remediation Roadmap.
   - **Download PDF**: Download the executive PDF audit report generated via ReportLab.
   - **Download CSV**: Download the complete spreadsheet findings.
   - **CycloneDX SBOM**: Inspect components, PURLs, dependency graph, and verify the *“Validated against official CycloneDX v1.5 JSON schema”* badge.
   - **Dependency Inventory**: Filter dependencies by PyPI/npm, direct/transitive, and clean/vulnerable.
   - **Vulnerabilities**: Inspect CVE IDs, CVSS vectors, and open full advisory modals.
   - **Scan History**: Compare two scans side-by-side to track security posture deltas over time.

---

## 9. REST API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check verifying database and OSV API connectivity |
| `GET` | `/api/stats/dashboard` | Aggregated metrics, charts, and recent audits |
| `POST` | `/api/scans` | Uploads archive or manifest to initiate security audit |
| `GET` | `/api/scans` | Lists all historical scan records |
| `GET` | `/api/scans/<id>` | Retrieves specific scan status, risk score, and posture |
| `DELETE`| `/api/scans/<id>` | Deletes scan record and disk artifacts |
| `GET` | `/api/scans/<id>/dependencies` | Query dependencies with filters (`ecosystem`, `is_direct`, `search`) |
| `GET` | `/api/scans/<id>/vulnerabilities`| Query detected CVEs with filters (`severity`, `search`, `has_fix`) |
| `GET` | `/api/scans/<id>/sbom` | Full CycloneDX 1.5 JSON SBOM and schema validation status |
| `GET` | `/api/scans/<id>/sbom/download` | Downloads CycloneDX JSON SBOM attachment |
| `GET` | `/api/scans/<id>/report?format=pdf` | Downloads Executive PDF Audit Report |
| `GET` | `/api/scans/<id>/report?format=csv` | Downloads CSV Vulnerability & Inventory Export |

---

## 10. Security Hardening & Safe Execution

Because this tool evaluates untrusted user-supplied archives and codebases:
1. **Never Executes Uploaded Code:** Manifests are analyzed using static AST and parser utilities (`tomllib`, `json`, regex). No `setup.py` or executable scripts are ever run.
2. **Anti-Zip Slip Protection:** Canonical path verification (`Path(dest).resolve().relative_to(base)`) blocks directory traversal attacks from malicious archives.
3. **Zip Bomb Mitigation:** 150 MB cumulative uncompressed quota and 3,000 maximum entry limit.
4. **Dangerous Payload Stripping:** Binary executables (`.exe`, `.dll`, `.bat`, `.sh`, `.vbs`) inside archives are ignored and excluded from extraction.
5. **SQL Injection Defense:** All SQLite database queries use parameterized SQL statements (`?`).
6. **Report Path Traversal Protection:** Scan IDs are strictly validated using `^[a-zA-Z0-9_-]{8,64}$`.

---

## 11. Known Limitations & Future Enhancements

- **Unpinned Dependencies:** Manifests with unpinned packages (e.g. `requests` without `==x.y.z`) cannot be definitively evaluated for version-specific CVEs without querying registry indexes. The tool clearly flags these as `UNPINNED`.
- **Transitive Depth:** Without a lockfile (`package-lock.json` or `poetry.lock`), manifests reflect only direct top-level dependencies.
- **Future Roadmap:**
  - Integration with **CISA KEV** (Known Exploited Vulnerabilities) catalog.
  - Integration with **EPSS** (Exploit Prediction Scoring System) probability scores.
  - Native CI/CD GitHub Action integration to block pull requests introducing Critical CVEs.

---

## 12. Authors & Academic Credentials

- **Degree:** Bachelor of Technology (B.Tech) in Computer Science & Engineering (Cyber Security)
- **Project Title:** SBOM-Based Software Supply Chain Security and Vulnerability Assessment Tool
- **Evaluation:** Capstone Project / College Demonstration
