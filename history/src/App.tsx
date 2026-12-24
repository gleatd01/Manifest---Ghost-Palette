import { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Lock,
  Shield,
  ShieldCheck,
  Sparkles,
  Star,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ALL_GRADES, BAND_META, getGradeByNumber } from './data/curriculum';
import type { GradeLevelData, PlayerProgress } from './types/history';
import {
  STRICT_CHILD_AD_POLICY,
  isBuildTimeSchoolMode,
  isSchoolAdFreeMode,
  setSchoolAdFreeMode,
} from './config/appConfig';
import { adManager, type ContextualAdCreative } from './services/adWrapper';
import { HistorySymbolSvg } from './components/HistorySymbolSvg';
import { ChallengeRunner, type RunResult } from './components/ChallengeRunner';
import { ParentalGateModal } from './components/ParentalGateModal';
import { ChildSafeBanner, ChildSafeInterstitialModal } from './components/ChildSafeAdSlot';
import { sfx } from './utils/sfx';

const PROGRESS_KEY = 'liberty_quest_k12_progress_v1';

function loadProgress(): PlayerProgress {
  const fallback: PlayerProgress = {
    unlockedGrade: 0,
    gradeStars: {},
    gradeBestPct: {},
    practiceDone: {},
    graduated: false,
    readAloud: false,
    soundEnabled: true,
  };
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    return {
      unlockedGrade: Math.max(0, Math.min(12, Number(parsed.unlockedGrade) || 0)),
      gradeStars: parsed.gradeStars || {},
      gradeBestPct: parsed.gradeBestPct || {},
      practiceDone: parsed.practiceDone || {},
      graduated: Boolean(parsed.graduated),
      readAloud: Boolean(parsed.readAloud),
      soundEnabled: parsed.soundEnabled !== false,
    };
  } catch {
    return fallback;
  }
}

function saveProgress(p: PlayerProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
  } catch {
    // Ignore storage quota errors
  }
}

type Screen = 'map' | 'grade' | 'run' | 'result' | 'diploma';

