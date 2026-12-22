// Procedural Web Audio API SFX — zero external copyrighted audio files.

class FrontierSfx {
  private ctx: AudioContext | null = null;
  enabled = true;

  private getCtx(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(freq: number, endFreq: number, dur: number, type: OscillatorType = 'triangle', vol = 0.09) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  swing() { this.tone(300, 110, 0.09, 'sawtooth', 0.05); }
  arrow() { this.tone(680, 280, 0.08, 'triangle', 0.06); }
  hit() { this.tone(180, 68, 0.09, 'square', 0.06); }
  crit() { this.tone(520, 150, 0.14, 'sawtooth', 0.09); }
  jump() { this.tone(240, 520, 0.11, 'sine', 0.06); }
  zap() { this.tone(980, 220, 0.16, 'sawtooth', 0.07); }
  coin() {
    this.tone(880, 1320, 0.09, 'sine', 0.07);
    setTimeout(() => this.tone(1320, 1760, 0.11, 'sine', 0.05), 55);
  }
  lootRare() {
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => this.tone(f, f * 1.02, 0.28, 'triangle', 0.08), i * 85);
    });
  }
  levelUp() {
    [392, 523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => this.tone(f, f, 0.34, 'sine', 0.09), i * 75);
    });
  }
  potion() { this.tone(380, 640, 0.18, 'sine', 0.07); }
  crate() { this.tone(140, 55, 0.12, 'square', 0.08); }
  hurt() { this.tone(160, 90, 0.12, 'sawtooth', 0.06); }
}

export const sfx = new FrontierSfx();
