import React, { useState, useRef } from 'react';
import { Upload, FileCode, CheckCircle2, AlertTriangle, ShieldCheck, Sparkles, FolderArchive } from 'lucide-react';
import { apiClient } from '../api/client';
import { Scan } from '../types';
import { ScanProgressStepper } from '../components/ScanProgressStepper';

interface NewScanPageProps {
  onScanCompleted: (scan: Scan) => void;
}

export const NewScanPage: React.FC<NewScanPageProps> = ({ onScanCompleted }) => {
  const [file, setFile] = useState<File | null>(null);
  const [projectName, setProjectName] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [scanId, setScanId] = useState<string | null>(null);
  const [scanStatus, setScanStatus] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileSelected(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelected = (selectedFile: File) => {
    setFile(selectedFile);
    if (!projectName) {
      const baseName = selectedFile.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
      setProjectName(baseName.charAt(0).toUpperCase() + baseName.slice(1));
    }
  };

  const pollScanStatus = async (id: string) => {
    const interval = setInterval(async () => {
      try {
        const { scan } = await apiClient.getScan(id);
        setScanStatus(scan.status);
        setStatusMessage(scan.status_message || '');

        if (scan.status === 'COMPLETED') {
          clearInterval(interval);
          setUploading(false);
          setTimeout(() => {
            onScanCompleted(scan);
          }, 1200);
        } else if (scan.status === 'FAILED') {
          clearInterval(interval);
          setUploading(false);
          setErrorMessage(scan.error_message || 'Scan pipeline failed.');
        }
      } catch (err: any) {
        clearInterval(interval);
        setUploading(false);
        setErrorMessage(err.message || 'Status check failed');
      }
    }, 1000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    try {
      setUploading(true);
      setErrorMessage(null);
      setScanStatus('PENDING');
      setStatusMessage('Uploading manifest and initiating scan...');

      const result = await apiClient.uploadScan(file, projectName);
      setScanId(result.scan_id);
      pollScanStatus(result.scan_id);
    } catch (err: any) {
      setUploading(false);
      setErrorMessage(err.message || 'Failed to submit file for scanning');
    }
  };

  // Demo fixtures helper
  const handleLoadDemo = (type: 'py-vuln' | 'node-vuln' | 'py-clean') => {
    let filename = '';
    let content = '';
    let projTitle = '';

    if (type === 'py-vuln') {
      filename = 'requirements.txt';
      projTitle = 'Legacy E-Commerce Backend';
      content = `requests==2.19.0\nurllib3==1.26.4\nFlask==0.12.2\nJinja2==2.10.1\nPillow==8.2.0\nPyYAML==5.3.1\ncryptography==3.3.2\nclick==7.1.2\nWerkzeug==0.16.1\n`;
    } else if (type === 'node-vuln') {
      filename = 'package.json';
      projTitle = 'Legacy Cloud Portal Microservice';
      content = JSON.stringify({
        name: 'legacy-cloud-portal-api',
        version: '1.0.0',
        dependencies: {
          express: '4.16.0',
          lodash: '4.17.15',
          axios: '0.21.1',
          jsonwebtoken: '8.5.1',
          minimist: '1.2.0'
        }
      }, null, 2);
    } else {
      filename = 'requirements.txt';
      projTitle = 'Hardened Cloud Microservice';
      content = `Flask==3.0.3\nrequests==2.32.3\nurllib3==2.2.2\nJinja2==3.1.4\nclick==8.1.7\nWerkzeug==3.0.3\n`;
    }

    const demoFile = new File([content], filename, { type: 'text/plain' });
    setFile(demoFile);
    setProjectName(projTitle);
  };

  return (
    <div className="flex-1 p-8 overflow-y-auto max-w-4xl mx-auto space-y-8">
      <div>
        <h2 className="text-2xl font-bold font-mono tracking-tight text-white flex items-center gap-3">
          New Software Supply Chain Scan
        </h2>
        <p className="text-xs text-slate-400 mt-1 font-mono">
          Upload project archives or dependency manifests to generate CycloneDX SBOM and perform live CVE audits.
        </p>
      </div>

      {/* Quick Demo Selector */}
      <div className="p-4 rounded-xl bg-cyber-darker border border-cyber-border shadow-lg space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-sky-400" /> College Evaluation & Demonstration Fixtures
          </span>
          <span className="text-[10px] text-slate-400 font-mono">1-Click Test Data</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => handleLoadDemo('py-vuln')}
            className="p-3 rounded-lg bg-cyber-darkest hover:bg-slate-800/80 border border-cyber-border text-left transition group"
          >
            <div className="text-xs font-bold font-mono text-red-400 flex items-center gap-1.5">
              <span>🐍</span> Python (Vulnerable)
            </div>
            <div className="text-[10px] text-slate-400 mt-1 font-mono">
              requests 2.19, urllib3 1.26.4 (High/Crit CVEs)
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleLoadDemo('node-vuln')}
            className="p-3 rounded-lg bg-cyber-darkest hover:bg-slate-800/80 border border-cyber-border text-left transition group"
          >
            <div className="text-xs font-bold font-mono text-amber-400 flex items-center gap-1.5">
              <span>📦</span> Node.js (Vulnerable)
            </div>
            <div className="text-[10px] text-slate-400 mt-1 font-mono">
              lodash 4.17.15, axios 0.21.1 (Prototype Pollution)
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleLoadDemo('py-clean')}
            className="p-3 rounded-lg bg-cyber-darkest hover:bg-slate-800/80 border border-cyber-border text-left transition group"
          >
            <div className="text-xs font-bold font-mono text-emerald-400 flex items-center gap-1.5">
              <span>🛡️</span> Hardened (Clean)
            </div>
            <div className="text-[10px] text-slate-400 mt-1 font-mono">
              Up-to-date patched packages (Low Risk)
            </div>
          </button>
        </div>
      </div>

      {/* Main Upload Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Project Name Input */}
        <div>
          <label className="block text-xs font-mono font-medium text-slate-300 uppercase tracking-wider mb-2">
            Project / Application Identifier
          </label>
          <input
            type="text"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            placeholder="e.g. Payments Microservice v2"
            disabled={uploading}
            className="w-full px-4 py-2.5 rounded-lg bg-cyber-darker border border-cyber-border text-white text-xs font-mono focus:outline-none focus:border-sky-500 transition"
          />
        </div>

        {/* Drag and Drop Zone */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => !uploading && fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
            isDragging
              ? 'border-sky-400 bg-sky-950/20'
              : file
              ? 'border-emerald-600/70 bg-emerald-950/10'
              : 'border-cyber-border bg-cyber-darker/70 hover:border-slate-500'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            onChange={(e) => e.target.files && e.target.files[0] && handleFileSelected(e.target.files[0])}
            accept=".zip,.txt,.json,.toml,.lock"
            className="hidden"
            disabled={uploading}
          />

          <div className="space-y-3">
            <div className="w-12 h-12 rounded-full bg-slate-800 border border-cyber-border flex items-center justify-center mx-auto text-sky-400">
              {file ? <CheckCircle2 className="w-6 h-6 text-emerald-400" /> : <Upload className="w-6 h-6" />}
            </div>

            {file ? (
              <div>
                <span className="text-sm font-bold font-mono text-emerald-400 block">
                  {file.name}
                </span>
                <span className="text-xs text-slate-400 font-mono mt-0.5 block">
                  {(file.size / 1024).toFixed(1)} KB &bull; Click to change file
                </span>
              </div>
            ) : (
              <div>
                <span className="text-sm font-semibold text-white block">
                  Drag and drop project archive or manifest here
                </span>
                <span className="text-xs text-slate-400 mt-1 block">
                  Supports <b>.zip</b> archives, <b>requirements.txt</b>, <b>package.json</b>, <b>package-lock.json</b>, <b>pyproject.toml</b>
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Action Button */}
        <button
          type="submit"
          disabled={!file || uploading}
          className={`w-full py-3 rounded-lg text-xs font-bold font-mono uppercase tracking-wider transition shadow-lg ${
            !file || uploading
              ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700/50'
              : 'bg-sky-600 hover:bg-sky-500 text-white shadow-sky-900/40'
          }`}
        >
          {uploading ? 'Processing Security Assessment...' : 'Initiate Security Audit & SBOM Generation'}
        </button>
      </form>

      {/* Progress Stepper when running */}
      {uploading && scanStatus && (
        <div className="pt-4">
          <ScanProgressStepper
            status={scanStatus}
            statusMessage={statusMessage}
            errorMessage={errorMessage || undefined}
          />
        </div>
      )}

      {errorMessage && !uploading && (
        <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800 text-rose-300 text-xs flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <div>
            <b>Scan Initiation Failed:</b> {errorMessage}
          </div>
        </div>
      )}
    </div>
  );
};
