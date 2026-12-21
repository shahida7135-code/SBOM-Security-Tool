import re
import os
from pathlib import Path
from typing import Optional
from config import Config

SCAN_ID_REGEX = re.compile(r"^[a-zA-Z0-9_-]{8,64}$")
SAFE_FILENAME_REGEX = re.compile(r"^[a-zA-Z0-9_\-\. ]{1,120}$")

def validate_scan_id(scan_id: str) -> bool:
    """Validate scan ID strictly to prevent path traversal and injection."""
    if not scan_id or not isinstance(scan_id, str):
        return False
    return bool(SCAN_ID_REGEX.match(scan_id))

def sanitize_filename(filename: str) -> str:
    """Sanitize uploaded filenames by stripping directory parts and unsafe characters."""
    clean_name = os.path.basename(filename).strip()
    # Replace any non-alphanumeric or standard characters with underscore
    clean_name = re.sub(r"[^a-zA-Z0-9_\-\. ]", "_", clean_name)
    return clean_name or "uploaded_manifest"

def is_allowed_file(filename: str) -> bool:
    """Check if file extension is permitted."""
    ext = Path(filename).suffix.lower()
    return ext in Config.ALLOWED_EXTENSIONS

def is_supported_manifest(filename: str) -> bool:
    """Check if filename matches known dependency manifest files."""
    base = Path(filename).name.lower()
    return base in {m.lower() for m in Config.SUPPORTED_MANIFESTS}
