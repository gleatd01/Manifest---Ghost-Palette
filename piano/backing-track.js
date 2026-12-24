const BACKING_PREFS_KEY = 'piano_backing_track_v1';
const IDB_NAME = 'piano_offline_audio_db';
const IDB_STORE = 'tracks';
const IDB_CUSTOM_KEY = 'custom_mp3';
const IDB_AUTO_KEY = 'auto_default_mp3';

function openAudioDb() {
    return new Promise((resolve) => {
        if (typeof indexedDB === 'undefined') {
            resolve(null);
            return;
        }
        try {
            const req = indexedDB.open(IDB_NAME, 1);
            req.onupgradeneeded = () => {
                const db = req.result;
                if (!db.objectStoreNames.contains(IDB_STORE)) {
                    db.createObjectStore(IDB_STORE);
                }
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => resolve(null);
        } catch (e) {
            resolve(null);
        }
    });
}

async function saveOfflineTrackRecord(key, record) {
    const db = await openAudioDb();
    if (!db) return false;
    return new Promise((resolve) => {
        try {
            const tx = db.transaction(IDB_STORE, 'readwrite');
            tx.objectStore(IDB_STORE).put(record, key);
            tx.oncomplete = () => {
                try { db.close(); } catch (e) {}
                resolve(true);
            };
            tx.onerror = () => {
                try { db.close(); } catch (e) {}
                resolve(false);
            };
            tx.onabort = () => {
                try { db.close(); } catch (e) {}
                resolve(false);
            };
        } catch (e) {
            try { db.close(); } catch (err) {}
            resolve(false);
        }
    });
}

async function loadOfflineTrackRecord(key) {
    const db = await openAudioDb();
    if (!db) return null;
    return new Promise((resolve) => {
        try {
            const tx = db.transaction(IDB_STORE, 'readonly');
            const req = tx.objectStore(IDB_STORE).get(key);
            req.onsuccess = () => {
                try { db.close(); } catch (e) {}
                resolve(req.result || null);
            };
            req.onerror = () => {
                try { db.close(); } catch (e) {}
                resolve(null);
            };
        } catch (e) {
            try { db.close(); } catch (err) {}
            resolve(null);
        }
    });
}

async function deleteOfflineTrackRecord(key) {
    const db = await openAudioDb();
    if (!db) return false;
    return new Promise((resolve) => {
        try {
            const tx = db.transaction(IDB_STORE, 'readwrite');
            tx.objectStore(IDB_STORE).delete(key);
            tx.oncomplete = () => {
                try { db.close(); } catch (e) {}
                resolve(true);
            };
            tx.onerror = () => {
                try { db.close(); } catch (e) {}
                resolve(false);
            };
        } catch (e) {
            try { db.close(); } catch (err) {}
            resolve(false);
        }
    });
}

function loadPrefs() {
    try {
        const raw = localStorage.getItem(BACKING_PREFS_KEY);
        if (!raw) return { volume: 0.85, syncOffsetMs: 0 };
        const parsed = JSON.parse(raw);
        const volume = Number.isFinite(Number(parsed.volume))
            ? Math.max(0.05, Math.min(1.0, Number(parsed.volume)))
            : 0.85;
        const syncOffsetMs = Number.isFinite(Number(parsed.syncOffsetMs))
            ? Math.max(-500, Math.min(500, Math.round(Number(parsed.syncOffsetMs))))
            : 0;
        return { volume, syncOffsetMs };
    } catch (e) {
        return { volume: 0.85, syncOffsetMs: 0 };
    }
}

function savePrefs(prefs) {
    try {
        localStorage.setItem(BACKING_PREFS_KEY, JSON.stringify(prefs));
    } catch (e) {}
}

export class BackingTrackPlayer {
    constructor({ defaultUrl, proxyUrl = './backing-track.mp3', bpm = 104, originSec = 1.230, durationSec = 213.94, onStateChange, onError, onEnded }) {
        this.defaultUrl = defaultUrl;
        this.proxyUrl = proxyUrl;
        this.bpm = bpm;
        this.originSec = originSec;
        this.fallbackDurationSec = durationSec;
        this.onStateChange = onStateChange || (() => {});
        this.onError = onError || (() => {});
        this.onEnded = onEnded || (() => {});

        const prefs = loadPrefs();
        this.volume = prefs.volume;
        this.syncOffsetMs = prefs.syncOffsetMs;
        this.rate = 1.0;
        this.customObjectUrl = null;
        this.hasSavedOfflineTrack = false;
        this.offlineTrackKind = null; // 'custom' | 'auto' | null
        this.offlineTrackBytes = 0;
        this.isDownloadingOffline = false;
        this.offlineDownloadPct = 0;
        this.pendingAutoBlobUrl = null;
        this.sourceName = 'Built-in MP3 stream';
        this.pendingSeekSec = null;
        this.lastRawAudioTime = 0;
        this.anchorAudioTime = 0;
        this.anchorPerfMs = (typeof performance !== 'undefined' ? performance.now() : Date.now());
        this.state = 'idle';

        // Do NOT set crossOrigin so plain cross-origin MP3 streams work cleanly on iPad Safari & desktop
        this.el = new Audio();
        this.el.preload = 'metadata';
        this.el.playsInline = true;
        this.el.volume = this.volume;
        this.applyPitchPreservation();
        this.el.src = this.defaultUrl;

        this.bindEvents();
    }

    nowMs() {
        return typeof performance !== 'undefined' ? performance.now() : Date.now();
    }

    setState(next) {
        if (this.state === next) return;
        this.state = next;
        this.onStateChange(next);
    }

    applyPitchPreservation() {
        try {
            if ('preservesPitch' in this.el) this.el.preservesPitch = true;
            if ('mozPreservesPitch' in this.el) this.el.mozPreservesPitch = true;
            if ('webkitPreservesPitch' in this.el) this.el.webkitPreservesPitch = true;
        } catch (e) {}
    }

    bindEvents() {
        const applyPendingSeek = () => {
            if (this.pendingSeekSec !== null && this.el.readyState >= 1) {
                const target = this.pendingSeekSec;
                this.pendingSeekSec = null;
                try {
                    this.el.currentTime = target;
                    this.anchorAudioTime = target;
                    this.lastRawAudioTime = target;
                    this.anchorPerfMs = this.nowMs();
                } catch (e) {}
            }
            this.applyPitchPreservation();
            this.el.playbackRate = this.rate;
            if (this.el.paused && this.state === 'loading') {
                this.setState('ready');
            }
        };

        this.el.addEventListener('loadedmetadata', applyPendingSeek);
        this.el.addEventListener('canplay', applyPendingSeek);

        this.el.addEventListener('waiting', () => {
            if (!this.el.paused) {
                this.setState('loading');
            }
        });

        this.el.addEventListener('playing', () => {
            const t = this.el.currentTime || 0;
            this.lastRawAudioTime = t;
            this.anchorAudioTime = t;
            this.anchorPerfMs = this.nowMs();
            this.setState('playing');
        });

        this.el.addEventListener('pause', () => {
            const t = this.el.currentTime || 0;
            this.lastRawAudioTime = t;
            this.anchorAudioTime = t;
            this.anchorPerfMs = this.nowMs();
            if (!this.el.ended && this.state !== 'error') {
                this.setState('paused');
            }
        });

        this.el.addEventListener('ended', () => {
            this.setState('paused');
            this.onEnded();
        });

        this.el.addEventListener('error', () => {
            this.setState('error');
            this.onError('Could not load song audio — check internet or pick a Local MP3 in Settings');
        });
    }

    prepare() {
        this.el.preload = 'auto';
        if (this.el.readyState === 0) {
            this.setState('loading');
            try {
                this.el.load();
            } catch (e) {}
        }
    }

    beatToTimeSec(beat) {
        return Math.max(0, this.originSec + beat * (60 / this.bpm) + this.syncOffsetMs / 1000);
    }

    timeSecToBeat(sec) {
        return (sec - this.originSec - this.syncOffsetMs / 1000) * (this.bpm / 60);
    }

    _applyPendingAutoBlobIfPaused() {
        if (this.pendingAutoBlobUrl && this.el.paused) {
            const nextUrl = this.pendingAutoBlobUrl;
            this.pendingAutoBlobUrl = null;
            if (this.customObjectUrl) {
                try { URL.revokeObjectURL(this.customObjectUrl); } catch (e) {}
            }
            const resumeTime = this.getCurrentTimeSec();
            this.customObjectUrl = nextUrl;
            this.el.src = nextUrl;
            this.pendingSeekSec = resumeTime > 0.1 ? resumeTime : null;
            this.el.load();
        }
    }

    seekToBeat(beat) {
        this._applyPendingAutoBlobIfPaused();
        const t = this.beatToTimeSec(beat);
        this.anchorAudioTime = t;
        this.lastRawAudioTime = t;
        this.anchorPerfMs = this.nowMs();
        if (this.el.readyState >= 1) {
            try {
                this.el.currentTime = t;
                this.pendingSeekSec = null;
            } catch (e) {
                this.pendingSeekSec = t;
            }
        } else {
            this.pendingSeekSec = t;
        }
    }

    play() {
        this.applyPitchPreservation();
        this.el.playbackRate = this.rate;
        this.el.volume = this.volume;
        if (this.el.readyState < 3) {
            this.setState('loading');
        }
        try {
            const p = this.el.play();
            if (p && typeof p.catch === 'function') {
                p.catch((err) => {
                    if (err && err.name === 'AbortError') return;
                    this.setState('error');
                    const message = err && err.name === 'NotAllowedError'
                        ? 'Tap ▶ Play again to allow song playback'
                        : 'Could not play song audio — check internet or pick a Local MP3 in Settings';
                    this.onError(message);
                });
            }
            return p;
        } catch (err) {
            this.setState('error');
            this.onError('Could not play song audio — check internet or pick a Local MP3 in Settings');
            return undefined;
        }
    }

    pause() {
        try {
            this.el.pause();
        } catch (e) {}
        const t = this.getCurrentTimeSec();
        this.lastRawAudioTime = t;
        this.anchorAudioTime = t;
        this.anchorPerfMs = this.nowMs();
        this._applyPendingAutoBlobIfPaused();
    }

    isActuallyPlaying() {
        return !this.el.paused && !this.el.ended && this.el.readyState >= 2;
    }

    getCurrentTimeSec() {
        if (this.pendingSeekSec !== null && this.el.paused) {
            return this.pendingSeekSec;
        }
        return this.el.currentTime || 0;
    }

    getDurationSec() {
        return Number.isFinite(this.el.duration) && this.el.duration > 0
            ? this.el.duration
            : this.fallbackDurationSec;
    }

    getSmoothBeat(nowPerfMs = this.nowMs()) {
        if (this.el.paused || this.el.readyState < 2) {
            return this.timeSecToBeat(this.getCurrentTimeSec());
        }
        const rawT = this.el.currentTime || 0;
        if (Math.abs(rawT - this.lastRawAudioTime) > 1e-4) {
            this.lastRawAudioTime = rawT;
            this.anchorAudioTime = rawT;
            this.anchorPerfMs = nowPerfMs;
        }
        const elapsed = Math.max(0, (nowPerfMs - this.anchorPerfMs) / 1000) * (this.el.playbackRate || 1);
        const smoothT = this.anchorAudioTime + Math.min(0.065, elapsed);
        return this.timeSecToBeat(smoothT);
    }

    setPlaybackRate(rate) {
        // 0.5x floor prevents Safari from muting HTMLAudioElement playback
        this.rate = Math.max(0.5, Math.min(1.25, Number(rate) || 1.0));
        this.applyPitchPreservation();
        this.el.playbackRate = this.rate;
        this.anchorAudioTime = this.getCurrentTimeSec();
        this.anchorPerfMs = this.nowMs();
    }

    setVolume(vol) {
        this.volume = Math.max(0.05, Math.min(1.0, Number(vol) || 0.85));
        this.el.volume = this.volume;
        savePrefs({ volume: this.volume, syncOffsetMs: this.syncOffsetMs });
    }

    setSyncOffsetMs(ms) {
        this.syncOffsetMs = Math.max(-500, Math.min(500, Math.round(Number(ms) || 0)));
        savePrefs({ volume: this.volume, syncOffsetMs: this.syncOffsetMs });
    }

    _applyRecordToAudio(rec, kind) {
        const blob = new Blob([rec.buffer], { type: rec.type || 'audio/mpeg' });
        if (this.customObjectUrl) {
            try { URL.revokeObjectURL(this.customObjectUrl); } catch (e) {}
        }
        this.pause();
        this.pendingAutoBlobUrl = null;
        this.customObjectUrl = URL.createObjectURL(blob);
        this.el.src = this.customObjectUrl;
        this.sourceName = rec.name || (kind === 'auto' ? 'Little Drummer Boy (Offline)' : 'Offline MP3');
        this.hasSavedOfflineTrack = true;
        this.offlineTrackKind = kind;
        this.offlineTrackBytes = rec.buffer.byteLength;
        this.pendingSeekSec = null;
        this.setState('loading');
        this.el.load();
    }

    async restoreSavedLocalTrack() {
        const customRec = await loadOfflineTrackRecord(IDB_CUSTOM_KEY);
        if (customRec && customRec.buffer && customRec.buffer.byteLength > 0) {
            try {
                this._applyRecordToAudio(customRec, 'custom');
                return { restored: true, kind: 'custom', name: this.sourceName, bytes: this.offlineTrackBytes };
            } catch (e) {}
        }
        const autoRec = await loadOfflineTrackRecord(IDB_AUTO_KEY);
        if (autoRec && autoRec.buffer && autoRec.buffer.byteLength > 0) {
            try {
                this._applyRecordToAudio(autoRec, 'auto');
                return { restored: true, kind: 'auto', name: this.sourceName, bytes: this.offlineTrackBytes };
            } catch (e) {}
        }
        return { restored: false };
    }

    async downloadAndCacheDefaultTrack(onProgress = null) {
        if (this.isDownloadingOffline) {
            return { downloaded: false, reason: 'in_progress' };
        }
        if (this.hasSavedOfflineTrack) {
            return {
                downloaded: false,
                reason: 'already_saved',
                kind: this.offlineTrackKind,
                bytes: this.offlineTrackBytes
            };
        }

        this.isDownloadingOffline = true;
        this.offlineDownloadPct = 0;
        try {
            const res = await fetch(this.proxyUrl);
            if (!res || !res.ok) {
                throw new Error(`HTTP ${res ? res.status : 'error'}`);
            }
            const ct = (res.headers && res.headers.get && res.headers.get('content-type')) || '';
            if (ct.toLowerCase().includes('text/html')) {
                throw new Error('Unexpected HTML response instead of MP3');
            }

            const total = Number((res.headers && res.headers.get && res.headers.get('content-length')) || 0) || 8560893;
            let buffer;

            if (res.body && typeof res.body.getReader === 'function') {
                const reader = res.body.getReader();
                const chunks = [];
                let loaded = 0;
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    if (value) {
                        const chunk = value instanceof Uint8Array ? value : new Uint8Array(value);
                        chunks.push(chunk);
                        loaded += chunk.byteLength;
                        const pct = Math.min(99, Math.round((loaded / Math.max(total, loaded)) * 100));
                        this.offlineDownloadPct = pct;
                        if (onProgress) onProgress({ pct, loaded, total });
                    }
                }
                const merged = new Uint8Array(loaded);
                let offset = 0;
                for (const c of chunks) {
                    merged.set(c, offset);
                    offset += c.byteLength;
                }
                buffer = merged.buffer;
            } else {
                buffer = await res.arrayBuffer();
            }

            if (!buffer || buffer.byteLength < 100000) {
                throw new Error('Downloaded MP3 payload too small');
            }

            const record = {
                buffer,
                type: 'audio/mpeg',
                name: 'Little Drummer Boy (Offline)',
                savedAt: Date.now()
            };
            const saved = await saveOfflineTrackRecord(IDB_AUTO_KEY, record);
            if (!saved) {
                throw new Error('Could not persist MP3 in device storage');
            }

            this.offlineDownloadPct = 100;
            this.hasSavedOfflineTrack = true;
            this.offlineTrackKind = 'auto';
            this.offlineTrackBytes = buffer.byteLength;
            this.sourceName = record.name;

            const blobUrl = URL.createObjectURL(new Blob([buffer], { type: 'audio/mpeg' }));
            if (this.el.paused) {
                if (this.customObjectUrl) {
                    try { URL.revokeObjectURL(this.customObjectUrl); } catch (e) {}
                }
                this.customObjectUrl = blobUrl;
                this.pendingAutoBlobUrl = null;
                this.el.src = blobUrl;
                this.pendingSeekSec = null;
                this.el.load();
            } else {
                if (this.pendingAutoBlobUrl) {
                    try { URL.revokeObjectURL(this.pendingAutoBlobUrl); } catch (e) {}
                }
                this.pendingAutoBlobUrl = blobUrl;
            }

            if (onProgress) onProgress({ pct: 100, loaded: buffer.byteLength, total: buffer.byteLength });
            return { downloaded: true, bytes: buffer.byteLength };
        } catch (err) {
            return { downloaded: false, error: err && err.message ? err.message : 'Download failed' };
        } finally {
            this.isDownloadingOffline = false;
        }
    }

    async loadLocalFile(file) {
        if (!file) return { savedOffline: false, name: this.sourceName };
        if (this.customObjectUrl) {
            try { URL.revokeObjectURL(this.customObjectUrl); } catch (e) {}
            this.customObjectUrl = null;
        }
        if (this.pendingAutoBlobUrl) {
            try { URL.revokeObjectURL(this.pendingAutoBlobUrl); } catch (e) {}
            this.pendingAutoBlobUrl = null;
        }
        this.pause();
        this.customObjectUrl = URL.createObjectURL(file);
        this.el.src = this.customObjectUrl;
        this.sourceName = file.name || 'Offline MP3';
        this.hasSavedOfflineTrack = false;
        this.offlineTrackKind = null;
        this.offlineTrackBytes = file.size || 0;
        this.pendingSeekSec = null;
        this.setState('loading');
        this.el.load();

        try {
            if (typeof file.arrayBuffer === 'function') {
                const buffer = await file.arrayBuffer();
                const saved = await saveOfflineTrackRecord(IDB_CUSTOM_KEY, {
                    buffer,
                    type: file.type || 'audio/mpeg',
                    name: this.sourceName,
                    savedAt: Date.now()
                });
                this.hasSavedOfflineTrack = Boolean(saved);
                if (saved) {
                    this.offlineTrackKind = 'custom';
                    this.offlineTrackBytes = buffer.byteLength;
                }
            }
        } catch (e) {
            this.hasSavedOfflineTrack = false;
        }
        return { savedOffline: this.hasSavedOfflineTrack, name: this.sourceName };
    }

    async resetToDefaultUrl() {
        await deleteOfflineTrackRecord(IDB_CUSTOM_KEY);
        const autoRec = await loadOfflineTrackRecord(IDB_AUTO_KEY);
        if (autoRec && autoRec.buffer && autoRec.buffer.byteLength > 0) {
            this._applyRecordToAudio(autoRec, 'auto');
            return;
        }
        this.hasSavedOfflineTrack = false;
        this.offlineTrackKind = null;
        this.offlineTrackBytes = 0;
        if (this.customObjectUrl) {
            try { URL.revokeObjectURL(this.customObjectUrl); } catch (e) {}
            this.customObjectUrl = null;
        }
        this.pause();
        this.el.src = this.defaultUrl;
        this.sourceName = 'Built-in MP3 stream';
        this.pendingSeekSec = null;
        this.setState('loading');
        this.el.load();
    }
}
