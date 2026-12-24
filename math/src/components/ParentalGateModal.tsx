import { FormEvent, useMemo, useState } from 'react';
import { Lock, ShieldCheck, X } from 'lucide-react';

interface ParentalGateModalProps {
  actionLabel: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export function ParentalGateModal({ actionLabel, onSuccess, onCancel }: ParentalGateModalProps) {
  const challenge = useMemo(() => {
    const a = Math.floor(Math.random() * 6) + 4;
    const b = Math.floor(Math.random() * 5) + 4;
    const c = Math.floor(Math.random() * 8) + 3;
    return { text: `(${a} × ${b}) + ${c}`, answer: a * b + c };
  }, []);

  const [input, setInput] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (Number(input.trim()) === challenge.answer) {
      onSuccess();
    } else {
      setError('Incorrect answer. Ask a parent or teacher to complete this verification.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="math-panel w-full max-w-md rounded-2xl p-6 text-slate-100">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 text-sky-300">
            <Lock className="h-5 w-5" />
            <h2 className="text-lg font-bold">Parental Gate</h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close parental gate"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-2 text-sm text-slate-300">
          Adult verification is required before opening <strong className="text-white">{actionLabel}</strong>.
        </p>

        <div className="mt-4 rounded-xl border border-sky-400/30 bg-slate-900/90 p-4 text-center">
          <div className="text-xs uppercase tracking-wider text-sky-300">Solve to continue</div>
          <div className="mt-1 font-mono text-2xl font-bold text-white">{challenge.text} = ?</div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <input
            type="number"
            inputMode="numeric"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setError('');
            }}
            placeholder="Enter number"
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-center font-mono text-lg text-white focus:border-sky-400 focus:outline-none"
            autoFocus
          />
          {error && <p className="text-xs text-rose-400">{error}</p>}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-sky-400"
            >
              <ShieldCheck className="h-4 w-4" />
              Verify Adult
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
