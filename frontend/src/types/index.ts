export type SeverityLevel = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'UNRATED';

export interface Scan {
  id: string;
  project_name: string;
  file_name?: string;
  file_size?: number;
  status: 'PENDING' | 'EXTRACTING' | 'PARSING' | 'GENERATING_SBOM' | 'SCANNING_VULNS' | 'COMPLETED' | 'FAILED';
  status_message?: string;
  total_dependencies: number;
  total_vulnerabilities: number;
  critical_count: number;
  high_count: number;
  medium_count: number;
  low_count: number;
  unrated_count: number;
  sbom_path?: string;
  created_at: string;
  completed_at?: string;
  error_message?: string;
}

export interface Dependency {
  id: number;
  scan_id: string;
  name: string;
  version: string;
  version_raw?: string;
  ecosystem: 'PyPI' | 'npm' | string;
  is_direct: number | boolean;
  purl?: string;
  license?: string;
  manifest_file?: string;
  vuln_count: number;
  max_severity?: SeverityLevel | string;
}

export interface Vulnerability {
  id: number;
  scan_id: string;
  dependency_id?: number;
  dependency_name: string;
  dependency_version: string;
  ecosystem: string;
  vuln_id: string;
  cve_id?: string;
  aliases: string[];
  summary: string;
  details?: string;
  severity: SeverityLevel;
  cvss_score?: number;
  cvss_vector?: string;
  affected_range?: string;
  fixed_version?: string;
  references: string[];
  database_source: string;
  published_at?: string;
}

export interface RemediationPlan {
  package_name: string;
  current_version: string;
  highest_severity: SeverityLevel;
  has_fix: boolean;
  recommended_version?: string;
  action_summary: string;
}

export interface RiskSummary {
  security_score: number;
  posture_grade: 'A' | 'B' | 'C' | 'D' | 'F';
  posture_label: string;
  severity_counts: {
    CRITICAL: number;
    HIGH: number;
    MEDIUM: number;
    LOW: number;
    UNRATED: number;
  };
  remediation_plans?: RemediationPlan[];
  top_affected_packages?: Array<{ package: string; count: number }>;
}

export interface DashboardMetrics {
  total_projects: number;
  total_dependencies: number;
  total_vulnerabilities: number;
  severity_distribution: {
    critical: number;
    high: number;
    medium: number;
    low: number;
    unrated: number;
  };
}

export interface DashboardStats {
  metrics: DashboardMetrics;
  recent_scans: Scan[];
  top_vulnerable_packages: Array<{
    dependency_name: string;
    vuln_count: number;
    ecosystem: string;
    max_sev: string;
  }>;
  ecosystem_distribution: Array<{
    ecosystem: string;
    count: number;
  }>;
}

export interface SbomResponse {
  scan_id: string;
  project_name: string;
  spec_version: string;
  bom_format: string;
  is_schema_valid: boolean;
  validation_message: string;
  component_count: number;
  sbom: any;
}
