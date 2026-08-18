/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Hardware MIDI Controller & Learn Mapping Modal
 * Direct physical CC routing, MIDI device enumeration, and virtual controller test bench.
 */

import React, { useState, useEffect } from 'react';
import { webMidiManager } from '../audio/midiManager';
import { MidiDeviceInfo, MidiMapping } from '../types';
import { 
  Cpu, 
  X, 
  Plus, 
  Trash2, 
  Radio, 
  Sliders, 
  Volume2, 
  Activity, 
  Zap, 
  Check,
  Disc
} from 'lucide-react';

interface MidiModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpdateMappings?: (mappings: MidiMapping[]) => void;
}

export const MidiModal: React.FC<MidiModalProps> = ({ isOpen, onClose }) => {
  const [devices, setDevices] = useState<MidiDeviceInfo[]>([]);
  const [mappings, setMappings] = useState<MidiMapping[]>([]);
  const [learningId, setLearningId] = useState<string | null>(null);
  const [recentMidiActivity, setRecentMidiActivity] = useState<string | null>(null);
  const [virtualKnobVal, setVirtualKnobVal] = useState<{ [cc: number]: number }>({
    74: 0.65,
    71: 0.45,
    1: 0.70,
    7: 0.85
  });

  useEffect(() => {
    if (!isOpen) return;

    setDevices(webMidiManager.devices);
    setMappings([...webMidiManager.mappings]);

    webMidiManager.onDeviceListChange = (devs) => {
      setDevices([...devs]);
    };

    webMidiManager.onCCEvent = (cc, val, ch) => {
      setRecentMidiActivity(`CC #${cc} [CH ${ch}]: ${(val * 127).toFixed(0)} (${(val * 100).toFixed(1)}%)`);
      setVirtualKnobVal(prev => ({ ...prev, [cc]: val }));
    };

    return () => {
      webMidiManager.onDeviceListChange = null;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleStartLearn = (mappingId: string) => {
    setLearningId(mappingId);
    webMidiManager.startLearn(mappingId, ({ ccNumber, channel }) => {
      setMappings(prev => {
        const updated = prev.map(m => m.id === mappingId ? { ...m, ccNumber, channel } : m);
        webMidiManager.mappings = updated;
        return updated;
      });
      setLearningId(null);
    });
  };

  const handleAddMapping = () => {
    const newMapping: MidiMapping = {
      id: `map-${Date.now()}`,
      ccNumber: 16 + (mappings.length % 16),
      channel: 1,
      targetType: 'param',
      targetId: 'Filter_Cutoff_303',
      label: 'New Control Route',
      minVal: 0,
      maxVal: 1,
      smoothing: 0.1
    };
    const updated = [...mappings, newMapping];
    setMappings(updated);
    webMidiManager.mappings = updated;
  };

  const handleRemoveMapping = (id: string) => {
    const updated = mappings.filter(m => m.id !== id);
    setMappings(updated);
    webMidiManager.mappings = updated;
  };

  const handleVirtualTwist = (ccNumber: number, val: number) => {
    setVirtualKnobVal(prev => ({ ...prev, [ccNumber]: val }));
    webMidiManager.simulateCC(ccNumber, val, 1);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="bg-[#0c1017] border border-[#1a2333] w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 border-b border-[#1a2333] flex items-center justify-between bg-[#070a0f]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-purple-950/80 border border-purple-500/40 flex items-center justify-center text-purple-400">
              <Cpu className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold font-mono text-white flex items-center gap-2">
                DIRECT HARDWARE MIDI CONTROLLER MATRIX
                <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800">
                  WEB MIDI API 2.0
                </span>
              </h2>
              <p className="text-xs text-slate-400 font-mono">
                Auto-detected USB/DIN hardware, MIDI Learn engine, and sub-sample smoothing
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#151c28] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-5 scrollbar-thin scrollbar-thumb-slate-800">
          {/* Device List & Connection State */}
          <div className="bg-[#05070a] border border-[#1a2333] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-400 uppercase font-bold flex items-center gap-2">
                <Radio className="w-3.5 h-3.5 text-purple-400" />
                DETECTED HARDWARE MIDI INTERFACES ({devices.length})
              </span>
              {recentMidiActivity && (
                <span className="text-[10px] text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-700/50 animate-pulse">
                  {recentMidiActivity}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {devices.map((dev) => (
                <div
                  key={dev.id}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-[#0c1017] border border-[#1a2333] text-xs font-mono"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    <div>
                      <div className="text-slate-200 font-bold">{dev.name}</div>
                      <div className="text-[10px] text-slate-500">{dev.manufacturer || 'Generic USB MIDI'} ({dev.type})</div>
                    </div>
                  </div>
                  <span className="text-[10px] text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800">
                    ACTIVE
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* MIDI CC Learn & Target Mappings */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-mono font-bold text-slate-300 flex items-center gap-2">
                <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                PARAMETER ROUTING & CC ASSIGNMENTS
              </h3>
              <button
                onClick={handleAddMapping}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-400 text-xs font-mono transition border border-slate-700"
              >
                <Plus className="w-3 h-3" />
                ADD MAPPING
              </button>
            </div>

            <div className="border border-[#1a2333] rounded-xl overflow-hidden bg-[#05070a]">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-[#0c1017] border-b border-[#1a2333] text-slate-400 text-[10px]">
                  <tr>
                    <th className="p-3">LABEL / TARGET</th>
                    <th className="p-3">MIDI CC #</th>
                    <th className="p-3">CHANNEL</th>
                    <th className="p-3">TARGET PARAM</th>
                    <th className="p-3">SLEW</th>
                    <th className="p-3 text-right">ACTIONS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1a2333] text-slate-300">
                  {mappings.map((m) => {
                    const isBeingLearned = learningId === m.id;
                    return (
                      <tr key={m.id} className="hover:bg-[#0c1017]/50 transition">
                        <td className="p-3 font-bold text-white flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                          {m.label}
                        </td>
                        <td className="p-3">
                          <button
                            onClick={() => handleStartLearn(m.id)}
                            className={`px-2 py-0.5 rounded font-bold transition ${
                              isBeingLearned
                                ? 'bg-amber-500 text-black animate-pulse'
                                : 'bg-purple-950 text-purple-300 border border-purple-800/80 hover:bg-purple-900'
                            }`}
                            title="Click to MIDI Learn physical knob twist"
                          >
                            {isBeingLearned ? 'TWIST KNOB NOW...' : `CC #${m.ccNumber}`}
                          </button>
                        </td>
                        <td className="p-3 text-slate-400">CH {m.channel}</td>
                        <td className="p-3 text-cyan-400 font-mono text-[11px]">{m.targetId}</td>
                        <td className="p-3 text-slate-400">{m.smoothing * 100}%</td>
                        <td className="p-3 text-right">
                          <button
                            onClick={() => handleRemoveMapping(m.id)}
                            className="p-1 rounded text-rose-400 hover:text-rose-300 hover:bg-rose-950 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Virtual Controller Test Bench */}
          <div className="bg-[#05070a] border border-[#1a2333] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-400 uppercase font-bold flex items-center gap-2">
                <Disc className="w-3.5 h-3.5 text-cyan-400" />
                VIRTUAL MIDI HARDWARE BENCH (LIVE TEST CONTROLS)
              </span>
              <span className="text-[10px] text-slate-500 font-mono">
                Simulates real-time MIDI CC 0xB0 packets
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { cc: 74, name: 'CC 74: 303 Cutoff' },
                { cc: 71, name: 'CC 71: Lead Resonance' },
                { cc: 1, name: 'CC 1: Mod Depth' },
                { cc: 7, name: 'CC 7: Master Kick' },
              ].map((knob) => {
                const val = virtualKnobVal[knob.cc] ?? 0.5;
                return (
                  <div key={knob.cc} className="bg-[#0c1017] p-3 rounded-lg border border-[#1a2333] space-y-2">
                    <div className="text-[11px] font-mono font-bold text-slate-300 truncate">{knob.name}</div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={val}
                      onChange={(e) => handleVirtualTwist(knob.cc, parseFloat(e.target.value))}
                      className="w-full accent-cyan-400 cursor-pointer h-2 bg-slate-800 rounded-lg"
                    />
                    <div className="flex justify-between text-[10px] font-mono text-slate-500">
                      <span>0</span>
                      <span className="text-cyan-400 font-bold">{(val * 127).toFixed(0)}</span>
                      <span>127</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#1a2333] bg-[#070a0f] flex justify-between items-center text-xs font-mono">
          <span className="text-slate-500">SYSTEM-AUDIO DIRECT MIDI ENGINE // LOW JITTER BUFFERED</span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-cyan-500 text-black font-bold hover:bg-cyan-400 transition shadow-[0_0_15px_rgba(0,242,254,0.3)]"
          >
            APPLY & CLOSE
          </button>
        </div>
      </div>
    </div>
  );
};
