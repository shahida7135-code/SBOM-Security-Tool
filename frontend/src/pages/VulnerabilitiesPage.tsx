import React, { useEffect, useState } from 'react';
import { Search, ShieldAlert, Filter, CheckCircle2, AlertTriangle, ExternalLink, ShieldCheck, ChevronRight } from 'lucide-react';
import { apiClient } from '../api/client';
import { Vulnerability, Scan } from '../types';
import { SeverityBadge } from '../components/SeverityBadge';
import { EcosystemBadge } from '../components/EcosystemBadge';
import { VulnerabilityModal } from '../components/VulnerabilityModal';

interface VulnerabilitiesPageProps {
  activeScan: Scan | null;
}

export const VulnerabilitiesPage: React.FC<VulnerabilitiesPageProps> = ({ activeScan }) => {
  const [vulnerabilities, setVulnerabilities] = useState<Vulnerability[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedVuln, setSelectedVuln] = useState<Vulnerability | null>(null);

  // Filters
  const [severityFilter, setSeverityFilter] = useState('');
  const [search, setSearch] = useState('');
  const [hasFix, setHasFix] = useState(false);

  const fetchVulnerabilities = async () => {
    if (!activeScan) return;
    try {
      setLoading(true);
      const res = await apiClient.getVulnerabilities(activeScan.id, {
        severity: severityFilter,
        search,
        has_fix: hasFix,
      });
      setVulnerabilities(res.vulnerabilities || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVulnerabilities();
  }, [activeScan?.id, severityFilter, hasFix]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchVulnerabilities();
  };

  if (!activeScan) {
    return (
      <div className="flex-1 p-8 flex items-center justify-center">
        <div className="text-center space-y-3">
          <ShieldAlert className="w-10 h-10 text-slate-600 mx-auto" />
          <h3 className="text-base font-mono text-slate-300">No Active Scan Selected</h3>
          <p className="text-xs text-slate-500 font-mono">Select a scan from Scan History or start a New Scan.</p>
        </div>
      </div>
    );
  }

  const sevPills = [
    { label: 'All', value: '' },
    { label: 'Critical', value: 'CRITICAL', color: 'hover:border-red-500' },
    { label: 'High', value: 'HIGH', color: 'hover:border-orange-500' },
    { label: 'Medium', value: 'MEDIUM', color: 'hover:border-amber-400' },
    { label: 'Low', value: 'LOW', color: 'hover:border-blue-500' },
    { label: 'Unrated', value: 'UNRATED', color: 'hover:border-slate-500' },
  ];

  return (
    <div className="flex-1 p-8 overflow-y-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold font-mono tracking-tight text-white flex items-center gap-2">
            Vulnerability Findings & Advisories
          </h2>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            Target: <b className="text-sky-300">{activeScan.project_name}</b> &bull; Database: <span className="text-emerald-400">OSV.dev (Live Records)</span>
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="px-3 py-1.5 rounded-lg bg-cyber-darker border border-cyber-border text-slate-300">
            Total Findings: <b className="text-white">{vulnerabilities.length}</b>
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-xl bg-cyber-darker border border-cyber-border shadow-lg space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <form onSubmit={handleSearchSubmit} className="flex-1 min-w-[240px] relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search CVE ID, GHSA ID, package, or summary..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-lg bg-cyber-darkest border border-cyber-border text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
            />
          </form>

          {/* Has Fix Toggle */}
          <button
            type="button"
            onClick={() => setHasFix(!hasFix)}
            className={`px-3 py-2 rounded-lg font-mono text-xs font-semibold flex items-center gap-1.5 transition border ${
              hasFix
                ? 'bg-emerald-950/60 text-emerald-300 border-emerald-700/60 shadow'
                : 'bg-cyber-darkest text-slate-400 border-cyber-border hover:text-white'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Fix Available Only
          </button>
        </div>

        {/* Severity Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-cyber-border/70">
          <span className="text-xs font-mono text-slate-400 mr-2 flex items-center gap-1">
            <Filter className="w-3 h-3" /> Severity:
          </span>
          {sevPills.map((pill) => (
            <button
              key={pill.value}
              onClick={() => setSeverityFilter(pill.value)}
              className={`px-3 py-1 rounded-md text-xs font-mono font-medium transition border ${
                severityFilter === pill.value
                  ? 'bg-sky-600/30 text-sky-300 border-sky-500 shadow-sm'
                  : 'bg-cyber-darkest text-slate-400 border-cyber-border hover:text-slate-200'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {/* Vulnerabilities Table */}
      <div className="bg-cyber-darker border border-cyber-border rounded-xl shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cyber-darkest text-slate-400 font-mono uppercase text-[10px] tracking-wider border-b border-cyber-border">
              <tr>
                <th className="py-3 px-5">Vulnerability ID / CVE</th>
                <th className="py-3 px-5">Severity</th>
                <th className="py-3 px-5">CVSS</th>
                <th className="py-3 px-5">Affected Component</th>
                <th className="py-3 px-5">Fixed Version</th>
                <th className="py-3 px-5">Summary</th>
                <th className="py-3 px-5 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cyber-border/60">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 font-mono">
                    Querying vulnerability findings...
                  </td>
                </tr>
              ) : vulnerabilities.length > 0 ? (
                vulnerabilities.map((vuln) => {
                  const displayId = vuln.cve_id || vuln.vuln_id;

                  return (
                    <tr
                      key={vuln.id}
                      onClick={() => setSelectedVuln(vuln)}
                      className="hover:bg-slate-800/50 cursor-pointer transition"
                    >
                      <td className="py-3.5 px-5 font-bold font-mono text-sky-400">
                        {displayId}
                        {vuln.cve_id && vuln.vuln_id !== vuln.cve_id && (
                          <span className="block text-[10px] font-normal text-slate-500">
                            {vuln.vuln_id}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5">
                        <SeverityBadge severity={vuln.severity} showScore={false} size="sm" />
                      </td>
                      <td className="py-3.5 px-5 font-mono font-bold">
                        {vuln.cvss_score !== undefined && vuln.cvss_score !== null ? (
                          <span className="text-white">{vuln.cvss_score.toFixed(1)}</span>
                        ) : (
                          <span className="text-slate-500 font-normal">N/A</span>
                        )}
                      </td>
                      <td className="py-3.5 px-5">
                        <div className="font-mono font-semibold text-white">
                          {vuln.dependency_name}
                        </div>
                        <div className="text-[10px] font-mono text-red-400">
                          v{vuln.dependency_version}
                        </div>
                      </td>
                      <td className="py-3.5 px-5 font-mono">
                        {vuln.fixed_version ? (
                          <span className="text-emerald-400 flex items-center gap-1 font-semibold">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            {vuln.fixed_version}
                          </span>
                        ) : (
                          <span className="text-slate-500 text-[11px]">None reported</span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 max-w-[280px] truncate text-slate-300">
                        {vuln.summary || 'Click to view full advisory'}
                      </td>
                      <td className="py-3.5 px-5 text-right text-slate-400">
                        <ChevronRight className="w-4 h-4 ml-auto" />
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 font-mono">
                    No vulnerabilities found matching criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Advisory Modal */}
      <VulnerabilityModal
        vulnerability={selectedVuln}
        onClose={() => setSelectedVuln(null)}
      />
    </div>
  );
};
