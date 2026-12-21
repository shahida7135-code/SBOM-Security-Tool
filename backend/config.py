import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
UPLOAD_FOLDER = DATA_DIR / "uploads"
REPORT_FOLDER = DATA_DIR / "reports"
DB_PATH = DATA_DIR / "sbom_tool.db"

# Ensure runtime directories exist
DATA_DIR.mkdir(parents=True, exist_ok=True)
UPLOAD_FOLDER.mkdir(parents=True, exist_ok=True)
REPORT_FOLDER.mkdir(parents=True, exist_ok=True)

class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "sbom-dev-secret-key-change-in-prod-2026")
    MAX_CONTENT_LENGTH = 50 * 1024 * 1024  # 50 MB
    UPLOAD_FOLDER = str(UPLOAD_FOLDER)
    REPORT_FOLDER = str(REPORT_FOLDER)
    DATABASE_PATH = str(DB_PATH)

    # Allowed file extensions for project scan
    ALLOWED_EXTENSIONS = {".zip", ".txt", ".json", ".toml", ".lock"}

    # Allowed manifest file names
    SUPPORTED_MANIFESTS = {
        "requirements.txt",
        "pyproject.toml",
        "Pipfile.lock",
        "poetry.lock",
        "package.json",
        "package-lock.json"
    }

    # OSV API settings
    OSV_BASE_URL = os.environ.get("OSV_BASE_URL", "https://api.osv.dev/v1")
    OSV_QUERY_URL = f"{OSV_BASE_URL}/query"
    OSV_BATCH_URL = f"{OSV_BASE_URL}/querybatch"
    OSV_TIMEOUT = int(os.environ.get("OSV_TIMEOUT", "15"))

    # NVD API settings (optional secondary source)
    NVD_API_KEY = os.environ.get("NVD_API_KEY", "")
    NVD_BASE_URL = "https://services.nvd.nist.gov/rest/json/cves/2.0"
    NVD_TIMEOUT = int(os.environ.get("NVD_TIMEOUT", "10"))

    # CycloneDX Specification Version
    CYCLONEDX_SPEC_VERSION = "1.5"

    # CORS configuration
    CORS_ORIGINS = os.environ.get("CORS_ORIGINS", "*").split(",")
