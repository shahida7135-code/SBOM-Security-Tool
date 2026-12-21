import React, { useEffect, useState } from 'react';
import { Search, Filter, Package, AlertCircle, ShieldCheck, ShieldAlert, FileText, CheckCircle2 } from 'lucide-react';
import { apiClient } from '../api/client';
import { Dependency, Scan } from '../types';
import { EcosystemBadge } from '../components/EcosystemBadge';
import { SeverityBadge } from '../components/SeverityBadge';

interface DependenciesPageProps {
  activeScan: Scan | null;
  onSelectVulnerabilitiesTab: () => void;
}

export const DependenciesPage: React.FC<DependenciesPageProps> = ({ activeScan, onSelectVulnerabilitiesTab }) => {
  const [dependencies, setDependencies] = useState<Dependency[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [ecosystem, setEcosystem] = useState('');
  const [isDirect, setIsDirect] = useState('');
  const [vulnerableOnly, setVulnerableOnly] = useState(false);

  const fetchDependencies = async () => {
    if (!activeScan) return;
    try {
      setLoading(true);
      const res = await apiClient.getDependencies(activeScan.id, {
        ecosystem,
        is_direct: isDirect,
        search,
        vulnerable_only: vulnerableOnly,
      });
      setDependencies(res.dependencies || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDependencies();
  }, [activeScan?.id, ecosystem, isDirect, vulnerableOnly]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchDependencies();
  };

  if (!activeScan) {
    return (
      <div className="flex-1 p-8 flex items-center justify-center">
        <div className="text-center space-y-3">
          <Package className="w-10 h-10 text-slate-600 mx-auto" />
          <h3 className="text-base font-mono text-slate-300">No Active Scan Selected</h3>
          <p className="text-xs text-slate-500 font-mono">Select a scan from Scan History or start a New Scan.</p>
        </div>
      </div>
    );
  }

  const directCount = dependencies.filter((d) => d.is_direct).length;
  const transitiveCount = dependencies.length - directCount;
  const vulnerableCount = dependencies.filter((d) => d.vuln_count > 0).length;

  return (
    <div className="flex-1 p-8 overflow-y-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold font-mono tracking-tight text-white flex items-center gap-2">
            Dependency Inventory (SBOM Components)
          </h2>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            Target: <b className="text-sky-300">{activeScan.project_name}</b> &bull; Scan ID: <code className="text-slate-300">{activeScan.id}</code>
          </p>
        </div>

        {/* Quick summary metrics */}
        <div className="flex items-center gap-3 font-mono text-xs">
          <div className="px-3 py-1.5 rounded-lg bg-cyber-darker border border-cyber-border text-slate-300">
            Total: <b className="text-white">{dependencies.length}</b>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-cyber-darker border border-cyber-border text-slate-300">
            Direct: <b className="text-sky-400">{directCount}</b>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-cyber-darker border border-cyber-border text-slate-300">
            Transitive: <b className="text-slate-400">{transitiveCount}</b>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-cyber-darker border border-red-900/40 text-red-400">
            Vulnerable: <b>{vulnerableCount}</b>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-xl bg-cyber-darker border border-cyber-border shadow-lg flex flex-wrap items-center justify-between gap-4">
        <form onSubmit={handleSearchSubmit} className="flex-1 min-w-[240px] relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search package name, version, or manifest..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-lg bg-cyber-darkest border border-cyber-border text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
          />
        </form>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          {/* Ecosystem filter */}
          <select
            value={ecosystem}
            onChange={(e) => setEcosystem(e.target.value)}
            className="px-3 py-2 rounded-lg bg-cyber-darkest border border-cyber-border text-slate-300 font-mono text-xs focus:outline-none focus:border-sky-500"
          >
            <option value="">All Ecosystems</option>
            <option value="PyPI">PyPI (Python)</option>
            <option value="npm">npm (JavaScript)</option>
          </select>

          {/* Relationship filter */}
          <select
            value={isDirect}
            onChange={(e) => setIsDirect(e.target.value)}
            className="px-3 py-2 rounded-lg bg-cyber-darkest border border-cyber-border text-slate-300 font-mono text-xs focus:outline-none focus:border-sky-500"
          >
            <option value="">All Relationships</option>
            <option value="1">Direct Dependencies Only</option>
            <option value="0">Transitive Dependencies Only</option>
          </select>

          {/* Vulnerable toggle */}
          <button
            type="button"
            onClick={() => setVulnerableOnly(!vulnerableOnly)}
            className={`px-3 py-2 rounded-lg font-mono text-xs font-semibold flex items-center gap-1.5 transition border ${
              vulnerableOnly
                ? 'bg-rose-950/60 text-rose-300 border-rose-700/60 shadow'
                : 'bg-cyber-darkest text-slate-400 border-cyber-border hover:text-white'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            Vulnerable Only
          </button>
        </div>
      </div>

      {/* Dependencies Table */}
      <div className="bg-cyber-darker border border-cyber-border rounded-xl shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cyber-darkest text-slate-400 font-mono uppercase text-[10px] tracking-wider border-b border-cyber-border">
              <tr>
                <th className="py-3 px-5">Component Name</th>
                <th className="py-3 px-5">Version</th>
                <th className="py-3 px-5">Ecosystem</th>
                <th className="py-3 px-5">Relationship</th>
                <th className="py-3 px-5">Package URL (PURL)</th>
                <th className="py-3 px-5">Manifest Origin</th>
                <th className="py-3 px-5">CVE Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cyber-border/60">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 font-mono">
                    Filtering dependency records...
                  </td>
                </tr>
              ) : dependencies.length > 0 ? (
                dependencies.map((dep) => {
                  const isUnpinned = !dep.version || dep.version === 'UNKNOWN';

                  return (
                    <tr key={dep.id} className="hover:bg-slate-800/40 transition">
                      <td className="py-3.5 px-5 font-bold font-mono text-white">
                        {dep.name}
                      </td>
                      <td className="py-3.5 px-5 font-mono">
                        {isUnpinned ? (
                          <span className="text-amber-400 flex items-center gap-1 text-[11px]" title="Exact version not pinned in manifest">
                            <AlertCircle className="w-3.5 h-3.5" /> Unpinned
                          </span>
                        ) : (
                          <span className="text-slate-300">{dep.version}</span>
                        )}
                      </td>
                      <td className="py-3.5 px-5">
                        <EcosystemBadge ecosystem={dep.ecosystem} />
                      </td>
                      <td className="py-3.5 px-5 font-mono text-[11px]">
                        {dep.is_direct ? (
                          <span className="px-2 py-0.5 rounded bg-sky-950/60 text-sky-400 border border-sky-800/40">
                            Direct
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-slate-800/80 text-slate-400 border border-slate-700/40">
                            Transitive
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 font-mono text-slate-400 text-[11px] max-w-[200px] truncate" title={dep.purl}>
                        {dep.purl || 'N/A'}
                      </td>
                      <td className="py-3.5 px-5 font-mono text-slate-400 text-[11px]">
                        {dep.manifest_file || 'manifest'}
                      </td>
                      <td className="py-3.5 px-5">
                        {dep.vuln_count > 0 ? (
                          <button
                            onClick={onSelectVulnerabilitiesTab}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-red-950/70 text-red-400 border border-red-700/60 font-mono text-xs font-bold hover:bg-red-900/60 transition"
                            title="Click to view full vulnerabilities"
                          >
                            <ShieldAlert className="w-3.5 h-3.5" />
                            {dep.vuln_count} {dep.vuln_count === 1 ? 'Advisory' : 'Advisories'}
                            {dep.max_severity && (
                              <span className="text-[10px] uppercase font-normal opacity-90">({dep.max_severity})</span>
                            )}
                          </button>
                        ) : isUnpinned ? (
                          <span className="text-slate-500 font-mono text-[11px]">
                            Check Unavailable
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-emerald-400 font-mono text-xs font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Clean (0 CVEs)
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 font-mono">
                    No dependencies found matching the selected filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
