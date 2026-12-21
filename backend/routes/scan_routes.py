import os
import shutil
import uuid
import threading
from datetime import datetime, timezone
from pathlib import Path
from flask import Blueprint, request, jsonify, current_app

from config import Config
from database.db import get_db_connection
from utils.validation import validate_scan_id, sanitize_filename, is_allowed_file
from utils.safe_extraction import SafeExtractor, SafeExtractionError
from services.project_parser import ProjectParser
from services.sbom_generator import SBOMGenerator
from services.vulnerability_scanner import VulnerabilityScanner
from services.risk_analyzer import RiskAnalyzer

scan_bp = Blueprint("scans", __name__, url_prefix="/api/scans")

def execute_scan_pipeline(scan_id: str, project_name: str, target_path: str, is_archive: bool, cleanup_dir: str = None):
    """
    Executes the end-to-end security analysis pipeline:
    1. Safe extraction (if archive)
    2. Dependency manifest parsing
    3. CycloneDX 1.5 SBOM generation & validation
    4. OSV.dev real-world vulnerability lookups
    5. Risk scoring & database persistence
    """
    try:
        # Step 1: Safe extraction if ZIP
        scan_target = target_path
        if is_archive:
            with get_db_connection() as conn:
                conn.execute(
                    "UPDATE scans SET status = 'EXTRACTING', status_message = 'Validating and safely extracting archive...' WHERE id = ?",
                    (scan_id,)
                )
            extract_dest = Path(Config.UPLOAD_FOLDER) / f"extracted_{scan_id}"
            SafeExtractor.inspect_and_extract_zip(target_path, str(extract_dest))
            scan_target = str(extract_dest)
            cleanup_dir = str(extract_dest)

        # Step 2: Dependency parsing
        with get_db_connection() as conn:
            conn.execute(
                "UPDATE scans SET status = 'PARSING', status_message = 'Parsing dependency manifests and lockfiles...' WHERE id = ?",
                (scan_id,)
            )

        dependencies = ProjectParser.parse_path(scan_target)

        # Step 3: SBOM Generation & Validation
        with get_db_connection() as conn:
            conn.execute(
                "UPDATE scans SET status = 'GENERATING_SBOM', status_message = 'Generating CycloneDX 1.5 JSON SBOM...' WHERE id = ?",
                (scan_id,)
            )

        sbom_dict, is_sbom_valid, sbom_val_error = SBOMGenerator.generate_cyclonedx_sbom(project_name, dependencies)
        sbom_path = SBOMGenerator.save_sbom(scan_id, sbom_dict)

        # Step 4: Vulnerability Scanning via OSV.dev
        with get_db_connection() as conn:
            conn.execute(
                "UPDATE scans SET status = 'SCANNING_VULNS', status_message = 'Querying OSV.dev vulnerability database...' WHERE id = ?",
                (scan_id,)
            )

        vulnerabilities, dep_status_map, scan_meta = VulnerabilityScanner.scan_dependencies(dependencies)

        # Step 5: Risk Analysis
        risk_summary = RiskAnalyzer.analyze_risks(dependencies, vulnerabilities)
        sev_counts = risk_summary["severity_counts"]

        # Step 6: Database Persistence
        with get_db_connection() as conn:
            cursor = conn.cursor()

            # Insert dependencies
            dep_id_map = {}
            for dep in dependencies:
                dep_key = f"{dep.ecosystem.lower()}::{dep.name.lower()}::{dep.version}"
                status_info = dep_status_map.get(dep_key, {})
                cursor.execute("""
                    INSERT INTO dependencies (
                        scan_id, name, version, version_raw, ecosystem, is_direct, purl, license, manifest_file, vuln_count, max_severity
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    scan_id, dep.name, dep.version, dep.version_raw, dep.ecosystem,
                    1 if dep.is_direct else 0, dep.purl, dep.license, dep.manifest_file,
                    status_info.get("vuln_count", 0), status_info.get("max_severity", "NONE")
                ))
                dep_id_map[dep_key] = cursor.lastrowid

            # Insert vulnerabilities
            import json
            for v in vulnerabilities:
                v_dep_key = f"{v.ecosystem.lower()}::{v.dependency_name.lower()}::{v.dependency_version}"
                dep_db_id = dep_id_map.get(v_dep_key)

                cursor.execute("""
                    INSERT INTO vulnerabilities (
                        scan_id, dependency_id, dependency_name, dependency_version, ecosystem,
                        vuln_id, cve_id, aliases, summary, details, severity, cvss_score,
                        cvss_vector, affected_range, fixed_version, references_json, database_source, published_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    scan_id, dep_db_id, v.dependency_name, v.dependency_version, v.ecosystem,
                    v.vuln_id, v.cve_id, json.dumps(v.aliases), v.summary, v.details,
                    v.severity, v.cvss_score, v.cvss_vector, v.affected_range,
                    v.fixed_version, json.dumps(v.references), v.database_source, v.published_at
                ))

            # Update scan record
            cursor.execute("""
                UPDATE scans SET
                    status = 'COMPLETED',
                    status_message = 'Security assessment completed successfully.',
                    total_dependencies = ?,
                    total_vulnerabilities = ?,
                    critical_count = ?,
                    high_count = ?,
                    medium_count = ?,
                    low_count = ?,
                    unrated_count = ?,
                    sbom_path = ?,
                    completed_at = CURRENT_TIMESTAMP
                WHERE id = ?
            """, (
                len(dependencies),
                len(vulnerabilities),
                sev_counts["CRITICAL"],
                sev_counts["HIGH"],
                sev_counts["MEDIUM"],
                sev_counts["LOW"],
                sev_counts["UNRATED"],
                sbom_path,
                scan_id
            ))

    except Exception as e:
        import traceback
        error_trace = traceback.format_exc()
        logger_msg = f"Scan {scan_id} failed: {str(e)}"
        print(f"ERROR: {logger_msg}\n{error_trace}")
        with get_db_connection() as conn:
            conn.execute(
                "UPDATE scans SET status = 'FAILED', status_message = ?, error_message = ? WHERE id = ?",
                ("Scan pipeline encountered a failure.", str(e), scan_id)
            )
    finally:
        # Clean up temporary extracted folder safely
        if cleanup_dir and os.path.exists(cleanup_dir):
            try:
                shutil.rmtree(cleanup_dir, ignore_errors=True)
            except Exception:
                pass


