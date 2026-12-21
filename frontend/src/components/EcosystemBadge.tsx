import React from 'react';

interface EcosystemBadgeProps {
  ecosystem: string;
}

export const EcosystemBadge: React.FC<EcosystemBadgeProps> = ({ ecosystem }) => {
  const eco = (ecosystem || '').toLowerCase();

  const isPython = eco.includes('pypi') || eco.includes('python');
  const isNpm = eco.includes('npm') || eco.includes('node') || eco.includes('javascript');

  if (isPython) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-mono font-medium bg-sky-950/60 text-sky-400 border border-sky-800/40">
        <span className="text-[10px]">🐍</span>
        PyPI
      </span>
    );
  }

  if (isNpm) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-mono font-medium bg-red-950/60 text-red-300 border border-red-800/40">
        <span className="text-[10px]">📦</span>
        npm
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-mono font-medium bg-slate-800 text-slate-300 border border-slate-700">
      {ecosystem}
    </span>
  );
};
