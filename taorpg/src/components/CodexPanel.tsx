import { useState, ChangeEvent, useRef } from 'react';
import { Download, HelpCircle, Lock, RotateCcw, Upload } from 'lucide-react';
import { GameState, MeritId } from '../types/game';
import { ELEMENTS, REALMS } from '../data/realms';
import { PHYSIQUES, RARITY_STYLES } from '../data/physiques';
import {
  SECRET_REALMS,
  SPIRIT_ARTIFACTS,
  SPIRIT_BEASTS,
  evaluateMeridianBonuses,
  getDaoAlignment,
  getDaoHeartState
} from '../data/xianxia';
import { MeritsAndHonorsView, QuestsView } from './MeritsQuestsPanel';
import { WILD_MONSTERS, WORLD_CAMPAIGN_REGIONS } from '../data/worldJourney';

interface CodexPanelProps {
  state: GameState;
  onClaimQuest: (scope: 'daily' | 'weekly', questId: string) => void;
  onUpgradeMerit: (meritId: MeritId) => void;
  onRespecMerits: () => void;
  onExportSave: () => string;
  onImportSave: (json: string) => boolean;
  onResetSave: () => void;
  onToast: (msg: string, tone?: 'jade' | 'gold' | 'crimson' | 'mythic') => void;
  onOpenHelp: () => void;
}

type CodexSubTab = 'quests' | 'merits' | 'physiques' | 'realms' | 'legacy' | 'save';

