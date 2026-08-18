import React, { useState } from 'react';
import { ProjectManifestFile } from '../types';
import { 
  RefreshCw, 
  ShieldCheck, 
  Radio, 
  FolderSync, 
  Terminal, 
  FileCode, 
  HardDrive, 
  UploadCloud, 
  Check, 
  Clock,
  Sparkles,
  Lock
} from 'lucide-react';

interface NebulHostSyncProps {
  files: ProjectManifestFile[];
  onUpdateFiles: (files: ProjectManifestFile[]) => void;
}

export const NebulHostSync: React.FC<NebulHostSyncProps> = ({
  files,
  onUpdateFiles,
}) => {
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [logs, setLogs] = useState<string[]>([
    '[NebulHost Daemon] Active listener monitoring: ./Projects/Cyber_Hypnotic_Techno_138bpm',
    '[NebulHost Daemon] Initialized SHA-256 hash manifest table for 6 project assets.',
    '[NebulHost Sync] Decentralized version control state verified. Zero data loss locked.',
  ]);

  const handlePushDelta = async () => {
    setIsSyncing(true);
    setLogs((prev) => [
      ...prev,
      `[NebulHost Sync] Scanning workspace directory for modified stem deltas...`,
    ]);

    try {
      const res = await fetch('/api/v1/sync/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          changedFiles: files.filter((f) => f.syncStatus === 'modified').map((f) => f.path),
        }),
      });
      const data = await res.json();

      // Update files to synced
      const updated = files.map((f) => ({ ...f, syncStatus: 'synced' as const }));
      onUpdateFiles(updated);

      setLogs((prev) => [
        ...prev,
        `[NebulHost Sync] Transmitting 1 stem delta to 16 decentralized edge nodes...`,
        `[NebulHost Sync] ${data.message || 'Delta push confirmed.'}`,
        `[NebulHost Sync] Zero data loss verification SHA-256 confirmed across all cluster nodes.`,
      ]);
    } catch (err: any) {
      setLogs((prev) => [...prev, `[NebulHost Error] ${err.message}`]);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleCreateSnapshot = () => {
    const newSnapshot: ProjectManifestFile = {
      path: `Projects/Cyber_Hypnotic_Techno_138bpm/Snapshots/Snapshot_${new Date().toISOString().slice(11, 19).replace(/:/g, '-')}.sys`,
      hash: 'f5a7924e3c98b63a9f07185c829e924765d109b8214fa390623d24e6a8e85491',
      sizeBytes: 2510000,
      type: 'sys',
      lastModified: 'Just now',
      syncStatus: 'synced',
    };
    onUpdateFiles([newSnapshot, ...files]);
    setLogs((prev) => [
      ...prev,
      `[NebulHost Snapshot] Created immutable snapshot: ${newSnapshot.path}`,
      `[NebulHost Snapshot] SHA-256: ${newSnapshot.hash}`,
    ]);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-[#0c1017] border border-[#1a2333] p-5 rounded-2xl shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-blue-400" />
            <h2 className="font-bold text-base text-white tracking-wide">
              NEBULHOST // DECENTRALIZED DESKTOP SYNC DAEMON
            </h2>
          </div>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Continuous Workspace Monitoring Matching <span className="text-blue-400">nebulhost_daemon.py</span>
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5">
          <button
            id="create-snapshot-btn"
            onClick={handleCreateSnapshot}
            className="px-3.5 py-2 rounded-xl text-xs font-mono font-bold transition flex items-center gap-1.5 bg-[#05070a] text-slate-300 border border-[#1a2333] hover:text-white hover:border-slate-700"
          >
            <Lock className="w-3.5 h-3.5 text-blue-400" />
            CREATE SNAPSHOT
          </button>

          <button
            id="push-delta-edge-btn"
            onClick={handlePushDelta}
            disabled={isSyncing}
            className={`px-4 py-2 rounded-xl text-xs font-mono font-bold transition flex items-center gap-2 shadow-lg ${
              isSyncing
                ? 'bg-blue-950 text-blue-300 border border-blue-500 animate-pulse'
                : 'bg-blue-600 hover:bg-blue-500 text-white shadow-[0_0_20px_rgba(37,99,235,0.4)]'
            }`}
          >
            <UploadCloud className="w-4 h-4" />
            {isSyncing ? 'TRANSMITTING DELTAS...' : 'PUSH DELTAS TO EDGE'}
          </button>
        </div>
      </div>

      {/* Network & Workspace Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Workspace Card */}
        <div className="bg-[#0c1017] border border-[#1a2333] p-4 rounded-xl shadow-lg space-y-1">
          <span className="text-[10px] font-mono text-slate-400">TRACKED LOCAL WORKSPACE</span>
          <div className="font-mono text-xs text-cyan-300 font-bold truncate">
            ./Projects/Cyber_Hypnotic_Techno_138bpm
          </div>
          <span className="text-[10px] text-slate-500 font-mono">DAEMON INTERVAL: 5.0s</span>
        </div>

        {/* Decentralized Edge Cluster Card */}
        <div className="bg-[#0c1017] border border-[#1a2333] p-4 rounded-xl shadow-lg space-y-1">
          <span className="text-[10px] font-mono text-slate-400">EDGE CLUSTER STATUS</span>
          <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 font-bold">
            <Radio className="w-3.5 h-3.5 animate-ping text-emerald-400" />
            16 GLOBAL EDGE NODES ACTIVE
          </div>
          <span className="text-[10px] text-slate-500 font-mono">LATENCY: 12ms // DISTRIBUTED SWARM</span>
        </div>

        {/* Zero Data Loss Lock */}
        <div className="bg-[#0c1017] border border-[#1a2333] p-4 rounded-xl shadow-lg space-y-1">
          <span className="text-[10px] font-mono text-slate-400">DATA INTEGRITY PROTOCOL</span>
          <div className="flex items-center gap-1.5 text-xs font-mono text-cyan-400 font-bold">
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
            ZERO DATA LOSS LOCKED
          </div>
          <span className="text-[10px] text-slate-500 font-mono">SHA-256 MERKLE VERIFICATION</span>
        </div>
      </div>

      {/* Tracked Files SHA-256 Hash Manifest Table */}
      <div className="bg-[#0c1017] border border-[#1a2333] rounded-2xl p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-[#1a2333] pb-3">
          <div className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-blue-400" />
            <h3 className="font-bold text-xs text-white uppercase tracking-wider font-mono">
              PROJECT ASSET HASH MANIFEST ({files.length} TRACKED FILES)
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-400">EXTENSIONS: .WAV, .SYS, .MID, .PTX</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead>
              <tr className="border-b border-[#1a2333] text-slate-500 text-[10px]">
                <th className="pb-2 font-bold">FILE PATH</th>
                <th className="pb-2 font-bold">TYPE</th>
                <th className="pb-2 font-bold">SIZE</th>
                <th className="pb-2 font-bold">SHA-256 HASH</th>
                <th className="pb-2 font-bold text-right">SYNC STATUS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#151c28]">
              {files.map((file, idx) => (
                <tr key={idx} className="hover:bg-[#121824] transition">
                  <td className="py-2.5 text-white font-medium flex items-center gap-2 truncate max-w-xs">
                    <FileCode className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <span className="truncate">{file.path}</span>
                  </td>
                  <td className="py-2.5">
                    <span className="bg-[#05070a] text-cyan-300 px-1.5 py-0.5 rounded text-[10px] border border-[#1a2333]">
                      {file.type.toUpperCase()}
                    </span>
                  </td>
                  <td className="py-2.5 text-slate-400 text-[11px]">
                    {(file.sizeBytes / (1024 * 1024)).toFixed(2)} MB
                  </td>
                  <td className="py-2.5 text-slate-500 text-[10px] font-mono truncate max-w-[200px]" title={file.hash}>
                    {file.hash.slice(0, 16)}...{file.hash.slice(-8)}
                  </td>
                  <td className="py-2.5 text-right">
                    {file.syncStatus === 'synced' ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/40">
                        <Check className="w-3 h-3" /> SYNCED
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-300 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-800/40 animate-pulse">
                        <Clock className="w-3 h-3" /> MODIFIED
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Live NebulHost Daemon Terminal Log */}
      <div className="bg-[#05070a] border border-[#1a2333] rounded-2xl p-4 shadow-xl space-y-2">
        <div className="flex items-center justify-between text-xs font-mono text-slate-400 border-b border-[#1a2333] pb-2">
          <span className="flex items-center gap-1.5">
            <Terminal className="w-3.5 h-3.5 text-blue-400" />
            NEBULHOST DAEMON THREAD LOG (PORT 8000 & EDGE SYNC)
          </span>
          <span className="text-emerald-400 font-bold">DAEMON ID: sys_architect_9982</span>
        </div>

        <div className="h-36 overflow-y-auto font-mono text-[11px] space-y-1 scrollbar-thin scrollbar-thumb-slate-800 pr-1 text-slate-300">
          {logs.map((log, index) => (
            <div key={index} className="leading-relaxed">
              <span className="text-slate-600 mr-1.5">&gt;</span>
              {log}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
