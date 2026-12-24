import React, { useState } from 'react';
import { ClassId } from '../types/game';
import { CLASS_LIST } from '../data/classes';
import { PortraitSvg, SkillIcon } from './ItemIcons';

interface ClassSelectModalProps {
  defaultName: string;
  onConfirm: (charName: string, classId: ClassId) => void;
  onCancel?: () => void;
}

export const ClassSelectModal: React.FC<ClassSelectModalProps> = ({ defaultName, onConfirm, onCancel }) => {
  const [name, setName] = useState(defaultName || 'Trailblazer');
  const [selected, setSelected] = useState<ClassId>('woodsman');
  const activeCls = CLASS_LIST.find((c) => c.id === selected) || CLASS_LIST[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm(name.trim() || 'Trailblazer', selected);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="wood-panel safe-bottom flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-xl"
      >
        <div className="border-b border-amber-700/60 bg-gradient-to-r from-stone-900 via-amber-950/60 to-stone-900 px-5 py-3.5 text-center">
          <h1 className="text-xl font-black tracking-wide text-amber-300 text-shadow-ink sm:text-2xl">
            Woodsman: Frontier Dao
          </h1>
          <p className="mt-0.5 text-xs text-stone-300">
            American backcountry survival meets LitRPG &amp; Dao cultivation • Real-time Manifest Multiplayer
          </p>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center">
            <label className="text-xs font-bold uppercase tracking-wider text-amber-200 sm:w-32">
              Trail Name
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={24}
              placeholder="Enter pioneer name..."
              className="flex-1 rounded-md border border-amber-600/70 bg-black/60 px-3 py-2 text-sm font-bold text-amber-100 outline-none focus:border-amber-300"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {CLASS_LIST.map((cls) => {
              const isSel = cls.id === selected;
              return (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => setSelected(cls.id)}
                  className={`flex flex-col items-center rounded-lg border-2 p-3 text-center transition ${
                    isSel
                      ? 'border-amber-300 bg-amber-950/45 shadow-lg shadow-amber-500/20'
                      : 'border-stone-700 bg-black/40 hover:border-amber-600/70'
                  }`}
                >
                  <div className="mb-2 overflow-hidden rounded-lg border border-amber-500/50">
                    <PortraitSvg classId={cls.id} size={58} />
                  </div>
                  <div className="text-sm font-black text-amber-100">{cls.name}</div>
                  <div className="text-[10.5px] font-semibold text-emerald-300">{cls.daoPath}</div>
                </button>
              );
            })}
          </div>

          {/* Active class preview */}
          <div className="rounded-lg border border-amber-700/50 bg-black/45 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-black text-amber-200">
                  {activeCls.name} — <span className="text-amber-400">{activeCls.title}</span>
                </h2>
                <div className="text-xs font-semibold text-emerald-300">{activeCls.traitLabel}</div>
              </div>
              <div className="flex gap-2 text-[11px] font-bold text-stone-200">
                <span>MGT {activeCls.baseStats.might}</span>
                <span>AGI {activeCls.baseStats.agility}</span>
                <span>GRT {activeCls.baseStats.grit}</span>
                <span>SPR {activeCls.baseStats.spirit}</span>
                <span>LCK {activeCls.baseStats.luck}</span>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-stone-300">{activeCls.lore}</p>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {activeCls.skills.map((sk) => (
                <div key={sk.id} className="flex items-center gap-2 rounded border border-stone-700/80 bg-stone-950/70 p-1.5">
                  <SkillIcon iconKey={sk.iconKey} color={sk.color} size={28} />
                  <div className="min-w-0">
                    <div className="truncate text-[10.5px] font-bold text-amber-100">{sk.name}</div>
                    <div className="truncate text-[9.5px] text-stone-400">Qi {sk.qiCost} • {sk.cooldown}s</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="safe-bottom flex items-center justify-between gap-3 border-t border-amber-700/60 bg-black/50 px-5 py-3">
          {onCancel ? (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-md border border-stone-600 px-4 py-2 text-xs font-bold text-stone-200 hover:border-stone-400"
            >
              Cancel
            </button>
          ) : (
            <span className="text-[11px] text-amber-200/80">Starts with a Small Frontier Supply Chest in Bag!</span>
          )}
          <button
            type="submit"
            className="rounded-md border border-amber-300 bg-gradient-to-b from-amber-500 to-amber-700 px-6 py-2 text-sm font-black text-stone-950 shadow-lg hover:brightness-110"
          >
            Enter the Frontier ▶
          </button>
        </div>
      </form>
    </div>
  );
};
