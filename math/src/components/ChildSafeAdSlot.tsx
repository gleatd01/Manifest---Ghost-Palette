import { ShieldCheck, Sparkles, X } from 'lucide-react';
import { ContextualAdCreative } from '../services/adWrapper';

export function ChildSafeBanner({ creative }: { creative: ContextualAdCreative | null }) {
  if (!creative) return null;
  return (
    <aside
      aria-label="Contextual family sponsor banner"
      className="mx-auto mt-6 max-w-5xl rounded-2xl border border-sky-500/25 bg-slate-900/80 px-4 py-3 text-left"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-sky-300">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <span>{creative.sponsorLabel}</span>
        </div>
        <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300 border border-emerald-400/30">
          {creative.badge}
        </span>
      </div>
      <div className="mt-1 flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm font-semibold text-slate-100">{creative.headline}</p>
        <p className="text-xs text-slate-400">{creative.body}</p>
      </div>
    </aside>
  );
}

export function ChildSafeInterstitialModal({
  creative,
  onClose,
}: {
  creative: ContextualAdCreative;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
      <div className="math-panel w-full max-w-lg rounded-2xl p-6 text-slate-100">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300 border border-emerald-400/30">
            <ShieldCheck className="h-3.5 w-3.5" />
            {creative.badge}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close contextual break"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-sky-400/30 bg-gradient-to-br from-slate-900 to-sky-950/60 p-5">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-sky-300">
            <Sparkles className="h-4 w-4" />
            {creative.sponsorLabel}
          </div>
          <h3 className="mt-2 text-xl font-bold text-white">{creative.headline}</h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">{creative.body}</p>
          <p className="mt-3 text-[11px] text-slate-400">
            Non-personalized · G-rated · Zero persistent device IDs · Never interrupts active gameplay.
          </p>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-sky-400"
          >
            Continue to Campaign Map →
          </button>
        </div>
      </div>
    </div>
  );
}
