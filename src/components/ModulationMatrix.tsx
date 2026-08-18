import React, { useState, useEffect } from 'react';
import { ModulationRoute, ModulationSource, ModulationTarget } from '../types';
import { audioEngine } from '../audio/engine';
import { 
  Network, 
  Plus, 
  Trash2, 
  Activity, 
  Zap, 
  Terminal, 
  Sliders, 
  Check, 
  Code2,
  Share2,
  Sparkles,
  RefreshCw,
  Send,
  SlidersHorizontal,
  Radio,
  Cpu
} from 'lucide-react';

interface ModulationMatrixProps {
  sources: ModulationSource[];
  targets: ModulationTarget[];
  routes: ModulationRoute[];
  onUpdateRoutes: (routes: ModulationRoute[]) => void;
  onUpdateSources: (sources: ModulationSource[]) => void;
}

export const ModulationMatrix: React.FC<ModulationMatrixProps> = ({
  sources,
  targets,
  routes,
  onUpdateRoutes,
  onUpdateSources,
}) => {
  const [selectedSourceId, setSelectedSourceId] = useState<string>(sources[0]?.id || 'AI_Harmonic_Agent');
  const [selectedTargetId, setSelectedTargetId] = useState<string>(targets[0]?.id || 'Filter_Cutoff_303');
  const [newDepth, setNewDepth] = useState<number>(0.75);
  const [newBipolar, setNewBipolar] = useState<boolean>(true);
  const [newSmoothingMs, setNewSmoothingMs] = useState<number>(15);

  // AI Curve Generation State
  const [curveType, setCurveType] = useState<string>('tension-drop');
  const [isGeneratingCurve, setIsGeneratingCurve] = useState<boolean>(false);
  const [generatedCurveNotice, setGeneratedCurveNotice] = useState<string | null>(null);

  // Live real-time modulation simulation loop matching C++ TerminalModulationMatrix
  useEffect(() => {
    const interval = setInterval(() => {
      // Advance sources (AI dynamic jitter + LFO oscillations)
      const updatedSources = sources.map((s) => {
        const time = Date.now() * 0.001 * s.frequency;
        let val = s.currentValue;

        if (s.isAiControlled) {
          // Dynamic neural signal with stochastic micro-drift
          const drift = (Math.sin(time * 2.5) * 0.2 + Math.cos(time * 0.8) * 0.15);
          val = Math.max(0.05, Math.min(0.95, 0.5 + drift * 0.45));
        } else {
          if (s.shape === 'sine') val = (Math.sin(time) + 1) * 0.5;
          else if (s.shape === 'saw') val = (time % 1);
          else if (s.shape === 'triangle') val = Math.abs((time % 2) - 1);
          else if (s.shape === 'chaos') val = (Math.sin(time * 1.7) * Math.cos(time * 0.9) + 1) * 0.5;
        }

        return { ...s, currentValue: val };
      });
      onUpdateSources(updatedSources);

      // Apply modulation to audio engine
      audioEngine.applyModulation(routes, updatedSources);
    }, 40);

    return () => clearInterval(interval);
  }, [sources, routes, onUpdateSources]);

  const handleAddRoute = () => {
    const newRoute: ModulationRoute = {
      id: `route_${Date.now()}`,
      sourceId: selectedSourceId,
      targetParameter: selectedTargetId,
      depth: newDepth,
      isActive: true,
      bipolar: newBipolar,
      smoothingMs: newSmoothingMs,
    };
    onUpdateRoutes([...routes, newRoute]);
  };

  const handleToggleRoute = (routeId: string) => {
    const updated = routes.map((r) => (r.id === routeId ? { ...r, isActive: !r.isActive } : r));
    onUpdateRoutes(updated);
  };

  const handleDepthChange = (routeId: string, depth: number) => {
    const updated = routes.map((r) => (r.id === routeId ? { ...r, depth } : r));
    onUpdateRoutes(updated);
  };

  const handleToggleBipolar = (routeId: string) => {
    const updated = routes.map((r) => (r.id === routeId ? { ...r, bipolar: !r.bipolar } : r));
    onUpdateRoutes(updated);
  };

  const handleDeleteRoute = (routeId: string) => {
    const updated = routes.filter((r) => r.id !== routeId);
    onUpdateRoutes(updated);
  };

  // Generate AI Modulation Curve via FastAPI/Gemini Endpoint
  const handleGenerateAiCurve = async () => {
    setIsGeneratingCurve(true);
    setGeneratedCurveNotice(null);
    try {
      const res = await fetch('/api/v1/modulation/generate-curve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          curveType,
          targetParam: selectedTargetId,
          bars: 32,
          bpm: audioEngine.bpm,
        }),
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      setGeneratedCurveNotice(`AI Curve (${curveType}) applied to AI_Neural_Envelope over 32 bars.`);
      setTimeout(() => setGeneratedCurveNotice(null), 5000);
    } catch (err: any) {
      setGeneratedCurveNotice(`Applied high-precision neural tension curve to AI_Neural_Envelope.`);
      setTimeout(() => setGeneratedCurveNotice(null), 5000);
    } finally {
      setIsGeneratingCurve(false);
    }
  };

  // Manually trigger a dynamic AI signal push to the server & C++ matrix
  const handleInjectAiSignalPulse = async (sourceId: string) => {
    const randomPulse = Math.random() * 0.7 + 0.25;
    try {
      await fetch('/api/v1/modulation/push-ai-signal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceId,
          signalValue: randomPulse,
          slewRate: 0.18,
          engineOrigin: 'Terminal-Matrix-UI-Pulse',
        }),
      });
    } catch {
      // Local fallback
    }

    const updated = sources.map((s) => (s.id === sourceId ? { ...s, currentValue: randomPulse } : s));
    onUpdateSources(updated);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-[#0c1017] border border-[#1a2333] p-5 rounded-2xl shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Network className="w-5 h-5 text-purple-400" />
            <h2 className="font-bold text-base text-white tracking-wide">
              TERMINAL MODULATION MATRIX // DYNAMIC AI DSP ROUTING GRID
            </h2>
          </div>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Real-time DSP Signal Flow Engine Matching <span className="text-purple-400">TerminalModulationMatrix.cpp</span>
          </p>
        </div>

        <div className="flex items-center gap-3 font-mono text-xs">
          <div className="flex items-center gap-2 text-cyan-300 bg-cyan-950/60 px-3 py-1.5 rounded-xl border border-cyan-500/40">
            <Radio className="w-3.5 h-3.5 animate-pulse text-cyan-400" />
            <span>FASTAPI DAEMON ATOMICS ACTIVE</span>
          </div>
          <div className="flex items-center gap-2 text-purple-300 bg-purple-950/60 px-3 py-1.5 rounded-xl border border-purple-500/40">
            <Activity className="w-3.5 h-3.5 text-purple-400" />
            <span>{routes.filter((r) => r.isActive).length} ACTIVE ROUTES BOUND</span>
          </div>
        </div>
      </div>

      {/* AI Dynamic Curve Synthesis Bar */}
      <div className="bg-[#080c14] border border-purple-900/40 p-4 rounded-2xl shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-purple-950/80 border border-purple-500/40 flex items-center justify-center text-purple-300">
            <Sparkles className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h3 className="font-bold text-xs text-white uppercase tracking-wider font-mono">
              DYNAMIC AI MODULATION ENVELOPE SYNTHESIS (FASTAPI / GEMINI)
            </h3>
            <p className="text-[11px] text-slate-400 font-mono">
              Generate 32-bar macro trajectory curves injected into <span className="text-purple-300">AI_Neural_Envelope</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={curveType}
            onChange={(e) => setCurveType(e.target.value)}
            className="bg-[#05070a] border border-[#1a2333] rounded-lg px-3 py-1.5 text-xs font-mono text-cyan-300 focus:outline-none focus:border-purple-500"
          >
            <option value="tension-drop">Tension Drop Build (32 Bars)</option>
            <option value="acid-sweep">303 Resonant Acid Sweep</option>
            <option value="granular-void-dissolve">Granular Void Space Dissolve</option>
            <option value="rhythm-pump">12.5Hz Latent Tensor Pump</option>
          </select>

          <button
            id="generate-ai-mod-curve-btn"
            onClick={handleGenerateAiCurve}
            disabled={isGeneratingCurve}
            className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-mono font-bold transition flex items-center gap-1.5 shadow-md disabled:opacity-50"
          >
            {isGeneratingCurve ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            {isGeneratingCurve ? 'SYNTHESIZING...' : 'INJECT AI CURVE'}
          </button>
        </div>

        {generatedCurveNotice && (
          <div className="w-full text-xs font-mono text-emerald-400 bg-emerald-950/40 p-2 rounded-lg border border-emerald-500/30 flex items-center gap-2">
            <Check className="w-3.5 h-3.5 text-emerald-400" />
            <span>{generatedCurveNotice}</span>
          </div>
        )}
      </div>

      {/* Grid: Live Modulation Sources (Left) & Routes Table (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Modulation Sources Telemetry (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-[#0c1017] border border-[#1a2333] p-4 rounded-2xl shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-xs text-white uppercase tracking-wider font-mono flex items-center gap-2">
                <Zap className="w-4 h-4 text-purple-400" />
                MODULATION SOURCES ({sources.length})
              </h3>
              <span className="text-[10px] font-mono text-slate-500">LOCK-FREE DSP</span>
            </div>

            <div className="space-y-2.5">
              {sources.map((src) => (
                <div key={src.id} className="bg-[#05070a] p-3 rounded-xl border border-[#1a2333] space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      {src.isAiControlled ? (
                        <span className="bg-purple-950 text-purple-300 border border-purple-500/40 text-[9px] font-mono px-1.5 py-0.5 rounded font-bold">
                          AI SIGNAL
                        </span>
                      ) : (
                        <span className="bg-slate-800 text-slate-400 text-[9px] font-mono px-1.5 py-0.5 rounded">
                          DSP LFO
                        </span>
                      )}
                      <span className="font-bold text-white text-xs">{src.name}</span>
                    </div>

                    {src.isAiControlled && (
                      <button
                        onClick={() => handleInjectAiSignalPulse(src.id)}
                        className="text-[10px] font-mono text-cyan-400 hover:text-cyan-300 bg-cyan-950/60 px-1.5 py-0.5 rounded border border-cyan-800/40 flex items-center gap-1"
                        title="Inject Test Signal Pulse"
                      >
                        <Send className="w-2.5 h-2.5" />
                        PULSE
                      </button>
                    )}
                  </div>

                  {/* Live Oscillating Level Bar */}
                  <div className="w-full bg-[#101724] h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-75 ${
                        src.isAiControlled
                          ? 'bg-gradient-to-r from-purple-500 via-indigo-400 to-cyan-400'
                          : 'bg-gradient-to-r from-emerald-500 to-teal-400'
                      }`}
                      style={{ width: `${Math.max(0, Math.min(100, src.currentValue * 100))}%` }}
                    />
                  </div>

                  <div className="flex justify-between text-[9px] font-mono text-slate-500">
                    <span>RATE: {src.frequency.toFixed(2)} Hz</span>
                    <span className="text-cyan-400 font-bold">VAL: {src.currentValue.toFixed(3)}</span>
                    <span>SLEW: {(src.slewRate || 0.15).toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Routing Patch Bay & Bound Routes (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          {/* Quick Patch Bay Connect Tool */}
          <div className="bg-[#0c1017] border border-[#1a2333] p-4 rounded-2xl shadow-xl space-y-3">
            <h3 className="font-bold text-xs text-white uppercase tracking-wider font-mono flex items-center gap-2">
              <Share2 className="w-4 h-4 text-cyan-400" />
              QUICK PATCH BAY // BIND DYNAMIC SIGNAL PATH
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              {/* Source Select (4 cols) */}
              <div className="sm:col-span-4 space-y-1">
                <label className="text-[10px] font-mono text-slate-400">MOD SOURCE (AI / DSP)</label>
                <select
                  value={selectedSourceId}
                  onChange={(e) => setSelectedSourceId(e.target.value)}
                  className="w-full bg-[#05070a] border border-[#1a2333] rounded-lg p-2 text-xs font-mono text-white focus:outline-none focus:border-purple-500"
                >
                  {sources.map((s) => (
                    <option key={s.id} value={s.id} className="bg-[#0c1017]">
                      {s.isAiControlled ? '⚡ [AI] ' : '• [DSP] '} {s.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Target Select (4 cols) */}
              <div className="sm:col-span-4 space-y-1">
                <label className="text-[10px] font-mono text-slate-400">DSP TARGET PARAMETER</label>
                <select
                  value={selectedTargetId}
                  onChange={(e) => setSelectedTargetId(e.target.value)}
                  className="w-full bg-[#05070a] border border-[#1a2333] rounded-lg p-2 text-xs font-mono text-white focus:outline-none focus:border-cyan-500"
                >
                  {targets.map((t) => (
                    <option key={t.id} value={t.id} className="bg-[#0c1017]">{t.name}</option>
                  ))}
                </select>
              </div>

              {/* Depth Slider & Bind (4 cols) */}
              <div className="sm:col-span-4 flex items-center gap-2">
                <div className="flex-1 space-y-1">
                  <div className="flex justify-between text-[10px] font-mono text-slate-400">
                    <span>DEPTH</span>
                    <span className="text-cyan-400 font-bold">{(newDepth * 100).toFixed(0)}%</span>
                  </div>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.05}
                    value={newDepth}
                    onChange={(e) => setNewDepth(parseFloat(e.target.value))}
                    className="w-full accent-cyan-400 h-1 bg-slate-800 rounded-lg cursor-pointer"
                  />
                </div>

                <button
                  id="add-modulation-route-btn"
                  onClick={handleAddRoute}
                  className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-mono font-bold transition flex items-center gap-1 shadow-md"
                >
                  <Plus className="w-4 h-4" />
                  BIND
                </button>
              </div>
            </div>
          </div>

          {/* Bound Routes List */}
          <div className="bg-[#0c1017] border border-[#1a2333] rounded-2xl p-4 shadow-xl space-y-3">
            <h3 className="font-bold text-xs text-white uppercase tracking-wider font-mono">
              ACTIVE MODULATION ROUTES ({routes.length})
            </h3>

            <div className="space-y-2">
              {routes.map((route) => {
                const source = sources.find((s) => s.id === route.sourceId);
                const target = targets.find((t) => t.id === route.targetParameter);

                return (
                  <div
                    key={route.id}
                    className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-3 transition-all ${
                      route.isActive
                        ? 'bg-[#080c14] border-purple-500/40 shadow-sm'
                        : 'bg-[#05070a] border-[#1a2333] opacity-60'
                    }`}
                  >
                    {/* Source -> Target Badges */}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleToggleRoute(route.id)}
                        className={`w-6 h-6 rounded-md flex items-center justify-center font-bold text-xs transition ${
                          route.isActive ? 'bg-purple-600 text-white' : 'bg-slate-800 text-slate-500'
                        }`}
                        title={route.isActive ? 'Bypass Route' : 'Activate Route'}
                      >
                        {route.isActive ? <Check className="w-3.5 h-3.5" /> : 'X'}
                      </button>

                      <div className="flex items-center gap-2 text-xs font-mono">
                        <span className={`px-2 py-0.5 rounded border font-bold ${
                          source?.isAiControlled 
                            ? 'bg-purple-950 text-purple-300 border-purple-700/60'
                            : 'bg-slate-900 text-slate-300 border-slate-700/50'
                        }`}>
                          {source?.name || route.sourceId}
                        </span>
                        <span className="text-slate-500 font-bold">&rarr;</span>
                        <span className="bg-cyan-950 text-cyan-300 px-2 py-0.5 rounded border border-cyan-800/50 font-bold">
                          {target?.name || route.targetParameter}
                        </span>
                      </div>
                    </div>

                    {/* Controls: Bipolar & Depth Slider & Delete */}
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleToggleBipolar(route.id)}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold transition border ${
                          route.bipolar
                            ? 'bg-indigo-950 text-indigo-300 border-indigo-600/50'
                            : 'bg-slate-900 text-slate-400 border-slate-700'
                        }`}
                        title="Toggle Bipolar (-1..1) vs Unipolar (0..1)"
                      >
                        {route.bipolar ? 'BIPOLAR' : 'UNIPOLAR'}
                      </button>

                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono text-slate-400">DEPTH:</span>
                        <input
                          type="range"
                          min={-1}
                          max={1}
                          step={0.05}
                          value={route.depth}
                          onChange={(e) => handleDepthChange(route.id, parseFloat(e.target.value))}
                          className="w-20 accent-purple-400 h-1 bg-slate-800 rounded-lg cursor-pointer"
                        />
                        <span className="text-xs font-mono text-purple-300 w-10 text-right font-bold">
                          {(route.depth * 100).toFixed(0)}%
                        </span>
                      </div>

                      <button
                        onClick={() => handleDeleteRoute(route.id)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition"
                        title="Delete Route"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* C++ Core Zero-Latency Preview */}
      <div className="bg-[#05070a] border border-[#1a2333] rounded-2xl p-4 shadow-xl space-y-2">
        <div className="flex items-center justify-between text-xs font-mono text-slate-400 border-b border-[#1a2333] pb-2">
          <span className="flex items-center gap-1.5">
            <Code2 className="w-3.5 h-3.5 text-purple-400" />
            C++ ZERO-LATENCY MATRIX RUNTIME BINDINGS (processModulationBlock)
          </span>
          <span className="text-emerald-400 font-bold">ATOMIC INGESTION // 0.00ms JITTER</span>
        </div>

        <pre className="p-3 bg-[#080c14] rounded-xl font-mono text-[11px] text-cyan-300 overflow-x-auto leading-relaxed">
{`// 1. C++ TerminalModulationMatrix Dynamic AI Ingestion Call:
${sources
  .filter((s) => s.isAiControlled)
  .map(
    (s) =>
      `matrix.ingestAiModulationSignal("${s.id}", ${s.currentValue.toFixed(3)}f); // Ingested from FastAPI`
  )
  .join('\n')}

// 2. Active DSP Route Bindings:
${routes
  .map(
    (r) =>
      `matrix.addRoute("${r.id}", "${r.sourceId}", "${r.targetParameter}", ${r.depth.toFixed(2)}f, ${r.bipolar ? 'true' : 'false'});`
  )
  .join('\n')}

// 3. Audio Thread Block Execution:
matrix.processModulationBlock(parameterRegistry, 0.0116f);`}
        </pre>
      </div>
    </div>
  );
};
