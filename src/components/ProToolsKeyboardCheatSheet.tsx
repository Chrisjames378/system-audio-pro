import React, { useState } from 'react';
import { Keyboard, X, Search, Sparkles, Command, CheckCircle2, Zap, Radio } from 'lucide-react';

interface ProToolsKeyboardCheatSheetProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ShortcutCategory {
  category: string;
  shortcuts: Array<{ key: string; description: string; tag: string }>;
}

export const ProToolsKeyboardCheatSheet: React.FC<ProToolsKeyboardCheatSheetProps> = ({ isOpen, onClose }) => {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('All');

  if (!isOpen) return null;

  const categories: ShortcutCategory[] = [
    {
      category: 'Edit Commands & Tools (Muscle Memory)',
      shortcuts: [
        { key: 'F1 / F2 / F3 / F4', description: 'Switch Edit Mode: Shuffle, Slip, Spot, Grid', tag: 'Edit Mode' },
        { key: 'F5 / F6 / F7 / F8', description: 'Select Tool: Zoomer, Trimmer, Selector, Grabber', tag: 'Tools' },
        { key: 'F6 + F7 + F8 (or Escape)', description: 'Activate Smart Tool (3-in-1 cursor)', tag: 'Smart Tool' },
        { key: 'F9 / F10', description: 'Scrubber / Pencil Tool', tag: 'Tools' },
        { key: 'R / T', description: 'Horizontal Zoom Out / Zoom In', tag: 'Zoom' },
        { key: 'E', description: 'Zoom Toggle (expand active track height & selection)', tag: 'Zoom' },
        { key: '1 / 2 / 3 / 4 / 5', description: 'Recall Horizontal Zoom Presets 1 to 5', tag: 'Zoom' },
        { key: 'Cmd/Ctrl + E  or  B', description: 'Separate / Split Clip at Current Playhead Position', tag: 'Editing' },
        { key: 'A', description: 'Trim Clip Start from boundary to playhead cursor', tag: 'Editing' },
        { key: 'S', description: 'Trim Clip End from playhead cursor to boundary', tag: 'Editing' },
        { key: 'D', description: 'Create Fade-In from start of clip to cursor', tag: 'Fades' },
        { key: 'F', description: 'Create Crossfade across overlapping clip selection', tag: 'Fades' },
        { key: 'G', description: 'Create Fade-Out from cursor to clip boundary', tag: 'Fades' },
        { key: ', (comma) / . (period)', description: 'Nudge Clip Left / Right by current Nudge value', tag: 'Nudge' },
      ],
    },
    {
      category: 'Transport, Recording & Timecode',
      shortcuts: [
        { key: 'Spacebar  or  Num 0', description: 'Start / Stop Playback', tag: 'Transport' },
        { key: 'Num 3  or  Cmd + Space', description: 'QuickPunch / Initiate Multitrack Record', tag: 'Record' },
        { key: 'Cmd/Ctrl + K', description: 'Toggle Pre-Roll / Post-Roll State', tag: 'Transport' },
        { key: 'Shift + Space', description: 'Half-Speed Playback mode', tag: 'Transport' },
        { key: 'Return / Enter', description: 'Locate to Beginning of Session (Bar 1 | 01:00:00:00)', tag: 'Navigation' },
        { key: '. (period) + [Number] + .', description: 'Locate directly to Memory Location / Film Scene Marker', tag: 'Markers' },
        { key: 'Num /', description: 'Jump cursor to Start/End of current edit selection', tag: 'Navigation' },
      ],
    },
    {
      category: 'Multitrack Console & Channel Strip Control',
      shortcuts: [
        { key: 'Shift + R', description: 'Toggle Record-Arm on Selected Channel', tag: 'Track' },
        { key: 'Shift + S', description: 'Toggle Solo on Selected Channel', tag: 'Track' },
        { key: 'Shift + M  or  Cmd + M', description: 'Toggle Mute on Selected Channel / Clip Mute', tag: 'Track' },
        { key: 'Shift + I', description: 'Toggle Input Monitoring (Green “I” indicator)', tag: 'Track' },
        { key: 'Alt/Option + Click', description: 'Reset Fader or Knob to Unity Gain (0.0 dB / Center)', tag: 'Mixer' },
        { key: 'Alt/Option + Shift + Click', description: 'Apply action to ALL Selected Multitrack Channels', tag: 'Mixer' },
        { key: 'Cmd/Ctrl + Click on Vol Display', description: 'Toggle display between Volume (dB), Peak, and Delay Comp', tag: 'Mixer' },
      ],
    },
    {
      category: 'Post-Production & Film/TV Mixing',
      shortcuts: [
        { key: 'Ctrl + / (or Cmd+J)', description: 'Sync Audio to Video Frame TC / Jump to Next Scene Marker', tag: 'Film Sync' },
        { key: 'Opt + Cmd + B', description: 'Bounce to Disk / Multi-Stem Film Delivery Export', tag: 'Bounce' },
        { key: 'Cmd + Shift + N', description: 'Create New Multitrack Channel / 7.1.4 Atmos Bed', tag: 'Routing' },
        { key: 'Cmd + =', description: 'Toggle Mix Window / Edit Timeline Window', tag: 'Windows' },
      ],
    },
  ];

  const filteredCategories = categories.map((cat) => ({
    ...cat,
    shortcuts: cat.shortcuts.filter((s) => {
      const matchSearch =
        s.key.toLowerCase().includes(search.toLowerCase()) ||
        s.description.toLowerCase().includes(search.toLowerCase()) ||
        s.tag.toLowerCase().includes(search.toLowerCase());
      const matchCat = activeCategory === 'All' || cat.category.includes(activeCategory);
      return matchSearch && matchCat;
    }),
  })).filter((cat) => cat.shortcuts.length > 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="bg-[#080d14] border border-cyan-500/40 rounded-2xl w-full max-w-4xl max-h-[85vh] flex flex-col shadow-[0_0_50px_rgba(0,242,254,0.2)] overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-[#1a2333] flex items-center justify-between bg-[#05080e]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <Keyboard className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white font-mono tracking-wide">
                  PRO TOOLS MUSCLE MEMORY // SHORTCUTS ENGINE
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-950 text-cyan-400 border border-cyan-700/50">
                  STANDARD INDUSTRY KEY COMMANDS
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono">
                Decades of muscle memory: Single-key editing commands, QuickPunch, and tape workflow hotkeys
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-700/50 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Category Pills */}
        <div className="p-4 border-b border-[#1a2333] bg-[#090e17] flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search shortcuts (e.g. 'R / T', 'Trim', 'Fades', 'Separate', 'Record')..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-[#05070a] border border-slate-700/60 rounded-xl pl-9 pr-4 py-2 text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition"
            />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {['All', 'Edit Commands', 'Transport', 'Multitrack Console', 'Post-Production'].map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition border ${
                  activeCategory === cat
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50 shadow-sm'
                    : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Shortcuts List */}
        <div className="p-5 overflow-y-auto space-y-6 flex-1 bg-[#06090e]">
          {filteredCategories.length === 0 ? (
            <div className="text-center py-12 text-slate-500 font-mono text-xs">
              No shortcuts found matching &quot;{search}&quot;
            </div>
          ) : (
            filteredCategories.map((cat) => (
              <div key={cat.category} className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-cyan-400" />
                  <h3 className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider">
                    {cat.category}
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {cat.shortcuts.map((s, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-[#090f19] border border-[#1a2333] hover:border-cyan-500/40 transition flex items-start justify-between gap-3 group"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <kbd className="px-2.5 py-1 bg-slate-900 text-cyan-300 border border-cyan-500/30 rounded-lg text-xs font-mono font-bold shadow-inner group-hover:border-cyan-400 transition">
                            {s.key}
                          </kbd>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                            {s.tag}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 font-sans leading-relaxed pt-0.5">
                          {s.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#1a2333] bg-[#05080e] flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-slate-400">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-cyan-400" />
            <span>Keyboard Commands Focus: Pro Tools HD/Ultimate Commands Keyboard Layout active</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
              Press ? anywhere to open this sheet
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
