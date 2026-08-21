import React, { useEffect, useRef, useState } from 'react';
import { audioEngine } from '../audio/engine';
import { Activity, BarChart2, Radio } from 'lucide-react';

interface HeaderVisualizerProps {
  isPlaying: boolean;
  isEngineOnline: boolean;
  width?: number;
  height?: number;
}

export const HeaderVisualizer: React.FC<HeaderVisualizerProps> = ({
  isPlaying,
  isEngineOnline,
  width = 160,
  height = 32,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [visMode, setVisMode] = useState<'fft' | 'waveform'>('fft');
  const animFrameId = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let isRunning = true;
    const analyser = audioEngine.getAnalyserNode();

    const render = () => {
      if (!isRunning) return;

      const w = canvas.width;
      const h = canvas.height;

      // Dark futuristic slate background
      ctx.fillStyle = '#05070a';
      ctx.fillRect(0, 0, w, h);

      // Draw subtle grid lines
      ctx.strokeStyle = '#101622';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.stroke();

      const analyserNode = audioEngine.getAnalyserNode();

      if (analyserNode && (isPlaying || isEngineOnline)) {
        if (visMode === 'fft') {
          // FFT Frequency Spectrum Bars
          const bufferLength = analyserNode.frequencyBinCount;
          const dataArray = new Uint8Array(bufferLength);
          analyserNode.getByteFrequencyData(dataArray);

          const barCount = 28;
          const barWidth = (w - (barCount - 1)) / barCount;
          const step = Math.floor(bufferLength / (barCount * 2));

          for (let i = 0; i < barCount; i++) {
            const dataIndex = Math.min(bufferLength - 1, i * step);
            const value = dataArray[dataIndex] || 0;
            const barHeight = Math.max(2, (value / 255) * (h - 4));
            const x = i * (barWidth + 1);
            const y = h - barHeight - 2;

            // Cyberpunk color gradient
            const gradient = ctx.createLinearGradient(0, h, 0, 0);
            if (i < 8) {
              // Sub / Bass (Cyan / Blue)
              gradient.addColorStop(0, '#00f2fe');
              gradient.addColorStop(1, '#4facfe');
            } else if (i < 18) {
              // Mids (Purple / Violet)
              gradient.addColorStop(0, '#7928ca');
              gradient.addColorStop(1, '#b800ff');
            } else {
              // Highs (Amber / Rose)
              gradient.addColorStop(0, '#ff007a');
              gradient.addColorStop(1, '#00ff88');
            }

            ctx.fillStyle = gradient;
            ctx.shadowColor = i < 10 ? '#00f2fe' : '#b800ff';
            ctx.shadowBlur = isPlaying ? 4 : 0;
            ctx.fillRect(x, y, barWidth, barHeight);
            ctx.shadowBlur = 0; // Reset
          }
        } else {
          // Oscilloscope Time-Domain Waveform
          const bufferLength = analyserNode.fftSize;
          const dataArray = new Uint8Array(bufferLength);
          analyserNode.getByteTimeDomainData(dataArray);

          ctx.lineWidth = 1.5;
          ctx.strokeStyle = '#00f2fe';
          ctx.shadowColor = '#00f2fe';
          ctx.shadowBlur = isPlaying ? 6 : 1;
          ctx.beginPath();

          const sliceWidth = w / bufferLength;
          let x = 0;

          for (let i = 0; i < bufferLength; i++) {
            const v = dataArray[i] / 128.0;
            const y = (v * h) / 2;

            if (i === 0) {
              ctx.moveTo(x, y);
            } else {
              ctx.lineTo(x, y);
            }
            x += sliceWidth;
          }

          ctx.lineTo(w, h / 2);
          ctx.stroke();
          ctx.shadowBlur = 0;
        }
      } else {
        // Idle heartbeat pulse line
        const t = Date.now() * 0.003;
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, h / 2);
        for (let x = 0; x < w; x += 4) {
          const y = h / 2 + Math.sin(t + x * 0.05) * 1.5;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      animFrameId.current = requestAnimationFrame(render);
    };

    animFrameId.current = requestAnimationFrame(render);

    return () => {
      isRunning = false;
      if (animFrameId.current) {
        cancelAnimationFrame(animFrameId.current);
      }
    };
  }, [isPlaying, isEngineOnline, visMode, width, height]);

  const toggleMode = (e: React.MouseEvent) => {
    e.stopPropagation();
    setVisMode((prev) => (prev === 'fft' ? 'waveform' : 'fft'));
  };

  return (
    <div
      onClick={toggleMode}
      className="relative flex items-center bg-[#05070a] border border-[#1a2333] hover:border-cyan-500/50 rounded-lg p-1 cursor-pointer transition-all shadow-inner group"
      title={`Live Output Analyser (Click to switch to ${visMode === 'fft' ? 'Oscilloscope Waveform' : 'FFT Spectrum'})`}
    >
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="rounded bg-transparent block"
      />
      {/* Mode icon pill */}
      <div className="absolute top-1 right-1 opacity-40 group-hover:opacity-100 transition text-[9px] font-mono text-cyan-400 flex items-center gap-0.5 bg-black/60 px-1 rounded">
        {visMode === 'fft' ? <BarChart2 className="w-2.5 h-2.5" /> : <Activity className="w-2.5 h-2.5" />}
        <span className="uppercase text-[8px]">{visMode}</span>
      </div>
    </div>
  );
};
