// System-Audio Pro Loopback & Internal Audio Recorder
// Captures the digital audio master bus directly within Web Audio graph via MediaStreamDestination & MediaRecorder

import { audioEngine } from './engine';
import { LoopbackRecordingClip } from '../types';

export class LoopbackRecorder {
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];
  private isRecording: boolean = false;
  private isPaused: boolean = false;
  private startTime: number = 0;
  private durationSec: number = 0;
  private timerInterval: number | null = null;
  private listeners: Set<() => void> = new Set();
  public recordedClips: LoopbackRecordingClip[] = [];

  constructor() {
    // Load previously recorded clips metadata from local session if available
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach((l) => l());
  }

  public getStatus() {
    return {
      isRecording: this.isRecording,
      isPaused: this.isPaused,
      durationSec: this.durationSec,
      clipCount: this.recordedClips.length,
      currentMimeType: this.mediaRecorder?.mimeType || 'audio/webm',
    };
  }

  public async start(): Promise<boolean> {
    try {
      await audioEngine.init();
      const dest = audioEngine.getMediaStreamDestination();
      if (!dest || !dest.stream) {
        console.error('[LoopbackRecorder] No audio stream destination available.');
        return false;
      }

      // Check supported MIME types
      let mimeType = 'audio/webm;codecs=opus';
      if (typeof MediaRecorder.isTypeSupported === 'function') {
        if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
          mimeType = 'audio/webm;codecs=opus';
        } else if (MediaRecorder.isTypeSupported('audio/webm')) {
          mimeType = 'audio/webm';
        } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
          mimeType = 'audio/mp4';
        } else if (MediaRecorder.isTypeSupported('audio/ogg')) {
          mimeType = 'audio/ogg';
        }
      }

      this.recordedChunks = [];
      this.mediaRecorder = new MediaRecorder(dest.stream, {
        mimeType,
        audioBitsPerSecond: 320000, // Studio high fidelity (320 kbps)
      });

      this.mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          this.recordedChunks.push(e.data);
        }
      };

      this.mediaRecorder.start(100); // 100ms chunk intervals for responsive streaming
      this.isRecording = true;
      this.isPaused = false;
      this.startTime = Date.now();
      this.durationSec = 0;

      if (this.timerInterval) clearInterval(this.timerInterval);
      this.timerInterval = window.setInterval(() => {
        if (this.isRecording && !this.isPaused) {
          this.durationSec = (Date.now() - this.startTime) / 1000;
          this.notify();
        }
      }, 200);

      this.notify();
      console.log(`[LoopbackRecorder] Recording started via internal loopback (${mimeType})`);
      return true;
    } catch (err) {
      console.error('[LoopbackRecorder] Failed to start loopback recording:', err);
      return false;
    }
  }

  public pause(): void {
    if (this.mediaRecorder && this.isRecording && !this.isPaused) {
      this.mediaRecorder.pause();
      this.isPaused = true;
      this.notify();
    }
  }

  public resume(): void {
    if (this.mediaRecorder && this.isRecording && this.isPaused) {
      this.mediaRecorder.resume();
      this.isPaused = false;
      this.notify();
    }
  }

  public stop(): Promise<LoopbackRecordingClip | null> {
    return new Promise((resolve) => {
      if (!this.mediaRecorder || !this.isRecording) {
        this.isRecording = false;
        this.isPaused = false;
        if (this.timerInterval) clearInterval(this.timerInterval);
        this.notify();
        resolve(null);
        return;
      }

      const recorder = this.mediaRecorder;
      recorder.onstop = () => {
        if (this.timerInterval) {
          clearInterval(this.timerInterval);
          this.timerInterval = null;
        }

        const mimeType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(this.recordedChunks, { type: mimeType });
        const url = URL.createObjectURL(blob);
        const duration = this.durationSec || 0.1;
        const now = new Date();
        const dateStr = now.toISOString().replace(/[:.]/g, '-');
        const clipId = `rec-${Date.now()}`;
        const title = `SystemAudio-Loopback-${now.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;

        const newClip: LoopbackRecordingClip = {
          id: clipId,
          title,
          timestamp: now.toISOString(),
          durationSec: Math.max(0.1, duration),
          mimeType,
          blob,
          url,
          fileSizeKb: Math.round(blob.size / 1024),
        };

        this.recordedClips.unshift(newClip);
        this.isRecording = false;
        this.isPaused = false;
        this.durationSec = 0;
        this.recordedChunks = [];
        this.notify();

        console.log(`[LoopbackRecorder] Loopback capture finished: ${title} (${newClip.fileSizeKb} KB, ${duration.toFixed(1)}s)`);
        resolve(newClip);
      };

      try {
        recorder.stop();
      } catch (err) {
        console.warn('[LoopbackRecorder] Stop error:', err);
        this.isRecording = false;
        this.notify();
        resolve(null);
      }
    });
  }

  public downloadClip(clip: LoopbackRecordingClip, customName?: string) {
    const a = document.createElement('a');
    a.href = clip.url;
    const ext = clip.mimeType.includes('mp4') ? 'mp4' : clip.mimeType.includes('ogg') ? 'ogg' : 'webm';
    a.download = `${customName || clip.title}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  public deleteClip(clipId: string) {
    const clip = this.recordedClips.find((c) => c.id === clipId);
    if (clip) {
      URL.revokeObjectURL(clip.url);
    }
    this.recordedClips = this.recordedClips.filter((c) => c.id !== clipId);
    this.notify();
  }

  public clearAllClips() {
    this.recordedClips.forEach((c) => URL.revokeObjectURL(c.url));
    this.recordedClips = [];
    this.notify();
  }
}

export const loopbackRecorder = new LoopbackRecorder();
