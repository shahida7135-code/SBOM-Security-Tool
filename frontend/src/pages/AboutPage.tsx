import React from 'react';
import { ShieldCheck, BookOpen, Layers, Terminal, Database, Lock, GitPullRequest, Award } from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div className="flex-1 p-8 overflow-y-auto space-y-8 max-w-5xl mx-auto">
      {/* Title */}
      <div className="border-b border-cyber-border pb-6">
        <div className="flex items-center gap-2 text-sky-400 font-mono text-xs font-semibold uppercase tracking-wider mb-2">
          <Award className="w-4 h-4" /> B.Tech Computer Science & Engineering &bull; Cyber Security Capstone Project
        </div>
        <h2 className="text-3xl font-extrabold font-mono tracking-tight text-white">
          SBOM-Based Software Supply Chain Security & Vulnerability Assessment Tool
        </h2>
        <p className="text-sm text-slate-400 mt-2 font-mono">
          An automated Software Composition Analysis (SCA) platform generating verified CycloneDX v1.5 SBOMs and querying official OSV.dev vulnerability feeds.
        </p>
      </div>

      {/* Project Objectives & Core Modules */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-cyber-darker border border-cyber-border rounded-xl p-6 shadow-xl space-y-4">
          <h3 className="text-base font-bold font-mono text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-sky-400" /> Project Objectives
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Modern application development relies on third-party libraries and open-source packages. This tool empowers security teams and software engineers to:
          </p>
          <ul className="text-xs text-slate-300 space-y-2 list-disc list-inside font-mono">
            <li>Extract direct & transitive dependencies from manifests and lockfiles.</li>
            <li>Generate standardized CycloneDX 1.5 JSON Software Bills of Materials.</li>
            <li>Validate SBOMs against authoritative schema specifications.</li>
            <li>Detect known CVEs and GHSA advisories in real-time via OSV.dev.</li>
            <li>Prioritize remediation using authoritative CVSS v3.1 scoring thresholds.</li>
            <li>Export compliance audit reports in executive PDF and data-dense CSV.</li>
          </ul>
        </div>

        <div className="bg-cyber-darker border border-cyber-border rounded-xl p-6 shadow-xl space-y-4">
          <h3 className="text-base font-bold font-mono text-white flex items-center gap-2">
            <Lock className="w-5 h-5 text-emerald-400" /> Security Controls & Hardening
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Engineered with strict defensive security principles to prevent arbitrary code execution during project analysis:
          </p>
          <ul className="text-xs text-slate-300 space-y-2 list-disc list-inside font-mono">
            <li><b>Anti-Zip Slip Defense:</b> Canonical path containment verification.</li>
            <li><b>Zip Bomb Defense:</b> 150MB uncompressed threshold & 3000 file caps.</li>
            <li><b>Zero Code Execution:</b> Manifest parsing strictly via static AST/JSON/TOML parsers.</li>
            <li><b>Safe Filename Sanitization:</b> Removal of path separators and unsafe characters.</li>
            <li><b>Parameterized SQL:</b> SQL injection prevention with SQLite parameterized queries.</li>
          </ul>
        </div>
      </div>

      {/* Technology Stack Matrix */}
      <div className="bg-cyber-darker border border-cyber-border rounded-xl p-6 shadow-xl space-y-4">
        <h3 className="text-base font-bold font-mono text-white flex items-center gap-2">
          <Layers className="w-5 h-5 text-indigo-400" /> Technology Stack Matrix
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs font-mono">
          <div className="bg-cyber-darkest p-3 rounded-lg border border-cyber-border">
            <span className="text-slate-400 block text-[10px] uppercase">Frontend Tier</span>
            <span className="font-bold text-white text-sm block mt-1">React + TypeScript</span>
            <span className="text-slate-400 text-[11px] block mt-0.5">Vite, Tailwind CSS, Recharts, Lucide</span>
          </div>

          <div className="bg-cyber-darkest p-3 rounded-lg border border-cyber-border">
            <span className="text-slate-400 block text-[10px] uppercase">Backend Tier</span>
            <span className="font-bold text-white text-sm block mt-1">Python 3.14 & Flask</span>
            <span className="text-slate-400 text-[11px] block mt-0.5">REST APIs, Thread Pool, Blueprints</span>
          </div>

          <div className="bg-cyber-darkest p-3 rounded-lg border border-cyber-border">
            <span className="text-slate-400 block text-[10px] uppercase">SBOM Standards</span>
            <span className="font-bold text-white text-sm block mt-1">CycloneDX v1.5 JSON</span>
            <span className="text-slate-400 text-[11px] block mt-0.5">cyclonedx-python-lib & jsonschema</span>
          </div>

          <div className="bg-cyber-darkest p-3 rounded-lg border border-cyber-border">
            <span className="text-slate-400 block text-[10px] uppercase">Data Intelligence</span>
            <span className="font-bold text-white text-sm block mt-1">OSV.dev Vulnerabilities</span>
            <span className="text-slate-400 text-[11px] block mt-0.5">Real-time CVE/GHSA API, CVSS v3.1</span>
          </div>
        </div>
      </div>

      {/* CVSS v3.1 Severity Threshold Reference */}
      <div className="bg-cyber-darker border border-cyber-border rounded-xl p-6 shadow-xl space-y-4">
        <h3 className="text-base font-bold font-mono text-white flex items-center gap-2">
          <Terminal className="w-5 h-5 text-amber-400" /> Authoritative CVSS v3.1 Severity Thresholds
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs font-mono text-center">
          <div className="p-3 rounded-lg bg-red-950/40 border border-red-800/50">
            <span className="text-red-400 font-bold block text-sm">CRITICAL</span>
            <span className="text-white font-bold text-base block mt-1">9.0 – 10.0</span>
            <span className="text-slate-400 text-[10px] block mt-1">Immediate exploitation risk</span>
          </div>
          <div className="p-3 rounded-lg bg-orange-950/40 border border-orange-800/50">
            <span className="text-orange-400 font-bold block text-sm">HIGH</span>
            <span className="text-white font-bold text-base block mt-1">7.0 – 8.9</span>
            <span className="text-slate-400 text-[10px] block mt-1">Severe privilege or data impact</span>
          </div>
          <div className="p-3 rounded-lg bg-amber-950/40 border border-amber-800/50">
            <span className="text-amber-300 font-bold block text-sm">MEDIUM</span>
            <span className="text-white font-bold text-base block mt-1">4.0 – 6.9</span>
            <span className="text-slate-400 text-[10px] block mt-1">Requires preconditions or user action</span>
          </div>
          <div className="p-3 rounded-lg bg-blue-950/40 border border-blue-800/50">
            <span className="text-blue-400 font-bold block text-sm">LOW</span>
            <span className="text-white font-bold text-base block mt-1">0.1 – 3.9</span>
            <span className="text-slate-400 text-[10px] block mt-1">Minimal operational impact</span>
          </div>
        </div>
      </div>

      {/* Known Limitations & Academic Disclosures */}
      <div className="bg-cyber-darker border border-cyber-border rounded-xl p-6 shadow-xl space-y-3">
        <h3 className="text-base font-bold font-mono text-white">
          Known Limitations & Future Scope
        </h3>
        <div className="text-xs text-slate-300 font-mono space-y-2 leading-relaxed">
          <p>
            &bull; <b>Unpinned Dependencies:</b> Dependencies declared without concrete version pins (e.g. <code>requests</code> without <code>==x.y.z</code>) cannot be mapped to an exact advisory state without resolving against a remote repository registry index.
          </p>
          <p>
            &bull; <b>Transitive Depth in Non-Lockfiles:</b> A standalone <code>requirements.txt</code> or <code>package.json</code> contains only top-level direct dependencies. Full transitive dependency trees require lockfiles (<code>package-lock.json</code>, <code>poetry.lock</code>, <code>Pipfile.lock</code>).
          </p>
          <p>
            &bull; <b>Future Enhancements:</b> Integration with EPSS (Exploit Prediction Scoring System), CISA KEV (Known Exploited Vulnerabilities) catalog, and automated GitHub Actions CI/CD pipeline blocking.
          </p>
        </div>
      </div>
    </div>
  );
};
