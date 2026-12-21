import { Scan, Dependency, Vulnerability, DashboardStats, SbomResponse, RiskSummary } from '../types';

const API_BASE = import.meta.env.VITE_API_BASE || 
  (typeof window !== 'undefined' && window.location.origin.includes(':5000') ? '/api' : 'http://127.0.0.1:5000/api');

export const apiClient = {
  // System Health
  async getHealth(): Promise<{ status: string; components: any }> {
    const res = await fetch(`${API_BASE}/health`);
    if (!res.ok) throw new Error('Failed to fetch system health');
    return res.json();
  },

  // Dashboard Aggregates
  async getDashboardStats(): Promise<DashboardStats> {
    const res = await fetch(`${API_BASE}/stats/dashboard`);
    if (!res.ok) throw new Error('Failed to fetch dashboard statistics');
    return res.json();
  },

  // Scans
  async listScans(): Promise<{ scans: Scan[] }> {
    const res = await fetch(`${API_BASE}/scans`);
    if (!res.ok) throw new Error('Failed to list scans');
    return res.json();
  },

  async getScan(scanId: string): Promise<{ scan: Scan; risk_summary?: RiskSummary }> {
    const res = await fetch(`${API_BASE}/scans/${scanId}`);
    if (!res.ok) throw new Error(`Scan not found: ${scanId}`);
    return res.json();
  },

  async deleteScan(scanId: string): Promise<{ message: string }> {
    const res = await fetch(`${API_BASE}/scans/${scanId}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete scan');
    return res.json();
  },

  async uploadScan(file: File, projectName?: string): Promise<{ scan_id: string; status: string; message: string }> {
    const formData = new FormData();
    formData.append('file', file);
    if (projectName) {
      formData.append('project_name', projectName);
    }

    const res = await fetch(`${API_BASE}/scans`, {
      method: 'POST',
      body: formData,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Upload failed' }));
      throw new Error(err.error || 'Failed to submit scan');
    }

    return res.json();
  },

  // Dependencies
  async getDependencies(
    scanId: string,
    params?: { ecosystem?: string; is_direct?: string; search?: string; vulnerable_only?: boolean }
  ): Promise<{ scan_id: string; count: number; dependencies: Dependency[] }> {
    const query = new URLSearchParams();
    if (params?.ecosystem) query.set('ecosystem', params.ecosystem);
    if (params?.is_direct !== undefined && params.is_direct !== '') query.set('is_direct', params.is_direct);
    if (params?.search) query.set('search', params.search);
    if (params?.vulnerable_only) query.set('vulnerable_only', 'true');

    const res = await fetch(`${API_BASE}/scans/${scanId}/dependencies?${query.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch dependencies');
    return res.json();
  },

  // Vulnerabilities
  async getVulnerabilities(
    scanId: string,
    params?: { severity?: string; package?: string; search?: string; has_fix?: boolean }
  ): Promise<{ scan_id: string; count: number; vulnerabilities: Vulnerability[] }> {
    const query = new URLSearchParams();
    if (params?.severity) query.set('severity', params.severity);
    if (params?.package) query.set('package', params.package);
    if (params?.search) query.set('search', params.search);
    if (params?.has_fix) query.set('has_fix', 'true');

    const res = await fetch(`${API_BASE}/scans/${scanId}/vulnerabilities?${query.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch vulnerabilities');
    return res.json();
  },

  async getVulnerabilityDetail(scanId: string, vulnDbId: number): Promise<{ vulnerability: Vulnerability }> {
    const res = await fetch(`${API_BASE}/scans/${scanId}/vulnerabilities/${vulnDbId}`);
    if (!res.ok) throw new Error('Failed to fetch vulnerability details');
    return res.json();
  },

  // CycloneDX SBOM
  async getSbom(scanId: string): Promise<SbomResponse> {
    const res = await fetch(`${API_BASE}/scans/${scanId}/sbom`);
    if (!res.ok) throw new Error('Failed to fetch CycloneDX SBOM');
    return res.json();
  },

  getSbomDownloadUrl(scanId: string): string {
    return `${API_BASE}/scans/${scanId}/sbom/download`;
  },

  // Reports
  getReportDownloadUrl(scanId: string, format: 'pdf' | 'csv'): string {
    return `${API_BASE}/scans/${scanId}/report?format=${format}`;
  }
};
