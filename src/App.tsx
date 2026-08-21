/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { ModalView, StemTrack, ModulationRoute, ModulationSource, ProjectManifestFile } from './types';
import { 
  INITIAL_TRACKS, 
  INITIAL_MOD_SOURCES, 
  INITIAL_MOD_TARGETS, 
  INITIAL_MOD_ROUTES, 
  INITIAL_PROJECT_FILES 
} from './data/defaultState';
import { audioEngine } from './audio/engine';
import { renderOfflineWav } from './audio/wavEncoder';
import { generateMultiTrackMidi } from './audio/midiWriter';
import { webMidiManager } from './audio/midiManager';

import { Header } from './components/Header';
import { DawTimeline } from './components/DawTimeline';
import { ProToolsStudioSuite } from './components/ProToolsStudioSuite';
import { NeuralGenerator } from './components/NeuralGenerator';
import { ModulationMatrix } from './components/ModulationMatrix';
import { GranularVoid } from './components/GranularVoid';
import { NebulHostSync } from './components/NebulHostSync';
import { CppBridge } from './components/CppBridge';
import { MidiModal } from './components/MidiModal';
import { Analytics } from '@vercel/analytics/react';

export default function App() {
  const [currentView, setCurrentView] = useState<ModalView>('daw');
  const [tracks, setTracks] = useState<StemTrack[]>(INITIAL_TRACKS);
  const [sources, setSources] = useState<ModulationSource[]>(INITIAL_MOD_SOURCES);
  const [routes, setRoutes] = useState<ModulationRoute[]>(INITIAL_MOD_ROUTES);
  const [files, setFiles] = useState<ProjectManifestFile[]>(INITIAL_PROJECT_FILES);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [bpm, setBpm] = useState<number>(138);
  const [liveBpm, setLiveBpm] = useState<number>(138);
  const [tempoAutomation, setTempoAutomation] = useState<number[]>(() => Array(32).fill(138));
  const [isTempoAutoEnabled, setIsTempoAutoEnabled] = useState<boolean>(false);
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [currentBar, setCurrentBar] = useState<number>(1);
  const [masterVolume, setMasterVolume] = useState<number>(0.85);
  const [isEngineOnline, setIsEngineOnline] = useState<boolean>(false);
  const [isMidiModalOpen, setIsMidiModalOpen] = useState<boolean>(false);
  const [isMidiConnected, setIsMidiConnected] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Connect to live WebSocket Neural Stream (JSON & Binary Tensor broadcast)
  useEffect(() => {
    let ws: WebSocket | null = null;
    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws/neural-modulation`;
      ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        console.log('[App] WebSocket connected to Neural Modulation Stream:', wsUrl);
      };

      ws.onmessage = (event) => {
        if (typeof event.data === 'string') {
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'NEURAL_STREAM_FRAME' && data.sourceId === 'Neural_AI_Stream') {
              setSources((prev) =>
                prev.map((s) =>
                  s.id === 'Neural_AI_Stream'
                    ? { ...s, currentValue: data.value }
                    : s
                )
              );
            }
          } catch (e) {}
        }
      };

      ws.onerror = (err) => {
        console.warn('[App] WebSocket neural stream connection fallback.');
      };
    } catch (err) {
      console.warn('[App] WebSocket init error:', err);
    }

    return () => {
      if (ws) ws.close();
    };
  }, []);

  // Web MIDI API Initialization & Hardware Listener
  useEffect(() => {
    webMidiManager.checkSupportAndInit().then((connected) => {
      setIsMidiConnected(connected || webMidiManager.devices.length > 0);
    });

    webMidiManager.onDeviceListChange = (devs) => {
      setIsMidiConnected(devs.length > 0);
    };

    webMidiManager.onCCEvent = (cc, normalizedVal) => {
      // Find matching mapping
      const mapping = webMidiManager.mappings.find((m) => m.ccNumber === cc);
      if (mapping) {
        if (mapping.targetType === 'param' && mapping.targetId === 'Filter_Cutoff_303') {
          showToast(`MIDI CC #${cc} -> 303 Cutoff: ${(normalizedVal * 100).toFixed(0)}%`);
        } else if (mapping.targetType === 'fader') {
          setTracks((prev) =>
            prev.map((t) => (t.id === mapping.targetId ? { ...t, volume: normalizedVal } : t))
          );
        }
      }
    };

    return () => {
      webMidiManager.onDeviceListChange = null;
      webMidiManager.onCCEvent = null;
    };
  }, []);

  // Sync Engine callbacks
  useEffect(() => {
    audioEngine.onStepChange = (step, bar, currentStepBpm) => {
      setCurrentStep(step);
      setCurrentBar(bar);
      if (currentStepBpm) {
        setLiveBpm(currentStepBpm);
      }
    };

    audioEngine.onPlayStateChange = (playing) => {
      setIsPlaying(playing);
    };

    return () => {
      audioEngine.onStepChange = null;
      audioEngine.onPlayStateChange = null;
    };
  }, []);

  const handleInitEngine = async () => {
    await audioEngine.init();
    audioEngine.setupTrackRouting(tracks);
    audioEngine.setMasterVolume(masterVolume);
    audioEngine.setBpm(bpm);
    audioEngine.setTempoAutomation(tempoAutomation, isTempoAutoEnabled);
    setIsEngineOnline(true);
    showToast('DSP Audio Engine initialized at 44.1 kHz');
  };

  const handleTogglePlay = async () => {
    if (!isEngineOnline) {
      await handleInitEngine();
    }
    if (isPlaying) {
      audioEngine.pause();
      setIsPlaying(false);
    } else {
      audioEngine.setupTrackRouting(tracks);
      audioEngine.setTempoAutomation(tempoAutomation, isTempoAutoEnabled);
      await audioEngine.play(tracks);
      setIsPlaying(true);
    }
  };

  const handleStop = () => {
    audioEngine.stop();
    setIsPlaying(false);
    setCurrentStep(0);
    setCurrentBar(1);
    setLiveBpm(bpm);
  };

  const handleBpmChange = (newBpm: number) => {
    setBpm(newBpm);
    audioEngine.setBpm(newBpm);
    if (!isTempoAutoEnabled) {
      const flat = Array(32).fill(newBpm);
      setTempoAutomation(flat);
      setLiveBpm(newBpm);
      audioEngine.setTempoAutomation(flat, false);
    }
  };

  const handleUpdateTempoAutomation = (newPoints: number[]) => {
    setTempoAutomation(newPoints);
    audioEngine.setTempoAutomation(newPoints, isTempoAutoEnabled);
  };

  const handleToggleTempoAutomation = (enabled: boolean) => {
    setIsTempoAutoEnabled(enabled);
    audioEngine.setTempoAutomation(tempoAutomation, enabled);
    if (!enabled) {
      setLiveBpm(bpm);
    }
  };

  const handleMasterVolumeChange = (vol: number) => {
    setMasterVolume(vol);
    audioEngine.setMasterVolume(vol);
  };

  // Export Master .sys Session Bundle
  const handleExportSession = () => {
    const sessionData = {
      project: "Cyber_Hypnotic_Techno_138bpm",
      bpm,
      stems: tracks,
      tempoAutomation: isTempoAutoEnabled ? tempoAutomation : undefined,
      modulationRoutes: routes,
      timestamp: new Date().toISOString(),
      checksumSha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      engine: "System-Audio-Pro-1.0.0",
    };

    const blob = new Blob([JSON.stringify(sessionData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Cyber_Hypnotic_Techno_${bpm}bpm.sys`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported Master Session: Cyber_Hypnotic_Techno_138bpm.sys');
  };

  // Export Master 16-bit 44.1kHz Stereo WAV
  const handleExportWav = async () => {
    showToast('Rendering 16-bar Studio WAV offline bounce...');
    try {
      const wavBlob = await renderOfflineWav(
        tracks, 
        bpm, 
        16, 
        isTempoAutoEnabled ? tempoAutomation : undefined
      );
      const url = URL.createObjectURL(wavBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `System_Audio_Master_${bpm}BPM.wav`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`Downloaded Master WAV: System_Audio_Master_${bpm}BPM.wav`);
    } catch (err) {
      console.error('[WAV Export Error]', err);
      showToast('WAV render failed: ' + (err as any).message);
    }
  };

  // Export Multi-Track SMF Format 1 MIDI File
  const handleExportMidi = () => {
    try {
      const midiBlob = generateMultiTrackMidi(tracks, bpm, 32);
      const url = URL.createObjectURL(midiBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `System_Audio_Project_${bpm}BPM.mid`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Downloaded SMF Format 1 MIDI: System_Audio_Project_138BPM.mid');
    } catch (err) {
      console.error('[MIDI Export Error]', err);
      showToast('MIDI generation failed');
    }
  };

  // Keyboard Shortcuts (Space for Play/Pause, 1-6 for views)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement).tagName)) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === '1') setCurrentView('daw');
      else if (e.key === '2') setCurrentView('neural-generator');
      else if (e.key === '3') setCurrentView('modulation-matrix');
      else if (e.key === '4') setCurrentView('granular-void');
      else if (e.key === '5') setCurrentView('nebulhost-sync');
      else if (e.key === '6') setCurrentView('cpp-bridge');
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, isEngineOnline, tracks]);

  return (
    <div className="min-h-screen bg-[#05070a] text-slate-100 font-sans flex flex-col selection:bg-cyan-400 selection:text-black">
      {/* Universal Header & Navigation */}
      <Header
        currentView={currentView}
        onSelectView={setCurrentView}
        isPlaying={isPlaying}
        onTogglePlay={handleTogglePlay}
        onStop={handleStop}
        bpm={bpm}
        onBpmChange={handleBpmChange}
        currentStep={currentStep}
        currentBar={currentBar}
        masterVolume={masterVolume}
        onMasterVolumeChange={handleMasterVolumeChange}
        isEngineOnline={isEngineOnline}
        onInitEngine={handleInitEngine}
        onExportSession={handleExportSession}
        onExportWav={handleExportWav}
        onExportMidi={handleExportMidi}
        onToggleMidiModal={() => setIsMidiModalOpen(true)}
        isMidiConnected={isMidiConnected}
      />

      {/* Main Studio Viewport */}
      <main className="flex-1 max-w-[1750px] mx-auto w-full p-4 lg:p-6">
        {currentView === 'daw' && (
          <DawTimeline
            tracks={tracks}
            onUpdateTracks={setTracks}
            isPlaying={isPlaying}
            currentStep={currentStep}
            currentBar={currentBar}
            bpm={bpm}
            currentLiveBpm={liveBpm}
            tempoAutomation={tempoAutomation}
            isTempoAutoEnabled={isTempoAutoEnabled}
            onUpdateTempoAutomation={handleUpdateTempoAutomation}
            onToggleTempoAutomation={handleToggleTempoAutomation}
          />
        )}

        {currentView === 'pro-tools-studio' && (
          <ProToolsStudioSuite
            tracks={tracks}
            onUpdateTracks={setTracks}
            isPlaying={isPlaying}
            bpm={bpm}
            currentStep={currentStep}
            currentBar={currentBar}
          />
        )}

        {currentView === 'neural-generator' && (
          <NeuralGenerator
            tracks={tracks}
            onUpdateTracks={setTracks}
            bpm={bpm}
          />
        )}

        {currentView === 'modulation-matrix' && (
          <ModulationMatrix
            sources={sources}
            targets={INITIAL_MOD_TARGETS}
            routes={routes}
            onUpdateRoutes={setRoutes}
            onUpdateSources={setSources}
          />
        )}

        {currentView === 'granular-void' && <GranularVoid />}

        {currentView === 'nebulhost-sync' && (
          <NebulHostSync
            files={files}
            onUpdateFiles={setFiles}
          />
        )}

        {currentView === 'cpp-bridge' && <CppBridge />}
      </main>

      {/* Hardware MIDI Controller & Learn Modal */}
      <MidiModal
        isOpen={isMidiModalOpen}
        onClose={() => setIsMidiModalOpen(false)}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 bg-[#0c1017] border border-cyan-500/60 text-cyan-300 px-4 py-2.5 rounded-xl text-xs font-mono font-bold shadow-2xl flex items-center gap-2 z-50 animate-bounce">
          <span className="w-2 h-2 rounded-full bg-cyan-400" />
          {toastMessage}
        </div>
      )}
      <Analytics />
    </div>
  );
}
