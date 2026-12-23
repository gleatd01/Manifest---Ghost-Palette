import React, { useEffect, useRef, useState } from 'react';
import { Zap } from 'lucide-react';

interface TouchPadProps {
  onAngleChange: (angle: number) => void;
  onBoostChange: (boost: boolean) => void;
}

const TouchPadInner: React.FC<TouchPadProps> = ({ onAngleChange, onBoostChange }) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const steerPtrRef = useRef<number | null>(null);
  const boostPtrRef = useRef<number | null>(null);
  const centerRef = useRef<{ cx: number; cy: number }>({ cx: 0, cy: 0 });
  const [active, setActive] = useState(false);
  const [boosting, setBoosting] = useState(false);

  const size = 108;
  const maxR = size * 0.34;
  const knobSize = 44;

  useEffect(() => {
    return () => {
      onBoostChange(false);
    };
  }, [onBoostChange]);

  const cacheCenter = () => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    centerRef.current.cx = rect.left + rect.width / 2;
    centerRef.current.cy = rect.top + rect.height / 2;
  };

  const updateSteer = (clientX: number, clientY: number) => {
    const dx = clientX - centerRef.current.cx;
    const dy = clientY - centerRef.current.cy;
    const dist = Math.hypot(dx, dy);
    const scale = dist > maxR && dist > 0 ? maxR / dist : 1;
    if (knobRef.current) {
      knobRef.current.style.transform = `translate3d(${(dx * scale).toFixed(1)}px, ${(dy * scale).toFixed(1)}px, 0)`;
    }
    if (dist > 8) {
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
    <div className="pointer-events-none fixed bottom-16 left-0 right-0 z-20 flex items-end justify-between px-4 safe-x safe-bottom sm:bottom-5">
      {/* Left 360-degree analog steering pad — zero React re-renders during drag */}
      <div
        ref={padRef}
        role="application"
        aria-label="Steering joystick"
        onPointerDown={(e) => {
          if (steerPtrRef.current !== null) return;
          e.preventDefault();
          steerPtrRef.current = e.pointerId;
          cacheCenter();
          setActive(true);
          try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
          updateSteer(e.clientX, e.clientY);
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
        className="touch-ctrl pointer-events-auto relative flex items-center justify-center rounded-full border-2 border-emerald-400/70 bg-slate-950/55 shadow-xl backdrop-blur-[2px]"
        style={{ width: size, height: size }}
      >
        <div
          ref={knobRef}
          className={`pointer-events-none rounded-full border-2 will-change-transform transition-colors ${
            active
              ? 'border-emerald-200 bg-emerald-400/90'
              : 'border-emerald-400/80 bg-slate-800/85'
          }`}
          style={{
            width: knobSize,
            height: knobSize,
            transform: 'translate3d(0px, 0px, 0)'
          }}
        />
      </div>

      {/* Right hold-to-boost button */}
      <button
        type="button"
        aria-label="Hold to boost"
        onPointerDown={(e) => {
          e.preventDefault();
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
        className={`touch-ctrl pointer-events-auto flex h-20 w-20 flex-col items-center justify-center rounded-full border-[3px] font-black shadow-2xl transition ${
          boosting
            ? 'scale-95 border-yellow-200 bg-amber-400 text-slate-950'
            : 'border-amber-400 bg-slate-950/70 text-amber-300'
        }`}
      >
        <Zap size={24} className={boosting ? 'fill-slate-950' : ''} />
        <span className="text-[11px] tracking-wide">BOOST</span>
      </button>
    </div>
  );
};

export const TouchPad = React.memo(TouchPadInner);