export function CodexPanel({
  state,
  onClaimQuest,
  onUpgradeMerit,
  onRespecMerits,
  onExportSave,
  onImportSave,
  onResetSave,
  onToast,
  onOpenHelp
}: CodexPanelProps) {
  const [subTab, setSubTab] = useState<CodexSubTab>('physiques');
  const [pasteText, setPasteText] = useState('');
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const discoveredSet = new Set(state.discoveredPhysiqueIds);

  const handleDownload = () => {
    const json = onExportSave();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `taorpg-lineage-gen${state.generation}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('Save scroll exported!', 'jade');
  };

  const handleCopy = async () => {
    const json = onExportSave();
    try {
      await navigator.clipboard.writeText(json);
      onToast('Save JSON copied to clipboard.', 'jade');
    } catch {
      setPasteText(json);
      onToast('Save JSON placed in box below.', 'gold');
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then((txt) => {
      onImportSave(txt);
    });
    e.target.value = '';
  };

  // Pentagon positions for Wu Xing inline SVG chart
  const pentagonNodes = [
    { el: 'wood' as const, x: 110, y: 24 },
    { el: 'fire' as const, x: 186, y: 79 },
    { el: 'earth' as const, x: 157, y: 168 },
    { el: 'metal' as const, x: 63, y: 168 },
    { el: 'water' as const, x: 34, y: 79 }
  ];

  return (
    <div className="scroll-paper flex flex-1 flex-col gap-3 overflow-y-auto px-3 py-3">
      {/* Sub-tabs + Help button */}
      <div className="flex items-start gap-1.5">
        <div className="grid flex-1 grid-cols-3 gap-1 rounded-xl border border-ink-700/15 bg-parchment-200/85 p-1">
          {(
            [
              { id: 'quests', label: 'Quests' },
              {
                id: 'merits',
                label: state.meritPoints > 0 ? `Merits (${state.meritPoints})` : 'Merits'
              },
              { id: 'physiques', label: 'Physiques' },
              { id: 'realms', label: 'Realms' },
              { id: 'legacy', label: 'Legacy' },
              { id: 'save', label: 'Save' }
            ] as { id: CodexSubTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`rounded-lg py-1.5 text-[10px] font-bold transition-colors ${
                subTab === tab.id
                  ? 'bg-parchment-50 text-ink-900 shadow-sm border border-ink-700/15'
                  : 'text-ink-500 hover:text-ink-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onOpenHelp}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-jade-500/35 bg-jade-100/80 text-jade-700 hover:bg-jade-100 transition-colors"
          title="Codex, Quests, Merits & Save Scroll Help"
          aria-label="Codex Help"
        >
          <HelpCircle className="h-4 w-4" />
        </button>
      </div>

      {subTab === 'quests' && <QuestsView state={state} onClaimQuest={onClaimQuest} />}

      {subTab === 'merits' && (
        <MeritsAndHonorsView
          state={state}
          onUpgradeMerit={onUpgradeMerit}
          onRespecMerits={onRespecMerits}
        />
      )}

      {subTab === 'physiques' && (
        <div className="flex flex-col gap-2">
          {PHYSIQUES.map((trait) => {
            const discovered = discoveredSet.has(trait.id);
            const style = RARITY_STYLES[trait.rarity];
            return (
              <div
                key={trait.id}
                className={`rounded-xl border p-2.5 transition-all ${
                  discovered
                    ? `${style.borderClass} bg-parchment-50/95`
                    : 'border-ink-700/15 bg-parchment-200/60 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  {discovered ? (
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${style.pillClass}`}>
                      {trait.name}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-ink-700/20 bg-parchment-300 px-2 py-0.5 text-[10px] font-bold text-ink-500">
                      <Lock className="h-2.5 w-2.5" />
                      Undiscovered ({style.label})
                    </span>
                  )}
                  <span className="text-[9.5px] font-bold uppercase tracking-wider text-ink-500">
                    {style.label}
                  </span>
                </div>
                <p className="mt-1.5 text-[10.5px] text-ink-600">
                  {discovered
                    ? trait.description
                    : 'Pass down bloodlines across generations or awaken ancestral events to reveal this physique.'}
                </p>
                {discovered && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5 text-[9.5px] font-semibold">
                    <span className="text-jade-600">+{trait.qiBonusPct}% Qi</span>
                    <span className="text-imperial-600">+{trait.clickBonusPct}% Click</span>
                    <span className="text-mythic-600">
                      +{Math.round(trait.breakthroughBonus * 100)}% BT
                    </span>
                    <span className="text-cinnabar-600">+{trait.combatBonusPct}% Combat</span>
                    <span className="text-ink-600">+{trait.lifespanBonus} Lifespan</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'realms' && (
        <div className="flex flex-col gap-3">
          {/* Wu Xing Resonance Chart */}
          <section className="parchment-panel rounded-2xl p-3 text-center">
            <h3 className="font-serif text-sm font-bold text-ink-900">Elemental Generating Cycle</h3>
            <p className="text-[10px] text-ink-500 mt-0.5">
              Parent → Child matching cycles grant +18% Ancestral Resonance Qi
            </p>
            <svg viewBox="0 0 220 198" className="mx-auto mt-1 h-[170px] w-[195px]" aria-hidden="true">
              <polygon
                points="110,24 186,79 157,168 63,168 34,79"
                fill="none"
                stroke="#1f7a5c"
                strokeWidth="2"
                strokeDasharray="5 3"
                opacity="0.7"
              />
              {/* Overcoming inner star */}
              <polygon
                points="110,24 157,168 34,79 186,79 63,168"
                fill="none"
                stroke="#b53a2d"
                strokeWidth="1"
                opacity="0.3"
              />
              {pentagonNodes.map((n) => {
                const el = ELEMENTS[n.el];
                return (
                  <g key={n.el}>
                    <circle cx={n.x} cy={n.y} r="19" fill="#fbf9f4" stroke={el.strokeHex} strokeWidth="2.5" />
                    <text x={n.x} y={n.y + 1} textAnchor="middle" fill={el.strokeHex} fontSize="13" fontWeight="700">
                      {el.cn}
                    </text>
                    <text x={n.x} y={n.y + 12} textAnchor="middle" fill="#373d38" fontSize="6.5" fontWeight="700">
                      {el.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </section>

          {/* Realms Table */}
          <section className="parchment-panel rounded-2xl p-3">
            <h3 className="mb-2 font-serif text-sm font-bold text-ink-900">
              Cultivation Realms (Peak: {REALMS[state.highestRealmIndex]?.shortTag})
            </h3>
            <div className="space-y-1.5">
              {REALMS.map((r) => {
                const reached = r.index <= state.highestRealmIndex;
                return (
                  <div
                    key={r.id}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[10.5px] ${
                      reached
                        ? 'border-jade-500/40 bg-jade-100/40'
                        : 'border-ink-700/10 bg-parchment-50/80 opacity-75'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: r.auraHex }}
                      />
                      <span className="font-bold text-ink-900 truncate">
                        {r.name} <span className="font-normal text-ink-500">{r.cnName}</span>
                      </span>
                    </div>
                    <span className="shrink-0 text-[9.5px] font-semibold text-ink-500">
                      {r.qiRequired.toLocaleString()} Qi • {r.lifespanGrant >= 9000 ? '∞' : `${r.lifespanGrant}y`}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {subTab === 'legacy' && (() => {
        const mb = evaluateMeridianBonuses(state.meridianLevels || {});
        const alignment = getDaoAlignment(state.karma);
        const dh = getDaoHeartState(state.daoHeart);
        return (
          <div className="flex flex-col gap-2.5">
            <section className="parchment-panel rounded-2xl p-3">
              <h3 className="font-serif text-sm font-bold text-ink-900">Clan Heirlooms &amp; System Legacy</h3>
              <p className="mt-0.5 text-[10px] text-ink-600">
                Level, Attributes, Class, Titles, Channels, Relics, Familiars, Herbs, and Essence persist across generations.
              </p>
              <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-[10.5px]">
                <div className="rounded-xl border border-cyan-500/35 bg-cyan-50/75 p-2">
                  <div className="text-[9px] font-semibold text-cyan-800">System Level &amp; Titles</div>
                  <div className="font-bold text-ink-900">Lv.{state.level} • {state.unlockedTitleIds.length} Titles</div>
                </div>
                <div className="rounded-xl border border-ink-700/15 bg-parchment-50/90 p-2">
                  <div className="text-[9px] font-semibold text-ink-500">Alignment</div>
                  <div className="font-bold text-ink-900">{alignment.name}</div>
                </div>
                <div className="rounded-xl border border-ink-700/15 bg-parchment-50/90 p-2">
                  <div className="text-[9px] font-semibold text-ink-500">Mental Focus</div>
                  <div className={`font-bold ${dh.colorClass}`}>{dh.value} • {dh.label}</div>
                </div>
                <div className="rounded-xl border border-jade-500/30 bg-jade-100/45 p-2">
                  <div className="text-[9px] font-semibold text-jade-700">Astral Channels</div>
                  <div className="font-bold text-ink-900">{mb.totalLevels} / {mb.maxTotalLevels}</div>
                </div>
                <div className="rounded-xl border border-imperial-500/35 bg-imperial-100/45 p-2">
                  <div className="text-[9px] font-semibold text-imperial-700">Soulbound Relics</div>
                  <div className="font-bold text-ink-900">{state.unlockedArtifactIds.length} / {SPIRIT_ARTIFACTS.length}</div>
                </div>
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-100/45 p-2">
                  <div className="text-[9px] font-semibold text-emerald-700">Bonded Familiars</div>
                  <div className="font-bold text-ink-900">{state.unlockedBeastIds.length} / {SPIRIT_BEASTS.length}</div>
                </div>
                <div className="col-span-2 rounded-xl border border-purple-400/45 bg-purple-100/45 p-2">
                  <div className="text-[9px] font-semibold text-purple-800">Mystic Rifts Cleared</div>
                  <div className="font-bold text-ink-900">{state.clearedSecretRealmIds.length} / {SECRET_REALMS.length} ({state.completedExpeditions} runs)</div>
                </div>
                <div className="rounded-xl border border-imperial-500/35 bg-imperial-100/45 p-2">
                  <div className="text-[9px] font-semibold text-imperial-700">Sect Badges</div>
                  <div className="font-bold text-ink-900">{state.earnedBadgeIds.length} / {WORLD_CAMPAIGN_REGIONS}{state.leagueClearedStage >= 5 ? ' ★' : ''}</div>
                </div>
                <div className="rounded-xl border border-jade-500/35 bg-jade-100/45 p-2">
                  <div className="text-[9px] font-semibold text-jade-700">Bestiary &amp; Treasures</div>
                  <div className="font-bold text-ink-900">{state.bestiarySpeciesIds.length}/{WILD_MONSTERS.length} • {state.discoveredTreasureIds.length}/24</div>
                </div>
              </div>
            </section>
          </div>
        );
      })()}

      {subTab === 'save' && (
        <div className="flex flex-col gap-3">
          <section className="parchment-panel rounded-2xl p-3.5">
            <h3 className="font-serif text-sm font-bold text-ink-900">Export / Import Lineage Save</h3>
            <p className="mt-1 text-[10.5px] text-ink-600 leading-relaxed">
              All stats auto-sync to your <strong>Manifest PostgreSQL database</strong> across devices and cache locally in browser storage for offline PWA play. Export a JSON scroll anytime as an extra backup.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-jade-600 py-2 text-xs font-bold text-parchment-50 hover:bg-jade-500"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export JSON</span>
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-ink-700/20 bg-parchment-200 py-2 text-xs font-bold text-ink-800 hover:bg-parchment-300"
              >
                <span>Copy Save Text</span>
              </button>
            </div>

            <div className="mt-3">
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-jade-500/50 bg-jade-100/40 py-2 text-xs font-bold text-jade-700 hover:bg-jade-100/75"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Import Save JSON File</span>
              </button>
            </div>

            <div className="mt-3">
              <textarea
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                rows={4}
                placeholder="Or paste exported save JSON here..."
                className="w-full rounded-xl border border-ink-700/20 bg-parchment-50 p-2 font-mono text-[10px] text-ink-800 focus:border-jade-500 focus:outline-none"
              />
              {pasteText.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (onImportSave(pasteText)) setPasteText('');
                  }}
                  className="mt-1.5 w-full rounded-lg bg-ink-900 py-1.5 text-xs font-bold text-parchment-100 hover:bg-ink-700"
                >
                  Load Pasted Save
                </button>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-cinnabar-500/35 bg-cinnabar-100/35 p-3">
            <h4 className="font-serif text-sm font-bold text-cinnabar-600">Reset Bloodline</h4>
            <p className="mt-0.5 text-[10.5px] text-ink-700">
              Clears your local TaoRPG progress and restarts from Generation 3 under Shangyan &amp; Ye Lan.
            </p>
            {!showResetConfirm ? (
              <button
                type="button"
                onClick={() => setShowResetConfirm(true)}
                className="mt-2 inline-flex items-center gap-1 rounded-lg border border-cinnabar-500/40 bg-parchment-50 px-3 py-1.5 text-[11px] font-bold text-cinnabar-600 hover:bg-cinnabar-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Start Fresh Lineage</span>
              </button>
            ) : (
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetSave();
                    setShowResetConfirm(false);
                  }}
                  className="rounded-lg bg-cinnabar-600 px-3 py-1.5 text-[11px] font-bold text-parchment-50"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(false)}
                  className="rounded-lg border border-ink-700/20 bg-parchment-50 px-3 py-1.5 text-[11px] font-bold text-ink-700"
                >
                  Cancel
                </button>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
