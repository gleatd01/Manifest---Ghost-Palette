import { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  Compass,
  ExternalLink,
  GraduationCap,
  Lock,
  Play,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ALL_GRADES, BAND_META, getGradeById } from './data/curriculum';
import { GeneratedProblem, GradeMathData, MathProgress } from './types/math';
import { generateGradeSet } from './engine/mathGenerator';
import {
  STRICT_CHILD_AD_POLICY,
  isBuildTimeSchoolMode,
  isSchoolAdFreeMode,
  setSchoolAdFreeMode,
} from './config/appConfig';
import { ContextualAdCreative, adManager } from './services/adWrapper';
import { ChildSafeBanner, ChildSafeInterstitialModal } from './components/ChildSafeAdSlot';
import { ParentalGateModal } from './components/ParentalGateModal';
import { MathRunner, RunResult } from './components/MathRunner';
import { playVictory } from './utils/sfx';

const STORAGE_KEY = 'apex_math_k12_progress_v1';

const DEFAULT_PROGRESS: MathProgress = {
  unlockedGrade: 0,
  gradeStars: {},
  gradeBestPct: {},
  practiceDone: {},
  graduated: false,
  readAloud: false,
  soundEnabled: true,
};

function loadProgress(): MathProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    return { ...DEFAULT_PROGRESS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

function saveProgress(p: MathProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // Ignore storage quota errors
  }
}

type Screen = 'map' | 'hub' | 'runner' | 'result' | 'diploma';

interface PendingGate {
  label: string;
  action: () => void;
}

