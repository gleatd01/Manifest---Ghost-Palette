import React, { useEffect, useRef, useState } from 'react';
import { Zap } from 'lucide-react';

interface TouchPadProps {
  onAngleChange: (angle: number) => void;
  onBoostChange: (boost: boolean) => void;
}

const TouchPadInner: React.FC<TouchPadProps> = ({ onAngleChange, onBoostChange }) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const steerPtrRef = useRef<number | null>(null);
  const boostPtrRef = useRef<number | null>(null);
  const centerRef = useRef<{ cx: number; cy: number }>({ cx: 0, cy: 0 });
  const [active, setActive] = useState(false);
  const [hasTouched, setHasTouched] = useState(false);
  const [boosting, setBoosting] = useState(false);

  const size = 156;
  const half = size / 2;
  const knobSize = 62;
  const maxR = 54;
  const followLimit = maxR + 26;

  useEffect(() => {
    return () => {
      onBoostChange(false);
    };
  }, [onBoostChange]);

  const positionBase = (cx: number, cy: number) => {
    if (baseRef.current) {
      baseRef.current.style.transform = `translate3d(${(cx - half).toFixed(1)}px, ${(cy - half).toFixed(1)}px, 0)`;
    }
  };

  const clampCenter = (x: number, y: number) => {
    const pad = 24;
    return {
      cx: Math.max(pad, Math.min(window.innerWidth - pad, x)),
      cy: Math.max(pad, Math.min(window.innerHeight - pad, y))
    };
  };

  const updateSteer = (clientX: number, clientY: number) => {
    let dx = clientX - centerRef.current.cx;
    let dy = clientY - centerRef.current.cy;
    let dist = Math.hypot(dx, dy);

    // Gently follow the thumb past followLimit so direction reversals stay effortless
    if (dist > followLimit && dist > 0) {
      const pull = dist - followLimit;
      const next = clampCenter(
        centerRef.current.cx + (dx / dist) * pull,
        centerRef.current.cy + (dy / dist) * pull
      );
      centerRef.current = next;
      positionBase(next.cx, next.cy);
      dx = clientX - next.cx;
      dy = clientY - next.cy;
      dist = Math.hypot(dx, dy);
    }

    const scale = dist > maxR && dist > 0 ? maxR / dist : 1;
    if (knobRef.current) {
      knobRef.current.style.transform = `translate3d(${(dx * scale).toFixed(1)}px, ${(dy * scale).toFixed(1)}px, 0)`;
    }
    if (dist > 6) {
      onAngleChange(Math.atan2(dy, dx));
    }
  };

  const resetSteer = () => {
    steerPtrRef.current = null;
    if (knobRef.current) {
      knobRef.current.style.transform = 'translate3d(0px, 0px, 0)';
    }
    setActive(false);
  };

  return (
    <>
      {/* Full-screen invisible steering capture layer — appears wherever you touch */}
      <div
        role="application"
        aria-label="Floating steering area"
        onPointerDown={(e) => {
          if (steerPtrRef.current !== null) return;
          if (boostPtrRef.current === e.pointerId) return;
          e.preventDefault();
          steerPtrRef.current = e.pointerId;
          const anchored = clampCenter(e.clientX, e.clientY);
          centerRef.current = anchored;
          positionBase(anchored.cx, anchored.cy);
          if (knobRef.current) {
            knobRef.current.style.transform = 'translate3d(0px, 0px, 0)';
          }
          setActive(true);
          if (!hasTouched) setHasTouched(true);
          try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
        }}
        onPointerMove={(e) => {
          if (steerPtrRef.current !== e.pointerId) return;
          e.preventDefault();
          updateSteer(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (steerPtrRef.current !== e.pointerId) return;
          e.preventDefault();
          resetSteer();
        }}
        onPointerCancel={(e) => {
          if (steerPtrRef.current !== e.pointerId) return;
          resetSteer();
        }}
        onLostPointerCapture={(e) => {
          if (steerPtrRef.current !== e.pointerId) return;
          resetSteer();
        }}
        className="touch-ctrl fixed inset-0 z-10"
      />

      {/* Floating joystick graphic — zero React re-renders during drag */}
      <div
        ref={baseRef}
        aria-hidden="true"
        className={`pointer-events-none fixed left-0 top-0 z-20 flex items-center justify-center rounded-full border-2 border-emerald-400/75 bg-slate-950/65 shadow-xl will-change-transform transition-opacity duration-100 ${
          active ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          width: size,
          height: size,
          transform: 'translate3d(-999px, -999px, 0)'
        }}
      >
        <div
          ref={knobRef}
          className="pointer-events-none rounded-full border-2 border-emerald-200 bg-emerald-400/85 shadow-lg will-change-transform"
          style={{
            width: knobSize,
            height: knobSize,
            transform: 'translate3d(0px, 0px, 0)'
          }}
        />
      </div>

      {/* Subtle one-time hint before first touch */}
      {!hasTouched && (
        <div className="pointer-events-none fixed bottom-16 left-4 z-20 rounded-full border border-emerald-400/40 bg-slate-950/75 px-3 py-1.5 text-[11px] font-bold text-emerald-200 safe-x safe-bottom sm:bottom-5">
          Drag anywhere to steer
        </div>
      )}

      {/* Independent right-side hold-to-boost button (supports simultaneous multi-touch!) */}
      <button
        type="button"
        aria-label="Hold to boost"
        onPointerDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          boostPtrRef.current = e.pointerId;
          try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
          setBoosting(true);
          onBoostChange(true);
        }}
        onPointerUp={(e) => {
          if (boostPtrRef.current !== null && boostPtrRef.current !== e.pointerId) return;
          e.preventDefault();
          boostPtrRef.current = null;
          setBoosting(false);
          onBoostChange(false);
        }}
        onPointerCancel={() => {
          boostPtrRef.current = null;
          setBoosting(false);
          onBoostChange(false);
        }}
        onLostPointerCapture={() => {
          boostPtrRef.current = null;
          setBoosting(false);
          onBoostChange(false);
        }}
        style={{ width: 88, height: 88 }}
        className={`touch-ctrl fixed bottom-16 right-4 z-20 flex flex-col items-center justify-center rounded-full border-[3px] font-black shadow-2xl transition safe-x safe-bottom sm:bottom-5 ${
          boosting
            ? 'scale-95 border-yellow-200 bg-amber-400 text-slate-950'
            : 'border-amber-400 bg-slate-950/75 text-amber-300'
        }`}
      >
        <Zap size={26} className={boosting ? 'fill-slate-950' : ''} />
        <span className="text-[11px] tracking-wide">BOOST</span>
      </button>
    </>
  );
};

export const TouchPad = React.memo(TouchPadInner);
