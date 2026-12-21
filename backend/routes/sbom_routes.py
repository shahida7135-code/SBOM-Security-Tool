import json
from pathlib import Path
from flask import Blueprint, jsonify, send_file, request
from database.db import get_db_connection
from utils.validation import validate_scan_id
from services.sbom_generator import SBOMGenerator

sbom_bp = Blueprint("sbom", __name__, url_prefix="/api/scans/<scan_id>/sbom")

@sbom_bp.route("", methods=["GET"])
def get_sbom(scan_id: str):
    """Retrieves the CycloneDX JSON SBOM and schema validation status."""
    if not validate_scan_id(scan_id):
        return jsonify({"error": "Invalid scan ID format."}), 400

    with get_db_connection() as conn:
        scan = conn.execute("SELECT id, project_name, sbom_path, status FROM scans WHERE id = ?", (scan_id,)).fetchone()

    if not scan:
        return jsonify({"error": "Scan not found."}), 404

    sbom_path = scan.get("sbom_path")
    if not sbom_path or not Path(sbom_path).exists():
        return jsonify({"error": "SBOM not found or not yet generated for this scan."}), 404

    try:
        with open(sbom_path, "r", encoding="utf-8") as f:
            sbom_data = json.load(f)

        sbom_str = json.dumps(sbom_data)
        is_valid, validation_error = SBOMGenerator.validate_sbom_json(sbom_str)

        return jsonify({
            "scan_id": scan_id,
            "project_name": scan["project_name"],
            "spec_version": sbom_data.get("specVersion", "1.5"),
            "bom_format": sbom_data.get("bomFormat", "CycloneDX"),
            "is_schema_valid": is_valid,
            "validation_message": "Validated against official CycloneDX v1.5 JSON schema." if is_valid else validation_error,
            "component_count": len(sbom_data.get("components", [])),
            "sbom": sbom_data
        })
    except Exception as e:
        return jsonify({"error": f"Failed to read SBOM: {str(e)}"}), 500


@sbom_bp.route("/download", methods=["GET"])
def download_sbom(scan_id: str):
    """Downloads the CycloneDX JSON SBOM as an attachment."""
    if not validate_scan_id(scan_id):
        return jsonify({"error": "Invalid scan ID format."}), 400

    with get_db_connection() as conn:
        scan = conn.execute("SELECT id, sbom_path FROM scans WHERE id = ?", (scan_id,)).fetchone()

    if not scan or not scan.get("sbom_path") or not Path(scan["sbom_path"]).exists():
        return jsonify({"error": "SBOM file not found."}), 404

    return send_file(
        scan["sbom_path"],
        mimetype="application/json",
        as_attachment=True,
        download_name=f"cyclonedx-sbom-{scan_id}.json"
    )
