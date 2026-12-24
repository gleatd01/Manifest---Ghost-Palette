import { Compass, Gem, Leaf, Lock, Sparkles } from 'lucide-react';
import { DerivedCultivationStats, GameState } from '../types/game';
import { getRealmByIndex } from '../data/realms';
import { SECRET_REALMS, SECRET_REALM_MAP } from '../data/xianxia';

interface SecretRealmsSectionProps {
  state: GameState;
  stats: DerivedCultivationStats;
  onStartExpedition: (secretRealmId: string) => void;
}

export function SecretRealmsSection({
  state,
  stats,
  onStartExpedition
}: SecretRealmsSectionProps) {
  const activeExp = state.activeExpedition;
  const activeRealm = activeExp ? SECRET_REALM_MAP[activeExp.secretRealmId] : null;
  const remainingSec = activeExp
    ? Math.max(
        0,
        Math.ceil(
          (((100 - activeExp.progress) / 100) * activeExp.durationSeconds) /
            Math.max(1, 1 + stats.riftSpeedBonusPct / 100)
        )
      )
    : 0;

  return (
    <div className="flex flex-col gap-2.5">
      {/* Resource banner */}
      <section className="parchment-panel rounded-2xl p-3">
        <div className="grid grid-cols-3 gap-1.5 text-center text-[10px]">
          <div className="rounded-lg border border-jade-500/30 bg-jade-100/55 px-1.5 py-1.5">
            <div className="flex items-center justify-center gap-1 font-semibold text-jade-700">
              <Leaf className="h-3 w-3" />
              <span>Herbs</span>
            </div>
            <div className="font-bold text-ink-900 text-xs">{state.spiritHerbs}</div>
          </div>
          <div className="rounded-lg border border-purple-400/45 bg-purple-100/55 px-1.5 py-1.5">
            <div className="flex items-center justify-center gap-1 font-semibold text-purple-800">
              <Gem className="h-3 w-3" />
              <span>Essence</span>
            </div>
            <div className="font-bold text-ink-900 text-xs">{state.refiningEssence}</div>
          </div>
          <div className="rounded-lg border border-imperial-500/35 bg-imperial-100/55 px-1.5 py-1.5">
            <div className="flex items-center justify-center gap-1 font-semibold text-imperial-700">
              <Compass className="h-3 w-3" />
              <span>Cleared</span>
            </div>
            <div className="font-bold text-ink-900 text-xs">{state.completedExpeditions}</div>
          </div>
        </div>
        {(stats.activeBeastEval.herbYieldPct > 0 || stats.riftSpeedBonusPct > 0 || stats.riftLootBonusPct > 0) && (
          <p className="mt-2 text-[9.5px] font-semibold text-jade-700">
            Rift Bonuses: +{stats.riftSpeedBonusPct}% Speed • +{stats.activeBeastEval.herbYieldPct + stats.riftLootBonusPct}% Herbs &amp; Loot
          </p>
        )}
      </section>

      {/* Active expedition progress */}
      {activeExp && activeRealm && (
        <section className="rounded-2xl border-2 border-jade-500 bg-jade-100/50 p-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[9.5px] font-bold uppercase tracking-wider text-jade-700">
                Clearing Mystic Rift (Progresses Offline!)
              </div>
              <h3 className="font-serif text-sm font-bold text-ink-900">
                {activeRealm.name} <span className="text-[11px] font-normal text-ink-600">{activeRealm.cnName}</span>
              </h3>
            </div>
            <span className="shrink-0 rounded-full bg-jade-600 px-2 py-0.5 text-[10px] font-bold text-parchment-50">
              {remainingSec}s
            </span>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-parchment-300 border border-ink-700/15">
            <div
              className="h-full rounded-full bg-gradient-to-r from-jade-500 to-imperial-500 transition-all duration-300"
              style={{ width: `${activeExp.progress}%` }}
            />
          </div>
        </section>
      )}

      {/* Latest expedition loot report */}
      {state.lastExpeditionReport && !activeExp && (
        <section className="rounded-2xl border border-imperial-500/45 bg-imperial-100/45 p-3">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-imperial-700">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Latest Loot • {state.lastExpeditionReport.secretRealmName}</span>
          </div>
          <p className="mt-1 text-[10.5px] italic text-ink-700">
            “{state.lastExpeditionReport.flavorLog}”
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5 text-[9.5px] font-bold">
            <span className="rounded-full bg-jade-100 px-2 py-0.5 text-jade-800">
              +{state.lastExpeditionReport.herbsGained} Herbs
            </span>
            <span className="rounded-full bg-purple-100 px-2 py-0.5 text-purple-800">
              +{state.lastExpeditionReport.essenceGained} Essence
            </span>
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-900">
              +{state.lastExpeditionReport.stonesGained} Stones
            </span>
            <span className="rounded-full bg-parchment-50 px-2 py-0.5 text-ink-800">
              +{state.lastExpeditionReport.qiGained.toLocaleString()} Qi
            </span>
          </div>
        </section>
      )}

      {/* Mystic Secret Realms List */}
      {SECRET_REALMS.map((realm) => {
        const unlocked = stats.self.realmIndex >= realm.minRealmIndex;
        const canEnter =
          unlocked && !activeExp && state.spiritStones >= realm.entryStoneCost;
        const powerReady = stats.combatPower >= realm.recommendedPower * 0.85;
        const cleared = state.clearedSecretRealmIds.includes(realm.id);

        return (
          <section
            key={realm.id}
            className={`rounded-2xl border p-3 ${
              cleared
                ? 'border-jade-500/45 bg-parchment-50/95'
                : 'parchment-panel border-ink-700/15'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h3 className="font-serif text-[13px] font-bold text-ink-900">{realm.name}</h3>
                  <span className="text-[10px] text-ink-500">{realm.cnName}</span>
                  {cleared && (
                    <span className="rounded bg-jade-500 px-1.5 py-px text-[8px] font-bold uppercase text-parchment-50">
                      Cleared
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[10px] text-ink-600 leading-snug">{realm.description}</p>
              </div>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold ${
                  powerReady
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-900'
                }`}
              >
                Rec {realm.recommendedPower.toLocaleString()}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap gap-1.5 text-[9px] font-bold">
              <span className="rounded-full bg-jade-100 px-2 py-0.5 text-jade-800">
                {realm.herbRange[0]}–{realm.herbRange[1]} Herbs
              </span>
              <span className="rounded-full bg-purple-100 px-2 py-0.5 text-purple-800">
                {realm.essenceRange[0]}–{realm.essenceRange[1]} Essence
              </span>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-900">
                {realm.stoneRange[0]}–{realm.stoneRange[1]} Stones
              </span>
              <span className="rounded-full bg-parchment-200 px-2 py-0.5 text-ink-700">
                {realm.durationSeconds}s
              </span>
            </div>

            <div className="mt-2 flex items-center justify-between gap-2 border-t border-ink-700/10 pt-2">
              {!unlocked ? (
                <span className="inline-flex items-center gap-1 text-[9.5px] font-semibold text-ink-500">
                  <Lock className="h-3 w-3" />
                  Requires {getRealmByIndex(realm.minRealmIndex).shortTag}
                </span>
              ) : (
                <span className="text-[9.5px] font-semibold text-ink-600">
                  Entry: <strong>{realm.entryStoneCost}</strong> Spirit Stones
                </span>
              )}
              <button
                type="button"
                disabled={!canEnter}
                onClick={() => onStartExpedition(realm.id)}
                className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[10px] font-bold transition-all ${
                  canEnter
                    ? 'bg-ink-900 text-parchment-100 hover:bg-ink-700 active:scale-95'
                    : 'bg-parchment-300 text-ink-500 cursor-not-allowed'
                }`}
              >
                {activeExp ? 'Expedition Active' : 'Enter Realm'}
              </button>
            </div>
          </section>
        );
      })}
    </div>
  );
}
