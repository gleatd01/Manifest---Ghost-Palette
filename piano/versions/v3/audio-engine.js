/**
 * Real-Time iPad Microphone Piano Detector (Hybrid YIN + Polyphonic Spectral Onset Engine)
 * - Uses autoGainControl: true (with echoCancellation: false, noiseSuppression: false) so iPadOS
 *   keeps full hardware mic sensitivity instead of dropping 20dB in raw measurement mode.
 * - Uses unpitched woodblock noise bursts for the metronome click so speaker clicks NEVER produce
 *   false 660Hz/980Hz pitches or mask piano notes played on the beat.
 * - Combines YIN fundamental detection with 8192-point FFT Harmonic & Spectral-Flux detection so
 *   quieter upper notes (F#4..C5) are detected effortlessly even while D4/E4 or Left-Hand bass
 *   strings are still ringing!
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

export function noteNameToFreq(noteName) {
    const m = /^([A-G]#?)(-?\d)$/.exec(noteName || '');
    if (!m) return null;
    const idx = NOTE_NAMES.indexOf(m[1]);
    if (idx === -1) return null;
    const midi = (parseInt(m[2], 10) + 1) * 12 + idx;
    return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * YIN Pitch Detection Algorithm with configurable low-volume RMS gate
 */
function detectPitchYIN(buffer, sampleRate, minRmsGate = 0.0022) {
    // Analyze the most recent 2048 samples for crisp low-latency response
    const N = Math.min(2048, buffer.length);
    const offset = buffer.length - N;

    let rms = 0;
    let maxAbs = 0;
    for (let i = offset; i < buffer.length; i++) {
        const v = buffer[i];
        rms += v * v;
        const av = v < 0 ? -v : v;
        if (av > maxAbs) maxAbs = av;
    }
    rms = Math.sqrt(rms / N);
    if (rms < minRmsGate) {
        return { freq: null, rms, maxAbs, confidence: 0 };
    }

    const halfSize = Math.floor(N / 2);
    const minLag = Math.floor(sampleRate / 1250); // up to ~D#6
    const maxLag = Math.min(halfSize - 1, Math.floor(sampleRate / 110)); // down to A2

    const diff = new Float32Array(maxLag + 1);
    for (let tau = 1; tau <= maxLag; tau++) {
        let sum = 0;
        for (let i = 0; i < halfSize; i++) {
            const delta = buffer[offset + i] - buffer[offset + i + tau];
            sum += delta * delta;
        }
        diff[tau] = sum;
    }

    const cmndf = new Float32Array(maxLag + 1);
    cmndf[0] = 1;
    let runningSum = 0;
    for (let tau = 1; tau <= maxLag; tau++) {
        runningSum += diff[tau];
        cmndf[tau] = runningSum > 0 ? (diff[tau] * tau) / runningSum : 1;
    }

    // Slightly more forgiving threshold (0.26) for real acoustic pianos in reverberant rooms
    const threshold = 0.26;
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

    // Fallback to global minimum if strong periodic signal exists (< 0.36)
    if (bestTau === -1) {
        let minVal = 0.36;
        for (let tau = minLag; tau <= maxLag; tau++) {
            if (cmndf[tau] < minVal) {
                minVal = cmndf[tau];
                bestTau = tau;
            }
        }
    }

    if (bestTau === -1) {
        return { freq: null, rms, maxAbs, confidence: 0 };
    }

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
    return { freq, rms, maxAbs, confidence };
}

export class PianoAudioEngine {
    constructor() {
        this.audioCtx = null;
        this.stream = null;
        this.analyser = null;
        this.gainBoostNode = null;
        this.highpassNode = null;
        this.source = null;
        this.buffer = null;
        this.freqData = null;
        this.prevNoteEnergies = new Float32Array(128);
        this.onsetHoldFrames = new Uint8Array(128);
        this.noiseBuffer = null;

        this.sensitivity = 2.4; // Software mic pre-amp boost (1.2 = normal, 2.4 = high, 4.5 = max)
        this.isListening = false;
        this.wantsListening = false;
        this.isRecovering = false;
        this.rafId = null;
        this.onPitchCallback = null;
        this.onStateChangeCallback = null;
        this.prevRms = 0;
        this.zeroSignalFrames = 0;
        this.lastClickTimestamp = 0;
    }

