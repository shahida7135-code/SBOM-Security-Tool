import React from 'react';
import {
  LayoutDashboard,
  ShieldAlert,
  FileCode2,
  Package,
  History,
  FileText,
  Info,
  PlusCircle,
  Activity
} from 'lucide-react';

export type NavTab = 'dashboard' | 'new-scan' | 'dependencies' | 'vulnerabilities' | 'sbom' | 'history' | 'reports' | 'about';

interface SidebarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  activeScanId: string | null;
  activeProjectName: string | null;
  serverOnline: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  activeScanId,
  activeProjectName,
  serverOnline,
}) => {
  const navItems = [
    { id: 'dashboard', label: 'Security Dashboard', icon: LayoutDashboard },
    { id: 'new-scan', label: 'New Scan', icon: PlusCircle },
    { id: 'dependencies', label: 'Dependency Inventory', icon: Package, requiresScan: true },
    { id: 'vulnerabilities', label: 'Vulnerabilities', icon: ShieldAlert, requiresScan: true },
    { id: 'sbom', label: 'CycloneDX SBOM', icon: FileCode2, requiresScan: true },
    { id: 'reports', label: 'Security Reports', icon: FileText, requiresScan: true },
    { id: 'history', label: 'Scan History', icon: History },
    { id: 'about', label: 'About & Documentation', icon: Info },
  ];

  return (
    <aside className="w-64 bg-cyber-darker border-r border-cyber-border flex flex-col justify-between flex-shrink-0 select-none">
      <div>
        {/* Brand Header */}
        <div className="p-5 border-b border-cyber-border/80 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-sky-500/10 border border-sky-500/40 flex items-center justify-center text-sky-400">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-white font-mono uppercase">
              SBOM Auditor
            </h1>
            <span className="text-[10px] text-sky-400/90 font-mono tracking-wider block">
              Supply Chain Security
            </span>
          </div>
        </div>

        {/* Active Scan Indicator */}
        {activeScanId && (
          <div className="mx-3 mt-3 px-3 py-2 bg-sky-950/40 border border-sky-800/40 rounded-lg">
            <span className="text-[10px] text-slate-400 font-mono uppercase block">Active Target:</span>
            <div className="text-xs font-semibold text-sky-300 truncate font-mono">
              {activeProjectName || activeScanId}
            </div>
            <span className="text-[9px] text-slate-400 font-mono">{activeScanId}</span>
          </div>
        )}

        {/* Navigation Items */}
        <nav className="p-3 space-y-1 mt-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            const disabled = item.requiresScan && !activeScanId;

            return (
              <button
                key={item.id}
                onClick={() => !disabled && onSelectTab(item.id as NavTab)}
                disabled={disabled}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-sky-600/20 text-sky-300 border border-sky-500/40 shadow-sm'
                    : disabled
                    ? 'opacity-40 cursor-not-allowed text-slate-500'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-sky-400' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer System Status */}
      <div className="p-4 border-t border-cyber-border text-xs text-slate-400 space-y-2">
        <div className="flex items-center justify-between font-mono text-[11px]">
          <span className="flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-slate-400" /> API Server
          </span>
          <span className="flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                serverOnline ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
              }`}
            ></span>
            <span className={serverOnline ? 'text-emerald-400' : 'text-rose-400'}>
              {serverOnline ? 'ONLINE' : 'OFFLINE'}
            </span>
          </span>
        </div>
        <div className="text-[10px] text-slate-400 font-mono">
          Ecosystem: CycloneDX v1.5 | OSV.dev
        </div>
      </div>
    </aside>
  );
};
