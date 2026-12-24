import { useEffect, useState } from 'react';
import { CheckCircle2, Lock, TrendingDown, TrendingUp } from 'lucide-react';
import { CourseDiscipline, DerivedCultivationStats, GameState } from '../types/game';
import {
  ACADEMY_COURSES,
  ACADEMY_COURSE_MAP,
  DISCIPLINE_NAMES,
  ESTATES,
  ESTATE_UPGRADES,
  MARKET_STOCKS,
  formatDuration,
  getStockPrice,
  getStockTrendPct
} from '../data/tornWorld';

export function AcademyView({
  state,
  stats,
  onEnrollCourse
}: {
  state: GameState;
  stats: DerivedCultivationStats;
  onEnrollCourse: (courseId: string) => void;
}) {
  const [disc, setDisc] = useState<CourseDiscipline>('combat');
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const active = state.activeCourse ? ACADEMY_COURSE_MAP[state.activeCourse.courseId] : null;
  const remainingSec = state.activeCourse ? Math.max(0, (state.activeCourse.endsAt - now) / 1000) : 0;
  const activePct = state.activeCourse
    ? Math.min(100, ((state.activeCourse.durationSec - remainingSec) / Math.max(1, state.activeCourse.durationSec)) * 100)
    : 0;

  const courses = ACADEMY_COURSES.filter((c) => c.discipline === disc);
  const doneSet = new Set(state.completedCourseIds || []);

  return (
    <div className="flex flex-col gap-2.5">
      <section className="parchment-panel rounded-2xl p-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-sm font-bold text-ink-900">Grand Academy (30 Courses)</h3>
            <p className="text-[9.5px] text-ink-600">
              Completed: <strong>{doneSet.size}/30</strong> • Study Speed: <strong>+{stats.courseSpeedPct}%</strong>
            </p>
          </div>
        </div>
        {active && state.activeCourse && (
          <div className="mt-2 rounded-xl border border-jade-500/45 bg-jade-100/50 p-2">
            <div className="flex items-center justify-between text-[10px] font-bold text-jade-800">
              <span>Studying: {active.name}</span>
              <span>{formatDuration(remainingSec)}</span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-parchment-300 border border-ink-700/15">
              <div
                className="h-full rounded-full bg-jade-600 transition-all duration-500"
                style={{ width: `${activePct}%` }}
              />
            </div>
          </div>
        )}
      </section>

      <div className="grid grid-cols-3 gap-1">
        {(Object.keys(DISCIPLINE_NAMES) as CourseDiscipline[]).map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDisc(d)}
            className={`rounded-lg py-1.5 px-1 text-[9px] font-bold border ${
              disc === d
                ? 'border-jade-500 bg-jade-100 text-jade-800'
                : 'border-ink-700/15 bg-parchment-50 text-ink-600'
            }`}
          >
            {DISCIPLINE_NAMES[d]}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {courses.map((c) => {
          const done = doneSet.has(c.id);
          const studying = state.activeCourse?.courseId === c.id;
          const prereqMet = c.tier === 1 || doneSet.has(`course_${c.discipline}_${c.tier - 1}`);
          const canEnroll = !done && !state.activeCourse && prereqMet && state.spiritStones >= c.costStones;
          const effSec = Math.max(30, Math.round(c.durationSec / (1 + stats.courseSpeedPct / 100)));

          return (
            <section
              key={c.id}
              className={`rounded-xl border p-2.5 ${
                done
                  ? 'border-jade-500/45 bg-jade-100/30'
                  : studying
                    ? 'border-imperial-500 bg-imperial-100/45'
                    : 'parchment-panel border-ink-700/15'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-serif text-[12px] font-bold text-ink-900">
                      T{c.tier}: {c.name}
                    </span>
                    {done && <CheckCircle2 className="h-3.5 w-3.5 text-jade-600 shrink-0" />}
                  </div>
                  <p className="text-[9.5px] font-semibold text-jade-700">{c.summary}</p>
                  <p className="text-[8.5px] text-ink-500">
                    Duration: {formatDuration(effSec)} • Tuition: {c.costStones.toLocaleString()} Stn
                  </p>
                </div>
                {done ? (
                  <span className="rounded-lg bg-jade-600 px-2 py-1 text-[9.5px] font-bold text-parchment-50">
                    Done
                  </span>
                ) : studying ? (
                  <span className="rounded-lg bg-imperial-500 px-2 py-1 text-[9.5px] font-bold text-parchment-50">
                    Active
                  </span>
                ) : !prereqMet ? (
                  <Lock className="h-4 w-4 text-ink-400 shrink-0" />
                ) : (
                  <button
                    type="button"
                    disabled={!canEnroll}
                    onClick={() => onEnrollCourse(c.id)}
                    className={`rounded-lg px-2.5 py-1 text-[9.5px] font-bold ${
                      canEnroll
                        ? 'bg-ink-900 text-parchment-100 hover:bg-ink-700'
                        : 'bg-parchment-300 text-ink-500 cursor-not-allowed'
                    }`}
                  >
                    Enroll
                  </button>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

export function EstatesView({
  state,
  stats,
  onBuyOrEquipEstate,
  onBuyEstateUpgrade
}: {
  state: GameState;
  stats: DerivedCultivationStats;
  onBuyOrEquipEstate: (estateId: string) => void;
  onBuyEstateUpgrade: (upgradeId: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2.5">
      <section className="parchment-panel rounded-2xl p-3">
        <h3 className="font-serif text-sm font-bold text-ink-900">
          Estates &amp; Comfort ({stats.estateComfort.toLocaleString()})
        </h3>
        <p className="text-[9.5px] text-ink-600">
          Higher Comfort multiplies every Gym training rep and raises your Max Energy &amp; Nerve permanently.
        </p>
      </section>

      <section className="parchment-panel rounded-2xl p-3 space-y-2">
        <h4 className="font-serif text-xs font-bold text-ink-900">Properties ({state.ownedEstateIds.length}/{ESTATES.length})</h4>
        {ESTATES.map((est) => {
          const owned = state.ownedEstateIds.includes(est.id);
          const active = state.activeEstateId === est.id;
          const canBuy = !owned && state.spiritStones >= est.costStones;
          return (
            <div
              key={est.id}
              className={`flex items-center justify-between gap-2 rounded-xl border p-2 ${
                active ? 'border-jade-500 bg-jade-100/40' : 'border-ink-700/15 bg-parchment-50/90'
              }`}
            >
              <div className="min-w-0">
                <div className="font-serif text-[11.5px] font-bold text-ink-900">{est.name}</div>
                <div className="text-[9px] text-ink-600">
                  Comfort {est.comfort.toLocaleString()} • +{est.maxEnergyBonus}E / +{est.maxNerveBonus}N • +{est.qiPct}% Ess/s • +{est.stonePct}% Stn
                </div>
              </div>
              <button
                type="button"
                disabled={active || (!owned && !canBuy)}
                onClick={() => onBuyOrEquipEstate(est.id)}
                className={`shrink-0 rounded-lg px-2.5 py-1 text-[9.5px] font-bold ${
                  active
                    ? 'bg-jade-600 text-parchment-50'
                    : owned
                      ? 'border border-jade-500/45 bg-parchment-50 text-jade-700'
                      : canBuy
                        ? 'bg-imperial-500 text-parchment-50'
                        : 'bg-parchment-300 text-ink-500 cursor-not-allowed'
                }`}
              >
                {active ? 'Living' : owned ? 'Move In' : `${est.costStones.toLocaleString()} Stn`}
              </button>
            </div>
          );
        })}
      </section>

      <section className="parchment-panel rounded-2xl p-3 space-y-2">
        <h4 className="font-serif text-xs font-bold text-ink-900">
          Permanent Estate Upgrades ({state.estateUpgrades.length}/{ESTATE_UPGRADES.length})
        </h4>
        {ESTATE_UPGRADES.map((u) => {
          const owned = state.estateUpgrades.includes(u.id);
          const canBuy = !owned && state.spiritStones >= u.costStones;
          return (
            <div
              key={u.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-ink-700/15 bg-parchment-50/90 p-2"
            >
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-ink-900">{u.name}</div>
                <div className="text-[8.5px] text-ink-600">{u.description}</div>
              </div>
              <button
                type="button"
                disabled={owned || !canBuy}
                onClick={() => onBuyEstateUpgrade(u.id)}
                className={`shrink-0 rounded-lg px-2.5 py-1 text-[9.5px] font-bold ${
                  owned
                    ? 'bg-jade-600 text-parchment-50'
                    : canBuy
                      ? 'bg-ink-900 text-parchment-100'
                      : 'bg-parchment-300 text-ink-500 cursor-not-allowed'
                }`}
              >
                {owned ? 'Installed' : `${u.costStones.toLocaleString()} Stn`}
              </button>
            </div>
          );
        })}
      </section>
    </div>
  );
}

export function MarketView({
  state,
  onTradeStock,
  onClaimStockDividend
}: {
  state: GameState;
  onTradeStock: (stockId: string, action: 'buy' | 'sell', shares: number) => void;
  onClaimStockDividend: (stockId: string) => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const portfolioValue = MARKET_STOCKS.reduce(
    (sum, s) => sum + (Number(state.stockHoldings?.[s.id]) || 0) * getStockPrice(s, now),
    0
  );

  return (
    <div className="flex flex-col gap-2.5">
      <section className="parchment-panel rounded-2xl p-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-sm font-bold text-ink-900">Spirit Exchange</h3>
            <p className="text-[9.5px] text-ink-600">
              Global UTC stock waves • Hold a full block for passive buffs &amp; 12h Dividends.
            </p>
          </div>
          <div className="text-right shrink-0">
            <div className="text-[8.5px] font-semibold text-ink-500">Portfolio</div>
            <div className="font-serif text-xs font-bold text-imperial-700">
              {portfolioValue.toLocaleString()} Stn
            </div>
          </div>
        </div>
      </section>

      {MARKET_STOCKS.map((st) => {
        const price = getStockPrice(st, now);
        const trend = getStockTrendPct(st, now);
        const held = Number(state.stockHoldings?.[st.id]) || 0;
        const avg = Number(state.stockAvgCost?.[st.id]) || 0;
        const hasBlock = held >= st.dividendShares;
        const lastDiv = Number(state.stockLastDividendAt?.[st.id]) || 0;
        const cdMs = st.dividendCooldownHours * 3600000;
        const divReady = hasBlock && now - lastDiv >= cdMs;
        const up = trend >= 0;

        return (
          <section key={st.id} className="parchment-panel rounded-xl p-2.5 border border-ink-700/15">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="rounded bg-ink-900 px-1.5 py-px font-mono text-[9px] font-bold text-parchment-100">
                    {st.ticker}
                  </span>
                  <span className="font-serif text-[11.5px] font-bold text-ink-900 truncate">{st.name}</span>
                  <span
                    className={`inline-flex items-center gap-0.5 text-[9px] font-bold ${
                      up ? 'text-emerald-700' : 'text-cinnabar-600'
                    }`}
                  >
                    {up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                    {up ? '+' : ''}{trend}%
                  </span>
                </div>
                <div className="mt-0.5 text-[9px] text-ink-600">
                  Held: <strong>{held}</strong>/{st.dividendShares} block{avg > 0 && held > 0 ? ` (Avg ${avg})` : ''} •{' '}
                  <span className="text-jade-700 font-semibold">{st.passiveBonusText}</span>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-mono text-xs font-black text-ink-900">{price}</div>
                <div className="text-[8px] text-ink-500">Stones/sh</div>
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 border-t border-ink-700/10 pt-2">
              <div className="flex gap-1">
                <button
                  type="button"
                  disabled={state.spiritStones < price}
                  onClick={() => onTradeStock(st.id, 'buy', 1)}
                  className="rounded-md bg-jade-600 px-2 py-1 text-[9px] font-bold text-parchment-50 disabled:bg-parchment-300 disabled:text-ink-500"
                >
                  Buy 1
                </button>
                <button
                  type="button"
                  disabled={state.spiritStones < price * 5}
                  onClick={() => onTradeStock(st.id, 'buy', 5)}
                  className="rounded-md bg-jade-700 px-2 py-1 text-[9px] font-bold text-parchment-50 disabled:bg-parchment-300 disabled:text-ink-500"
                >
                  Buy 5
                </button>
                <button
                  type="button"
                  disabled={held < 1}
                  onClick={() => onTradeStock(st.id, 'sell', Math.min(5, held))}
                  className="rounded-md border border-cinnabar-500/45 bg-parchment-50 px-2 py-1 text-[9px] font-bold text-cinnabar-700 disabled:opacity-40"
                >
                  Sell {held >= 5 ? 5 : held || 1}
                </button>
              </div>
              <button
                type="button"
                disabled={!divReady}
                onClick={() => onClaimStockDividend(st.id)}
                className={`rounded-md px-2 py-1 text-[9px] font-bold ${
                  divReady
                    ? 'bg-imperial-500 text-parchment-50 animate-pulse'
                    : 'bg-parchment-200 text-ink-500 cursor-not-allowed'
                }`}
              >
                {divReady ? 'Claim Dividend!' : hasBlock ? 'Cooldown' : `Need ${st.dividendShares}`}
              </button>
            </div>
          </section>
        );
      })}
    </div>
  );
}
