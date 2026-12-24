import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Heart,
  Lightbulb,
  Shield,
  Volume2,
  XCircle,
} from 'lucide-react';
import type { GradeLevelData, HistoryChallenge, TimelineItem } from '../types/history';
import { HistorySymbolSvg } from './HistorySymbolSvg';
import { sfx } from '../utils/sfx';

export interface RunResult {
  mode: 'practice' | 'boss';
  correctCount: number;
  totalCount: number;
  pct: number;
  passed: boolean;
  stars: number;
}

interface ChallengeRunnerProps {
  grade: GradeLevelData;
  mode: 'practice' | 'boss';
  readAloud: boolean;
  onExit: () => void;
  onComplete: (result: RunResult) => void;
}

export const ChallengeRunner: React.FC<ChallengeRunnerProps> = ({
  grade,
  mode,
  readAloud,
  onExit,
  onComplete,
}) => {
  const questions: HistoryChallenge[] = grade.challenges;
  const [idx, setIdx] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [showHint, setShowHint] = useState(false);

  // Multiple choice state
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  // Timeline order state
  const [timelineOrder, setTimelineOrder] = useState<TimelineItem[]>([]);
  // Feedback state
  const [answered, setAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);

  const current = questions[idx];
  const isBoss = mode === 'boss';
  const maxMissesAllowed = Math.max(1, Math.floor(questions.length * (1 - grade.passThresholdPct / 100)));
  const maxHearts = maxMissesAllowed + 1;
  const heartsLeft = Math.max(0, maxHearts - wrongCount);
  const bossHpPct = Math.max(0, Math.round(((questions.length - correctCount) / questions.length) * 100));

  useEffect(() => {
    setSelectedOpt(null);
    setAnswered(false);
    setIsCorrect(false);
    setShowHint(false);
    if (current?.kind === 'timeline_order' && current.timelineItems) {
      setTimelineOrder([...current.timelineItems]);
    } else {
      setTimelineOrder([]);
    }
  }, [idx, current]);

  useEffect(() => {
    if (!readAloud || !current) return;
    speakText(current.prompt);
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [idx, readAloud, current]);

  const speakText = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = grade.gradeNumber <= 2 ? 0.92 : 1.0;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speech synthesis restrictions
    }
  };

  const handleSelectOption = (optIndex: number) => {
    if (answered || !current) return;
    setSelectedOpt(optIndex);
    const ok = optIndex === current.correctIndex;
    setAnswered(true);
    setIsCorrect(ok);
    if (ok) {
      setCorrectCount((c) => c + 1);
      sfx.correct();
    } else {
      setWrongCount((w) => w + 1);
      sfx.wrong();
    }
  };

  const moveTimelineItem = (index: number, delta: -1 | 1) => {
    if (answered) return;
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= timelineOrder.length) return;
    const copy = [...timelineOrder];
    const tmp = copy[index];
    copy[index] = copy[nextIdx];
    copy[nextIdx] = tmp;
    setTimelineOrder(copy);
  };

  const handleSubmitTimeline = () => {
    if (answered || timelineOrder.length === 0) return;
    let ok = true;
    for (let i = 1; i < timelineOrder.length; i++) {
      if (timelineOrder[i].year < timelineOrder[i - 1].year) {
        ok = false;
        break;
      }
    }
    setAnswered(true);
    setIsCorrect(ok);
    if (ok) {
      setCorrectCount((c) => c + 1);
      sfx.correct();
    } else {
      setWrongCount((w) => w + 1);
      sfx.wrong();
    }
  };

  const handleNext = () => {
    if (idx + 1 < questions.length) {
      setIdx((i) => i + 1);
      return;
    }
    const pct = Math.round((correctCount / questions.length) * 100);
    const passed = pct >= grade.passThresholdPct;
    const stars = !passed ? 0 : pct === 100 ? 3 : pct >= 90 ? 2 : 1;
    onComplete({
      mode,
      correctCount,
      totalCount: questions.length,
      pct,
      passed,
      stars,
    });
  };

  if (!current) return null;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {/* Top Quiz Header */}
      <div className="navy-card rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onExit}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
          >
            ← Back
          </button>
          <div>
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
              {isBoss ? `⚔️ Grade Mastery Boss • ${grade.label}` : `📚 Practice • ${grade.label}`}
            </div>
            <div className="text-xs font-bold text-slate-300">
              Question {idx + 1} of {questions.length} · Score: {correctCount}/{idx + (answered ? 1 : 0)}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isBoss && (
            <div className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 border border-rose-400/35 px-2.5 py-1">
              {Array.from({ length: maxHearts }).map((_, i) => (
                <Heart
                  key={i}
                  className={`w-3.5 h-3.5 ${
                    i < heartsLeft ? 'fill-rose-400 text-rose-400' : 'text-slate-600'
                  }`}
                />
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => speakText(current.prompt)}
            className="inline-flex items-center gap-1 rounded-xl bg-sky-500/15 border border-sky-400/35 px-2.5 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-500/25"
            title="Read Question Aloud"
          >
            <Volume2 className="w-3.5 h-3.5" />
            Read
          </button>
        </div>
      </div>

      {/* Boss Status Card */}
      {isBoss && (
        <div className="navy-card rounded-2xl p-3.5 flex items-center gap-3.5 border-rose-400/40">
          <div className="shrink-0 rounded-2xl bg-slate-900 border border-amber-400/40 p-2">
            <HistorySymbolSvg symbol={grade.symbol} size={46} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-black text-amber-200 truncate">
                {grade.bossName}{' '}
                <span className="text-[11px] font-semibold text-slate-400">· {grade.bossTitle}</span>
              </div>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-300">
                <Shield className="w-3 h-3" /> {bossHpPct}% Shield
              </span>
            </div>
            <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-800 border border-slate-700">
              <div
                className="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all duration-300"
                style={{ width: `${bossHpPct}%` }}
              />
            </div>
            <p className="mt-1 text-[11px] italic text-slate-300 truncate">“{grade.bossGreeting}”</p>
          </div>
        </div>
      )}

      {/* Question Card */}
      <div className="parchment-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-start gap-3">
          {current.symbol && (
            <div className="shrink-0 rounded-2xl bg-slate-900 p-2.5 shadow-md">
              <HistorySymbolSvg symbol={current.symbol} size={grade.gradeNumber <= 2 ? 60 : 48} />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <span className="inline-block rounded-full bg-amber-900/10 border border-amber-800/25 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-900">
              {current.kind === 'visual_match'
                ? 'Symbol Match'
                : current.kind === 'true_false'
                  ? 'True or False'
                  : current.kind === 'timeline_order'
                    ? 'Chronological Timeline'
                    : current.kind === 'cause_effect'
                      ? 'Cause & Effect Analysis'
                      : 'History Milestone'}
            </span>
            <h2 className="mt-2 text-lg sm:text-xl font-black text-slate-900 leading-snug">
              {current.prompt}
            </h2>
          </div>
        </div>

        {/* Hint (Practice Mode only) */}
        {!isBoss && !answered && (
          <div>
            {showHint ? (
              <div className="rounded-xl bg-amber-100/90 border border-amber-400 px-3.5 py-2 text-xs font-semibold text-amber-950">
                💡 Hint: {current.hint}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowHint(true)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 hover:underline"
              >
                <Lightbulb className="w-3.5 h-3.5" /> Need a hint?
              </button>
            )}
          </div>
        )}

        {/* Option Choices (MC / Visual / True-False / Cause-Effect) */}
        {current.kind !== 'timeline_order' && current.options && (
          <div className="grid grid-cols-1 gap-2.5">
            {current.options.map((opt, optIdx) => {
              const isSelected = selectedOpt === optIdx;
              const isRight = optIdx === current.correctIndex;
              let cls =
                'bg-white/95 border-slate-300 text-slate-900 hover:border-sky-600 hover:bg-sky-50';
              if (answered) {
                if (isRight) {
                  cls = 'bg-emerald-100 border-emerald-600 text-emerald-950 font-extrabold';
                } else if (isSelected && !isRight) {
                  cls = 'bg-rose-100 border-rose-500 text-rose-950';
                } else {
                  cls = 'bg-white/60 border-slate-200 text-slate-500';
                }
              }
              return (
                <button
                  key={optIdx}
                  type="button"
                  disabled={answered}
                  onClick={() => handleSelectOption(optIdx)}
                  className={`w-full text-left rounded-2xl border-2 px-4 py-3.5 text-sm sm:text-base font-semibold transition flex items-center justify-between gap-3 ${cls}`}
                >
                  <span>
                    <span className="inline-block w-6 font-black text-slate-500">
                      {String.fromCharCode(65 + optIdx)}.
                    </span>
                    {opt}
                  </span>
                  {answered && isRight && <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />}
                  {answered && isSelected && !isRight && (
                    <XCircle className="w-5 h-5 shrink-0 text-rose-600" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Timeline Ordering Challenge */}
        {current.kind === 'timeline_order' && (
          <div className="space-y-2.5">
            <p className="text-xs font-bold text-slate-600">
              Use the Up / Down arrows to put events from EARLIEST (1) to LATEST ({timelineOrder.length}):
            </p>
            {timelineOrder.map((item, i) => (
              <div
                key={item.id}
                className="rounded-2xl border-2 border-slate-300 bg-white px-3.5 py-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-black text-amber-300">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900">{item.label}</div>
                    {answered && (
                      <div className="text-xs font-extrabold text-sky-700">Year: {item.year}</div>
                    )}
                  </div>
                </div>
                {!answered && (
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      disabled={i === 0}
                      onClick={() => moveTimelineItem(i, -1)}
                      aria-label="Move earlier"
                      className="p-2 rounded-xl bg-slate-100 hover:bg-amber-200 disabled:opacity-30 text-slate-800"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={i === timelineOrder.length - 1}
                      onClick={() => moveTimelineItem(i, 1)}
                      aria-label="Move later"
                      className="p-2 rounded-xl bg-slate-100 hover:bg-amber-200 disabled:opacity-30 text-slate-800"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            ))}
            {!answered && (
              <button
                type="button"
                onClick={handleSubmitTimeline}
                className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-amber-300 font-black text-sm shadow"
              >
                Lock In Timeline Order ✓
              </button>
            )}
          </div>
        )}

        {/* Instant Explanation & Next Button */}
        {answered && (
          <div
            className={`rounded-2xl border-2 p-4 space-y-2 ${
              isCorrect
                ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                : 'bg-rose-50 border-rose-400 text-rose-950'
            }`}
          >
            <div className="text-sm font-black">
              {isCorrect ? '🎉 Spot on!' : '📘 Good try — let’s learn the fact:'}
            </div>
            <p className="text-xs sm:text-sm leading-relaxed">{current.explanation}</p>
            <button
              type="button"
              onClick={handleNext}
              className="mt-2 w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 font-black text-sm"
            >
              {idx + 1 < questions.length ? 'Next Question →' : 'See Results →'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
