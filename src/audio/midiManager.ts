/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Web MIDI API Manager & Controller Mapping Engine
 * Auto-detects physical MIDI controllers, supports MIDI Learn for knobs/faders,
 * and routes real-time CC parameters to synth and modulation destinations.
 */

import { MidiDeviceInfo, MidiMapping } from '../types';

export type MidiControlChangeCallback = (ccNumber: number, value: number, channel: number) => void;
export type MidiNoteCallback = (note: number, velocity: number, isNoteOn: boolean, channel: number) => void;

export class WebMidiManager {
  private midiAccess: any | null = null;
  private isSupported: boolean = false;
  private isLearning: boolean = false;
  private learnTargetId: string | null = null;
  private learnCallback: ((mapping: { ccNumber: number; channel: number }) => void) | null = null;
  
  public devices: MidiDeviceInfo[] = [];
  public mappings: MidiMapping[] = [
    { id: 'm1', ccNumber: 74, channel: 1, targetType: 'param', targetId: 'Filter_Cutoff_303', label: '303 Cutoff Filter', minVal: 0, maxVal: 1, smoothing: 0.15 },
    { id: 'm2', ccNumber: 71, channel: 1, targetType: 'param', targetId: 'Modular_Lead_Resonance', label: 'Lead Resonance Q', minVal: 0, maxVal: 1, smoothing: 0.1 },
    { id: 'm3', ccNumber: 1, channel: 1, targetType: 'mod-route', targetId: 'route_ws', label: 'Neural Stream Mod Depth', minVal: -1, maxVal: 1, smoothing: 0.2 },
    { id: 'm4', ccNumber: 7, channel: 1, targetType: 'fader', targetId: 'track-1', label: 'Master Kick Level', minVal: 0, maxVal: 1, smoothing: 0.05 },
  ];

  public onCCEvent: MidiControlChangeCallback | null = null;
  public onNoteEvent: MidiNoteCallback | null = null;
  public onDeviceListChange: ((devices: MidiDeviceInfo[]) => void) | null = null;

  constructor() {
    this.checkSupportAndInit();
  }

  public async checkSupportAndInit(): Promise<boolean> {
    if (typeof navigator !== 'undefined' && 'requestMIDIAccess' in navigator) {
      try {
        const access = await navigator.requestMIDIAccess({ sysex: false });
        this.midiAccess = access;
        this.isSupported = true;

        this.updateDeviceList();

        // Listen for connection / disconnection of MIDI hardware
        access.onstatechange = () => {
          this.updateDeviceList();
        };

        // Attach listeners to all current inputs
        this.bindInputs();
        return true;
      } catch (err) {
        console.warn('[WebMIDI] Access denied or unsupported:', err);
        this.setupVirtualFallbackDevices();
        return false;
      }
    } else {
      this.setupVirtualFallbackDevices();
      return false;
    }
  }

  private setupVirtualFallbackDevices() {
    this.devices = [
      { id: 'virt-1', name: 'Virtual USB-MIDI Interface', manufacturer: 'System-Audio Core', state: 'connected', type: 'input' },
      { id: 'virt-2', name: 'Virtual Neural Stream Bus', manufacturer: 'AI Matrix', state: 'connected', type: 'input' }
    ];
    if (this.onDeviceListChange) this.onDeviceListChange(this.devices);
  }

  private updateDeviceList() {
    if (!this.midiAccess) return;

    const list: MidiDeviceInfo[] = [];
    this.midiAccess.inputs.forEach((input) => {
      list.push({
        id: input.id,
        name: input.name || 'Generic MIDI Device',
        manufacturer: input.manufacturer || 'Hardware Vendor',
        state: input.state,
        type: 'input'
      });
    });

    this.midiAccess.outputs.forEach((output) => {
      list.push({
        id: output.id,
        name: output.name || 'Generic MIDI Out',
        manufacturer: output.manufacturer || 'Hardware Vendor',
        state: output.state,
        type: 'output'
      });
    });

    this.devices = list;
    if (this.onDeviceListChange) this.onDeviceListChange(this.devices);
    this.bindInputs();
  }

  private bindInputs() {
    if (!this.midiAccess) return;

    this.midiAccess.inputs.forEach((input: any) => {
      input.onmidimessage = (event: any) => {
        this.handleMidiMessage(event.data);
      };
    });
  }


  public handleMidiMessage(data: Uint8Array | number[]) {
    if (!data || data.length < 2) return;

    const statusByte = data[0];
    const messageType = statusByte & 0xf0;
    const channel = (statusByte & 0x0f) + 1;

    // Control Change (0xB0)
    if (messageType === 0xb0 && data.length >= 3) {
      const ccNumber = data[1];
      const rawValue = data[2]; // 0 to 127
      const normalizedValue = rawValue / 127.0;

      // Handle MIDI Learn
      if (this.isLearning && this.learnCallback) {
        this.learnCallback({ ccNumber, channel });
        this.isLearning = false;
        this.learnTargetId = null;
        this.learnCallback = null;
      }

      // Notify callback
      if (this.onCCEvent) {
        this.onCCEvent(ccNumber, normalizedValue, channel);
      }
    }

    // Note On (0x90) / Note Off (0x80)
    if ((messageType === 0x90 || messageType === 0x80) && data.length >= 3) {
      const noteNumber = data[1];
      const velocity = data[2] / 127.0;
      const isNoteOn = messageType === 0x90 && velocity > 0;

      if (this.onNoteEvent) {
        this.onNoteEvent(noteNumber, velocity, isNoteOn, channel);
      }
    }
  }

  /**
   * Start MIDI Learn for a specific parameter or fader
   */
  public startLearn(targetId: string, onLearned: (mapping: { ccNumber: number; channel: number }) => void) {
    this.isLearning = true;
    this.learnTargetId = targetId;
    this.learnCallback = onLearned;
  }

  public cancelLearn() {
    this.isLearning = false;
    this.learnTargetId = null;
    this.learnCallback = null;
  }

  public getIsLearning(): { learning: boolean; targetId: string | null } {
    return { learning: this.isLearning, targetId: this.learnTargetId };
  }

  public addOrUpdateMapping(mapping: MidiMapping) {
    const existingIdx = this.mappings.findIndex(m => m.id === mapping.id || (m.ccNumber === mapping.ccNumber && m.channel === mapping.channel));
    if (existingIdx >= 0) {
      this.mappings[existingIdx] = mapping;
    } else {
      this.mappings.push(mapping);
    }
  }

  public removeMapping(id: string) {
    this.mappings = this.mappings.filter(m => m.id !== id);
  }

  /**
   * Simulate a MIDI CC turn for testing when no physical device is connected
   */
  public simulateCC(ccNumber: number, normalizedValue: number, channel: number = 1) {
    const rawVal = Math.round(Math.max(0, Math.min(127, normalizedValue * 127)));
    this.handleMidiMessage(new Uint8Array([0xb0 | ((channel - 1) & 0x0f), ccNumber, rawVal]));
  }
}

export const webMidiManager = new WebMidiManager();
