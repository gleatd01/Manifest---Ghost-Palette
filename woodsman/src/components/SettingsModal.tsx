import React from 'react';
import { Volume2, VolumeX, Save, LogOut, RefreshCw, X } from 'lucide-react';
import { CharacterSave } from '../types/game';

interface SettingsModalProps {
  save: CharacterSave;
  onlineStatus: 'connected' | 'offline' | 'connecting';
  onUpdateSettings: (patch: Partial<CharacterSave['settings']>) => void;
  onSaveNow: () => void;
  onSwitchClass: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  save,
  onlineStatus,
  onUpdateSettings,
  onSaveNow,
  onSwitchClass,
  onClose
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-3 backdrop-blur-xs">
      <div className="wood-panel safe-bottom flex max-h-[92dvh] w-full max-w-md flex-col rounded-xl overflow-hidden">
        <div className="flex shrink-0 items-center justify-between border-b border-amber-700/60 px-4 py-3">
          <h2 className="text-base font-black text-amber-200">Settings &amp; Frontier Controls</h2>
          <button type="button" onClick={onClose} className="rounded p-1 text-stone-300 hover:bg-white/10 hover:text-white">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between rounded-md border border-stone-700 bg-black/40 px-3 py-2">
            <div>
              <div className="font-bold text-amber-100">Multiplayer Link</div>
              <div className="text-[10.5px] text-stone-400">Manifest Socket.IO realm sync</div>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                onlineStatus === 'connected'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
              }`}
            >
              {onlineStatus === 'connected' ? '● Live Connected' : onlineStatus === 'connecting' ? 'Connecting...' : 'Local Fallback'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onUpdateSettings({ sfx: !save.settings.sfx })}
            className="flex w-full items-center justify-between rounded-md border border-stone-700 bg-black/40 px-3 py-2 hover:border-amber-500/60"
          >
            <div className="flex items-center gap-2 font-bold text-amber-100">
              {save.settings.sfx ? <Volume2 size={16} className="text-emerald-400" /> : <VolumeX size={16} className="text-rose-400" />}
              <span>Sound Effects (Web Audio)</span>
            </div>
            <span className={save.settings.sfx ? 'text-emerald-300 font-bold' : 'text-stone-400'}>
              {save.settings.sfx ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ autoLoot: !save.settings.autoLoot })}
            className="flex w-full items-center justify-between rounded-md border border-stone-700 bg-black/40 px-3 py-2 hover:border-amber-500/60"
          >
            <span className="font-bold text-amber-100">Auto-Loot Nearby Drops</span>
            <span className={save.settings.autoLoot ? 'text-emerald-300 font-bold' : 'text-stone-400'}>
              {save.settings.autoLoot ? 'ON' : 'OFF'}
            </span>
          </button>

          <div className="flex items-center justify-between rounded-md border border-stone-700 bg-black/40 px-3 py-2">
            <span className="font-bold text-amber-100">Touch Controls</span>
            <div className="flex gap-1">
              {(['auto', 'on', 'off'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onUpdateSettings({ touchControls: mode })}
                  className={`rounded px-2 py-0.5 text-[10.5px] font-bold uppercase ${
                    save.settings.touchControls === mode
                      ? 'bg-amber-500 text-black'
                      : 'bg-stone-800 text-stone-300'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-md border border-amber-900/50 bg-black/35 p-2.5 text-[11px] text-stone-300 space-y-1">
            <div className="font-bold text-amber-200">Mobile Touch Controls</div>
            <div>Left Thumbstick: Drag left/right to move; push up/down for ladders or drop-through.</div>
            <div>Right Action Pad: Hold <b>ATK</b> for continuous combos; tap <b>JUMP</b> and Skills 2–6.</div>
          </div>

          <div className="rounded-md border border-amber-900/50 bg-black/35 p-2.5 text-[11px] text-stone-300 space-y-1">
            <div className="font-bold text-amber-200">Keyboard Controls</div>
            <div>`A/D` or `←/→` Move • `W/S` or `↑/↓` Climb • `Space/K` Jump / Double-Jump (`S+Space` Drop)</div>
            <div>`1–6` Skills • `7/8/9` Consumables • `E` Interact / Portal / Harvest</div>
            <div>`C` Character • `B/I` Bag • `M` World &amp; Duels • `Esc` Close</div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={onSaveNow}
              className="flex items-center justify-center gap-1.5 rounded-md border border-emerald-500/60 bg-emerald-900/40 py-2 font-bold text-emerald-200 hover:bg-emerald-800/50"
            >
              <Save size={14} /> Save Now
            </button>
            <button
              type="button"
              onClick={onSwitchClass}
              className="flex items-center justify-center gap-1.5 rounded-md border border-amber-500/60 bg-amber-900/35 py-2 font-bold text-amber-200 hover:bg-amber-800/45"
            >
              <RefreshCw size={14} /> New / Switch Class
            </button>
          </div>

          <a
            href="/"
            className="flex w-full items-center justify-center gap-1.5 rounded-md border border-stone-600 bg-stone-900/70 py-2 font-bold text-stone-200 hover:border-amber-400 hover:text-white"
          >
            <LogOut size={14} /> Return to Manifest Workspace
          </a>
        </div>
      </div>
    </div>
  );
};