@scan_bp.route("", methods=["POST"])
def create_scan():
    """Initiates a new security scan by uploading a project archive or manifest."""
    if "file" not in request.files:
        return jsonify({"error": "No file uploaded. Please provide a ZIP project or dependency manifest."}), 400

    uploaded_file = request.files["file"]
    if not uploaded_file or uploaded_file.filename == "":
        return jsonify({"error": "Empty filename."}), 400

    clean_name = sanitize_filename(uploaded_file.filename)
    if not is_allowed_file(clean_name):
        return jsonify({
            "error": f"File extension not permitted. Allowed extensions: {', '.join(Config.ALLOWED_EXTENSIONS)}"
        }), 400

    scan_id = uuid.uuid4().hex[:12]
    project_name = request.form.get("project_name", "").strip()
    if not project_name:
        project_name = Path(clean_name).stem.replace("_", " ").title()

    # Save uploaded file
    target_dir = Path(Config.UPLOAD_FOLDER) / scan_id
    target_dir.mkdir(parents=True, exist_ok=True)
    saved_filepath = target_dir / clean_name
    uploaded_file.save(str(saved_filepath))

    file_size = saved_filepath.stat().st_size
    is_archive = clean_name.lower().endswith(".zip")

    # Record initial scan entry in database
    with get_db_connection() as conn:
        conn.execute("""
            INSERT INTO scans (id, project_name, file_name, file_size, status, status_message)
            VALUES (?, ?, ?, ?, 'PENDING', 'Initializing scan...')
        """, (scan_id, project_name, clean_name, file_size))

    # Asynchronous background execution so large projects do not block HTTP request
    scan_thread = threading.Thread(
        target=execute_scan_pipeline,
        args=(scan_id, project_name, str(saved_filepath), is_archive),
        daemon=True
    )
    scan_thread.start()

    return jsonify({
        "scan_id": scan_id,
        "project_name": project_name,
        "file_name": clean_name,
        "file_size": file_size,
        "status": "PENDING",
        "message": "Scan job queued and executing."
    }), 202


