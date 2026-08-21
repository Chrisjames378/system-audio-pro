import React, { useRef, useEffect, useState, useCallback } from 'react';
import { StemTrack } from '../types';
import { 
  TrendingUp, 
  TrendingDown, 
  Waves, 
  Activity, 
  RotateCcw, 
  Sparkles, 
  Check, 
  Sliders,
  Scissors
} from 'lucide-react';

interface TrackAutomationCanvasProps {
  track: StemTrack;
  activePage: number; // 0 for steps 0-15, 1 for steps 16-31
  currentStep: number;
  isPlaying: boolean;
  onUpdateAutomation: (trackId: string, newAutomation: number[]) => void;
}

export const TrackAutomationCanvas: React.FC<TrackAutomationCanvasProps> = ({
  track,
  activePage,
  currentStep,
  isPlaying,
  onUpdateAutomation,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDraggingRef = useRef<boolean>(false);
  const [hoverInfo, setHoverInfo] = useState<{ step: number; val: number; x: number; y: number } | null>(null);

  // Default to flat 1.0 (unity gain) across 32 steps if not defined
  const getAutomationArray = useCallback((): number[] => {
    if (track.volumeAutomation && track.volumeAutomation.length === 32) {
      return [...track.volumeAutomation];
    }
    return Array(32).fill(1.0);
  }, [track.volumeAutomation]);

  const automationValues = getAutomationArray();

  // Draw the automation curve onto the canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const padding = 6;
    const renderHeight = h - padding * 2;

    // Clear background
    ctx.fillStyle = '#06090e';
    ctx.fillRect(0, 0, w, h);

    const startStep = activePage * 16;
    const stepCount = 16;
    const stepWidth = w / stepCount;

    // Draw horizontal reference lines (0dB / 100%, 50%, 0%)
    ctx.strokeStyle = '#151d2a';
    ctx.lineWidth = 1;

    // 100% line (top reference)
    const y100 = padding + renderHeight * (1 - 1.0);
    ctx.beginPath();
    ctx.moveTo(0, y100);
    ctx.lineTo(w, y100);
    ctx.stroke();

    // 50% line (mid reference)
    const y50 = padding + renderHeight * (1 - 0.5);
    ctx.strokeStyle = '#101622';
    ctx.beginPath();
    ctx.moveTo(0, y50);
    ctx.lineTo(w, y50);
    ctx.stroke();

    // Draw vertical step column dividers
    for (let i = 0; i <= stepCount; i++) {
      const x = i * stepWidth;
      ctx.strokeStyle = i % 4 === 0 ? '#1e293b' : '#0e141f';
      ctx.lineWidth = i % 4 === 0 ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }

    // Coordinates for points on current page
    const points: Array<{ x: number; y: number; stepIdx: number; val: number }> = [];
    for (let i = 0; i < stepCount; i++) {
      const globalStep = startStep + i;
      const val = Math.max(0, Math.min(1.0, automationValues[globalStep] ?? 1.0));
      const x = i * stepWidth + stepWidth / 2;
      const y = padding + renderHeight * (1 - val);
      points.push({ x, y, stepIdx: globalStep, val });
    }

    // Draw Filled Area below curve
    if (points.length > 0) {
      const gradient = ctx.createLinearGradient(0, 0, 0, h);
      gradient.addColorStop(0, 'rgba(0, 242, 254, 0.25)');
      gradient.addColorStop(1, 'rgba(0, 242, 254, 0.01)');

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, points[0].y);

      // Smooth cubic curve interpolation
      for (let i = 0; i < points.length - 1; i++) {
        const xc = (points[i].x + points[i + 1].x) / 2;
        const yc = (points[i].y + points[i + 1].y) / 2;
        ctx.quadraticCurveTo(points[i].x, points[i].y, xc, yc);
      }
      ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
      ctx.lineTo(w, points[points.length - 1].y);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Draw Main Automation Curve Stroke
      ctx.strokeStyle = '#00f2fe';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = '#00f2fe';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);

      for (let i = 0; i < points.length - 1; i++) {
        const xc = (points[i].x + points[i + 1].x) / 2;
        const yc = (points[i].y + points[i + 1].y) / 2;
        ctx.quadraticCurveTo(points[i].x, points[i].y, xc, yc);
      }
      ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
      ctx.stroke();
      ctx.shadowBlur = 0; // reset

      // Draw Step Control Nodes
      points.forEach((p) => {
        const isStepActive = isPlaying && currentStep === p.stepIdx;
        ctx.fillStyle = isStepActive ? '#ff007a' : '#00f2fe';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = isStepActive ? 2 : 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, isStepActive ? 5 : 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    }

    // Draw Live Playhead Line
    const pageStepIndex = currentStep - startStep;
    if (isPlaying && pageStepIndex >= 0 && pageStepIndex < 16) {
      const playheadX = pageStepIndex * stepWidth + stepWidth / 2;
      ctx.strokeStyle = '#ff007a';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#ff007a';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(playheadX, 0);
      ctx.lineTo(playheadX, h);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
  }, [track, activePage, currentStep, isPlaying, automationValues]);

  // Handle Mouse / Touch Event to update step value
  const handlePointerUpdate = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;

    const padding = 6;
    const renderHeight = canvas.height - padding * 2;
    const stepCount = 16;
    const stepWidth = canvas.width / stepCount;

    const pageStep = Math.max(0, Math.min(15, Math.floor(clientX / stepWidth)));
    const globalStep = activePage * 16 + pageStep;

    const normalizedGain = Math.max(0, Math.min(1.0, 1.0 - (clientY - padding) / renderHeight));

    const nextValues = [...automationValues];
    nextValues[globalStep] = Number(normalizedGain.toFixed(2));
    onUpdateAutomation(track.id, nextValues);

    setHoverInfo({
      step: globalStep + 1,
      val: Math.round(normalizedGain * 100),
      x: clientX,
      y: clientY,
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    isDraggingRef.current = true;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    handlePointerUpdate(e);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isDraggingRef.current) {
      handlePointerUpdate(e);
    } else {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const clientX = e.clientX - rect.left;
      const clientY = e.clientY - rect.top;
      const stepCount = 16;
      const stepWidth = canvas.width / stepCount;
      const pageStep = Math.max(0, Math.min(15, Math.floor(clientX / stepWidth)));
      const globalStep = activePage * 16 + pageStep;
      const val = automationValues[globalStep] ?? 1.0;

      setHoverInfo({
        step: globalStep + 1,
        val: Math.round(val * 100),
        x: clientX,
        y: clientY,
      });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    isDraggingRef.current = false;
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handlePointerLeave = () => {
    if (!isDraggingRef.current) {
      setHoverInfo(null);
    }
  };

  // Quick Preset Tools for Volume Curves
  const applyPreset = (type: 'ramp-up' | 'ramp-down' | 'sidechain' | 'sine' | 'flat' | 'smooth') => {
    const next = [...automationValues];
    const startStep = activePage * 16;

    for (let i = 0; i < 16; i++) {
      const g = startStep + i;
      if (type === 'ramp-up') {
        next[g] = Number((i / 15).toFixed(2));
      } else if (type === 'ramp-down') {
        next[g] = Number(((15 - i) / 15).toFixed(2));
      } else if (type === 'sidechain') {
        // 4-on-floor ducking pump (every 4 steps: 0.1 -> 0.4 -> 0.85 -> 1.0)
        const sub = i % 4;
        const curve = [0.15, 0.5, 0.85, 1.0];
        next[g] = curve[sub];
      } else if (type === 'sine') {
        // Sine wave modulation
        const angle = (i / 16) * Math.PI * 2 * 2; // 2 full cycles
        next[g] = Number((0.5 + 0.45 * Math.sin(angle)).toFixed(2));
      } else if (type === 'flat') {
        next[g] = 1.0;
      }
    }

    if (type === 'smooth') {
      // 3-point moving average filter across full 32 steps
      for (let i = 1; i < 31; i++) {
        next[i] = Number(((automationValues[i - 1] + automationValues[i] + automationValues[i + 1]) / 3).toFixed(2));
      }
    }

    onUpdateAutomation(track.id, next);
  };

  return (
    <div className="bg-[#05070a] border border-[#1a2333] rounded-xl p-3 space-y-2.5 shadow-inner">
      {/* Top Toolbar for Automation */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <div className="flex items-center gap-2">
          <Activity className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-white font-bold text-[11px] uppercase tracking-wider">
            VOLUME GAIN AUTOMATION // {track.name}
          </span>
          <span className="text-[10px] text-slate-500">
            (Bar {activePage + 1}: Steps {activePage * 16 + 1}-{activePage * 16 + 16})
          </span>
        </div>

        {/* Preset curve generators */}
        <div className="flex items-center gap-1 flex-wrap">
          <button
            onClick={() => applyPreset('sidechain')}
            className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-cyan-900/40 text-[10px] flex items-center gap-1 transition"
            title="Apply 4-on-Floor Sidechain Ducking Pump"
          >
            <Waves className="w-3 h-3" />
            PUMP (SIDECHAIN)
          </button>

          <button
            onClick={() => applyPreset('ramp-up')}
            className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-emerald-300 border border-slate-800 text-[10px] flex items-center gap-1 transition"
            title="Ramp Volume Up (Crescendo)"
          >
            <TrendingUp className="w-3 h-3" />
            RAMP UP
          </button>

          <button
            onClick={() => applyPreset('ramp-down')}
            className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-800 text-[10px] flex items-center gap-1 transition"
            title="Ramp Volume Down (Decrescendo)"
          >
            <TrendingDown className="w-3 h-3" />
            RAMP DOWN
          </button>

          <button
            onClick={() => applyPreset('sine')}
            className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-purple-300 border border-slate-800 text-[10px] flex items-center gap-1 transition"
            title="Sine LFO Curve"
          >
            <Waves className="w-3 h-3" />
            SINE LFO
          </button>

          <button
            onClick={() => applyPreset('smooth')}
            className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 text-[10px] flex items-center gap-1 transition"
            title="Smooth Curve (Moving Average)"
          >
            <Sparkles className="w-3 h-3" />
            SMOOTH
          </button>

          <button
            onClick={() => applyPreset('flat')}
            className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-rose-300 border border-slate-800 text-[10px] flex items-center gap-1 transition"
            title="Reset to Unity Gain (100%)"
          >
            <RotateCcw className="w-3 h-3" />
            RESET (100%)
          </button>
        </div>
      </div>

      {/* Interactive Automation Canvas Area */}
      <div className="relative rounded-lg overflow-hidden border border-[#1a2333]">
        <canvas
          ref={canvasRef}
          width={800}
          height={90}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerLeave}
          className="w-full h-24 block cursor-crosshair touch-none select-none bg-[#06090e]"
        />

        {/* Hover Step Tooltip */}
        {hoverInfo && (
          <div
            className="absolute pointer-events-none px-2 py-1 bg-black/90 border border-cyan-500/60 rounded text-[10px] font-mono text-cyan-300 shadow-xl"
            style={{
              left: Math.min(window.innerWidth - 120, hoverInfo.x + 12),
              top: Math.max(4, hoverInfo.y - 30),
            }}
          >
            Step {hoverInfo.step} • Gain: {hoverInfo.val}%
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 px-1">
        <span>Click &amp; drag directly on canvas to paint volume curves</span>
        <span>0 dB (100%) Unity • -∞ dB (0%) Cut</span>
      </div>
    </div>
  );
};
