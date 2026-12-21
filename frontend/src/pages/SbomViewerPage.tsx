import React, { useEffect, useState } from 'react';
import {
  FileCode2,
  Download,
  Copy,
  Check,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Package,
  Search,
  ExternalLink
} from 'lucide-react';
import { apiClient } from '../api/client';
import { SbomResponse, Scan } from '../types';

interface SbomViewerPageProps {
  activeScan: Scan | null;
}

export const SbomViewerPage: React.FC<SbomViewerPageProps> = ({ activeScan }) => {
  const [sbomData, setSbomData] = useState<SbomResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'visual' | 'raw'>('visual');
  const [copied, setCopied] = useState(false);
  const [componentFilter, setComponentFilter] = useState('');

  useEffect(() => {
    if (!activeScan) return;
    const fetchSbom = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await apiClient.getSbom(activeScan.id);
        setSbomData(data);
      } catch (err: any) {
        setError(err.message || 'Failed to load CycloneDX SBOM');
      } finally {
        setLoading(false);
      }
    };
    fetchSbom();
  }, [activeScan?.id]);

  const handleCopy = () => {
    if (!sbomData?.sbom) return;
    navigator.clipboard.writeText(JSON.stringify(sbomData.sbom, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!activeScan) {
    return (
      <div className="flex-1 p-8 flex items-center justify-center">
        <div className="text-center space-y-3">
          <FileCode2 className="w-10 h-10 text-slate-600 mx-auto" />
          <h3 className="text-base font-mono text-slate-300">No Active Scan Selected</h3>
          <p className="text-xs text-slate-500 font-mono">Select a scan from Scan History or start a New Scan.</p>
        </div>
      </div>
    );
  }

  const rawComponents: any[] = sbomData?.sbom?.components || [];
  const filteredComponents = rawComponents.filter((c) =>
    (c.name || '').toLowerCase().includes(componentFilter.toLowerCase()) ||
    (c.purl || '').toLowerCase().includes(componentFilter.toLowerCase())
  );

  return (
    <div className="flex-1 p-8 overflow-y-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold font-mono tracking-tight text-white flex items-center gap-2">
            CycloneDX Software Bill of Materials (SBOM)
          </h2>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            Standard: <b className="text-sky-300">CycloneDX v1.5 JSON</b> &bull; Target: <span className="text-slate-300">{activeScan.project_name}</span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleCopy}
            disabled={!sbomData}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-cyber-darker hover:bg-slate-800 text-slate-300 border border-cyber-border text-xs font-mono transition"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied' : 'Copy JSON'}
          </button>

          <a
            href={apiClient.getSbomDownloadUrl(activeScan.id)}
            download
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold font-mono shadow-lg shadow-sky-900/30 transition"
          >
            <Download className="w-4 h-4" />
            Download CycloneDX JSON
          </a>
        </div>
      </div>

      {/* Schema Validation Status Banner */}
      {sbomData && (
        <div
          className={`p-4 rounded-xl border flex items-center justify-between ${
            sbomData.is_schema_valid
              ? 'bg-emerald-950/30 border-emerald-700/50 text-emerald-300'
              : 'bg-rose-950/30 border-rose-700/50 text-rose-300'
          }`}
        >
          <div className="flex items-center gap-3">
            {sbomData.is_schema_valid ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-rose-400 flex-shrink-0" />
            )}
            <div>
              <span className="text-xs font-mono font-bold uppercase tracking-wider block">
                {sbomData.is_schema_valid ? 'Schema Validation Passed' : 'Schema Validation Warning'}
              </span>
              <p className="text-xs opacity-90 mt-0.5">{sbomData.validation_message}</p>
            </div>
          </div>
          <span className="text-xs font-mono px-2.5 py-1 rounded bg-black/30 border border-current">
            Spec: {sbomData.spec_version}
          </span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800 text-rose-300 text-xs">
          {error}
        </div>
      )}

      {/* View Toggle */}
      <div className="flex items-center justify-between border-b border-cyber-border pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewMode('visual')}
            className={`px-4 py-1.5 rounded-lg text-xs font-mono font-semibold transition ${
              viewMode === 'visual'
                ? 'bg-sky-600/30 text-sky-300 border border-sky-500/50'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Visual Components View ({rawComponents.length})
          </button>
          <button
            onClick={() => setViewMode('raw')}
            className={`px-4 py-1.5 rounded-lg text-xs font-mono font-semibold transition ${
              viewMode === 'raw'
                ? 'bg-sky-600/30 text-sky-300 border border-sky-500/50'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Raw CycloneDX 1.5 JSON
          </button>
        </div>

        {viewMode === 'visual' && (
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filter components..."
              value={componentFilter}
              onChange={(e) => setComponentFilter(e.target.value)}
              className="pl-8 pr-3 py-1 rounded-lg bg-cyber-darker border border-cyber-border text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
            />
          </div>
        )}
      </div>

      {/* Content Rendering */}
      {viewMode === 'visual' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredComponents.length > 0 ? (
            filteredComponents.map((comp, idx) => (
              <div
                key={idx}
                className="bg-cyber-darker border border-cyber-border rounded-xl p-4 shadow-lg space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-mono uppercase text-slate-400 tracking-wider">
                      {comp.type || 'library'}
                    </span>
                    <h4 className="text-sm font-bold font-mono text-white">{comp.name}</h4>
                  </div>
                  <span className="px-2 py-0.5 rounded text-xs font-mono font-semibold bg-slate-800 text-sky-300 border border-slate-700">
                    v{comp.version || '0.0.0'}
                  </span>
                </div>

                {comp.purl && (
                  <div className="text-[11px] font-mono text-slate-400 bg-cyber-darkest p-2 rounded border border-cyber-border/70 break-all">
                    <span className="text-slate-500 block text-[9px] uppercase">Package URL (PURL):</span>
                    {comp.purl}
                  </div>
                )}

                {comp.properties && comp.properties.length > 0 && (
                  <div className="flex flex-wrap gap-2 text-[10px] font-mono text-slate-400">
                    {comp.properties.map((prop: any, pIdx: number) => (
                      <span key={pIdx} className="px-1.5 py-0.5 rounded bg-slate-800/80 border border-slate-700/60">
                        {prop.name.replace('security:', '')}: <b className="text-slate-300">{prop.value}</b>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="col-span-2 py-12 text-center text-slate-400 font-mono text-xs">
              No components match the search filter.
            </div>
          )}
        </div>
      ) : (
        <div className="bg-cyber-darkest border border-cyber-border rounded-xl p-4 overflow-x-auto max-h-[600px]">
          <pre className="text-xs font-mono text-sky-300 leading-relaxed">
            {JSON.stringify(sbomData?.sbom, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
};
