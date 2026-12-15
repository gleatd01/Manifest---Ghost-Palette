/**
 * Real-Time iPad Microphone Pitch Detector (YIN-style Normalized Difference)
 * + Warm Web Audio Piano Synthesizer for Demo Play & Touch Feedback.
 * Completely standalone for /piano/.
 */

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function freqToNoteInfo(freq) {
    if (!freq || freq < 65 || freq > 1600) return null;
    const midiFloat = 69 + 12 * Math.log2(freq / 440);
    const midi = Math.round(midiFloat);
    const cents = Math.round((midiFloat - midi) * 100);
    const pitchClass = NOTE_NAMES[((midi % 12) + 12) % 12];
    const octave = Math.floor(midi / 12) - 1;
    return {
        midi,
        note: `${pitchClass}${octave}`,
        pitchClass,
        octave,
        freq: Math.round(freq * 10) / 10,
        cents
    };
}

/**
 * YIN Pitch Detection Algorithm (accurate for acoustic & digital pianos on iPad microphones)
 */
function detectPitchYIN(buffer, sampleRate) {
    const bufferSize = buffer.length;
    // 1. Compute RMS volume to ignore room silence
    let rms = 0;
    for (let i = 0; i < bufferSize; i++) {
        rms += buffer[i] * buffer[i];
    }
    rms = Math.sqrt(rms / bufferSize);
    if (rms < 0.012) {
        return { freq: null, rms, confidence: 0 };
    }

    const halfSize = Math.floor(bufferSize / 2);
    const minLag = Math.floor(sampleRate / 1200); // up to ~D6
    const maxLag = Math.min(halfSize - 1, Math.floor(sampleRate / 110)); // down to A2

    const diff = new Float32Array(maxLag + 1);
    for (let tau = 1; tau <= maxLag; tau++) {
        let sum = 0;
        for (let i = 0; i < halfSize; i++) {
            const delta = buffer[i] - buffer[i + tau];
            sum += delta * delta;
        }
        diff[tau] = sum;
    }

    // Cumulative mean normalized difference function (CMNDF)
    const cmndf = new Float32Array(maxLag + 1);
    cmndf[0] = 1;
    let runningSum = 0;
    for (let tau = 1; tau <= maxLag; tau++) {
        runningSum += diff[tau];
        cmndf[tau] = runningSum > 0 ? (diff[tau] * tau) / runningSum : 1;
    }

    // Find first dip below threshold
    const threshold = 0.16;
    let bestTau = -1;
    for (let tau = minLag; tau <= maxLag; tau++) {
        if (cmndf[tau] < threshold) {
            while (tau + 1 <= maxLag && cmndf[tau + 1] < cmndf[tau]) {
                tau++;
            }
            bestTau = tau;
            break;
        }
    }

    if (bestTau === -1) {
        return { freq: null, rms, confidence: 0 };
    }

    // Parabolic interpolation around bestTau for sub-sample frequency precision
    let betterTau = bestTau;
    if (bestTau > 1 && bestTau < maxLag) {
        const s0 = cmndf[bestTau - 1];
        const s1 = cmndf[bestTau];
        const s2 = cmndf[bestTau + 1];
        const denom = 2 * s1 - s2 - s0;
        if (Math.abs(denom) > 1e-6) {
            betterTau = bestTau + (s2 - s0) / (2 * denom);
        }
    }

    const freq = sampleRate / betterTau;
    const confidence = Math.max(0, Math.min(1, 1 - cmndf[bestTau]));
    return { freq, rms, confidence };
}

export class PianoAudioEngine {
    constructor() {
        this.audioCtx = null;
        this.stream = null;
        this.analyser = null;
        this.source = null;
        this.buffer = null;
        this.isListening = false;
        this.rafId = null;
        this.onPitchCallback = null;
        this.prevRms = 0;
    }

