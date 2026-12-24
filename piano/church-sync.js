function nowPerfMs() {
    return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

function median(sorted) {
    if (!sorted.length) return 0;
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 1
        ? sorted[mid]
        : (sorted[mid - 1] + sorted[mid]) * 0.5;
}

function percentile(sorted, p) {
    if (!sorted.length) return 0;
    const idx = Math.max(0, Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * p)));
    return sorted[idx];
}

export class ChurchAudioSync {
    constructor({
        nominalBpm = 104,
        minBpm = 92,
        maxBpm = 116,
        landmarks = [104, 208, 312],
        onStateChange = null,
        onBeatLock = null,
        onLandmarkLock = null
    } = {}) {
        this.nominalBpm = nominalBpm;
        this.minBpm = minBpm;
        this.maxBpm = maxBpm;
        this.landmarks = Array.isArray(landmarks) ? [...landmarks] : [104, 208, 312];
        this.onStateChange = typeof onStateChange === 'function' ? onStateChange : () => {};
        this.onBeatLock = typeof onBeatLock === 'function' ? onBeatLock : () => {};
        this.onLandmarkLock = typeof onLandmarkLock === 'function' ? onLandmarkLock : () => {};

        this.state = 'off'; // 'off' | 'calibrating' | 'armed' | 'locked' | 'paused'
        this.armBeat = 0;
        this.currentBeat = 0;
        this.currentBpm = nominalBpm;
        this.lastTickMs = 0;
        this.calibrateStartMs = 0;
        this.calibrateSamples = [];

        this.roomFloorLowDb = -72;
        this.peakBandLowDb = -45;
        this.prevLowDb = -95;
        this.prevMidDb = -95;
        this.prevHighDb = -95;

        this.fluxHistory = [];
        this.lastOnsetMs = -9999;
        this.onsetTimes = [];

        this.pendingTriggerMs = null;
        this.pendingHoldFrames = 0;

        this.quietStartMs = null;
        this.wasQuietUntilMs = 0;
        this.usedLandmarks = new Set();

        this.lockConfidence = 0;
        this.lastBeatLockMs = 0;
        this.tapTimes = [];
    }

    _setState(next) {
        if (this.state === next) return;
        this.state = next;
        this.onStateChange(next);
    }

    _bandMeanDb(freqData, sampleRate, fftSize, hzLo, hzHi) {
        const binHz = sampleRate / fftSize;
        const startBin = Math.max(1, Math.floor(hzLo / binHz));
        const endBin = Math.min(freqData.length - 1, Math.ceil(hzHi / binHz));
        if (endBin < startBin) return -105;
        let sum = 0;
        let count = 0;
        for (let b = startBin; b <= endBin; b++) {
            const raw = freqData[b];
            const val = Number.isFinite(raw) ? Math.max(-105, raw) : -105;
            sum += val;
            count++;
        }
        return count > 0 ? sum / count : -105;
    }

    _resetAnalysisBuffers() {
        this.calibrateSamples = [];
        this.fluxHistory = [];
        this.prevLowDb = -95;
        this.prevMidDb = -95;
        this.prevHighDb = -95;
        this.lastOnsetMs = -9999;
        this.onsetTimes = [];
        this.pendingTriggerMs = null;
        this.pendingHoldFrames = 0;
        this.quietStartMs = null;
        this.wasQuietUntilMs = 0;
    }

    arm(startBeat = 0, nowMs = nowPerfMs()) {
        this._resetAnalysisBuffers();
        this.usedLandmarks = new Set();
        this.currentBpm = this.nominalBpm;
        this.armBeat = startBeat;
        this.currentBeat = startBeat;
        this.lastTickMs = nowMs;
        this.calibrateStartMs = nowMs;
        this.roomFloorLowDb = -72;
        this.peakBandLowDb = -45;
        this.lockConfidence = 0;
        this.lastBeatLockMs = 0;
        this.tapTimes = [];
        this._setState('calibrating');
    }

