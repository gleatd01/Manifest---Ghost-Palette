import { Sparkles, X } from 'lucide-react';
import { CultivationEvent, CultivationEventChoice } from '../types/game';

interface EventModalProps {
  event: CultivationEvent | null;
  onChoose: (choice: CultivationEventChoice) => void;
  onDismiss: () => void;
}

const CATEGORY_BADGES: Record<CultivationEvent['category'], { label: string; className: string }> = {
  opportunity: { label: 'Fortuitous Encounter', className: 'bg-jade-100 text-jade-700 border-jade-500/40' },
  tribulation: { label: 'Tribulation', className: 'bg-cinnabar-100 text-cinnabar-600 border-cinnabar-500/40' },
  sect: { label: 'Sect Affair', className: 'bg-parchment-200 text-ink-800 border-ink-700/30' },
  ancestral: { label: 'Ancestral Omen', className: 'bg-imperial-100 text-imperial-600 border-imperial-500/50' }
};

export function EventModal({ event, onChoose, onDismiss }: EventModalProps) {
  if (!event) return null;
  const badge = CATEGORY_BADGES[event.category];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/55 backdrop-blur-[2px] p-3">
      <div className="animate-slide-up parchment-panel ink-brush-border w-full max-w-[400px] rounded-2xl p-4 text-ink-900">
        <div className="flex items-start justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider ${badge.className}`}
          >
            <Sparkles className="h-3 w-3" />
            {badge.label}
          </span>
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-full p-1 text-ink-500 hover:bg-parchment-200"
            aria-label="Dismiss event"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h2 className="mt-2 font-serif text-lg font-bold text-ink-900">{event.title}</h2>
        <p className="mt-1.5 text-[12px] leading-relaxed text-ink-700">{event.description}</p>

        <div className="mt-4 flex flex-col gap-2">
          {event.choices.map((choice) => (
            <button
              key={choice.id}
              type="button"
              onClick={() => onChoose(choice)}
              className="w-full rounded-xl border border-ink-700/20 bg-parchment-50 px-3 py-2.5 text-left transition-all hover:border-jade-500 hover:bg-jade-100/40 active:scale-[0.99]"
            >
              <div className="text-[12.5px] font-bold text-ink-900">{choice.label}</div>
              <div className="mt-0.5 text-[10px] font-medium text-ink-500">{choice.hint}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