    setSensitivity(multiplier) {
        this.sensitivity = Math.max(0.8, Math.min(6.0, Number(multiplier) || 2.2));
        if (this.gainBoostNode && this.audioCtx) {
            this.gainBoostNode.gain.setValueAtTime(this.sensitivity, this.audioCtx.currentTime);
        }
    }

    ensureAudioContext() {
        if (!this.audioCtx || this.audioCtx.state === 'closed') {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            this.audioCtx = new Ctx();
            this.audioCtx.addEventListener('statechange', () => {
                if (this.onStateChangeCallback) {
                    this.onStateChangeCallback(this.getHealthStatus());
                }
            });
        }
        if (this.audioCtx.state !== 'running') {
            this.audioCtx.resume().catch(() => {});
        }
        return this.audioCtx;
    }

    getHealthStatus() {
        if (!this.wantsListening) return { state: 'off' };
        if (this.isRecovering) return { state: 'recovering' };
        const track = this.stream && this.stream.getAudioTracks()[0];
        const trackDead = !track || track.readyState !== 'live' || track.muted || !track.enabled;
        const ctxSuspended = !this.audioCtx || this.audioCtx.state !== 'running';
        if (trackDead || ctxSuspended || this.zeroSignalFrames > 120) {
            return { state: 'interrupted', trackDead, ctxSuspended };
        }
        return { state: 'listening' };
    }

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
     * Unpitched woodblock/brush percussion click (14ms filtered noise transient).
     * Unlike a 660Hz/980Hz sine wave, an unpitched transient NEVER triggers false E5/B5 pitch detections!
     */
    playClick(accent = false) {
        try {
            const ctx = this.ensureAudioContext();
            const now = ctx.currentTime;
            this.lastClickTimestamp = performance.now();

            if (!this.noiseBuffer) {
                const len = Math.floor(ctx.sampleRate * 0.025);
                this.noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
                const data = this.noiseBuffer.getChannelData(0);
                for (let i = 0; i < len; i++) {
                    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
                }
            }

            const src = ctx.createBufferSource();
            src.buffer = this.noiseBuffer;

            const filter = ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.value = accent ? 1850 : 1350;
            filter.Q.value = 1.8;

            const gain = ctx.createGain();
            // Keep click gentle when mic is active so iPad speaker doesn't duck mic
            const level = this.isListening ? (accent ? 0.12 : 0.07) : (accent ? 0.25 : 0.14);
            gain.gain.setValueAtTime(level, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);

            src.connect(filter);
            filter.connect(gain);
            gain.connect(ctx.destination);
            src.start(now);
        } catch (e) {}
    }

