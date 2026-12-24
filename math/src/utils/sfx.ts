let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  try {
    if (!ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = AudioCtx ? new AudioCtx() : null;
    }
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, dur: number, startOffset = 0, type: OscillatorType = 'sine', vol = 0.08) {
  const c = getCtx();
  if (!c) return;
  const now = c.currentTime + startOffset;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + dur);
}

export function playCorrect(enabled: boolean) {
  if (!enabled) return;
  tone(523.25, 0.14, 0, 'triangle', 0.09);
  tone(659.25, 0.18, 0.09, 'triangle', 0.09);
}

export function playWrong(enabled: boolean) {
  if (!enabled) return;
  tone(220, 0.16, 0, 'sawtooth', 0.05);
  tone(185, 0.22, 0.1, 'sawtooth', 0.05);
}

export function playVictory(enabled: boolean) {
  if (!enabled) return;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.22, i * 0.1, 'triangle', 0.09));
}
