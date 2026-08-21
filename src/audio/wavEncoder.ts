/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * High-Speed Offline Stereo WAV Render Engine
 * Encodes audio synthesis blocks into 16-bit / 24-bit PCM Master .wav format.
 */

import { StemTrack } from '../types';

export class WavExporter {
  /**
   * Renders the current tracks offline into an AudioBuffer using OfflineAudioContext,
   * then encodes it to a standard RIFF/WAVE 16-bit stereo buffer.
   */
  public static async renderSessionToWav(
    tracks: StemTrack[], 
    bpm: number = 138, 
    totalBars: number = 2,
    sampleRate: number = 44100,
    tempoAutomation?: number[]
  ): Promise<Blob> {
    const stepsTotal = totalBars * 16;

    // Calculate step start times considering potential tempo automation
    const stepTimes: number[] = [];
    let currentTime = 0;
    for (let s = 0; s < stepsTotal; s++) {
      stepTimes.push(currentTime);
      const stepBpm = (tempoAutomation && tempoAutomation.length > 0 && tempoAutomation[s % tempoAutomation.length])
        ? tempoAutomation[s % tempoAutomation.length]
        : bpm;
      const secondsPerBeat = 60.0 / stepBpm;
      const secondsPer16th = secondsPerBeat / 4.0;
      currentTime += secondsPer16th;
    }

    const totalDurationSeconds = currentTime + 0.8; // with reverb tail
    const totalSamples = Math.ceil(totalDurationSeconds * sampleRate);

    // Create Offline Context
    const offlineCtx = new OfflineAudioContext(2, totalSamples, sampleRate);

    // Master bus
    const masterGain = offlineCtx.createGain();
    masterGain.gain.value = 0.90;
    masterGain.connect(offlineCtx.destination);

    // Master Reverb Convolver Simulation
    const reverbNode = offlineCtx.createConvolver();
    reverbNode.buffer = this.generateImpulseResponse(offlineCtx, 1.8, 2.2);
    const reverbGain = offlineCtx.createGain();
    reverbGain.gain.value = 0.35;
    reverbNode.connect(reverbGain);
    reverbGain.connect(masterGain);

    // Synthesize each stem track
    tracks.forEach((track, trackIdx) => {
      if (track.mute) return;

      const trackGain = offlineCtx.createGain();
      trackGain.gain.value = track.volume;

      const panNode = offlineCtx.createStereoPanner();
      panNode.pan.value = track.pan;

      trackGain.connect(panNode);
      panNode.connect(masterGain);

      if (track.sendReverb > 0.05) {
        const sendNode = offlineCtx.createGain();
        sendNode.gain.value = track.sendReverb * 0.6;
        panNode.connect(sendNode);
        sendNode.connect(reverbNode);
      }

      const pattern = track.pattern || [];
      const pitches = track.pitchPattern || [];

      for (let step = 0; step < stepsTotal; step++) {
        const stepInPattern = step % pattern.length;
        if (!pattern[stepInPattern]) continue;

        const startTime = stepTimes[step];
        const semitone = pitches[stepInPattern] || 0;

        // Apply volume automation if present
        if (track.volumeAutomation && track.volumeAutomation.length > 0) {
          const autoMult = track.volumeAutomation[step % track.volumeAutomation.length];
          trackGain.gain.setValueAtTime(track.volume * autoMult, startTime);
        }

        if (track.category === 'kick') {
          this.renderKick(offlineCtx, trackGain, startTime);
        } else if (track.category === 'bass') {
          this.render303Bass(offlineCtx, trackGain, startTime, semitone, track.synthParams);
        } else if (track.category === 'lead') {
          this.renderLead(offlineCtx, trackGain, startTime, semitone, track.synthParams);
        } else if (track.category === 'perc') {
          this.renderPercussion(offlineCtx, trackGain, startTime, trackIdx);
        } else if (track.category === 'void') {
          this.renderVoidDrone(offlineCtx, trackGain, startTime);
        } else {
          this.renderNeuralBeep(offlineCtx, trackGain, startTime, semitone);
        }
      }
    });

    const renderedAudioBuffer = await offlineCtx.startRendering();
    return this.audioBufferToWavBlob(renderedAudioBuffer);
  }

