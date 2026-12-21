import React from 'react';
import { SeverityLevel } from '../types';

interface SeverityBadgeProps {
  severity: SeverityLevel | string;
  score?: number;
  showScore?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const SeverityBadge: React.FC<SeverityBadgeProps> = ({
  severity,
  score,
  showScore = true,
  size = 'md',
}) => {
  const sev = (severity || 'UNRATED').toUpperCase();

  const getColors = () => {
    switch (sev) {
      case 'CRITICAL':
        return 'bg-red-950/70 text-red-400 border-red-700/60 shadow-red-950/40';
      case 'HIGH':
        return 'bg-orange-950/70 text-orange-400 border-orange-700/60 shadow-orange-950/40';
      case 'MEDIUM':
        return 'bg-amber-950/70 text-amber-300 border-amber-700/60 shadow-amber-950/40';
      case 'LOW':
        return 'bg-blue-950/70 text-blue-400 border-blue-700/60 shadow-blue-950/40';
      default:
        return 'bg-slate-800/80 text-slate-300 border-slate-700/60 shadow-slate-900/30';
    }
  };

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-xs px-2.5 py-1',
    lg: 'text-sm px-3.5 py-1.5 font-semibold',
  }[size];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border font-mono font-medium shadow-sm uppercase tracking-wider ${getColors()} ${sizeClasses}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80 animate-pulse"></span>
      {sev}
      {showScore && score !== undefined && score !== null && (
        <span className="opacity-75 font-normal">({score.toFixed(1)})</span>
      )}
    </span>
  );
};