    /**
     * Checks high-resolution FFT spectrum to detect newly struck notes even while earlier lower strings
     * (like D4 or E4) are still ringing on an acoustic piano!
     */
    _detectDominantSpectralNote(sampleRate) {
        if (!this.analyser || !this.freqData) return null;
        this.analyser.getFloatFrequencyData(this.freqData);
        const binHz = sampleRate / this.analyser.fftSize; // ~5.86 Hz per bin at 48kHz / 8192

        let bestMidi = -1;
        let bestScore = -Infinity;
        let bestFluxMidi = -1;
        let bestFluxScore = 0;
        const candidates = [];
        const fluxByMidi = new Float32Array(128);
        const peakDbByMidi = new Float32Array(128).fill(-120);

        // Exact parabolic-interpolated peak finder: each FFT peak maps to its single true MIDI semitone!
        const findLocalPeakForMidi = (targetMidi, centerHz) => {
            const minBin = Math.max(2, Math.floor((centerHz * 0.94) / binHz));
            const maxBin = Math.min(this.freqData.length - 3, Math.ceil((centerHz * 1.06) / binHz));
            let bestPeak = -120;
            for (let b = minBin; b <= maxBin; b++) {
                const v = this.freqData[b];
                if (v < -85) continue;
                const vL = this.freqData[b - 1];
                const vR = this.freqData[b + 1];
                if (v >= vL && v >= vR && (v > vL || v > vR)) {
                    const denom = vL - 2 * v + vR;
                    const delta = Math.abs(denom) > 1e-5 ? Math.max(-0.5, Math.min(0.5, 0.5 * (vL - vR) / denom)) : 0;
                    const peakHz = (b + delta) * binHz;
                    const peakMidi = Math.round(69 + 12 * Math.log2(peakHz / 440));
                    if (peakMidi === targetMidi && v > bestPeak) {
                        bestPeak = v;
                    }
                }
            }
            return bestPeak;
        };

        // Scan A2 (MIDI 45) through C6 (MIDI 84)
        for (let midi = 45; midi <= 84; midi++) {
            const f0 = 440 * Math.pow(2, (midi - 69) / 12);
            const b1 = Math.round(f0 / binHz);
            const b2 = Math.round((f0 * 2) / binHz);
            const b3 = Math.round((f0 * 3) / binHz);
            if (b2 >= this.freqData.length) continue;

            const db1 = findLocalPeakForMidi(midi, f0);
            peakDbByMidi[midi] = db1;

            // Local noise floor around f0 (±5 bins away)
            const sideFloor = 0.5 * (
                this.freqData[Math.max(1, b1 - 5)] +
                this.freqData[Math.min(this.freqData.length - 1, b1 + 5)]
            );

            // Fast-attack / gentle-decay envelope for true frame-to-frame onset spectral flux!
            const prevDb = this.prevNoteEnergies[midi] || -95;
            const flux = db1 > -100 ? (db1 - prevDb) : 0;
            fluxByMidi[midi] = flux;
            if (db1 > -100) {
                this.prevNoteEnergies[midi] = db1 > prevDb ? db1 : (prevDb * 0.82 + db1 * 0.18);
            } else {
                this.prevNoteEnergies[midi] = prevDb * 0.88 + (-95) * 0.12;
            }

            if (this.onsetHoldFrames[midi] > 0) this.onsetHoldFrames[midi]--;

            // Prominence above neighboring bins prevents broad room noise from triggering
            const prominence = db1 - sideFloor;
            if (db1 < -76 || prominence < 5.0) {
                continue;
            }

            const db2 = Math.max(this.freqData[Math.max(1, b2 - 1)], this.freqData[b2], this.freqData[Math.min(this.freqData.length - 1, b2 + 1)]);
            const db3 = b3 < this.freqData.length
                ? Math.max(this.freqData[Math.max(1, b3 - 1)], this.freqData[b3], this.freqData[Math.min(this.freqData.length - 1, b3 + 1)])
                : -100;

            // Sub-harmonic guard: check if this peak is merely the 2nd (+12) or 3rd (+19) harmonic of a significantly louder lower string
            let isLikelyOvertonesOnly = false;
            let harmonicScore = db1 * 0.65 + Math.max(-88, db2) * 0.25 + Math.max(-92, db3) * 0.10 + prominence * 0.48;
            if (midi >= 57) {
                const sub2Db = peakDbByMidi[midi - 12];
                const sub2Flux = Math.max(0, fluxByMidi[midi - 12]);
                if (sub2Db > db1 + 3.5 && flux < sub2Flux + 3.5) {
                    harmonicScore -= 14;
                    isLikelyOvertonesOnly = true;
                }
            }
            if (midi >= 64) {
                const sub3Db = peakDbByMidi[midi - 19];
                const sub3Flux = Math.max(0, fluxByMidi[midi - 19]);
                if (sub3Db > db1 + 5.0 && flux < sub3Flux + 3.5) {
                    harmonicScore -= 12;
                    isLikelyOvertonesOnly = true;
                }
            }

            if (!isLikelyOvertonesOnly && flux > 4.2 && db1 > -73 && prominence > 5.2) {
                this.onsetHoldFrames[midi] = 3; // Hold onset flag ~50ms across frames
            }
            const isOnset = !isLikelyOvertonesOnly && this.onsetHoldFrames[midi] > 0;

            if (!isLikelyOvertonesOnly) {
                const info = freqToNoteInfo(f0);
                if (info) {
                    candidates.push({ ...info, score: harmonicScore, isOnset });
                }
            }

            if (!isLikelyOvertonesOnly && harmonicScore > bestScore) {
                bestScore = harmonicScore;
                bestMidi = midi;
            }
            if (isOnset && Math.max(flux, 1) + (db1 * 0.05) > bestFluxScore) {
                bestFluxScore = Math.max(flux, 1) + (db1 * 0.05);
                bestFluxMidi = midi;
            }
        }

        candidates.sort((a, b) => (Number(b.isOnset) - Number(a.isOnset)) || (b.score - a.score));
        const activeNotes = candidates.slice(0, 4);

        // Prioritize a freshly struck note even if an older lower string is still ringing!
        const chosenMidi = bestFluxMidi !== -1 ? bestFluxMidi : (bestScore > -62 ? bestMidi : -1);
        if (chosenMidi === -1 && activeNotes.length === 0) return null;

        const primaryInfo = chosenMidi !== -1
            ? freqToNoteInfo(440 * Math.pow(2, (chosenMidi - 69) / 12))
            : activeNotes[0];
        return {
            noteInfo: primaryInfo,
            isSpectralOnset: bestFluxMidi !== -1,
            activeNotes
        };
    }

