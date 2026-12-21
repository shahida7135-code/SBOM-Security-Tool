from typing import List, Dict, Any
from services.vulnerability_scanner import VulnerabilityRecord
from services.project_parser import DiscoveredDependency

class RiskAnalyzer:
    """
    Evaluates project risk posture, calculates aggregate metrics,
    and prioritizes vulnerabilities for developer remediation.
    """

    SEVERITY_WEIGHTS = {
        "CRITICAL": 10.0,
        "HIGH": 7.5,
        "MEDIUM": 4.5,
        "LOW": 1.5,
        "UNRATED": 2.0
    }

    @classmethod
    def analyze_risks(
        cls,
        dependencies: List[DiscoveredDependency],
        vulnerabilities: List[VulnerabilityRecord]
    ) -> Dict[str, Any]:
        """
        Analyzes the security posture of the project and prioritizes fixes.
        """
        total_deps = len(dependencies)
        total_vulns = len(vulnerabilities)

        # Count severities
        sev_counts = {
            "CRITICAL": 0,
            "HIGH": 0,
            "MEDIUM": 0,
            "LOW": 0,
            "UNRATED": 0
        }
        for v in vulnerabilities:
            sev = v.severity.upper() if v.severity.upper() in sev_counts else "UNRATED"
            sev_counts[sev] += 1

        # Calculate project security score (0-100, where 100 is completely clean)
        # Formula deducts points based on severity counts
        penalty = (
            (sev_counts["CRITICAL"] * 30.0) +
            (sev_counts["HIGH"] * 15.0) +
            (sev_counts["MEDIUM"] * 5.0) +
            (sev_counts["LOW"] * 1.5) +
            (sev_counts["UNRATED"] * 2.0)
        )
        security_score = max(0.0, round(100.0 - penalty, 1))

        # Assign letter grade
        if security_score >= 90 and sev_counts["CRITICAL"] == 0 and sev_counts["HIGH"] == 0:
            posture_grade = "A"
            posture_label = "Secure"
        elif security_score >= 75 and sev_counts["CRITICAL"] == 0:
            posture_grade = "B"
            posture_label = "Low Risk"
        elif security_score >= 60:
            posture_grade = "C"
            posture_label = "Moderate Risk"
        elif security_score >= 40:
            posture_grade = "D"
            posture_label = "Elevated Risk"
        else:
            posture_grade = "F"
            posture_label = "Critical Risk"

        # Prioritized action list
        remediation_plans = cls._generate_prioritized_remediations(vulnerabilities)

        # Top affected packages
        package_vuln_counts: Dict[str, int] = {}
        for v in vulnerabilities:
            package_vuln_counts[v.dependency_name] = package_vuln_counts.get(v.dependency_name, 0) + 1

        top_affected = sorted(
            [{"package": pkg, "count": count} for pkg, count in package_vuln_counts.items()],
            key=lambda x: x["count"],
            reverse=True
        )[:10]

        return {
            "security_score": security_score,
            "posture_grade": posture_grade,
            "posture_label": posture_label,
            "total_dependencies": total_deps,
            "total_vulnerabilities": total_vulns,
            "severity_counts": sev_counts,
            "remediation_plans": remediation_plans,
            "top_affected_packages": top_affected
        }

    @classmethod
    def _generate_prioritized_remediations(cls, vulnerabilities: List[VulnerabilityRecord]) -> List[Dict[str, Any]]:
        """
        Groups vulnerabilities by package and produces actionable upgrade advisories.
        Sorts by highest severity first and availability of fix.
        """
        package_map: Dict[str, List[VulnerabilityRecord]] = {}
        for v in vulnerabilities:
            package_map.setdefault(v.dependency_name, []).append(v)

        plans = []
        for pkg_name, vulns in package_map.items():
            highest_sev = "LOW"
            highest_rank = 0
            has_fix = False
            recommended_version = None
            cves = []

            for v in vulns:
                rank = cls.SEVERITY_WEIGHTS.get(v.severity, 1.0)
                if rank > highest_rank:
                    highest_rank = rank
                    highest_sev = v.severity
                if v.fixed_version:
                    has_fix = True
                    # Keep latest fixed version string
                    recommended_version = v.fixed_version
                if v.cve_id and v.cve_id not in cves:
                    cves.append(v.cve_id)
                elif v.vuln_id not in cves:
                    cves.append(v.vuln_id)

            current_ver = vulns[0].dependency_version
            ecosystem = vulns[0].ecosystem

            if recommended_version:
                action_text = f"Upgrade {pkg_name} from {current_ver} to {recommended_version} or latest stable release."
            else:
                action_text = f"No official fix version reported. Consider mitigating by restricting access or evaluating alternative packages."

            plans.append({
                "package_name": pkg_name,
                "current_version": current_ver,
                "ecosystem": ecosystem,
                "highest_severity": highest_sev,
                "priority_weight": highest_rank + (2.0 if has_fix else 0),
                "has_fix": has_fix,
                "recommended_version": recommended_version,
                "vulnerability_count": len(vulns),
                "affected_cves": cves[:5],
                "action_summary": action_text
            })

        # Sort plans: highest priority weight first
        plans.sort(key=lambda p: p["priority_weight"], reverse=True)
        return plans
