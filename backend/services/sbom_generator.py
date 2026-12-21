import json
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Dict, Any, Tuple, Optional

from packageurl import PackageURL
from cyclonedx.model.bom import Bom
from cyclonedx.model.component import Component, ComponentType, Property
from cyclonedx.model.tool import Tool
from cyclonedx.output.json import JsonV1Dot5
from cyclonedx.validation.json import JsonValidator
from cyclonedx.schema import SchemaVersion

from config import Config
from services.project_parser import DiscoveredDependency

class SBOMGenerator:
    """
    Generates genuine, valid CycloneDX v1.5 JSON Software Bill of Materials (SBOM)
    and provides authoritative schema validation.
    """

    @classmethod
    def generate_cyclonedx_sbom(cls, project_name: str, dependencies: List[DiscoveredDependency]) -> Tuple[Dict[str, Any], bool, Optional[str]]:
        """
        Builds a CycloneDX 1.5 BOM object, validates against official schema,
        and returns (sbom_dict, is_valid, validation_error).
        """
        bom = Bom()
        bom.serial_number = uuid.uuid4()

        # Add metadata application component
        app_component = Component(
            name=project_name or "scanned-project",
            version="1.0.0",
            type=ComponentType.APPLICATION,
            bom_ref=f"app-{uuid.uuid4().hex[:8]}"
        )
        bom.metadata.component = app_component

        # Add tools metadata
        analyzer_tool = Tool(
            vendor="CyberSecurity Research & Engineering",
            name="SBOM-Supply-Chain-Analyzer",
            version="1.0.0"
        )
        bom.metadata.tools.tools.add(analyzer_tool)

        # Build components and track direct dependencies
        direct_components = []
        for dep in dependencies:
            eco = "pypi" if dep.ecosystem.lower() == "pypi" else "npm"
            ver = dep.version if dep.version != "UNKNOWN" else "0.0.0"
            
            try:
                purl_obj = PackageURL(type=eco, name=dep.name, version=ver)
            except Exception:
                purl_obj = None

            comp = Component(
                name=dep.name,
                version=dep.version if dep.version != "UNKNOWN" else "",
                type=ComponentType.LIBRARY,
                purl=purl_obj
            )

            # Record dependency relation & manifest properties
            comp.properties.add(Property(
                name="security:dependency_relationship",
                value="direct" if dep.is_direct else "transitive"
            ))
            if dep.manifest_file:
                comp.properties.add(Property(
                    name="security:manifest_origin",
                    value=dep.manifest_file
                ))
            if dep.version_raw:
                comp.properties.add(Property(
                    name="security:raw_version_specifier",
                    value=dep.version_raw
                ))

            bom.components.add(comp)
            if dep.is_direct:
                direct_components.append(comp)

        # Register direct dependency relationships to root component
        if direct_components:
            bom.register_dependency(target=app_component, depends_on=direct_components)

        # Serialize to CycloneDX 1.5 JSON
        serializer = JsonV1Dot5(bom)
        sbom_json_str = serializer.output_as_string()
        sbom_dict = json.loads(sbom_json_str)

        # Validate against official CycloneDX JSON Schema
        is_valid, validation_error = cls.validate_sbom_json(sbom_json_str)

        return sbom_dict, is_valid, validation_error

    @classmethod
    def validate_sbom_json(cls, sbom_json_str: str) -> Tuple[bool, Optional[str]]:
        """
        Validates SBOM JSON string against CycloneDX v1.5 standard schema.
        """
        try:
            validator = JsonValidator(SchemaVersion.V1_5)
            validation_result = validator.validate_str(sbom_json_str)
            if validation_result is None:
                return True, None
            return False, str(validation_result)
        except Exception as e:
            return False, f"Validation exception: {str(e)}"

    @classmethod
    def save_sbom(cls, scan_id: str, sbom_dict: Dict[str, Any]) -> str:
        """Saves generated SBOM to disk for download and returns filepath."""
        output_dir = Path(Config.REPORT_FOLDER) / scan_id
        output_dir.mkdir(parents=True, exist_ok=True)
        sbom_file = output_dir / f"cyclonedx-sbom-{scan_id}.json"

        with open(sbom_file, "w", encoding="utf-8") as f:
            json.dump(sbom_dict, f, indent=2)

        return str(sbom_file)
