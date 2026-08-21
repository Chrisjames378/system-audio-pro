// System-Audio Pro Web Audio Engine
// Real-time multi-track synthesis, 32-bar step sequencer, master DSP bus, & telemetry

import { StemTrack, ModulationRoute, ModulationSource, GranularSettings } from '../types';
import { wasmBridge } from './wasmBridge';
import { webMidiManager } from './midiManager';

export class SystemAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private masterLimiter: DynamicsCompressorNode | null = null;
  private analyser: AnalyserNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;

  // Track specific nodes
  private trackGains: Map<string, GainNode> = new Map();
  private trackPanners: Map<string, StereoPannerNode> = new Map();
  private trackFilters: Map<string, BiquadFilterNode> = new Map();

  // Transport & Clock
  public isPlaying: boolean = false;
  public bpm: number = 138;
  public tempoAutomation: number[] | null = null; // 32-step tempo curve in BPM
  public tempoAutomationEnabled: boolean = false;
  public currentStep: number = 0; // 0 - 31
  public currentBar: number = 1; // 1 - 32
  public loopEnabled: boolean = true;
  private timerId: number | null = null;
  private nextStepTime: number = 0;
  private lookaheadMs: number = 25;
  private scheduleAheadSec: number = 0.1;

  // Listeners
  public onStepChange: ((step: number, bar: number, currentBpm?: number) => void) | null = null;
  public onPlayStateChange: ((isPlaying: boolean) => void) | null = null;

  // Granular Engine State
  private granularBuffer: AudioBuffer | null = null;
  private granularActive: boolean = false;
  private granularInterval: number | null = null;
  private granularSettings: GranularSettings = {
    grainSizeMs: 80,
    density: 24,
    spray: 0.35,
    pitchJitter: 0,
    playbackRate: 1.0,
    reverbSend: 0.6,
    shimmer: 0.4,
    stereoSpread: 0.8,
    voidDecay: 0.7,
    waveformSample: 'cyber-texture',
  };

  constructor() {
    // Lazy AudioContext initialization on first user gesture
  }

  public async init() {
    if (this.ctx && this.ctx.state !== 'closed') {
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      return;
    }

    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    this.ctx = new AudioContextClass();

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    // Master bus
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 512;
    this.analyser.smoothingTimeConstant = 0.85;

    this.masterLimiter = this.ctx.createDynamicsCompressor();
    this.masterLimiter.threshold.setValueAtTime(-1.0, this.ctx.currentTime);
    this.masterLimiter.knee.setValueAtTime(4.0, this.ctx.currentTime);
    this.masterLimiter.ratio.setValueAtTime(16.0, this.ctx.currentTime);
    this.masterLimiter.attack.setValueAtTime(0.003, this.ctx.currentTime);
    this.masterLimiter.release.setValueAtTime(0.12, this.ctx.currentTime);

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.85, this.ctx.currentTime);

    // Global FX Bus: Space Reverb Convolver
    this.createSyntheticReverb();

    // Global FX Bus: Ping-Pong Delay
    this.delayNode = this.ctx.createDelay(2.0);
    this.delayNode.delayTime.setValueAtTime((60 / 138) * 0.75, this.ctx.currentTime); // Dotted 8th
    this.delayFeedback = this.ctx.createGain();
    this.delayFeedback.gain.setValueAtTime(0.42, this.ctx.currentTime);

    this.delayNode.connect(this.delayFeedback);
    this.delayFeedback.connect(this.delayNode);

    // Connect Delay & Reverb to master
    if (this.reverbNode && this.masterLimiter) {
      this.reverbNode.connect(this.masterLimiter);
    }
    if (this.delayNode && this.masterLimiter) {
      this.delayNode.connect(this.masterLimiter);
    }

    // Connect Limiter -> MasterGain -> Analyser -> Destination
    this.masterLimiter.connect(this.masterGain);
    this.masterGain.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);

    // Initialize Default Granular Synthesizer Buffer (Cyber Neural Noise & Harmonic Chords)
    this.generateSyntheticGranularBuffer();

    // Initialize Wasm AudioWorklet DSP Bridge
    wasmBridge.init(this.ctx).catch(err => console.warn('[Wasm Engine Init]', err));
  }

  private createSyntheticReverb() {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 3.5; // 3.5 sec tail
    const impulse = this.ctx.createBuffer(2, length, sampleRate);
    const left = impulse.getChannelData(0);
    const right = impulse.getChannelData(1);

    for (let i = 0; i < length; i++) {
      const decay = Math.exp(-i / (sampleRate * 0.9));
      left[i] = (Math.random() * 2 - 1) * decay;
      right[i] = (Math.random() * 2 - 1) * decay;
    }

    this.reverbNode = this.ctx.createConvolver();
    this.reverbNode.buffer = impulse;
  }

  private generateSyntheticGranularBuffer() {
    if (!this.ctx) return;
    const durationSec = 4.0;
    const buffer = this.ctx.createBuffer(2, this.ctx.sampleRate * durationSec, this.ctx.sampleRate);
    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(1);

    for (let i = 0; i < buffer.length; i++) {
      const t = i / this.ctx.sampleRate;
      // Multi-saw harmonic drone with sub rumble & metallic resonance
      const s1 = Math.sin(2 * Math.PI * 55 * t);
      const s2 = Math.sin(2 * Math.PI * 110.5 * t + Math.sin(2 * Math.PI * 3 * t));
      const s3 = Math.sin(2 * Math.PI * 220 * t * 1.5) * 0.4;
      const noise = (Math.random() * 2 - 1) * 0.15;
      const sample = (s1 * 0.5 + s2 * 0.3 + s3 * 0.2 + noise) * 0.8;

      left[i] = sample * (1 + 0.1 * Math.sin(2 * Math.PI * 0.5 * t));
      right[i] = sample * (1 + 0.1 * Math.cos(2 * Math.PI * 0.5 * t));
    }
    this.granularBuffer = buffer;
  }

  public setupTrackRouting(tracks: StemTrack[]) {
    if (!this.ctx || !this.masterLimiter) return;

    tracks.forEach((track) => {
      let gain = this.trackGains.get(track.id);
      if (!gain) {
        gain = this.ctx!.createGain();
        this.trackGains.set(track.id, gain);
      }

      let panner = this.trackPanners.get(track.id);
      if (!panner) {
        panner = this.ctx!.createStereoPanner();
        this.trackPanners.set(track.id, panner);
      }

      let filter = this.trackFilters.get(track.id);
      if (!filter) {
        filter = this.ctx!.createBiquadFilter();
        filter.type = track.category === 'bass' ? 'lowpass' : 'peaking';
        this.trackFilters.set(track.id, filter);
      }

      // Update values
      const effectiveGain = track.mute ? 0 : track.volume;
      gain.gain.setValueAtTime(effectiveGain, this.ctx!.currentTime);
      panner.pan.setValueAtTime(track.pan, this.ctx!.currentTime);
      filter.frequency.setValueAtTime(track.synthParams.cutoff || 2000, this.ctx!.currentTime);

      // Re-connect
      gain.disconnect();
      panner.disconnect();
      filter.disconnect();

      filter.connect(panner);
      panner.connect(gain);
      gain.connect(this.masterLimiter!);

      // FX Sends
      if (track.sendReverb > 0 && this.reverbNode) {
        const revSend = this.ctx!.createGain();
        revSend.gain.setValueAtTime(track.sendReverb * 0.6, this.ctx!.currentTime);
        gain.connect(revSend);
        revSend.connect(this.reverbNode);
      }

      if (track.sendDelay > 0 && this.delayNode) {
        const delSend = this.ctx!.createGain();
        delSend.gain.setValueAtTime(track.sendDelay * 0.5, this.ctx!.currentTime);
        gain.connect(delSend);
        delSend.connect(this.delayNode);
      }
    });
  }

  public setMasterVolume(vol: number) {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(Math.max(0, Math.min(1.2, vol)), this.ctx.currentTime);
    }
  }

  public setBpm(newBpm: number) {
    this.bpm = Math.max(40, Math.min(300, newBpm));
    if (this.delayNode && this.ctx) {
      this.delayNode.delayTime.setValueAtTime((60 / this.bpm) * 0.75, this.ctx.currentTime);
    }
  }

  public setTempoAutomation(automation: number[] | null, enabled: boolean = true) {
    this.tempoAutomation = automation ? [...automation] : null;
    this.tempoAutomationEnabled = enabled;
  }

  // Real-time voice triggering
  public triggerTrackVoice(track: StemTrack, time: number, pitchOffset: number = 0) {
    if (!this.ctx) return;
    const filter = this.trackFilters.get(track.id);
    const dest = filter || this.masterLimiter;
    if (!dest) return;

    const t = Math.max(time, this.ctx.currentTime);

    switch (track.category) {
      case 'kick': {
        // 909-style pitched kick transient + sub sweep
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const driveGain = this.ctx.createGain();

        osc.type = 'sine';
        const startFreq = 160;
        const endFreq = 42;
        const decayTime = track.synthParams.decay || 0.45;

        osc.frequency.setValueAtTime(startFreq, t);
        osc.frequency.exponentialRampToValueAtTime(endFreq, t + 0.05);

        // Click transient noise
        const clickOsc = this.ctx.createOscillator();
        const clickGain = this.ctx.createGain();
        clickOsc.type = 'triangle';
        clickOsc.frequency.setValueAtTime(450, t);
        clickGain.gain.setValueAtTime(0.8, t);
        clickGain.gain.exponentialRampToValueAtTime(0.001, t + 0.012);
        clickOsc.connect(clickGain);
        clickGain.connect(dest);
        clickOsc.start(t);
        clickOsc.stop(t + 0.02);

        // Sub body envelope
        gain.gain.setValueAtTime(1.0, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + decayTime);

        // Drive
        driveGain.gain.setValueAtTime(1.0 + (track.synthParams.drive || 0.5) * 1.5, t);

        osc.connect(gain);
        gain.connect(driveGain);
        driveGain.connect(dest);

        osc.start(t);
        osc.stop(t + decayTime + 0.05);
        break;
      }

      case 'bass': {
        // Acid 303 Resonant Synth
        const osc = this.ctx.createOscillator();
        const filterNode = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        // 303 Saw or Square
        osc.type = 'sawtooth';
        const baseFreq = 55 * Math.pow(2, (pitchOffset || 0) / 12);
        osc.frequency.setValueAtTime(baseFreq, t);

        filterNode.type = 'lowpass';
        const baseCutoff = track.synthParams.cutoff || 1200;
        const resonance = track.synthParams.resonance || 14.0;
        filterNode.Q.setValueAtTime(resonance, t);

        // Filter Envelope Sweep
        filterNode.frequency.setValueAtTime(baseCutoff * 3.5, t);
        filterNode.frequency.exponentialRampToValueAtTime(Math.max(60, baseCutoff * 0.4), t + (track.synthParams.decay || 0.3));

        const decay = track.synthParams.decay || 0.35;
        gain.gain.setValueAtTime(0.85, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + decay);

        osc.connect(filterNode);
        filterNode.connect(gain);
        gain.connect(dest);

        osc.start(t);
        osc.stop(t + decay + 0.05);
        break;
      }

      case 'lead': {
        // Dual detuned Saw modular lead
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const leadGain = this.ctx.createGain();
        const leadFilter = this.ctx.createBiquadFilter();

        const baseFreq = 220 * Math.pow(2, (pitchOffset || 0) / 12);
        osc1.type = 'sawtooth';
        osc2.type = 'sawtooth';
        osc1.frequency.setValueAtTime(baseFreq, t);
        osc2.frequency.setValueAtTime(baseFreq * 1.008, t); // Detune

        leadFilter.type = 'bandpass';
        leadFilter.frequency.setValueAtTime(track.synthParams.cutoff || 2800, t);
        leadFilter.Q.setValueAtTime(track.synthParams.resonance || 4.5, t);

        const decay = track.synthParams.decay || 0.6;
        leadGain.gain.setValueAtTime(0.6, t);
        leadGain.gain.exponentialRampToValueAtTime(0.001, t + decay);

        osc1.connect(leadFilter);
        osc2.connect(leadFilter);
        leadFilter.connect(leadGain);
        leadGain.connect(dest);

        osc1.start(t);
        osc2.start(t);
        osc1.stop(t + decay + 0.05);
        osc2.stop(t + decay + 0.05);
        break;
      }

      case 'perc': {
        // Glitch Hi-Hat Noise Burst
        const bufferSize = this.ctx.sampleRate * 0.15;
        const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] = Math.random() * 2 - 1;
        }

        const whiteNoise = this.ctx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;

        const noiseFilter = this.ctx.createBiquadFilter();
        noiseFilter.type = 'highpass';
        noiseFilter.frequency.setValueAtTime(track.synthParams.cutoff || 6500, t);

        const noiseGain = this.ctx.createGain();
        const decay = track.synthParams.decay || 0.12;
        noiseGain.gain.setValueAtTime(0.7, t);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, t + decay);

        whiteNoise.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        noiseGain.connect(dest);

        whiteNoise.start(t);
        whiteNoise.stop(t + decay + 0.02);
        break;
      }

      case 'void':
      case 'neural': {
        // Granular harmonic cloud voice
        if (this.granularBuffer) {
          const source = this.ctx.createBufferSource();
          source.buffer = this.granularBuffer;
          const rate = Math.pow(2, (pitchOffset || 0) / 12);
          source.playbackRate.setValueAtTime(rate, t);

          const voidGain = this.ctx.createGain();
          const decay = track.synthParams.decay || 0.8;
          voidGain.gain.setValueAtTime(0.65, t);
          voidGain.gain.exponentialRampToValueAtTime(0.001, t + decay);

          source.connect(voidGain);
          voidGain.connect(dest);

          source.start(t, Math.random() * (this.granularBuffer.duration - 0.5), decay + 0.1);
        }
        break;
      }
    }
  }

  // Sequencer loop scheduler
  public async play(tracks: StemTrack[]) {
    await this.init();
    if (!this.ctx) return;

    this.isPlaying = true;
    this.nextStepTime = this.ctx.currentTime + 0.05;
    this.schedule(tracks);
    if (this.onPlayStateChange) this.onPlayStateChange(true);
  }

  public pause() {
    this.isPlaying = false;
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
    if (this.onPlayStateChange) this.onPlayStateChange(false);
  }

  public stop() {
    this.pause();
    this.currentStep = 0;
    this.currentBar = 1;
    if (this.onStepChange) this.onStepChange(0, 1);
  }

  private schedule(tracks: StemTrack[]) {
    if (!this.ctx || !this.isPlaying) return;

    while (this.nextStepTime < this.ctx.currentTime + this.scheduleAheadSec) {
      this.dispatchStepEvents(this.currentStep, this.currentBar, this.nextStepTime, tracks);
      this.advanceStep();
    }

    this.timerId = window.setTimeout(() => {
      this.schedule(tracks);
    }, this.lookaheadMs);
  }

  private dispatchStepEvents(step: number, bar: number, time: number, tracks: StemTrack[]) {
    // Trigger voices for active patterns
    const hasSolo = tracks.some((t) => t.solo);

    tracks.forEach((track) => {
      if (track.mute) return;
      if (hasSolo && !track.solo) return;

      // Apply dynamic volume automation if present
      if (track.volumeAutomation && track.volumeAutomation.length > 0) {
        const autoMult = track.volumeAutomation[step % track.volumeAutomation.length];
        const gainNode = this.trackGains.get(track.id);
        if (gainNode && this.ctx) {
          const targetGain = Math.max(0, Math.min(1.2, track.volume * autoMult));
          gainNode.gain.cancelScheduledValues(time);
          gainNode.gain.setTargetAtTime(targetGain, time, 0.015);
        }
      }

      const patternIndex = step % (track.pattern.length || 16);
      if (track.pattern[patternIndex]) {
        const pitch = track.pitchPattern ? track.pitchPattern[patternIndex] || 0 : 0;
        this.triggerTrackVoice(track, time, pitch);
      }
    });

    if (this.onStepChange) {
      // Calculate effective step tempo
      const effectiveStepBpm = (this.tempoAutomationEnabled && this.tempoAutomation && this.tempoAutomation[step % this.tempoAutomation.length])
        ? this.tempoAutomation[step % this.tempoAutomation.length]
        : this.bpm;

      // Broadcast current step & dynamic tempo to UI
      const delayMs = Math.max(0, (time - this.ctx!.currentTime) * 1000);
      window.setTimeout(() => {
        if (this.isPlaying && this.onStepChange) {
          this.onStepChange(step, bar, effectiveStepBpm);
        }
      }, delayMs);
    }
  }

  private advanceStep() {
    let effectiveBpm = this.bpm;
    if (this.tempoAutomationEnabled && this.tempoAutomation && this.tempoAutomation.length > 0) {
      const stepBpm = this.tempoAutomation[this.currentStep % this.tempoAutomation.length];
      if (typeof stepBpm === 'number' && stepBpm >= 40 && stepBpm <= 300) {
        effectiveBpm = stepBpm;
      }
    }

    const secondsPerBeat = 60.0 / effectiveBpm;
    const secondsPer16th = secondsPerBeat / 4.0; // 16th notes
    this.nextStepTime += secondsPer16th;

    this.currentStep++;
    if (this.currentStep >= 32) {
      this.currentStep = 0;
      this.currentBar = this.currentBar >= 32 ? 1 : this.currentBar + 1;
    }
  }

  // Granular Engine Controls
  public startGranularCloud(settings: GranularSettings) {
    this.granularSettings = settings;
    this.granularActive = true;

    if (this.granularInterval !== null) {
      window.clearInterval(this.granularInterval);
    }

    const intervalMs = Math.max(15, 1000 / settings.density);
    this.granularInterval = window.setInterval(() => {
      this.spawnSingleGrain();
    }, intervalMs);
  }

  public stopGranularCloud() {
    this.granularActive = false;
    if (this.granularInterval !== null) {
      window.clearInterval(this.granularInterval);
      this.granularInterval = null;
    }
  }

  public spawnSingleGrain() {
    if (!this.ctx || !this.granularBuffer || !this.masterLimiter) return;

    const grainDurationSec = this.granularSettings.grainSizeMs / 1000;
    const bufferDuration = this.granularBuffer.duration;

    // Calculate start offset with spray
    const centerPos = 0.5 * bufferDuration;
    const sprayOffset = (Math.random() * 2 - 1) * (this.granularSettings.spray * bufferDuration * 0.4);
    const startOffset = Math.max(0, Math.min(bufferDuration - grainDurationSec, centerPos + sprayOffset));

    const source = this.ctx.createBufferSource();
    source.buffer = this.granularBuffer;

    // Pitch jitter
    const jitterSemitones = (Math.random() * 2 - 1) * this.granularSettings.pitchJitter;
    const rate = this.granularSettings.playbackRate * Math.pow(2, jitterSemitones / 12);
    source.playbackRate.setValueAtTime(rate, this.ctx.currentTime);

    // Grain envelope (Hanning window shape)
    const grainGain = this.ctx.createGain();
    const t = this.ctx.currentTime;
    grainGain.gain.setValueAtTime(0.001, t);
    grainGain.gain.linearRampToValueAtTime(0.5, t + grainDurationSec * 0.5);
    grainGain.gain.linearRampToValueAtTime(0.001, t + grainDurationSec);

    // Spatial Panner
    const panner = this.ctx.createStereoPanner();
    const pan = (Math.random() * 2 - 1) * this.granularSettings.stereoSpread;
    panner.pan.setValueAtTime(pan, t);

    source.connect(grainGain);
    grainGain.connect(panner);
    panner.connect(this.masterLimiter);

    // Reverb send
    if (this.reverbNode && this.granularSettings.reverbSend > 0) {
      const sendGain = this.ctx.createGain();
      sendGain.gain.setValueAtTime(this.granularSettings.reverbSend * 0.7, t);
      panner.connect(sendGain);
      sendGain.connect(this.reverbNode);
    }

    source.start(t, startOffset, grainDurationSec);
  }

  public updateGranularSettings(settings: GranularSettings) {
    this.granularSettings = { ...settings };
    if (this.granularActive) {
      this.startGranularCloud(this.granularSettings);
    }
  }

  public async recordMicSample(): Promise<boolean> {
    try {
      await this.init();
      if (!this.ctx) return false;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      const audioChunks: Blob[] = [];

      return new Promise((resolve) => {
        mediaRecorder.ondataavailable = (event) => {
          audioChunks.push(event.data);
        };

        mediaRecorder.onstop = async () => {
          const audioBlob = new Blob(audioChunks, { type: 'audio/wav' });
          const arrayBuffer = await audioBlob.arrayBuffer();
          const decoded = await this.ctx!.decodeAudioData(arrayBuffer);
          this.granularBuffer = decoded;
          stream.getTracks().forEach((track) => track.stop());
          resolve(true);
        };

        mediaRecorder.start();
        setTimeout(() => {
          mediaRecorder.stop();
        }, 3000); // 3 seconds sample
      });
    } catch (err) {
      console.error('Mic sample ingest error:', err);
      return false;
    }
  }

  // Real-time Modulation Matrix Hook matching C++ TerminalModulationMatrix
  public applyModulation(routes: ModulationRoute[], sources: ModulationSource[]) {
    if (!this.ctx) return;

    routes.forEach((route) => {
      if (!route.isActive) return;
      const source = sources.find((s) => s.id === route.sourceId);
      if (!source) return;

      const rawVal = source.currentValue;
      const transformedVal = route.bipolar ? (rawVal * 2.0 - 1.0) : rawVal;
      const modDelta = transformedVal * route.depth;

      const smoothingTime = (route.smoothingMs || 15) / 1000;

      // Handle Targets
      if (route.targetParameter === 'Granular_Void_Grain_Spread') {
        this.granularSettings.spray = Math.max(0, Math.min(1, 0.35 + modDelta * 0.45));
      } else if (route.targetParameter === 'Filter_Cutoff_303') {
        const filter = this.trackFilters.get('track-2'); // 303 bass track
        if (filter) {
          const base = 1450;
          const target = Math.max(100, Math.min(8000, base + modDelta * 2200));
          filter.frequency.setTargetAtTime(target, this.ctx!.currentTime, smoothingTime);
        }
      } else if (route.targetParameter === 'Modular_Lead_Resonance') {
        const filter = this.trackFilters.get('track-3');
        if (filter) {
          const base = 5.5;
          const target = Math.max(1, Math.min(24, base + modDelta * 10));
          filter.Q.setTargetAtTime(target, this.ctx!.currentTime, smoothingTime);
        }
      } else if (route.targetParameter === 'Space_Reverb_Decay') {
        // Modulate delay & reverb space sends
        if (this.delayFeedback) {
          const targetFb = Math.max(0.05, Math.min(0.85, 0.42 + modDelta * 0.3));
          this.delayFeedback.gain.setTargetAtTime(targetFb, this.ctx!.currentTime, smoothingTime);
        }
      } else if (route.targetParameter === 'Drive_Saturation') {
        if (this.masterGain) {
          const targetGain = Math.max(0.5, Math.min(1.25, 0.85 + modDelta * 0.25));
          this.masterGain.gain.setTargetAtTime(targetGain, this.ctx!.currentTime, smoothingTime);
        }
      }
    });
  }

  private mediaStreamDest: MediaStreamAudioDestinationNode | null = null;

  // Analyser Data & Configuration
  public getAnalyserNode(): AnalyserNode | null {
    return this.analyser;
  }

  public getMasterGainNode(): GainNode | null {
    return this.masterGain;
  }

  public getMediaStreamDestination(): MediaStreamAudioDestinationNode | null {
    if (!this.ctx) return null;
    if (!this.mediaStreamDest) {
      this.mediaStreamDest = this.ctx.createMediaStreamDestination();
      if (this.analyser) {
        this.analyser.connect(this.mediaStreamDest);
      } else if (this.masterGain) {
        this.masterGain.connect(this.mediaStreamDest);
      }
    }
    return this.mediaStreamDest;
  }

  public setFftSize(fftSize: number): void {
    if (this.analyser && [128, 256, 512, 1024, 2048, 4096].includes(fftSize)) {
      this.analyser.fftSize = fftSize;
    }
  }

  public setSmoothing(smoothing: number): void {
    if (this.analyser) {
      this.analyser.smoothingTimeConstant = Math.max(0, Math.min(0.99, smoothing));
    }
  }

  public getAnalyserData(dataArray: Uint8Array): void {
    if (this.analyser) {
      this.analyser.getByteFrequencyData(dataArray);
    }
  }

  public getFloatFrequencyData(dataArray: Float32Array): void {
    if (this.analyser) {
      this.analyser.getFloatFrequencyData(dataArray);
    }
  }

  public getWaveformData(dataArray: Uint8Array): void {
    if (this.analyser) {
      this.analyser.getByteTimeDomainData(dataArray);
    }
  }

  public getAudioContext(): AudioContext | null {
    return this.ctx;
  }
}

// Global Singleton Engine
export const audioEngine = new SystemAudioEngine();
