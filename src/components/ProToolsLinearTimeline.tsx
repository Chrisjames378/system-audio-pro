import React, { useState, useEffect, useRef } from 'react';
import { StemTrack, ProToolsEditMode, ProToolsEditTool } from '../types';
import { 
  Sliders, 
  Scissors, 
  Hand, 
  Search, 
  MoveHorizontal, 
  Layers, 
  Volume2, 
  Radio, 
  Sparkles, 
  Zap, 
  CornerDownRight, 
  ChevronRight, 
  Maximize2, 
  Minimize2, 
  ChevronsRight, 
  RotateCcw,
  Keyboard
} from 'lucide-react';

interface ProToolsLinearTimelineProps {
  tracks: StemTrack[];
  onUpdateTracks: (tracks: StemTrack[]) => void;
  isPlaying: boolean;
  currentStep: number;
  currentBar: number;
  bpm: number;
  onOpenCheatSheet: () => void;
}

interface AudioRegion {
  id: string;
  trackId: string;
  startStep: number;
  durationSteps: number;
  name: string;
  fadeInSteps: number;
  fadeOutSteps: number;
  clipGainDb: number;
  isMuted: boolean;
}

export const ProToolsLinearTimeline: React.FC<ProToolsLinearTimelineProps> = ({
  tracks,
  onUpdateTracks,
  isPlaying,
  currentStep,
  currentBar,
  bpm,
  onOpenCheatSheet,
}) => {
  const [editMode, setEditMode] = useState<ProToolsEditMode>('GRID');
  const [editTool, setEditTool] = useState<ProToolsEditTool>('SMART');
  const [zoomLevel, setZoomLevel] = useState<number>(2); // 1 to 5
  const [nudgeValue, setNudgeValue] = useState<'1-frame' | '1-16th' | '1-beat' | '100ms'>('1-16th');
  const [selectedTrackId, setSelectedTrackId] = useState<string>(tracks[0]?.id || 'track-1');
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null);
  const [isZoomToggled, setIsZoomToggled] = useState<boolean>(false);
  const [lastActionToast, setLastActionToast] = useState<string | null>(null);

  // Linear Tape Regions
  const [regions, setRegions] = useState<AudioRegion[]>(() => {
    const list: AudioRegion[] = [];
    tracks.forEach((t) => {
      list.push(
        {
          id: `reg-${t.id}-1`,
          trackId: t.id,
          startStep: 0,
          durationSteps: 16,
          name: `${t.name} (Take 01)`,
          fadeInSteps: 1,
          fadeOutSteps: 1,
          clipGainDb: 0,
          isMuted: false,
        },
        {
          id: `reg-${t.id}-2`,
          trackId: t.id,
          startStep: 16,
          durationSteps: 16,
          name: `${t.name} (Take 02)`,
          fadeInSteps: 1,
          fadeOutSteps: 2,
          clipGainDb: 0,
          isMuted: false,
        }
      );
    });
    return list;
  });

  const timelineContainerRef = useRef<HTMLDivElement | null>(null);

  const triggerToast = (msg: string) => {
    setLastActionToast(msg);
    setTimeout(() => setLastActionToast(null), 2500);
  };

  // Pro Tools Muscle Memory Global Keyboard Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Avoid hotkeys when typing in text inputs
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }

      const key = e.key.toLowerCase();

      // Zoom commands: R / T / E
      if (key === 'r' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setZoomLevel((prev) => Math.max(1, prev - 1));
        triggerToast('Zoom Out (R)');
      } else if (key === 't' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setZoomLevel((prev) => Math.min(5, prev + 1));
        triggerToast('Zoom In (T)');
      } else if (key === 'e' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setIsZoomToggled((prev) => !prev);
        triggerToast(`Zoom Toggle ${!isZoomToggled ? 'ON (E)' : 'OFF'}`);
      }

      // Pro Tools Edit Modes: F1 - F4
      if (e.key === 'F1') {
        e.preventDefault();
        setEditMode('SHUFFLE');
        triggerToast('Edit Mode: SHUFFLE (F1)');
      } else if (e.key === 'F2') {
        e.preventDefault();
        setEditMode('SLIP');
        triggerToast('Edit Mode: SLIP (F2)');
      } else if (e.key === 'F3') {
        e.preventDefault();
        setEditMode('SPOT');
        triggerToast('Edit Mode: SPOT (F3)');
      } else if (e.key === 'F4') {
        e.preventDefault();
        setEditMode('GRID');
        triggerToast('Edit Mode: GRID (F4)');
      }

      // Pro Tools Tools: F5 - F8 / Smart Tool
      if (e.key === 'F5') {
        e.preventDefault();
        setEditTool('ZOOM');
        triggerToast('Tool: ZOOMER (F5)');
      } else if (e.key === 'F6') {
        e.preventDefault();
        setEditTool('TRIM');
        triggerToast('Tool: TRIMMER (F6)');
      } else if (e.key === 'F7') {
        e.preventDefault();
        setEditTool('SELECTOR');
        triggerToast('Tool: SELECTOR I-BEAM (F7)');
      } else if (e.key === 'F8') {
        e.preventDefault();
        setEditTool('GRABBER');
        triggerToast('Tool: GRABBER HAND (F8)');
      } else if (e.key === 'Escape') {
        setEditTool('SMART');
        triggerToast('Tool: SMART TOOL (F6+F7+F8)');
      }

      // Separate / Split Region: Cmd+E or B
      if ((e.key === 'b' && !e.metaKey && !e.ctrlKey) || ((e.metaKey || e.ctrlKey) && key === 'e')) {
        e.preventDefault();
        handleSeparateAtPlayhead();
      }

      // Trim Start / End: A / S
      if (key === 'a' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleTrimStartToPlayhead();
      } else if (key === 's' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleTrimEndToPlayhead();
      }

      // Fades: D / F / G
      if (key === 'd' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleFadeIn();
      } else if (key === 'f' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleCrossfade();
      } else if (key === 'g' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleFadeOut();
      }

      // Nudge: , / .
      if (e.key === ',') {
        e.preventDefault();
        handleNudge(-1);
      } else if (e.key === '.') {
        e.preventDefault();
        handleNudge(1);
      }

      // Zoom Presets: 1 - 5
      if (['1', '2', '3', '4', '5'].includes(e.key) && !e.metaKey && !e.ctrlKey) {
        setZoomLevel(parseInt(e.key));
        triggerToast(`Zoom Preset ${e.key}`);
      }

      // Cheat sheet: ?
      if (e.key === '?') {
        e.preventDefault();
        onOpenCheatSheet();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentStep, selectedTrackId, selectedRegionId, isZoomToggled]);

  // Separate Region at current playhead
  const handleSeparateAtPlayhead = () => {
    setRegions((prev) => {
      const nextList: AudioRegion[] = [];
      prev.forEach((reg) => {
        if (
          reg.trackId === selectedTrackId &&
          currentStep > reg.startStep &&
          currentStep < reg.startStep + reg.durationSteps
        ) {
          const firstDuration = currentStep - reg.startStep;
          const secondDuration = reg.durationSteps - firstDuration;

          nextList.push({
            ...reg,
            id: `${reg.id}-A`,
            durationSteps: firstDuration,
            name: `${reg.name} (Part A)`,
          });
          nextList.push({
            ...reg,
            id: `${reg.id}-B`,
            startStep: currentStep,
            durationSteps: secondDuration,
            name: `${reg.name} (Part B)`,
          });
        } else {
          nextList.push(reg);
        }
      });
      return nextList;
    });
    triggerToast(`Split Region at Step ${currentStep + 1} (Cmd+E / B)`);
  };

  const handleTrimStartToPlayhead = () => {
    setRegions((prev) =>
      prev.map((reg) => {
        if (
          reg.trackId === selectedTrackId &&
          currentStep > reg.startStep &&
          currentStep < reg.startStep + reg.durationSteps
        ) {
          const delta = currentStep - reg.startStep;
          return {
            ...reg,
            startStep: currentStep,
            durationSteps: reg.durationSteps - delta,
          };
        }
        return reg;
      })
    );
    triggerToast('Trimmed Region Start (A)');
  };

  const handleTrimEndToPlayhead = () => {
    setRegions((prev) =>
      prev.map((reg) => {
        if (
          reg.trackId === selectedTrackId &&
          currentStep > reg.startStep &&
          currentStep < reg.startStep + reg.durationSteps
        ) {
          return {
            ...reg,
            durationSteps: currentStep - reg.startStep,
          };
        }
        return reg;
      })
    );
    triggerToast('Trimmed Region End (S)');
  };

  const handleFadeIn = () => {
    setRegions((prev) =>
      prev.map((reg) =>
        reg.trackId === selectedTrackId ? { ...reg, fadeInSteps: Math.min(4, reg.durationSteps / 2) } : reg
      )
    );
    triggerToast('Applied Fade-In (D)');
  };

  const handleCrossfade = () => {
    triggerToast('Applied Equal-Power Crossfade (F)');
  };

  const handleFadeOut = () => {
    setRegions((prev) =>
      prev.map((reg) =>
        reg.trackId === selectedTrackId ? { ...reg, fadeOutSteps: Math.min(4, reg.durationSteps / 2) } : reg
      )
    );
    triggerToast('Applied Fade-Out (G)');
  };

  const handleNudge = (direction: number) => {
    const stepAmount = nudgeValue === '1-frame' ? 1 : nudgeValue === '1-16th' ? 1 : nudgeValue === '1-beat' ? 4 : 2;
    setRegions((prev) =>
      prev.map((reg) => {
        if (selectedRegionId ? reg.id === selectedRegionId : reg.trackId === selectedTrackId) {
          return {
            ...reg,
            startStep: Math.max(0, reg.startStep + direction * stepAmount),
          };
        }
        return reg;
      })
    );
    triggerToast(`Nudged Region ${direction > 0 ? '+' : '-'}${stepAmount} steps (< / >)`);
  };

  const handleResetRegions = () => {
    const list: AudioRegion[] = [];
    tracks.forEach((t) => {
      list.push(
        {
          id: `reg-${t.id}-1`,
          trackId: t.id,
          startStep: 0,
          durationSteps: 16,
          name: `${t.name} (Take 01)`,
          fadeInSteps: 1,
          fadeOutSteps: 1,
          clipGainDb: 0,
          isMuted: false,
        },
        {
          id: `reg-${t.id}-2`,
          trackId: t.id,
          startStep: 16,
          durationSteps: 16,
          name: `${t.name} (Take 02)`,
          fadeInSteps: 1,
          fadeOutSteps: 2,
          clipGainDb: 0,
          isMuted: false,
        }
      );
    });
    setRegions(list);
    triggerToast('Reset Linear Tape Regions');
  };

  // Zoom Width Multiplier
  const stepWidthPx = 24 * zoomLevel; // 24px base per 16th note * zoom
  const totalTimelineWidthPx = 32 * stepWidthPx;

  return (
    <div className="space-y-4 font-mono">
      {/* Toast Notification Banner */}
      {lastActionToast && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2 bg-black/90 border border-cyan-400 rounded-xl text-cyan-300 text-xs font-mono shadow-[0_0_20px_rgba(0,242,254,0.4)] flex items-center gap-2 animate-bounce">
          <Zap className="w-4 h-4 text-cyan-400" />
          <span>{lastActionToast}</span>
        </div>
      )}

      {/* Pro Tools Edit Modes & Tool Palette Bar */}
      <div className="bg-[#080d14] border border-[#1a2333] rounded-2xl p-4 shadow-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1a2333] pb-3">
          {/* Edit Modes (Shuffle, Slip, Spot, Grid) */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-slate-500 uppercase font-bold mr-1">EDIT MODE:</span>
            {(['SHUFFLE', 'SLIP', 'SPOT', 'GRID'] as ProToolsEditMode[]).map((mode, i) => (
              <button
                key={mode}
                onClick={() => {
                  setEditMode(mode);
                  triggerToast(`Edit Mode: ${mode} (F${i + 1})`);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition border ${
                  editMode === mode
                    ? mode === 'SHUFFLE'
                      ? 'bg-amber-500 text-black border-amber-400 font-black shadow-md'
                      : mode === 'SLIP'
                      ? 'bg-cyan-500 text-black border-cyan-400 font-black shadow-md'
                      : mode === 'SPOT'
                      ? 'bg-rose-500 text-white border-rose-400 font-black shadow-md'
                      : 'bg-emerald-500 text-black border-emerald-400 font-black shadow-md'
                    : 'bg-[#05070a] text-slate-400 border-slate-800 hover:text-white'
                }`}
                title={`Pro Tools ${mode} Mode (F${i + 1})`}
              >
                {mode} <span className="text-[9px] opacity-70">F{i + 1}</span>
              </button>
            ))}
          </div>

          {/* Edit Tools (Zoom, Trim, Selector, Grabber, Scrub, Smart) */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={() => {
                setEditTool('SMART');
                triggerToast('Tool: SMART TOOL (F6+F7+F8)');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition border flex items-center gap-1.5 ${
                editTool === 'SMART'
                  ? 'bg-gradient-to-r from-cyan-500 to-purple-500 text-black font-black border-cyan-300 shadow-[0_0_12px_rgba(0,242,254,0.3)]'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
              }`}
              title="Smart Tool: Top=Selector, Bottom=Grabber, Edges=Trimmer, Corners=Fades (Escape or F6+F7+F8)"
            >
              <Sparkles className="w-3.5 h-3.5" />
              SMART TOOL
            </button>

            {[
              { id: 'ZOOM', label: 'ZOOM', hotkey: 'F5', icon: <Search className="w-3 h-3" /> },
              { id: 'TRIM', label: 'TRIM', hotkey: 'F6', icon: <Scissors className="w-3 h-3" /> },
              { id: 'SELECTOR', label: 'I-BEAM', hotkey: 'F7', icon: <MoveHorizontal className="w-3 h-3" /> },
              { id: 'GRABBER', label: 'GRABBER', hotkey: 'F8', icon: <Hand className="w-3 h-3" /> },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setEditTool(t.id as any);
                  triggerToast(`Tool: ${t.label} (${t.hotkey})`);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition border flex items-center gap-1 ${
                  editTool === t.id
                    ? 'bg-cyan-500 text-black border-cyan-400 shadow-md'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                }`}
                title={`${t.label} Tool (${t.hotkey})`}
              >
                {t.icon}
                <span>{t.label}</span>
                <span className="text-[8px] opacity-60">{t.hotkey}</span>
              </button>
            ))}
          </div>

          {/* Muscle Memory Shortcuts Sheet Button */}
          <button
            onClick={onOpenCheatSheet}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-950 text-cyan-300 border border-cyan-500/50 hover:bg-cyan-900 text-xs font-bold transition shadow-sm"
            title="Open Pro Tools Muscle Memory Keyboard Commands"
          >
            <Keyboard className="w-3.5 h-3.5" />
            <span>KEY COMMANDS (?)</span>
          </button>
        </div>

        {/* Nudge & Quick Editing Action Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Nudge Controls */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-slate-500 uppercase">NUDGE VALUE:</span>
            <select
              value={nudgeValue}
              onChange={(e) => setNudgeValue(e.target.value as any)}
              className="bg-[#05070a] border border-slate-700 rounded-lg px-2.5 py-1 text-cyan-300 text-xs focus:outline-none"
            >
              <option value="1-frame">1 Frame (SMPTE)</option>
              <option value="1-16th">1/16 Note Grid</option>
              <option value="1-beat">1 Beat (1/4 Note)</option>
              <option value="100ms">100 Milliseconds</option>
            </select>
            <button
              onClick={() => handleNudge(-1)}
              className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 text-xs"
              title="Nudge Left (,)"
            >
              &lt; NUDGE
            </button>
            <button
              onClick={() => handleNudge(1)}
              className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 text-xs"
              title="Nudge Right (.)"
            >
              NUDGE &gt;
            </button>
          </div>

          {/* Quick Fades & Trim Buttons */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={handleSeparateAtPlayhead}
              className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 text-[11px] flex items-center gap-1"
              title="Separate Region at Playhead (Cmd+E / B)"
            >
              SPLIT (B)
            </button>
            <button
              onClick={handleTrimStartToPlayhead}
              className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 text-[11px]"
              title="Trim Start to Cursor (A)"
            >
              TRIM START (A)
            </button>
            <button
              onClick={handleTrimEndToPlayhead}
              className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 text-[11px]"
              title="Trim End to Cursor (S)"
            >
              TRIM END (S)
            </button>
            <button
              onClick={handleFadeIn}
              className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-700 text-[11px]"
              title="Fade In (D)"
            >
              FADE IN (D)
            </button>
            <button
              onClick={handleCrossfade}
              className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-slate-700 text-[11px]"
              title="Crossfade (F)"
            >
              X-FADE (F)
            </button>
            <button
              onClick={handleFadeOut}
              className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-700 text-[11px]"
              title="Fade Out (G)"
            >
              FADE OUT (G)
            </button>
            <button
              onClick={handleResetRegions}
              className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-rose-300 border border-slate-700 text-[11px] flex items-center gap-1"
              title="Reset Regions to Default"
            >
              <RotateCcw className="w-3 h-3" />
              RESET
            </button>
          </div>

          {/* Zoom Presets 1-5 */}
          <div className="flex items-center gap-1">
            <span className="text-[10px] text-slate-500 mr-1">ZOOM:</span>
            {[1, 2, 3, 4, 5].map((lvl) => (
              <button
                key={lvl}
                onClick={() => setZoomLevel(lvl)}
                className={`w-6 h-6 rounded text-[10px] font-bold border transition ${
                  zoomLevel === lvl
                    ? 'bg-cyan-500 text-black border-cyan-400'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                }`}
                title={`Zoom Preset ${lvl}`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Linear Tape-Style Edit Timeline */}
      <div
        ref={timelineContainerRef}
        className="bg-[#05080e] border border-[#1a2333] rounded-2xl p-4 shadow-2xl overflow-x-auto select-none"
      >
        <div style={{ minWidth: `${totalTimelineWidthPx + 160}px` }}>
          {/* Dual Ruler: Bars|Beats & SMPTE Timecode */}
          <div className="flex items-center border-b border-[#1a2333] pb-2 mb-2 sticky top-0 bg-[#05080e] z-10">
            {/* Header placeholder */}
            <div className="w-40 shrink-0 text-[10px] font-bold text-slate-500 uppercase pr-4 flex items-center justify-between">
              <span>TRACK / I/O</span>
              <span>RULER</span>
            </div>

            {/* Timecode & Step markers */}
            <div className="flex-1 flex relative h-8">
              {Array.from({ length: 32 }, (_, sIdx) => {
                const isBar = sIdx % 16 === 0;
                const isBeat = sIdx % 4 === 0;
                const barNumber = Math.floor(sIdx / 16) + 1;
                const beatNumber = (Math.floor(sIdx / 4) % 4) + 1;

                return (
                  <div
                    key={sIdx}
                    style={{ width: `${stepWidthPx}px` }}
                    className={`h-full border-l text-[9px] pl-1 flex flex-col justify-between ${
                      isBar ? 'border-cyan-500/70 text-cyan-300 font-bold' : isBeat ? 'border-slate-700 text-slate-400' : 'border-slate-800/40 text-slate-600'
                    }`}
                  >
                    <span>{isBeat ? `${barNumber}|${beatNumber}` : ''}</span>
                    <span className="text-[8px] text-slate-500">
                      {isBeat ? `01:00:0${Math.floor(sIdx / 8)}:${(sIdx % 8) * 3}` : ''}
                    </span>
                  </div>
                );
              })}

              {/* Red Playhead Cursor Line */}
              {isPlaying && (
                <div
                  className="absolute top-0 bottom-0 w-[2px] bg-red-500 shadow-[0_0_12px_rgba(239,68,68,1)] z-20 pointer-events-none transition-all duration-75"
                  style={{ left: `${currentStep * stepWidthPx}px` }}
                >
                  <div className="w-3 h-3 bg-red-500 rotate-45 -translate-x-1/2 -translate-y-1/2 rounded-xs" />
                </div>
              )}
            </div>
          </div>

          {/* Multitrack Tape Arrangement Lanes */}
          <div className="space-y-2">
            {tracks.map((track) => {
              const isSelected = track.id === selectedTrackId;
              const trackRegions = regions.filter((r) => r.trackId === track.id);
              const heightClass = isZoomToggled && isSelected ? 'h-32' : 'h-20';

              return (
                <div
                  key={track.id}
                  onClick={() => setSelectedTrackId(track.id)}
                  className={`flex items-stretch rounded-xl border transition-all ${
                    isSelected
                      ? 'bg-[#0a101d] border-cyan-500/60 shadow-[0_0_15px_rgba(0,242,254,0.15)]'
                      : 'bg-[#080c14] border-[#1a2333] hover:border-slate-700'
                  }`}
                >
                  {/* Left Track Control Strip */}
                  <div className="w-40 shrink-0 p-3 border-r border-[#1a2333] flex flex-col justify-between bg-[#06090e]/80 rounded-l-xl">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-white truncate" style={{ color: track.color }}>
                          {track.name}
                        </span>
                        <span className="text-[9px] px-1 rounded bg-slate-900 text-slate-400">
                          {track.category}
                        </span>
                      </div>
                      <span className="text-[9px] text-slate-500 block">HDX Bus 1-2</span>
                    </div>

                    <div className="flex items-center gap-1.5 pt-1">
                      <span className={`w-2 h-2 rounded-full ${track.armed ? 'bg-red-500 animate-ping' : 'bg-slate-700'}`} />
                      <span className="text-[9px] text-slate-400">
                        VOL: {track.volume.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* Right Linear Tape Waveform Canvas / Region Blocks */}
                  <div className={`flex-1 relative ${heightClass} p-1 overflow-hidden flex items-center`}>
                    {/* Grid Background Lines */}
                    <div className="absolute inset-0 flex pointer-events-none">
                      {Array.from({ length: 32 }, (_, i) => (
                        <div
                          key={i}
                          style={{ width: `${stepWidthPx}px` }}
                          className={`h-full border-l ${
                            i % 16 === 0 ? 'border-cyan-500/20' : i % 4 === 0 ? 'border-slate-800' : 'border-slate-900/30'
                          }`}
                        />
                      ))}
                    </div>

                    {/* Audio Regions / Tape Clips */}
                    {trackRegions.map((reg) => {
                      const isRegSelected = reg.id === selectedRegionId;
                      const leftPx = reg.startStep * stepWidthPx;
                      const widthPx = reg.durationSteps * stepWidthPx;

                      return (
                        <div
                          key={reg.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedRegionId(reg.id);
                            setSelectedTrackId(track.id);
                          }}
                          style={{ left: `${leftPx}px`, width: `${widthPx}px` }}
                          className={`absolute top-1 bottom-1 rounded-lg border overflow-hidden cursor-grab active:cursor-grabbing flex flex-col justify-between p-2 transition-all ${
                            isRegSelected
                              ? 'bg-cyan-950/70 border-cyan-400 shadow-[0_0_12px_rgba(0,242,254,0.3)]'
                              : 'bg-[#0d1624] border-slate-700/80 hover:border-cyan-500/50'
                          }`}
                        >
                          {/* Region Header */}
                          <div className="flex items-center justify-between text-[10px] relative z-10">
                            <span className="font-bold text-white truncate max-w-[80%]">{reg.name}</span>
                            <span className="text-[9px] text-slate-400 font-mono">
                              {reg.durationSteps}s
                            </span>
                          </div>

                          {/* Simulated Audio Waveform Peaks */}
                          <div className="flex items-center gap-[2px] h-8 relative z-0 opacity-80">
                            {Array.from({ length: Math.floor(widthPx / 4) }, (_, wIdx) => {
                              const hRatio = 0.2 + (Math.sin(wIdx * 0.4) * 0.4) + (Math.cos(wIdx * 0.9) * 0.3);
                              return (
                                <div
                                  key={wIdx}
                                  className="w-[2px] rounded-full"
                                  style={{
                                    height: `${Math.max(15, Math.min(95, hRatio * 100))}%`,
                                    backgroundColor: track.color || '#00f2fe',
                                  }}
                                />
                              );
                            })}
                          </div>

                          {/* Region Fade Indicators */}
                          <div className="flex items-center justify-between text-[8px] text-slate-500 relative z-10">
                            <span>{reg.fadeInSteps > 0 ? `▲ / ${reg.fadeInSteps}` : ''}</span>
                            <span>0.0 dB</span>
                            <span>{reg.fadeOutSteps > 0 ? `\\ ${reg.fadeOutSteps} ▲` : ''}</span>
                          </div>
                        </div>
                      );
                    })}

                    {/* Active Playhead on Track */}
                    {isPlaying && (
                      <div
                        className="absolute top-0 bottom-0 w-[2px] bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)] pointer-events-none z-30"
                        style={{ left: `${currentStep * stepWidthPx}px` }}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