    forceStart(startBeat = this.currentBeat, nowMs = nowPerfMs()) {
        this.currentBeat = startBeat;
        this.lastTickMs = nowMs;
        this.pendingTriggerMs = null;
        this.pendingHoldFrames = 0;
        this.lastOnsetMs = nowMs - 300;
        this._setState('locked');
    }

    jumpToBeat(beat, nowMs = nowPerfMs()) {
        this.currentBeat = beat;
        this.lastTickMs = nowMs;
        this.pendingTriggerMs = null;
        this.pendingHoldFrames = 0;
        this.quietStartMs = null;
        this.wasQuietUntilMs = 0;
        for (const lm of this.landmarks) {
            if (lm > beat) {
                this.usedLandmarks.delete(lm);
            }
        }
        this._setState('locked');
    }

    nudgeBeats(deltaBeats, nowMs = nowPerfMs()) {
        if (this.state === 'locked') {
            this.getSmoothBeat(nowMs);
        }
        this.currentBeat += deltaBeats;
    }

    tapTempo(nowMs = nowPerfMs()) {
        this.tapTimes = this.tapTimes.filter((t) => nowMs - t <= 2000);
        this.tapTimes.push(nowMs);

        if (this.tapTimes.length >= 2) {
            const intervals = [];
            for (let i = 1; i < this.tapTimes.length; i++) {
                const dt = (this.tapTimes[i] - this.tapTimes[i - 1]) / 1000;
                if (dt >= 0.32 && dt <= 1.2) {
                    intervals.push(dt);
                }
            }
            if (intervals.length >= 1) {
                intervals.sort((a, b) => a - b);
                const medDt = median(intervals);
                const bpm = 60 / medDt;
                this.currentBpm = Math.max(84, Math.min(124, bpm));
            }
        }

        if (this.state === 'calibrating' || this.state === 'armed') {
            this.currentBeat = this.armBeat;
            this.lastTickMs = nowMs;
            this.pendingTriggerMs = null;
            this.pendingHoldFrames = 0;
            this.lockConfidence = Math.min(1, this.lockConfidence + 0.35);
            this.lastBeatLockMs = nowMs;
            this._setState('locked');
            this.onBeatLock({ bpm: this.currentBpm, confidence: this.lockConfidence, err: 0, source: 'tap' });
            return;
        }

        if (this.state === 'paused') {
            this.currentBeat = Math.round(this.currentBeat);
            this.lastTickMs = nowMs;
            this.lockConfidence = Math.min(1, this.lockConfidence + 0.35);
            this.lastBeatLockMs = nowMs;
            this._setState('locked');
            this.onBeatLock({ bpm: this.currentBpm, confidence: this.lockConfidence, err: 0, source: 'tap' });
            return;
        }

        if (this.state === 'locked') {
            this.getSmoothBeat(nowMs);
            this.currentBeat = Math.round(this.currentBeat);
            this.lockConfidence = Math.min(1, this.lockConfidence + 0.35);
            this.lastBeatLockMs = nowMs;
            this.onBeatLock({ bpm: this.currentBpm, confidence: this.lockConfidence, err: 0, source: 'tap' });
        }
    }

    pause(nowMs = nowPerfMs()) {
        if (this.state === 'locked') {
            this.getSmoothBeat(nowMs);
        }
        this._setState('paused');
    }

    resume(nowMs = nowPerfMs()) {
        if (this.state === 'paused') {
            this.lastTickMs = nowMs;
            this._setState('locked');
        }
    }

    stop() {
        this._resetAnalysisBuffers();
        this.lockConfidence = 0;
        this._setState('off');
    }

    getSmoothBeat(nowMs = nowPerfMs()) {
        if (this.state === 'locked') {
            const dt = Math.min(0.1, Math.max(0, (nowMs - this.lastTickMs) / 1000));
            this.currentBeat += dt * (this.currentBpm / 60);
            this.lastTickMs = nowMs;
        }
        return this.currentBeat;
    }

