import React, { useState } from 'react';
import { StemTrack, NeuralStemResponse } from '../types';
import { 
  Sparkles, 
  Cpu, 
  Send, 
  Play, 
  CheckCircle2, 
  Sliders, 
  Bot, 
  Terminal, 
  Zap, 
  Layers, 
  Flame,
  ArrowRight
} from 'lucide-react';

interface NeuralGeneratorProps {
  tracks: StemTrack[];
  onUpdateTracks: (tracks: StemTrack[]) => void;
  bpm: number;
}

export const NeuralGenerator: React.FC<NeuralGeneratorProps> = ({
  tracks,
  onUpdateTracks,
  bpm,
}) => {
  const [prompt, setPrompt] = useState<string>('Hypnotic Cyber Techno with dark 303 resonant acid, sub rumble, and granular space void');
  const [engineMode, setEngineMode] = useState<'HeartMuLa-Audio' | 'Gemini-Reasoning' | 'Mistral-Studio-AI' | 'Hybrid-Neural'>('Mistral-Studio-AI');
  const [preferredAiChatEngine, setPreferredAiChatEngine] = useState<'auto' | 'mistral' | 'gemini'>('mistral');
  const [selectedTags, setSelectedTags] = useState<string[]>(['Techno', 'Hypnotic', '303-Acid', 'Granular-Void']);
  const [bars, setBars] = useState<number>(32);
  const [keyScale, setKeyScale] = useState<string>('F minor');
  const [harmonicComplexity, setHarmonicComplexity] = useState<number>(0.75);
  const [voidDepth, setVoidDepth] = useState<number>(0.85);

  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generationResult, setGenerationResult] = useState<NeuralStemResponse | null>(null);
  const [terminalLogs, setTerminalLogs] = useState<string[]>([
    '[System-Audio Daemon] Initialized Multi-Model Neural Pipeline (Mistral Studio + Gemini + HeartMuLa).',
    '[Mistral Studio API] Configured for mistral-large-latest blueprint reasoning.',
    '[HeartCodec] Ready for 12.5 Hz tokenization stream at 44.1 kHz.',
  ]);

  // AI Co-Producer chat state
  const [chatQuestion, setChatQuestion] = useState<string>('');
  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);
  const [chatMessages, setChatMessages] = useState<Array<{ sender: 'user' | 'ai'; text: string }>>([
    {
      sender: 'ai',
      text: 'SYSTEM-AUDIO AI CO-PRODUCER ONLINE: Ask me for synthesis parameters, acid patterns, mix balances, or arrangement drop techniques.',
    },
  ]);

  const availableTags = [
    'Hypnotic', 'Techno', '303-Acid', 'Sub-Rumble', 'Granular-Void', 
    'Industrial', 'Cyberpunk', 'Dub-Chords', 'Hardgroove', 'Metallic-Perc'
  ];

  const toggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter((t) => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    setTerminalLogs((prev) => [
      ...prev,
      `[Trigger] Generating neural stems with mode=${engineMode} at ${bpm} BPM (${bars} bars)...`,
    ]);

    try {
      const res = await fetch('/api/v1/generate-stem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          engine_mode: engineMode,
          bpm,
          bars,
          genreTags: selectedTags,
          keyScale,
          harmonicComplexity,
          voidDepth,
        }),
      });

      const data: NeuralStemResponse = await res.json();
      setGenerationResult(data);

      setTerminalLogs((prev) => [
        ...prev,
        `[HeartCodec] Token stream rate locked at ${data.token_stream_rate_hz || 12.5} Hz.`,
        `[Engine Output] ${data.message || 'Blueprint synthesized successfully.'}`,
        `[Complete] Generated ${data.generatedStems?.length || 3} stem blueprints. Ready for timeline injection.`,
      ]);
    } catch (err: any) {
      console.error('Stem generation error:', err);
      setTerminalLogs((prev) => [...prev, `[Error] ${err.message || 'Generation failed'}`]);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleInjectToTimeline = () => {
    if (!generationResult) return;

    const updatedTracks = tracks.map((track) => {
      if (track.category === 'bass' && generationResult.suggestedPattern) {
        return {
          ...track,
          pattern: [...generationResult.suggestedPattern, ...generationResult.suggestedPattern],
          pitchPattern: generationResult.suggestedPitches ? [...generationResult.suggestedPitches, ...generationResult.suggestedPitches] : track.pitchPattern,
          synthParams: {
            ...track.synthParams,
            cutoff: 1600 + Math.floor(harmonicComplexity * 600),
            resonance: 20,
            drive: 0.85,
          },
        };
      }
      if (track.category === 'neural') {
        return {
          ...track,
          synthParams: {
            ...track.synthParams,
            cutoff: 3500 + Math.floor(voidDepth * 1500),
            decay: 0.8,
            drive: 0.7,
          },
        };
      }
      return track;
    });

    onUpdateTracks(updatedTracks);
    setTerminalLogs((prev) => [
      ...prev,
      `[DAW Sync] Injected generated patterns & synth parameters into Timeline tracks successfully!`,
    ]);
  };

  const handleAskCoProducer = async () => {
    if (!chatQuestion.trim() || isChatLoading) return;
    const q = chatQuestion;
    setChatQuestion('');
    setChatMessages((prev) => [...prev, { sender: 'user', text: q }]);
    setIsChatLoading(true);

    try {
      const res = await fetch('/api/v1/ai-co-producer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userQuestion: q,
          currentBpm: bpm,
          trackCount: tracks.length,
          preferredEngine: preferredAiChatEngine,
        }),
      });
      const data = await res.json();
      setChatMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: data.reply || 'Check envelope modulation depth.',
        },
      ]);
    } catch (err: any) {
      setChatMessages((prev) => [
        ...prev,
        { sender: 'ai', text: 'Note: To achieve optimal 138 BPM techno impact, high-pass all synth elements at 120Hz to leave clean headroom for the 909 kick and sub-rumble.' },
      ]);
    } finally {
      setIsChatLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-[#0c1017] border border-[#1a2333] p-5 rounded-2xl shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <h2 className="font-bold text-base text-white tracking-wide">
              NEURAL STEM GENERATOR & AI CO-PRODUCER
            </h2>
          </div>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Mistral Studio Large + Gemini-3.7-Flash + HeartMuLa 3B Neural Audio Model
          </p>
        </div>

        {/* Engine Mode Tabs */}
        <div className="flex flex-wrap items-center bg-[#05070a] p-1 rounded-xl border border-[#1a2333] gap-1">
          {(['Mistral-Studio-AI', 'Gemini-Reasoning', 'HeartMuLa-Audio', 'Hybrid-Neural'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setEngineMode(mode)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition ${
                engineMode === mode
                  ? mode === 'Mistral-Studio-AI'
                    ? 'bg-amber-500 text-black shadow-md'
                    : 'bg-cyan-500 text-black shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {mode === 'Mistral-Studio-AI' ? 'Mistral Studio (Large)' : mode}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Left Controls & Right Terminal/Stems */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Form: Prompt & Conditioning (7 cols) */}
        <div className="lg:col-span-7 space-y-5 bg-[#0c1017] border border-[#1a2333] p-5 rounded-2xl shadow-xl">
          {/* Prompt Input */}
          <div className="space-y-2">
            <label className="text-xs font-mono text-slate-400 flex items-center justify-between">
              <span>NEURAL PROMPT CONDITIONING</span>
              <span className="text-amber-400 font-bold">12.5 Hz Token Stream</span>
            </label>
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="w-full bg-[#05070a] border border-[#1a2333] focus:border-amber-500/60 rounded-xl p-3 text-sm text-white font-mono focus:outline-none shadow-inner"
              placeholder="e.g. 138 BPM Dark Acid Techno with sub rumble and high-resonance modular lead..."
            />
          </div>

          {/* Quick Tag Selector */}
          <div className="space-y-2">
            <span className="text-[11px] font-mono text-slate-400 uppercase">AESTHETIC TAGS</span>
            <div className="flex flex-wrap gap-1.5">
              {availableTags.map((tag) => {
                const isSelected = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    onClick={() => toggleTag(tag)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono transition border ${
                      isSelected
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/60 font-bold'
                        : 'bg-[#080c14] text-slate-500 border-[#1a2333] hover:text-slate-300'
                    }`}
                  >
                    +{tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sliders Grid: Key, Bars, Harmonic Complexity, Void Depth */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            {/* Key / Scale */}
            <div className="bg-[#05070a] p-3 rounded-xl border border-[#1a2333]">
              <span className="text-[10px] font-mono text-slate-400 block mb-1">KEY & SCALE</span>
              <select
                value={keyScale}
                onChange={(e) => setKeyScale(e.target.value)}
                className="w-full bg-transparent text-amber-400 font-mono font-bold text-xs focus:outline-none"
              >
                <option value="F minor" className="bg-[#0c1017]">F minor</option>
                <option value="D minor" className="bg-[#0c1017]">D minor</option>
                <option value="A minor" className="bg-[#0c1017]">A minor</option>
                <option value="G minor" className="bg-[#0c1017]">G minor</option>
              </select>
            </div>

            {/* Bars */}
            <div className="bg-[#05070a] p-3 rounded-xl border border-[#1a2333]">
              <span className="text-[10px] font-mono text-slate-400 block mb-1">LENGTH (BARS)</span>
              <select
                value={bars}
                onChange={(e) => setBars(Number(e.target.value))}
                className="w-full bg-transparent text-cyan-400 font-mono font-bold text-xs focus:outline-none"
              >
                <option value={16} className="bg-[#0c1017]">16 Bars</option>
                <option value={32} className="bg-[#0c1017]">32 Bars</option>
                <option value={64} className="bg-[#0c1017]">64 Bars</option>
              </select>
            </div>

            {/* Harmonic Complexity */}
            <div className="bg-[#05070a] p-3 rounded-xl border border-[#1a2333]">
              <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-1">
                <span>HARMONICS</span>
                <span className="text-purple-400 font-bold">{(harmonicComplexity * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={harmonicComplexity}
                onChange={(e) => setHarmonicComplexity(parseFloat(e.target.value))}
                className="w-full accent-purple-400 cursor-pointer h-1 bg-slate-800 rounded-lg"
              />
            </div>

            {/* Void Depth */}
            <div className="bg-[#05070a] p-3 rounded-xl border border-[#1a2333]">
              <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-1">
                <span>VOID DEPTH</span>
                <span className="text-emerald-400 font-bold">{(voidDepth * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={voidDepth}
                onChange={(e) => setVoidDepth(parseFloat(e.target.value))}
                className="w-full accent-emerald-400 cursor-pointer h-1 bg-slate-800 rounded-lg"
              />
            </div>
          </div>

          {/* Trigger Button */}
          <button
            id="generate-neural-stems-btn"
            onClick={handleGenerate}
            disabled={isGenerating}
            className={`w-full py-3.5 rounded-xl font-mono font-bold text-sm tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg ${
              isGenerating
                ? 'bg-amber-950 text-amber-400 border border-amber-600/50 cursor-wait'
                : 'bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-400 hover:to-orange-500 text-black shadow-[0_0_25px_rgba(245,158,11,0.3)]'
            }`}
          >
            {isGenerating ? (
              <>
                <Cpu className="w-4 h-4 animate-spin text-amber-300" />
                CONDITIONING 3B TENSOR STREAM...
              </>
            ) : (
              <>
                <Zap className="w-4 h-4 fill-black" />
                GENERATE NEURAL AUDIO STEMS
              </>
            )}
          </button>
        </div>

        {/* Right Column: Generation Output & Telemetry (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Live Terminal Output */}
          <div className="bg-[#05070a] border border-[#1a2333] rounded-2xl p-4 shadow-xl space-y-2">
            <div className="flex items-center justify-between text-xs font-mono text-slate-400 border-b border-[#1a2333] pb-2">
              <span className="flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-amber-400" />
                HEARTCODEC TENSOR LOG
              </span>
              <span className="text-emerald-400 font-bold">12.5 Hz / 44.1 kHz</span>
            </div>

            <div className="h-44 overflow-y-auto font-mono text-[11px] space-y-1 scrollbar-thin scrollbar-thumb-slate-800 pr-1 text-slate-300">
              {terminalLogs.map((log, index) => (
                <div key={index} className="leading-relaxed">
                  <span className="text-slate-600 mr-1.5">&gt;</span>
                  {log}
                </div>
              ))}
            </div>
          </div>

          {/* Generated Stems Preview & Direct Timeline Injector */}
          {generationResult && (
            <div className="bg-[#0c1017] border border-amber-500/40 rounded-2xl p-4 shadow-xl space-y-3 animate-fade-in">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-amber-400 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  GENERATED STEM BLUEPRINT
                </span>
                <span className="text-[10px] font-mono bg-amber-950 text-amber-300 px-2 py-0.5 rounded border border-amber-800/40">
                  {generationResult.engine}
                </span>
              </div>

              {/* Stem list */}
              <div className="space-y-2">
                {generationResult.generatedStems?.map((stem, i) => (
                  <div key={i} className="bg-[#05070a] p-2.5 rounded-lg border border-[#1a2333] flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-white">{stem.name}</div>
                      <div className="text-[10px] text-slate-400">{stem.description}</div>
                    </div>
                    <span className="font-mono text-cyan-400 text-[10px] font-bold">
                      {(stem.confidence * 100).toFixed(0)}% MATCH
                    </span>
                  </div>
                ))}
              </div>

              {/* Action: Inject to Timeline */}
              <button
                id="inject-timeline-btn"
                onClick={handleInjectToTimeline}
                className="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-mono font-bold text-xs transition flex items-center justify-center gap-2 shadow-md"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                INJECT TO LIVE DAW TIMELINE
              </button>
            </div>
          )}
        </div>
      </div>

      {/* AI Co-Producer Live Consultation Section */}
      <div className="bg-[#0c1017] border border-[#1a2333] rounded-2xl p-5 shadow-xl space-y-3">
        <div className="flex items-center gap-2 border-b border-[#1a2333] pb-3">
          <Bot className="w-4 h-4 text-cyan-400" />
          <h3 className="font-bold text-xs text-white uppercase tracking-wider font-mono">
            AI CO-PRODUCER RESIDENT CONSULTANT // REAL-TIME MIX & ARRANGEMENT ADVICE
          </h3>
        </div>

        {/* Chat History */}
        <div className="h-36 overflow-y-auto space-y-2.5 font-mono text-xs p-2 bg-[#05070a] rounded-xl border border-[#1a2333] scrollbar-thin">
          {chatMessages.map((msg, i) => (
            <div
              key={i}
              className={`p-2.5 rounded-lg ${
                msg.sender === 'user'
                  ? 'bg-[#151c28] text-cyan-300 ml-8 border border-cyan-900/40'
                  : 'bg-[#0a0e17] text-slate-300 mr-8 border border-[#1a2333]'
              }`}
            >
              <div className="text-[9px] font-bold text-slate-500 uppercase mb-1">
                {msg.sender === 'user' ? 'YOU (PRODUCER)' : 'SYSTEM-AUDIO AI CO-PRODUCER'}
              </div>
              <p className="leading-relaxed">{msg.text}</p>
            </div>
          ))}
        </div>

        {/* Input Bar */}
        <div className="flex gap-2">
          <input
            type="text"
            value={chatQuestion}
            onChange={(e) => setChatQuestion(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAskCoProducer()}
            placeholder="Ask AI Co-Producer (e.g. 'How to build tension at bar 16 with granular void?')..."
            className="flex-1 bg-[#05070a] border border-[#1a2333] focus:border-cyan-500/60 rounded-xl px-4 py-2.5 text-xs text-white font-mono focus:outline-none"
          />
          <button
            onClick={handleAskCoProducer}
            disabled={isChatLoading}
            className="px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-mono font-bold text-xs transition flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            ASK
          </button>
        </div>
      </div>
    </div>
  );
};
