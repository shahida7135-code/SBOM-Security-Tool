import requests
from flask import Blueprint, jsonify
from database.db import get_db_connection
from config import Config

stats_bp = Blueprint("stats", __name__, url_prefix="/api")

@stats_bp.route("/health", methods=["GET"])
def health_check():
    """System health check verifying database and external API reachability."""
    db_ok = False
    osv_ok = False

    try:
        with get_db_connection() as conn:
            conn.execute("SELECT 1").fetchone()
            db_ok = True
    except Exception as e:
        db_err = str(e)

    try:
        r = requests.get("https://api.osv.dev/v1/vulns/GHSA-9hjg-9r4m-mvj7", timeout=5)
        osv_ok = (r.status_code == 200)
    except Exception:
        osv_ok = False

    return jsonify({
        "status": "HEALTHY" if db_ok and osv_ok else "DEGRADED",
        "components": {
            "database": "CONNECTED" if db_ok else "ERROR",
            "osv_vulnerability_api": "REACHABLE" if osv_ok else "UNREACHABLE",
            "cyclonedx_spec": Config.CYCLONEDX_SPEC_VERSION
        }
    })

@stats_bp.route("/stats/dashboard", methods=["GET"])
def dashboard_stats():
    """Aggregates global metrics across all historical scans for the Security Dashboard."""
    with get_db_connection() as conn:
        # Total projects scanned
        total_projects = conn.execute("SELECT COUNT(*) as cnt FROM scans").fetchone()["cnt"]

        # Cumulative totals
        totals = conn.execute("""
            SELECT
                COALESCE(SUM(total_dependencies), 0) as total_deps,
                COALESCE(SUM(total_vulnerabilities), 0) as total_vulns,
                COALESCE(SUM(critical_count), 0) as critical,
                COALESCE(SUM(high_count), 0) as high,
                COALESCE(SUM(medium_count), 0) as medium,
                COALESCE(SUM(low_count), 0) as low,
                COALESCE(SUM(unrated_count), 0) as unrated
            FROM scans
            WHERE status = 'COMPLETED'
        """).fetchone()

        # Recent scans
        recent_scans = conn.execute("""
            SELECT id, project_name, status, total_dependencies, total_vulnerabilities,
                   critical_count, high_count, medium_count, low_count, created_at
            FROM scans
            ORDER BY created_at DESC
            LIMIT 6
        """).fetchall()

        # Most affected packages across all scans
        top_packages = conn.execute("""
            SELECT dependency_name, COUNT(*) as vuln_count, ecosystem, MAX(severity) as max_sev
            FROM vulnerabilities
            GROUP BY dependency_name, ecosystem
            ORDER BY vuln_count DESC
            LIMIT 7
        """).fetchall()

        # Ecosystem breakdown
        ecosystems = conn.execute("""
            SELECT ecosystem, COUNT(*) as count
            FROM dependencies
            GROUP BY ecosystem
        """).fetchall()

    return jsonify({
        "metrics": {
            "total_projects": total_projects,
            "total_dependencies": totals["total_deps"],
            "total_vulnerabilities": totals["total_vulns"],
            "severity_distribution": {
                "critical": totals["critical"],
                "high": totals["high"],
                "medium": totals["medium"],
                "low": totals["low"],
                "unrated": totals["unrated"]
            }
        },
        "recent_scans": recent_scans,
        "top_vulnerable_packages": top_packages,
        "ecosystem_distribution": ecosystems
    })
