import React, { useState, useEffect } from 'react';
import { MultitrackChannel, StemTrack } from '../types';
import { 
  Radio, 
  Mic2, 
  Circle, 
  Volume2, 
  VolumeX, 
  Sliders, 
  Zap, 
  Activity, 
  Layers, 
  Disc, 
  Cpu, 
  Sparkles, 
  RotateCcw, 
  ShieldCheck, 
  HardDrive,
  RefreshCw,
  CheckCircle2,
  ChevronRight,
  ChevronLeft
} from 'lucide-react';

interface ProToolsMultitrackConsoleProps {
  tracks: StemTrack[];
  isPlaying: boolean;
  bpm: number;
}

export const ProToolsMultitrackConsole: React.FC<ProToolsMultitrackConsoleProps> = ({
  tracks,
  isPlaying,
  bpm,
}) => {
  // Generate a full 128-channel matrix
  const [channels, setChannels] = useState<MultitrackChannel[]>(() => {
    const categories: MultitrackChannel['category'][] = [
      'live-mic', 'drum', 'drum', 'drum', 'guitar', 'vocal', 'synth', 'ambience',
      'dialogue', 'foley', 'sfx', 'score', 'live-mic', 'vocal', 'synth', 'bus'
    ];
    const preamps: MultitrackChannel['preampType'][] = [
      'Neve-1073', 'SSL-4000E', 'API-512C', 'Tube-VT737', 'Direct-Clean'
    ];

    return Array.from({ length: 128 }, (_, i) => {
      const idx = i + 1;
      const cat = categories[i % categories.length];
      const preamp = preamps[i % preamps.length];
      let name = `CH ${idx.toString().padStart(3, '0')}`;
      if (idx <= 8) name = `DRUM ${idx} [Live Kit]`;
      else if (idx <= 16) name = `PERC ${idx - 8} [Live Aux]`;
      else if (idx <= 24) name = `BASS/GTR ${idx - 16} [DI Tube]`;
      else if (idx <= 32) name = `ORCH STRINGS ${idx - 24}`;
      else if (idx <= 40) name = `BRASS/WOOD ${idx - 32}`;
      else if (idx <= 48) name = `LEAD VOCAL ${idx - 40}`;
      else if (idx <= 56) name = `CHOIR/BKG ${idx - 48}`;
      else if (idx <= 64) name = `SYNTH RIG ${idx - 56}`;
      else if (idx <= 80) name = `FOLEY/SFX ${idx - 64}`;
      else if (idx <= 96) name = `ADR/DIALOGUE ${idx - 80}`;
      else if (idx <= 112) name = `AMBIENCE 7.1.4 ${idx - 96}`;
      else name = `MASTER STEM ${idx - 112}`;

      return {
        channelIndex: idx,
        name,
        category: cat,
        inputPort: `HDX-I/O IN ${idx}`,
        armed: idx <= 16, // First 16 armed by default
        inputMonitoring: idx <= 24,
        solo: false,
        mute: false,
        volumeDb: 0.0,
        pan: (i % 2 === 0 ? -25 : 25),
        phaseInvert: false,
        clipGainDb: 0.0,
        peakLevel: 0.15 + (Math.sin(i) * 0.1),
        rmsLevel: 0.10 + (Math.sin(i) * 0.05),
        preampType: preamp,
        preampDrive: 2.5,
        sendBusses: {
          reverb: 0.25,
          delay: 0.15,
          submix: `BUS ${(Math.floor(i / 8) + 1) * 2 - 1}-${(Math.floor(i / 8) + 1) * 2}`,
        },
      };
    });
  });

  const [activeBank, setActiveBank] = useState<number>(0); // 0 = 1-16, 1 = 17-32, etc.
  const [channelsPerBank, setChannelsPerBank] = useState<16 | 32>(16);
  const [isAllArmed, setIsAllArmed] = useState<boolean>(false);
  const [tapeSaturationMode, setTapeSaturationMode] = useState<boolean>(true);
  const [liveMeterAnimation, setLiveMeterAnimation] = useState<number[]>(() => Array(128).fill(0));

  const totalBanks = 128 / channelsPerBank;
  const bankStart = activeBank * channelsPerBank;
  const currentBankChannels = channels.slice(bankStart, bankStart + channelsPerBank);

  // Meter bridge animation loop
  useEffect(() => {
    let frameId: number;
    const updateMeters = () => {
      if (isPlaying) {
        setLiveMeterAnimation(Array.from({ length: 128 }, (_, i) => {
          const base = channels[i].armed ? 0.65 : 0.35;
          const jitter = (Math.sin(Date.now() / 150 + i * 0.4) * 0.3) + (Math.random() * 0.15);
          return Math.max(0.02, Math.min(0.98, base + jitter));
        }));
      } else {
        setLiveMeterAnimation(Array.from({ length: 128 }, (_, i) => channels[i].armed ? 0.25 : 0.05));
      }
      frameId = requestAnimationFrame(updateMeters);
    };
    frameId = requestAnimationFrame(updateMeters);
    return () => cancelAnimationFrame(frameId);
  }, [isPlaying, channels]);

  const toggleArm = (idx: number) => {
    setChannels((prev) =>
      prev.map((ch) => (ch.channelIndex === idx ? { ...ch, armed: !ch.armed } : ch))
    );
  };

  const toggleInputMonitor = (idx: number) => {
    setChannels((prev) =>
      prev.map((ch) => (ch.channelIndex === idx ? { ...ch, inputMonitoring: !ch.inputMonitoring } : ch))
    );
  };

  const toggleSolo = (idx: number) => {
    setChannels((prev) =>
      prev.map((ch) => (ch.channelIndex === idx ? { ...ch, solo: !ch.solo } : ch))
    );
  };

  const toggleMute = (idx: number) => {
    setChannels((prev) =>
      prev.map((ch) => (ch.channelIndex === idx ? { ...ch, mute: !ch.mute } : ch))
    );
  };

  const togglePhase = (idx: number) => {
    setChannels((prev) =>
      prev.map((ch) => (ch.channelIndex === idx ? { ...ch, phaseInvert: !ch.phaseInvert } : ch))
    );
  };

  const updateVolume = (idx: number, db: number) => {
    setChannels((prev) =>
      prev.map((ch) => (ch.channelIndex === idx ? { ...ch, volumeDb: db } : ch))
    );
  };

  const updatePan = (idx: number, panVal: number) => {
    setChannels((prev) =>
      prev.map((ch) => (ch.channelIndex === idx ? { ...ch, pan: panVal } : ch))
    );
  };

  const updateClipGain = (idx: number, cg: number) => {
    setChannels((prev) =>
      prev.map((ch) => (ch.channelIndex === idx ? { ...ch, clipGainDb: cg } : ch))
    );
  };

  const handleArmAll128 = () => {
    const nextState = !isAllArmed;
    setIsAllArmed(nextState);
    setChannels((prev) => prev.map((ch) => ({ ...ch, armed: nextState })));
  };

  const handleCascadeInputs = () => {
    setChannels((prev) =>
      prev.map((ch, i) => ({
        ...ch,
        inputPort: `HDX-I/O IN ${i + 1}`,
      }))
    );
  };

  const armedCount = channels.filter((c) => c.armed).length;

  return (
    <div className="space-y-4 font-mono">
      {/* Top Multitrack Engine Status & Hardware Telemetry */}
      <div className="bg-[#080d14] border border-[#1a2333] rounded-2xl p-4 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1a2333] pb-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400">
              <Disc className={`w-5 h-5 ${isPlaying ? 'animate-spin' : ''}`} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-white tracking-wider uppercase">
                  MASSIVE MULTITRACK LIVE RECORDING CONSOLE (128 CHANNELS)
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-950 text-red-400 border border-red-800/60 flex items-center gap-1">
                  <Circle className="w-2 h-2 fill-red-400 animate-ping" />
                  PRO TOOLS HDX // ROCK-SOLID
                </span>
              </div>
              <p className="text-[10px] text-slate-400">
                100+ channel simultaneous live instrument tracking with 0-drop ASIO/CoreAudio ring buffer
              </p>
            </div>
          </div>

          {/* Quick Global Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleArmAll128}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition border ${
                isAllArmed
                  ? 'bg-red-600 text-white border-red-400 shadow-[0_0_15px_rgba(239,68,68,0.5)]'
                  : 'bg-slate-900 text-red-400 border-red-900/40 hover:bg-slate-800'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              {isAllArmed ? 'ARMED ALL (128 CH)' : 'ARM ALL 128 CHANNELS'}
            </button>

            <button
              onClick={handleCascadeInputs}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 text-xs flex items-center gap-1.5 transition"
              title="Cascade HDX Inputs 1 through 128 automatically"
            >
              <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
              CASCADE I/O
            </button>

            <button
              onClick={() => setTapeSaturationMode(!tapeSaturationMode)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition border flex items-center gap-1.5 ${
                tapeSaturationMode
                  ? 'bg-amber-950 text-amber-300 border-amber-500/50'
                  : 'bg-slate-900 text-slate-500 border-slate-800'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              STUDIO 2&quot; TAPE (30 IPS)
            </button>
          </div>
        </div>

        {/* Real-Time Telemetry Stats Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 pt-3 text-[10px]">
          <div className="p-2 rounded-xl bg-[#05070a] border border-[#1a2333]">
            <span className="text-slate-500 block">ARMED CHANNELS</span>
            <span className="text-sm font-bold text-red-400">{armedCount} / 128 CH</span>
          </div>
          <div className="p-2 rounded-xl bg-[#05070a] border border-[#1a2333]">
            <span className="text-slate-500 block">BUFFER LATENCY</span>
            <span className="text-sm font-bold text-emerald-400">0.7 ms @ 96 kHz</span>
          </div>
          <div className="p-2 rounded-xl bg-[#05070a] border border-[#1a2333]">
            <span className="text-slate-500 block">BUFFER DROPS</span>
            <span className="text-sm font-bold text-cyan-400">0 (Zero Dropouts)</span>
          </div>
          <div className="p-2 rounded-xl bg-[#05070a] border border-[#1a2333]">
            <span className="text-slate-500 block">DISC RECORD DRIVE</span>
            <span className="text-sm font-bold text-purple-400">NVMe RAID 0 • 2.8 GB/s</span>
          </div>
          <div className="p-2 rounded-xl bg-[#05070a] border border-[#1a2333]">
            <span className="text-slate-500 block">HDX DSP LOAD</span>
            <span className="text-sm font-bold text-amber-400">18.4% (32 Cores)</span>
          </div>
          <div className="p-2 rounded-xl bg-[#05070a] border border-[#1a2333]">
            <span className="text-slate-500 block">TAPE FLUTTER</span>
            <span className="text-sm font-bold text-slate-300">0.03% WRMS</span>
          </div>
        </div>
      </div>

      {/* 128-Channel Meter Bridge Overview */}
      <div className="bg-[#080d14] border border-[#1a2333] rounded-2xl p-4 shadow-xl space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <Activity className="w-3.5 h-3.5 text-cyan-400" />
            <span className="font-bold text-white">128-CHANNEL HIGH-DENSITY METER BRIDGE</span>
          </div>
          <span className="text-[10px] text-slate-500">Live RMS &amp; Peak Display</span>
        </div>

        {/* Dense Meter Strip */}
        <div className="grid grid-cols-128 gap-[1px] h-12 bg-[#040609] p-1 rounded-xl border border-slate-900 overflow-x-auto flex items-end">
          {channels.map((ch, i) => {
            const level = liveMeterAnimation[i] || 0.05;
            const isArmed = ch.armed;
            const isSelected = i >= bankStart && i < bankStart + channelsPerBank;

            return (
              <div
                key={ch.channelIndex}
                onClick={() => {
                  setActiveBank(Math.floor(i / channelsPerBank));
                }}
                className={`flex-1 h-full flex flex-col justify-end cursor-pointer group relative transition-all ${
                  isSelected ? 'bg-cyan-950/40 ring-1 ring-cyan-500/50' : 'hover:bg-slate-800/40'
                }`}
                title={`Channel ${ch.channelIndex}: ${ch.name} (${Math.round(level * 100)}%)`}
              >
                <div
                  className={`w-full rounded-t-sm transition-all duration-75 ${
                    isArmed
                      ? level > 0.85
                        ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]'
                        : level > 0.6
                        ? 'bg-amber-400'
                        : 'bg-red-500'
                      : level > 0.8
                      ? 'bg-amber-400'
                      : 'bg-emerald-500'
                  }`}
                  style={{ height: `${Math.round(level * 100)}%` }}
                />
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between text-[10px] text-slate-500 px-1">
          <span>CH 1</span>
          <span>CH 32</span>
          <span>CH 64</span>
          <span>CH 96</span>
          <span>CH 128</span>
        </div>
      </div>

      {/* Bank Switcher & Console Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#080d14] border border-[#1a2333] rounded-2xl p-3 shadow-md">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[10px] text-slate-500 mr-2 uppercase">BANK PAGING:</span>
          {Array.from({ length: totalBanks }, (_, bIdx) => {
            const startCh = bIdx * channelsPerBank + 1;
            const endCh = (bIdx + 1) * channelsPerBank;
            const isCurrent = activeBank === bIdx;

            return (
              <button
                key={bIdx}
                onClick={() => setActiveBank(bIdx)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition border ${
                  isCurrent
                    ? 'bg-cyan-500 text-black border-cyan-400 shadow-md font-bold'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                }`}
              >
                {startCh}-{endCh}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-500 text-[10px]">BANK SIZE:</span>
          <button
            onClick={() => {
              setChannelsPerBank(16);
              setActiveBank(0);
            }}
            className={`px-2.5 py-1 rounded text-[10px] font-bold border ${
              channelsPerBank === 16 ? 'bg-cyan-950 text-cyan-300 border-cyan-700' : 'bg-slate-900 text-slate-500 border-slate-800'
            }`}
          >
            16 FADERS
          </button>
          <button
            onClick={() => {
              setChannelsPerBank(32);
              setActiveBank(0);
            }}
            className={`px-2.5 py-1 rounded text-[10px] font-bold border ${
              channelsPerBank === 32 ? 'bg-cyan-950 text-cyan-300 border-cyan-700' : 'bg-slate-900 text-slate-500 border-slate-800'
            }`}
          >
            32 FADERS
          </button>
        </div>
      </div>

      {/* Multitrack Channel Strips Console View */}
      <div className="bg-[#06090e] border border-[#1a2333] rounded-2xl p-4 shadow-2xl overflow-x-auto">
        <div className="flex items-stretch gap-3 min-w-max pb-2">
          {currentBankChannels.map((ch) => {
            const meterLevel = liveMeterAnimation[ch.channelIndex - 1] || 0.1;

            return (
              <div
                key={ch.channelIndex}
                className={`w-36 rounded-xl border flex flex-col justify-between p-2.5 transition-all ${
                  ch.armed
                    ? 'bg-[#0e070a] border-red-900/60 shadow-[0_0_15px_rgba(239,68,68,0.1)]'
                    : 'bg-[#090e17] border-[#1a2333] hover:border-slate-700'
                }`}
              >
                {/* Channel Header */}
                <div className="space-y-1 border-b border-[#1a2333] pb-2">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-bold text-slate-400">CH {ch.channelIndex}</span>
                    <span className="text-[9px] px-1 py-0.2 rounded bg-slate-900 text-cyan-400 border border-slate-800">
                      {ch.category}
                    </span>
                  </div>
                  <div className="font-bold text-xs text-white truncate" title={ch.name}>
                    {ch.name}
                  </div>
                  <div className="text-[9px] text-slate-500 truncate">{ch.inputPort}</div>
                </div>

                {/* Preamp & Analog Saturation */}
                <div className="py-2 space-y-1.5 border-b border-[#1a2333]">
                  <div className="flex items-center justify-between text-[9px] text-slate-400">
                    <span>PREAMP</span>
                    <span className="text-amber-400 font-bold">{ch.preampType}</span>
                  </div>
                  <div className="flex items-center justify-between text-[9px]">
                    <span className="text-slate-500">DRIVE</span>
                    <span className="text-slate-300">+{ch.preampDrive.toFixed(1)} dB</span>
                  </div>
                </div>

                {/* Clip Gain & Phase */}
                <div className="py-2 flex items-center justify-between text-[9px] border-b border-[#1a2333]">
                  <button
                    onClick={() => togglePhase(ch.channelIndex)}
                    className={`px-1.5 py-0.5 rounded text-[8px] font-bold border ${
                      ch.phaseInvert ? 'bg-amber-500 text-black border-amber-400' : 'bg-slate-900 text-slate-500 border-slate-800'
                    }`}
                    title="Phase Invert (Ø)"
                  >
                    Ø PHASE
                  </button>
                  <div className="flex items-center gap-1">
                    <span className="text-slate-500">CG:</span>
                    <span className="text-slate-300">{ch.clipGainDb >= 0 ? `+${ch.clipGainDb}` : ch.clipGainDb}dB</span>
                  </div>
                </div>

                {/* Meter & Fader Section */}
                <div className="py-3 flex items-center justify-between gap-3 h-48">
                  {/* Fader Track */}
                  <div className="flex-1 flex flex-col items-center justify-between h-full relative">
                    <span className="text-[8px] text-slate-500">+12</span>
                    <span className="text-[8px] text-slate-400">0</span>
                    <span className="text-[8px] text-slate-500">-12</span>
                    <span className="text-[8px] text-slate-500">-∞</span>

                    {/* Vertical Volume Slider */}
                    <input
                      type="range"
                      min={-40}
                      max={12}
                      step={0.5}
                      value={ch.volumeDb}
                      onChange={(e) => updateVolume(ch.channelIndex, parseFloat(e.target.value))}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />

                    {/* Fader Thumb Indicator */}
                    <div
                      className="absolute left-1/2 -translate-x-1/2 w-8 h-4 bg-slate-200 rounded border border-black shadow-md pointer-events-none flex items-center justify-center"
                      style={{
                        bottom: `${Math.max(0, Math.min(95, ((ch.volumeDb + 40) / 52) * 100))}%`,
                      }}
                    >
                      <div className="w-6 h-[2px] bg-red-600" />
                    </div>
                  </div>

                  {/* Dual Stereo Peak Meter */}
                  <div className="w-4 h-full bg-black rounded-md p-0.5 flex gap-[1px] border border-slate-800">
                    <div className="flex-1 h-full bg-slate-900 rounded-sm flex flex-col justify-end">
                      <div
                        className={`w-full rounded-sm transition-all duration-75 ${
                          meterLevel > 0.85 ? 'bg-red-500' : meterLevel > 0.6 ? 'bg-amber-400' : 'bg-emerald-500'
                        }`}
                        style={{ height: `${Math.round(meterLevel * 100)}%` }}
                      />
                    </div>
                    <div className="flex-1 h-full bg-slate-900 rounded-sm flex flex-col justify-end">
                      <div
                        className={`w-full rounded-sm transition-all duration-75 ${
                          meterLevel > 0.85 ? 'bg-red-500' : meterLevel > 0.6 ? 'bg-amber-400' : 'bg-emerald-500'
                        }`}
                        style={{ height: `${Math.round(Math.max(0, meterLevel * 0.9)) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Pan Knob & Display */}
                <div className="py-2 border-t border-[#1a2333] space-y-1">
                  <div className="flex items-center justify-between text-[9px] text-slate-400">
                    <span>PAN</span>
                    <span>{ch.pan === 0 ? 'C' : ch.pan < 0 ? `L${Math.abs(ch.pan)}` : `R${ch.pan}`}</span>
                  </div>
                  <input
                    type="range"
                    min={-100}
                    max={100}
                    value={ch.pan}
                    onChange={(e) => updatePan(ch.channelIndex, parseInt(e.target.value))}
                    className="w-full accent-cyan-400 h-1 bg-slate-800 rounded-lg cursor-pointer"
                  />
                </div>

                {/* Channel Arm / Input Monitor / Solo / Mute Buttons */}
                <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-[#1a2333]">
                  {/* Record Arm (R) */}
                  <button
                    onClick={() => toggleArm(ch.channelIndex)}
                    className={`py-1.5 rounded text-[10px] font-bold border transition flex items-center justify-center gap-1 ${
                      ch.armed
                        ? 'bg-red-600 text-white border-red-400 shadow-[0_0_10px_rgba(239,68,68,0.6)] animate-pulse'
                        : 'bg-slate-900 text-slate-500 border-slate-800 hover:text-red-400'
                    }`}
                    title="Record Arm (Shift+R)"
                  >
                    <Circle className={`w-2.5 h-2.5 ${ch.armed ? 'fill-white' : ''}`} />
                    REC
                  </button>

                  {/* Input Monitor (I) */}
                  <button
                    onClick={() => toggleInputMonitor(ch.channelIndex)}
                    className={`py-1.5 rounded text-[10px] font-bold border transition ${
                      ch.inputMonitoring
                        ? 'bg-emerald-600 text-black border-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.5)]'
                        : 'bg-slate-900 text-slate-500 border-slate-800 hover:text-emerald-400'
                    }`}
                    title="Input Monitoring (Green I)"
                  >
                    IN
                  </button>

                  {/* Solo (S) */}
                  <button
                    onClick={() => toggleSolo(ch.channelIndex)}
                    className={`py-1 rounded text-[10px] font-bold border transition ${
                      ch.solo
                        ? 'bg-amber-400 text-black border-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.5)]'
                        : 'bg-slate-900 text-slate-500 border-slate-800 hover:text-amber-400'
                    }`}
                  >
                    S
                  </button>

                  {/* Mute (M) */}
                  <button
                    onClick={() => toggleMute(ch.channelIndex)}
                    className={`py-1 rounded text-[10px] font-bold border transition ${
                      ch.mute
                        ? 'bg-slate-200 text-black border-white shadow-sm'
                        : 'bg-slate-900 text-slate-500 border-slate-800 hover:text-slate-300'
                    }`}
                  >
                    M
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