    async startMicrophone(onPitch, onStateChange = null) {
        this.onPitchCallback = onPitch;
        if (onStateChange) this.onStateChangeCallback = onStateChange;
        this.wantsListening = true;

        this._cleanupStreamOnly();
        const ctx = this.ensureAudioContext();
        try {
            if (ctx.state !== 'running') {
                await ctx.resume();
            }
        } catch (e) {}

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            this.wantsListening = false;
            throw new Error('Microphone API not available in this browser. Make sure you are on HTTPS.');
        }

        // CRITICAL iPadOS Fix:
        // Enable autoGainControl: true so iPadOS keeps hardware microphone pre-amp sensitivity
        // (autoGainControl: false drops iPad mic gain by ~20dB!), while keeping noiseSuppression
        // and echoCancellation false so sustained piano notes aren't muted as background noise.
        const constraints = {
            audio: {
                echoCancellation: false,
                noiseSuppression: false,
                autoGainControl: true
            }
        };

        this.stream = await navigator.mediaDevices.getUserMedia(constraints);
        const track = this.stream.getAudioTracks()[0];
        if (track) {
            track.addEventListener('ended', () => {
                if (this.wantsListening) this.ensureMicrophoneAlive();
            });
            track.addEventListener('mute', () => {
                if (this.onStateChangeCallback) this.onStateChangeCallback(this.getHealthStatus());
            });
            track.addEventListener('unmute', () => {
                this.zeroSignalFrames = 0;
                if (this.onStateChangeCallback) this.onStateChangeCallback(this.getHealthStatus());
            });
        }

        this.source = ctx.createMediaStreamSource(this.stream);

        // Remove low-frequency HVAC / table rumble (< 85 Hz) so low rumble never masks upper piano notes!
        this.highpassNode = ctx.createBiquadFilter();
        this.highpassNode.type = 'highpass';
        this.highpassNode.frequency.value = 85;

        // Software pre-amp gain boost for soft piano playing
        this.gainBoostNode = ctx.createGain();
        this.gainBoostNode.gain.value = this.sensitivity;

        this.analyser = ctx.createAnalyser();
        this.analyser.fftSize = 8192; // High frequency resolution (~5.8 Hz/bin) for clean semitone separation!
        this.analyser.smoothingTimeConstant = 0.15;

        this.source.connect(this.highpassNode);
        this.highpassNode.connect(this.gainBoostNode);
        this.gainBoostNode.connect(this.analyser);

        this.buffer = new Float32Array(this.analyser.fftSize);
        this.freqData = new Float32Array(this.analyser.frequencyBinCount);
        this.prevNoteEnergies.fill(-95);
        this.onsetHoldFrames.fill(0);

        this.isListening = true;
        this.prevRms = 0;
        this.zeroSignalFrames = 0;

        if (this.onStateChangeCallback) {
            this.onStateChangeCallback(this.getHealthStatus());
        }

