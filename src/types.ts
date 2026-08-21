export type ModalView = 
  | 'daw' 
  | 'pro-tools-studio'
  | 'neural-generator' 
  | 'modulation-matrix' 
  | 'granular-void' 
  | 'nebulhost-sync' 
  | 'cpp-bridge';

export type ProToolsEditMode = 'SHUFFLE' | 'SLIP' | 'SPOT' | 'GRID';
export type ProToolsEditTool = 'ZOOM' | 'TRIM' | 'SELECTOR' | 'GRABBER' | 'SCRUB' | 'SMART';
export type SmpteFrameRate = '24fps' | '25fps' | '29.97df' | '30fps';

export interface MultitrackChannel {
  channelIndex: number; // 1 to 128
  name: string;
  category: 'dialogue' | 'foley' | 'sfx' | 'score' | 'live-mic' | 'drum' | 'guitar' | 'vocal' | 'synth' | 'ambience' | 'bus';
  inputPort: string;
  armed: boolean;
  inputMonitoring: boolean;
  solo: boolean;
  mute: boolean;
  volumeDb: number; // -Infinity to +12dB (0dB default)
  pan: number; // -100 to +100
  phaseInvert: boolean;
  clipGainDb: number; // -30 to +30dB
  peakLevel: number; // 0 to 1
  rmsLevel: number; // 0 to 1
  preampType: 'Neve-1073' | 'SSL-4000E' | 'API-512C' | 'Tube-VT737' | 'Direct-Clean';
  preampDrive: number; // 0 to 10
  sendBusses: {
    reverb: number;
    delay: number;
    submix: string;
  };
}

export interface FilmCueMarker {
  id: string;
  timecode: string; // e.g. "01:00:14:12"
  frame: number;
  label: string;
  type: 'dialogue' | 'hit-point' | 'foley' | 'music-cue' | 'scene-change' | 'adr';
  color: string;
  notes?: string;
}

export interface LoudnessTelemetry {
  integratedLufs: number;
  shortTermLufs: number;
  momentaryLufs: number;
  truePeakDb: number;
  loudnessRangeLu: number;
  complianceStandard: 'EBU-R128' | 'Netflix-27' | 'ATSC-A85' | 'Streaming-14';
  isCompliant: boolean;
}

export interface AtmosBed3DPosition {
  x: number; // -1 (Left) to +1 (Right)
  y: number; // -1 (Rear) to +1 (Front)
  z: number; // 0 (Floor) to +1 (Ceiling height)
  divergence: number; // 0 to 1
  binauralDistance: number;
}


export interface StemTrack {
  id: string;
  name: string;
  category: 'kick' | 'bass' | 'lead' | 'perc' | 'void' | 'neural';
  color: string;
  volume: number; // 0 to 1
  pan: number; // -1 to 1
  mute: boolean;
  solo: boolean;
  armed: boolean;
  sendReverb: number;
  sendDelay: number;
  pattern: boolean[]; // 16 or 32 steps
  pitchPattern?: number[]; // semitone offsets
  volumeAutomation?: number[]; // 32-step normalized volume gain curve (0.0 to 1.0)
  automationActive?: boolean;
  synthParams: {
    cutoff: number;
    resonance: number;
    decay: number;
    drive: number;
    modulationDepth: number;
  };
}

export interface TempoAutomationConfig {
  enabled: boolean;
  minBpm: number;
  maxBpm: number;
  points: number[]; // 32-step array of BPM values for each 16th note
}

export interface LoopbackRecordingClip {
  id: string;
  title: string;
  timestamp: string;
  durationSec: number;
  mimeType: string;
  blob: Blob;
  url: string;
  fileSizeKb: number;
}

export interface NeuralStemRequest {
  prompt: string;
  engine_mode: 'HeartMuLa-Audio' | 'Gemini-Reasoning' | 'Mistral-Studio-AI' | 'Hybrid-Neural';
  bpm: number;
  bars: number;
  genreTags: string[];
  keyScale: string;
  harmonicComplexity: number;
  voidDepth: number;
}

