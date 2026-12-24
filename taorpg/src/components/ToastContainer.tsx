import { ToastMessage } from '../types/game';

interface ToastContainerProps {
  toasts: ToastMessage[];
}

const TONE_CLASSES: Record<ToastMessage['tone'], string> = {
  jade: 'bg-jade-600/95 text-parchment-50 border-jade-400',
  gold: 'bg-imperial-600/95 text-parchment-50 border-imperial-400',
  crimson: 'bg-cinnabar-600/95 text-parchment-50 border-cinnabar-100/60',
  mythic: 'bg-mythic-600/95 text-parchment-50 border-purple-300'
};

export function ToastContainer({ toasts }: ToastContainerProps) {
  if (toasts.length === 0) return null;
  return (
    <div className="pointer-events-none fixed top-3 left-1/2 z-[60] flex w-full max-w-[390px] -translate-x-1/2 flex-col gap-1.5 px-3">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`animate-slide-up rounded-xl border px-3 py-2 text-center text-[11px] font-bold shadow-lg backdrop-blur-sm ${TONE_CLASSES[toast.tone]}`}
        >
          {toast.text}
        </div>
      ))}
    </div>
  );
}
