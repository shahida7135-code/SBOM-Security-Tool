import React from 'react';
import { CheckCircle2, Loader2, AlertCircle, Circle } from 'lucide-react';

interface ScanProgressStepperProps {
  status: string;
  statusMessage?: string;
  errorMessage?: string;
}

const STEPS = [
  { key: 'PENDING', label: 'Upload & Validation' },
  { key: 'EXTRACTING', label: 'Safe Extraction & Anti-Zip Slip' },
  { key: 'PARSING', label: 'Manifest & Dependency Parsing' },
  { key: 'GENERATING_SBOM', label: 'CycloneDX 1.5 SBOM Generation' },
  { key: 'SCANNING_VULNS', label: 'OSV.dev Vulnerability Lookup' },
  { key: 'COMPLETED', label: 'Risk Analysis & Audit Finalized' },
];

export const ScanProgressStepper: React.FC<ScanProgressStepperProps> = ({
  status,
  statusMessage,
  errorMessage,
}) => {
  const isFailed = status === 'FAILED';

  const getStepState = (stepIndex: number) => {
    const order = ['PENDING', 'EXTRACTING', 'PARSING', 'GENERATING_SBOM', 'SCANNING_VULNS', 'COMPLETED'];
    const currentIndex = order.indexOf(status);

    if (isFailed) {
      if (stepIndex === currentIndex) return 'error';
      if (stepIndex < currentIndex) return 'completed';
      return 'pending';
    }

    if (status === 'COMPLETED') return 'completed';
    if (stepIndex < currentIndex) return 'completed';
    if (stepIndex === currentIndex) return 'current';
    return 'pending';
  };

  return (
    <div className="bg-cyber-darker border border-cyber-border rounded-xl p-6 shadow-xl space-y-5">
      <div className="flex items-center justify-between border-b border-cyber-border pb-4">
        <div>
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            {!isFailed && status !== 'COMPLETED' && <Loader2 className="w-5 h-5 animate-spin text-sky-400" />}
            {status === 'COMPLETED' && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
            {isFailed && <AlertCircle className="w-5 h-5 text-rose-400" />}
            Security Scan Pipeline
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            {statusMessage || (isFailed ? errorMessage : 'Executing pipeline tasks...')}
          </p>
        </div>
        <span
          className={`px-3 py-1 rounded-full text-xs font-mono font-bold tracking-wider uppercase border ${
            status === 'COMPLETED'
              ? 'bg-emerald-950/60 text-emerald-400 border-emerald-700/50'
              : isFailed
              ? 'bg-rose-950/60 text-rose-400 border-rose-700/50'
              : 'bg-sky-950/60 text-sky-400 border-sky-700/50 animate-pulse'
          }`}
        >
          {status}
        </span>
      </div>

      <div className="space-y-3">
        {STEPS.map((step, idx) => {
          const state = getStepState(idx);

          return (
            <div key={step.key} className="flex items-center gap-3">
              <div className="flex-shrink-0">
                {state === 'completed' && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
                {state === 'current' && <Loader2 className="w-5 h-5 text-sky-400 animate-spin" />}
                {state === 'error' && <AlertCircle className="w-5 h-5 text-rose-400" />}
                {state === 'pending' && <Circle className="w-5 h-5 text-slate-600" />}
              </div>
              <div className="flex-1">
                <span
                  className={`text-xs font-mono ${
                    state === 'completed'
                      ? 'text-slate-300'
                      : state === 'current'
                      ? 'text-sky-300 font-semibold'
                      : state === 'error'
                      ? 'text-rose-400 font-semibold'
                      : 'text-slate-500'
                  }`}
                >
                  {step.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {isFailed && errorMessage && (
        <div className="mt-4 p-3 rounded-lg bg-rose-950/40 border border-rose-800/60 text-xs text-rose-300">
          <b>Error:</b> {errorMessage}
        </div>
      )}
    </div>
  );
};
