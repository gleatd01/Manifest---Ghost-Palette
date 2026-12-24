import React, { useMemo, useState } from 'react';
import { Lock, ShieldCheck, X } from 'lucide-react';

interface ParentalGateModalProps {
  open: boolean;
  actionLabel: string;
  onSuccess: () => void;
  onCancel: () => void;
}

interface GateProblem {
  question: string;
  answer: number;
}

function generateAdultProblem(): GateProblem {
  const mode = Math.floor(Math.random() * 3);
  if (mode === 0) {
    const a = 12 + Math.floor(Math.random() * 8);
    const b = 3 + Math.floor(Math.random() * 5);
    const c = 4 + Math.floor(Math.random() * 9);
    return { question: `(${a} × ${b}) + ${c}`, answer: a * b + c };
  }
  if (mode === 1) {
    const a = 13 + Math.floor(Math.random() * 7);
    const b = 4 + Math.floor(Math.random() * 4);
    const c = 5 + Math.floor(Math.random() * 12);
    return { question: `(${a} × ${b}) - ${c}`, answer: a * b - c };
  }
  const divisor = 6 + Math.floor(Math.random() * 4);
  const quotient = 8 + Math.floor(Math.random() * 7);
  const add = 11 + Math.floor(Math.random() * 14);
  return { question: `(${divisor * quotient} ÷ ${divisor}) + ${add}`, answer: quotient + add };
}

/**
 * COPPA / Apple Kids / Google Play Families Parental Gate.
 * Required before opening external links, privacy info, store/settings, or progress reset.
 */
export const ParentalGateModal: React.FC<ParentalGateModalProps> = ({
  open,
  actionLabel,
  onSuccess,
  onCancel,
}) => {
  const [seed, setSeed] = useState(0);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');

  const problem = useMemo(() => generateAdultProblem(), [open, seed]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(input.trim(), 10);
    if (parsed === problem.answer) {
      setInput('');
      setError('');
      onSuccess();
    } else {
      setError('Not quite—ask a parent or teacher to solve the new problem.');
      setInput('');
      setSeed((s) => s + 1);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4"
      onClick={onCancel}
    >
      <div
        className="navy-card w-full max-w-sm rounded-3xl p-6 text-left"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Parental Gate"
      >
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-amber-300">
            <Lock className="w-3.5 h-3.5" />
            Grown-Ups Only
          </span>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close parental gate"
            className="p-1 rounded-lg text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <h3 className="mt-2 text-lg font-black text-white">Parental Gate</h3>
        <p className="mt-1 text-xs text-slate-300 leading-relaxed">
          Solve this quick problem to continue to <strong className="text-amber-200">{actionLabel}</strong>.
        </p>

        <div className="mt-4 rounded-2xl bg-slate-900 border border-amber-400/35 px-4 py-3 text-center">
          <div className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">Solve</div>
          <div className="mt-1 text-2xl font-black text-amber-200 tracking-wide">
            {problem.question} = ?
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <input
            type="number"
            inputMode="numeric"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Enter answer..."
            autoFocus
            className="w-full rounded-xl bg-slate-900 border border-slate-700 px-4 py-2.5 text-center text-base font-bold text-white outline-none focus:border-amber-400"
          />
          {error && <p className="text-xs font-semibold text-rose-300">{error}</p>}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-xs font-black text-slate-950 inline-flex items-center justify-center gap-1.5"
            >
              <ShieldCheck className="w-4 h-4" />
              Verify
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
