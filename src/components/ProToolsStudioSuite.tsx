import React, { useState } from 'react';
import { StemTrack } from '../types';
import { ProToolsMultitrackConsole } from './ProToolsMultitrackConsole';
import { ProToolsPostProductionSuite } from './ProToolsPostProductionSuite';
import { ProToolsLinearTimeline } from './ProToolsLinearTimeline';
import { ProToolsKeyboardCheatSheet } from './ProToolsKeyboardCheatSheet';
import { 
  Radio, 
  Film, 
  Sliders, 
  Keyboard, 
  Sparkles, 
  Disc, 
  Layers, 
  Activity, 
  ShieldCheck,
  Zap,
  Info
} from 'lucide-react';

interface ProToolsStudioSuiteProps {
  tracks: StemTrack[];
  onUpdateTracks: (tracks: StemTrack[]) => void;
  isPlaying: boolean;
  bpm: number;
  currentStep: number;
  currentBar: number;
}

export const ProToolsStudioSuite: React.FC<ProToolsStudioSuiteProps> = ({
  tracks,
  onUpdateTracks,
  isPlaying,
  bpm,
  currentStep,
  currentBar,
}) => {
  const [suiteSection, setSuiteSection] = useState<'timeline' | 'multitrack' | 'post-production'>('multitrack');
  const [isCheatSheetOpen, setIsCheatSheetOpen] = useState<boolean>(false);

  return (
    <div className="space-y-6 font-sans">
      {/* Studio Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0d1527] via-[#090e1a] to-[#120c1f] border border-cyan-500/30 p-5 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-purple-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-cyan-950 text-cyan-400 border border-cyan-700/60 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                PRO TOOLS HDX ULTIMATE ENGINE
              </span>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-purple-950 text-purple-300 border border-purple-800/60">
                POST-PRODUCTION &amp; MULTITRACK
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white font-mono">
              PRO TOOLS STUDIO // WORKFLOW DOMINANCE
            </h2>
            <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
              Engineered for <strong>Massive Multitrack Recording (100+ Live Channels)</strong>, 
              <strong>Hollywood Film/TV Post-Production</strong> (SMPTE Timecode, ITU-R BS.1770 LUFS Radar, 7.1.4 Dolby Atmos), 
              and <strong>Decades of Muscle Memory</strong> with instant single-key editing commands.
            </p>
          </div>

          {/* Quick Shortcuts Trigger */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setIsCheatSheetOpen(true)}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 text-xs font-mono font-bold transition shadow-md"
            >
              <Keyboard className="w-4 h-4 text-cyan-400" />
              <span>MUSCLE MEMORY KEY COMMANDS (?)</span>
            </button>
          </div>
        </div>

        {/* Section Navigation Tabs */}
        <div className="flex items-center gap-2 pt-5 overflow-x-auto">
          {[
            {
              id: 'multitrack',
              label: 'Massive Multitrack Recording (128 Channels)',
              icon: <Disc className="w-4 h-4 text-red-400" />,
              badge: '100+ LIVE CHANNELS',
            },
            {
              id: 'post-production',
              label: 'Post-Production & Film/TV Mixing',
              icon: <Film className="w-4 h-4 text-purple-400" />,
              badge: 'SMPTE & ATMOS 7.1.4',
            },
            {
              id: 'timeline',
              label: 'Linear Tape Edit Timeline',
              icon: <Sliders className="w-4 h-4 text-cyan-400" />,
              badge: 'SMART TOOL & GRID/SLIP',
            },
          ].map((sec) => (
            <button
              key={sec.id}
              onClick={() => setSuiteSection(sec.id as any)}
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-mono font-bold transition border whitespace-nowrap ${
                suiteSection === sec.id
                  ? 'bg-[#151c2c] text-white border-cyan-400 shadow-[0_0_15px_rgba(0,242,254,0.2)]'
                  : 'bg-[#080c14]/80 text-slate-400 border-[#1a2333] hover:text-slate-200'
              }`}
            >
              {sec.icon}
              <span>{sec.label}</span>
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-black/40 text-slate-400 border border-white/5">
                {sec.badge}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Active Section Content */}
      {suiteSection === 'multitrack' && (
        <ProToolsMultitrackConsole
          tracks={tracks}
          isPlaying={isPlaying}
          bpm={bpm}
        />
      )}

      {suiteSection === 'post-production' && (
        <ProToolsPostProductionSuite
          isPlaying={isPlaying}
          bpm={bpm}
          currentStep={currentStep}
          currentBar={currentBar}
        />
      )}

      {suiteSection === 'timeline' && (
        <ProToolsLinearTimeline
          tracks={tracks}
          onUpdateTracks={onUpdateTracks}
          isPlaying={isPlaying}
          currentStep={currentStep}
          currentBar={currentBar}
          bpm={bpm}
          onOpenCheatSheet={() => setIsCheatSheetOpen(true)}
        />
      )}

      {/* Muscle Memory Shortcuts Cheat Sheet Modal */}
      <ProToolsKeyboardCheatSheet
        isOpen={isCheatSheetOpen}
        onClose={() => setIsCheatSheetOpen(false)}
      />
    </div>
  );
};
