import React, { useEffect, useState } from 'react';
import {
  History,
  Trash2,
  GitCompare,
  ArrowRight,
  ShieldAlert,
  AlertTriangle,
  RefreshCw,
  FolderGit2
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Scan } from '../types';

interface HistoryPageProps {
  onSelectScan: (scan: Scan) => void;
}

export const HistoryPage: React.FC<HistoryPageProps> = ({ onSelectScan }) => {
  const [scans, setScans] = useState<Scan[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedForCompare, setSelectedForCompare] = useState<string[]>([]);
  const [comparing, setComparing] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const fetchScans = async () => {
    try {
      setLoading(true);
      const res = await apiClient.listScans();
      setScans(res.scans || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScans();
  }, []);

  const handleDelete = async (scanId: string) => {
    try {
      await apiClient.deleteScan(scanId);
      setDeleteConfirmId(null);
      fetchScans();
    } catch (err: any) {
      alert(`Delete failed: ${err.message}`);
    }
  };

  const toggleCompare = (id: string) => {
    if (selectedForCompare.includes(id)) {
      setSelectedForCompare(selectedForCompare.filter((sId) => sId !== id));
    } else {
      if (selectedForCompare.length >= 2) {
        setSelectedForCompare([selectedForCompare[1], id]);
      } else {
        setSelectedForCompare([...selectedForCompare, id]);
      }
    }
  };

  const scanA = scans.find((s) => s.id === selectedForCompare[0]);
  const scanB = scans.find((s) => s.id === selectedForCompare[1]);

  return (
    <div className="flex-1 p-8 overflow-y-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold font-mono tracking-tight text-white flex items-center gap-2">
            Audit History & Scan Comparison
          </h2>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            Persistent SQLite Historical Record & Delta Comparison
          </p>
        </div>

        <div className="flex items-center gap-3">
          {selectedForCompare.length === 2 && (
            <button
              onClick={() => setComparing(!comparing)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-semibold transition shadow-lg shadow-indigo-950/40"
            >
              <GitCompare className="w-4 h-4" />
              {comparing ? 'Hide Comparison' : 'Compare 2 Scans'}
            </button>
          )}

          <button
            onClick={fetchScans}
            className="p-2 rounded-lg bg-cyber-darker hover:bg-slate-800 text-slate-300 border border-cyber-border transition"
            title="Refresh Scans"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Comparison View if active */}
      {comparing && scanA && scanB && (
        <div className="p-6 rounded-xl bg-indigo-950/30 border border-indigo-700/60 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-indigo-700/40 pb-3">
            <h3 className="text-sm font-bold font-mono text-indigo-300 flex items-center gap-2">
              <GitCompare className="w-4 h-4" /> Security Delta Analysis
            </h3>
            <span className="text-xs font-mono text-slate-400">Comparing 2 Targets</span>
          </div>

          <div className="grid grid-cols-2 gap-6 text-xs font-mono">
            {/* Scan A */}
            <div className="bg-cyber-darker p-4 rounded-lg border border-cyber-border space-y-2">
              <span className="text-[10px] text-slate-400 uppercase">Baseline Target</span>
              <h4 className="font-bold text-white text-base">{scanA.project_name}</h4>
              <div className="text-slate-400 text-[11px]">ID: {scanA.id}</div>
              <div className="pt-2 border-t border-cyber-border/60 space-y-1">
                <div>Dependencies: <b className="text-white">{scanA.total_dependencies}</b></div>
                <div>Vulnerabilities: <b className="text-red-400">{scanA.total_vulnerabilities}</b></div>
                <div>Critical / High: <b className="text-orange-400">{scanA.critical_count} / {scanA.high_count}</b></div>
              </div>
            </div>

            {/* Scan B */}
            <div className="bg-cyber-darker p-4 rounded-lg border border-cyber-border space-y-2">
              <span className="text-[10px] text-slate-400 uppercase">Comparison Target</span>
              <h4 className="font-bold text-white text-base">{scanB.project_name}</h4>
              <div className="text-slate-400 text-[11px]">ID: {scanB.id}</div>
              <div className="pt-2 border-t border-cyber-border/60 space-y-1">
                <div>
                  Dependencies: <b className="text-white">{scanB.total_dependencies}</b>{' '}
                  <span className="text-[10px] opacity-75">
                    ({scanB.total_dependencies - scanA.total_dependencies >= 0 ? '+' : ''}
                    {scanB.total_dependencies - scanA.total_dependencies})
                  </span>
                </div>
                <div>
                  Vulnerabilities: <b className="text-red-400">{scanB.total_vulnerabilities}</b>{' '}
                  <span className="text-[10px] opacity-75">
                    ({scanB.total_vulnerabilities - scanA.total_vulnerabilities >= 0 ? '+' : ''}
                    {scanB.total_vulnerabilities - scanA.total_vulnerabilities})
                  </span>
                </div>
                <div>
                  Critical / High: <b className="text-orange-400">{scanB.critical_count} / {scanB.high_count}</b>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Scans Table */}
      <div className="bg-cyber-darker border border-cyber-border rounded-xl shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cyber-darkest text-slate-400 font-mono uppercase text-[10px] tracking-wider border-b border-cyber-border">
              <tr>
                <th className="py-3 px-5 w-12 text-center">Compare</th>
                <th className="py-3 px-5">Project Name</th>
                <th className="py-3 px-5">Scan ID</th>
                <th className="py-3 px-5">Status</th>
                <th className="py-3 px-5">Dependencies</th>
                <th className="py-3 px-5">Vulnerabilities</th>
                <th className="py-3 px-5">Severity Counts</th>
                <th className="py-3 px-5">Created At</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cyber-border/60">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400 font-mono">
                    Loading scan history...
                  </td>
                </tr>
              ) : scans.length > 0 ? (
                scans.map((scan) => {
                  const isChecked = selectedForCompare.includes(scan.id);

                  return (
                    <tr key={scan.id} className="hover:bg-slate-800/40 transition">
                      <td className="py-3.5 px-5 text-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleCompare(scan.id)}
                          className="rounded bg-cyber-darkest border-cyber-border text-indigo-500 focus:ring-0 cursor-pointer"
                        />
                      </td>
                      <td
                        onClick={() => onSelectScan(scan)}
                        className="py-3.5 px-5 font-bold font-mono text-white cursor-pointer hover:text-sky-300"
                      >
                        {scan.project_name}
                      </td>
                      <td className="py-3.5 px-5 font-mono text-slate-400">{scan.id}</td>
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
                      <td className="py-3.5 px-5 font-mono text-slate-300">{scan.total_dependencies}</td>
                      <td className="py-3.5 px-5 font-mono font-bold text-red-400">{scan.total_vulnerabilities}</td>
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-1 font-mono text-[10px]">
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
                            <span className="text-emerald-400 font-semibold">Clean</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-5 font-mono text-slate-400 text-[11px]">
                        {new Date(scan.created_at).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => onSelectScan(scan)}
                            className="px-2.5 py-1 rounded bg-sky-950/60 text-sky-400 border border-sky-800/40 hover:bg-sky-900/60 font-mono text-[11px] transition"
                          >
                            Open
                          </button>
                          <button
                            onClick={() => setDeleteConfirmId(scan.id)}
                            className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition"
                            title="Delete Scan"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400 font-mono">
                    No historical scans stored.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-cyber-darker border border-cyber-border rounded-xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <h3 className="text-base font-bold font-mono text-white flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-rose-400" /> Confirm Audit Deletion
            </h3>
            <p className="text-xs text-slate-300 font-sans leading-relaxed">
              Are you sure you want to permanently delete scan record <code className="text-sky-300 font-mono">{deleteConfirmId}</code> and its associated SBOMs and reports?
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-3 py-1.5 rounded-lg text-xs font-mono text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteConfirmId)}
                className="px-4 py-1.5 rounded-lg text-xs font-mono font-bold bg-rose-600 hover:bg-rose-500 text-white transition shadow"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
