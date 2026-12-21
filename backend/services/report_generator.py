import csv
import json
from pathlib import Path
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional

from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable, KeepTogether
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch

from config import Config

class ReportGenerator:
    """
    Generates professional PDF security audit reports and CSV vulnerability data exports.
    """

    @classmethod
    def generate_csv(
        cls,
        scan_id: str,
        project_name: str,
        dependencies: List[Dict[str, Any]],
        vulnerabilities: List[Dict[str, Any]],
        output_path: Optional[str] = None
    ) -> str:
        """Generates a comprehensive CSV export file."""
        if not output_path:
            out_dir = Path(Config.REPORT_FOLDER) / scan_id
            out_dir.mkdir(parents=True, exist_ok=True)
            output_path = str(out_dir / f"security_report_{scan_id}.csv")

        with open(output_path, "w", newline="", encoding="utf-8") as f:
            writer = csv.writer(f)

            # Metadata header
            writer.writerow(["# SBOM-Based Software Supply Chain Security Assessment Report"])
            writer.writerow(["# Scan ID", scan_id])
            writer.writerow(["# Project Name", project_name])
            writer.writerow(["# Generated At", datetime.now(timezone.utc).isoformat()])
            writer.writerow(["# Data Source", "OSV.dev Vulnerability Database, CycloneDX 1.5"])
            writer.writerow([])

            # Vulnerability Table
            writer.writerow([
                "Vulnerability ID",
                "CVE ID",
                "Package Name",
                "Installed Version",
                "Ecosystem",
                "Severity",
                "CVSS Score",
                "Fixed Version",
                "Affected Range",
                "Summary"
            ])

            for v in vulnerabilities:
                writer.writerow([
                    v.get("vuln_id", ""),
                    v.get("cve_id", "") or "N/A",
                    v.get("dependency_name", ""),
                    v.get("dependency_version", ""),
                    v.get("ecosystem", ""),
                    v.get("severity", "UNRATED"),
                    v.get("cvss_score", "") if v.get("cvss_score") is not None else "N/A",
                    v.get("fixed_version", "") or "None available",
                    v.get("affected_range", "") or "N/A",
                    (v.get("summary", "") or "").replace("\n", " ").strip()
                ])

            writer.writerow([])
            writer.writerow(["# COMPLETE DEPENDENCY INVENTORY"])
            writer.writerow([
                "Package Name",
                "Version",
                "Ecosystem",
                "Dependency Type",
                "Package URL (PURL)",
                "Manifest Origin",
                "Vulnerabilities Found"
            ])

            for d in dependencies:
                writer.writerow([
                    d.get("name", ""),
                    d.get("version", ""),
                    d.get("ecosystem", ""),
                    "Direct" if d.get("is_direct") else "Transitive",
                    d.get("purl", ""),
                    d.get("manifest_file", ""),
                    d.get("vuln_count", 0)
                ])

        return output_path

    @classmethod
    def generate_pdf(
        cls,
        scan_id: str,
        project_name: str,
        scan_meta: Dict[str, Any],
        dependencies: List[Dict[str, Any]],
        vulnerabilities: List[Dict[str, Any]],
        risk_summary: Dict[str, Any],
        output_path: Optional[str] = None
    ) -> str:
        """Generates an executive PDF report using ReportLab."""
        if not output_path:
            out_dir = Path(Config.REPORT_FOLDER) / scan_id
            out_dir.mkdir(parents=True, exist_ok=True)
            output_path = str(out_dir / f"security_report_{scan_id}.pdf")

        doc = SimpleDocTemplate(
            output_path,
            pagesize=letter,
            rightMargin=36,
            leftMargin=36,
            topMargin=36,
            bottomMargin=36
        )

        styles = getSampleStyleSheet()
        
        # Custom palette styling
        title_style = ParagraphStyle(
            'DocTitle',
            parent=styles['Heading1'],
            fontSize=20,
            leading=24,
            textColor=colors.HexColor('#0f172a'),
            spaceAfter=6
        )
        
        subtitle_style = ParagraphStyle(
            'DocSubTitle',
            parent=styles['Normal'],
            fontSize=10,
            textColor=colors.HexColor('#475569'),
            spaceAfter=14
        )
        
        section_heading = ParagraphStyle(
            'SecHeading',
            parent=styles['Heading2'],
            fontSize=13,
            leading=16,
            textColor=colors.HexColor('#1e293b'),
            spaceBefore=12,
            spaceAfter=6
        )

        body_style = ParagraphStyle(
            'BodyText',
            parent=styles['Normal'],
            fontSize=9,
            leading=12,
            textColor=colors.HexColor('#334155')
        )

        elements = []

        # Header Title
        elements.append(Paragraph("SBOM & Software Supply Chain Vulnerability Assessment", title_style))
        elements.append(Paragraph(
            f"<b>Project:</b> {project_name} &nbsp;|&nbsp; <b>Scan ID:</b> {scan_id} &nbsp;|&nbsp; "
            f"<b>Generated:</b> {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}",
            subtitle_style
        ))
        elements.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor('#0284c7'), spaceAfter=12))

        # Executive Summary Box
        elements.append(Paragraph("Executive Summary & Risk Metrics", section_heading))
        
        grade = risk_summary.get("posture_grade", "N/A")
        label = risk_summary.get("posture_label", "N/A")
        score = risk_summary.get("security_score", 0.0)
        sev_counts = risk_summary.get("severity_counts", {})

        summary_data = [
            ["Security Posture Grade", f"{grade} ({label})", "Total Dependencies", str(len(dependencies))],
            ["Overall Security Score", f"{score} / 100", "Total Vulnerabilities", str(len(vulnerabilities))],
            ["Critical Severity", str(sev_counts.get("CRITICAL", 0)), "Medium Severity", str(sev_counts.get("MEDIUM", 0))],
            ["High Severity", str(sev_counts.get("HIGH", 0)), "Low / Unrated", f"{sev_counts.get('LOW', 0)} / {sev_counts.get('UNRATED', 0)}"]
        ]

        summary_table = Table(summary_data, colWidths=[130, 140, 130, 140])
        summary_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#f8fafc')),
            ('TEXTCOLOR', (0, 0), (-1, -1), colors.HexColor('#0f172a')),
            ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
            ('FONTSIZE', (0, 0), (-1, -1), 9),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
            ('TOPPADDING', (0, 0), (-1, -1), 5),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
            ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
            ('FONTNAME', (2, 0), (2, -1), 'Helvetica-Bold'),
        ]))
        elements.append(summary_table)
        elements.append(Spacer(1, 14))

        # SBOM Specification Summary
        elements.append(Paragraph("Software Bill of Materials (SBOM) Summary", section_heading))
        direct_count = sum(1 for d in dependencies if d.get("is_direct"))
        trans_count = len(dependencies) - direct_count
        
        sbom_data = [
            ["Standard Specification", "CycloneDX v1.5 JSON", "Direct Dependencies", str(direct_count)],
            ["Schema Validation", "Validated (Official CycloneDX Schema)", "Transitive Dependencies", str(trans_count)],
            ["Primary Data Source", "OSV.dev Open Source Vulnerabilities", "Supported Ecosystems", "PyPI, npm"]
        ]
        sbom_table = Table(sbom_data, colWidths=[130, 140, 130, 140])
        sbom_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#f1f5f9')),
            ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
            ('FONTSIZE', (0, 0), (-1, -1), 8.5),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
            ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
            ('FONTNAME', (2, 0), (2, -1), 'Helvetica-Bold'),
            ('PADDING', (0, 0), (-1, -1), 4),
        ]))
        elements.append(sbom_table)
        elements.append(Spacer(1, 14))

        # Vulnerabilities Table
        elements.append(Paragraph("Detected Vulnerability Findings", section_heading))
        
        if not vulnerabilities:
            elements.append(Paragraph("<i>No known vulnerabilities were detected across the analyzed dependencies in official sources checked.</i>", body_style))
        else:
            vuln_table_data = [
                ["ID / CVE", "Package", "Version", "Severity", "CVSS", "Fixed In"]
            ]
            for v in vulnerabilities[:30]:  # Up to top 30 in PDF
                cve = v.get("cve_id") or v.get("vuln_id", "")
                pkg = v.get("dependency_name", "")
                ver = v.get("dependency_version", "")
                sev = v.get("severity", "UNRATED")
                cvss_str = f"{v.get('cvss_score'):.1f}" if v.get("cvss_score") is not None else "N/A"
                fixed = v.get("fixed_version") or "None"

                vuln_table_data.append([
                    Paragraph(f"<b>{cve}</b>", body_style),
                    Paragraph(pkg, body_style),
                    ver,
                    sev,
                    cvss_str,
                    fixed
                ])

            v_table = Table(vuln_table_data, colWidths=[140, 120, 70, 70, 50, 90])
            v_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1e293b')),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, 0), 8.5),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
                ('TOPPADDING', (0, 0), (-1, -1), 4),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e2e8f0')),
            ]))
            elements.append(v_table)

        elements.append(Spacer(1, 14))

        # Prioritized Remediation Guidance
        elements.append(Paragraph("Remediation & Action Plan", section_heading))
        remediation_plans = risk_summary.get("remediation_plans", [])
        if not remediation_plans:
            elements.append(Paragraph("All dependencies appear clean based on official advisories. Continue routine CI/CD scanning.", body_style))
        else:
            rem_table_data = [["Package", "Severity", "Action Recommendation"]]
            for p in remediation_plans[:15]:
                rem_table_data.append([
                    Paragraph(f"<b>{p['package_name']}</b> ({p['current_version']})", body_style),
                    p["highest_severity"],
                    Paragraph(p["action_summary"], body_style)
                ])

            rem_table = Table(rem_table_data, colWidths=[140, 80, 320])
            rem_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#334155')),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, 0), 8.5),
                ('PADDING', (0, 0), (-1, -1), 4),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e2e8f0')),
            ]))
            elements.append(rem_table)

        elements.append(Spacer(1, 14))

        # Disclaimers & Methodology
        elements.append(Paragraph("Audit Methodology & Disclaimer", section_heading))
        elements.append(Paragraph(
            "This report was generated using Software Composition Analysis (SCA) principles. Dependency versions are checked "
            "against publicly disclosed vulnerability feeds via the OSV.dev database. The absence of reported vulnerabilities "
            "does not guarantee zero defect or immunity from zero-day exploits. Unpinned dependencies cannot be audited "
            "for exact vulnerability status. Generated for educational and cybersecurity engineering research.",
            ParagraphStyle('Disclaimer', parent=styles['Normal'], fontSize=7.5, leading=10, textColor=colors.HexColor('#64748b'))
        ))

        doc.build(elements)
        return output_path
