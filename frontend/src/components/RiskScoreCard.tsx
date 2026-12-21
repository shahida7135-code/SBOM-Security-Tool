import React from 'react';
import { ShieldAlert, ShieldCheck, Shield } from 'lucide-react';
import { RiskSummary } from '../types';

interface RiskScoreCardProps {
  summary: RiskSummary;
}

export const RiskScoreCard: React.FC<RiskScoreCardProps> = ({ summary }) => {
  const { security_score, posture_grade, posture_label, severity_counts } = summary;

  const getGradeColor = () => {
    switch (posture_grade) {
      case 'A':
        return 'text-emerald-400 bg-emerald-950/40 border-emerald-600/50 shadow-emerald-950/50';
      case 'B':
        return 'text-blue-400 bg-blue-950/40 border-blue-600/50 shadow-blue-950/50';
      case 'C':
        return 'text-amber-400 bg-amber-950/40 border-amber-600/50 shadow-amber-950/50';
      case 'D':
        return 'text-orange-400 bg-orange-950/40 border-orange-600/50 shadow-orange-950/50';
      default:
        return 'text-rose-400 bg-rose-950/40 border-rose-600/50 shadow-rose-950/50';
    }
  };

  const total = (
    severity_counts.CRITICAL +
    severity_counts.HIGH +
    severity_counts.MEDIUM +
    severity_counts.LOW +
    severity_counts.UNRATED
  );

  return (
    <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg flex flex-col justify-between">
      <div className="flex items-start justify-between">
        <div>
          <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold font-mono">
            Supply Chain Security Posture
          </span>
          <div className="flex items-baseline gap-3 mt-1.5">
            <span className="text-3xl font-extrabold font-mono text-white tracking-tight">
              {security_score.toFixed(1)}
              <span className="text-base text-slate-400 font-normal"> / 100</span>
            </span>
            <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider border ${getGradeColor()}`}>
              {posture_label}
            </span>
          </div>
        </div>
        <div className={`w-14 h-14 rounded-xl border flex items-center justify-center font-extrabold text-2xl font-mono shadow-inner ${getGradeColor()}`}>
          {posture_grade}
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-cyber-border/70">
        <div className="text-xs text-slate-400 mb-2 flex justify-between">
          <span>Vulnerability Exposure Breakdown</span>
          <span className="font-mono text-slate-300 font-semibold">{total} Findings</span>
        </div>
        
        {/* Proportional severity bar */}
        <div className="w-full h-2.5 rounded-full bg-slate-800 flex overflow-hidden">
          {total > 0 ? (
            <>
              {severity_counts.CRITICAL > 0 && (
                <div style={{ width: `${(severity_counts.CRITICAL / total) * 100}%` }} className="bg-red-500" title={`Critical: ${severity_counts.CRITICAL}`} />
              )}
              {severity_counts.HIGH > 0 && (
                <div style={{ width: `${(severity_counts.HIGH / total) * 100}%` }} className="bg-orange-500" title={`High: ${severity_counts.HIGH}`} />
              )}
              {severity_counts.MEDIUM > 0 && (
                <div style={{ width: `${(severity_counts.MEDIUM / total) * 100}%` }} className="bg-amber-400" title={`Medium: ${severity_counts.MEDIUM}`} />
              )}
              {severity_counts.LOW > 0 && (
                <div style={{ width: `${(severity_counts.LOW / total) * 100}%` }} className="bg-blue-500" title={`Low: ${severity_counts.LOW}`} />
              )}
              {severity_counts.UNRATED > 0 && (
                <div style={{ width: `${(severity_counts.UNRATED / total) * 100}%` }} className="bg-slate-600" title={`Unrated: ${severity_counts.UNRATED}`} />
              )}
            </>
          ) : (
            <div className="w-full bg-emerald-500/80" title="Zero vulnerabilities" />
          )}
        </div>

        <div className="grid grid-cols-4 gap-2 mt-3 text-center">
          <div className="bg-cyber-darkest/60 border border-cyber-border/60 rounded p-1.5">
            <div className="text-[10px] uppercase text-red-400 font-mono">Critical</div>
            <div className="text-base font-bold font-mono text-red-400">{severity_counts.CRITICAL}</div>
          </div>
          <div className="bg-cyber-darkest/60 border border-cyber-border/60 rounded p-1.5">
            <div className="text-[10px] uppercase text-orange-400 font-mono">High</div>
            <div className="text-base font-bold font-mono text-orange-400">{severity_counts.HIGH}</div>
          </div>
          <div className="bg-cyber-darkest/60 border border-cyber-border/60 rounded p-1.5">
            <div className="text-[10px] uppercase text-amber-300 font-mono">Medium</div>
            <div className="text-base font-bold font-mono text-amber-300">{severity_counts.MEDIUM}</div>
          </div>
          <div className="bg-cyber-darkest/60 border border-cyber-border/60 rounded p-1.5">
            <div className="text-[10px] uppercase text-blue-400 font-mono">Low</div>
            <div className="text-base font-bold font-mono text-blue-400">{severity_counts.LOW}</div>
          </div>
        </div>
      </div>
    </div>
  );
};
