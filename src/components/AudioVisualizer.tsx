/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Next-Gen Canvas-Based Real-Time Audio Spectrum Visualizer & Mastering HUD
 * Features:
 * - 6 High-Performance Rendering Modes: Hyper-Spectrum 3D, Liquid Oscilloscope, Radial Vortex,
 *   Spectrogram Waterfall Heatmap, 31-Band Octave EQ, and Hybrid Neon.
 * - Dynamic Theme Engine with 6 Color Palettes (Cyber Acid, Solar Flare, Emerald Matrix, Deep Nebula,
 *   Midnight Monochrome, and Dynamic Track Synced).
 * - Real-Time Audio Metrics (Peak Frequency, RMS dBFS, Sub Energy, Air Energy, Crest Factor).
 * - Interactive Frequency Probe (Cursor frequency & dB readout), Retina DPI scaling, Peak Gravity Physics.
 */

import React, { useEffect, useRef, useState, useMemo } from 'react';
import { audioEngine } from '../audio/engine';
import { StemTrack } from '../types';
import {
  Activity,
  Sliders,
  Maximize2,
  Minimize2,
  Sparkles,
  Zap,
  Radio,
  Layers,
  Palette,
  Eye,
  BarChart2,
  Disc3,
  Flame,
  Volume2
} from 'lucide-react';

export type VisualizerMode =
  | 'spectrum-3d'
  | 'oscilloscope'
  | 'radial-vortex'
  | 'spectrogram'
  | 'octave-eq'
  | 'hybrid';

export type VisualizerTheme =
  | 'cyber-acid'
  | 'solar-flare'
  | 'emerald-matrix'
  | 'deep-nebula'
  | 'midnight-mono'
  | 'track-sync';

interface ThemePalette {
  id: VisualizerTheme;
  name: string;
  gradientTop: string;
  gradientMid: string;
  gradientBottom: string;
  peakColor: string;
  glowColor: string;
  waveformColor: string;
  gridColor: string;
  particleColor: string;
  badgeClass: string;
}

export const THEME_PALETTES: Record<VisualizerTheme, ThemePalette> = {
  'cyber-acid': {
    id: 'cyber-acid',
    name: 'Cyber Acid',
    gradientTop: '#bd00ff',
    gradientMid: '#00f2fe',
    gradientBottom: '#0055ff22',
    peakColor: '#39ff14',
    glowColor: '#00f2fe',
    waveformColor: '#39ff14',
    gridColor: '#0c1524',
    particleColor: '#00f2fe',
    badgeClass: 'text-cyan-400 border-cyan-500/40 bg-cyan-950/80',
  },
  'solar-flare': {
    id: 'solar-flare',
    name: 'Solar Flare',
    gradientTop: '#ff0055',
    gradientMid: '#ff9900',
    gradientBottom: '#ff550022',
    peakColor: '#ffee55',
    glowColor: '#ff7700',
    waveformColor: '#ffaa00',
    gridColor: '#24100c',
    particleColor: '#ffdd00',
    badgeClass: 'text-amber-400 border-amber-500/40 bg-amber-950/80',
  },
  'emerald-matrix': {
    id: 'emerald-matrix',
    name: 'Emerald Matrix',
    gradientTop: '#00ff88',
    gradientMid: '#10b981',
    gradientBottom: '#064e3b22',
    peakColor: '#a3e635',
    glowColor: '#00ff88',
    waveformColor: '#00ff88',
    gridColor: '#081c14',
    particleColor: '#10b981',
    badgeClass: 'text-emerald-400 border-emerald-500/40 bg-emerald-950/80',
  },
  'deep-nebula': {
    id: 'deep-nebula',
    name: 'Deep Nebula',
    gradientTop: '#f43f5e',
    gradientMid: '#a855f7',
    gradientBottom: '#3b82f622',
    peakColor: '#38bdf8',
    glowColor: '#a855f7',
    waveformColor: '#ec4899',
    gridColor: '#1a0d2e',
    particleColor: '#c084fc',
    badgeClass: 'text-purple-400 border-purple-500/40 bg-purple-950/80',
  },
  'midnight-mono': {
    id: 'midnight-mono',
    name: 'Midnight Mono',
    gradientTop: '#ffffff',
    gradientMid: '#94a3b8',
    gradientBottom: '#33415522',
    peakColor: '#67e8f9',
    glowColor: '#e2e8f0',
    waveformColor: '#f8fafc',
    gridColor: '#0f172a',
    particleColor: '#ffffff',
    badgeClass: 'text-slate-300 border-slate-600/40 bg-slate-900',
  },
  'track-sync': {
    id: 'track-sync',
    name: 'Track Dynamic Sync',
    gradientTop: '#00f2fe',
    gradientMid: '#8b5cf6',
    gradientBottom: '#1e1b4b22',
    peakColor: '#f59e0b',
    glowColor: '#06b6d4',
    waveformColor: '#3b82f6',
    gridColor: '#090d16',
    particleColor: '#38bdf8',
    badgeClass: 'text-rose-400 border-rose-500/40 bg-rose-950/80',
  },
};

