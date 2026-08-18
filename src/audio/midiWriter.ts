/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Standard MIDI File (SMF Format 1) Multi-Track Binary Writer
 * Encodes pattern sequences, track names, tempo, time signature, and pitch notes.
 */

import { StemTrack } from '../types';

export class MidiFileWriter {
  private static writeString(bytes: number[], str: string) {
    for (let i = 0; i < str.length; i++) {
      bytes.push(str.charCodeAt(i));
    }
  }

  private static writeUint32(bytes: number[], val: number) {
    bytes.push((val >> 24) & 0xff);
    bytes.push((val >> 16) & 0xff);
    bytes.push((val >> 8) & 0xff);
    bytes.push(val & 0xff);
  }

  private static writeUint16(bytes: number[], val: number) {
    bytes.push((val >> 8) & 0xff);
    bytes.push(val & 0xff);
  }

  private static writeVarLen(bytes: number[], val: number) {
    let buffer = val & 0x7f;
    while ((val >>= 7)) {
      buffer <<= 8;
      buffer |= (val & 0x7f) | 0x80;
    }
    while (true) {
      bytes.push(buffer & 0xff);
      if (buffer & 0x80) buffer >>= 8;
      else break;
    }
  }

  /**
   * Generates a Standard MIDI File Format 1 (multi-track) from StemTracks
   */
  public static createMidiFile(tracks: StemTrack[], bpm: number = 138, totalBars: number = 2): Uint8Array {
    const ticksPerQuarterNote = 480; // Standard PPQ
    const ticksPer16th = ticksPerQuarterNote / 4; // 120 ticks per 16th step
    const stepsTotal = totalBars * 16;

    const midiBytes: number[] = [];

    // 1. Header Chunk 'MThd'
    this.writeString(midiBytes, 'MThd');
    this.writeUint32(midiBytes, 6); // header length = 6
    this.writeUint16(midiBytes, 1); // Format 1: Multi-track synchronous
    this.writeUint16(midiBytes, tracks.length + 1); // Track count (Conductor Track + Stem Tracks)
    this.writeUint16(midiBytes, ticksPerQuarterNote); // Time division

    // 2. Conductor / Tempo Track
    const tempoTrackBytes: number[] = [];
    
    // Track Name Meta Event
    this.writeVarLen(tempoTrackBytes, 0); // delta time = 0
    tempoTrackBytes.push(0xff, 0x03); // Meta: Track Name
    const trackName = "Cyber_Tempo_Conductor";
    this.writeVarLen(tempoTrackBytes, trackName.length);
    this.writeString(tempoTrackBytes, trackName);

    // Set Tempo Meta Event (microseconds per quarter note)
    const microsecsPerQuarter = Math.round(60000000 / bpm);
    this.writeVarLen(tempoTrackBytes, 0);
    tempoTrackBytes.push(0xff, 0x51, 0x03);
    tempoTrackBytes.push((microsecsPerQuarter >> 16) & 0xff);
    tempoTrackBytes.push((microsecsPerQuarter >> 8) & 0xff);
    tempoTrackBytes.push(microsecsPerQuarter & 0xff);

    // Time Signature Meta Event (4/4)
    this.writeVarLen(tempoTrackBytes, 0);
    tempoTrackBytes.push(0xff, 0x58, 0x04, 0x04, 0x02, 0x18, 0x08);

    // End of Track
    this.writeVarLen(tempoTrackBytes, stepsTotal * ticksPer16th);
    tempoTrackBytes.push(0xff, 0x2f, 0x00);

    // Write Conductor Track to stream
    this.writeString(midiBytes, 'MTrk');
    this.writeUint32(midiBytes, tempoTrackBytes.length);
    for (const b of tempoTrackBytes) midiBytes.push(b);

    // 3. Render Each Instrument Track
    tracks.forEach((track, trackIdx) => {
      const trackBytes: number[] = [];
      const midiChannel = track.category === 'kick' || track.category === 'perc' ? 9 : (trackIdx % 15); // Channel 10 for drums

      // Track Name
      this.writeVarLen(trackBytes, 0);
      trackBytes.push(0xff, 0x03);
      this.writeVarLen(trackBytes, track.name.length);
      this.writeString(trackBytes, track.name);

      // Base MIDI Root Notes per category
      let baseNote = 60; // C4
      if (track.category === 'kick') baseNote = 36; // C1 / General MIDI Bass Drum 1
      else if (track.category === 'bass') baseNote = 36; // C2 (36)
      else if (track.category === 'lead') baseNote = 60; // C4
      else if (track.category === 'perc') baseNote = 42; // Closed Hat / Rim
      else if (track.category === 'void') baseNote = 48; // C3
      else if (track.category === 'neural') baseNote = 67; // G4

      let lastEventTick = 0;

      // Note event scheduling
      const pattern = track.pattern || [];
      const pitches = track.pitchPattern || [];

      for (let step = 0; step < stepsTotal; step++) {
        const stepInPattern = step % pattern.length;
        const isActive = pattern[stepInPattern];

        if (isActive && !track.mute) {
          const semitoneOffset = pitches[stepInPattern] || 0;
          const noteNumber = Math.max(0, Math.min(127, baseNote + semitoneOffset));
          const velocity = Math.round(Math.max(1, Math.min(127, track.volume * 115)));

          const noteStartTick = step * ticksPer16th;
          const noteDurationTicks = Math.round(ticksPer16th * 0.85); // Staccato / Gate length
          const noteEndTick = noteStartTick + noteDurationTicks;

          // Note ON
          const deltaOn = noteStartTick - lastEventTick;
          this.writeVarLen(trackBytes, deltaOn);
          trackBytes.push(0x90 | (midiChannel & 0x0f), noteNumber, velocity);
          lastEventTick = noteStartTick;

          // Note OFF
          const deltaOff = noteEndTick - lastEventTick;
          this.writeVarLen(trackBytes, deltaOff);
          trackBytes.push(0x80 | (midiChannel & 0x0f), noteNumber, 0x00);
          lastEventTick = noteEndTick;
        }
      }

      // End of Track
      const finalDelta = Math.max(0, (stepsTotal * ticksPer16th) - lastEventTick);
      this.writeVarLen(trackBytes, finalDelta);
      trackBytes.push(0xff, 0x2f, 0x00);

      // Write Track Chunk
      this.writeString(midiBytes, 'MTrk');
      this.writeUint32(midiBytes, trackBytes.length);
      for (const b of trackBytes) midiBytes.push(b);
    });

    return new Uint8Array(midiBytes);
  }

  public static downloadMidi(tracks: StemTrack[], bpm: number, filename?: string) {
    const bytes = this.createMidiFile(tracks, bpm, 2);
    const blob = new Blob([bytes], { type: 'audio/midi' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || `Cyber_Session_${bpm}BPM_Multitrack.mid`;
    a.click();
    URL.revokeObjectURL(url);
  }
}

export function generateMultiTrackMidi(
  tracks: StemTrack[], 
  bpm: number = 138, 
  totalBars: number = 2
): Blob {
  const bytes = MidiFileWriter.createMidiFile(tracks, bpm, totalBars);
  return new Blob([bytes], { type: 'audio/midi' });
}