    _estimateBpmFromOnsets() {
        if (this.onsetTimes.length < 3) return null;
        const candidates = [];
        const len = this.onsetTimes.length;
        for (let i = 1; i < len; i++) {
            for (let j = Math.max(0, i - 4); j < i; j++) {
                const dt = (this.onsetTimes[i] - this.onsetTimes[j]) / 1000;
                if (dt <= 0.2) continue;
                const rawBpm = 60 / dt;
                for (const mult of [1, 0.5, 2, 0.25]) {
                    const b = rawBpm * mult;
                    if (b >= this.minBpm && b <= this.maxBpm) {
                        candidates.push(b);
                        break;
                    }
                }
            }
        }
        if (candidates.length < 3) return null;
        candidates.sort((a, b) => a - b);
        const q1 = percentile(candidates, 0.25);
        const q3 = percentile(candidates, 0.75);
        if (q3 - q1 > 8) return null;
        return median(candidates);
    }

    processFrame({ rms = 0, freqData, sampleRate = 48000, fftSize = 8192, nowMs = nowPerfMs() } = {}) {
        if (this.state === 'off' || this.state === 'paused' || !freqData) return;

        const lowDb = this._bandMeanDb(freqData, sampleRate, fftSize, 75, 260);
        const midDb = this._bandMeanDb(freqData, sampleRate, fftSize, 260, 1100);
        const highDb = this._bandMeanDb(freqData, sampleRate, fftSize, 1100, 3500);

        const flux =
            Math.max(0, lowDb - this.prevLowDb) * 1.4 +
            Math.max(0, midDb - this.prevMidDb) * 0.7 +
            Math.max(0, highDb - this.prevHighDb) * 0.4;

        this.prevLowDb = lowDb > this.prevLowDb ? lowDb : this.prevLowDb * 0.78 + lowDb * 0.22;
        this.prevMidDb = midDb > this.prevMidDb ? midDb : this.prevMidDb * 0.78 + midDb * 0.22;
        this.prevHighDb = highDb > this.prevHighDb ? highDb : this.prevHighDb * 0.78 + highDb * 0.22;

        this.fluxHistory.push(flux);
        if (this.fluxHistory.length > 75) {
            this.fluxHistory.shift();
        }
        let fluxSum = 0;
        for (let i = 0; i < this.fluxHistory.length; i++) fluxSum += this.fluxHistory[i];
        const fluxMean = fluxSum / this.fluxHistory.length;
        let madSum = 0;
        for (let i = 0; i < this.fluxHistory.length; i++) {
            madSum += Math.abs(this.fluxHistory[i] - fluxMean);
        }
        const fluxMad = madSum / this.fluxHistory.length;

        // Phase A: Measure ambient low-band noise floor for 750ms
        if (this.state === 'calibrating') {
            this.calibrateSamples.push(lowDb);
            if (nowMs - this.calibrateStartMs >= 750) {
                const sorted = [...this.calibrateSamples].sort((a, b) => a - b);
                const p35 = percentile(sorted, 0.35);
                const p90 = percentile(sorted, 0.90);
                this.roomFloorLowDb = Math.max(-85, Math.min(-35, p35));
                this.peakBandLowDb = Math.max(this.roomFloorLowDb + 12, p90);
                this.pendingTriggerMs = null;
                this.pendingHoldFrames = 0;
                this._setState('armed');
            }
            return;
        }

        // Phase B: Wait for sustained Band-In onset (rejects brief <40ms claps, coughs, or taps)
        if (this.state === 'armed') {
            const strongTrigger =
                lowDb > this.roomFloorLowDb + 9.0 &&
                flux > Math.max(6.5, fluxMean + 2.4 * fluxMad);

            if (this.pendingTriggerMs === null) {
                if (strongTrigger) {
                    this.pendingTriggerMs = nowMs;
                    this.pendingHoldFrames = 1;
                }
            } else {
                if (lowDb > this.roomFloorLowDb + 6.0) {
                    this.pendingHoldFrames++;
                } else if (nowMs - this.pendingTriggerMs < 90) {
                    this.pendingTriggerMs = null;
                    this.pendingHoldFrames = 0;
                    return;
                }

                if (
                    this.pendingTriggerMs !== null &&
                    nowMs - this.pendingTriggerMs >= 80 &&
                    this.pendingHoldFrames >= 3
                ) {
                    const triggerMs = this.pendingTriggerMs;
                    this.currentBeat = this.armBeat + ((nowMs - triggerMs) / 1000) * (this.currentBpm / 60);
                    this.lastTickMs = nowMs;
                    this.peakBandLowDb = Math.max(this.peakBandLowDb, lowDb);
                    this.onsetTimes = [triggerMs];
                    this.lastOnsetMs = triggerMs;
                    this.pendingTriggerMs = null;
                    this.pendingHoldFrames = 0;
                    this.lockConfidence = 0.55;
                    this.lastBeatLockMs = nowMs;
                    this._setState('locked');
                }
            }
            return;
        }

        // Phase C: Live Acoustic Beat PLL + Structural Landmark Re-Lock
        this.getSmoothBeat(nowMs);
        this.peakBandLowDb = Math.max(lowDb, this.peakBandLowDb * 0.9985 + lowDb * 0.0015);

        if (lowDb < this.peakBandLowDb - 8.5) {
            if (this.quietStartMs === null) {
                this.quietStartMs = nowMs;
            } else if (nowMs - this.quietStartMs >= 450) {
                this.wasQuietUntilMs = nowMs + 1800;
            }
        } else {
            this.quietStartMs = null;
        }

        const isBeatOnset =
            nowMs - this.lastOnsetMs >= 240 &&
            lowDb > this.roomFloorLowDb + 5.5 &&
            flux > Math.max(4.5, fluxMean + 2.0 * fluxMad);

        if (!isBeatOnset) return;

        this.lastOnsetMs = nowMs;
        this.onsetTimes.push(nowMs);
        this.onsetTimes = this.onsetTimes.filter((t) => nowMs - t <= 7000);
        if (this.onsetTimes.length > 14) {
            this.onsetTimes.shift();
        }

        // Band-In landmark re-lock (m.27 Inst 1, m.53 Inst 2, m.79 Outro)
        if (nowMs <= this.wasQuietUntilMs && lowDb >= this.peakBandLowDb - 4.5 && flux >= 8.5) {
            for (const lm of this.landmarks) {
                if (!this.usedLandmarks.has(lm) && Math.abs(lm - this.currentBeat) <= 2.5) {
                    this.currentBeat = lm;
                    this.usedLandmarks.add(lm);
                    this.wasQuietUntilMs = 0;
                    this.lockConfidence = Math.min(1, this.lockConfidence + 0.25);
                    this.lastBeatLockMs = nowMs;
                    this.onLandmarkLock(lm);
                    break;
                }
            }
        }

        // Smooth IOI tempo estimation clamped to [minBpm, maxBpm]
        const estBpm = this._estimateBpmFromOnsets();
        if (estBpm !== null) {
            this.currentBpm = Math.max(
                this.minBpm,
                Math.min(this.maxBpm, this.currentBpm * 0.85 + estBpm * 0.15)
            );
        }

        // PLL beat phase pull
        const beatErr = this.currentBeat - Math.round(this.currentBeat);
        if (Math.abs(beatErr) <= 0.28) {
            const pull = Math.max(-0.08, Math.min(0.08, -beatErr * 0.20));
            this.currentBeat += pull;
            this.lockConfidence = Math.min(1, this.lockConfidence * 0.85 + 0.22);
            this.lastBeatLockMs = nowMs;
            this.onBeatLock({ bpm: this.currentBpm, confidence: this.lockConfidence, err: beatErr, source: 'mic' });
        } else {
            this.lockConfidence *= 0.94;
        }
    }
}
