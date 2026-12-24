import { useMemo, useState } from 'react';
import { RefreshCw, Sparkles, Users, X } from 'lucide-react';
import { DaoCompanionCandidate, DerivedCultivationStats } from '../types/game';
import { ELEMENTS, getRealmByIndex } from '../data/realms';
import { PHYSIQUE_MAP, RARITY_STYLES } from '../data/physiques';
import { generateCultivatorName } from '../data/names';
import { CultivatorPortrait } from './CultivatorPortrait';

interface GenerationModalProps {
  open: boolean;
  stats: DerivedCultivationStats;
  generation: number;
  getCandidates: () => DaoCompanionCandidate[];
  onConfirm: (companion: DaoCompanionCandidate, heirName: string) => void;
  onClose: () => void;
}

export function GenerationModal({
  open,
  stats,
  generation,
  getCandidates,
  onConfirm,
  onClose
}: GenerationModalProps) {
  const [seed, setSeed] = useState(0);
  const candidates = useMemo(() => (open ? getCandidates() : []), [open, seed, getCandidates]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [heirName, setHeirName] = useState(() => generateCultivatorName('Ye'));

  if (!open) return null;

  const chosen = candidates[selectedIdx] || candidates[0];
  const rebirthGain = 15 + stats.self.realmIndex * 8;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink-900/60 backdrop-blur-[2px] p-2 sm:items-center"
      onClick={onClose}
    >
      <div
        className="animate-slide-up parchment-panel ink-brush-border flex max-h-[92vh] w-full max-w-[450px] flex-col rounded-2xl p-4 text-ink-900 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2 border-b border-ink-700/15 pb-2.5 shrink-0">
          <div>
            <div className="inline-flex items-center gap-1 rounded-full bg-imperial-100 border border-imperial-400 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-imperial-600">
              <Users className="h-3 w-3" />
              <span>Generation {generation + 1} Ceremony</span>
            </div>
            <h2 className="mt-1 font-serif text-lg font-bold">Found Next Generation</h2>
            <p className="text-[10.5px] text-ink-600">
              Enshrine <strong>{stats.self.name}</strong> ({stats.realm.shortTag}) for a permanent{' '}
              <strong className="text-jade-600">+{rebirthGain}% Ancestral Qi</strong> legacy.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-ink-700/20 bg-parchment-200 p-1 text-ink-700 hover:bg-parchment-300"
            aria-label="Close generation modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="scroll-paper mt-3 flex-1 space-y-2.5 overflow-y-auto pr-0.5">
          {/* Heir Name */}
          <div className="rounded-xl border border-ink-700/15 bg-parchment-50/95 p-2.5">
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-ink-500">
              Heir Name (Generation {generation + 1})
            </label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={heirName}
                onChange={(e) => setHeirName(e.target.value)}
                maxLength={24}
                placeholder="Enter heir name"
                className="flex-1 rounded-lg border border-ink-700/20 bg-parchment-100 px-2.5 py-1.5 text-xs font-bold text-ink-900 focus:border-jade-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setHeirName(generateCultivatorName())}
                className="rounded-lg border border-ink-700/20 bg-parchment-200 px-2 text-ink-700 hover:bg-parchment-300"
                title="Randomize heir name"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between px-0.5">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-ink-600">
              Choose Dao Companion
            </span>
            <button
              type="button"
              onClick={() => {
                setSeed((s) => s + 1);
                setSelectedIdx(0);
              }}
              className="inline-flex items-center gap-1 text-[10px] font-bold text-jade-600 hover:underline"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Seek Others</span>
            </button>
          </div>

          {/* 3 Candidate Cards */}
          {candidates.map((cand, idx) => {
            const active = idx === selectedIdx;
            const realm = getRealmByIndex(cand.realmIndex);
            return (
              <button
                key={cand.id}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className={`w-full rounded-xl border-2 p-2.5 text-left transition-all ${
                  active
                    ? 'border-imperial-500 bg-imperial-100/55 shadow-sm'
                    : 'border-ink-700/15 bg-parchment-50/90 hover:border-jade-500/50'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <CultivatorPortrait
                    avatar={cand.avatar}
                    realmIndex={cand.realmIndex}
                    physiqueIds={cand.physiqueIds}
                    size={54}
                    uid={`cand_${cand.id}`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif text-[13px] font-bold text-ink-900">
                        {cand.name}
                      </span>
                      <span
                        className="shrink-0 rounded-full px-1.5 py-px text-[9px] font-bold text-parchment-50"
                        style={{ backgroundColor: realm.robeAccentHex }}
                      >
                        {realm.shortTag}
                      </span>
                    </div>
                    <p className="text-[10px] font-medium text-ink-500">{cand.title}</p>

                    <div className="mt-1 flex flex-wrap gap-1">
                      {cand.roots.map((root) => {
                        const el = ELEMENTS[root];
                        return (
                          <span
                            key={root}
                            className={`rounded-full border px-1.5 py-px text-[9px] font-bold ${el.bgClass} ${el.textClass} ${el.borderClass}`}
                          >
                            {el.cn} {el.label}
                          </span>
                        );
                      })}
                      {cand.physiqueIds.map((pid) => {
                        const t = PHYSIQUE_MAP[pid];
                        if (!t) return null;
                        return (
                          <span
                            key={pid}
                            className={`rounded-full border px-1.5 py-px text-[8.5px] font-bold ${RARITY_STYLES[t.rarity].pillClass}`}
                          >
                            {t.name}
                          </span>
                        );
                      })}
                    </div>

                    {cand.rootSynergyHint && (
                      <div className="mt-1 inline-flex items-center gap-1 rounded bg-jade-100/90 px-1.5 py-0.5 text-[9px] font-bold text-jade-700">
                        <Sparkles className="h-2.5 w-2.5" />
                        <span>{cand.rootSynergyHint}</span>
                      </div>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex gap-2 border-t border-ink-700/15 pt-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-ink-700/20 bg-parchment-200 px-3.5 py-2 text-xs font-bold text-ink-700 hover:bg-parchment-300"
          >
            Later
          </button>
          <button
            type="button"
            disabled={!chosen}
            onClick={() => {
              if (!chosen) return;
              onConfirm(chosen, heirName);
              onClose();
            }}
            className="flex-1 rounded-xl bg-gradient-to-r from-imperial-500 to-cinnabar-500 py-2 text-xs font-bold text-parchment-50 shadow-glow-gold hover:brightness-105 active:scale-[0.99]"
          >
            Awaken Heir &amp; Begin Gen {generation + 1}
          </button>
        </div>
      </div>
    </div>
  );
}
