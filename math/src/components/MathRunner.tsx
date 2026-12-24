import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Heart,
  Lightbulb,
  Shield,
  Volume2,
  XCircle,
} from 'lucide-react';
import { GeneratedProblem, GradeMathData } from '../types/math';
import { MathDiagramSvg } from './MathDiagramSvg';
import { playCorrect, playWrong } from '../utils/sfx';

export interface RunResult {
  mode: 'practice' | 'boss';
  correct: number;
  total: number;
  pct: number;
  passed: boolean;
  stars: number;
}

interface MathRunnerProps {
  grade: GradeMathData;
  mode: 'practice' | 'boss';
  problems: GeneratedProblem[];
  readAloud: boolean;
  soundEnabled: boolean;
  onExit: () => void;
  onComplete: (result: RunResult) => void;
}

export function MathRunner({
  grade,
  mode,
  problems,
  readAloud,
  soundEnabled,
  onExit,
  onComplete,
}: MathRunnerProps) {
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [hintsShown, setHintsShown] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);

  const current = problems[idx];
  const maxHearts = 3;
  const heartsLeft = Math.max(0, maxHearts - wrongCount);
  const bossMaxHp = problems.length;
  const bossHpLeft = Math.max(0, bossMaxHp - correctCount);

  useEffect(() => {
    if (!readAloud || !current || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(current.prompt);
      utter.rate = grade.gradeNumber <= 2 ? 0.92 : 1.0;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore TTS errors on unsupported devices
    }
    return () => {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    };
  }, [idx, readAloud, current, grade.gradeNumber]);

  const speakCurrent = () => {
    if (!current || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(current.prompt);
      utter.rate = grade.gradeNumber <= 2 ? 0.92 : 1.0;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore
    }
  };

  const handleChoose = (optIndex: number) => {
    if (selected !== null) return;
    setSelected(optIndex);
    const isCorrect = optIndex === current.correctIndex;
    if (isCorrect) {
      setCorrectCount((c) => c + 1);
      playCorrect(soundEnabled);
    } else {
      setWrongCount((w) => w + 1);
      playWrong(soundEnabled);
    }
  };

  const handleNext = () => {
    const isLast = idx + 1 >= problems.length;
    if (isLast) {
      const total = problems.length;
      const pct = Math.round((correctCount / total) * 100);
      const passed = pct >= grade.passThresholdPct;
      const stars = pct === 100 ? 3 : pct >= 85 ? 2 : passed ? 1 : 0;
      onComplete({ mode, correct: correctCount, total, pct, passed, stars });
      return;
    }
    setIdx((i) => i + 1);
    setSelected(null);
    setHintsShown(0);
  };

  if (!current) return null;

  const isAnswered = selected !== null;
  const isCorrect = selected === current.correctIndex;

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {grade.shortLabel}
        </button>

        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="rounded-full bg-sky-500/20 px-3 py-1 text-sky-300 border border-sky-400/30">
            {mode === 'boss' ? `Boss Exam · ${grade.bossName}` : 'Procedural Practice'}
          </span>
          <span className="rounded-full bg-slate-800 px-3 py-1 text-slate-200">
            Question {idx + 1} / {problems.length}
          </span>
        </div>
      </div>

      {mode === 'boss' && (
        <div className="math-panel mb-4 rounded-2xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-amber-400" />
              <div>
                <div className="text-sm font-bold text-white">{grade.bossName}</div>
                <div className="text-xs text-slate-400">{grade.bossTitle}</div>
              </div>
            </div>
            <div className="flex items-center gap-1.5" aria-label="Student hearts">
              {Array.from({ length: maxHearts }, (_, i) => (
                <Heart
                  key={i}
                  className={`h-5 w-5 ${i < heartsLeft ? 'fill-rose-500 text-rose-500' : 'text-slate-700'}`}
                />
              ))}
            </div>
          </div>
          <div className="mt-3">
            <div className="flex justify-between text-[11px] text-slate-400">
              <span>Boss Shield HP</span>
              <span>{bossHpLeft} / {bossMaxHp}</span>
            </div>
            <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all duration-300"
                style={{ width: `${Math.round((bossHpLeft / bossMaxHp) * 100)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      <div className="math-panel rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-md bg-slate-800 px-2.5 py-1 text-xs font-semibold text-sky-300">
            {current.domain} · {current.skillLabel}
          </span>
          <button
            type="button"
            onClick={speakCurrent}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:border-sky-400 hover:text-white"
          >
            <Volume2 className="h-3.5 w-3.5" />
            Read Aloud
          </button>
        </div>

        <h2 className="mt-4 text-lg font-bold leading-snug text-white sm:text-xl">
          {current.prompt}
        </h2>

        {current.equationDisplay && (
          <div className="mt-4 rounded-xl border border-sky-400/35 bg-slate-950/90 px-4 py-4 text-center font-mono text-xl font-bold tracking-wide text-sky-200 sm:text-2xl">
            {current.equationDisplay}
          </div>
        )}

        {current.diagram && <MathDiagramSvg diagram={current.diagram} />}

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {current.options.map((opt, i) => {
            const letter = ['A', 'B', 'C', 'D'][i];
            let style =
              'border-slate-700 bg-slate-900/90 text-slate-100 hover:border-sky-400 hover:bg-slate-800/90';
            if (isAnswered) {
              if (i === current.correctIndex) {
                style = 'border-emerald-400 bg-emerald-500/20 text-emerald-100';
              } else if (i === selected) {
                style = 'border-rose-400 bg-rose-500/20 text-rose-100';
              } else {
                style = 'border-slate-800 bg-slate-900/50 text-slate-500';
              }
            }
            return (
              <button
                key={i}
                type="button"
                disabled={isAnswered}
                onClick={() => handleChoose(i)}
                className={`flex items-center gap-3 rounded-xl border-2 px-4 py-3.5 text-left font-medium transition ${style}`}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-800 font-mono text-xs font-bold text-sky-300">
                  {letter}
                </span>
                <span className="font-mono text-base sm:text-lg">{opt}</span>
              </button>
            );
          })}
        </div>

        {!isAnswered && mode === 'practice' && current.hintSteps.length > 0 && (
          <div className="mt-4">
            {hintsShown < current.hintSteps.length && (
              <button
                type="button"
                onClick={() => setHintsShown((h) => h + 1)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
              >
                <Lightbulb className="h-4 w-4" />
                {hintsShown === 0 ? 'Show Step-by-Step Hint' : 'Reveal Next Hint Step'}
              </button>
            )}
            {hintsShown > 0 && (
              <div className="mt-3 space-y-2 rounded-xl border border-amber-400/30 bg-amber-950/30 p-3.5 text-sm text-amber-100">
                {current.hintSteps.slice(0, hintsShown).map((step, sIdx) => (
                  <div key={sIdx} className="flex gap-2">
                    <span className="font-bold text-amber-300">Step {sIdx + 1}:</span>
                    <span>{step}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {isAnswered && (
          <div
            className={`mt-5 rounded-xl border p-4 ${
              isCorrect
                ? 'border-emerald-400/40 bg-emerald-950/40 text-emerald-100'
                : 'border-rose-400/40 bg-rose-950/40 text-rose-100'
            }`}
          >
            <div className="flex items-center gap-2 font-bold">
              {isCorrect ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  <span>Correct!</span>
                </>
              ) : (
                <>
                  <XCircle className="h-5 w-5 text-rose-400" />
                  <span>Not quite — the exact answer is {current.correctAnswer}</span>
                </>
              )}
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-200">{current.explanation}</p>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-sky-400"
              >
                {idx + 1 >= problems.length ? 'See Results' : 'Next Problem'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
