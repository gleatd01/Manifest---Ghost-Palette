// Procedural Web Audio API sound effects + kid-friendly Web Speech read-aloud helper.

class TypingSfx {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private getCtx(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      try {
        this.ctx = new AC();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(freq: number, endFreq: number, dur: number, type: OscillatorType, gainAmt: number, delay = 0) {
    const ctx = this.getCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
      }
      gain.gain.setValueAtTime(gainAmt, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {
      // Ignore audio errors on locked devices
    }
  }

  click() {
    this.tone(540, 740, 0.045, 'triangle', 0.06);
  }

  wrong() {
    this.tone(210, 155, 0.11, 'sawtooth', 0.05);
  }

  wordPop() {
    this.tone(660, 880, 0.08, 'sine', 0.07);
  }

  panelDone() {
    this.tone(523.25, 523.25, 0.1, 'triangle', 0.08, 0);
    this.tone(659.25, 659.25, 0.12, 'triangle', 0.08, 0.08);
    this.tone(783.99, 783.99, 0.2, 'triangle', 0.09, 0.16);
  }

  fanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, n, idx === 3 ? 0.36 : 0.12, 'triangle', 0.09, idx * 0.09);
    });
  }

  tick() {
    this.tone(920, 620, 0.028, 'sine', 0.032);
  }
}

export const sfx = new TypingSfx();

export function speakText(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const clean = text.replace(/\s+/g, ' ').trim();
    if (!clean) return;
    const utter = new SpeechSynthesisUtterance(clean);
    utter.rate = 0.9;
    utter.pitch = 1.05;
    window.speechSynthesis.speak(utter);
  } catch {
    // Non-fatal
  }
}

export function stopSpeaking() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Non-fatal
  }
}
