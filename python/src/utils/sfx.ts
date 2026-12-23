class PythonSfx {
  private ctx: AudioContext | null = null;
  private lastEatAt = 0;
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

  private tone(freq: number, endFreq: number, dur: number, type: OscillatorType, vol: number, delay = 0) {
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
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {
      // Ignore locked audio context errors
    }
  }

  eat(mega = false) {
    const now = performance.now();
    if (!mega && now - this.lastEatAt < 55) return;
    this.lastEatAt = now;
    if (mega) {
      this.tone(420, 880, 0.14, 'triangle', 0.08);
      this.tone(660, 1180, 0.16, 'sine', 0.06, 0.06);
    } else {
      const pitch = 480 + Math.random() * 140;
      this.tone(pitch, pitch * 1.35, 0.055, 'sine', 0.045);
    }
  }

  kill() {
    this.tone(520, 780, 0.1, 'triangle', 0.08, 0);
    this.tone(780, 1040, 0.14, 'triangle', 0.08, 0.08);
  }

  tierUp() {
    [440, 554, 659, 880].forEach((n, i) => {
      this.tone(n, n, i === 3 ? 0.28 : 0.11, 'triangle', 0.075, i * 0.07);
    });
  }

  die() {
    this.tone(300, 90, 0.36, 'sawtooth', 0.075);
  }

  boostStart() {
    this.tone(240, 420, 0.08, 'triangle', 0.04);
  }
}

export const sfx = new PythonSfx();