// 31 standard 1/3-octave ISO frequencies (Hz)
const ISO_OCTAVE_FREQUENCIES = [
  20, 25, 31.5, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630,
  800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000, 10000,
  12500, 16000, 20000,
];

interface AudioVisualizerProps {
  isPlaying: boolean;
  activeTrack?: StemTrack;
  bpm?: number;
  initialMode?: VisualizerMode;
  initialTheme?: VisualizerTheme;
  className?: string;
  defaultHeight?: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
}

export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({
  isPlaying,
  activeTrack,
  bpm = 138,
  initialMode = 'spectrum-3d',
  initialTheme = 'cyber-acid',
  className = '',
  defaultHeight = 160,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Component UI State
  const [mode, setMode] = useState<VisualizerMode>(initialMode);
  const [theme, setTheme] = useState<VisualizerTheme>(initialTheme);
  const [fftSize, setFftSize] = useState<number>(512);
  const [smoothing, setSmoothing] = useState<number>(0.85);
  const [gainBoostDb, setGainBoostDb] = useState<number>(6); // 0, +6, +12, +18 dB
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [showProbe, setShowProbe] = useState<boolean>(true);
  const [probeInfo, setProbeInfo] = useState<{ hz: number; db: number; x: number; y: number } | null>(null);

  // Audio Telemetry Metrics State
  const [metrics, setMetrics] = useState({
    peakHz: 138,
    rmsDb: -18.4,
    subEnergy: 64,
    midEnergy: 48,
    airEnergy: 32,
    crestFactor: 8.2,
  });

  // State persistence for peak decay & spectrogram waterfall history
  const peakHoldRef = useRef<Float32Array>(new Float32Array(128));
  const peakDecaySpeedRef = useRef<Float32Array>(new Float32Array(128));
  const spectrogramHistoryRef = useRef<ImageData[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const vortexAngleRef = useRef<number>(0);

  // Active theme calculation (handles track-sync)
  const currentPalette = useMemo(() => {
    if (theme === 'track-sync' && activeTrack) {
      const color = activeTrack.color || '#00f2fe';
      return {
        id: 'track-sync' as VisualizerTheme,
        name: `Track: ${activeTrack.name}`,
        gradientTop: color,
        gradientMid: '#bd00ff',
        gradientBottom: `${color}22`,
        peakColor: '#ffffff',
        glowColor: color,
        waveformColor: color,
        gridColor: '#090d16',
        particleColor: color,
        badgeClass: 'text-cyan-300 border-cyan-500/40 bg-cyan-950/80',
      };
    }
    return THEME_PALETTES[theme] || THEME_PALETTES['cyber-acid'];
  }, [theme, activeTrack]);

  // Update engine FFT settings when controls change
  useEffect(() => {
    audioEngine.setFftSize(fftSize);
    audioEngine.setSmoothing(smoothing);
  }, [fftSize, smoothing]);

  // Handle Canvas Resizing & DPI
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const rect = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const h = isExpanded ? 320 : defaultHeight;

      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${h}px`;
    };

    handleResize();
    const observer = new ResizeObserver(handleResize);
    if (containerRef.current) observer.observe(containerRef.current);

    window.addEventListener('resize', handleResize);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, [isExpanded, defaultHeight]);

  // Mouse Move on Canvas for Frequency Probe
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!showProbe || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const width = rect.width;
    const height = rect.height;

    // Logarithmic frequency calculation: 20Hz to 20000Hz
    const minFreq = 20;
    const maxFreq = 20000;
    const normX = Math.max(0, Math.min(1, x / width));
    const hz = Math.round(minFreq * Math.pow(maxFreq / minFreq, normX));

    // Linear dB calculation: 0 dB at top to -72 dB at bottom
    const normY = Math.max(0, Math.min(1, y / height));
    const db = Math.round((1 - normY) * 72 - 72);

    setProbeInfo({ hz, db, x, y });
  };

  const handleMouseLeave = () => {
    setProbeInfo(null);
  };

  // Main Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const freqData = new Uint8Array(fftSize / 2);
    const timeData = new Uint8Array(fftSize / 2);

    let lastMetricsUpdateTime = 0;

    const render = (timestamp: number) => {
      animFrameRef.current = requestAnimationFrame(render);

      const dpr = window.devicePixelRatio || 1;
      const w = canvas.width;
      const h = canvas.height;

      // Clear Canvas
      ctx.clearRect(0, 0, w, h);

      // Get real-time audio FFT data
      audioEngine.getAnalyserData(freqData);
      audioEngine.getWaveformData(timeData);

      // Apply Gain Boost Multiplier (e.g. +6dB = x2, +12dB = x4)
      const gainMultiplier = Math.pow(10, gainBoostDb / 20);

      // Background Grid & Coordinate Axis
      ctx.save();
      ctx.strokeStyle = currentPalette.gridColor;
      ctx.lineWidth = 1 * dpr;

      // Vertical frequency grid divisions (50Hz, 100Hz, 250Hz, 1kHz, 5kHz, 10kHz, 20kHz)
      const gridFrequencies = [50, 100, 250, 500, 1000, 2500, 5000, 10000, 20000];
      const minF = 20;
      const maxF = 20000;

      gridFrequencies.forEach((freq) => {
        const norm = Math.log10(freq / minF) / Math.log10(maxF / minF);
        const gx = norm * w;
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();

        // Frequency Label
        ctx.fillStyle = '#334155';
        ctx.font = `${9 * dpr}px JetBrains Mono, monospace`;
        ctx.fillText(freq >= 1000 ? `${freq / 1000}k` : `${freq}`, gx + 4 * dpr, h - 6 * dpr);
      });

      // Horizontal dB Grid Lines (0dB, -12dB, -24dB, -36dB, -48dB, -60dB)
      const dbSteps = [0, -12, -24, -36, -48, -60];
      dbSteps.forEach((db, idx) => {
        const gy = (idx / (dbSteps.length - 1)) * (h * 0.85);
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();

        ctx.fillStyle = '#334155';
        ctx.font = `${8 * dpr}px JetBrains Mono, monospace`;
        ctx.fillText(`${db}dB`, 4 * dpr, gy + 10 * dpr);
      });
      ctx.restore();

      // ==========================================
      // MODE 1: HYPER-SPECTRUM 3D NEON BARS
      // ==========================================
      if (mode === 'spectrum-3d' || mode === 'hybrid') {
        const barCount = mode === 'hybrid' ? 48 : 64;
        const barWidth = (w / barCount) * 0.82;
        const barSpacing = (w / barCount) * 0.18;

        for (let i = 0; i < barCount; i++) {
          // Logarithmic bin sampling
          const binIndex = Math.min(
            freqData.length - 1,
            Math.floor(Math.pow(i / barCount, 1.6) * freqData.length)
          );

          let rawVal = freqData[binIndex] || 0;
          if (!isPlaying) {
            // Idle breathing ambient wave
            rawVal = Math.max(0, Math.sin(timestamp * 0.002 + i * 0.18) * 14 + 16);
          }

          const boostedVal = Math.min(255, rawVal * gainMultiplier);
          const barHeight = (boostedVal / 255) * (h * 0.80);
          const x = i * (barWidth + barSpacing) + barSpacing / 2;
          const y = h - barHeight;

          // Peak Hold Calculation with gravity decay physics
          if (boostedVal >= peakHoldRef.current[i]) {
            peakHoldRef.current[i] = boostedVal;
            peakDecaySpeedRef.current[i] = 0.5;
          } else {
            peakDecaySpeedRef.current[i] += 0.25; // gravity acceleration
            peakHoldRef.current[i] = Math.max(0, peakHoldRef.current[i] - peakDecaySpeedRef.current[i]);
          }
          const peakY = h - (peakHoldRef.current[i] / 255) * (h * 0.80);

          // Bar Linear Gradient
          const grad = ctx.createLinearGradient(0, h, 0, y);
          grad.addColorStop(0, currentPalette.gradientBottom);
          grad.addColorStop(0.5, currentPalette.gradientMid);
          grad.addColorStop(1, currentPalette.gradientTop);

          ctx.fillStyle = grad;
          ctx.fillRect(x, y, barWidth, barHeight);

          // Top Neon Cap
          ctx.fillStyle = currentPalette.gradientTop;
          ctx.shadowColor = currentPalette.glowColor;
          ctx.shadowBlur = 8 * dpr;
          ctx.fillRect(x, y, barWidth, 2 * dpr);

          // Floating Peak Marker
          ctx.fillStyle = currentPalette.peakColor;
          ctx.shadowColor = currentPalette.peakColor;
          ctx.shadowBlur = 10 * dpr;
          ctx.fillRect(x, Math.max(2 * dpr, peakY - 3 * dpr), barWidth, 2 * dpr);

          ctx.shadowBlur = 0; // Reset blur for performance
        }
      }

      // ==========================================
      // MODE 2: LIQUID GLOW OSCILLOSCOPE
      // ==========================================
      if (mode === 'oscilloscope' || mode === 'hybrid') {
        const sliceCount = 128;
        const sliceWidth = w / sliceCount;

        ctx.save();
        ctx.lineWidth = (mode === 'hybrid' ? 2 : 2.5) * dpr;
        ctx.strokeStyle = currentPalette.waveformColor;
        ctx.shadowColor = currentPalette.glowColor;
        ctx.shadowBlur = (isPlaying ? 14 : 4) * dpr;

        ctx.beginPath();
        let x = 0;
        for (let i = 0; i < sliceCount; i++) {
          let v = isPlaying ? timeData[i * 2] / 128.0 : 1.0 + Math.sin(timestamp * 0.004 + i * 0.12) * 0.08;
          const y = (v * (h * 0.5));

          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            // Smooth bezier interpolation
            const prevX = (i - 1) * sliceWidth;
            const prevV = isPlaying ? timeData[(i - 1) * 2] / 128.0 : 1.0 + Math.sin(timestamp * 0.004 + (i - 1) * 0.12) * 0.08;
            const prevY = prevV * (h * 0.5);
            const midX = (prevX + x) / 2;
            ctx.quadraticCurveTo(prevX, prevY, midX, (prevY + y) / 2);
          }
          x += sliceWidth;
        }

        ctx.lineTo(w, h / 2);
        ctx.stroke();
        ctx.restore();
      }

      // ==========================================
      // MODE 3: CIRCULAR RADIAL VORTEX
      // ==========================================
      if (mode === 'radial-vortex') {
        const centerX = w / 2;
        const centerY = h / 2;
        const baseRadius = Math.min(centerX, centerY) * 0.38;
        vortexAngleRef.current += 0.008;

        const bins = 64;
        const angleStep = (Math.PI * 2) / bins;

        // Center Bass-Pumping Core
        const subBassPower = (freqData[2] || 20) / 255;
        const centerRadius = baseRadius * (0.65 + subBassPower * 0.35);

        ctx.save();
        ctx.beginPath();
        ctx.arc(centerX, centerY, centerRadius, 0, Math.PI * 2);
        ctx.fillStyle = currentPalette.gradientBottom;
        ctx.strokeStyle = currentPalette.glowColor;
        ctx.lineWidth = 2 * dpr;
        ctx.shadowColor = currentPalette.glowColor;
        ctx.shadowBlur = (subBassPower * 20 + 6) * dpr;
        ctx.fill();
        ctx.stroke();

        // 360-Degree Radial Spikes
        for (let i = 0; i < bins; i++) {
          const angle = i * angleStep + vortexAngleRef.current;
          const val = (freqData[i * 2] || 0) * gainMultiplier;
          const spikeLen = (val / 255) * (baseRadius * 1.2);

          const x1 = centerX + Math.cos(angle) * baseRadius;
          const y1 = centerY + Math.sin(angle) * baseRadius;
          const x2 = centerX + Math.cos(angle) * (baseRadius + spikeLen);
          const y2 = centerY + Math.sin(angle) * (baseRadius + spikeLen);

          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.strokeStyle = i % 2 === 0 ? currentPalette.gradientTop : currentPalette.gradientMid;
          ctx.lineWidth = (3.5 * dpr);
          ctx.stroke();

          // Outer glowing spark on peaks
          if (spikeLen > baseRadius * 0.5) {
            ctx.fillStyle = currentPalette.peakColor;
            ctx.beginPath();
            ctx.arc(x2, y2, 2 * dpr, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      // ==========================================
      // MODE 4: SPECTROGRAM WATERFALL HEATMAP
      // ==========================================
      if (mode === 'spectrogram') {
        const binCount = 96;
        const colWidth = w / binCount;
        const historySliceHeight = 3 * dpr;

        // Shift existing canvas upwards
        ctx.drawImage(canvas, 0, 0, w, h - historySliceHeight, 0, historySliceHeight, w, h - historySliceHeight);

        // Draw new slice at the very top
        for (let i = 0; i < binCount; i++) {
          const binIndex = Math.floor(Math.pow(i / binCount, 1.5) * (freqData.length - 1));
          const val = Math.min(255, (freqData[binIndex] || 0) * gainMultiplier);
          const normalized = val / 255;

          // Heatmap thermal gradient: Black -> Deep Blue -> Purple -> Cyan -> Yellow -> White
          let r = 0, g = 0, b = 0;
          if (normalized < 0.25) {
            b = Math.floor(normalized * 4 * 255);
          } else if (normalized < 0.5) {
            r = Math.floor((normalized - 0.25) * 4 * 200);
            b = 255;
          } else if (normalized < 0.75) {
            r = 255;
            g = Math.floor((normalized - 0.5) * 4 * 200);
            b = Math.floor((1 - (normalized - 0.5) * 4) * 255);
          } else {
            r = 255;
            g = 255;
            b = Math.floor((normalized - 0.75) * 4 * 255);
          }

          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.fillRect(i * colWidth, 0, colWidth + 1, historySliceHeight);
        }
      }

      // ==========================================
      // MODE 5: 31-BAND 1/3-OCTAVE ISO EQ
      // ==========================================
      if (mode === 'octave-eq') {
        const bandCount = ISO_OCTAVE_FREQUENCIES.length;
        const bandWidth = (w / bandCount) * 0.76;
        const bandGap = (w / bandCount) * 0.24;

        for (let i = 0; i < bandCount; i++) {
          const freq = ISO_OCTAVE_FREQUENCIES[i];
          // Map frequency to FFT bin
          const sampleRate = audioEngine.getAudioContext()?.sampleRate || 44100;
          const bin = Math.round((freq / (sampleRate / 2)) * freqData.length);
          const val = Math.min(255, (freqData[Math.min(bin, freqData.length - 1)] || 0) * gainMultiplier);
          const barHeight = (val / 255) * (h * 0.75);
          const x = i * (bandWidth + bandGap) + bandGap / 2;
          const y = h - barHeight;

          // Segmented LED Blocks
          const segmentHeight = 4 * dpr;
          const segmentGap = 1.5 * dpr;
          const numSegments = Math.floor(barHeight / (segmentHeight + segmentGap));

          for (let s = 0; s < numSegments; s++) {
            const segY = h - (s + 1) * (segmentHeight + segmentGap);
            const ratio = s / (h / (segmentHeight + segmentGap));

            if (ratio > 0.8) ctx.fillStyle = '#ef4444'; // Red peak
            else if (ratio > 0.6) ctx.fillStyle = '#f59e0b'; // Amber
            else ctx.fillStyle = currentPalette.gradientTop; // Theme

            ctx.fillRect(x, segY, bandWidth, segmentHeight);
          }

          // Band Frequency Label
          ctx.fillStyle = '#64748b';
          ctx.font = `${7.5 * dpr}px JetBrains Mono, monospace`;
          const label = freq >= 1000 ? `${freq / 1000}k` : `${freq}`;
          ctx.fillText(label, x - 1 * dpr, h - 2 * dpr);
        }
      }

      // Compute Real-time Audio Metrics (every 100ms)
      if (timestamp - lastMetricsUpdateTime > 100) {
        lastMetricsUpdateTime = timestamp;

        let maxBin = 0;
        let maxVal = 0;
        let sumSquares = 0;
        let subSum = 0;
        let midSum = 0;
        let airSum = 0;

        for (let i = 0; i < freqData.length; i++) {
          const v = freqData[i];
          if (v > maxVal) {
            maxVal = v;
            maxBin = i;
          }
          if (i >= 1 && i <= 4) subSum += v; // ~20-80 Hz
          if (i >= 10 && i <= 40) midSum += v; // ~500-2000 Hz
          if (i >= 80) airSum += v; // ~8000+ Hz
        }

        for (let i = 0; i < timeData.length; i++) {
          const norm = (timeData[i] - 128) / 128.0;
          sumSquares += norm * norm;
        }

        const rms = Math.sqrt(sumSquares / timeData.length);
        const rmsDbVal = rms > 0 ? 20 * Math.log10(rms) : -72;
        const peakFreqHz = Math.round((maxBin * (44100 / 2)) / freqData.length) || 138;

        setMetrics({
          peakHz: peakFreqHz,
          rmsDb: parseFloat(rmsDbVal.toFixed(1)),
          subEnergy: Math.min(100, Math.round((subSum / (4 * 255)) * 100)),
          midEnergy: Math.min(100, Math.round((midSum / (30 * 255)) * 100)),
          airEnergy: Math.min(100, Math.round((airSum / (40 * 255)) * 100)),
          crestFactor: parseFloat((Math.max(1, (maxVal / 255) / (rms + 0.01))).toFixed(1)),
        });
      }
    };

    render(performance.now());

    return () => {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [mode, currentPalette, gainBoostDb, fftSize, isPlaying]);

  return (
    <div
      ref={containerRef}
      className={`bg-[#05070a] border border-[#1a2333] rounded-2xl overflow-hidden shadow-2xl transition-all relative ${className}`}
    >
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 px-4 bg-[#0a0e17] border-b border-[#1a2333]">
        {/* Left: Mode Title & Real-time Live Status */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-cyan-950/80 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
            <Activity className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-mono font-bold text-white tracking-wider">
                CANVAS DSP SPECTRUM & MASTERING HUD
              </h3>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${currentPalette.badgeClass}`}>
                {currentPalette.name.toUpperCase()}
              </span>
              {isPlaying && (
                <span className="flex items-center gap-1 text-[10px] font-mono text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded-full border border-emerald-700/50 animate-pulse">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  REAL-TIME 60 FPS
                </span>
              )}
            </div>
            <p className="text-[11px] font-mono text-slate-400">
              512-Point FFT // Logarithmic Bark Scale // Sub-Sample Peak Physics
            </p>
          </div>
        </div>

        {/* Center: 6 Visualizer Modes */}
        <div className="flex items-center bg-[#05070a] p-1 rounded-xl border border-[#1a2333] gap-1 overflow-x-auto">
          {[
            { id: 'spectrum-3d', label: '3D SPECTRUM', icon: <BarChart2 className="w-3.5 h-3.5" /> },
            { id: 'oscilloscope', label: 'OSCILLOSCOPE', icon: <Activity className="w-3.5 h-3.5" /> },
            { id: 'radial-vortex', label: 'RADIAL VORTEX', icon: <Disc3 className="w-3.5 h-3.5" /> },
            { id: 'spectrogram', label: 'WATERFALL', icon: <Flame className="w-3.5 h-3.5" /> },
            { id: 'octave-eq', label: '31-BAND EQ', icon: <Sliders className="w-3.5 h-3.5" /> },
            { id: 'hybrid', label: 'HYBRID NEON', icon: <Sparkles className="w-3.5 h-3.5" /> },
          ].map((m) => (
            <button
              key={m.id}
              onClick={() => setMode(m.id as VisualizerMode)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition whitespace-nowrap ${
                mode === m.id
                  ? 'bg-cyan-500 text-black shadow-md shadow-cyan-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              {m.icon}
              {m.label}
            </button>
          ))}
        </div>

        {/* Right: Theme Selector, Boost, & Expand Toggle */}
        <div className="flex items-center gap-2">
          {/* Theme Dropdown */}
          <div className="flex items-center gap-1.5 bg-[#05070a] p-1 px-2 rounded-lg border border-[#1a2333]">
            <Palette className="w-3.5 h-3.5 text-purple-400" />
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value as VisualizerTheme)}
              className="bg-transparent text-xs font-mono text-slate-200 outline-none cursor-pointer"
            >
              <option value="cyber-acid" className="bg-[#0c1017] text-cyan-300">Theme: Cyber Acid</option>
              <option value="solar-flare" className="bg-[#0c1017] text-amber-300">Theme: Solar Flare</option>
              <option value="emerald-matrix" className="bg-[#0c1017] text-emerald-300">Theme: Emerald Matrix</option>
              <option value="deep-nebula" className="bg-[#0c1017] text-purple-300">Theme: Deep Nebula</option>
              <option value="midnight-mono" className="bg-[#0c1017] text-slate-200">Theme: Midnight Mono</option>
              <option value="track-sync" className="bg-[#0c1017] text-rose-300">Theme: Active Track Sync</option>
            </select>
          </div>

          {/* Gain Boost */}
          <div className="flex items-center gap-1 bg-[#05070a] p-1 rounded-lg border border-[#1a2333]">
            <span className="text-[10px] font-mono text-slate-500 pl-1">BOOST:</span>
            {[0, 6, 12].map((boost) => (
              <button
                key={boost}
                onClick={() => setGainBoostDb(boost)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold transition ${
                  gainBoostDb === boost
                    ? 'bg-slate-700 text-cyan-300'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                +{boost}dB
              </button>
            ))}
          </div>

          {/* Expand Toggle */}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1.5 rounded-lg bg-[#05070a] border border-[#1a2333] text-slate-400 hover:text-white transition"
            title={isExpanded ? 'Collapse Height' : 'Expand Height'}
          >
            {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Canvas Visualizer Display */}
      <div className="relative w-full overflow-hidden bg-[#040609] select-none">
        <canvas
          ref={canvasRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="w-full cursor-crosshair block"
          style={{ height: isExpanded ? '320px' : `${defaultHeight}px` }}
        />

        {/* Real-Time Interactive Cursor Frequency Probe */}
        {probeInfo && (
          <div
            className="absolute pointer-events-none bg-[#0c1017]/95 border border-cyan-400/80 px-2 py-1 rounded-md text-[10px] font-mono text-cyan-300 shadow-xl backdrop-blur-sm -translate-y-8 -translate-x-1/2 z-20 flex items-center gap-1.5"
            style={{ left: `${probeInfo.x}px`, top: `${probeInfo.y}px` }}
          >
            <span className="font-bold text-white">{probeInfo.hz >= 1000 ? `${(probeInfo.hz / 1000).toFixed(1)} kHz` : `${probeInfo.hz} Hz`}</span>
            <span className="text-slate-500">|</span>
            <span className="text-rose-400 font-bold">{probeInfo.db} dBFS</span>
          </div>
        )}
      </div>

      {/* Real-Time Telemetry Metrics Footer */}
      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 p-2.5 px-4 bg-[#070a0f] border-t border-[#1a2333] text-xs font-mono">
        <div className="flex items-center justify-between bg-[#0c1017] p-2 rounded-lg border border-[#1a2333]">
          <span className="text-slate-500 text-[10px]">DOMINANT PEAK</span>
          <span className="text-cyan-400 font-bold">{metrics.peakHz >= 1000 ? `${(metrics.peakHz / 1000).toFixed(1)} kHz` : `${metrics.peakHz} Hz`}</span>
        </div>

        <div className="flex items-center justify-between bg-[#0c1017] p-2 rounded-lg border border-[#1a2333]">
          <span className="text-slate-500 text-[10px]">RMS LEVEL</span>
          <span className="text-emerald-400 font-bold">{metrics.rmsDb} dB</span>
        </div>

        <div className="flex items-center justify-between bg-[#0c1017] p-2 rounded-lg border border-[#1a2333]">
          <span className="text-slate-500 text-[10px]">SUB (20-80Hz)</span>
          <div className="flex items-center gap-1.5">
            <div className="w-12 h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-rose-500" style={{ width: `${metrics.subEnergy}%` }} />
            </div>
            <span className="text-rose-400 font-bold">{metrics.subEnergy}%</span>
          </div>
        </div>

        <div className="flex items-center justify-between bg-[#0c1017] p-2 rounded-lg border border-[#1a2333]">
          <span className="text-slate-500 text-[10px]">MID (1-4kHz)</span>
          <div className="flex items-center gap-1.5">
            <div className="w-12 h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-amber-400" style={{ width: `${metrics.midEnergy}%` }} />
            </div>
            <span className="text-amber-400 font-bold">{metrics.midEnergy}%</span>
          </div>
        </div>

        <div className="flex items-center justify-between bg-[#0c1017] p-2 rounded-lg border border-[#1a2333]">
          <span className="text-slate-500 text-[10px]">AIR (8-20kHz)</span>
          <div className="flex items-center gap-1.5">
            <div className="w-12 h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-cyan-400" style={{ width: `${metrics.airEnergy}%` }} />
            </div>
            <span className="text-cyan-400 font-bold">{metrics.airEnergy}%</span>
          </div>
        </div>

        <div className="flex items-center justify-between bg-[#0c1017] p-2 rounded-lg border border-[#1a2333]">
          <span className="text-slate-500 text-[10px]">CREST FACTOR</span>
          <span className="text-purple-400 font-bold">{metrics.crestFactor} : 1</span>
        </div>
      </div>
    </div>
  );
};
