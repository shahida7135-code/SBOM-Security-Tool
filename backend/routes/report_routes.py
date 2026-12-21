import json
from pathlib import Path
from flask import Blueprint, request, jsonify, send_file
from database.db import get_db_connection
from utils.validation import validate_scan_id
from services.report_generator import ReportGenerator
from services.risk_analyzer import RiskAnalyzer

report_bp = Blueprint("reports", __name__, url_prefix="/api/scans/<scan_id>/report")

@report_bp.route("", methods=["GET"])
def get_report(scan_id: str):
    """Generates and downloads a security report in PDF or CSV format."""
    if not validate_scan_id(scan_id):
        return jsonify({"error": "Invalid scan ID format."}), 400

    report_format = request.args.get("format", "pdf").strip().lower()
    if report_format not in {"pdf", "csv"}:
        return jsonify({"error": "Invalid report format. Allowed: 'pdf', 'csv'."}), 400

    with get_db_connection() as conn:
        scan = conn.execute("SELECT * FROM scans WHERE id = ?", (scan_id,)).fetchone()
        if not scan:
            return jsonify({"error": "Scan not found."}), 404

        if scan["status"] != "COMPLETED":
            return jsonify({"error": f"Cannot generate report. Scan is in '{scan['status']}' state."}), 400

        deps = conn.execute("SELECT * FROM dependencies WHERE scan_id = ?", (scan_id,)).fetchall()
        vulns = conn.execute("SELECT * FROM vulnerabilities WHERE scan_id = ?", (scan_id,)).fetchall()

    # Reconstruct risk analysis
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

    # Prioritized remediation
    package_map = {}
    for v in vulns:
        package_map.setdefault(v["dependency_name"], []).append(v)

    remediation_plans = []
    for pkg_name, p_vulns in package_map.items():
        highest_sev = "LOW"
        has_fix = False
        rec_ver = None
        for pv in p_vulns:
            if pv["severity"] == "CRITICAL":
                highest_sev = "CRITICAL"
            elif pv["severity"] == "HIGH" and highest_sev != "CRITICAL":
                highest_sev = "HIGH"
            elif pv["severity"] == "MEDIUM" and highest_sev not in {"CRITICAL", "HIGH"}:
                highest_sev = "MEDIUM"
            if pv["fixed_version"]:
                has_fix = True
                rec_ver = pv["fixed_version"]

        cur_v = p_vulns[0]["dependency_version"]
        act = f"Upgrade to {rec_ver} or higher." if rec_ver else "Review advisory and assess mitigation."
        remediation_plans.append({
            "package_name": pkg_name,
            "current_version": cur_v,
            "highest_severity": highest_sev,
            "has_fix": has_fix,
            "action_summary": act
        })

    risk_summary = {
        "security_score": score,
        "posture_grade": grade,
        "posture_label": label,
        "severity_counts": sev_counts,
        "remediation_plans": remediation_plans
    }

    if report_format == "csv":
        file_path = ReportGenerator.generate_csv(
            scan_id=scan_id,
            project_name=scan["project_name"],
            dependencies=deps,
            vulnerabilities=vulns
        )
        mimetype = "text/csv"
        download_name = f"security_report_{scan_id}.csv"
    else:
        file_path = ReportGenerator.generate_pdf(
            scan_id=scan_id,
            project_name=scan["project_name"],
            scan_meta=scan,
            dependencies=deps,
            vulnerabilities=vulns,
            risk_summary=risk_summary
        )
        mimetype = "application/pdf"
        download_name = f"security_report_{scan_id}.pdf"

    # Record in reports table
    with get_db_connection() as conn:
        conn.execute(
            "INSERT INTO reports (scan_id, format, file_path) VALUES (?, ?, ?)",
            (scan_id, report_format, file_path)
        )

    return send_file(
        file_path,
        mimetype=mimetype,
        as_attachment=True,
        download_name=download_name
    )
