import React, { useState, useEffect, useRef } from 'react';
import { FilmCueMarker, LoudnessTelemetry, AtmosBed3DPosition, SmpteFrameRate } from '../types';
import { 
  Film, 
  Tv, 
  Volume2, 
  Activity, 
  Compass, 
  Layers, 
  Sliders, 
  Sparkles, 
  ShieldCheck, 
  Play, 
  Pause, 
  Square, 
  ChevronRight, 
  Clock, 
  Video, 
  Zap, 
  Download, 
  RefreshCw,
  Target,
  Maximize2
} from 'lucide-react';

interface ProToolsPostProductionSuiteProps {
  isPlaying: boolean;
  bpm: number;
  currentStep: number;
  currentBar: number;
}

export const ProToolsPostProductionSuite: React.FC<ProToolsPostProductionSuiteProps> = ({
  isPlaying,
  bpm,
  currentStep,
  currentBar,
}) => {
  const [frameRate, setFrameRate] = useState<SmpteFrameRate>('24fps');
  const [activeTab, setActiveTab] = useState<'video-sync' | 'loudness-meter' | 'atmos-panner' | 'stem-delivery'>('video-sync');
  const [currentFrame, setCurrentFrame] = useState<number>(86400); // Start at 01:00:00:00 (Film standard 1hr start)
  const [selectedScene, setSelectedScene] = useState<string>('scene-1');
  const [isCompliancePassing, setIsCompliancePassing] = useState<boolean>(true);
  const [loudnessStandard, setLoudnessStandard] = useState<'EBU-R128' | 'Netflix-27' | 'ATSC-A85' | 'Streaming-14'>('Netflix-27');

  // Atmos 3D Panner Coordinates
  const [atmosPos, setAtmosPos] = useState<AtmosBed3DPosition>({
    x: 0.15,
    y: 0.75,
    z: 0.40,
    divergence: 0.3,
    binauralDistance: 1.2,
  });

  const pannerCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Film Cue Markers (EDL)
  const [cueMarkers, setCueMarkers] = useState<FilmCueMarker[]>([
    { id: 'cue-1', timecode: '01:00:00:00', frame: 86400, label: 'SCENE 01: EXT. CYBERPUNK ALLEY - NIGHT', type: 'scene-change', color: '#00f2fe' },
    { id: 'cue-2', timecode: '01:00:02:18', frame: 86466, label: 'ADR: "We are inside the mainframe"', type: 'adr', color: '#f59e0b' },
    { id: 'cue-3', timecode: '01:00:04:12', frame: 86508, label: 'FOLEY: Heavy Rain on Metal Grate', type: 'foley', color: '#10b981' },
    { id: 'cue-4', timecode: '01:00:07:00', frame: 86568, label: 'SFX: Plasma Gun Cock & Surge', type: 'hit-point', color: '#ef4444' },
    { id: 'cue-5', timecode: '01:00:09:14', frame: 86630, label: 'SCORE CUE 1M02: Hypnotic Pulse Hits', type: 'music-cue', color: '#8b5cf6' },
  ]);

  // Real-time Loudness Telemetry
  const [loudness, setLoudness] = useState<LoudnessTelemetry>({
    integratedLufs: -24.2,
    shortTermLufs: -23.8,
    momentaryLufs: -21.4,
    truePeakDb: -2.1,
    loudnessRangeLu: 6.8,
    complianceStandard: 'Netflix-27',
    isCompliant: true,
  });

  // Calculate SMPTE Timecode string from frame count
  const formatSmpte = (frameTotal: number, fps: SmpteFrameRate): string => {
    const fpsNum = fps === '24fps' ? 24 : fps === '25fps' ? 25 : fps === '29.97df' ? 30 : 30;
    const totalSeconds = Math.floor(frameTotal / fpsNum);
    const frames = frameTotal % fpsNum;
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}:${frames.toString().padStart(2, '0')}`;
  };

  // Sync frames with DAW playback
  useEffect(() => {
    if (isPlaying) {
      const interval = setInterval(() => {
        setCurrentFrame((prev) => prev + 1);
      }, 1000 / 24);
      return () => clearInterval(interval);
    }
  }, [isPlaying]);

  // Draw Dolby Atmos 3D Surround Bed Panner Canvas
  useEffect(() => {
    const canvas = pannerCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const radius = Math.min(w, h) * 0.42;

    ctx.fillStyle = '#06090e';
    ctx.fillRect(0, 0, w, h);

    // Draw Room boundary circle / soundstage
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Center Crosshair
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.4)';
    ctx.beginPath();
    ctx.moveTo(cx - radius, cy);
    ctx.lineTo(cx + radius, cy);
    ctx.moveTo(cx, cy - radius);
    ctx.lineTo(cx, cy + radius);
    ctx.stroke();

    // Surround Speakers 7.1.4 Nodes
    const speakers = [
      { label: 'L', angle: -Math.PI / 3, color: '#38bdf8' },
      { label: 'C', angle: -Math.PI / 2, color: '#facc15' },
      { label: 'R', angle: -Math.PI * 2 / 3, color: '#38bdf8' },
      { label: 'Lss', angle: -Math.PI / 6, color: '#a855f7' },
      { label: 'Rss', angle: -Math.PI * 5 / 6, color: '#a855f7' },
      { label: 'Lsr', angle: Math.PI / 6, color: '#ec4899' },
      { label: 'Rsr', angle: Math.PI * 5 / 6, color: '#ec4899' },
      { label: 'LFE', angle: Math.PI / 2, color: '#ef4444' },
    ];

    speakers.forEach((spk) => {
      const sx = cx + Math.cos(spk.angle) * radius;
      const sy = cy + Math.sin(spk.angle) * radius;

      ctx.fillStyle = spk.color;
      ctx.beginPath();
      ctx.arc(sx, sy, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(spk.label, sx + Math.cos(spk.angle) * 12, sy + Math.sin(spk.angle) * 12 + 3);
    });

    // Object 3D Panner Position Node
    const objX = cx + atmosPos.x * radius;
    const objY = cy - atmosPos.y * radius;

    // Divergence Ripple
    const divRadius = 12 + atmosPos.divergence * 30;
    ctx.fillStyle = 'rgba(0, 242, 254, 0.15)';
    ctx.strokeStyle = 'rgba(0, 242, 254, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(objX, objY, divRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Height Elevation Ring (Z-axis)
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(objX, objY, 8 + atmosPos.z * 10, 0, Math.PI * 2);
    ctx.stroke();

    // Object Core Point
    ctx.fillStyle = '#00f2fe';
    ctx.shadowColor = '#00f2fe';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(objX, objY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Label
    ctx.fillStyle = '#ffffff';
    ctx.font = '10px monospace';
    ctx.fillText('AUDIO BED OBJ', objX, objY - 14);
  }, [atmosPos]);

  const handlePannerPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = pannerCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const radius = Math.min(canvas.width, canvas.height) * 0.42;

    const normX = Math.max(-1, Math.min(1, (x - cx) / radius));
    const normY = Math.max(-1, Math.min(1, -(y - cy) / radius));

    setAtmosPos((prev) => ({ ...prev, x: normX, y: normY }));
  };

  return (
    <div className="space-y-4 font-mono">
      {/* SMPTE Timecode Master Header Bar */}
      <div className="bg-[#080d14] border border-[#1a2333] rounded-2xl p-4 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1a2333] pb-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/30 text-purple-400">
              <Film className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-white tracking-wider uppercase">
                  POST-PRODUCTION &amp; FILM/TV MIXING SUITE
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-950 text-purple-300 border border-purple-800/60">
                  HOLLYWOOD FILM STANDARD
                </span>
              </div>
              <p className="text-[10px] text-slate-400">
                SMPTE timecode lock, ITU-R BS.1770 / EBU R128 loudness compliance, and 7.1.4 Dolby Atmos bed mixing
              </p>
            </div>
          </div>

          {/* SMPTE Big Timecode Counter Display */}
          <div className="flex items-center gap-3 bg-[#040609] border border-cyan-500/40 rounded-xl px-4 py-2 shadow-inner">
            <Clock className="w-4 h-4 text-cyan-400 animate-pulse" />
            <div>
              <span className="text-[9px] text-slate-500 block uppercase">MASTER SMPTE TIMECODE ({frameRate})</span>
              <span className="text-lg sm:text-xl font-bold tracking-widest text-cyan-300">
                {formatSmpte(currentFrame, frameRate)}
              </span>
            </div>

            {/* Frame Rate Selector */}
            <div className="flex items-center gap-1 ml-2 border-l border-[#1a2333] pl-3">
              {(['24fps', '25fps', '29.97df', '30fps'] as SmpteFrameRate[]).map((rate) => (
                <button
                  key={rate}
                  onClick={() => setFrameRate(rate)}
                  className={`px-2 py-1 rounded text-[9px] font-bold border transition ${
                    frameRate === rate
                      ? 'bg-cyan-500 text-black border-cyan-400'
                      : 'bg-slate-900 text-slate-500 border-slate-800 hover:text-slate-300'
                  }`}
                >
                  {rate}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 pt-3 overflow-x-auto">
          {[
            { id: 'video-sync', label: 'Audio-to-Picture Video Sync', icon: <Video className="w-3.5 h-3.5" /> },
            { id: 'loudness-meter', label: 'ITU-R BS.1770 / EBU R128 Loudness Radar', icon: <Activity className="w-3.5 h-3.5" /> },
            { id: 'atmos-panner', label: 'Dolby Atmos 7.1.4 3D Bed Panner', icon: <Compass className="w-3.5 h-3.5" /> },
            { id: 'stem-delivery', label: 'Broadcast Stem Delivery (DX / FX / MX)', icon: <Download className="w-3.5 h-3.5" /> },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition border whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/60 shadow-[0_0_12px_rgba(0,242,254,0.15)]'
                  : 'bg-[#05070a] text-slate-400 border-[#1a2333] hover:text-white'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Tab 1: Video Sync & Film Scene Cue Sheets */}
      {activeTab === 'video-sync' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Mock Video Sync Canvas / Monitor */}
          <div className="lg:col-span-7 bg-[#080d14] border border-[#1a2333] rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-white flex items-center gap-2">
                <Video className="w-4 h-4 text-cyan-400" />
                REFERENCE PICTURE MONITOR (AVID QUICKTIME / DNxHR / PRORES)
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-950 text-emerald-400 border border-emerald-800">
                LOCKED TO TIMECODE (0 JITTER)
              </span>
            </div>

            {/* Video Frame Canvas */}
            <div className="relative aspect-video rounded-xl bg-black border border-slate-800 overflow-hidden flex flex-col justify-between p-3">
              {/* Scene Visual Background Simulation */}
              <div className="absolute inset-0 bg-gradient-to-tr from-[#02050a] via-[#09152a] to-[#040814] flex items-center justify-center">
                <div className="text-center space-y-2 select-none">
                  <div className="text-cyan-400 text-xs tracking-widest uppercase font-mono animate-pulse">
                    ● SYNC PLAYHEAD ACTIVE // 24.000 FPS
                  </div>
                  <div className="text-slate-400 text-sm font-bold font-mono">
                    SCENE 01 / TAKE 04 • 4K DCI SCOPE (2.39:1)
                  </div>
                </div>
              </div>

              {/* Top Film Burn-In Timecode Overlay */}
              <div className="relative z-10 flex items-center justify-between text-[11px] font-mono bg-black/80 backdrop-blur-sm px-3 py-1 rounded border border-white/10 text-yellow-400">
                <span>SCENE 1M01</span>
                <span>TC: {formatSmpte(currentFrame, frameRate)}</span>
                <span>FEET+FRAMES: 3600+04</span>
              </div>

              {/* Bottom 3-Pop Sync Marker */}
              <div className="relative z-10 flex items-center justify-between text-[10px] bg-black/80 px-3 py-1 rounded text-slate-300">
                <span className="flex items-center gap-1.5 text-emerald-400">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  AUDIO ENGINE FRAME-LOCKED
                </span>
                <span>2-POP 1kHz SYNC BEACON: ON</span>
              </div>
            </div>

            {/* Scrubber Controls */}
            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={() => setCurrentFrame((prev) => Math.max(0, prev - 24))}
                className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 text-xs"
              >
                -1 SEC
              </button>
              <button
                onClick={() => setCurrentFrame((prev) => Math.max(0, prev - 1))}
                className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 text-xs"
              >
                -1 FRAME
              </button>
              <input
                type="range"
                min={86400}
                max={86400 + 24 * 60 * 5}
                value={currentFrame}
                onChange={(e) => setCurrentFrame(parseInt(e.target.value))}
                className="flex-1 accent-cyan-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
              />
              <button
                onClick={() => setCurrentFrame((prev) => prev + 1)}
                className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 text-xs"
              >
                +1 FRAME
              </button>
              <button
                onClick={() => setCurrentFrame((prev) => prev + 24)}
                className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 text-xs"
              >
                +1 SEC
              </button>
            </div>
          </div>

          {/* Film Cue Sheet / EDL Markers */}
          <div className="lg:col-span-5 bg-[#080d14] border border-[#1a2333] rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-purple-400" />
                FILM CUE SHEET &amp; SCENE HIT POINTS
              </span>
              <span className="text-[10px] text-slate-500">{cueMarkers.length} CUES</span>
            </div>

            <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
              {cueMarkers.map((cue) => (
                <div
                  key={cue.id}
                  onClick={() => setCurrentFrame(cue.frame)}
                  className="p-2.5 rounded-xl bg-[#05070a] border border-[#1a2333] hover:border-cyan-500/50 cursor-pointer transition flex items-center justify-between gap-3 group"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-cyan-400 group-hover:text-cyan-300 transition">
                        {cue.timecode}
                      </span>
                      <span
                        className="text-[9px] px-1.5 py-0.2 rounded font-bold uppercase"
                        style={{ backgroundColor: `${cue.color}20`, color: cue.color }}
                      >
                        {cue.type}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-snug">{cue.label}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-cyan-400 transition" />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: ITU-R BS.1770 / EBU R128 Loudness Radar */}
      {activeTab === 'loudness-meter' && (
        <div className="bg-[#080d14] border border-[#1a2333] rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1a2333] pb-3">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-emerald-400" />
              <div>
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                  ITU-R BS.1770-4 / EBU R128 / NETFLIX LOUDNESS COMPLIANCE
                </h3>
                <span className="text-[10px] text-slate-400">
                  Dialogue-gated integrated loudness and True-Peak dBMetering for global broadcast compliance
                </span>
              </div>
            </div>

            {/* Compliance Presets */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {(['Netflix-27', 'EBU-R128', 'ATSC-A85', 'Streaming-14'] as const).map((std) => (
                <button
                  key={std}
                  onClick={() => setLoudnessStandard(std)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition border ${
                    loudnessStandard === std
                      ? 'bg-emerald-500 text-black border-emerald-400 shadow-md'
                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  {std}
                </button>
              ))}
            </div>
          </div>

          {/* Big Radar Numbers */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-[#05070a] border border-emerald-500/40 space-y-1">
              <span className="text-[10px] text-slate-400 block">INTEGRATED LOUDNESS (LUFS)</span>
              <div className="text-2xl font-bold text-emerald-400">{loudness.integratedLufs} LUFS</div>
              <span className="text-[9px] text-slate-500">Target: {loudnessStandard === 'Netflix-27' ? '-27.0 ±1.0' : '-23.0 ±0.5'}</span>
            </div>

            <div className="p-4 rounded-xl bg-[#05070a] border border-[#1a2333] space-y-1">
              <span className="text-[10px] text-slate-400 block">SHORT-TERM (3s WINDOW)</span>
              <div className="text-2xl font-bold text-cyan-300">{loudness.shortTermLufs} LUFS</div>
              <span className="text-[9px] text-slate-500">Max Peak: -18.2 LUFS</span>
            </div>

            <div className="p-4 rounded-xl bg-[#05070a] border border-[#1a2333] space-y-1">
              <span className="text-[10px] text-slate-400 block">TRUE-PEAK (TP dBFS)</span>
              <div className="text-2xl font-bold text-amber-400">{loudness.truePeakDb} dBTP</div>
              <span className="text-[9px] text-slate-500">Ceiling: -2.0 dBTP</span>
            </div>

            <div className="p-4 rounded-xl bg-[#05070a] border border-emerald-500/40 space-y-1 flex flex-col justify-between">
              <span className="text-[10px] text-slate-400 block">COMPLIANCE STATUS</span>
              <div className="flex items-center gap-1.5 text-emerald-400 font-bold text-base">
                <ShieldCheck className="w-5 h-5" />
                PASS (BROADCAST READY)
              </div>
              <span className="text-[9px] text-slate-500">LRA: 6.8 LU (Dynamic Range)</span>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Dolby Atmos 7.1.4 3D Bed Object Panner */}
      {activeTab === 'atmos-panner' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Interactive 3D Soundstage Panner Canvas */}
          <div className="lg:col-span-6 bg-[#080d14] border border-[#1a2333] rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-white flex items-center gap-2">
                <Compass className="w-4 h-4 text-cyan-400" />
                DOLBY ATMOS 7.1.4 3D SPATIAL BED PANNER
              </span>
              <span className="text-[10px] text-slate-500">Click &amp; Drag in Soundstage</span>
            </div>

            <canvas
              ref={pannerCanvasRef}
              width={380}
              height={280}
              onPointerDown={handlePannerPointer}
              onPointerMove={(e) => {
                if (e.buttons === 1) handlePannerPointer(e);
              }}
              className="w-full h-64 bg-[#06090e] rounded-xl border border-slate-800 cursor-crosshair block touch-none"
            />
          </div>

          {/* 3D Coordinate Sliders */}
          <div className="lg:col-span-6 bg-[#080d14] border border-[#1a2333] rounded-2xl p-4 space-y-4">
            <span className="font-bold text-white text-xs flex items-center gap-2">
              <Sliders className="w-4 h-4 text-amber-400" />
              OBJECT METADATA COORDINATES
            </span>

            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between text-slate-400 text-[10px] pb-1">
                  <span>X (LEFT / RIGHT):</span>
                  <span className="text-cyan-400 font-bold">{atmosPos.x.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={-1}
                  max={1}
                  step={0.01}
                  value={atmosPos.x}
                  onChange={(e) => setAtmosPos({ ...atmosPos, x: parseFloat(e.target.value) })}
                  className="w-full accent-cyan-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-slate-400 text-[10px] pb-1">
                  <span>Y (REAR / FRONT):</span>
                  <span className="text-cyan-400 font-bold">{atmosPos.y.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={-1}
                  max={1}
                  step={0.01}
                  value={atmosPos.y}
                  onChange={(e) => setAtmosPos({ ...atmosPos, y: parseFloat(e.target.value) })}
                  className="w-full accent-cyan-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-slate-400 text-[10px] pb-1">
                  <span>Z (HEIGHT / CEILING ELEVATION):</span>
                  <span className="text-amber-400 font-bold">{atmosPos.z.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={atmosPos.z}
                  onChange={(e) => setAtmosPos({ ...atmosPos, z: parseFloat(e.target.value) })}
                  className="w-full accent-amber-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-slate-400 text-[10px] pb-1">
                  <span>SPATIAL DIVERGENCE:</span>
                  <span className="text-purple-400 font-bold">{atmosPos.divergence.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={atmosPos.divergence}
                  onChange={(e) => setAtmosPos({ ...atmosPos, divergence: parseFloat(e.target.value) })}
                  className="w-full accent-purple-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Broadcast Stem Delivery */}
      {activeTab === 'stem-delivery' && (
        <div className="bg-[#080d14] border border-[#1a2333] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#1a2333] pb-3">
            <div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                BROADCAST MULTI-STEM DELIVERY PACKAGE (DISCRETE BUS MATRIX)
              </h3>
              <span className="text-[10px] text-slate-400">
                Automated export of DX (Dialogue), FX (Foley/Effects), MX (Music Score), and 7.1.4 Printmasters
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[#05070a] border border-[#1a2333] space-y-2">
              <span className="font-bold text-cyan-400 block">1. DX (DIALOGUE &amp; ADR)</span>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Discrete mono/stereo clean dialogue stem with noise profile &amp; ADR matching metadata.
              </p>
              <button className="w-full py-1.5 bg-slate-900 hover:bg-slate-800 text-cyan-300 rounded-lg border border-cyan-500/40 text-[10px] font-bold">
                BOUNCE DX STEM (24-BIT 48k)
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-[#05070a] border border-[#1a2333] space-y-2">
              <span className="font-bold text-purple-400 block">2. FX (FOLEY &amp; SOUND DESIGN)</span>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                5.1 / 7.1.4 spatial effects stem with low-frequency effects (LFE) sub-bass boom track.
              </p>
              <button className="w-full py-1.5 bg-slate-900 hover:bg-slate-800 text-purple-300 rounded-lg border border-purple-500/40 text-[10px] font-bold">
                BOUNCE FX STEM (7.1.4 BWF)
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-[#05070a] border border-[#1a2333] space-y-2">
              <span className="font-bold text-amber-400 block">3. MX (SCORE &amp; SOURCE MUSIC)</span>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Full dynamic range music mix with uncompressed orchestral beds and tempo map sync.
              </p>
              <button className="w-full py-1.5 bg-slate-900 hover:bg-slate-800 text-amber-300 rounded-lg border border-amber-500/40 text-[10px] font-bold">
                BOUNCE MX STEM (24-BIT 96k)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