@scan_bp.route("", methods=["GET"])
def list_scans():
    """Lists all historical scans."""
    with get_db_connection() as conn:
        scans = conn.execute("""
            SELECT id, project_name, file_name, file_size, status, status_message,
                   total_dependencies, total_vulnerabilities, critical_count,
                   high_count, medium_count, low_count, unrated_count,
                   created_at, completed_at, error_message
            FROM scans
            ORDER BY created_at DESC
        """).fetchall()

    return jsonify({"scans": scans})


@scan_bp.route("/<scan_id>", methods=["GET"])
def get_scan(scan_id: str):
    """Retrieves full summary details for a specific scan."""
    if not validate_scan_id(scan_id):
        return jsonify({"error": "Invalid scan ID format."}), 400

    with get_db_connection() as conn:
        scan = conn.execute("SELECT * FROM scans WHERE id = ?", (scan_id,)).fetchone()
        if not scan:
            return jsonify({"error": "Scan not found."}), 404

        # Calculate live risk summary if scan completed
        risk_summary = None
        if scan["status"] == "COMPLETED":
            # Reconstruct risk summary
            sev_counts = {
                "CRITICAL": scan["critical_count"],
                "HIGH": scan["high_count"],
                "MEDIUM": scan["medium_count"],
                "LOW": scan["low_count"],
                "UNRATED": scan["unrated_count"]
            }
            penalty = (
                (sev_counts["CRITICAL"] * 30.0) +
                (sev_counts["HIGH"] * 15.0) +
                (sev_counts["MEDIUM"] * 5.0) +
                (sev_counts["LOW"] * 1.5) +
                (sev_counts["UNRATED"] * 2.0)
            )
            score = max(0.0, round(100.0 - penalty, 1))
            if score >= 90 and sev_counts["CRITICAL"] == 0 and sev_counts["HIGH"] == 0:
                grade, label = "A", "Secure"
            elif score >= 75 and sev_counts["CRITICAL"] == 0:
                grade, label = "B", "Low Risk"
            elif score >= 60:
                grade, label = "C", "Moderate Risk"
            elif score >= 40:
                grade, label = "D", "Elevated Risk"
            else:
                grade, label = "F", "Critical Risk"

            risk_summary = {
                "security_score": score,
                "posture_grade": grade,
                "posture_label": label,
                "severity_counts": sev_counts
            }

    return jsonify({"scan": scan, "risk_summary": risk_summary})


@scan_bp.route("/<scan_id>", methods=["DELETE"])
def delete_scan(scan_id: str):
    """Deletes a scan record and its associated reports."""
    if not validate_scan_id(scan_id):
        return jsonify({"error": "Invalid scan ID format."}), 400

    with get_db_connection() as conn:
        scan = conn.execute("SELECT * FROM scans WHERE id = ?", (scan_id,)).fetchone()
        if not scan:
            return jsonify({"error": "Scan not found."}), 404

        conn.execute("DELETE FROM scans WHERE id = ?", (scan_id,))

    # Remove scan artifacts from disk
    report_dir = Path(Config.REPORT_FOLDER) / scan_id
    if report_dir.exists():
        shutil.rmtree(report_dir, ignore_errors=True)

    upload_dir = Path(Config.UPLOAD_FOLDER) / scan_id
    if upload_dir.exists():
        shutil.rmtree(upload_dir, ignore_errors=True)

    return jsonify({"message": f"Scan {scan_id} successfully deleted."})
