import React, { useEffect, useState } from 'react';
import {
  ShieldAlert,
  Package,
  Layers,
  ArrowUpRight,
  PlusCircle,
  FileText,
  AlertTriangle,
  RefreshCw,
  FolderGit2
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { apiClient } from '../api/client';
import { DashboardStats, Scan } from '../types';
import { SeverityBadge } from '../components/SeverityBadge';
import { EcosystemBadge } from '../components/EcosystemBadge';

interface DashboardPageProps {
  onNewScan: () => void;
  onSelectScan: (scan: Scan) => void;
}

const SEVERITY_COLORS = {
  critical: '#ef4444',
  high: '#f97316',
  medium: '#eab308',
  low: '#3b82f6',
  unrated: '#64748b',
};

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNewScan, onSelectScan }) => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await apiClient.getDashboardStats();
      setStats(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load dashboard metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading && !stats) {
    return (
      <div className="flex-1 p-8 flex items-center justify-center">
        <div className="text-center space-y-3">
          <RefreshCw className="w-8 h-8 text-sky-400 animate-spin mx-auto" />
          <p className="text-sm font-mono text-slate-400">Loading live security metrics...</p>
        </div>
      </div>
    );
  }

  const metrics = stats?.metrics;
  const sevDist = metrics?.severity_distribution;

  const pieData = sevDist
    ? [
        { name: 'Critical', value: sevDist.critical, color: SEVERITY_COLORS.critical },
        { name: 'High', value: sevDist.high, color: SEVERITY_COLORS.high },
        { name: 'Medium', value: sevDist.medium, color: SEVERITY_COLORS.medium },
        { name: 'Low', value: sevDist.low, color: SEVERITY_COLORS.low },
        { name: 'Unrated', value: sevDist.unrated, color: SEVERITY_COLORS.unrated },
      ].filter((d) => d.value > 0)
    : [];

  const topPackagesData = (stats?.top_vulnerable_packages || []).map((p) => ({
    name: p.dependency_name,
    vulns: p.vuln_count,
  }));

  return (
    <div className="flex-1 p-8 overflow-y-auto space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold font-mono tracking-tight text-white flex items-center gap-3">
            Security Intelligence Dashboard
          </h2>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            Continuous Software Bill of Materials (SBOM) & Vulnerability Tracking
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchStats}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-cyber-border transition"
            title="Refresh Metrics"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={onNewScan}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white shadow-lg shadow-sky-900/30 transition"
          >
            <PlusCircle className="w-4 h-4" />
            Upload New Project
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800 text-rose-300 text-xs flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Metric Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-mono text-slate-400">Total Scans</span>
            <FolderGit2 className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-3xl font-extrabold font-mono text-white mt-2">
            {metrics?.total_projects ?? 0}
          </div>
          <span className="text-[11px] text-slate-400 font-mono mt-1 block">Projects Audited</span>
        </div>

        <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-mono text-slate-400">Dependencies</span>
            <Package className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-extrabold font-mono text-white mt-2">
            {metrics?.total_dependencies ?? 0}
          </div>
          <span className="text-[11px] text-slate-400 font-mono mt-1 block">BOM Components Indexed</span>
        </div>

        <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-mono text-slate-400">Vulnerabilities</span>
            <ShieldAlert className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-3xl font-extrabold font-mono text-white mt-2">
            {metrics?.total_vulnerabilities ?? 0}
          </div>
          <span className="text-[11px] text-slate-400 font-mono mt-1 block">Known CVE Matches</span>
        </div>

        <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-mono text-slate-400">Critical & High</span>
            <AlertTriangle className="w-4 h-4 text-orange-400" />
          </div>
          <div className="text-3xl font-extrabold font-mono text-orange-400 mt-2">
            {(sevDist?.critical ?? 0) + (sevDist?.high ?? 0)}
          </div>
          <span className="text-[11px] text-slate-400 font-mono mt-1 block">Urgent Action Required</span>
        </div>
      </div>

      {/* Visual Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Severity Distribution Donut */}
        <div className="bg-cyber-darker border border-cyber-border rounded-xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold font-mono text-white flex items-center justify-between">
              <span>Vulnerability Severity Breakdown</span>
              <span className="text-xs text-slate-400 font-normal">CVSS v3.1 Criteria</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Distribution of detected risks across all evaluated components.
            </p>
          </div>

          <div className="h-64 mt-4 flex items-center justify-center">
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={85}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px', fontSize: '12px' }}
                    itemStyle={{ color: '#f8fafc' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-xs text-slate-400 font-mono text-center">
                No vulnerabilities detected yet. Run a scan to populate telemetry.
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-mono pt-4 border-t border-cyber-border/70">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-500"></span> Critical ({sevDist?.critical ?? 0})</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-orange-500"></span> High ({sevDist?.high ?? 0})</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span> Medium ({sevDist?.medium ?? 0})</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span> Low ({sevDist?.low ?? 0})</span>
          </div>
        </div>

        {/* Top Affected Packages Bar Chart */}
        <div className="bg-cyber-darker border border-cyber-border rounded-xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold font-mono text-white flex items-center justify-between">
              <span>Most Vulnerable Dependencies</span>
              <span className="text-xs text-slate-400 font-normal">By Advisory Count</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Software packages accumulating the highest count of published advisories.
            </p>
          </div>

          <div className="h-64 mt-4">
            {topPackagesData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topPackagesData} layout="vertical" margin={{ left: 20, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f293d" />
                  <XAxis type="number" stroke="#64748b" fontSize={11} />
                  <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={11} width={90} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px', fontSize: '12px' }}
                    itemStyle={{ color: '#f8fafc' }}
                  />
                  <Bar dataKey="vulns" fill="#0284c7" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400 font-mono">
                No package data to display.
              </div>
            )}
          </div>

          <div className="text-[11px] text-slate-400 font-mono text-center pt-4 border-t border-cyber-border/70">
            Source: Authoritative records queried from OSV.dev Open Source Vulnerabilities
          </div>
        </div>
      </div>

      {/* Recent Scans Table */}
      <div className="bg-cyber-darker border border-cyber-border rounded-xl shadow-xl overflow-hidden">
        <div className="p-5 border-b border-cyber-border flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold font-mono text-white">Recent Security Audits</h3>
            <p className="text-xs text-slate-400 mt-0.5">Click any scan record to inspect full BOM and CVE details.</p>
          </div>
          <button
            onClick={onNewScan}
            className="text-xs text-sky-400 hover:text-sky-300 font-semibold font-mono flex items-center gap-1"
          >
            Start New Audit <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cyber-darkest text-slate-400 font-mono uppercase text-[10px] tracking-wider border-b border-cyber-border">
              <tr>
                <th className="py-3 px-5">Project Name</th>
                <th className="py-3 px-5">Scan ID</th>
                <th className="py-3 px-5">Status</th>
                <th className="py-3 px-5">Dependencies</th>
                <th className="py-3 px-5">Vulnerabilities</th>
                <th className="py-3 px-5">Severity Breakdown</th>
                <th className="py-3 px-5">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cyber-border/60">
              {stats?.recent_scans && stats.recent_scans.length > 0 ? (
                stats.recent_scans.map((scan) => (
                  <tr
                    key={scan.id}
                    onClick={() => onSelectScan(scan)}
                    className="hover:bg-slate-800/40 cursor-pointer transition"
                  >
                    <td className="py-3.5 px-5 font-semibold text-white font-mono">
                      {scan.project_name}
                    </td>
                    <td className="py-3.5 px-5 font-mono text-slate-400">
                      {scan.id}
                    </td>
                    <td className="py-3.5 px-5">
                      <span
                        className={`px-2 py-0.5 rounded font-mono text-[10px] uppercase font-bold border ${
                          scan.status === 'COMPLETED'
                            ? 'bg-emerald-950/60 text-emerald-400 border-emerald-800/50'
                            : scan.status === 'FAILED'
                            ? 'bg-rose-950/60 text-rose-400 border-rose-800/50'
                            : 'bg-sky-950/60 text-sky-400 border-sky-800/50'
                        }`}
                      >
                        {scan.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 font-mono text-slate-300">
                      {scan.total_dependencies}
                    </td>
                    <td className="py-3.5 px-5 font-mono font-bold text-red-400">
                      {scan.total_vulnerabilities}
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-1.5 font-mono text-[10px]">
                        {scan.critical_count > 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-red-950 text-red-400 border border-red-800/40">
                            C:{scan.critical_count}
                          </span>
                        )}
                        {scan.high_count > 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-orange-950 text-orange-400 border border-orange-800/40">
                            H:{scan.high_count}
                          </span>
                        )}
                        {scan.medium_count > 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800/40">
                            M:{scan.medium_count}
                          </span>
                        )}
                        {scan.low_count > 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-blue-950 text-blue-400 border border-blue-800/40">
                            L:{scan.low_count}
                          </span>
                        )}
                        {scan.total_vulnerabilities === 0 && (
                          <span className="text-emerald-400 font-semibold">Clean (0)</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-5 font-mono text-slate-400 text-[11px]">
                      {new Date(scan.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 font-mono">
                    No scans performed yet. Click "Upload New Project" to initiate your first audit.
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