    ensureAudioContext() {
        if (!this.audioCtx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            this.audioCtx = new Ctx();
        }
        if (this.audioCtx.state === 'suspended') {
            this.audioCtx.resume();
        }
        return this.audioCtx;
    }

    /**
     * Play a warm electric-piano-like tone for demo playback or on-screen key taps
     */
    playNote(freq, durationSec = 0.65, volume = 0.28) {
        try {
            const ctx = this.ensureAudioContext();
            const now = ctx.currentTime;

            const masterGain = ctx.createGain();
            masterGain.gain.setValueAtTime(0.001, now);
            masterGain.gain.linearRampToValueAtTime(volume, now + 0.015);
            masterGain.gain.exponentialRampToValueAtTime(volume * 0.45, now + durationSec * 0.45);
            masterGain.gain.exponentialRampToValueAtTime(0.0008, now + durationSec + 0.12);
            masterGain.connect(ctx.destination);

            // Fundamental + soft 2nd & 3rd harmonics for piano warmth
            const osc1 = ctx.createOscillator();
            osc1.type = 'triangle';
            osc1.frequency.setValueAtTime(freq, now);

            const osc2 = ctx.createOscillator();
            osc2.type = 'sine';
            osc2.frequency.setValueAtTime(freq * 2, now);
            const g2 = ctx.createGain();
            g2.gain.value = 0.25;

            osc1.connect(masterGain);
            osc2.connect(g2);
            g2.connect(masterGain);

            osc1.start(now);
            osc2.start(now);
            osc1.stop(now + durationSec + 0.15);
            osc2.stop(now + durationSec + 0.15);
        } catch (e) {
            console.warn('Audio playback error:', e);
        }
    }

    /**
     * Play a tiny gentle metronome click (drum tick)
     */
    playClick(accent = false) {
        try {
            const ctx = this.ensureAudioContext();
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(accent ? 980 : 660, now);
            gain.gain.setValueAtTime(accent ? 0.12 : 0.06, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.05);
        } catch (e) {}
    }

    /**
     * Request iPad/browser microphone with musical audio settings (no noise suppression!)
     */
    async startMicrophone(onPitch) {
        this.onPitchCallback = onPitch;
        const ctx = this.ensureAudioContext();

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            throw new Error('Microphone API not available in this browser. Make sure you are on HTTPS.');
        }

        // Disable voice filters so iPadOS doesn't suppress piano sustain or harmonics
        const constraints = {
            audio: {
                echoCancellation: false,
                noiseSuppression: false,
                autoGainControl: false
            }
        };

        this.stream = await navigator.mediaDevices.getUserMedia(constraints);
        this.source = ctx.createMediaStreamSource(this.stream);
        this.analyser = ctx.createAnalyser();
        this.analyser.fftSize = 2048;
        this.source.connect(this.analyser);
        this.buffer = new Float32Array(this.analyser.fftSize);
        this.isListening = true;
        this.prevRms = 0;

        const loop = () => {
            if (!this.isListening) return;
            this.analyser.getFloatTimeDomainData(this.buffer);
            const { freq, rms, confidence } = detectPitchYIN(this.buffer, ctx.sampleRate);
            const noteInfo = freq ? freqToNoteInfo(freq) : null;
            const isAttack = rms > this.prevRms * 1.45 && rms > 0.025;
            this.prevRms = rms * 0.7 + this.prevRms * 0.3;

            if (this.onPitchCallback) {
                this.onPitchCallback({ noteInfo, rms, confidence, isAttack });
            }
            this.rafId = requestAnimationFrame(loop);
        };
        this.rafId = requestAnimationFrame(loop);
    }

    stopMicrophone() {
        this.isListening = false;
        if (this.rafId) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
        if (this.stream) {
            this.stream.getTracks().forEach(t => t.stop());
            this.stream = null;
        }
        if (this.source) {
            try { this.source.disconnect(); } catch (e) {}
            this.source = null;
        }
    }
}
