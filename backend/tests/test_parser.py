import unittest
import tempfile
from pathlib import Path
import sys

# Ensure backend root is on Python path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from services.project_parser import ProjectParser

class TestProjectParser(unittest.TestCase):

    def test_requirements_txt_parsing(self):
        content = """
        # Core requirements
        Flask==3.0.3
        requests>=2.28.0
        urllib3~=1.26.5
        gunicorn ; sys_platform != 'win32'
        pytest # dev dependency
        --index-url https://pypi.org/simple
        """
        with tempfile.NamedTemporaryFile("w+", suffix=".txt", delete=False) as f:
            f.write(content)
            temp_path = f.name

        try:
            deps = ProjectParser.parse_path(temp_path)
            dep_names = {d.name: d.version for d in deps}

            self.assertIn("Flask", dep_names)
            self.assertEqual(dep_names["Flask"], "3.0.3")
            self.assertIn("requests", dep_names)
            self.assertEqual(dep_names["requests"], "2.28.0")
            self.assertIn("urllib3", dep_names)
            self.assertEqual(dep_names["urllib3"], "1.26.5")
            self.assertIn("gunicorn", dep_names)
        finally:
            Path(temp_path).unlink(missing_ok=True)

    def test_package_json_parsing(self):
        content = """{
            "name": "sample-frontend",
            "version": "1.0.0",
            "dependencies": {
                "react": "^18.2.0",
                "axios": "1.4.0"
            },
            "devDependencies": {
                "typescript": "~5.0.2"
            }
        }"""
        with tempfile.NamedTemporaryFile("w+", suffix=".json", delete=False) as f:
            f.write(content)
            temp_path = f.name

        try:
            deps = ProjectParser._parse_package_json(Path(temp_path), "package.json")
            dep_map = {d.name: d for d in deps}

            self.assertIn("react", dep_map)
            self.assertEqual(dep_map["react"].version, "18.2.0")
            self.assertTrue(dep_map["react"].is_direct)
            self.assertEqual(dep_map["react"].ecosystem, "npm")

            self.assertIn("typescript", dep_map)
            self.assertFalse(dep_map["typescript"].is_direct)
        finally:
            Path(temp_path).unlink(missing_ok=True)

    def test_malformed_manifest_handled_gracefully(self):
        with tempfile.NamedTemporaryFile("w+", suffix=".txt", delete=False) as f:
            f.write("===corrupted:::broken-syntax///")
            temp_path = f.name

        try:
            # Must not raise unhandled exception
            deps = ProjectParser.parse_path(temp_path)
            self.assertIsInstance(deps, list)
        finally:
            Path(temp_path).unlink(missing_ok=True)

if __name__ == "__main__":
    unittest.main()
