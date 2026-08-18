import React, { useState, useEffect, useRef } from 'react';
import { GranularSettings } from '../types';
import { audioEngine } from '../audio/engine';
import { 
  Radio, 
  Mic, 
  Play, 
  Square, 
  Sparkles, 
  Layers, 
  Activity, 
  Flame, 
  Volume2,
  Cpu
} from 'lucide-react';

export const GranularVoid: React.FC = () => {
  const [settings, setSettings] = useState<GranularSettings>({
    grainSizeMs: 90,
    density: 28,
    spray: 0.4,
    pitchJitter: 3,
    playbackRate: 1.0,
    reverbSend: 0.65,
    shimmer: 0.5,
    stereoSpread: 0.85,
    voidDecay: 0.75,
    waveformSample: 'cyber-texture',
  });

  const [isPlayingCloud, setIsPlayingCloud] = useState<boolean>(false);
  const [isRecordingMic, setIsRecordingMic] = useState<boolean>(false);
  const [scrubPosition, setScrubPosition] = useState<number>(0.5); // 0 to 1

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Array<{ x: number; y: number; size: number; alpha: number; color: string }>>([]);

  const handleTogglePlayCloud = async () => {
    await audioEngine.init();
    if (isPlayingCloud) {
      audioEngine.stopGranularCloud();
      setIsPlayingCloud(false);
    } else {
      audioEngine.startGranularCloud(settings);
      setIsPlayingCloud(true);
    }
  };

  const handleSettingChange = (key: keyof GranularSettings, value: any) => {
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    audioEngine.updateGranularSettings(updated);
  };

  const handleMicRecord = async () => {
    setIsRecordingMic(true);
    const success = await audioEngine.recordMicSample();
    setIsRecordingMic(false);
    if (success) {
      if (!isPlayingCloud) {
        handleTogglePlayCloud();
      }
    }
  };

  const handleTriggerSingleGrain = () => {
    audioEngine.spawnSingleGrain();
    // Add visual particle
    if (canvasRef.current) {
      particlesRef.current.push({
        x: scrubPosition * canvasRef.current.width,
        y: canvasRef.current.height * (0.3 + Math.random() * 0.4),
        size: settings.grainSizeMs * 0.3,
        alpha: 1.0,
        color: '#00ff88',
      });
    }
  };

  // Canvas Grain Cloud Animation Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const render = () => {
      animId = requestAnimationFrame(render);
      const w = canvas.width;
      const h = canvas.height;

      // Dark fade trail
      ctx.fillStyle = 'rgba(5, 7, 10, 0.25)';
      ctx.fillRect(0, 0, w, h);

      // Center waveform scrub line
      ctx.strokeStyle = '#1a2333';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      const scrubX = scrubPosition * w;
      ctx.strokeStyle = '#00f2fe';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(scrubX, 0);
      ctx.lineTo(scrubX, h);
      ctx.stroke();

      // Spawn grains when playing
      if (isPlayingCloud && Math.random() > 0.4) {
        const sprayOffset = (Math.random() * 2 - 1) * (settings.spray * w * 0.3);
        particlesRef.current.push({
          x: Math.max(0, Math.min(w, scrubX + sprayOffset)),
          y: h / 2 + (Math.random() * 2 - 1) * (settings.pitchJitter * 8),
          size: Math.max(4, settings.grainSizeMs * 0.15),
          alpha: 1.0,
          color: Math.random() > 0.5 ? '#00f2fe' : '#bd00ff',
        });
      }

      // Update & draw particles
      particlesRef.current = particlesRef.current.filter((p) => p.alpha > 0.02);

      particlesRef.current.forEach((p) => {
        p.alpha *= 0.94;
        p.size *= 1.01;

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    };

    render();

    return () => cancelAnimationFrame(animId);
  }, [isPlayingCloud, scrubPosition, settings]);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-[#0c1017] border border-[#1a2333] p-5 rounded-2xl shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Radio className="w-5 h-5 text-emerald-400" />
            <h2 className="font-bold text-base text-white tracking-wide">
              GRANULAR VOID // NEURAL SPACE SYNTHESIZER
            </h2>
          </div>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Micro-Temporal Grain Particle Engine with Multi-Axis Dispersion & Spatial Shimmer
          </p>
        </div>

        {/* Master Trigger Buttons */}
        <div className="flex items-center gap-2.5">
          <button
            id="mic-record-sample-btn"
            onClick={handleMicRecord}
            disabled={isRecordingMic}
            className={`px-3.5 py-2 rounded-xl text-xs font-mono font-bold transition flex items-center gap-1.5 border ${
              isRecordingMic
                ? 'bg-rose-950 text-rose-300 border-rose-500 animate-pulse'
                : 'bg-[#05070a] text-slate-300 border-[#1a2333] hover:text-white hover:border-slate-700'
            }`}
          >
            <Mic className="w-4 h-4 text-rose-400" />
            {isRecordingMic ? 'RECORDING MIC (3s)...' : 'RECORD MIC SAMPLE'}
          </button>

          <button
            id="toggle-granular-cloud-btn"
            onClick={handleTogglePlayCloud}
            className={`px-5 py-2 rounded-xl text-xs font-mono font-bold transition flex items-center gap-2 shadow-lg ${
              isPlayingCloud
                ? 'bg-rose-500 text-black shadow-[0_0_20px_rgba(244,63,94,0.4)]'
                : 'bg-emerald-500 text-black shadow-[0_0_20px_rgba(16,185,129,0.4)] hover:bg-emerald-400'
            }`}
          >
            {isPlayingCloud ? <Square className="w-4 h-4 fill-black" /> : <Play className="w-4 h-4 fill-black" />}
            {isPlayingCloud ? 'HALT GRAIN CLOUD' : 'SPAWN GRAIN CLOUD'}
          </button>
        </div>
      </div>

      {/* Grain Particle Canvas & Scrub Surface */}
      <div className="bg-[#0c1017] border border-[#1a2333] rounded-2xl p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between text-xs font-mono text-slate-400">
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            REAL-TIME GRAIN PARTICLE CLOUD FIELD
          </span>
          <span className="text-cyan-400 font-bold">SCRUB POSITION: {(scrubPosition * 100).toFixed(1)}%</span>
        </div>

        {/* Canvas */}
        <div
          className="relative w-full rounded-xl overflow-hidden border border-[#1a2333] bg-[#05070a] cursor-crosshair h-56"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const pos = (e.clientX - rect.left) / rect.width;
            setScrubPosition(Math.max(0, Math.min(1, pos)));
            handleTriggerSingleGrain();
          }}
        >
          <canvas
            ref={canvasRef}
            width={900}
            height={220}
            className="w-full h-full"
          />

          <div className="absolute bottom-2 left-3 text-[10px] font-mono text-slate-500 bg-[#05070a]/80 px-2 py-1 rounded border border-[#1a2333]">
            CLICK / SCRUB TO TRIGGER DISPERSED GRAINS
          </div>
        </div>
      </div>

      {/* Granular DSP Parameters Control Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {/* Grain Size */}
        <div className="bg-[#0c1017] border border-[#1a2333] p-4 rounded-xl shadow-lg space-y-2">
          <div className="flex justify-between text-xs font-mono text-slate-400">
            <span>GRAIN DURATION</span>
            <span className="text-emerald-400 font-bold">{settings.grainSizeMs} ms</span>
          </div>
          <input
            type="range"
            min={15}
            max={400}
            step={5}
            value={settings.grainSizeMs}
            onChange={(e) => handleSettingChange('grainSizeMs', Number(e.target.value))}
            className="w-full accent-emerald-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
          />
        </div>

        {/* Density */}
        <div className="bg-[#0c1017] border border-[#1a2333] p-4 rounded-xl shadow-lg space-y-2">
          <div className="flex justify-between text-xs font-mono text-slate-400">
            <span>CLOUD DENSITY</span>
            <span className="text-cyan-400 font-bold">{settings.density} gr/s</span>
          </div>
          <input
            type="range"
            min={2}
            max={60}
            step={1}
            value={settings.density}
            onChange={(e) => handleSettingChange('density', Number(e.target.value))}
            className="w-full accent-cyan-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
          />
        </div>

        {/* Spray / Jitter */}
        <div className="bg-[#0c1017] border border-[#1a2333] p-4 rounded-xl shadow-lg space-y-2">
          <div className="flex justify-between text-xs font-mono text-slate-400">
            <span>SPRAY DISPERSION</span>
            <span className="text-purple-400 font-bold">{(settings.spray * 100).toFixed(0)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={settings.spray}
            onChange={(e) => handleSettingChange('spray', parseFloat(e.target.value))}
            className="w-full accent-purple-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
          />
        </div>

        {/* Pitch Jitter */}
        <div className="bg-[#0c1017] border border-[#1a2333] p-4 rounded-xl shadow-lg space-y-2">
          <div className="flex justify-between text-xs font-mono text-slate-400">
            <span>PITCH JITTER</span>
            <span className="text-amber-400 font-bold">±{settings.pitchJitter} ST</span>
          </div>
          <input
            type="range"
            min={0}
            max={24}
            step={1}
            value={settings.pitchJitter}
            onChange={(e) => handleSettingChange('pitchJitter', Number(e.target.value))}
            className="w-full accent-amber-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
          />
        </div>

        {/* Reverb Send */}
        <div className="bg-[#0c1017] border border-[#1a2333] p-4 rounded-xl shadow-lg space-y-2">
          <div className="flex justify-between text-xs font-mono text-slate-400">
            <span>SPACE REVERB</span>
            <span className="text-cyan-400 font-bold">{(settings.reverbSend * 100).toFixed(0)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={settings.reverbSend}
            onChange={(e) => handleSettingChange('reverbSend', parseFloat(e.target.value))}
            className="w-full accent-cyan-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
          />
        </div>

        {/* Stereo Spread */}
        <div className="bg-[#0c1017] border border-[#1a2333] p-4 rounded-xl shadow-lg space-y-2">
          <div className="flex justify-between text-xs font-mono text-slate-400">
            <span>STEREO SPREAD</span>
            <span className="text-emerald-400 font-bold">{(settings.stereoSpread * 100).toFixed(0)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={settings.stereoSpread}
            onChange={(e) => handleSettingChange('stereoSpread', parseFloat(e.target.value))}
            className="w-full accent-emerald-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
          />
        </div>

        {/* Playback Rate */}
        <div className="bg-[#0c1017] border border-[#1a2333] p-4 rounded-xl shadow-lg space-y-2">
          <div className="flex justify-between text-xs font-mono text-slate-400">
            <span>PLAYBACK SPEED</span>
            <span className="text-purple-400 font-bold">{settings.playbackRate.toFixed(2)}x</span>
          </div>
          <input
            type="range"
            min={0.25}
            max={2.5}
            step={0.05}
            value={settings.playbackRate}
            onChange={(e) => handleSettingChange('playbackRate', parseFloat(e.target.value))}
            className="w-full accent-purple-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
          />
        </div>

        {/* Void Decay */}
        <div className="bg-[#0c1017] border border-[#1a2333] p-4 rounded-xl shadow-lg space-y-2">
          <div className="flex justify-between text-xs font-mono text-slate-400">
            <span>VOID DECAY</span>
            <span className="text-rose-400 font-bold">{(settings.voidDecay * 100).toFixed(0)}%</span>
          </div>
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.02}
            value={settings.voidDecay}
            onChange={(e) => handleSettingChange('voidDecay', parseFloat(e.target.value))}
            className="w-full accent-rose-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
          />
        </div>
      </div>
    </div>
  );
};
