import unittest
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from services.project_parser import DiscoveredDependency
from services.sbom_generator import SBOMGenerator

class TestSBOMGenerator(unittest.TestCase):

    def test_cyclonedx_generation_and_validation(self):
        deps = [
            DiscoveredDependency(
                name="requests",
                version="2.28.0",
                version_raw="==2.28.0",
                ecosystem="PyPI",
                is_direct=True,
                manifest_file="requirements.txt"
            ),
            DiscoveredDependency(
                name="lodash",
                version="4.17.21",
                version_raw="^4.17.21",
                ecosystem="npm",
                is_direct=False,
                manifest_file="package-lock.json"
            )
        ]

        sbom_dict, is_valid, error = SBOMGenerator.generate_cyclonedx_sbom("test-project", deps)

        # Assert format & metadata
        self.assertEqual(sbom_dict.get("bomFormat"), "CycloneDX")
        self.assertEqual(sbom_dict.get("specVersion"), "1.5")
        self.assertTrue(sbom_dict.get("serialNumber", "").startswith("urn:uuid:"))
        self.assertEqual(len(sbom_dict.get("components", [])), 2)

        # Assert schema validation passed without errors
        self.assertTrue(is_valid, f"SBOM schema validation failed: {error}")
        self.assertIsNone(error)

        # Verify components
        names = [c["name"] for c in sbom_dict["components"]]
        self.assertIn("requests", names)
        self.assertIn("lodash", names)

if __name__ == "__main__":
    unittest.main()
