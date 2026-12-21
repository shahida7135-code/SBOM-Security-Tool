import unittest
import json
import tempfile
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app import app
from database.db import get_db_connection

class TestAPIEndpoints(unittest.TestCase):

    def setUp(self):
        self.app = app
        self.client = self.app.test_client()

    def test_health_endpoint(self):
        resp = self.client.get("/api/health")
        self.assertEqual(resp.status_code, 200)
        data = resp.get_json()
        self.assertIn("status", data)
        self.assertIn("components", data)
        self.assertEqual(data["components"]["cyclonedx_spec"], "1.5")

    def test_dashboard_stats_endpoint(self):
        resp = self.client.get("/api/stats/dashboard")
        self.assertEqual(resp.status_code, 200)
        data = resp.get_json()
        self.assertIn("metrics", data)
        self.assertIn("recent_scans", data)

    def test_invalid_scan_id_rejected(self):
        resp = self.client.get("/api/scans/../../etc/passwd")
        self.assertIn(resp.status_code, [400, 404])

    def test_nonexistent_scan_id_returns_404(self):
        resp = self.client.get("/api/scans/deadbeef1234")
        self.assertEqual(resp.status_code, 404)

    def test_upload_missing_file_returns_400(self):
        resp = self.client.post("/api/scans", data={})
        self.assertEqual(resp.status_code, 400)

if __name__ == "__main__":
    unittest.main()
