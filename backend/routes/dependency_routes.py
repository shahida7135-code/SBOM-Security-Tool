from flask import Blueprint, request, jsonify
from database.db import get_db_connection
from utils.validation import validate_scan_id

dependency_bp = Blueprint("dependencies", __name__, url_prefix="/api/scans/<scan_id>/dependencies")

@dependency_bp.route("", methods=["GET"])
def get_scan_dependencies(scan_id: str):
    """Retrieves all dependencies identified in a scan with optional filters."""
    if not validate_scan_id(scan_id):
        return jsonify({"error": "Invalid scan ID format."}), 400

    ecosystem = request.args.get("ecosystem", "").strip()
    is_direct = request.args.get("is_direct", "").strip()
    search = request.args.get("search", "").strip()
    vulnerable_only = request.args.get("vulnerable_only", "").lower() in {"true", "1", "yes"}

    query = "SELECT * FROM dependencies WHERE scan_id = ?"
    params = [scan_id]

    if ecosystem:
        query += " AND LOWER(ecosystem) = ?"
        params.append(ecosystem.lower())

    if is_direct != "":
        val = 1 if is_direct in {"1", "true", "True"} else 0
        query += " AND is_direct = ?"
        params.append(val)

    if vulnerable_only:
        query += " AND vuln_count > 0"

    if search:
        query += " AND (LOWER(name) LIKE ? OR LOWER(version) LIKE ? OR LOWER(manifest_file) LIKE ?)"
        wildcard = f"%{search.lower()}%"
        params.extend([wildcard, wildcard, wildcard])

    query += " ORDER BY vuln_count DESC, name ASC"

    with get_db_connection() as conn:
        deps = conn.execute(query, params).fetchall()

    return jsonify({
        "scan_id": scan_id,
        "count": len(deps),
        "dependencies": deps
    })
