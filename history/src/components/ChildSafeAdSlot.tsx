import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import type { ContextualAdCreative } from '../services/adWrapper';

/**
 * Child-safe contextual banner slot rendered ONLY on non-gameplay screens (Campaign Map).
 * Completely unmounted in Ad-Free School Builds.
 */
export const ChildSafeBanner: React.FC<{ creative: ContextualAdCreative | null }> = ({ creative }) => {
  if (!creative) return null;
  return (
    <aside
      aria-label="Contextual Family Advertisement"
      className="mt-6 rounded-2xl border border-slate-700/80 bg-slate-900/90 px-4 py-3 text-left flex flex-wrap items-center justify-between gap-3"
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 px-2 py-0.5 text-[10px] font-extrabold text-emerald-300">
            <ShieldCheck className="w-3 h-3" />
            {creative.badge}
          </span>
          <span className="text-[10px] font-bold text-slate-400">{creative.sponsorLabel}</span>
        </div>
        <div className="mt-1 text-sm font-bold text-slate-100">{creative.headline}</div>
        <div className="text-[11px] text-slate-400">{creative.body}</div>
      </div>
    </aside>
  );
};

interface InterstitialProps {
  creative: ContextualAdCreative | null;
  onContinue: () => void;
}

/**
 * Between-grade contextual interstitial.
 * Strictly NEVER interrupts active play or exams; offers clear countdown & Continue button.
 */
export const ChildSafeInterstitialModal: React.FC<InterstitialProps> = ({ creative, onContinue }) => {
  const [countdown, setCountdown] = useState(2);

  useEffect(() => {
    if (!creative) return;
    setCountdown(2);
    const timer = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(timer);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [creative]);

  if (!creative) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4">
      <div className="navy-card w-full max-w-md rounded-3xl p-6 text-center space-y-4">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
          <ShieldCheck className="w-3.5 h-3.5" />
          {creative.badge}
        </div>
        <div className="text-[11px] font-bold text-slate-400">{creative.sponsorLabel}</div>
        <h3 className="text-xl font-black text-amber-200">{creative.headline}</h3>
        <p className="text-xs text-slate-300 leading-relaxed">{creative.body}</p>
        <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-3 py-2 text-[10.5px] text-slate-400">
          COPPA · Google Play Families · Apple Kids Compliant — Non-personalized, G-rated, zero tracking IDs.
        </div>
        <button
          type="button"
          disabled={countdown > 0}
          onClick={onContinue}
          className={`w-full py-3 rounded-xl font-black text-sm transition ${
            countdown > 0
              ? 'bg-slate-800 text-slate-400 cursor-wait'
              : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
          }`}
        >
          {countdown > 0 ? `Continue in ${countdown}s...` : 'Continue to Next Grade →'}
        </button>
      </div>
    </div>
  );
};