        this._startLoop();
    }

    _startLoop() {
        if (this.rafId) cancelAnimationFrame(this.rafId);

        const loop = () => {
            if (!this.isListening || !this.wantsListening) return;

            const ctx = this.audioCtx;
            if (!ctx || ctx.state !== 'running' || !this.analyser) {
                this.zeroSignalFrames++;
                if (this.zeroSignalFrames === 30 && this.onStateChangeCallback) {
                    this.onStateChangeCallback(this.getHealthStatus());
                }
                this.rafId = requestAnimationFrame(loop);
                return;
            }

            this.analyser.getFloatTimeDomainData(this.buffer);

            // Skip pitch frame during the tiny 24ms unpitched metronome click transient
            const sinceClick = performance.now() - this.lastClickTimestamp;
            if (sinceClick >= 0 && sinceClick < 24) {
                this.rafId = requestAnimationFrame(loop);
                return;
            }

            const { freq, rms, maxAbs, confidence } = detectPitchYIN(this.buffer, ctx.sampleRate, 0.0020);

            if (maxAbs < 1e-7) {
                this.zeroSignalFrames++;
                if (this.zeroSignalFrames === 125) {
                    if (this.onStateChangeCallback) {
                        this.onStateChangeCallback(this.getHealthStatus());
                    }
                    this.ensureMicrophoneAlive();
                }
            } else {
                const wasDead = this.zeroSignalFrames > 120;
                this.zeroSignalFrames = 0;
                if (wasDead && this.onStateChangeCallback) {
                    this.onStateChangeCallback(this.getHealthStatus());
                }
            }

            let noteInfo = (freq && confidence >= 0.55) ? freqToNoteInfo(freq) : null;
            let spectral = null;
            if (rms >= 0.0014) {
                spectral = this._detectDominantSpectralNote(ctx.sampleRate);
            }

            // If a new key was just struck (spectral onset flux) while an old string was ringing,
            // OR if YIN missed a soft upper note that FFT clearly sees, use the spectral note!
            if (spectral && spectral.noteInfo) {
                if (!noteInfo || spectral.isSpectralOnset) {
                    noteInfo = spectral.noteInfo;
                }
            }

            const effectiveConfidence = noteInfo ? Math.max(confidence, spectral ? 0.82 : 0) : 0;
            const isAttack = (rms > this.prevRms * 1.28 && rms > 0.0032) || !!(spectral && spectral.isSpectralOnset);
            this.prevRms = rms * 0.68 + this.prevRms * 0.32;

            if (this.onPitchCallback) {
                this.onPitchCallback({
                    noteInfo,
                    spectralNoteInfo: spectral?.noteInfo || null,
                    activeSpectralNotes: spectral?.activeNotes || [],
                    rms,
                    confidence: effectiveConfidence,
                    isAttack
                });
            }
            this.rafId = requestAnimationFrame(loop);
        };
        this.rafId = requestAnimationFrame(loop);
    }

    async ensureMicrophoneAlive() {
        if (!this.wantsListening || this.isRecovering) return;

        const ctx = this.ensureAudioContext();
        const track = this.stream && this.stream.getAudioTracks()[0];
        const trackDead = !track || track.readyState !== 'live' || track.muted || !track.enabled;
        const signalDead = this.zeroSignalFrames > 120;

        if (!trackDead && !signalDead && this.isListening) {
            if (ctx.state !== 'running') {
                try { await ctx.resume(); } catch (e) {}
            }
            if (this.onStateChangeCallback) {
                this.onStateChangeCallback(this.getHealthStatus());
            }
            return;
        }

        this.isRecovering = true;
        if (this.onStateChangeCallback) {
            this.onStateChangeCallback({ state: 'recovering' });
        }
        try {
            await this.startMicrophone(this.onPitchCallback, this.onStateChangeCallback);
        } catch (err) {
            console.warn('Mic auto-recovery needs user tap:', err);
        } finally {
            this.isRecovering = false;
            if (this.onStateChangeCallback) {
                this.onStateChangeCallback(this.getHealthStatus());
            }
        }
    }

    _cleanupStreamOnly() {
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
        if (this.highpassNode) {
            try { this.highpassNode.disconnect(); } catch (e) {}
            this.highpassNode = null;
        }
        if (this.gainBoostNode) {
            try { this.gainBoostNode.disconnect(); } catch (e) {}
            this.gainBoostNode = null;
        }
        this.analyser = null;
    }

    stopMicrophone() {
        this.wantsListening = false;
        this.zeroSignalFrames = 0;
        this._cleanupStreamOnly();
        if (this.onStateChangeCallback) {
            this.onStateChangeCallback({ state: 'off' });
        }
    }
}
