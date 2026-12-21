import React, { useState, useEffect } from 'react';
import { Sidebar, NavTab } from './components/Sidebar';
import { DashboardPage } from './pages/DashboardPage';
import { NewScanPage } from './pages/NewScanPage';
import { DependenciesPage } from './pages/DependenciesPage';
import { VulnerabilitiesPage } from './pages/VulnerabilitiesPage';
import { SbomViewerPage } from './pages/SbomViewerPage';
import { ReportsPage } from './pages/ReportsPage';
import { HistoryPage } from './pages/HistoryPage';
import { AboutPage } from './pages/AboutPage';
import { apiClient } from './api/client';
import { Scan } from './types';

export function App() {
  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard');
  const [activeScan, setActiveScan] = useState<Scan | null>(null);
  const [serverOnline, setServerOnline] = useState<boolean>(true);

  // Check health on mount and periodically
  const checkHealth = async () => {
    try {
      const res = await apiClient.getHealth();
      setServerOnline(res.status === 'HEALTHY' || res.status === 'DEGRADED');
    } catch {
      setServerOnline(false);
    }
  };

  // Load latest scan if available on startup
  const loadInitialScan = async () => {
    try {
      const { scans } = await apiClient.listScans();
      if (scans && scans.length > 0) {
        // Set the most recent completed scan as default active
        const completed = scans.find((s) => s.status === 'COMPLETED') || scans[0];
        setActiveScan(completed);
      }
    } catch (err) {
      console.warn('Initial scans fetch:', err);
    }
  };

  useEffect(() => {
    checkHealth();
    loadInitialScan();
    const interval = setInterval(checkHealth, 20000);
    return () => clearInterval(interval);
  }, []);

  const handleSelectScan = (scan: Scan) => {
    setActiveScan(scan);
    setCurrentTab('dependencies');
  };

  const handleScanCompleted = (scan: Scan) => {
    setActiveScan(scan);
    setCurrentTab('reports');
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-cyber-darkest text-slate-100 font-sans">
      {/* Left Navigation Sidebar */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        activeScanId={activeScan?.id || null}
        activeProjectName={activeScan?.project_name || null}
        serverOnline={serverOnline}
      />

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-full overflow-hidden bg-cyber-darkest">
        {currentTab === 'dashboard' && (
          <DashboardPage
            onNewScan={() => setCurrentTab('new-scan')}
            onSelectScan={handleSelectScan}
          />
        )}

        {currentTab === 'new-scan' && (
          <NewScanPage onScanCompleted={handleScanCompleted} />
        )}

        {currentTab === 'dependencies' && (
          <DependenciesPage
            activeScan={activeScan}
            onSelectVulnerabilitiesTab={() => setCurrentTab('vulnerabilities')}
          />
        )}

        {currentTab === 'vulnerabilities' && (
          <VulnerabilitiesPage activeScan={activeScan} />
        )}

        {currentTab === 'sbom' && (
          <SbomViewerPage activeScan={activeScan} />
        )}

        {currentTab === 'reports' && (
          <ReportsPage activeScan={activeScan} />
        )}

        {currentTab === 'history' && (
          <HistoryPage onSelectScan={handleSelectScan} />
        )}

        {currentTab === 'about' && (
          <AboutPage />
        )}
      </main>
    </div>
  );
}

export default App;