export default function App() {
  const [progress, setProgress] = useState<MathProgress>(loadProgress);
  const [screen, setScreen] = useState<Screen>('map');
  const [selectedGradeId, setSelectedGradeId] = useState<string>('grade-k');
  const [runMode, setRunMode] = useState<'practice' | 'boss'>('practice');
  const [activeProblems, setActiveProblems] = useState<GeneratedProblem[]>([]);
  const [lastResult, setLastResult] = useState<RunResult | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [pendingGate, setPendingGate] = useState<PendingGate | null>(null);
  const [schoolMode, setSchoolMode] = useState<boolean>(isSchoolAdFreeMode());
  const [interstitial, setInterstitial] = useState<ContextualAdCreative | null>(null);

  const selectedGrade: GradeMathData = useMemo(
    () => getGradeById(selectedGradeId) || ALL_GRADES[0],
    [selectedGradeId]
  );

  const completedGradesCount = useMemo(
    () => ALL_GRADES.filter((g) => (progress.gradeStars[g.id] || 0) > 0).length,
    [progress.gradeStars]
  );

  const totalStars = useMemo(
    () => Object.values(progress.gradeStars).reduce((a, b) => a + b, 0),
    [progress.gradeStars]
  );

  const mapBanner = useMemo(() => {
    if (screen !== 'map' || schoolMode) return null;
    return adManager.getMapBanner();
  }, [screen, schoolMode]);

  const updateProgress = (updater: (prev: MathProgress) => MathProgress) => {
    setProgress((prev) => {
      const next = updater(prev);
      saveProgress(next);
      return next;
    });
  };

  const requireParentGate = (label: string, action: () => void) => {
    setPendingGate({ label, action });
  };

  const openGrade = (grade: GradeMathData) => {
    if (grade.gradeNumber > progress.unlockedGrade) return;
    setSelectedGradeId(grade.id);
    setScreen('hub');
  };

  const startRun = (grade: GradeMathData, mode: 'practice' | 'boss') => {
    const count = mode === 'boss' ? grade.bossQuestionCount : 5;
    setActiveProblems(generateGradeSet(grade, count));
    setRunMode(mode);
    setLastResult(null);
    setScreen('runner');
  };

  const handleRunComplete = (result: RunResult) => {
    setLastResult(result);
    const grade = selectedGrade;
    if (result.mode === 'practice') {
      updateProgress((prev) => ({
        ...prev,
        practiceDone: { ...prev.practiceDone, [grade.id]: true },
      }));
    } else {
      if (result.passed) {
        playVictory(progress.soundEnabled);
        updateProgress((prev) => {
          const prevStars = prev.gradeStars[grade.id] || 0;
          const prevBest = prev.gradeBestPct[grade.id] || 0;
          const nextUnlocked = Math.max(prev.unlockedGrade, Math.min(12, grade.gradeNumber + 1));
          const graduated = prev.graduated || grade.gradeNumber === 12;
          return {
            ...prev,
            unlockedGrade: nextUnlocked,
            graduated,
            gradeStars: { ...prev.gradeStars, [grade.id]: Math.max(prevStars, result.stars) },
            gradeBestPct: { ...prev.gradeBestPct, [grade.id]: Math.max(prevBest, result.pct) },
          };
        });
      } else {
        updateProgress((prev) => ({
          ...prev,
          gradeBestPct: {
            ...prev.gradeBestPct,
            [grade.id]: Math.max(prev.gradeBestPct[grade.id] || 0, result.pct),
          },
        }));
      }
    }
    setScreen('result');
  };

  const handleReturnFromResult = (advanceToNext: boolean) => {
    const completedBoss = lastResult?.mode === 'boss' && lastResult.passed;
    if (advanceToNext && selectedGrade.gradeNumber === 12 && completedBoss) {
      setScreen('diploma');
      return;
    }

    if (completedBoss) {
      // Strictly between completed grade levels, never during active gameplay
      const creative = adManager.requestPostGradeInterstitial(selectedGrade.gradeNumber, false);
      if (creative) {
        setInterstitial(creative);
      }
    }

    if (advanceToNext && selectedGrade.gradeNumber < 12) {
      const nextGrade = ALL_GRADES.find((g) => g.gradeNumber === selectedGrade.gradeNumber + 1);
      if (nextGrade) {
        setSelectedGradeId(nextGrade.id);
        setScreen('hub');
        return;
      }
    }
    setScreen('map');
  };

  const toggleSchoolMode = (nextValue: boolean) => {
    setSchoolAdFreeMode(nextValue);
    adManager.refreshConfig();
    setSchoolMode(isSchoolAdFreeMode());
  };

  const resetProgress = () => {
    saveProgress(DEFAULT_PROGRESS);
    setProgress(DEFAULT_PROGRESS);
    setSelectedGradeId('grade-k');
    setScreen('map');
    setShowSettings(false);
  };

  const buildTimeSchool = isBuildTimeSchoolMode();

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#070d1a] via-[#0c162d] to-[#070d1a] text-slate-100 pb-12">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-sky-500/25 bg-[#070d1a]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <button
            type="button"
            onClick={() => setScreen('map')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-indigo-600 text-slate-950 shadow-lg">
              <Calculator className="h-6 w-6" />
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight text-white">
                Apex Math <span className="text-sky-400">K–12</span>
              </div>
              <div className="text-[11px] text-slate-400">
                Procedural Mastery Quest · {completedGradesCount}/13 Grades
              </div>
            </div>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-300">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {totalStars} / 39
            </div>

            <button
              type="button"
              onClick={() => updateProgress((p) => ({ ...p, readAloud: !p.readAloud }))}
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
                progress.readAloud
                  ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                  : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
              }`}
              title="Toggle automatic read-aloud voice for problems"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">TTS</span>
            </button>

            <button
              type="button"
              onClick={() => updateProgress((p) => ({ ...p, soundEnabled: !p.soundEnabled }))}
              className="rounded-xl border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:text-white"
              title="Toggle sound effects"
              aria-label="Toggle sound effects"
            >
              {progress.soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => requireParentGate('Parent & School Settings', () => setShowSettings(true))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-sky-400"
            >
              <Settings className="h-3.5 w-3.5" />
              Parents
            </button>

            <button
              type="button"
              onClick={() =>
                requireParentGate('Manifest Portal', () => {
                  window.location.href = '/';
                })
              }
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:border-sky-400 hover:text-white"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Manifest</span>
            </button>
          </div>
        </div>
      </header>

      {/* SCREEN 1: K-12 CAMPAIGN MAP */}
      {screen === 'map' && (
        <main className="mx-auto max-w-5xl px-4 pt-6">
          <div className="math-panel rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-0.5 text-[11px] font-bold text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {schoolMode ? 'AD-FREE SCHOOL MODE' : 'COPPA & FAMILIES SAFE'}
                </div>
                <h1 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
                  Conquer All 13 Grades: Kindergarten to Calculus
                </h1>
                <p className="mt-1 max-w-2xl text-sm text-slate-300">
                  Every problem is generated procedurally with fresh values, step-by-step hints, and verified answer keys. Pass each grade&apos;s Mastery Boss at 80%+ to unlock the next tier.
                </p>
              </div>
              {progress.graduated && (
                <button
                  type="button"
                  onClick={() => setScreen('diploma')}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 px-4 py-2.5 text-sm font-extrabold text-slate-950 shadow-lg hover:brightness-105"
                >
                  <GraduationCap className="h-5 w-5" />
                  View K–12 Diploma
                </button>
              )}
            </div>

            <div className="mt-4">
              <div className="flex justify-between text-xs text-slate-400">
                <span>K–12 Mastery Campaign</span>
                <span>{Math.round((completedGradesCount / 13) * 100)}% Complete</span>
              </div>
              <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 via-indigo-400 to-amber-400 transition-all duration-500"
                  style={{ width: `${Math.round((completedGradesCount / 13) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-6">
            {BAND_META.map((band) => {
              const bandGrades = ALL_GRADES.filter((g) => g.band === band.id);
              return (
                <section key={band.id}>
                  <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-extrabold text-white">{band.title}</h2>
                      <p className="text-xs text-slate-400">{band.subtitle}</p>
                    </div>
                    <span className="rounded-full bg-slate-800 px-3 py-0.5 text-xs font-semibold text-sky-300">
                      {band.badge}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                    {bandGrades.map((grade) => {
                      const unlocked = grade.gradeNumber <= progress.unlockedGrade;
                      const stars = progress.gradeStars[grade.id] || 0;
                      const best = progress.gradeBestPct[grade.id];
                      return (
                        <button
                          key={grade.id}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => openGrade(grade)}
                          className={`group relative rounded-2xl border p-4 text-left transition ${
                            unlocked
                              ? 'border-sky-500/35 bg-slate-900/90 hover:-translate-y-0.5 hover:border-sky-400 hover:bg-slate-800/90'
                              : 'cursor-not-allowed border-slate-800 bg-slate-950/60 opacity-60'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span
                              className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-xs font-extrabold text-slate-950"
                              style={{ backgroundColor: unlocked ? grade.accentColor : '#334155', color: unlocked ? '#0f172a' : '#94a3b8' }}
                            >
                              {grade.shortLabel}
                            </span>
                            {unlocked ? (
                              <div className="flex items-center gap-0.5">
                                {[1, 2, 3].map((s) => (
                                  <Star
                                    key={s}
                                    className={`h-4 w-4 ${
                                      s <= stars ? 'fill-amber-400 text-amber-400' : 'text-slate-700'
                                    }`}
                                  />
                                ))}
                              </div>
                            ) : (
                              <Lock className="h-4 w-4 text-slate-500" />
                            )}
                          </div>

                          <div className="mt-3 text-base font-bold text-white">{grade.label}</div>
                          <div className="mt-0.5 text-xs text-slate-400">{grade.topicTitle}</div>

                          <div className="mt-3 flex items-center justify-between text-[11px]">
                            <span className="text-sky-300 font-semibold">
                              {unlocked
                                ? stars > 0
                                  ? `Mastered (${best || 80}%)`
                                  : 'Ready to Master →'
                                : `Pass ${ALL_GRADES[grade.gradeNumber - 1]?.shortLabel} Boss`}
                            </span>
                            <span className="text-slate-500">{grade.skills.length} Skills</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>

          <ChildSafeBanner creative={mapBanner} />
        </main>
      )}

      {/* SCREEN 2: GRADE STUDY HUB */}
      {screen === 'hub' && (
        <main className="mx-auto max-w-4xl px-4 pt-6 space-y-5">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setScreen('map')}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
            >
              ← All 13 Grades
            </button>
            <span className="rounded-full bg-slate-800 px-3 py-1 text-xs font-semibold text-sky-300">
              {selectedGrade.readingLevel}
            </span>
          </div>

          <div className="math-panel rounded-2xl p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-sky-400">
                  Band {selectedGrade.band} · Tier {selectedGrade.gradeNumber + 1} of 13
                </div>
                <h1 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
                  {selectedGrade.label}: {selectedGrade.topicTitle}
                </h1>
              </div>
              <div className="flex items-center gap-1">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`h-6 w-6 ${
                      s <= (progress.gradeStars[selectedGrade.id] || 0)
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-700'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Scripture & Character Wisdom */}
            <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-950/25 p-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
                <BookOpen className="h-4 w-4" />
                {selectedGrade.scripture.reference} · {selectedGrade.scripture.moralTitle}
              </div>
              <p className="mt-1.5 italic text-sm text-amber-100">
                &ldquo;{selectedGrade.scripture.verse}&rdquo;
              </p>
              <p className="mt-1 text-xs text-slate-300">{selectedGrade.scripture.moral}</p>
            </div>

            {/* Action Launch Buttons */}
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => startRun(selectedGrade, 'practice')}
                className="flex items-center justify-between rounded-2xl border border-sky-400/40 bg-sky-500/15 p-4 text-left hover:bg-sky-500/25"
              >
                <div>
                  <div className="flex items-center gap-2 text-base font-bold text-white">
                    <Play className="h-4 w-4 text-sky-300" />
                    Practice Lab (5 Problems)
                  </div>
                  <p className="mt-1 text-xs text-slate-300">
                    Fresh procedural problems with algorithmic step-by-step hints.
                  </p>
                </div>
                <Sparkles className="h-6 w-6 text-sky-300 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => startRun(selectedGrade, 'boss')}
                className="flex items-center justify-between rounded-2xl border border-amber-400/50 bg-gradient-to-r from-amber-500/20 to-rose-500/20 p-4 text-left hover:brightness-110"
              >
                <div>
                  <div className="flex items-center gap-2 text-base font-bold text-white">
                    <Swords className="h-4 w-4 text-amber-300" />
                    Challenge {selectedGrade.bossName}
                  </div>
                  <p className="mt-1 text-xs text-slate-200">
                    {selectedGrade.bossQuestionCount} fresh problems · Score {selectedGrade.passThresholdPct}%+ to unlock next grade.
                  </p>
                </div>
                <Award className="h-6 w-6 text-amber-300 shrink-0" />
              </button>
            </div>
          </div>

          {/* Concept Cards */}
          <div>
            <h2 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-sky-300">
              <Compass className="h-4 w-4" />
              Key Grade Concepts & Formulas
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {selectedGrade.conceptCards.map((card, i) => (
                <div key={i} className="math-panel rounded-2xl p-4">
                  <span className="rounded bg-sky-500/20 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                    {card.badge}
                  </span>
                  <h3 className="mt-2 text-sm font-bold text-white">{card.title}</h3>
                  <div className="mt-2 rounded-lg bg-slate-950 px-2.5 py-2 font-mono text-xs font-semibold text-sky-200">
                    {card.formula}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">{card.summary}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Boss Intro & Skill Checklist */}
          <div className="math-panel rounded-2xl p-5">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Boss Checkpoint · {selectedGrade.bossName} ({selectedGrade.bossTitle})
            </div>
            <p className="mt-1 text-sm text-slate-200">&ldquo;{selectedGrade.bossGreeting}&rdquo;</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {selectedGrade.skills.map((sk) => (
                <span
                  key={sk.id}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs text-slate-300"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-sky-400" />
                  {sk.label}
                </span>
              ))}
            </div>
          </div>
        </main>
      )}

      {/* SCREEN 3: ACTIVE PROBLEM RUNNER (ZERO ADS!) */}
      {screen === 'runner' && (
        <MathRunner
          grade={selectedGrade}
          mode={runMode}
          problems={activeProblems}
          readAloud={progress.readAloud}
          soundEnabled={progress.soundEnabled}
          onExit={() => setScreen('hub')}
          onComplete={handleRunComplete}
        />
      )}

      {/* SCREEN 4: RESULT SUMMARY */}
      {screen === 'result' && lastResult && (
        <main className="mx-auto max-w-xl px-4 pt-10">
          <div className="math-panel rounded-2xl p-6 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-sky-500/20 text-sky-300">
              {lastResult.passed ? <Award className="h-9 w-9 text-amber-400" /> : <RotateCcw className="h-8 w-8 text-sky-300" />}
            </div>

            <h1 className="mt-4 text-2xl font-extrabold text-white">
              {lastResult.mode === 'boss'
                ? lastResult.passed
                  ? `${selectedGrade.label} Mastered!`
                  : `${selectedGrade.bossName} Held the Gate`
                : 'Practice Complete!'}
            </h1>

            <p className="mt-1 text-sm text-slate-300">
              You solved <strong className="text-white">{lastResult.correct}</strong> of{' '}
              <strong className="text-white">{lastResult.total}</strong> fresh procedural problems ({lastResult.pct}%).
            </p>

            {lastResult.mode === 'boss' && (
              <div className="mt-4 flex justify-center gap-2">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`h-8 w-8 ${
                      s <= lastResult.stars ? 'fill-amber-400 text-amber-400' : 'text-slate-700'
                    }`}
                  />
                ))}
              </div>
            )}

            <p className="mt-4 rounded-xl bg-slate-900/90 p-3 text-xs text-slate-300">
              {lastResult.mode === 'boss'
                ? lastResult.passed
                  ? selectedGrade.gradeNumber === 12
                    ? 'You conquered Kindergarten through 12th Grade! Claim your Apex Math K–12 Honors Diploma.'
                    : `Next tier unlocked! You are ready for ${ALL_GRADES[selectedGrade.gradeNumber + 1]?.label}.`
                  : `Score at least ${selectedGrade.passThresholdPct}% on the boss exam to unlock the next grade. Try Practice Lab with step-by-step hints first!`
                : 'Every practice run generates brand-new numbers. Ready to challenge the Grade Boss?'}
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => startRun(selectedGrade, lastResult.mode)}
                className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800"
              >
                New Randomized Set
              </button>

              {lastResult.mode === 'practice' && (
                <button
                  type="button"
                  onClick={() => startRun(selectedGrade, 'boss')}
                  className="rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300"
                >
                  Challenge Boss Now
                </button>
              )}

              {lastResult.mode === 'boss' && lastResult.passed && (
                <button
                  type="button"
                  onClick={() => handleReturnFromResult(true)}
                  className="rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-sky-400"
                >
                  {selectedGrade.gradeNumber === 12 ? 'Claim K–12 Diploma →' : 'Continue to Next Grade →'}
                </button>
              )}

              <button
                type="button"
                onClick={() => handleReturnFromResult(false)}
                className="rounded-xl border border-sky-400/30 px-4 py-2.5 text-sm font-semibold text-sky-300 hover:bg-sky-500/10"
              >
                Campaign Map
              </button>
            </div>
          </div>
        </main>
      )}

      {/* SCREEN 5: K-12 HONORS DIPLOMA */}
      {screen === 'diploma' && (
        <main className="mx-auto max-w-2xl px-4 pt-10">
          <div className="chalk-card rounded-3xl p-8 text-center">
            <GraduationCap className="mx-auto h-14 w-14 text-indigo-600" />
            <div className="mt-2 text-xs font-extrabold uppercase tracking-[0.25em] text-sky-700">
              Apex Math · K–12 Mastery Honors
            </div>
            <h1 className="mt-2 text-3xl font-black text-slate-900">
              Certificate of Complete K–12 Math Mastery
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-700">
              Awarded for sequentially conquering all 13 tiers from Kindergarten Counting and Shapes through High School Algebra, Geometry Proofs, Trigonometry, Statistics, and Calculus.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-amber-100 px-4 py-1.5 text-sm font-bold text-amber-900 border border-amber-300">
              <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
              Total Mastery Stars Earned: {totalStars} / 39
            </div>
            <p className="mt-5 italic text-xs text-slate-600">
              &ldquo;If any of you lack wisdom, let him ask of God, that giveth to all men liberally, and upbraideth not; and it shall be given him.&rdquo; — James 1:5 (KJV)
            </p>
            <div className="mt-6">
              <button
                type="button"
                onClick={() => setScreen('map')}
                className="rounded-xl bg-slate-900 px-6 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
              >
                Return to K–12 Map
              </button>
            </div>
          </div>
        </main>
      )}

      {/* PARENT-GATED SETTINGS & COPPA COMPLIANCE MODAL */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
          <div className="math-panel w-full max-w-lg rounded-2xl p-6 text-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                <ShieldCheck className="h-5 w-5 text-emerald-400" />
                Parent & School Compliance Center
              </h2>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="rounded-lg px-2 py-1 text-sm text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                Close
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-950/25 p-4 text-xs space-y-1.5 text-slate-200">
              <div className="font-bold text-emerald-300">COPPA / Google Play Families / Apple Kids Audit</div>
              <div>• Active Ad Adapter: <code className="text-sky-300">{adManager.getProviderName()}</code></div>
              <div>• Child-Directed Treatment: <strong>{String(STRICT_CHILD_AD_POLICY.childDirectedTreatment)}</strong></div>
              <div>• Non-Personalized Contextual Ads Only: <strong>{String(STRICT_CHILD_AD_POLICY.nonPersonalizedOnly)}</strong></div>
              <div>• Max Ad Content Rating: <strong>{STRICT_CHILD_AD_POLICY.maxAdContentRating}</strong></div>
              <div>• Persistent Device IDs / Behavioral Tracking: <strong>Disabled (false)</strong></div>
              <div>• Interrupt Active Gameplay or Exams: <strong>Never (false)</strong></div>
            </div>

            <div className="mt-4 rounded-xl border border-slate-700 bg-slate-900 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-white">Ad-Free School Mode</div>
                  <div className="text-xs text-slate-400">
                    {buildTimeSchool
                      ? 'Locked ON by build flag (VITE_SCHOOL_BUILD=true).'
                      : 'Disables all contextual banners and between-grade interstitials immediately.'}
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={schoolMode}
                  disabled={buildTimeSchool}
                  onChange={(e) => toggleSchoolMode(e.target.checked)}
                  className="h-5 w-5 accent-sky-400"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-4">
              <a
                href="/bible"
                className="inline-flex items-center gap-1 text-xs font-semibold text-sky-300 hover:underline"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Open Manifest Bible API
              </a>
              <button
                type="button"
                onClick={resetProgress}
                className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/25"
              >
                Reset K–12 Progress
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PARENTAL GATE MODAL */}
      {pendingGate && (
        <ParentalGateModal
          actionLabel={pendingGate.label}
          onCancel={() => setPendingGate(null)}
          onSuccess={() => {
            const fn = pendingGate.action;
            setPendingGate(null);
            fn();
          }}
        />
      )}

      {/* BETWEEN-GRADE CONTEXTUAL INTERSTITIAL */}
      {interstitial && (
        <ChildSafeInterstitialModal
          creative={interstitial}
          onClose={() => setInterstitial(null)}
        />
      )}
    </div>
  );
}
