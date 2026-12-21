import React, { useEffect, useState } from 'react';
import {
  FileText,
  Download,
  ShieldCheck,
  AlertTriangle,
  FileSpreadsheet,
  CheckCircle2,
  Calendar,
  Layers,
  ArrowUpRight
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Scan, RiskSummary } from '../types';
import { RiskScoreCard } from '../components/RiskScoreCard';
import { SeverityBadge } from '../components/SeverityBadge';

interface ReportsPageProps {
  activeScan: Scan | null;
}

export const ReportsPage: React.FC<ReportsPageProps> = ({ activeScan }) => {
  const [riskSummary, setRiskSummary] = useState<RiskSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeScan) return;
    const fetchScanData = async () => {
      try {
        setLoading(true);
        const data = await apiClient.getScan(activeScan.id);
        if (data.risk_summary) {
          setRiskSummary(data.risk_summary);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchScanData();
  }, [activeScan?.id]);

  if (!activeScan) {
    return (
      <div className="flex-1 p-8 flex items-center justify-center">
        <div className="text-center space-y-3">
          <FileText className="w-10 h-10 text-slate-600 mx-auto" />
          <h3 className="text-base font-mono text-slate-300">No Active Scan Selected</h3>
          <p className="text-xs text-slate-500 font-mono">Select a scan from Scan History or start a New Scan.</p>
        </div>
      </div>
    );
  }

  const pdfUrl = apiClient.getReportDownloadUrl(activeScan.id, 'pdf');
  const csvUrl = apiClient.getReportDownloadUrl(activeScan.id, 'csv');

  return (
    <div className="flex-1 p-8 overflow-y-auto space-y-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-cyber-border pb-6">
        <div>
          <h2 className="text-2xl font-bold font-mono tracking-tight text-white flex items-center gap-2">
            Security Audit & Compliance Reports
          </h2>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            Audit Deliverables for College Evaluation, Stakeholders & Compliance
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          <a
            href={csvUrl}
            download
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-cyber-darker hover:bg-slate-800 text-slate-200 border border-cyber-border text-xs font-semibold font-mono transition"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            Download CSV Export
          </a>

          <a
            href={pdfUrl}
            download
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold font-mono shadow-lg shadow-sky-900/30 transition"
          >
            <FileText className="w-4 h-4" />
            Download PDF Report
          </a>
        </div>
      </div>

      {/* Executive Security Summary Card */}
      {riskSummary && <RiskScoreCard summary={riskSummary} />}

      {/* Report Structure & Methodology Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg space-y-3">
          <h3 className="text-sm font-semibold font-mono text-white flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Report Inclusions & Standards
          </h3>
          <ul className="text-xs text-slate-300 space-y-2 list-disc list-inside font-mono">
            <li>Full Software Bill of Materials (CycloneDX v1.5 JSON).</li>
            <li>Real-world CVE and GHSA cross-references.</li>
            <li>CVSS v3.1 base scores and attack vector strings.</li>
            <li>Direct vs Transitive dependency demarcation.</li>
            <li>Authoritative vendor patches and fixed versions.</li>
            <li>Actionable developer remediation roadmap.</li>
          </ul>
        </div>

        <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg space-y-3">
          <h3 className="text-sm font-semibold font-mono text-white flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" /> Scope & Scan Limitations
          </h3>
          <ul className="text-xs text-slate-300 space-y-2 font-mono">
            <li>
              <b>Ecosystems Audited:</b> Python (PyPI) and JavaScript (npm).
            </li>
            <li>
              <b>Vulnerability Feeds:</b> OSV.dev Open Source Vulnerabilities.
            </li>
            <li>
              <b>Zero-Day Notice:</b> Known CVE lookup does not replace manual penetration testing or code review.
            </li>
            <li>
              <b>Unpinned Packages:</b> Manifests without exact pinned versions cannot be reliably verified for CVE status.
            </li>
          </ul>
        </div>
      </div>

      {/* Prioritized Remediation Roadmap Preview */}
      {riskSummary?.remediation_plans && riskSummary.remediation_plans.length > 0 && (
        <div className="bg-cyber-darker border border-cyber-border rounded-xl shadow-xl overflow-hidden">
          <div className="p-5 border-b border-cyber-border">
            <h3 className="text-sm font-semibold font-mono text-white">
              Prioritized Remediation Roadmap Preview
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Ranked by CVSS severity and official patch availability.
            </p>
          </div>

          <div className="divide-y divide-cyber-border/60">
            {riskSummary.remediation_plans.map((plan, idx) => (
              <div key={idx} className="p-4 flex items-center justify-between gap-4 text-xs font-mono">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-sm">{plan.package_name}</span>
                    <span className="text-slate-400">({plan.current_version})</span>
                    <SeverityBadge severity={plan.highest_severity} size="sm" showScore={false} />
                  </div>
                  <p className="text-slate-300 text-xs font-sans">{plan.action_summary}</p>
                </div>

                {plan.has_fix && plan.recommended_version && (
                  <div className="text-right flex-shrink-0">
                    <span className="text-[10px] text-slate-400 block uppercase">Target Upgrade</span>
                    <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" /> v{plan.recommended_version}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
