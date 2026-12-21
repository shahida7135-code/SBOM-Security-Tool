import unittest
import tempfile
import zipfile
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from utils.safe_extraction import SafeExtractor, SafeExtractionError

class TestSafeExtraction(unittest.TestCase):

    def test_zip_slip_traversal_detection(self):
        """Verify that zip archives with directory traversal paths are strictly rejected."""
        with tempfile.NamedTemporaryFile("wb", suffix=".zip", delete=False) as zf_file:
            zip_path = zf_file.name

        extract_dir = tempfile.mkdtemp()

        try:
            # Construct a malicious zip archive with ../ traversal payload
            with zipfile.ZipFile(zip_path, "w") as z:
                z.writestr("../../etc/passwd", "malicious_content")

            with self.assertRaises(SafeExtractionError) as ctx:
                SafeExtractor.inspect_and_extract_zip(zip_path, extract_dir)

            self.assertIn("Zip traversal", str(ctx.exception))
        finally:
            Path(zip_path).unlink(missing_ok=True)
            import shutil
            shutil.rmtree(extract_dir, ignore_errors=True)

    def test_valid_zip_safe_extraction(self):
        """Verify legitimate zip files extract properly."""
        with tempfile.NamedTemporaryFile("wb", suffix=".zip", delete=False) as zf_file:
            zip_path = zf_file.name

        extract_dir = tempfile.mkdtemp()

        try:
            with zipfile.ZipFile(zip_path, "w") as z:
                z.writestr("requirements.txt", "flask==3.0.3\nrequests==2.28.0\n")
                z.writestr("src/main.py", "print('hello')\n")

            success, msg, files = SafeExtractor.inspect_and_extract_zip(zip_path, extract_dir)
            self.assertTrue(success)
            self.assertEqual(len(files), 2)
            self.assertTrue(Path(extract_dir, "requirements.txt").exists())
        finally:
            Path(zip_path).unlink(missing_ok=True)
            import shutil
            shutil.rmtree(extract_dir, ignore_errors=True)

if __name__ == "__main__":
    unittest.main()
