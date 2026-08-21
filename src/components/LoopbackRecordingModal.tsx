import React, { useState, useEffect } from 'react';
import { loopbackRecorder } from '../audio/loopbackRecorder';
import { LoopbackRecordingClip } from '../types';
import { 
  Radio, 
  Circle, 
  Square, 
  Download, 
  Trash2, 
  Play, 
  Pause, 
  X, 
  HardDrive, 
  Sparkles,
  Volume2
} from 'lucide-react';

interface LoopbackRecordingModalProps {
  isOpen: boolean;
  onClose: () => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
}

export const LoopbackRecordingModal: React.FC<LoopbackRecordingModalProps> = ({
  isOpen,
  onClose,
  isPlaying,
  onTogglePlay,
}) => {
  const [status, setStatus] = useState(loopbackRecorder.getStatus());
  const [clips, setClips] = useState<LoopbackRecordingClip[]>(loopbackRecorder.recordedClips);
  const [activePlaybackId, setActivePlaybackId] = useState<string | null>(null);

  useEffect(() => {
    const unsub = loopbackRecorder.subscribe(() => {
      setStatus(loopbackRecorder.getStatus());
      setClips([...loopbackRecorder.recordedClips]);
    });
    return unsub;
  }, []);

  if (!isOpen) return null;

  const handleToggleRecord = async () => {
    if (status.isRecording) {
      await loopbackRecorder.stop();
    } else {
      if (!isPlaying) {
        onTogglePlay(); // Start playback automatically when user begins loopback recording
      }
      await loopbackRecorder.start();
    }
  };

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    const ms = Math.floor((sec % 1) * 10);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${ms}`;
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#0c1017] border border-[#1a2333] w-full max-w-2xl rounded-2xl p-6 shadow-2xl space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#1a2333] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/40 flex items-center justify-center">
              <Radio className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-wide flex items-center gap-2">
                INTERNAL AUDIO // LOOPBACK RECORDER
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-rose-950 text-rose-300 border border-rose-600/40">
                  DIRECT DSP BUS TAP
                </span>
              </h2>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                Zero room noise • Captures digital master stream directly from Web Audio engine
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white bg-slate-900 border border-slate-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Recording Control Card */}
        <div className="bg-[#05070a] border border-[#1a2333] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-inner">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span
                className={`w-3 h-3 rounded-full ${
                  status.isRecording ? 'bg-rose-500 animate-ping' : 'bg-slate-600'
                }`}
              />
              <span className="text-xs font-mono font-bold text-slate-300 uppercase">
                {status.isRecording ? 'RECORDING LIVE INTERNAL AUDIO' : 'RECORDER STANDBY'}
              </span>
            </div>
            <div className="text-2xl font-mono font-black text-white tracking-wider">
              {formatDuration(status.durationSec)}
            </div>
            <div className="text-[10px] font-mono text-slate-500">
              Format: {status.currentMimeType} • 320 kbps Studio Quality
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleToggleRecord}
              className={`px-5 py-3 rounded-xl font-mono font-bold text-xs transition-all flex items-center gap-2 shadow-lg ${
                status.isRecording
                  ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-[0_0_20px_rgba(244,63,94,0.4)] animate-pulse'
                  : 'bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-black shadow-md'
              }`}
            >
              {status.isRecording ? (
                <>
                  <Square className="w-4 h-4 fill-white" />
                  STOP & SAVE CAPTURE
                </>
              ) : (
                <>
                  <Circle className="w-4 h-4 fill-black" />
                  START LOOPBACK RECORDING
                </>
              )}
            </button>
          </div>
        </div>

        {/* Recorded Clips Library */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <HardDrive className="w-3.5 h-3.5 text-cyan-400" />
              RECORDED INTERNAL CLIPS ({clips.length})
            </h3>
            {clips.length > 0 && (
              <button
                onClick={() => loopbackRecorder.clearAllClips()}
                className="text-[10px] font-mono text-rose-400 hover:text-rose-300 transition flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" />
                Clear All
              </button>
            )}
          </div>

          {clips.length === 0 ? (
            <div className="p-8 text-center bg-[#05070a] border border-[#1a2333] rounded-xl text-slate-500 text-xs font-mono">
              No internal recordings captured yet. Click &quot;Start Loopback Recording&quot; to capture your live arrangement with zero background noise.
            </div>
          ) : (
            <div className="max-h-56 overflow-y-auto space-y-2 pr-1 scrollbar-thin">
              {clips.map((clip) => (
                <div
                  key={clip.id}
                  className="bg-[#05070a] border border-[#1a2333] hover:border-slate-700 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 transition"
                >
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold text-white font-mono flex items-center gap-2">
                      <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
                      {clip.title}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400">
                      Duration: {clip.durationSec.toFixed(1)}s • Size: {clip.fileSizeKb} KB • {new Date(clip.timestamp).toLocaleTimeString()}
                    </div>
                    <div className="pt-1">
                      <audio controls src={clip.url} className="h-7 w-64 accent-cyan-400" />
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => loopbackRecorder.downloadClip(clip)}
                      className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-mono font-bold text-xs transition flex items-center gap-1.5 shadow-sm"
                    >
                      <Download className="w-3.5 h-3.5" />
                      DOWNLOAD
                    </button>
                    <button
                      onClick={() => loopbackRecorder.deleteClip(clip.id)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/40 border border-[#1a2333] transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer info note */}
        <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-[11px] font-mono text-slate-400 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            <strong>Audio Engineering Note:</strong> Internal Loopback routing bypasses microphones and hardware line noise, ensuring 100% bit-exact digital render of all synthesizer voices and filters.
          </span>
        </div>
      </div>
    </div>
  );
};
