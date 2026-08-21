import React, { useState, useEffect } from 'react';
import { ModalView } from '../types';
import { HeaderVisualizer } from './HeaderVisualizer';
import { LoopbackRecordingModal } from './LoopbackRecordingModal';
import { loopbackRecorder } from '../audio/loopbackRecorder';
import { 
  Sliders, 
  Cpu, 
  Network, 
  Sparkles, 
  RefreshCw, 
  Terminal, 
  Play, 
  Pause, 
  Square, 
  Repeat, 
  Volume2, 
  Radio, 
  Flame,
  Download,
  Circle,
  Film,
  Disc,
  Keyboard
} from 'lucide-react';

interface HeaderProps {
  currentView: ModalView;
  onSelectView: (view: ModalView) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onStop: () => void;
  bpm: number;
  onBpmChange: (bpm: number) => void;
  currentStep: number;
  currentBar: number;
  masterVolume: number;
  onMasterVolumeChange: (vol: number) => void;
  isEngineOnline: boolean;
  onInitEngine: () => void;
  onExportSession: () => void;
  onExportWav: () => void;
  onExportMidi: () => void;
  onToggleMidiModal: () => void;
  isMidiConnected: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  onSelectView,
  isPlaying,
  onTogglePlay,
  onStop,
  bpm,
  onBpmChange,
  currentStep,
  currentBar,
  masterVolume,
  onMasterVolumeChange,
  isEngineOnline,
  onInitEngine,
  onExportSession,
  onExportWav,
  onExportMidi,
  onToggleMidiModal,
  isMidiConnected,
}) => {
  const [isLoopbackModalOpen, setIsLoopbackModalOpen] = useState<boolean>(false);
  const [recStatus, setRecStatus] = useState(loopbackRecorder.getStatus());

  useEffect(() => {
    const unsub = loopbackRecorder.subscribe(() => {
      setRecStatus(loopbackRecorder.getStatus());
    });
    return unsub;
  }, []);

  const handleQuickLoopbackToggle = async () => {
    if (recStatus.isRecording) {
      await loopbackRecorder.stop();
      setIsLoopbackModalOpen(true);
    } else {
      if (!isEngineOnline) {
        onInitEngine();
      }
      if (!isPlaying) {
        onTogglePlay();
      }
      await loopbackRecorder.start();
    }
  };

  const navItems: Array<{ id: ModalView; label: string; icon: React.ReactNode; badge?: string; color: string }> = [
    { id: 'daw', label: 'DAW Timeline', icon: <Sliders className="w-4 h-4" />, color: 'text-cyan-400', badge: '32-BAR' },
    { id: 'pro-tools-studio', label: 'Pro Tools Studio', icon: <Film className="w-4 h-4" />, color: 'text-purple-400', badge: '100+ CH/SMPTE' },
    { id: 'neural-generator', label: 'Neural Generator', icon: <Sparkles className="w-4 h-4" />, color: 'text-amber-400', badge: 'HEARTMULA' },
    { id: 'modulation-matrix', label: 'Modulation Matrix', icon: <Network className="w-4 h-4" />, color: 'text-purple-400', badge: 'ZERO-LATENCY' },
    { id: 'granular-void', label: 'Granular Void', icon: <Radio className="w-4 h-4" />, color: 'text-emerald-400', badge: 'PARTICLE SYNTH' },
    { id: 'nebulhost-sync', label: 'NebulHost Sync', icon: <RefreshCw className="w-4 h-4" />, color: 'text-blue-400', badge: 'ZERO-LOSS' },
    { id: 'cpp-bridge', label: 'C++ Hardware Bridge', icon: <Terminal className="w-4 h-4" />, color: 'text-rose-400', badge: 'JUCE/CLAP' },
  ];

  return (
    <header className="border-b border-[#1a2333] bg-[#0c1017]/95 backdrop-blur-md sticky top-0 z-50 px-4 lg:px-6 py-3 flex flex-col gap-3 shadow-2xl">
      {/* Top Branding & Master Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Logo & Title */}
        <div className="flex items-center space-x-3.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-400 via-blue-600 to-purple-600 flex items-center justify-center text-black font-black text-sm shadow-[0_0_20px_rgba(0,242,254,0.35)] border border-cyan-300/30">
            SA
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-extrabold tracking-wider text-base bg-gradient-to-r from-cyan-400 via-purple-300 to-emerald-400 bg-clip-text text-transparent">
                SYSTEM-AUDIO // PRO SUITE
              </h1>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-950/80 text-cyan-400 border border-cyan-800/60">
                v1.0.0
              </span>
            </div>
            <p className="text-[10px] text-slate-400 tracking-[0.2em] uppercase font-mono">
              &quot;Getting Lost in the System&quot; — 6-Modal Architecture
            </p>
          </div>
        </div>

        {/* Universal Transport Bar */}
        <div className="flex items-center flex-wrap gap-2.5 bg-[#05070a] border border-[#1a2333] rounded-xl px-3 py-1.5 shadow-inner">
          {/* Engine Status / Initialize */}
          <button
            id="engine-online-btn"
            onClick={onInitEngine}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all ${
              isEngineOnline
                ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-500/40 shadow-[0_0_12px_rgba(0,255,136,0.2)]'
                : 'bg-amber-950/60 text-amber-300 border border-amber-500/50 animate-pulse'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${isEngineOnline ? 'bg-emerald-400 animate-ping' : 'bg-amber-400'}`} />
            {isEngineOnline ? 'DSP ONLINE' : 'START ENGINE'}
          </button>

          {/* Web MIDI Controller Toggle */}
          <button
            id="midi-controller-modal-btn"
            onClick={onToggleMidiModal}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all border ${
              isMidiConnected
                ? 'bg-purple-950/60 text-purple-300 border-purple-500/50'
                : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
            }`}
            title="Web MIDI Hardware & Learn Mapping"
          >
            <Cpu className="w-3.5 h-3.5 text-purple-400" />
            <span>MIDI {isMidiConnected ? 'CONNECTED' : 'MAPPINGS'}</span>
          </button>

          {/* Transport Controls */}
          <div className="flex items-center gap-1 bg-[#0c1017] p-1 rounded-lg border border-[#1a2333]">
            <button
              id="transport-play-btn"
              onClick={onTogglePlay}
              className={`p-2 rounded-md transition-all flex items-center justify-center ${
                isPlaying
                  ? 'bg-cyan-500 text-black shadow-[0_0_15px_rgba(0,242,254,0.6)] font-bold'
                  : 'bg-slate-800/80 text-cyan-400 hover:bg-slate-700'
              }`}
              title={isPlaying ? 'Pause Timeline' : 'Play Timeline'}
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-black" /> : <Play className="w-4 h-4 fill-cyan-400" />}
            </button>

            <button
              id="transport-stop-btn"
              onClick={onStop}
              className="p-2 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition"
              title="Stop & Reset Timeline"
            >
              <Square className="w-4 h-4 fill-current" />
            </button>
          </div>

          {/* Loopback Internal Audio Record Button */}
          <div className="flex items-center gap-1">
            <button
              id="loopback-record-btn"
              onClick={handleQuickLoopbackToggle}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all border ${
                recStatus.isRecording
                  ? 'bg-rose-600 text-white border-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.6)] animate-pulse'
                  : 'bg-slate-900 hover:bg-slate-800 text-rose-400 border-rose-900/60'
              }`}
              title="Internal Loopback Recorder: Capture digital audio output directly with zero room noise"
            >
              <Circle className={`w-3 h-3 ${recStatus.isRecording ? 'fill-white' : 'fill-rose-500 text-rose-500'}`} />
              <span>{recStatus.isRecording ? `${recStatus.durationSec.toFixed(1)}s REC` : 'REC'}</span>
            </button>

            <button
              id="loopback-manager-btn"
              onClick={() => setIsLoopbackModalOpen(true)}
              className="px-2 py-1.5 rounded-lg bg-slate-900 text-slate-400 hover:text-white text-xs font-mono border border-slate-800"
              title="Open Internal Audio Clips Manager"
            >
              CLIPS ({recStatus.clipCount})
            </button>
          </div>

          {/* BPM Tempo Control */}
          <div className="flex items-center gap-2 px-2.5 py-1 bg-[#0c1017] rounded-lg border border-[#1a2333]">
            <span className="text-[10px] font-mono text-slate-400 uppercase">TEMPO</span>
            <input
              type="number"
              min={60}
              max={200}
              value={bpm}
              onChange={(e) => onBpmChange(Number(e.target.value))}
              className="w-12 bg-transparent text-cyan-400 font-mono font-bold text-sm text-center focus:outline-none border-b border-cyan-500/30"
            />
            <span className="text-[10px] font-mono text-cyan-400 font-bold">BPM</span>
          </div>

          {/* Bar & Step Counter Display */}
          <div className="flex items-center gap-2 px-3 py-1 bg-[#0c1017] rounded-lg border border-[#1a2333] font-mono text-xs">
            <span className="text-slate-500 text-[10px]">TIME</span>
            <span className="text-white font-bold tracking-wider">
              {String(currentBar).padStart(2, '0')} : {String((currentStep % 16) + 1).padStart(2, '0')}
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
          </div>

          {/* Real-time Header Output Audio Visualizer */}
          <HeaderVisualizer
            isPlaying={isPlaying}
            isEngineOnline={isEngineOnline}
            width={140}
            height={28}
          />

          {/* Master Volume */}
          <div className="flex items-center gap-2 px-2.5 py-1 bg-[#0c1017] rounded-lg border border-[#1a2333]">
            <Volume2 className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="range"
              min={0}
              max={1.2}
              step={0.01}
              value={masterVolume}
              onChange={(e) => onMasterVolumeChange(parseFloat(e.target.value))}
              className="w-16 accent-cyan-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
              title={`Master Volume: ${(masterVolume * 100).toFixed(0)}%`}
            />
            <span className="text-[10px] font-mono text-slate-300 w-7 text-right">
              {(masterVolume * 100).toFixed(0)}%
            </span>
          </div>

          {/* Export Action Group */}
          <div className="flex items-center gap-1.5">
            <button
              id="export-wav-btn"
              onClick={onExportWav}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-950/80 hover:bg-cyan-900/90 text-cyan-300 text-xs font-mono font-bold transition border border-cyan-700/50"
              title="Render and Download Offline Master WAV"
            >
              <Download className="w-3 h-3" />
              .WAV
            </button>

            <button
              id="export-midi-btn"
              onClick={onExportMidi}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-950/80 hover:bg-emerald-900/90 text-emerald-300 text-xs font-mono font-bold transition border border-emerald-700/50"
              title="Generate Standard MIDI Format 1 Multi-Track File"
            >
              <Download className="w-3 h-3" />
              .MID
            </button>

            <button
              id="export-session-btn"
              onClick={onExportSession}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-600/80 to-blue-600/80 hover:from-purple-500 hover:to-blue-500 text-white text-xs font-mono font-bold transition shadow-md border border-purple-400/30"
            >
              <Download className="w-3.5 h-3.5" />
              .SYS
            </button>
          </div>
        </div>
      </div>


      {/* 6-Modal Navigation Tabs */}
      <nav className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-slate-800">
        {navItems.map((item) => {
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              id={`nav-modal-${item.id}`}
              onClick={() => onSelectView(item.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                isActive
                  ? 'bg-[#151c28] border-cyan-500/60 text-white shadow-[0_0_15px_rgba(0,242,254,0.15)] font-bold'
                  : 'bg-[#0c1017]/70 border-[#1a2333] text-slate-400 hover:text-slate-200 hover:bg-[#121824]'
              }`}
            >
              <span className={isActive ? item.color : 'text-slate-500'}>{item.icon}</span>
              <span>{item.label}</span>
              {item.badge && (
                <span
                  className={`text-[9px] font-mono px-1.5 py-0.5 rounded tracking-tighter ${
                    isActive ? 'bg-cyan-950 text-cyan-300 border border-cyan-700/50' : 'bg-slate-900 text-slate-500'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Internal Audio Loopback Recording Modal */}
      <LoopbackRecordingModal
        isOpen={isLoopbackModalOpen}
        onClose={() => setIsLoopbackModalOpen(false)}
        isPlaying={isPlaying}
        onTogglePlay={onTogglePlay}
      />
    </header>
  );
};
