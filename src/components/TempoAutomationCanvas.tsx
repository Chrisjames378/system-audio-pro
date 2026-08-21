import React, { useRef, useEffect, useState, useCallback } from 'react';
import { 
  Activity, 
  TrendingUp, 
  TrendingDown, 
  Waves, 
  RotateCcw, 
  Sparkles, 
  Gauge, 
  Sliders, 
  Zap, 
  ArrowUp, 
  ArrowDown, 
  ChevronsUp, 
  ChevronsDown,
  Power,
  RefreshCw
} from 'lucide-react';

interface TempoAutomationCanvasProps {
  baseBpm: number;
  tempoAutomation: number[]; // 32 values
  isEnabled: boolean;
  activePage: number; // 0 for Bar 1 (steps 0-15), 1 for Bar 2 (steps 16-31)
  currentStep: number;
  currentLiveBpm?: number;
  isPlaying: boolean;
  minBpm?: number;
  maxBpm?: number;
  onUpdateTempoAutomation: (newPoints: number[]) => void;
  onToggleEnabled: (enabled: boolean) => void;
  onUpdateBounds?: (min: number, max: number) => void;
}

export const TempoAutomationCanvas: React.FC<TempoAutomationCanvasProps> = ({
  baseBpm,
  tempoAutomation,
  isEnabled,
  activePage,
  currentStep,
  currentLiveBpm,
  isPlaying,
  minBpm = 80,
  maxBpm = 180,
  onUpdateTempoAutomation,
  onToggleEnabled,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDraggingRef = useRef<boolean>(false);
  const [hoverInfo, setHoverInfo] = useState<{ step: number; bpm: number; x: number; y: number } | null>(null);
  const [localMinBpm, setLocalMinBpm] = useState<number>(minBpm);
  const [localMaxBpm, setLocalMaxBpm] = useState<number>(maxBpm);
  const [showSettings, setShowSettings] = useState<boolean>(false);

  // Ensure 32 values array
  const points = tempoAutomation && tempoAutomation.length === 32
    ? tempoAutomation
    : Array(32).fill(baseBpm);

  const startStep = activePage * 16;
  const currentStepBpm = points[currentStep % 32] ?? baseBpm;
  const minPatternBpm = Math.min(...points);
  const maxPatternBpm = Math.max(...points);
  const avgPatternBpm = Math.round(points.reduce((a, b) => a + b, 0) / points.length);

  // Render Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const paddingY = 12;
    const renderHeight = h - paddingY * 2;
    const stepCount = 16;
    const stepWidth = w / stepCount;

    // Background
    ctx.fillStyle = '#06090e';
    ctx.fillRect(0, 0, w, h);

    const bpmRange = Math.max(10, localMaxBpm - localMinBpm);

    const bpmToY = (bpmVal: number) => {
      const clamped = Math.max(localMinBpm, Math.min(localMaxBpm, bpmVal));
      const normalized = (clamped - localMinBpm) / bpmRange;
      return paddingY + renderHeight * (1 - normalized);
    };

    // Draw horizontal reference grid lines
    const gridBpmSteps = [localMaxBpm, Math.round((localMaxBpm + localMinBpm) / 2), baseBpm, localMinBpm];
    const uniqueSteps = Array.from(new Set(gridBpmSteps));

    uniqueSteps.forEach((val) => {
      const y = bpmToY(val);
      const isBase = Math.abs(val - baseBpm) < 0.5;

      ctx.strokeStyle = isBase ? 'rgba(234, 179, 8, 0.4)' : 'rgba(30, 41, 59, 0.6)';
      ctx.lineWidth = isBase ? 1.5 : 1;
      ctx.setLineDash(isBase ? [4, 4] : []);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();

      // Label
      ctx.fillStyle = isBase ? '#eab308' : '#64748b';
      ctx.font = '9px "JetBrains Mono", monospace';
      ctx.fillText(`${val} BPM`, 6, y - 3);
    });

    ctx.setLineDash([]); // Reset line dash

    // Draw vertical step column dividers
    for (let i = 0; i <= stepCount; i++) {
      const x = i * stepWidth;
      const isBeat = i % 4 === 0;
      ctx.strokeStyle = isBeat ? '#1e293b' : '#0e141f';
      ctx.lineWidth = isBeat ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();

      // Beat marker indicator at top
      if (isBeat && i < stepCount) {
        ctx.fillStyle = '#475569';
        ctx.font = '8px monospace';
        ctx.fillText(`BEAT ${i / 4 + 1}`, x + 4, 10);
      }
    }

    // Prepare coordinates for current page
    const pagePoints: Array<{ x: number; y: number; stepIdx: number; bpm: number }> = [];
    for (let i = 0; i < stepCount; i++) {
      const globalStep = startStep + i;
      const bpmVal = points[globalStep] ?? baseBpm;
      const x = i * stepWidth + stepWidth / 2;
      const y = bpmToY(bpmVal);
      pagePoints.push({ x, y, stepIdx: globalStep, bpm: bpmVal });
    }

    if (pagePoints.length > 0) {
      // Area Fill below curve
      const gradient = ctx.createLinearGradient(0, 0, 0, h);
      if (isEnabled) {
        gradient.addColorStop(0, 'rgba(234, 179, 8, 0.28)');
        gradient.addColorStop(1, 'rgba(234, 179, 8, 0.02)');
      } else {
        gradient.addColorStop(0, 'rgba(100, 116, 139, 0.15)');
        gradient.addColorStop(1, 'rgba(100, 116, 139, 0.01)');
      }

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, pagePoints[0].y);

      for (let i = 0; i < pagePoints.length - 1; i++) {
        const xc = (pagePoints[i].x + pagePoints[i + 1].x) / 2;
        const yc = (pagePoints[i].y + pagePoints[i + 1].y) / 2;
        ctx.quadraticCurveTo(pagePoints[i].x, pagePoints[i].y, xc, yc);
      }
      ctx.lineTo(pagePoints[pagePoints.length - 1].x, pagePoints[pagePoints.length - 1].y);
      ctx.lineTo(w, pagePoints[pagePoints.length - 1].y);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Main Tempo Curve Stroke
      ctx.strokeStyle = isEnabled ? '#eab308' : '#64748b';
      ctx.lineWidth = 2.5;
      if (isEnabled) {
        ctx.shadowColor = '#eab308';
        ctx.shadowBlur = 10;
      }
      ctx.beginPath();
      ctx.moveTo(pagePoints[0].x, pagePoints[0].y);

      for (let i = 0; i < pagePoints.length - 1; i++) {
        const xc = (pagePoints[i].x + pagePoints[i + 1].x) / 2;
        const yc = (pagePoints[i].y + pagePoints[i + 1].y) / 2;
        ctx.quadraticCurveTo(pagePoints[i].x, pagePoints[i].y, xc, yc);
      }
      ctx.lineTo(pagePoints[pagePoints.length - 1].x, pagePoints[pagePoints.length - 1].y);
      ctx.stroke();
      ctx.shadowBlur = 0; // reset

      // Draw Step Control Nodes
      pagePoints.forEach((p) => {
        const isStepActive = isPlaying && currentStep === p.stepIdx;
        ctx.fillStyle = isStepActive ? '#ff007a' : isEnabled ? '#facc15' : '#94a3b8';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = isStepActive ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, isStepActive ? 6 : 4, 0, Math.PI * 2);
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
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(playheadX, 0);
      ctx.lineTo(playheadX, h);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
  }, [points, isEnabled, activePage, currentStep, isPlaying, baseBpm, localMinBpm, localMaxBpm]);

  // Pointer Interaction
  const handlePointerUpdate = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;

    const paddingY = 12;
    const renderHeight = canvas.height - paddingY * 2;
    const stepCount = 16;
    const stepWidth = canvas.width / stepCount;

    const pageStep = Math.max(0, Math.min(15, Math.floor(clientX / stepWidth)));
    const globalStep = startStep + pageStep;

    const normalizedY = Math.max(0, Math.min(1, 1 - (clientY - paddingY) / renderHeight));
    const calculatedBpm = Math.round(localMinBpm + normalizedY * (localMaxBpm - localMinBpm));

    const nextPoints = [...points];
    nextPoints[globalStep] = calculatedBpm;
    onUpdateTempoAutomation(nextPoints);

    if (!isEnabled) {
      onToggleEnabled(true);
    }

    setHoverInfo({
      step: globalStep + 1,
      bpm: calculatedBpm,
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
      const globalStep = startStep + pageStep;
      const bpmVal = points[globalStep] ?? baseBpm;

      setHoverInfo({
        step: globalStep + 1,
        bpm: bpmVal,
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

  // Tempo Curve Presets
  const applyPreset = (
    type: 'accelerando' | 'ritardando' | 'half-time' | 'double-time' | 'sine' | 'humanize' | 'reset'
  ) => {
    const next = [...points];
    const pageOffset = activePage * 16;

    if (type === 'accelerando') {
      // Linear build-up from min to max across 32 steps
      for (let i = 0; i < 32; i++) {
        const ratio = i / 31;
        next[i] = Math.round(localMinBpm + ratio * (localMaxBpm - localMinBpm));
      }
    } else if (type === 'ritardando') {
      // Gradual slow down from max to min
      for (let i = 0; i < 32; i++) {
        const ratio = (31 - i) / 31;
        next[i] = Math.round(localMinBpm + ratio * (localMaxBpm - localMinBpm));
      }
    } else if (type === 'half-time') {
      // Bar 1 normal baseBpm, Bar 2 half time
      const halfBpm = Math.max(localMinBpm, Math.round(baseBpm * 0.5));
      for (let i = 0; i < 16; i++) next[i] = baseBpm;
      for (let i = 16; i < 32; i++) next[i] = halfBpm;
    } else if (type === 'double-time') {
      // Bar 1 normal baseBpm, Bar 2 double time
      const dblBpm = Math.min(localMaxBpm, Math.round(baseBpm * 1.5));
      for (let i = 0; i < 16; i++) next[i] = baseBpm;
      for (let i = 16; i < 32; i++) next[i] = dblBpm;
    } else if (type === 'sine') {
      // LFO modulation around baseBpm
      const amplitude = Math.min(30, (localMaxBpm - localMinBpm) / 3);
      for (let i = 0; i < 32; i++) {
        const angle = (i / 16) * Math.PI * 2;
        next[i] = Math.round(baseBpm + amplitude * Math.sin(angle));
      }
    } else if (type === 'humanize') {
      // Micro jitter ±3 BPM for live drummer feel
      for (let i = 0; i < 32; i++) {
        const delta = Math.round((Math.random() * 2 - 1) * 4);
        next[i] = Math.max(localMinBpm, Math.min(localMaxBpm, next[i] + delta));
      }
    } else if (type === 'reset') {
      for (let i = 0; i < 32; i++) {
        next[i] = baseBpm;
      }
    }

    onUpdateTempoAutomation(next);
    if (!isEnabled && type !== 'reset') {
      onToggleEnabled(true);
    }
  };

  // Nudge Helpers
  const nudgeTempo = (delta: number) => {
    const next = points.map((p) => Math.max(localMinBpm, Math.min(localMaxBpm, p + delta)));
    onUpdateTempoAutomation(next);
  };

  const smoothCurve = () => {
    const next = [...points];
    for (let i = 1; i < 31; i++) {
      next[i] = Math.round((points[i - 1] + points[i] + points[i + 1]) / 3);
    }
    onUpdateTempoAutomation(next);
  };

  return (
    <div className="bg-[#080c14] border border-[#1a2333] rounded-2xl p-4 space-y-3 shadow-xl">
      {/* Top Header & Mode Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1a2333] pb-3">
        <div className="flex items-center gap-3">
          <div className="p-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400">
            <Gauge className="w-4 h-4" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-xs text-white tracking-wider uppercase">
                MASTER TEMPO AUTOMATION LANE
              </span>
              <button
                id="tempo-lane-toggle-btn"
                onClick={() => onToggleEnabled(!isEnabled)}
                className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold transition border ${
                  isEnabled
                    ? 'bg-amber-500 text-black border-amber-400 shadow-[0_0_12px_rgba(234,179,8,0.4)]'
                    : 'bg-slate-900 text-slate-500 border-slate-800 hover:text-slate-300'
                }`}
              >
                <Power className="w-2.5 h-2.5" />
                {isEnabled ? 'ACTIVE' : 'BYPASS'}
              </button>
            </div>
            <p className="text-[10px] font-mono text-slate-400">
              Draw dynamic BPM curves per 16th note across Bar 1 &amp; Bar 2 (32 Steps)
            </p>
          </div>
        </div>

        {/* Live Tempo Gauge & Stats */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Live Step BPM */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[#05070a] rounded-lg border border-amber-500/40">
            <Zap className="w-3 h-3 text-amber-400 animate-pulse" />
            <span className="text-[10px] font-mono text-slate-400">CURRENT STEP:</span>
            <span className="text-xs font-mono font-bold text-amber-300">
              {isPlaying ? (currentLiveBpm || currentStepBpm) : points[currentStep]} BPM
            </span>
          </div>

          {/* Pattern Range Badge */}
          <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 bg-[#05070a] rounded-lg border border-[#1a2333] text-[10px] font-mono text-slate-400">
            <span>MIN: <strong className="text-slate-200">{minPatternBpm}</strong></span>
            <span>AVG: <strong className="text-slate-200">{avgPatternBpm}</strong></span>
            <span>MAX: <strong className="text-slate-200">{maxPatternBpm}</strong></span>
          </div>

          {/* Settings / Bounds Toggle */}
          <button
            onClick={() => setShowSettings(!showSettings)}
            className={`px-2 py-1 rounded text-xs font-mono border transition ${
              showSettings
                ? 'bg-amber-950 text-amber-300 border-amber-600/50'
                : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
            }`}
            title="Configure BPM Bounds"
          >
            <Sliders className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Bounds Setting Drawer */}
      {showSettings && (
        <div className="bg-[#05070a] border border-[#1a2333] p-3 rounded-xl flex flex-wrap items-center justify-between gap-4 text-xs font-mono">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-slate-400">MIN BPM:</span>
              <input
                type="number"
                min={40}
                max={baseBpm - 5}
                value={localMinBpm}
                onChange={(e) => setLocalMinBpm(Math.max(40, parseInt(e.target.value) || 60))}
                className="w-16 px-2 py-1 bg-slate-900 border border-slate-700 rounded text-white text-center"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-400">MAX BPM:</span>
              <input
                type="number"
                min={baseBpm + 5}
                max={300}
                value={localMaxBpm}
                onChange={(e) => setLocalMaxBpm(Math.min(300, parseInt(e.target.value) || 200))}
                className="w-16 px-2 py-1 bg-slate-900 border border-slate-700 rounded text-white text-center"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-400">BASE BPM:</span>
              <span className="text-amber-400 font-bold">{baseBpm} BPM</span>
            </div>
          </div>

          <div className="text-[10px] text-slate-500">
            Adjusting bounds scales the vertical drawing range of the canvas
          </div>
        </div>
      )}

      {/* Preset Curve Generators Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <div className="flex items-center gap-1 flex-wrap">
          <span className="text-[10px] text-slate-500 mr-1 uppercase">PRESETS:</span>

          <button
            onClick={() => applyPreset('accelerando')}
            className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-amber-300 border border-amber-900/40 text-[10px] flex items-center gap-1 transition"
            title="Accelerando: Gradual speed up build-up"
          >
            <TrendingUp className="w-3 h-3" />
            ACCEL (SPEED UP)
          </button>

          <button
            onClick={() => applyPreset('ritardando')}
            className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-slate-800 text-[10px] flex items-center gap-1 transition"
            title="Ritardando: Gradual breakdown slowdown"
          >
            <TrendingDown className="w-3 h-3" />
            RITARD (SLOW DOWN)
          </button>

          <button
            onClick={() => applyPreset('half-time')}
            className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-purple-300 border border-slate-800 text-[10px] flex items-center gap-1 transition"
            title="Half-Time Drop in Bar 2"
          >
            <ChevronsDown className="w-3 h-3" />
            HALF-TIME DROP
          </button>

          <button
            onClick={() => applyPreset('double-time')}
            className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-rose-300 border border-slate-800 text-[10px] flex items-center gap-1 transition"
            title="Double-Time Rush in Bar 2"
          >
            <ChevronsUp className="w-3 h-3" />
            DOUBLE-TIME RUSH
          </button>

          <button
            onClick={() => applyPreset('sine')}
            className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-emerald-300 border border-slate-800 text-[10px] flex items-center gap-1 transition"
            title="Sine LFO Modulation"
          >
            <Waves className="w-3 h-3" />
            SINE LFO
          </button>

          <button
            onClick={() => applyPreset('humanize')}
            className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 text-[10px] flex items-center gap-1 transition"
            title="Humanize Organic Micro Jitter (±3 BPM)"
          >
            <Sparkles className="w-3 h-3" />
            HUMANIZE GROOVE
          </button>
        </div>

        {/* Nudge & Utility Tools */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => nudgeTempo(5)}
            className="px-1.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 text-[10px] flex items-center"
            title="+5 BPM All Steps"
          >
            +5
          </button>
          <button
            onClick={() => nudgeTempo(-5)}
            className="px-1.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 text-[10px] flex items-center"
            title="-5 BPM All Steps"
          >
            -5
          </button>
          <button
            onClick={smoothCurve}
            className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 text-[10px] flex items-center gap-1"
            title="Smooth Curve"
          >
            SMOOTH
          </button>
          <button
            onClick={() => applyPreset('reset')}
            className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-rose-300 border border-slate-800 text-[10px] flex items-center gap-1"
            title="Reset to Flat Base BPM"
          >
            <RotateCcw className="w-3 h-3" />
            FLAT ({baseBpm})
          </button>
        </div>
      </div>

      {/* Interactive Tempo Canvas Viewport */}
      <div className="relative rounded-xl overflow-hidden border border-[#1a2333]">
        <canvas
          ref={canvasRef}
          width={800}
          height={110}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerLeave}
          className="w-full h-28 block cursor-crosshair touch-none select-none bg-[#06090e]"
        />

        {/* Hover Tooltip */}
        {hoverInfo && (
          <div
            className="absolute pointer-events-none px-2.5 py-1 bg-black/95 border border-amber-500/70 rounded-md text-[10px] font-mono text-amber-300 shadow-2xl z-20"
            style={{
              left: Math.min(window.innerWidth - 140, hoverInfo.x + 14),
              top: Math.max(4, hoverInfo.y - 32),
            }}
          >
            Step {hoverInfo.step} • {hoverInfo.bpm} BPM ({hoverInfo.bpm >= baseBpm ? `+${hoverInfo.bpm - baseBpm}` : `${hoverInfo.bpm - baseBpm}`})
          </div>
        )}
      </div>

      {/* Bottom Footer Info */}
      <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 px-1">
        <div className="flex items-center gap-3">
          <span>Click &amp; drag on canvas to paint BPM curve</span>
          <span>•</span>
          <span className="text-amber-400/80">Bar {activePage + 1} (Steps {startStep + 1} - {startStep + 16})</span>
        </div>
        <span>Range: {localMinBpm} - {localMaxBpm} BPM</span>
      </div>
    </div>
  );
};
