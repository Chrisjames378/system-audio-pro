import React, { useState } from 'react';
import { StemTrack } from '../types';
import { audioEngine } from '../audio/engine';
import { AudioVisualizer } from './AudioVisualizer';
import { TrackAutomationCanvas } from './TrackAutomationCanvas';
import { TempoAutomationCanvas } from './TempoAutomationCanvas';
import { 
  Volume2, 
  VolumeX, 
  Disc, 
  Wand2, 
  RotateCcw, 
  Activity, 
  Zap, 
  SlidersHorizontal,
  Music2,
  Layers,
  ChevronRight,
  ChevronLeft,
  Waves,
  LineChart,
  Gauge,
  Power
} from 'lucide-react';

interface DawTimelineProps {
  tracks: StemTrack[];
  onUpdateTracks: (tracks: StemTrack[]) => void;
  isPlaying: boolean;
  currentStep: number;
  currentBar: number;
  bpm: number;
  currentLiveBpm?: number;
  tempoAutomation?: number[];
  isTempoAutoEnabled?: boolean;
  onUpdateTempoAutomation?: (newPoints: number[]) => void;
  onToggleTempoAutomation?: (enabled: boolean) => void;
}

export const DawTimeline: React.FC<DawTimelineProps> = ({
  tracks,
  onUpdateTracks,
  isPlaying,
  currentStep,
  currentBar,
  bpm,
  currentLiveBpm,
  tempoAutomation: propTempoAutomation,
  isTempoAutoEnabled: propTempoEnabled,
  onUpdateTempoAutomation,
  onToggleTempoAutomation,
}) => {
  const [selectedTrackId, setSelectedTrackId] = useState<string>('track-2');
  const [activePage, setActivePage] = useState<number>(0); // 0 = steps 0-15 (Bar 1), 1 = steps 16-31 (Bar 2)
  const [timelineViewMode, setTimelineViewMode] = useState<'pattern' | 'automation' | 'tempo' | 'split'>('split');
  const [isTempoLaneOpen, setIsTempoLaneOpen] = useState<boolean>(true);
  const [localTempoAutomation, setLocalTempoAutomation] = useState<number[]>(() => 
    propTempoAutomation && propTempoAutomation.length === 32 ? propTempoAutomation : Array(32).fill(bpm)
  );
  const [localTempoEnabled, setLocalTempoEnabled] = useState<boolean>(propTempoEnabled ?? false);
  const [expandedAutomations, setExpandedAutomations] = useState<Record<string, boolean>>({
    'track-2': true, // Bass track open by default
  });

  const activeTempoPoints = propTempoAutomation ?? localTempoAutomation;
  const isTempoActive = propTempoEnabled ?? localTempoEnabled;

  const handleUpdateTempoCurve = (newPoints: number[]) => {
    setLocalTempoAutomation(newPoints);
    if (onUpdateTempoAutomation) {
      onUpdateTempoAutomation(newPoints);
    } else {
      audioEngine.setTempoAutomation(newPoints, isTempoActive);
    }
  };

  const handleToggleTempoActive = (enabled: boolean) => {
    setLocalTempoEnabled(enabled);
    if (onToggleTempoAutomation) {
      onToggleTempoAutomation(enabled);
    } else {
      audioEngine.setTempoAutomation(activeTempoPoints, enabled);
    }
  };

  const selectedTrack = tracks.find((t) => t.id === selectedTrackId) || tracks[0];

  const handleToggleStep = (trackId: string, stepIndex: number) => {
    const updated = tracks.map((t) => {
      if (t.id === trackId) {
        const newPattern = [...t.pattern];
        newPattern[stepIndex] = !newPattern[stepIndex];
        return { ...t, pattern: newPattern };
      }
      return t;
    });
    onUpdateTracks(updated);
  };

  const handleToggleMute = (trackId: string) => {
    const updated = tracks.map((t) => (t.id === trackId ? { ...t, mute: !t.mute } : t));
    onUpdateTracks(updated);
    audioEngine.setupTrackRouting(updated);
  };

  const handleToggleSolo = (trackId: string) => {
    const updated = tracks.map((t) => (t.id === trackId ? { ...t, solo: !t.solo } : t));
    onUpdateTracks(updated);
    audioEngine.setupTrackRouting(updated);
  };

  const handleVolumeChange = (trackId: string, vol: number) => {
    const updated = tracks.map((t) => (t.id === trackId ? { ...t, volume: vol } : t));
    onUpdateTracks(updated);
    audioEngine.setupTrackRouting(updated);
  };

  const handlePanChange = (trackId: string, pan: number) => {
    const updated = tracks.map((t) => (t.id === trackId ? { ...t, pan } : t));
    onUpdateTracks(updated);
    audioEngine.setupTrackRouting(updated);
  };

  const handleUpdateAutomation = (trackId: string, newAutomation: number[]) => {
    const updated = tracks.map((t) => (t.id === trackId ? { ...t, volumeAutomation: newAutomation } : t));
    onUpdateTracks(updated);
  };

  const handleToggleTrackAutomationExpanded = (trackId: string) => {
    setExpandedAutomations((prev) => ({
      ...prev,
      [trackId]: !prev[trackId],
    }));
  };

  const handleSynthParamChange = (trackId: string, key: string, val: number) => {
    const updated = tracks.map((t) => {
      if (t.id === trackId) {
        return {
          ...t,
          synthParams: { ...t.synthParams, [key]: val },
        };
      }
      return t;
    });
    onUpdateTracks(updated);
    audioEngine.setupTrackRouting(updated);
  };

  const handleAuditionVoice = (track: StemTrack) => {
    audioEngine.triggerTrackVoice(track, 0, 0);
  };

  const handleApplyPreset = (presetName: string) => {
    let updated = [...tracks];
    if (presetName === 'hypnotic-acid') {
      updated = tracks.map((t) => {
        if (t.category === 'kick') return { ...t, pattern: [true,false,false,false, true,false,false,false, true,false,false,false, true,false,false,false, true,false,false,false, true,false,false,false, true,false,false,false, true,false,false,false] };
        if (t.category === 'bass') return { ...t, pattern: [true,false,true,false, false,true,true,false, true,false,true,false, true,true,false,true, true,false,true,false, false,true,true,false, true,false,true,false, true,true,false,true], synthParams: { ...t.synthParams, cutoff: 1800, resonance: 20 } };
        if (t.category === 'perc') return { ...t, pattern: [false,false,true,false, false,false,true,false, false,false,true,false, false,false,true,true, false,false,true,false, false,false,true,false, false,false,true,false, true,false,true,true] };
        return t;
      });
    } else if (presetName === 'peak-breakdown') {
      updated = tracks.map((t) => {
        if (t.category === 'kick') return { ...t, pattern: [false,false,false,false, false,false,false,false, false,false,false,false, false,false,false,false, true,false,false,false, true,false,false,false, true,false,false,false, true,false,false,false] };
        if (t.category === 'void') return { ...t, pattern: [true,false,false,false, true,false,false,false, true,false,false,false, true,false,false,false, true,false,false,false, true,false,false,false, true,false,false,false, true,false,false,false] };
        return t;
      });
    }
    onUpdateTracks(updated);
    audioEngine.setupTrackRouting(updated);
  };

  const randomizePattern = (trackId: string) => {
    const updated = tracks.map((t) => {
      if (t.id === trackId) {
        const newPat = Array.from({ length: 32 }, () => Math.random() > 0.65);
        return { ...t, pattern: newPat };
      }
      return t;
    });
    onUpdateTracks(updated);
  };

  const clearPattern = (trackId: string) => {
    const updated = tracks.map((t) => {
      if (t.id === trackId) {
        return { ...t, pattern: Array(32).fill(false) };
      }
      return t;
    });
    onUpdateTracks(updated);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Quick Arrangement Presets */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-[#0c1017] border border-[#1a2333] p-4 rounded-2xl shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-cyan-400" />
            <h2 className="font-bold text-base text-white tracking-wide">
              DAW TIMELINE & 32-BAR SEQUENCER
            </h2>
          </div>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Project: <span className="text-cyan-400 font-bold">Cyber_Hypnotic_Techno_138bpm</span> // Multi-Track Neural Stems
          </p>
        </div>

        {/* Quick Arrangement Styles */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-slate-400">PRESETS:</span>
          <button
            id="preset-hypnotic-acid"
            onClick={() => handleApplyPreset('hypnotic-acid')}
            className="px-3 py-1.5 rounded-lg bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-500/40 text-cyan-300 text-xs font-mono font-bold transition flex items-center gap-1.5"
          >
            <Zap className="w-3 h-3 text-cyan-400" />
            138 ACID GROOVE
          </button>
          <button
            id="preset-peak-breakdown"
            onClick={() => handleApplyPreset('peak-breakdown')}
            className="px-3 py-1.5 rounded-lg bg-purple-950/80 hover:bg-purple-900 border border-purple-500/40 text-purple-300 text-xs font-mono font-bold transition flex items-center gap-1.5"
          >
            <Disc className="w-3 h-3 text-purple-400" />
            VOID BREAKDOWN
          </button>
        </div>
      </div>

      {/* Live DSP Master Canvas Audio Spectrum Visualizer */}
      <AudioVisualizer 
        isPlaying={isPlaying} 
        activeTrack={selectedTrack}
        bpm={bpm}
        defaultHeight={150}
      />

      {/* Sequencer Grid & Multi-Track Mixer Section */}
      <div className="bg-[#0c1017] border border-[#1a2333] rounded-2xl p-4 lg:p-6 shadow-2xl space-y-4">
        {/* Step Page Indicator & Timeline View Mode */}
        <div className="flex flex-wrap items-center justify-between border-b border-[#1a2333] pb-3 gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-slate-400">PAGE:</span>
              <div className="flex items-center bg-[#05070a] p-1 rounded-lg border border-[#1a2333]">
                <button
                  onClick={() => setActivePage(0)}
                  className={`px-3 py-1 rounded text-xs font-mono font-bold transition ${
                    activePage === 0 ? 'bg-cyan-500 text-black shadow-md' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  BAR 1 (STEPS 01 - 16)
                </button>
                <button
                  onClick={() => setActivePage(1)}
                  className={`px-3 py-1 rounded text-xs font-mono font-bold transition ${
                    activePage === 1 ? 'bg-cyan-500 text-black shadow-md' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  BAR 2 (STEPS 17 - 32)
                </button>
              </div>
            </div>

            {/* View Mode: Pattern / Automation / Tempo / Split */}
            <div className="flex items-center gap-1.5 bg-[#05070a] p-1 rounded-lg border border-[#1a2333]">
              <button
                onClick={() => setTimelineViewMode('pattern')}
                className={`px-2.5 py-1 rounded text-xs font-mono font-bold transition ${
                  timelineViewMode === 'pattern' ? 'bg-cyan-950 text-cyan-300 border border-cyan-600/50' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                STEPS
              </button>
              <button
                onClick={() => setTimelineViewMode('automation')}
                className={`px-2.5 py-1 rounded text-xs font-mono font-bold transition ${
                  timelineViewMode === 'automation' ? 'bg-cyan-500 text-black shadow-md' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                TRACK AUTO
              </button>
              <button
                onClick={() => setTimelineViewMode('tempo')}
                className={`px-2.5 py-1 rounded text-xs font-mono font-bold transition ${
                  timelineViewMode === 'tempo' ? 'bg-amber-500 text-black shadow-md' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                TEMPO LANE
              </button>
              <button
                onClick={() => setTimelineViewMode('split')}
                className={`px-2.5 py-1 rounded text-xs font-mono font-bold transition ${
                  timelineViewMode === 'split' ? 'bg-purple-950 text-purple-300 border border-purple-600/50' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                SPLIT ALL
              </button>
            </div>

            {/* Quick Toggle for Tempo Lane */}
            <button
              onClick={() => setIsTempoLaneOpen(!isTempoLaneOpen)}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-mono font-bold transition border ${
                isTempoLaneOpen
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                  : 'bg-[#05070a] text-slate-400 border-[#1a2333] hover:text-white'
              }`}
              title="Toggle Master Tempo Automation Lane"
            >
              <Gauge className="w-3.5 h-3.5 text-amber-400" />
              <span>TEMPO LANE</span>
              <span className={`w-1.5 h-1.5 rounded-full ${isTempoActive ? 'bg-amber-400 animate-ping' : 'bg-slate-600'}`} />
            </button>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono">
            <div className="flex items-center gap-1.5 text-slate-400">
              <span className="w-2.5 h-2.5 rounded bg-amber-400" />
              <span>Tempo Curve</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-400">
              <span className="w-2.5 h-2.5 rounded bg-cyan-400" />
              <span>Downbeat</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-400">
              <span className="w-2.5 h-2.5 rounded bg-slate-700" />
              <span>16th Sub</span>
            </div>
          </div>
        </div>

        {/* Master Tempo Automation Lane */}
        {(isTempoLaneOpen || timelineViewMode === 'tempo' || timelineViewMode === 'split') && (
          <div className="pt-1 pb-2">
            <TempoAutomationCanvas
              baseBpm={bpm}
              tempoAutomation={activeTempoPoints}
              isEnabled={isTempoActive}
              activePage={activePage}
              currentStep={currentStep}
              currentLiveBpm={currentLiveBpm}
              isPlaying={isPlaying}
              onUpdateTempoAutomation={handleUpdateTempoCurve}
              onToggleEnabled={handleToggleTempoActive}
            />
          </div>
        )}

        {/* Multi-Track Lanes */}
        <div className="space-y-3">
          {tracks.map((track) => {
            const isSelected = selectedTrackId === track.id;
            const startStep = activePage * 16;
            const pageSteps = track.pattern.slice(startStep, startStep + 16);
            const isAutomationOpen = expandedAutomations[track.id] || timelineViewMode === 'automation' || timelineViewMode === 'split';

            return (
              <div
                key={track.id}
                onClick={() => setSelectedTrackId(track.id)}
                className={`p-3 rounded-xl border transition-all cursor-pointer space-y-3 ${
                  isSelected
                    ? 'bg-[#151c28] border-cyan-500/50 shadow-[0_0_20px_rgba(0,242,254,0.08)]'
                    : 'bg-[#080c14] border-[#1a2333] hover:border-slate-700'
                }`}
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
                  {/* Track Channel Strip Header (4 cols on lg) */}
                  <div className="lg:col-span-4 flex flex-col justify-between space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full shadow-sm"
                          style={{ backgroundColor: track.color }}
                        />
                        <span className="font-bold text-xs text-white tracking-wide">
                          {track.name}
                        </span>
                      </div>

                      {/* Audition Voice & Automation toggle */}
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleTrackAutomationExpanded(track.id);
                          }}
                          className={`px-2 py-0.5 rounded text-[10px] font-mono border transition ${
                            isAutomationOpen
                              ? 'bg-cyan-950 text-cyan-300 border-cyan-600/50'
                              : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                          }`}
                          title="Toggle Volume Gain Automation Curve"
                        >
                          AUTO CURVE
                        </button>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAuditionVoice(track);
                          }}
                          className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700"
                          title="Audition Sound"
                        >
                          AUDITION
                        </button>
                      </div>
                    </div>

                    {/* Controls: Mute, Solo, Volume Slider, Pan */}
                    <div className="flex items-center gap-2 flex-wrap text-xs">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleMute(track.id);
                        }}
                        className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] transition ${
                          track.mute
                            ? 'bg-rose-950 text-rose-300 border border-rose-600/60'
                            : 'bg-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        MUTE
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleSolo(track.id);
                        }}
                        className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] transition ${
                          track.solo
                            ? 'bg-amber-950 text-amber-300 border border-amber-500/60'
                            : 'bg-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        SOLO
                      </button>

                      {/* Volume Slider */}
                      <div className="flex items-center gap-1.5 flex-1 min-w-[100px]">
                        <Volume2 className="w-3 h-3 text-slate-500" />
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.01}
                          value={track.volume}
                          onChange={(e) => {
                            e.stopPropagation();
                            handleVolumeChange(track.id, parseFloat(e.target.value));
                          }}
                          className="w-full accent-cyan-400 h-1 bg-slate-800 rounded-lg cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 16-Step Button Grid (8 cols on lg) */}
                  <div className="lg:col-span-8">
                    {timelineViewMode !== 'automation' ? (
                      <div className="grid grid-cols-16 gap-1 items-center">
                        {pageSteps.map((isActive, idx) => {
                          const globalStepIndex = startStep + idx;
                          const isPlayheadHere = isPlaying && currentStep === globalStepIndex;
                          const isBeat = idx % 4 === 0;

                          return (
                            <button
                              key={idx}
                              id={`step-${track.id}-${globalStepIndex}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleStep(track.id, globalStepIndex);
                              }}
                              className={`h-12 rounded-md transition-all relative flex flex-col items-center justify-between py-1 border ${
                                isActive
                                  ? 'shadow-md border-transparent text-black font-bold'
                                  : isBeat
                                  ? 'bg-[#121824] border-slate-800 text-slate-600 hover:bg-[#1a2333]'
                                  : 'bg-[#0a0e16] border-[#151c28] text-slate-700 hover:bg-[#121824]'
                              } ${
                                isPlayheadHere ? 'ring-2 ring-cyan-400 ring-offset-1 ring-offset-black scale-105 z-10' : ''
                              }`}
                              style={{
                                backgroundColor: isActive ? track.color : undefined,
                              }}
                            >
                              <span className={`text-[8px] font-mono ${isActive ? 'text-black' : 'text-slate-500'}`}>
                                {String(globalStepIndex + 1).padStart(2, '0')}
                              </span>

                              {/* Pitch indicator if set */}
                              {track.pitchPattern && track.pitchPattern[globalStepIndex] ? (
                                <span className="text-[8px] font-mono font-bold">
                                  +{track.pitchPattern[globalStepIndex]}
                                </span>
                              ) : (
                                <span className="w-1.5 h-1.5 rounded-full opacity-60" style={{ backgroundColor: isActive ? '#000' : 'transparent' }} />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                </div>

                {/* Overlaid Volume Automation Curve Canvas */}
                {isAutomationOpen && (
                  <div className="pt-2 border-t border-[#1a2333]">
                    <TrackAutomationCanvas
                      track={track}
                      activePage={activePage}
                      currentStep={currentStep}
                      isPlaying={isPlaying}
                      onUpdateAutomation={handleUpdateAutomation}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Selected Track DSP & Synthesizer Parameters Inspector */}
        <div className="mt-6 p-4 rounded-xl bg-[#080c14] border border-[#1a2333] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1a2333] pb-3">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-cyan-400" />
              <h3 className="font-bold text-xs text-white uppercase tracking-wider font-mono">
                SYNTHESIZER PARAMETER INSPECTOR // {selectedTrack.name}
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => randomizePattern(selectedTrack.id)}
                className="px-2.5 py-1 rounded text-xs font-mono bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 flex items-center gap-1"
              >
                <Wand2 className="w-3 h-3" />
                RANDOMIZE
              </button>
              <button
                onClick={() => clearPattern(selectedTrack.id)}
                className="px-2.5 py-1 rounded text-xs font-mono bg-slate-800 hover:bg-slate-700 text-rose-400 border border-slate-700 flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                CLEAR
              </button>
            </div>
          </div>

          {/* 4 Core Rotary Synth Sliders */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {/* Cutoff */}
            <div className="bg-[#0c1017] p-3 rounded-lg border border-[#1a2333]">
              <div className="flex justify-between text-xs font-mono text-slate-400 mb-2">
                <span>FILTER CUTOFF</span>
                <span className="text-cyan-400 font-bold">{selectedTrack.synthParams.cutoff} Hz</span>
              </div>
              <input
                type="range"
                min={80}
                max={10000}
                step={10}
                value={selectedTrack.synthParams.cutoff}
                onChange={(e) => handleSynthParamChange(selectedTrack.id, 'cutoff', Number(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
              />
            </div>

            {/* Resonance */}
            <div className="bg-[#0c1017] p-3 rounded-lg border border-[#1a2333]">
              <div className="flex justify-between text-xs font-mono text-slate-400 mb-2">
                <span>RESONANCE (Q)</span>
                <span className="text-emerald-400 font-bold">{selectedTrack.synthParams.resonance.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={25}
                step={0.5}
                value={selectedTrack.synthParams.resonance}
                onChange={(e) => handleSynthParamChange(selectedTrack.id, 'resonance', Number(e.target.value))}
                className="w-full accent-emerald-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
              />
            </div>

            {/* Decay */}
            <div className="bg-[#0c1017] p-3 rounded-lg border border-[#1a2333]">
              <div className="flex justify-between text-xs font-mono text-slate-400 mb-2">
                <span>ENVELOPE DECAY</span>
                <span className="text-purple-400 font-bold">{(selectedTrack.synthParams.decay * 1000).toFixed(0)} ms</span>
              </div>
              <input
                type="range"
                min={0.05}
                max={1.5}
                step={0.02}
                value={selectedTrack.synthParams.decay}
                onChange={(e) => handleSynthParamChange(selectedTrack.id, 'decay', Number(e.target.value))}
                className="w-full accent-purple-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
              />
            </div>

            {/* Drive / Saturation */}
            <div className="bg-[#0c1017] p-3 rounded-lg border border-[#1a2333]">
              <div className="flex justify-between text-xs font-mono text-slate-400 mb-2">
                <span>TUBE DRIVE</span>
                <span className="text-rose-400 font-bold">{(selectedTrack.synthParams.drive * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={selectedTrack.synthParams.drive}
                onChange={(e) => handleSynthParamChange(selectedTrack.id, 'drive', Number(e.target.value))}
                className="w-full accent-rose-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
              />
            </div>
          </div>

          {/* Dedicated Selected Track Automation Curve Canvas */}
          <div className="pt-2">
            <TrackAutomationCanvas
              track={selectedTrack}
              activePage={activePage}
              currentStep={currentStep}
              isPlaying={isPlaying}
              onUpdateAutomation={handleUpdateAutomation}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
