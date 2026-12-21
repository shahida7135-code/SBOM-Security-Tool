import os
import zipfile
from pathlib import Path
from typing import List, Tuple

class SafeExtractionError(Exception):
    """Raised when an uploaded archive violates security boundaries."""
    pass

class SafeExtractor:
    # Max uncompressed size: 150 MB to prevent Zip Bombs
    MAX_UNCOMPRESSED_SIZE = 150 * 1024 * 1024
    # Max number of entries inside zip
    MAX_FILE_COUNT = 3000
    # Blocked dangerous executable extensions
    DISALLOWED_EXTENSIONS = {
        ".exe", ".dll", ".so", ".dylib", ".bin",
        ".bat", ".cmd", ".vbs", ".ps1", ".msi", ".jar"
    }

    @classmethod
    def is_safe_path(cls, base_dir: str, target_path: str) -> bool:
        """
        Verify that target_path strictly stays within base_dir.
        Defends against Zip Slip (Directory Traversal vulnerability).
        """
        base = Path(base_dir).resolve()
        target = Path(target_path).resolve()
        try:
            target.relative_to(base)
            return True
        except ValueError:
            return False

    @classmethod
    def inspect_and_extract_zip(cls, zip_filepath: str, extract_to_dir: str) -> Tuple[bool, str, List[str]]:
        """
        Inspects zip archive for security issues (Zip Slip, zip bombs, executable payloads),
        and safely extracts permitted files.
        Returns (success: bool, message: str, extracted_files: list).
        """
        if not zipfile.is_zipfile(zip_filepath):
            raise SafeExtractionError("Uploaded file is not a valid ZIP archive.")

        base_dest = Path(extract_to_dir).resolve()
        base_dest.mkdir(parents=True, exist_ok=True)

        total_uncompressed_bytes = 0
        file_count = 0
        extracted_files = []

        with zipfile.ZipFile(zip_filepath, 'r') as zf:
            infolist = zf.infolist()
            if len(infolist) > cls.MAX_FILE_COUNT:
                raise SafeExtractionError(
                    f"ZIP archive contains too many items ({len(infolist)}). "
                    f"Maximum allowed is {cls.MAX_FILE_COUNT} files."
                )

            # Pre-extraction validation pass
            for info in infolist:
                # 1. Path traversal check (Zip Slip)
                normalized_name = os.path.normpath(info.filename)
                if normalized_name.startswith("..") or os.path.isabs(normalized_name):
                    raise SafeExtractionError(
                        f"Zip traversal detected! Malicious entry: {info.filename}"
                    )

                dest_filepath = (base_dest / normalized_name).resolve()
                if not cls.is_safe_path(str(base_dest), str(dest_filepath)):
                    raise SafeExtractionError(
                        f"Target path traversal attempt blocked: {info.filename}"
                    )

                # 2. Cumulative uncompressed size check (Zip Bomb)
                total_uncompressed_bytes += info.file_size
                if total_uncompressed_bytes > cls.MAX_UNCOMPRESSED_SIZE:
                    raise SafeExtractionError(
                        f"ZIP uncompressed size exceeds security threshold ({cls.MAX_UNCOMPRESSED_SIZE / (1024*1024):.0f}MB)."
                    )

            # Extraction pass
            for info in infolist:
                normalized_name = os.path.normpath(info.filename)
                dest_filepath = (base_dest / normalized_name).resolve()

                # If directory entry, safely create
                if info.is_dir():
                    dest_filepath.mkdir(parents=True, exist_ok=True)
                    continue

                # Skip blocked executable extensions as an added defense-in-depth
                ext = dest_filepath.suffix.lower()
                if ext in cls.DISALLOWED_EXTENSIONS:
                    # Do not extract binary executables
                    continue

                dest_filepath.parent.mkdir(parents=True, exist_ok=True)
                with zf.open(info) as src, open(dest_filepath, "wb") as dst:
                    # Stream chunks safely
                    while chunk := src.read(65536):
                        dst.write(chunk)

                extracted_files.append(str(dest_filepath))
                file_count += 1

        return True, f"Safely extracted {file_count} files.", extracted_files