export interface NeuralStemResponse {
  status: string;
  engine: string;
  sample_rate?: number;
  channels?: number;
  token_stream_rate_hz?: number;
  message?: string;
  output?: string;
  timestamp?: string;
  suggestedPattern?: boolean[];
  suggestedPitches?: number[];
  generatedStems?: Array<{
    name: string;
    type: string;
    description: string;
    confidence: number;
    synthPreset: {
      cutoff: number;
      resonance: number;
      decay: number;
      drive: number;
    };
  }>;
}

export interface ModulationRoute {
  id: string;
  sourceId: string;
  targetParameter: string;
  depth: number; // -1 to 1
  isActive: boolean;
  bipolar: boolean;
  smoothingMs?: number;
}

export interface ModulationSource {
  id: string;
  name: string;
  type: 'lfo' | 'ai-agent' | 'envelope' | 'chaos' | 'random' | 'neural-latent' | 'gemini-reasoning' | 'neural-stream';
  frequency: number;
  shape: 'sine' | 'saw' | 'triangle' | 'square' | 'chaos' | 'ai-tensor' | 'reasoning-curve' | 'neural-stream';
  currentValue: number;
  isAiControlled?: boolean;
  slewRate?: number;
  description?: string;
  serverEndpoint?: string;
}

export interface AiModulationCurvePoint {
  step: number;
  value: number; // 0 to 1 or -1 to 1
  tension: number;
}

export interface AiModulationEvent {
  sourceId: string;
  targetParameter: string;
  signalValue: number;
  timestamp: number;
  confidence?: number;
  engineOrigin: string;
}

export interface ModulationTarget {
  id: string;
  name: string;
  trackId?: string;
  paramKey: string;
  currentValue: number;
  min: number;
  max: number;
  unit: string;
}

export interface GranularSettings {
  grainSizeMs: number; // 10 - 500ms
  density: number; // 1 - 60 grains/sec
  spray: number; // 0 - 1
  pitchJitter: number; // -24 to +24 semitones
  playbackRate: number; // 0.25 to 4.0
  reverbSend: number; // 0 to 1
  shimmer: number; // 0 to 1
  stereoSpread: number; // 0 to 1
  voidDecay: number; // 0 to 1
  waveformSample: string; // id or preset name
}

export interface ProjectManifestFile {
  path: string;
  hash: string;
  sizeBytes: number;
  type: 'wav' | 'sys' | 'mid' | 'ptx';
  lastModified: string;
  syncStatus: 'synced' | 'modified' | 'pending' | 'uploading';
}

export interface NebulHostSyncState {
  workspaceName: string;
  workspacePath: string;
  endpoint: string;
  authToken: string;
  daemonStatus: 'active' | 'syncing' | 'idle' | 'offline';
  edgeNodesConnected: number;
  zeroDataLossVerified: boolean;
  lastSyncTimestamp: string;
  files: ProjectManifestFile[];
  recentLogs: Array<{ timestamp: string; message: string; level: 'info' | 'success' | 'warn' }>;
}

export interface CppAudioTelemetry {
  sampleRate: number;
  blockSize: number;
  latencyMs: number;
  dspLoadPercent: number;
  isStreaming: boolean;
  ringBufferFill: number; // 0 to 100%
  underRuns: number;
  targetArchitecture: 'JUCE VST3' | 'CLAP Plugin' | 'CoreAudio Daemon' | 'ASIO Standalone' | 'Wasm AudioWorklet';
}

export interface MidiMapping {
  id: string;
  ccNumber: number;
  channel: number; // 1-16 or 0 for any
  targetType: 'mod-route' | 'param' | 'fader' | 'transport';
  targetId: string; // route ID, paramKey, or track ID
  label: string;
  minVal: number;
  maxVal: number;
  smoothing: number;
}

export interface MidiDeviceInfo {
  id: string;
  name: string;
  manufacturer: string;
  state: string;
  type: 'input' | 'output';
}

export interface WasmEngineState {
  enabled: boolean;
  workletRunning: boolean;
  bufferSize: number;
  heapAllocatedKb: number;
  sampleAccuracy: string;
  simdEnabled: boolean;
}

export interface TensorStreamTelemetry {
  fps: number;
  channels: number;
  tensorDimensions: number[];
  byteRateKbps: number;
  packetsReceived: number;
  lastTensorSnapshot: number[];
  protocol: 'raw-float32-binary' | 'json-payload';
}