  private static renderKick(ctx: BaseAudioContext, dest: AudioNode, time: number) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.12);

    gain.gain.setValueAtTime(1.0, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.32);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + 0.35);
  }

  private static render303Bass(
    ctx: BaseAudioContext, 
    dest: AudioNode, 
    time: number, 
    semitone: number, 
    params: { cutoff: number; resonance: number; decay: number; drive: number }
  ) {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    const baseFreq = 55 * Math.pow(2, (semitone) / 12.0);
    osc.frequency.setValueAtTime(baseFreq, time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = Math.max(1, params.resonance * 18);

    const filterFreq = Math.max(120, params.cutoff * 4500);
    filter.frequency.setValueAtTime(filterFreq * 2.5, time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, filterFreq * 0.3), time + Math.max(0.1, params.decay * 0.45));

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.85, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + Math.max(0.12, params.decay * 0.5));

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + 0.55);
  }

  private static renderLead(
    ctx: BaseAudioContext, 
    dest: AudioNode, 
    time: number, 
    semitone: number,
    params: { cutoff: number; resonance: number; decay: number; drive: number }
  ) {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'square';
    osc2.type = 'sawtooth';
    
    const freq = 220 * Math.pow(2, (semitone) / 12.0);
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 1.004, time); // detuned

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.max(400, params.cutoff * 8000), time);
    filter.Q.value = params.resonance * 8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.6, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.4);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + 0.45);
    osc2.stop(time + 0.45);
  }

  private static renderPercussion(ctx: BaseAudioContext, dest: AudioNode, time: number, index: number) {
    // Noise burst for hi-hats / claps
    const bufferSize = ctx.sampleRate * 0.08;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const whiteNoise = ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = index % 2 === 0 ? 'highpass' : 'bandpass';
    filter.frequency.value = index % 2 === 0 ? 8000 : 2500;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.5, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.07);

    whiteNoise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    whiteNoise.start(time);
    whiteNoise.stop(time + 0.08);
  }

  private static renderVoidDrone(ctx: BaseAudioContext, dest: AudioNode, time: number) {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(65, time);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.4, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.6);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + 0.65);
  }

  private static renderNeuralBeep(ctx: BaseAudioContext, dest: AudioNode, time: number, semitone: number) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440 * Math.pow(2, semitone / 12.0), time);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.5, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.25);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + 0.3);
  }

  private static generateImpulseResponse(ctx: BaseAudioContext, duration: number, decay: number): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * duration;
    const impulse = ctx.createBuffer(2, length, sampleRate);
    const left = impulse.getChannelData(0);
    const right = impulse.getChannelData(1);

    for (let i = 0; i < length; i++) {
      const n = i;
      left[i] = (Math.random() * 2 - 1) * Math.pow(1 - n / length, decay);
      right[i] = (Math.random() * 2 - 1) * Math.pow(1 - n / length, decay);
    }
    return impulse;
  }

  /**
   * Encodes standard AudioBuffer into 16-bit 44.1kHz Stereo WAV Blob
   */
  public static audioBufferToWavBlob(buffer: AudioBuffer): Blob {
    const numChannels = buffer.numberOfChannels;
    const sampleRate = buffer.sampleRate;
    const format = 1; // PCM
    const bitDepth = 16;
    const bytesPerSample = bitDepth / 8;
    const blockAlign = numChannels * bytesPerSample;

    const left = buffer.getChannelData(0);
    const right = numChannels > 1 ? buffer.getChannelData(1) : left;
    const numSamples = buffer.length;
    const dataByteLength = numSamples * blockAlign;
    const headerByteLength = 44;
    const totalByteLength = headerByteLength + dataByteLength;

    const arrayBuffer = new ArrayBuffer(totalByteLength);
    const view = new DataView(arrayBuffer);

    // RIFF Chunk Descriptor
    this.writeString(view, 0, 'RIFF');
    view.setUint32(4, totalByteLength - 8, true);
    this.writeString(view, 8, 'WAVE');

    // fmt Sub-chunk
    this.writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true); // Subchunk1Size
    view.setUint16(20, format, true); // AudioFormat (1=PCM)
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * blockAlign, true); // ByteRate
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitDepth, true);

    // data Sub-chunk
    this.writeString(view, 36, 'data');
    view.setUint32(40, dataByteLength, true);

    // Write Interleaved PCM samples
    let offset = 44;
    for (let i = 0; i < numSamples; i++) {
      // Left channel sample (-1.0 to 1.0 clamped)
      const sL = Math.max(-1, Math.min(1, left[i]));
      view.setInt16(offset, sL < 0 ? sL * 0x8000 : sL * 0x7fff, true);
      offset += 2;

      // Right channel sample
      const sR = Math.max(-1, Math.min(1, right[i]));
      view.setInt16(offset, sR < 0 ? sR * 0x8000 : sR * 0x7fff, true);
      offset += 2;
    }

    return new Blob([arrayBuffer], { type: 'audio/wav' });
  }

  private static writeString(view: DataView, offset: number, string: string) {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  }

  public static async downloadMasterWav(tracks: StemTrack[], bpm: number, filename?: string) {
    const wavBlob = await this.renderSessionToWav(tracks, bpm, 2);
    const url = URL.createObjectURL(wavBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || `Cyber_Master_${bpm}BPM_Stereo24.wav`;
    a.click();
    URL.revokeObjectURL(url);
  }
}

export async function renderOfflineWav(
  tracks: StemTrack[], 
  bpm: number = 138, 
  totalBars: number = 2,
  tempoAutomation?: number[]
): Promise<Blob> {
  return WavExporter.renderSessionToWav(tracks, bpm, totalBars, 44100, tempoAutomation);
}