export default function App() {
  const [progress, setProgress] = useState<PlayerProgress>(() => {
    const p = loadProgress();
    sfx.enabled = p.soundEnabled;
    return p;
  });
  const [screen, setScreen] = useState<Screen>('map');
  const [activeGradeNum, setActiveGradeNum] = useState<number>(progress.unlockedGrade);
  const [runMode, setRunMode] = useState<'practice' | 'boss'>('practice');
  const [lastResult, setLastResult] = useState<RunResult | null>(null);

  // COPPA-safe ad & parental gate state
  const [schoolMode, setSchoolMode] = useState<boolean>(() => isSchoolAdFreeMode());
  const [interstitial, setInterstitial] = useState<ContextualAdCreative | null>(null);
  const [pendingNextGrade, setPendingNextGrade] = useState<number | null>(null);

  const [gateOpen, setGateOpen] = useState(false);
  const [gateLabel, setGateLabel] = useState('');
  const [gateAction, setGateAction] = useState<(() => void) | null>(null);
  const [parentPanelOpen, setParentPanelOpen] = useState(false);

  const activeGrade: GradeLevelData = getGradeByNumber(activeGradeNum) || ALL_GRADES[0];

  const totalStars = useMemo(
    () => Object.values(progress.gradeStars).reduce((sum, s) => sum + s, 0),
    [progress.gradeStars]
  );
  const gradesMastered = useMemo(
    () => ALL_GRADES.filter((g) => (progress.gradeStars[g.id] || 0) > 0).length,
    [progress.gradeStars]
  );

  // Banner shown ONLY on the Map screen when ads are enabled
  const mapBanner = useMemo(
    () => (screen === 'map' && !schoolMode ? adManager.getMapBanner() : null),
    [screen, schoolMode]
  );

  const updateProgress = (updater: (prev: PlayerProgress) => PlayerProgress) => {
    setProgress((prev) => {
      const next = updater(prev);
      sfx.enabled = next.soundEnabled;
      saveProgress(next);
      return next;
    });
  };

  const requireParentGate = (label: string, onAllowed: () => void) => {
    setGateLabel(label);
    setGateAction(() => onAllowed);
    setGateOpen(true);
  };

  const handleOpenGrade = (grade: GradeLevelData) => {
    if (grade.gradeNumber > progress.unlockedGrade) return;
    setActiveGradeNum(grade.gradeNumber);
    setScreen('grade');
  };

  const handleStartRun = (mode: 'practice' | 'boss') => {
    setRunMode(mode);
    setLastResult(null);
    setScreen('run');
  };

  const handleRunComplete = (result: RunResult) => {
    setLastResult(result);
    if (result.mode === 'practice') {
      updateProgress((p) => ({
        ...p,
        practiceDone: { ...p.practiceDone, [activeGrade.id]: true },
      }));
    } else if (result.passed) {
      sfx.gradePassed();
      updateProgress((p) => {
        const nextUnlocked = Math.max(p.unlockedGrade, Math.min(12, activeGrade.gradeNumber + 1));
        const prevStars = p.gradeStars[activeGrade.id] || 0;
        const prevBest = p.gradeBestPct[activeGrade.id] || 0;
        const graduated = p.graduated || activeGrade.gradeNumber === 12;
        return {
          ...p,
          unlockedGrade: nextUnlocked,
          gradeStars: { ...p.gradeStars, [activeGrade.id]: Math.max(prevStars, result.stars) },
          gradeBestPct: { ...p.gradeBestPct, [activeGrade.id]: Math.max(prevBest, result.pct) },
          graduated,
        };
      });
    }
    setScreen('result');
  };

  const handleAdvanceAfterPass = () => {
    const nextNum = activeGrade.gradeNumber + 1;
    const goNext = () => {
      if (nextNum <= 12) {
        setActiveGradeNum(nextNum);
        setScreen('grade');
      } else {
        setScreen('diploma');
      }
    };

    // COPPA-safe interstitial ONLY between completed grades (never during active play, never in school build)
    const creative = adManager.requestPostGradeInterstitial(activeGrade.gradeNumber, false);
    if (creative) {
      setPendingNextGrade(nextNum);
      setInterstitial(creative);
    } else {
      goNext();
    }
  };

  const handleInterstitialDone = () => {
    setInterstitial(null);
    if (pendingNextGrade !== null) {
      if (pendingNextGrade <= 12) {
        setActiveGradeNum(pendingNextGrade);
        setScreen('grade');
      } else {
        setScreen('diploma');
      }
      setPendingNextGrade(null);
    }
  };

  const handleToggleSchoolMode = () => {
    if (isBuildTimeSchoolMode()) return;
    const next = !schoolMode;
    setSchoolAdFreeMode(next);
    adManager.refreshConfig();
    setSchoolMode(next);
  };

  const handleResetProgress = () => {
    if (!confirm('Reset all K–12 U.S. History progress back to Kindergarten?')) return;
    const fresh: PlayerProgress = {
      unlockedGrade: 0,
      gradeStars: {},
      gradeBestPct: {},
      practiceDone: {},
      graduated: false,
      readAloud: progress.readAloud,
      soundEnabled: progress.soundEnabled,
    };
    saveProgress(fresh);
    setProgress(fresh);
    setActiveGradeNum(0);
    setScreen('map');
    setParentPanelOpen(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0a1224] via-[#0f1a33] to-[#080d1a] text-slate-100 pb-10">
      {/* Persistent Top Header */}
      <header className="sticky top-0 z-30 border-b border-amber-400/25 bg-[#0a1224]/95 px-3 py-2.5 sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setScreen('map')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="rounded-xl bg-slate-900 border border-amber-400/40 p-1.5">
              <HistorySymbolSvg symbol="bell" size={28} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base sm:text-lg font-black tracking-tight text-amber-200">
                  Liberty Quest
                </span>
                {schoolMode && (
                  <span className="rounded-full bg-emerald-500/20 border border-emerald-400/50 px-2 py-0.5 text-[9.5px] font-extrabold text-emerald-300">
                    AD-FREE SCHOOL
                  </span>
                )}
              </div>
              <div className="text-[10.5px] font-semibold text-slate-400">
                Sequential K–12 U.S. History Mastery · {gradesMastered}/13 Grades · ⭐ {totalStars}/39
              </div>
            </div>
          </button>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => updateProgress((p) => ({ ...p, readAloud: !p.readAloud }))}
              className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold transition ${
                progress.readAloud
                  ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
              }`}
              title="Auto Read-Aloud for Early Readers (K–2)"
            >
              🗣️ {progress.readAloud ? 'Read ON' : 'Read'}
            </button>

            <button
              type="button"
              onClick={() => updateProgress((p) => ({ ...p, soundEnabled: !p.soundEnabled }))}
              aria-label="Toggle Sound"
              className="p-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 hover:border-amber-400/50"
            >
              {progress.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-rose-400" />}
            </button>

            <button
              type="button"
              onClick={() => requireParentGate('Parent & School Settings', () => setParentPanelOpen(true))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400/15 border border-amber-400/45 text-xs font-extrabold text-amber-200 hover:bg-amber-400/25"
            >
              <Shield className="w-3.5 h-3.5" />
              Parents
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-3 pt-5 sm:px-6">
        {/* VIEW 1: SEQUENTIAL K-12 CAMPAIGN MAP */}
        {screen === 'map' && (
          <div className="space-y-6">
            {/* Hero Progress Card */}
            <section className="navy-card rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
              <div className="max-w-xl">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.16em] text-amber-300">
                  <Sparkles className="w-3.5 h-3.5" />
                  Kindergarten Through 12th Grade Campaign
                </div>
                <h1 className="mt-1 text-2xl sm:text-3xl font-black text-white">
                  Master Every Grade of U.S. History
                </h1>
                <p className="mt-1.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Begin in Kindergarten learning American symbols and good citizenship, pass each grade’s{' '}
                  <strong className="text-amber-200">Mastery Boss Challenge (80%+)</strong> to unlock the next grade,
                  and advance all the way to 12th Grade Graduation!
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenGrade(getGradeByNumber(progress.unlockedGrade) || ALL_GRADES[0])}
                  className="px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-300 via-yellow-400 to-sky-300 text-slate-950 font-black text-sm shadow-lg hover:brightness-105 transition"
                >
                  Continue {getGradeByNumber(progress.unlockedGrade)?.label || 'Kindergarten'} →
                </button>
                {progress.graduated && (
                  <button
                    type="button"
                    onClick={() => setScreen('diploma')}
                    className="px-4 py-3 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 font-black text-sm inline-flex items-center justify-center gap-1.5"
                  >
                    <GraduationCap className="w-4 h-4" />
                    View Diploma
                  </button>
                )}
              </div>
            </section>

            {/* 4 Sequential Grade Bands (K-2, 3-5, 6-8, 9-12) */}
            {BAND_META.map((bandInfo) => {
              const bandGrades = ALL_GRADES.filter((g) => g.band === bandInfo.band);
              return (
                <section key={bandInfo.band} className="space-y-3">
                  <div className="flex items-baseline justify-between gap-2 border-b border-slate-800 pb-1.5">
                    <div>
                      <h2 className="text-base sm:text-lg font-black text-white" style={{ color: bandInfo.color }}>
                        {bandInfo.title}
                      </h2>
                      <p className="text-xs text-slate-400">{bandInfo.subtitle}</p>
                    </div>
                    <span className="text-[11px] font-bold text-slate-400">
                      {bandGrades.filter((g) => (progress.gradeStars[g.id] || 0) > 0).length}/{bandGrades.length} Passed
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {bandGrades.map((grade) => {
                      const unlocked = grade.gradeNumber <= progress.unlockedGrade;
                      const stars = progress.gradeStars[grade.id] || 0;
                      const bestPct = progress.gradeBestPct[grade.id] || 0;
                      const isCurrent = grade.gradeNumber === progress.unlockedGrade && stars === 0;

                      return (
                        <button
                          key={grade.id}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => handleOpenGrade(grade)}
                          className={`text-left rounded-2xl border-2 p-4 transition flex flex-col justify-between gap-3 ${
                            !unlocked
                              ? 'border-slate-800 bg-slate-900/55 opacity-60 cursor-not-allowed'
                              : isCurrent
                                ? 'border-amber-400 bg-slate-900/95 shadow-[0_0_24px_rgba(250,204,21,0.18)] hover:brightness-110'
                                : 'border-slate-700/80 bg-slate-900/90 hover:border-sky-400/70'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="shrink-0 rounded-xl bg-slate-950 border border-slate-700 p-1.5">
                                {unlocked ? (
                                  <HistorySymbolSvg symbol={grade.symbol} size={40} />
                                ) : (
                                  <div className="w-10 h-10 flex items-center justify-center text-slate-500">
                                    <Lock className="w-5 h-5" />
                                  </div>
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className="rounded-md px-2 py-0.5 text-[10px] font-black text-slate-950"
                                    style={{ backgroundColor: unlocked ? grade.accentColor : '#475569' }}
                                  >
                                    Grade {grade.shortLabel}
                                  </span>
                                  {isCurrent && (
                                    <span className="text-[10px] font-black uppercase text-amber-300">
                                      Next Up
                                    </span>
                                  )}
                                </div>
                                <h3 className="mt-1 text-sm font-black text-white leading-tight">
                                  {grade.label}
                                </h3>
                                <p className="text-[11px] text-slate-300 leading-snug">{grade.eraTitle}</p>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between border-t border-slate-800 pt-2.5 text-[11px]">
                            {!unlocked ? (
                              <span className="text-slate-400 font-semibold">
                                Pass {getGradeByNumber(grade.gradeNumber - 1)?.label} Boss to unlock
                              </span>
                            ) : stars > 0 ? (
                              <>
                                <span className="inline-flex items-center gap-0.5 text-amber-300 font-black">
                                  {[1, 2, 3].map((n) => (
                                    <Star
                                      key={n}
                                      className={`w-3.5 h-3.5 ${
                                        n <= stars ? 'fill-amber-400 text-amber-400' : 'text-slate-600'
                                      }`}
                                    />
                                  ))}
                                </span>
                                <span className="font-bold text-emerald-300">Mastered ({bestPct}%)</span>
                              </>
                            ) : (
                              <>
                                <span className="text-slate-400 font-semibold">Boss: {grade.bossName}</span>
                                <span className="font-extrabold text-amber-300">Start →</span>
                              </>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}

            {/* COPPA-Safe Contextual Banner Slot (Map Screen ONLY; hidden in School Build) */}
            <ChildSafeBanner creative={mapBanner} />
          </div>
        )}

        {/* VIEW 2: GRADE STUDY & BOSS LAUNCH HUB */}
        {screen === 'grade' && (
          <div className="mx-auto max-w-3xl space-y-5">
            <button
              type="button"
              onClick={() => setScreen('map')}
              className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-amber-400/60 text-xs font-bold text-slate-200"
            >
              ← Back to K–12 Campaign Map
            </button>

            <section className="navy-card rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="rounded-2xl bg-slate-950 border border-amber-400/40 p-3">
                  <HistorySymbolSvg symbol={activeGrade.symbol} size={62} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[10.5px] font-black text-slate-950"
                      style={{ backgroundColor: activeGrade.accentColor }}
                    >
                      {activeGrade.label} · Band {activeGrade.band}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">{activeGrade.readingLevel}</span>
                  </div>
                  <h1 className="mt-1 text-2xl font-black text-white">{activeGrade.eraTitle}</h1>
                  <p className="mt-1 text-xs text-slate-300">
                    Study the key facts below, warm up with Practice, then pass{' '}
                    <strong className="text-amber-300">{activeGrade.bossName}’s Mastery Check ({activeGrade.passThresholdPct}%+)</strong>{' '}
                    to unlock the next grade!
                  </p>
                </div>
              </div>

              {/* Grade Scripture & Historical Moral */}
              <div className="rounded-2xl bg-amber-500/10 border border-amber-400/35 p-4">
                <div className="flex items-center justify-between gap-2 text-[10.5px] font-extrabold uppercase tracking-wider text-amber-300">
                  <span>📖 {activeGrade.scripture.moralTitle}</span>
                  <span>{activeGrade.scripture.reference}</span>
                </div>
                <p className="mt-1 text-xs sm:text-sm italic text-amber-100">“{activeGrade.scripture.verse}”</p>
                <p className="mt-1 text-xs text-slate-300">{activeGrade.scripture.moral}</p>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleStartRun('practice')}
                  className="py-3.5 px-4 rounded-2xl bg-sky-500/20 border-2 border-sky-400/60 hover:bg-sky-500/30 text-sky-100 font-black text-sm inline-flex items-center justify-center gap-2"
                >
                  <BookOpen className="w-4 h-4" />
                  Study &amp; Practice (With Hints)
                  {progress.practiceDone[activeGrade.id] && <CheckCircle2 className="w-4 h-4 text-emerald-300" />}
                </button>
                <button
                  type="button"
                  onClick={() => handleStartRun('boss')}
                  className="py-3.5 px-4 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-105 text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2 shadow-lg"
                >
                  <Swords className="w-4 h-4" />
                  Challenge Boss: {activeGrade.bossName}
                </button>
              </div>
            </section>

            {/* Key Fact Study Cards */}
            <section className="space-y-2.5">
              <h2 className="text-sm font-black uppercase tracking-wider text-amber-300">
                Key Historical Milestones to Know
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {activeGrade.factCards.map((card, i) => (
                  <article key={i} className="parchment-card rounded-2xl p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-black text-amber-300">
                        {card.year}
                      </span>
                      <div className="rounded-lg bg-slate-900 p-1">
                        <HistorySymbolSvg symbol={card.symbol} size={28} />
                      </div>
                    </div>
                    <h3 className="text-sm font-black text-slate-900">{card.title}</h3>
                    <p className="text-xs text-slate-700 leading-relaxed">{card.fact}</p>
                  </article>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* VIEW 3: ACTIVE PRACTICE OR BOSS MASTERY RUNNER (ZERO ADS) */}
        {screen === 'run' && (
          <ChallengeRunner
            grade={activeGrade}
            mode={runMode}
            readAloud={progress.readAloud}
            onExit={() => setScreen('grade')}
            onComplete={handleRunComplete}
          />
        )}

        {/* VIEW 4: RESULT SCREEN */}
        {screen === 'result' && lastResult && (
          <div className="mx-auto max-w-lg">
            <div className="navy-card rounded-3xl p-6 text-center space-y-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-400/20 border border-amber-300/50 text-amber-300">
                {lastResult.mode === 'boss' && lastResult.passed ? (
                  <Award className="w-9 h-9" />
                ) : (
                  <BookOpen className="w-8 h-8" />
                )}
              </div>

              <h2 className="text-2xl font-black text-white">
                {lastResult.mode === 'practice'
                  ? 'Practice Round Complete!'
                  : lastResult.passed
                    ? `${activeGrade.label} Mastered!`
                    : `Keep Studying, ${activeGrade.label}!`}
              </h2>

              <div className="text-4xl font-black text-amber-300">
                {lastResult.correctCount}/{lastResult.totalCount}{' '}
                <span className="text-lg text-slate-300">({lastResult.pct}%)</span>
              </div>

              {lastResult.mode === 'boss' && lastResult.passed && (
                <div className="flex justify-center gap-1.5">
                  {[1, 2, 3].map((n) => (
                    <Star
                      key={n}
                      className={`w-7 h-7 ${
                        n <= lastResult.stars ? 'fill-amber-400 text-amber-400' : 'text-slate-600'
                      }`}
                    />
                  ))}
                </div>
              )}

              <p className="text-xs sm:text-sm text-slate-300">
                {lastResult.mode === 'practice'
                  ? `You're ready to challenge ${activeGrade.bossName} for Mastery (${activeGrade.passThresholdPct}%+ to unlock the next grade)!`
                  : lastResult.passed
                    ? activeGrade.gradeNumber < 12
                      ? `You defeated ${activeGrade.bossName} and unlocked ${getGradeByNumber(activeGrade.gradeNumber + 1)?.label}!`
                      : 'Congratulations! You mastered every grade from Kindergarten through 12th Grade!'
                    : `Score at least ${activeGrade.passThresholdPct}% to pass ${activeGrade.bossName}'s Mastery Check. Review the milestone cards and try again!`}
              </p>

              <div className="rounded-2xl bg-amber-500/10 border border-amber-400/30 p-3.5 text-left">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                  📖 {activeGrade.scripture.moralTitle} · {activeGrade.scripture.reference}
                </div>
                <p className="mt-1 text-xs italic text-amber-100">“{activeGrade.scripture.verse}”</p>
                <p className="mt-1 text-[11px] text-slate-300">{activeGrade.scripture.moral}</p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                {lastResult.mode === 'boss' && lastResult.passed ? (
                  <button
                    type="button"
                    onClick={handleAdvanceAfterPass}
                    className="flex-1 py-3 rounded-xl bg-gradient-to-r from-amber-300 to-sky-300 text-slate-950 font-black text-sm"
                  >
                    {activeGrade.gradeNumber < 12
                      ? `Advance to ${getGradeByNumber(activeGrade.gradeNumber + 1)?.label} →`
                      : 'Claim K–12 Honors Diploma 🎓'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleStartRun('boss')}
                    className="flex-1 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm"
                  >
                    {lastResult.mode === 'practice' ? `Challenge ${activeGrade.bossName} ⚔️` : 'Retry Grade Boss ↺'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setScreen('grade')}
                  className="py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm"
                >
                  Review Facts
                </button>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 5: K-12 GRADUATION HONORS DIPLOMA */}
        {screen === 'diploma' && (
          <div className="mx-auto max-w-2xl">
            <div className="parchment-card rounded-3xl p-7 sm:p-10 text-center space-y-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-900 text-amber-300 shadow-lg">
                <GraduationCap className="w-9 h-9" />
              </div>
              <div className="text-xs font-extrabold uppercase tracking-[0.25em] text-amber-800">
                Liberty Quest Academy
              </div>
              <h1 className="text-3xl sm:text-4xl font-black text-slate-900">
                K–12 U.S. History Honors Diploma
              </h1>
              <p className="text-sm text-slate-700 leading-relaxed max-w-lg mx-auto">
                Awarded for sequentially mastering all 13 grade levels from Kindergarten through 12th Grade—from
                foundational American symbols and the Constitution to modern civic and historical analysis.
              </p>
              <div className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-2 text-sm font-black text-amber-300">
                ⭐ {totalStars} / 39 Mastery Stars Earned
              </div>
              <blockquote className="mx-auto max-w-md rounded-2xl bg-amber-900/5 border border-amber-800/20 p-4 text-xs italic text-slate-800">
                “Wisdom is the principal thing; therefore get wisdom: and with all thy getting get understanding.”
                <footer className="mt-1 not-italic font-extrabold text-amber-900">— Proverbs 4:7 (KJV)</footer>
              </blockquote>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setScreen('map')}
                  className="px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 font-black text-sm"
                >
                  Return to K–12 Campaign Map
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Between-Grade COPPA-Safe Contextual Interstitial */}
      <ChildSafeInterstitialModal creative={interstitial} onContinue={handleInterstitialDone} />

      {/* Parental Gate Modal */}
      <ParentalGateModal
        open={gateOpen}
        actionLabel={gateLabel}
        onCancel={() => {
          setGateOpen(false);
          setGateAction(null);
        }}
        onSuccess={() => {
          setGateOpen(false);
          const fn = gateAction;
          setGateAction(null);
          if (fn) fn();
        }}
      />

      {/* Parent & School Settings Panel (Only Opened Behind Parental Gate) */}
      {parentPanelOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4"
          onClick={() => setParentPanelOpen(false)}
        >
          <div
            className="navy-card w-full max-w-lg rounded-3xl p-6 text-left space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-amber-200 inline-flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                Parent, School &amp; COPPA Controls
              </h3>
              <button
                type="button"
                onClick={() => setParentPanelOpen(false)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 text-xs font-bold text-slate-300"
              >
                Close ✕
              </button>
            </div>

            {/* Ad-Free School Build Toggle */}
            <div className="rounded-2xl bg-slate-900 border border-slate-700 p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-black text-white">Ad-Free School Mode</div>
                <div className="text-xs text-slate-400">
                  {isBuildTimeSchoolMode()
                    ? 'Locked ON by build flag (VITE_SCHOOL_BUILD=true).'
                    : 'Disable all contextual banners & between-grade breaks for classroom use.'}
                </div>
              </div>
              <button
                type="button"
                disabled={isBuildTimeSchoolMode()}
                onClick={handleToggleSchoolMode}
                className={`px-3.5 py-2 rounded-xl text-xs font-black transition shrink-0 ${
                  schoolMode
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-800 border border-slate-600 text-slate-200'
                }`}
              >
                {schoolMode ? 'ON (Ad-Free)' : 'OFF'}
              </button>
            </div>

            {/* Compliance Audit Summary */}
            <div className="rounded-2xl bg-slate-900/90 border border-emerald-500/30 p-4 space-y-1.5 text-xs text-slate-300">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                COPPA · Google Play Families · Apple Kids Policy Status
              </div>
              <div>• Active Ad Wrapper: <strong className="text-white">{adManager.getProviderName()}</strong></div>
              <div>• Child-Directed Treatment: <strong className="text-emerald-300">{String(STRICT_CHILD_AD_POLICY.childDirectedTreatment)}</strong></div>
              <div>• Non-Personalized Contextual Only: <strong className="text-emerald-300">{String(STRICT_CHILD_AD_POLICY.nonPersonalizedOnly)}</strong></div>
              <div>• Max Ad Content Rating: <strong className="text-emerald-300">{STRICT_CHILD_AD_POLICY.maxAdContentRating}</strong></div>
              <div>• Persistent Device IDs / Behavioral Tracking: <strong className="text-emerald-300">Disabled (Zero Tracking)</strong></div>
              <div>• Interrupt Active Play: <strong className="text-emerald-300">Never (Between-grade transitions only)</strong></div>
            </div>

            {/* Parent-Gated External Links */}
            <div className="flex flex-wrap gap-2">
              <a
                href="/"
                className="flex-1 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-center text-xs font-bold text-sky-200"
              >
                ← Return to Manifest
              </a>
              <a
                href="/bible"
                className="flex-1 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-center text-xs font-bold text-amber-200"
              >
                📖 Open Manifest Bible Tools
              </a>
            </div>

            <div className="border-t border-slate-800 pt-3 flex justify-between items-center">
              <span className="text-[11px] text-slate-400">Progress is stored locally on this device only.</span>
              <button
                type="button"
                onClick={handleResetProgress}
                className="px-3 py-1.5 rounded-lg bg-rose-500/20 border border-rose-500/40 text-xs font-bold text-rose-200 hover:bg-rose-500/30"
              >
                Reset Progress
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
