import { PIANO_KEYS, ALL_PIANO_KEYS, KEY_MAP, SECTIONS, SONG_META, BACKING_TRACK } from './song-data.js';
import { PianoAudioEngine, INPUT_MODES } from './audio-engine.js';
import { BackingTrackPlayer } from './backing-track.js';
import { ChurchAudioSync } from './church-sync.js';

const audio = new PianoAudioEngine();
const backingTrack = new BackingTrackPlayer({
    defaultUrl: BACKING_TRACK.defaultUrl,
    proxyUrl: BACKING_TRACK.proxyUrl,
    bpm: BACKING_TRACK.bpm,
    originSec: BACKING_TRACK.originSec,
    durationSec: BACKING_TRACK.durationSec,
    onStateChange: handleBackingStateChange,
    onError: handleBackingError,
    onEnded: handleBackingEnded
});
const churchSync = new ChurchAudioSync({
    nominalBpm: BACKING_TRACK.bpm,
    onStateChange: handleChurchStateChange,
    onBeatLock: handleChurchBeatLock,
    onLandmarkLock: handleChurchLandmarkLock
});

// --- Adaptive BPM State Machine (persisted across runs) ---
const ADAPTIVE_STORAGE_KEY = 'piano_adaptive_tempo_v1';

function defaultAdaptiveTempoState() {
    return {
        tempoPercent: 100,
        consecutivePerfectPasses: 0,
        protectedAfterIncrease: false,
        failedSinceIncrease: 0
    };
}

function loadAdaptiveTempoState() {
    try {
        const raw = localStorage.getItem(ADAPTIVE_STORAGE_KEY);
        if (!raw) return defaultAdaptiveTempoState();
        const parsed = JSON.parse(raw);
        return {
            tempoPercent: Math.max(40, Math.min(105, Number(parsed.tempoPercent) || 100)),
            consecutivePerfectPasses: Math.max(0, Number(parsed.consecutivePerfectPasses) || 0),
            protectedAfterIncrease: Boolean(parsed.protectedAfterIncrease),
            failedSinceIncrease: Math.max(0, Number(parsed.failedSinceIncrease) || 0)
        };
    } catch (e) {
        return defaultAdaptiveTempoState();
    }
}

function saveAdaptiveTempoState(next) {
    try {
        localStorage.setItem(ADAPTIVE_STORAGE_KEY, JSON.stringify(next));
    } catch (e) {}
}

function evaluateAdaptiveTempoState(current, accuracyPct) {
    const next = { ...current };
    let message = '';

    if (accuracyPct < 90) {
        next.consecutivePerfectPasses = 0;
        if (next.protectedAfterIncrease) {
            next.failedSinceIncrease += 1;
            if (next.failedSinceIncrease >= 5) {
                next.tempoPercent = Math.max(40, next.tempoPercent - 10);
                next.protectedAfterIncrease = false;
                next.failedSinceIncrease = 0;
                message = `5 fails reached — slowed down to ${next.tempoPercent}% BPM to practice`;
            } else {
                message = `Speed held at ${next.tempoPercent}% (${next.failedSinceIncrease}/5 fails before slowing down)`;
            }
        } else if (next.tempoPercent > 40) {
            next.tempoPercent = Math.max(40, next.tempoPercent - 10);
            message = `Score under 90% — slowed down to ${next.tempoPercent}% BPM until you hit 100%`;
        } else {
            message = `Keep practicing at ${next.tempoPercent}% BPM — aim for 100%!`;
        }
    } else if (accuracyPct === 100) {
        if (next.tempoPercent < 100) {
            next.consecutivePerfectPasses += 1;
            if (next.consecutivePerfectPasses >= 2) {
                next.tempoPercent = Math.min(100, next.tempoPercent + 10);
                next.consecutivePerfectPasses = 0;
                next.protectedAfterIncrease = true;
                next.failedSinceIncrease = 0;
                message = `🔥 2× 100% in a row! Tempo increased to ${next.tempoPercent}% BPM (won't slow down until 5 fails)`;
            } else {
                message = `🌟 100% pass (1/2)! Pass at 100% once more to speed up +10%`;
            }
        } else {
            next.consecutivePerfectPasses = 0;
            message = `🏆 Perfect 100% at full speed (100% BPM)!`;
        }
    } else {
        next.consecutivePerfectPasses = 0;
        message = next.tempoPercent < 100
            ? `Passed at ${accuracyPct}% — hit 100% twice in a row to speed up`
            : `Great run (${accuracyPct}%) at 100% BPM!`;
    }

    return { next, message };
}

let adaptiveState = loadAdaptiveTempoState();

// --- Disabled Notes (Simplify Song, persisted in localStorage) ---
const DISABLED_NOTES_STORAGE_KEY = 'piano_disabled_notes_v1';
const SONG_MELODY_NOTES = Array.from(
    new Set(SECTIONS.full.notes.map((n) => n.note))
).sort((a, b) => (KEY_MAP[a]?.midi || 0) - (KEY_MAP[b]?.midi || 0));

function loadDisabledNotes() {
    try {
        const raw = localStorage.getItem(DISABLED_NOTES_STORAGE_KEY);
        if (!raw) return new Set();
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return new Set();
        const valid = parsed.filter((n) => SONG_MELODY_NOTES.includes(n));
        if (valid.length >= SONG_MELODY_NOTES.length) return new Set();
        return new Set(valid);
    } catch (e) {
        return new Set();
    }
}

function saveDisabledNotes(noteSet) {
    try {
        localStorage.setItem(DISABLED_NOTES_STORAGE_KEY, JSON.stringify(Array.from(noteSet)));
    } catch (e) {}
}

const disabledNotes = loadDisabledNotes();

// --- App State ---
let currentSectionKey = 'full';
let notes = [];
let currentIndex = 0;
let mode = 'tempo'; // 'tempo' | 'song' | 'church' | 'wait'
let isPlaying = false;
let waitingForFirstNote = true;
let sectionRunScored = false;
let preExternalBeatClickEnabled = null;
let lastSongHudUpdate = 0;
let songFinishTriggered = false;
let tempoWithSong = false;
let tempoSongPhaseOffsetBeats = 0;
let churchBeatFlashTimer = null;
let churchFinishTriggered = false;
let prevChurchState = 'off';
let includeLeftHand = false; // Toggle inside Settings modal
let tempoPercent = adaptiveState.tempoPercent;
let beatClickEnabled = true;
let octaveFlex = true;
let showFingers = true;

let streak = 0;
let bestStreak = 0;
let hits = 0;
let isDemoPlaying = false;
let demoTimeout = null;

// Real-time beat timeline state (SimplyPiano-style approaching playhead)
let playheadBeat = -2.0; // Starts 2 beats before note 0 so the first note visibly glides into the line!
let lastFrameTime = performance.now();
let lastClickedBeatInt = -999;
let waitPulseTimer = null;
let waitPulseBeat = 0;
let particles = [];

// Timing margin-of-error presets around the blue vertical playhead line (in beats)
const TIMING_MARGINS = {
    tight:   { early: 0.22, late: 0.28 },
    normal:  { early: 0.35, late: 0.40 },
    relaxed: { early: 0.50, late: 0.55 }
};
let timingMarginKey = 'tight';
let lastTooEarlyToastTime = 0;

function getTimingMargin() {
    return TIMING_MARGINS[timingMarginKey] || TIMING_MARGINS.normal;
}

function getNoteTimingState(target) {
    // delta < 0 means early (note is right of blue line); delta > 0 means late (note passed blue line)
    const delta = playheadBeat - target.startBeat;
    const { early, late } = getTimingMargin();
    if (delta < -early) return { status: 'early', delta };
    if (delta > late) return { status: 'late', delta };
    return { status: 'in_zone', delta };
}

// Microphone validation & repeated-note debounce state
let micActive = false;
let autoMicPendingGesture = false;
let wakeLockSentinel = null;
let lastMatchedTime = 0;
let lastMatchedPitchClass = null;
let silentFramesSinceHit = 0;
let lastWrongNote = null;
let wrongFlashTimer = null;

async function requestScreenWakeLock() {
    if (!('wakeLock' in navigator)) return;
    try {
        if (!wakeLockSentinel) {
            wakeLockSentinel = await navigator.wakeLock.request('screen');
            wakeLockSentinel.addEventListener('release', () => {
                wakeLockSentinel = null;
            });
        }
    } catch (e) {}
}

function handleMicStateChange(status) {
    if (status.state === 'off') {
        micActive = false;
        micBtn.textContent = '🎤 Turn On Mic';
        micBtn.classList.remove('active', 'warn');
        micBtn.classList.add('pulse');
        micDot.classList.remove('live', 'warn');
        micStatusText.textContent = 'Mic off — tap "Turn On Mic" or tap keys below';
        micMeterFill.style.width = '0%';
    } else if (status.state === 'recovering') {
        micDot.classList.remove('live');
        micDot.classList.add('warn');
        micStatusText.textContent = 'Reconnecting iPad microphone...';
    } else if (status.state === 'interrupted') {
        micActive = true;
        micBtn.textContent = '🎤 Resume Mic';
        micBtn.classList.remove('active');
        micBtn.classList.add('warn', 'pulse');
        micDot.classList.remove('live');
        micDot.classList.add('warn');
        micStatusText.textContent = 'iPad paused mic — tap anywhere to resume listening!';
        micMeterFill.style.width = '0%';
    } else if (status.state === 'listening') {
        micActive = true;
        micBtn.textContent = '🎤 Mic On';
        micBtn.classList.add('active');
        micBtn.classList.remove('warn', 'pulse');
        micDot.classList.remove('warn');
        micDot.classList.add('live');
        micStatusText.textContent = 'Listening... play your piano!';
        requestScreenWakeLock();
    }
}

// --- DOM References ---
const canvas = document.getElementById('staffCanvas');
const ctx = canvas.getContext('2d');
const keyboardEl = document.getElementById('pianoKeyboard');
const sectionSelect = document.getElementById('sectionSelect');
const modeWaitBtn = document.getElementById('modeWaitBtn');
const modeTempoBtn = document.getElementById('modeTempoBtn');
const modeSongBtn = document.getElementById('modeSongBtn');
const tempoPlaySongBtn = document.getElementById('tempoPlaySongBtn');
const songStatusPill = document.getElementById('songStatusPill');
const songStatusText = document.getElementById('songStatusText');
const songSourceLabel = document.getElementById('songSourceLabel');
const songVolumeSlider = document.getElementById('songVolumeSlider');
const songVolumeVal = document.getElementById('songVolumeVal');
const syncEarlierBtn = document.getElementById('syncEarlierBtn');
const syncLaterBtn = document.getElementById('syncLaterBtn');
const syncResetBtn = document.getElementById('syncResetBtn');
const syncOffsetVal = document.getElementById('syncOffsetVal');
const localSongFileInput = document.getElementById('localSongFileInput');
const resetSongUrlBtn = document.getElementById('resetSongUrlBtn');
const pwaOfflineStatus = document.getElementById('pwaOfflineStatus');
const downloadSongOfflineBtn = document.getElementById('downloadSongOfflineBtn');
const pwaUpdateBtn = document.getElementById('pwaUpdateBtn');
let swRegistration = null;
let swCachedReady = false;
const churchSyncBtn = document.getElementById('churchSyncBtn');
const churchSyncBar = document.getElementById('churchSyncBar');
const churchPulseDot = document.getElementById('churchPulseDot');
const churchSyncStatusText = document.getElementById('churchSyncStatusText');
const churchReArmBtn = document.getElementById('churchReArmBtn');
const churchJumpV1Btn = document.getElementById('churchJumpV1Btn');
const churchJumpV2Btn = document.getElementById('churchJumpV2Btn');
const churchJumpV3Btn = document.getElementById('churchJumpV3Btn');
const churchTapBeatBtn = document.getElementById('churchTapBeatBtn');
const churchNudgeBackBtn = document.getElementById('churchNudgeBackBtn');
const churchNudgeFwdBtn = document.getElementById('churchNudgeFwdBtn');
const churchExitBtn = document.getElementById('churchExitBtn');
const playPauseBtn = document.getElementById('playPauseBtn');
const tempoSlider = document.getElementById('tempoSlider');
const tempoVal = document.getElementById('tempoVal');
const tempoBpmVal = document.getElementById('tempoBpmVal');
const leftHandToggleBtn = document.getElementById('leftHandToggleBtn');
const beatToggleBtn = document.getElementById('beatToggleBtn');
const beatDotEls = Array.from(document.querySelectorAll('.beat-dot'));
const lhCalloutGroup = document.getElementById('lhCalloutGroup');
const rhCalloutLabel = document.getElementById('rhCalloutLabel');
const calloutLhNote = document.getElementById('calloutLhNote');
const calloutLhHint = document.getElementById('calloutLhHint');
const demoBtn = document.getElementById('demoBtn');
const restartBtn = document.getElementById('restartBtn');
const settingsBtn = document.getElementById('settingsBtn');
const settingsModal = document.getElementById('settingsModal');
const settingsCloseBtn = document.getElementById('settingsCloseBtn');
const adaptiveTempoStatus = document.getElementById('adaptiveTempoStatus');
const resetAdaptiveBtn = document.getElementById('resetAdaptiveBtn');
const disableNotesGrid = document.getElementById('disableNotesGrid');
const disabledNotesSummary = document.getElementById('disabledNotesSummary');
const enableAllNotesBtn = document.getElementById('enableAllNotesBtn');
const micBtn = document.getElementById('micBtn');
const micDot = document.getElementById('micDot');
const micStatusText = document.getElementById('micStatusText');
const micMeterFill = document.getElementById('micMeterFill');
const micGainSelect = document.getElementById('micGainSelect');
const timingMarginSelect = document.getElementById('timingMarginSelect');
const audioModeSelect = document.getElementById('audioModeSelect');
const calibrateNoiseBtn = document.getElementById('calibrateNoiseBtn');
let lastFilterStatusTime = 0;
const octaveFlexCheck = document.getElementById('octaveFlexCheck');
const showFingersCheck = document.getElementById('showFingersCheck');
const streakVal = document.getElementById('streakVal');
const progressVal = document.getElementById('progressVal');
const progressBarFill = document.getElementById('progressBarFill');
const calloutNote = document.getElementById('calloutNote');
const calloutLyric = document.getElementById('calloutLyric');
const calloutHint = document.getElementById('calloutHint');
const feedbackToast = document.getElementById('feedbackToast');
const celebrationModal = document.getElementById('celebrationModal');
const modalStars = document.getElementById('modalStars');
const modalTitle = document.getElementById('modalTitle');
const modalSummary = document.getElementById('modalSummary');
const modalTempoNote = document.getElementById('modalTempoNote');
const modalReplayBtn = document.getElementById('modalReplayBtn');
const modalNextBtn = document.getElementById('modalNextBtn');

function getEffectiveBpm() {
    return Math.round((SONG_META.bpm * tempoPercent) / 100);
}

function updateAdaptiveTempoStatusUI() {
    if (!adaptiveTempoStatus) return;
    const parts = [`Current target: ${adaptiveState.tempoPercent}% BPM`];
    if (adaptiveState.tempoPercent < 100) {
        parts.push(`100% streak: ${adaptiveState.consecutivePerfectPasses}/2`);
    }
    if (adaptiveState.protectedAfterIncrease) {
        parts.push(`Fail shield: ${adaptiveState.failedSinceIncrease}/5 fails`);
    } else {
        parts.push('Slows -10% on <90% score');
    }
    adaptiveTempoStatus.textContent = parts.join(' • ');
}

function formatClock(sec) {
    const safe = Math.max(0, Math.floor(Number.isFinite(sec) ? sec : 0));
    const m = Math.floor(safe / 60);
    const s = safe % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
}

function updateTempoSongButtonUI() {
    if (!tempoPlaySongBtn) return;
    tempoPlaySongBtn.classList.toggle('hidden', mode !== 'tempo');
    tempoPlaySongBtn.classList.toggle('active', tempoWithSong);
    tempoPlaySongBtn.textContent = tempoWithSong ? '⏹ Stop Song' : '🎵 Play Song';
}

function updateSongStatusUI(extraLabel) {
    if (!songStatusPill || !songStatusText) return;
    const isErr = backingTrack.state === 'error';
    const songModeActive = mode === 'song' || (mode === 'tempo' && tempoWithSong);
    const playingNow = backingTrack.state === 'playing' || (songModeActive && !backingTrack.el.paused && backingTrack.isActuallyPlaying());
    songStatusPill.classList.toggle('playing', playingNow && !isErr);
    songStatusPill.classList.toggle('error', isErr);

    if (extraLabel) {
        songStatusText.textContent = extraLabel;
        return;
    }
    if (backingTrack.state === 'loading') {
        songStatusText.textContent = '🎵 Loading song...';
    } else if (mode === 'tempo' && tempoWithSong && waitingForFirstNote && !backingTrack.el.paused) {
        const target = notes[0];
        const lbl = target && KEY_MAP[target.note] ? KEY_MAP[target.note].label : 'D';
        const lyr = target ? target.lyric : 'Come,';
        songStatusText.textContent = `🎵 Band playing • ${formatClock(backingTrack.getCurrentTimeSec())} — play ${lbl} on "${lyr}"!`;
    } else if (playingNow) {
        const cur = formatClock(backingTrack.getCurrentTimeSec());
        const dur = formatClock(backingTrack.getDurationSec());
        const spd = tempoPercent !== 100 ? ` • ${tempoPercent}%` : '';
        songStatusText.textContent = `🎵 Playing • ${cur} / ${dur}${spd}`;
    } else if (backingTrack.state === 'paused' && backingTrack.getCurrentTimeSec() > 0.1) {
        songStatusText.textContent = `🎵 Song paused • ${formatClock(backingTrack.getCurrentTimeSec())}`;
    } else {
        songStatusText.textContent = '🎵 Song ready — tap ▶ Play';
    }
}

function syncSongSettingsUI() {
    if (songVolumeSlider) songVolumeSlider.value = String(Math.round(backingTrack.volume * 100));
    if (songVolumeVal) songVolumeVal.textContent = String(Math.round(backingTrack.volume * 100));
    if (syncOffsetVal) {
        const ms = backingTrack.syncOffsetMs;
        syncOffsetVal.textContent = `${ms > 0 ? '+' : ''}${ms}ms`;
    }
    if (songSourceLabel) {
        if (backingTrack.isDownloadingOffline) {
            songSourceLabel.textContent = `⬇️ Downloading song for offline (${backingTrack.offlineDownloadPct}%)...`;
        } else if (backingTrack.hasSavedOfflineTrack) {
            const mb = backingTrack.offlineTrackBytes > 0
                ? ` (${(backingTrack.offlineTrackBytes / (1024 * 1024)).toFixed(1)} MB)`
                : '';
            songSourceLabel.textContent = `✅ Saved offline${mb}: ${backingTrack.sourceName} • Works in Airplane Mode`;
        } else if (backingTrack.customObjectUrl) {
            songSourceLabel.textContent = `Loaded: ${backingTrack.sourceName} • Pitch preserved at slower BPM`;
        } else {
            songSourceLabel.textContent = 'Built-in MP3 stream (needs Wi-Fi) • Auto-downloads when online or pick 📁 Local MP3';
        }
    }
    if (resetSongUrlBtn) {
        const showReset = backingTrack.offlineTrackKind === 'custom' || (backingTrack.customObjectUrl && !backingTrack.hasSavedOfflineTrack);
        resetSongUrlBtn.classList.toggle('hidden', !showReset);
    }
}

function updatePwaStatusUI() {
    if (downloadSongOfflineBtn) {
        downloadSongOfflineBtn.classList.toggle(
            'hidden',
            backingTrack.hasSavedOfflineTrack || backingTrack.isDownloadingOffline
        );
    }
    if (!pwaOfflineStatus) return;
    const online = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
    const parts = [];
    if (backingTrack.isDownloadingOffline) {
        parts.push(`⬇️ Downloading song MP3 (${backingTrack.offlineDownloadPct}%)...`);
    } else if (!online) {
        parts.push(
            backingTrack.hasSavedOfflineTrack
                ? '📴 Offline mode active (App + Song ready)'
                : '📴 Offline mode active (cached app)'
        );
    } else if (swCachedReady && backingTrack.hasSavedOfflineTrack) {
        const mb = backingTrack.offlineTrackBytes > 0
            ? ` ${(backingTrack.offlineTrackBytes / (1024 * 1024)).toFixed(1)} MB`
            : '';
        parts.push(`✅ Ready offline (App + Song${mb})`);
    } else if (swCachedReady) {
        parts.push('✅ App cached • Tap "Save Song Offline" on Wi-Fi');
    } else {
        parts.push('Preparing offline cache...');
    }
    parts.push('Share → Add to Home Screen');
    pwaOfflineStatus.textContent = parts.join(' • ');
}

async function ensureDefaultSongDownloaded(manual = false) {
    if (backingTrack.hasSavedOfflineTrack || backingTrack.isDownloadingOffline) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        if (manual) {
            showToast('Connect to Wi-Fi once to download the song MP3', 'try');
        }
        return;
    }
    updatePwaStatusUI();
    syncSongSettingsUI();
    const res = await backingTrack.downloadAndCacheDefaultTrack(() => {
        updatePwaStatusUI();
        syncSongSettingsUI();
    });
    updatePwaStatusUI();
    syncSongSettingsUI();
    if (res && res.downloaded) {
        const mb = res.bytes > 0 ? ` (${(res.bytes / (1024 * 1024)).toFixed(1)} MB)` : '';
        showToast(`✅ Song MP3 saved offline${mb} — ready for Airplane Mode!`, 'good');
    } else if (manual && res && res.reason !== 'already_saved' && res.reason !== 'in_progress') {
        showToast('Could not download MP3 right now — try again or use 📁 Local MP3', 'try');
    }
}

async function registerPianoServiceWorker() {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
        if (pwaOfflineStatus) {
            pwaOfflineStatus.textContent = 'Offline cache unavailable in this browser';
        }
        return;
    }
    try {
        const reg = await navigator.serviceWorker.register('./sw.js', {
            scope: './',
            updateViaCache: 'none'
        });
        swRegistration = reg;
        swCachedReady = Boolean(navigator.serviceWorker.controller || reg.active);
        if (reg.installing) {
            reg.installing.addEventListener('statechange', (e) => {
                if (e.target && e.target.state === 'activated') {
                    swCachedReady = true;
                    updatePwaStatusUI();
                }
            });
        }
        reg.addEventListener('updatefound', () => {
            const newWorker = reg.installing;
            if (!newWorker) return;
            newWorker.addEventListener('statechange', () => {
                if (newWorker.state === 'activated') {
                    swCachedReady = true;
                    updatePwaStatusUI();
                }
            });
        });
        updatePwaStatusUI();
    } catch (err) {
        console.warn('Piano SW registration failed:', err);
        updatePwaStatusUI();
    }
}

window.addEventListener('online', () => {
    updatePwaStatusUI();
    ensureDefaultSongDownloaded(false);
});
window.addEventListener('offline', updatePwaStatusUI);

function handleBackingStateChange(state) {
    if (mode !== 'song' && !(mode === 'tempo' && tempoWithSong)) return;
    if (state === 'loading') {
        updateSongStatusUI('🎵 Loading song...');
    } else if (state === 'playing') {
        updateSongStatusUI();
    } else if (state === 'paused') {
        updateSongStatusUI('🎵 Song paused');
    } else if (state === 'ready') {
        updateSongStatusUI('🎵 Song ready — tap ▶ Play');
    }
}

function handleBackingError(msg) {
    isPlaying = false;
    playPauseBtn.textContent = '▶ Play';
    showToast('Song audio error — check Settings', 'try');
    if (songStatusPill && songStatusText) {
        songStatusPill.classList.remove('playing');
        songStatusPill.classList.add('error');
        songStatusText.textContent = `⚠️ ${msg}`;
    }
}

function handleBackingEnded() {
    if (mode === 'song' && isPlaying && !songFinishTriggered) {
        songFinishTriggered = true;
        backingTrack.pause();
        showCelebration();
    } else if (mode === 'tempo' && tempoWithSong) {
        if (waitingForFirstNote) {
            backingTrack.pause();
            playPauseBtn.textContent = '▶ Play';
            updateSongStatusUI('🎵 Song ended — tap ↺ Restart to try entrance again');
        } else if (isPlaying && !songFinishTriggered) {
            songFinishTriggered = true;
            backingTrack.pause();
            showCelebration();
        }
    }
}

function updateChurchStatusUI() {
    if (!churchSyncStatusText || !churchPulseDot) return;
    const st = churchSync.state;
    churchPulseDot.classList.toggle('armed', st === 'calibrating' || st === 'armed');
    churchPulseDot.classList.toggle('locked', st === 'locked');

    if (st === 'calibrating') {
        churchSyncStatusText.textContent = '⛪ Measuring room noise...';
    } else if (st === 'armed') {
        churchSyncStatusText.textContent = '⛪ Armed — listening for church band...';
    } else if (st === 'locked') {
        const bpm = Math.round(churchSync.currentBpm);
        const pct = Math.round(churchSync.lockConfidence * 100);
        churchSyncStatusText.textContent = `⛪ Synced • ${bpm} BPM${pct >= 40 ? ` (${pct}% lock)` : ''}`;
    } else if (st === 'paused') {
        churchSyncStatusText.textContent = '⛪ Church Sync paused';
    } else {
        churchSyncStatusText.textContent = '⛪ Church Sync off';
    }
}

function handleChurchStateChange(state) {
    const previous = prevChurchState;
    prevChurchState = state;
    if (mode !== 'church') return;
    isPlaying = state === 'locked';
    playPauseBtn.textContent = isPlaying ? '⏸ Pause' : '▶ Play';
    updateChurchStatusUI();
    if (previous === 'armed' && state === 'locked') {
        showToast('⛪ Church band detected — Synced!', 'good');
    }
}

function handleChurchBeatLock({ bpm, source }) {
    if (mode !== 'church') return;
    if (churchPulseDot) {
        churchPulseDot.classList.add('beat-flash');
        if (churchBeatFlashTimer) clearTimeout(churchBeatFlashTimer);
        churchBeatFlashTimer = setTimeout(() => {
            churchPulseDot.classList.remove('beat-flash');
        }, 140);
    }
    if (churchSyncStatusText) {
        const roundedBpm = Math.round(bpm);
        const tag = source === 'tap' ? 'Tap lock' : `${Math.round(churchSync.lockConfidence * 100)}% lock`;
        churchSyncStatusText.textContent = `⛪ Synced • ${roundedBpm} BPM (${tag})`;
    }
}

function handleChurchLandmarkLock(lmBeat) {
    if (mode !== 'church') return;
    const label = lmBeat === 104
        ? 'Inst 1 (m.27)'
        : lmBeat === 208
            ? 'Inst 2 (m.53)'
            : 'Outro';
    showToast(`⛪ Re-locked at ${label}!`, 'good');
}

function applyTempoPercent(pct) {
    tempoPercent = Math.max(40, Math.min(105, Number(pct) || 100));
    if (tempoSlider) tempoSlider.value = String(tempoPercent);
    if (tempoVal) tempoVal.textContent = String(tempoPercent);
    if (tempoBpmVal) tempoBpmVal.textContent = String(getEffectiveBpm());
    backingTrack.setPlaybackRate(tempoPercent / 100);
    syncWaitPulse();
}

function beginFromFirstNoteIfWaiting(target, viaMic) {
    if (mode !== 'tempo' || !waitingForFirstNote || currentIndex !== 0 || !target) {
        return false;
    }

    if (tempoWithSong) {
        if (!backingTrack.el.paused) {
            const nowMs = performance.now();
            const songBeatNow = backingTrack.getSmoothBeat(nowMs);
            tempoSongPhaseOffsetBeats = target.startBeat - songBeatNow;
            const errSec = -tempoSongPhaseOffsetBeats * (60 / (BACKING_TRACK.bpm * (backingTrack.rate || 1)));

            waitingForFirstNote = false;
            playheadBeat = target.startBeat;
            lastClickedBeatInt = Math.floor(playheadBeat);
            highlightBeatDot(0);
            lastMatchedTime = nowMs;
            lastMatchedPitchClass = target.note.replace(/[0-9]/g, '');
            silentFramesSinceHit = 0;
            isPlaying = true;
            playPauseBtn.textContent = '⏸ Pause';
            requestScreenWakeLock();
            lastFrameTime = nowMs;
            advanceNote(viaMic);

            if (Math.abs(errSec) <= 0.22) {
                showToast('🎯 Nailed the entrance!', 'good');
            } else if (errSec < -0.22) {
                showToast(`⚡ ${Math.abs(errSec).toFixed(1)}s early on "${target.lyric}"!`, 'try');
            } else {
                showToast(`🐢 ${errSec.toFixed(1)}s late on "${target.lyric}"!`, 'try');
            }
            updateSongStatusUI();
            return true;
        }

        // If band intro was paused when he pressed D, start band cleanly right on target.startBeat
        tempoSongPhaseOffsetBeats = 0;
        backingTrack.seekToBeat(target.startBeat);
        backingTrack.setPlaybackRate(tempoPercent / 100);
        backingTrack.play();
    }

    waitingForFirstNote = false;
    playheadBeat = target.startBeat;
    lastClickedBeatInt = Math.floor(playheadBeat);
    highlightBeatDot(0);
    lastMatchedTime = performance.now();
    lastMatchedPitchClass = target.note.replace(/[0-9]/g, '');
    silentFramesSinceHit = 0;
    setPlayingState(true);
    advanceNote(viaMic);
    return true;
}

function formatNoteDisplayLabel(noteName) {
    const info = KEY_MAP[noteName];
    const octave = noteName.replace(/[^0-9-]/g, '');
    return info ? `${info.label}${octave}` : noteName;
}

function buildNoteStaffSvg(noteName, isDisabled) {
    const info = KEY_MAP[noteName];
    const staffPos = info ? info.staffPos : 0;
    const cy = 42 - staffPos * 3.5;
    const cx = 39;
    const stemUp = staffPos < 4;
    const noteColor = isDisabled ? '#64748b' : (info ? info.color : '#38bdf8');
    const stemX = stemUp ? cx + 5.2 : cx - 5.2;
    const stemY2 = stemUp ? cy - 20 : cy + 20;

    let accidentalSvg = '';
    if (noteName.includes('#')) {
        accidentalSvg = `<text x="26" y="${cy + 4}" font-size="14" font-weight="800" fill="${isDisabled ? '#64748b' : '#eab308'}" font-family="system-ui, sans-serif">♯</text>`;
    } else if (noteName === 'C5') {
        accidentalSvg = `<text x="26" y="${cy + 4}" font-size="14" font-weight="800" fill="${isDisabled ? '#64748b' : '#c084fc'}" font-family="system-ui, sans-serif">♮</text>`;
    }

    const slashSvg = isDisabled
        ? `<line x1="25" y1="${cy + 10}" x2="53" y2="${cy - 10}" stroke="#ef4444" stroke-width="2.6" stroke-linecap="round" />`
        : '';

    return `<svg class="note-toggle-svg" viewBox="0 0 64 56" aria-hidden="true">
        <line x1="4" y1="14" x2="60" y2="14" stroke="rgba(148,163,184,0.48)" stroke-width="1" />
        <line x1="4" y1="21" x2="60" y2="21" stroke="rgba(148,163,184,0.48)" stroke-width="1" />
        <line x1="4" y1="28" x2="60" y2="28" stroke="rgba(148,163,184,0.48)" stroke-width="1" />
        <line x1="4" y1="35" x2="60" y2="35" stroke="rgba(148,163,184,0.48)" stroke-width="1" />
        <line x1="4" y1="42" x2="60" y2="42" stroke="rgba(148,163,184,0.48)" stroke-width="1" />
        <text x="5" y="34" font-size="26" fill="rgba(226,232,240,0.55)" font-family="Georgia, serif">𝄞</text>
        ${accidentalSvg}
        <line x1="${stemX}" y1="${cy}" x2="${stemX}" y2="${stemY2}" stroke="${noteColor}" stroke-width="2" stroke-linecap="round" />
        <ellipse cx="${cx}" cy="${cy}" rx="6.2" ry="4.4" transform="rotate(-18 ${cx} ${cy})" fill="${noteColor}" />
        ${slashSvg}
    </svg>`;
}

function updateDisabledNotesSummary() {
    if (disabledNotesSummary) {
        if (disabledNotes.size === 0) {
            disabledNotesSummary.textContent = 'Tap a note to remove hard-to-reach keys while keeping song timing';
        } else {
            const labels = SONG_MELODY_NOTES.filter((n) => disabledNotes.has(n)).map(formatNoteDisplayLabel);
            const rawCount = SECTIONS[currentSectionKey].notes.length;
            const skippedCount = SECTIONS[currentSectionKey].notes.filter((n) => disabledNotes.has(n.note)).length;
            disabledNotesSummary.textContent = `Skipping: ${labels.join(', ')} • ${skippedCount} ${skippedCount === 1 ? 'note' : 'notes'} hidden in ${SECTIONS[currentSectionKey].name} (${rawCount - skippedCount} left)`;
        }
    }
    if (enableAllNotesBtn) {
        enableAllNotesBtn.classList.toggle('hidden', disabledNotes.size === 0);
    }
}

function renderDisableNotesUI() {
    if (disableNotesGrid) {
        disableNotesGrid.innerHTML = '';
        SONG_MELODY_NOTES.forEach((noteName) => {
            const isDisabled = disabledNotes.has(noteName);
            const displayLabel = formatNoteDisplayLabel(noteName);
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `note-toggle-btn${isDisabled ? ' disabled' : ''}`;
            btn.setAttribute('aria-pressed', String(isDisabled));
            btn.title = `${isDisabled ? 'Tap to re-enable' : 'Tap to disable'} ${displayLabel} (${noteName})`;
            btn.innerHTML = `${buildNoteStaffSvg(noteName, isDisabled)}<span class="note-toggle-name">${displayLabel}</span><span class="note-toggle-state">${isDisabled ? '✕ Off' : 'Active'}</span>`;
            btn.addEventListener('click', () => toggleDisabledNote(noteName));
            disableNotesGrid.appendChild(btn);
        });
    }
    updateDisabledNotesSummary();
}

function toggleDisabledNote(noteName) {
    if (!disabledNotes.has(noteName)) {
        const remainingInSection = SECTIONS[currentSectionKey].notes.filter(
            (n) => n.note !== noteName && !disabledNotes.has(n.note)
        ).length;
        if (disabledNotes.size >= SONG_MELODY_NOTES.length - 1 || remainingInSection === 0) {
            showToast('Keep at least 1 note enabled!', 'try');
            return;
        }
        disabledNotes.add(noteName);
    } else {
        disabledNotes.delete(noteName);
    }
    saveDisabledNotes(disabledNotes);
    renderDisableNotesUI();
    buildKeyboard();
    resetSection(currentSectionKey, false);
    const label = formatNoteDisplayLabel(noteName);
    showToast(
        disabledNotes.has(noteName)
            ? `Disabled ${label} (removed from song)`
            : `Re-enabled ${label}`,
        'good'
    );
}

/**
 * Assign exact beat positions (`startBeat`) to every note in the selected section
 * BEFORE filtering disabled notes so musical rhythm, rests, and song sync never drift.
 */
function prepareSectionNotes(sectionKey) {
    const raw = SECTIONS[sectionKey].notes;
    let positioned;
    if (mode === 'song' || mode === 'church' || (mode === 'tempo' && tempoWithSong)) {
        positioned = raw.map((item) => ({
            ...item,
            startBeat: item.trackBeat,
            endBeat: item.trackBeat + item.beats,
            hit: false
        }));
    } else {
        let cursorBeat = 0;
        positioned = raw.map((item, idx) => {
            // Add a 1-beat breath rest between musical phrases (matches lead sheet breathing)
            if (idx > 0 && item.phrase !== raw[idx - 1].phrase) {
                cursorBeat += 1;
            }
            const entry = {
                ...item,
                startBeat: cursorBeat,
                endBeat: cursorBeat + item.beats,
                hit: false
            };
            cursorBeat += item.beats;
            return entry;
        });
    }

    if (disabledNotes.size === 0) return positioned;
    const filtered = positioned.filter((entry) => !disabledNotes.has(entry.note));
    return filtered.map((entry, idx) => ({
        ...entry,
        lhAttack: idx === 0 || entry.chord !== filtered[idx - 1].chord || entry.phrase !== filtered[idx - 1].phrase
    }));
}

// --- Beat Dots & Metronome Pulse ---
function highlightBeatDot(beatInMeasure) {
    const idx = ((beatInMeasure % 4) + 4) % 4;
    beatDotEls.forEach((el, i) => {
        el.classList.toggle('active', i === idx);
    });
}

function triggerBeatClick(beatInt) {
    const beatInMeasure = ((beatInt % 4) + 4) % 4;
    highlightBeatDot(beatInMeasure);
    if (beatClickEnabled) {
        audio.playClick(beatInMeasure === 0);
    }
}

function stopWaitPulse() {
    if (waitPulseTimer) {
        clearInterval(waitPulseTimer);
        waitPulseTimer = null;
    }
}

function setPlayingState(playing) {
    isPlaying = playing;
    playPauseBtn.textContent = isPlaying ? '⏸ Pause' : '▶ Play';
    if (isPlaying) {
        audio.ensureAudioContext();
        if (micActive) audio.ensureMicrophoneAlive();
        requestScreenWakeLock();
        lastFrameTime = performance.now();
    }
    if (mode === 'song') {
        if (isPlaying) {
            backingTrack.setPlaybackRate(tempoPercent / 100);
            if (
                backingTrack.state === 'idle' ||
                backingTrack.pendingSeekSec !== null ||
                Math.abs(backingTrack.timeSecToBeat(backingTrack.getCurrentTimeSec()) - playheadBeat) > 1.5
            ) {
                backingTrack.seekToBeat(playheadBeat);
            }
            backingTrack.play();
        } else {
            backingTrack.pause();
        }
        updateSongStatusUI();
    } else if (mode === 'tempo' && tempoWithSong) {
        if (isPlaying) {
            backingTrack.setPlaybackRate(tempoPercent / 100);
            if (backingTrack.el.paused) {
                backingTrack.play();
            }
        } else {
            backingTrack.pause();
        }
        updateSongStatusUI();
    } else if (mode === 'church') {
        if (isPlaying) {
            if (churchSync.state === 'paused') {
                churchSync.resume();
            } else {
                churchSync.forceStart(playheadBeat);
            }
        } else {
            churchSync.pause();
        }
        updateChurchStatusUI();
    }
    syncWaitPulse();
}

function syncWaitPulse() {
    stopWaitPulse();
    // In Wait Mode, if Beat is ON and playing (not demo), tick softly at exact tempo
    if (mode === 'wait' && isPlaying && beatClickEnabled && !isDemoPlaying) {
        const beatMs = 60000 / getEffectiveBpm();
        waitPulseTimer = setInterval(() => {
            if (mode !== 'wait' || !isPlaying || !beatClickEnabled || isDemoPlaying) return;
            waitPulseBeat = (waitPulseBeat + 1) % 4;
            highlightBeatDot(waitPulseBeat);
            if (audio.audioCtx && audio.audioCtx.state === 'running') {
                audio.playClick(waitPulseBeat === 0);
            }
        }, beatMs);
    }
}

// --- Build Interactive Piano Keyboard (1-Hand C4..D5 OR 2-Hand C3..D5) ---
let keyElements = {};

function buildKeyboard() {
    keyboardEl.innerHTML = '';
    keyElements = {};
    const activeKeys = includeLeftHand ? ALL_PIANO_KEYS : PIANO_KEYS;
    keyboardEl.classList.toggle('two-hand', includeLeftHand);

    const whiteKeys = activeKeys.filter(k => !k.isBlack);
    const blackKeys = activeKeys.filter(k => k.isBlack);
    const whiteCount = whiteKeys.length;
    const blackOffsetPct = includeLeftHand ? 2.15 : 3.7;

    whiteKeys.forEach((k) => {
        const btn = document.createElement('button');
        btn.className = 'white-key';
        if (k.hand === 'R' && disabledNotes.has(k.note)) {
            btn.classList.add('disabled-key');
        }
        btn.dataset.note = k.note;
        btn.style.setProperty('--key-color', k.color);
        btn.innerHTML = `
            <span class="key-label">${k.label}</span>
            <span class="key-sub">${k.note}</span>
        `;
        btn.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            handleManualKeyPress(k);
        });
        keyboardEl.appendChild(btn);
        keyElements[k.note] = btn;
    });

    const whiteIndexByMidi = {};
    whiteKeys.forEach((wk, i) => { whiteIndexByMidi[wk.midi] = i; });

    blackKeys.forEach((k) => {
        const leftWhiteIdx = whiteIndexByMidi[k.midi - 1];
        if (leftWhiteIdx === undefined) return;
        const leftPercent = ((leftWhiteIdx + 1) / whiteCount) * 100 - blackOffsetPct;
        const btn = document.createElement('button');
        btn.className = 'black-key';
        if (k.hand === 'R' && disabledNotes.has(k.note)) {
            btn.classList.add('disabled-key');
        }
        btn.dataset.note = k.note;
        btn.style.left = `${leftPercent}%`;
        btn.style.setProperty('--key-color', k.color);
        btn.innerHTML = `<span class="key-label">${k.label}</span>`;
        btn.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            handleManualKeyPress(k);
        });
        keyboardEl.appendChild(btn);
        keyElements[k.note] = btn;
    });
}

function updateKeyboardHighlight() {
    Object.values(keyElements).forEach(el => {
        el.classList.remove('target', 'lh-target');
        const oldBadge = el.querySelector('.finger-badge');
        if (oldBadge) oldBadge.remove();
    });

    const target = notes[currentIndex];
    if (!target) return;

    // Right Hand target key
    const el = keyElements[target.note];
    const keyInfo = KEY_MAP[target.note];
    if (el) {
        el.classList.add('target');
        if (showFingers && target.finger) {
            const badge = document.createElement('div');
            badge.className = 'finger-badge';
            badge.textContent = String(target.finger);
            el.appendChild(badge);
        }
    }

    // Left Hand bass target key (when 2-Hand mode is enabled)
    if (includeLeftHand && target.lhNote) {
        const lhEl = keyElements[target.lhNote];
        const lhInfo = KEY_MAP[target.lhNote];
        if (lhEl) {
            lhEl.classList.add('lh-target');
            if (showFingers && target.lhFinger) {
                const lhBadge = document.createElement('div');
                lhBadge.className = 'finger-badge lh-finger';
                lhBadge.textContent = `L${target.lhFinger}`;
                lhEl.appendChild(lhBadge);
            }
        }
        lhCalloutGroup.classList.remove('hidden');
        if (rhCalloutLabel) rhCalloutLabel.classList.remove('hidden');
        calloutLhNote.textContent = lhInfo ? lhInfo.label : target.lhNote;
        calloutLhNote.style.background = lhInfo ? lhInfo.color : '#6366f1';
        calloutLhHint.textContent = `${target.chord}`;
    } else {
        lhCalloutGroup.classList.add('hidden');
        if (rhCalloutLabel) rhCalloutLabel.classList.add('hidden');
    }

    calloutNote.textContent = keyInfo ? keyInfo.label : target.note;
    calloutNote.style.background = keyInfo ? keyInfo.color : '#38bdf8';
    calloutLyric.textContent = `"${target.lyric}"`;
    if (target.natural) {
        calloutHint.textContent = 'C Natural! (White key)';
        calloutHint.classList.remove('hidden');
    } else {
        calloutHint.textContent = '';
        calloutHint.classList.add('hidden');
    }
}

function updateHud() {
    streakVal.textContent = String(streak);
    progressVal.textContent = `${hits} / ${notes.length}`;
    const pct = notes.length > 0 ? Math.min(100, (currentIndex / notes.length) * 100) : 0;
    progressBarFill.style.width = `${pct}%`;
}

let toastTimer = null;
function showToast(text, kind = 'good') {
    feedbackToast.textContent = text;
    feedbackToast.className = `feedback-toast show ${kind}`;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        feedbackToast.classList.remove('show');
    }, 650);
}

function spawnSparkles(x, y, color) {
    for (let i = 0; i < 16; i++) {
        const angle = (Math.PI * 2 * i) / 16 + Math.random() * 0.3;
        const speed = 1.8 + Math.random() * 3.8;
        particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 1.2,
            life: 1.0,
            color: i % 2 === 0 ? '#fde047' : color,
            size: 3 + Math.random() * 3.5
        });
    }
}

// --- Note Matching Logic (Used by both iPad Mic and On-Screen Touch) ---
function pitchMatchesTarget(detectedNote, targetNote) {
    if (!detectedNote || !targetNote) return false;
    if (detectedNote === targetNote) return true;
    if (octaveFlex) {
        const detPitchClass = detectedNote.replace(/[0-9]/g, '');
        const tgtPitchClass = targetNote.replace(/[0-9]/g, '');
        return detPitchClass === tgtPitchClass;
    }
    return false;
}

function flashKey(noteName, className) {
    const el = keyElements[noteName];
    if (!el) return;
    el.classList.add(className);
    setTimeout(() => el.classList.remove(className), 220);
}

function advanceNote(viaMic = false) {
    const target = notes[currentIndex];
    if (!target) return;

    target.hit = true;
    hits++;
    streak++;
    if (streak > bestStreak) bestStreak = streak;

    const rect = canvas.getBoundingClientRect();
    const keyInfo = KEY_MAP[target.note];
    const playheadX = Math.min(185, Math.max(115, rect.width * 0.23));
    const staffY = staffPosToY(keyInfo ? keyInfo.staffPos : 0, rect.height);
    spawnSparkles(playheadX, staffY, keyInfo ? keyInfo.color : '#22c55e');

    flashKey(target.note, 'heard-right');

    // Timing feedback when scrolling in Tempo Mode
    const delta = playheadBeat - target.startBeat;
    if (streak > 0 && streak % 8 === 0) {
        showToast(`🔥 ${streak} in a row!`, 'good');
    } else if (mode === 'tempo' || mode === 'song' || mode === 'church') {
        if (Math.abs(delta) <= 0.16) {
            showToast(`🎯 Perfect! ${keyInfo.label}`, 'good');
        } else if (delta < -0.16) {
            showToast(`⚡ Early (${keyInfo.label})`, 'good');
        } else {
            showToast(`✓ Good! ${keyInfo.label}`, 'good');
        }
    } else {
        showToast(viaMic ? `✓ ${keyInfo.label}!` : `✓ ${keyInfo.label}`, 'good');
    }

    currentIndex++;
    updateHud();

    if (currentIndex >= notes.length) {
        // In Tempo Mode, let the last note's duration finish scrolling before showing celebration
        if (mode === 'tempo' && !tempoWithSong) {
            setTimeout(() => {
                if (currentIndex >= notes.length) showCelebration();
            }, 900);
        } else if (mode === 'song' || mode === 'church' || (mode === 'tempo' && tempoWithSong)) {
            // Let renderStaff finish the last ~2.5 beats so the band lands cleanly
        } else {
            showCelebration();
        }
    } else {
        updateKeyboardHighlight();
    }
}

function handleManualKeyPress(keyInfo) {
    stopDemo();
    audio.ensureAudioContext();
    audio.playNote(keyInfo.freq, 0.55);
    const target = notes[currentIndex];
    if (!target) return;

    // If user taps the Left Hand bass key directly, give a nice green flash without penalizing RH streak!
    if (includeLeftHand && keyInfo.hand === 'L') {
        if (keyInfo.note === target.lhNote) {
            flashKey(keyInfo.note, 'heard-right');
        }
        return;
    }

    // In Tempo Mode, wait on the first note until the right key is played
    if (mode === 'tempo' && waitingForFirstNote && currentIndex === 0) {
        if (pitchMatchesTarget(keyInfo.note, target.note)) {
            beginFromFirstNoteIfWaiting(target, false);
        } else {
            flashKey(keyInfo.note, 'heard-wrong');
            const tgtInfo = KEY_MAP[target.note];
            showToast(`Play ${tgtInfo ? tgtInfo.label : target.note} to start!`, 'try');
        }
        return;
    }

    if (!isPlaying) setPlayingState(true);

    // Require the note to be within the margin of error around the blue vertical line to be counted
    const timing = getNoteTimingState(target);
    if (timing.status === 'early') {
        showToast('Wait for the blue line!', 'try');
        return;
    }
    if (timing.status === 'late') {
        showToast('Too late — missed line!', 'try');
        return;
    }

    if (pitchMatchesTarget(keyInfo.note, target.note)) {
        advanceNote(false);
    } else {
        streak = 0;
        updateHud();
        flashKey(keyInfo.note, 'heard-wrong');
        const tgtInfo = KEY_MAP[target.note];
        showToast(`Try ${tgtInfo ? tgtInfo.label : target.note}`, 'try');
    }
}

function findMatchingDetectedNote(targetNote, noteInfo, spectralNoteInfo, activeSpectralNotes) {
    if (!targetNote) return null;
    if (noteInfo && pitchMatchesTarget(noteInfo.note, targetNote)) return noteInfo;
    if (spectralNoteInfo && pitchMatchesTarget(spectralNoteInfo.note, targetNote)) return spectralNoteInfo;
    if (Array.isArray(activeSpectralNotes)) {
        for (const cand of activeSpectralNotes) {
            if (cand && pitchMatchesTarget(cand.note, targetNote)) return cand;
        }
    }
    return null;
}

function handleMidiStatus(status) {
    if (!status) return;
    if (status.devices && status.devices.length > 0) {
        micStatusText.textContent = `🎹 MIDI ready: ${status.devices[0]}`;
        micDot.classList.remove('warn');
        micDot.classList.add('live');
    } else if (audio.inputMode === 'line_in' && !micActive) {
        micStatusText.textContent = status.supported
            ? 'Line-In / MIDI ready — plug cable & turn on input'
            : 'Line-In ready (iPad Safari uses audio cable; Web MIDI needs wrapper app)';
    }
}

function handleMidiNoteOn(noteInfo) {
    if (!noteInfo) return;
    micStatusText.textContent = `🎹 MIDI: ${noteInfo.note} (${noteInfo.freq} Hz)`;
    if (isDemoPlaying || currentIndex >= notes.length) return;

    const target = notes[currentIndex];
    const matched = pitchMatchesTarget(noteInfo.note, target.note);

    // Wait on the first note in Tempo Mode until the right key is played
    if (mode === 'tempo' && waitingForFirstNote && currentIndex === 0) {
        if (matched) {
            beginFromFirstNoteIfWaiting(target, true);
        } else if (keyElements[noteInfo.note] && noteInfo.note !== lastWrongNote) {
            lastWrongNote = noteInfo.note;
            flashKey(noteInfo.note, 'heard-wrong');
            if (wrongFlashTimer) clearTimeout(wrongFlashTimer);
            wrongFlashTimer = setTimeout(() => { lastWrongNote = null; }, 350);
        }
        return;
    }

    if (!isPlaying) {
        if (matched && mode !== 'song' && mode !== 'church') setPlayingState(true);
        return;
    }

    const timing = getNoteTimingState(target);
    if (timing.status !== 'in_zone') {
        if (matched && timing.status === 'early') {
            const nowEarly = performance.now();
            if (nowEarly - lastTooEarlyToastTime > 700) {
                lastTooEarlyToastTime = nowEarly;
                showToast('Wait for the blue line!', 'try');
            }
        }
        return;
    }

    if (matched) {
        lastMatchedTime = performance.now();
        lastMatchedPitchClass = noteInfo.pitchClass;
        silentFramesSinceHit = 0;
        advanceNote(true);
    } else {
        if (keyElements[noteInfo.note] && noteInfo.note !== lastWrongNote) {
            lastWrongNote = noteInfo.note;
            flashKey(noteInfo.note, 'heard-wrong');
            if (wrongFlashTimer) clearTimeout(wrongFlashTimer);
            wrongFlashTimer = setTimeout(() => { lastWrongNote = null; }, 350);
        }
    }
}

function handleMicPitch({ noteInfo, spectralNoteInfo, activeSpectralNotes, rms, confidence, isAttack, rejectedReason }) {
    const meterPct = Math.min(100, Math.round(rms * 1100));
    micMeterFill.style.width = `${meterPct}%`;

    const primaryHeard = noteInfo || spectralNoteInfo || (activeSpectralNotes && activeSpectralNotes[0]) || null;
    if (!primaryHeard || confidence < 0.55) {
        silentFramesSinceHit++;
        const nowTs = performance.now();
        if (rejectedReason === 'drum_noise') {
            lastFilterStatusTime = nowTs;
            micStatusText.textContent = '🥁 Filtered drum/noise';
        } else if (rejectedReason === 'voice_glide') {
            lastFilterStatusTime = nowTs;
            micStatusText.textContent = '🗣️ Filtered voice/glide';
        } else if (rejectedReason === 'room_gate') {
            if (nowTs - lastFilterStatusTime > 600) {
                micStatusText.textContent = 'Listening... (gated)';
            }
        } else if (silentFramesSinceHit > 6 && nowTs - lastFilterStatusTime > 550) {
            micStatusText.textContent = 'Listening... play your piano!';
        }
        return;
    }

    if (isDemoPlaying || currentIndex >= notes.length) {
        micStatusText.textContent = `Hearing: ${primaryHeard.note} (${primaryHeard.freq} Hz)`;
        return;
    }

    const target = notes[currentIndex];
    const matchedInfo = findMatchingDetectedNote(target.note, noteInfo, spectralNoteInfo, activeSpectralNotes);
    const displayInfo = matchedInfo || primaryHeard;
    micStatusText.textContent = `Hearing: ${displayInfo.note} (${displayInfo.freq} Hz)`;

    // Wait on the first note in Tempo Mode until the right note is played
    if (mode === 'tempo' && waitingForFirstNote && currentIndex === 0) {
        if (matchedInfo) {
            beginFromFirstNoteIfWaiting(target, true);
        } else if (keyElements[primaryHeard.note] && primaryHeard.note !== lastWrongNote) {
            lastWrongNote = primaryHeard.note;
            flashKey(primaryHeard.note, 'heard-wrong');
            if (wrongFlashTimer) clearTimeout(wrongFlashTimer);
            wrongFlashTimer = setTimeout(() => { lastWrongNote = null; }, 350);
        }
        return;
    }

    // If paused mid-song, playing the target note resumes scrolling (except in Song / Church modes)
    if (!isPlaying) {
        if (matchedInfo && mode !== 'song' && mode !== 'church') {
            setPlayingState(true);
        }
        return;
    }

    // Require the note to be within the margin of error around the blue vertical line to be counted
    const timing = getNoteTimingState(target);
    if (timing.status !== 'in_zone') {
        if (matchedInfo && timing.status === 'early') {
            const nowEarly = performance.now();
            if (nowEarly - lastTooEarlyToastTime > 700) {
                lastTooEarlyToastTime = nowEarly;
                showToast('Wait for the blue line!', 'try');
            }
        }
        return;
    }

    const now = performance.now();
    if (matchedInfo) {
        const isSameNoteAsLastHit = lastMatchedPitchClass === matchedInfo.pitchClass;
        const hasFreshOnset = isAttack || !!matchedInfo.isOnset || silentFramesSinceHit >= 2;
        if (isSameNoteAsLastHit && !hasFreshOnset && mode === 'tempo' && playheadBeat < target.startBeat - Math.min(0.15, getTimingMargin().early)) {
            return;
        }
        const minCooldown = isSameNoteAsLastHit ? (hasFreshOnset ? 165 : 540) : 115;

        if (now - lastMatchedTime >= minCooldown) {
            lastMatchedTime = now;
            lastMatchedPitchClass = matchedInfo.pitchClass;
            silentFramesSinceHit = 0;
            advanceNote(true);
        }
    } else {
        silentFramesSinceHit = 0;
        // Ignore residual ringing of the note we literally just hit so it doesn't flash yellow on the next note!
        if (primaryHeard.pitchClass === lastMatchedPitchClass && now - lastMatchedTime < 900) {
            return;
        }
        if (keyElements[primaryHeard.note] && primaryHeard.note !== lastWrongNote) {
            lastWrongNote = primaryHeard.note;
            flashKey(primaryHeard.note, 'heard-wrong');
            if (wrongFlashTimer) clearTimeout(wrongFlashTimer);
            wrongFlashTimer = setTimeout(() => { lastWrongNote = null; }, 350);
        }
    }
}

// --- Demonstrate Song Playback ("Listen First" with 1-second rolling start) ---
function stopDemo() {
    isDemoPlaying = false;
    if (demoTimeout) {
        clearTimeout(demoTimeout);
        demoTimeout = null;
    }
    demoBtn.textContent = '🔊 Demonstrate Song';
    syncWaitPulse();
}

function startDemo() {
    if (isDemoPlaying) {
        stopDemo();
        return;
    }
    backingTrack.pause();
    if (mode === 'church') churchSync.pause();
    stopWaitPulse();
    audio.ensureAudioContext();
    waitingForFirstNote = false;
    isDemoPlaying = true;
    demoBtn.textContent = '⏹ Stop Demo';

    if (currentIndex >= notes.length) {
        currentIndex = 0;
    }
    const beatsPerSec = getEffectiveBpm() / 60;
    // 1.0-second rolling start approaching the blue vertical line before the first note plays
    playheadBeat = notes[currentIndex].startBeat - beatsPerSec * 1.0;
    lastClickedBeatInt = Math.floor(playheadBeat) - 1;
    lastFrameTime = performance.now();
    updateKeyboardHighlight();

    const playStep = () => {
        if (!isDemoPlaying || currentIndex >= notes.length) {
            stopDemo();
            return;
        }
        const item = notes[currentIndex];
        const keyInfo = KEY_MAP[item.note];
        const beatMs = 60000 / getEffectiveBpm();
        const nextItem = notes[currentIndex + 1];
        const stepBeats = nextItem ? (nextItem.startBeat - item.startBeat) : item.beats;
        const durMs = Math.max(180, stepBeats * beatMs);

        updateKeyboardHighlight();
        if (keyInfo) {
            audio.playNote(keyInfo.freq, (item.beats * beatMs) / 1000, 0.3);
            flashKey(item.note, 'heard-right');
        }
        if (includeLeftHand && item.lhAttack && item.lhNote) {
            const lhInfo = KEY_MAP[item.lhNote];
            if (lhInfo) {
                audio.playNote(lhInfo.freq, (2.5 * beatMs) / 1000, 0.22);
                flashKey(item.lhNote, 'heard-right');
            }
        }

        demoTimeout = setTimeout(() => {
            if (!isDemoPlaying) return;
            currentIndex++;
            updateHud();
            if (currentIndex >= notes.length) {
                stopDemo();
                resetSection(currentSectionKey);
            } else {
                playStep();
            }
        }, durMs);
    };

    demoTimeout = setTimeout(() => {
        if (!isDemoPlaying) return;
        playheadBeat = notes[currentIndex].startBeat;
        playStep();
    }, 1000);
}

// --- Celebration Modal ---
function showCelebration() {
    stopDemo();
    stopWaitPulse();
    backingTrack.pause();
    if (mode === 'church') churchSync.pause();
    isPlaying = false;
    playPauseBtn.textContent = '▶ Play';
    if (mode === 'song') updateSongStatusUI();
    if (mode === 'church') updateChurchStatusUI();
    const pct = notes.length > 0 ? Math.round((hits / notes.length) * 100) : 100;
    modalStars.textContent = pct >= 90 ? '⭐⭐⭐' : pct >= 65 ? '⭐⭐' : '⭐';
    modalTitle.textContent = pct >= 90 ? 'Sunday Ready! 🎉' : 'Great Practice! 🎹';
    modalSummary.textContent = `You finished ${SECTIONS[currentSectionKey].name} with ${hits}/${notes.length} notes hit (${pct}%) and a best streak of ${bestStreak}!`;

    if (!sectionRunScored) {
        sectionRunScored = true;
        const { next, message } = evaluateAdaptiveTempoState(adaptiveState, pct);
        adaptiveState = next;
        saveAdaptiveTempoState(adaptiveState);
        applyTempoPercent(adaptiveState.tempoPercent);
        updateAdaptiveTempoStatusUI();
        if (modalTempoNote) {
            modalTempoNote.textContent = message;
            modalTempoNote.classList.remove('hidden');
        }
    }

    const order = ['full', 'v1', 'v2', 'v3'];
    const nextIdx = order.indexOf(currentSectionKey) + 1;
    if (nextIdx < order.length) {
        modalNextBtn.classList.remove('hidden');
        modalNextBtn.textContent = `Try ${SECTIONS[order[nextIdx]].name.split(' ')[0]} ${SECTIONS[order[nextIdx]].name.split(' ')[1] || ''} →`;
    } else {
        modalNextBtn.classList.add('hidden');
    }

    celebrationModal.classList.remove('hidden');
}

function resetSection(sectionKey = currentSectionKey, autoPlay = false) {
    stopDemo();
    backingTrack.pause();
    songFinishTriggered = false;
    churchFinishTriggered = false;
    celebrationModal.classList.add('hidden');
    if (modalTempoNote) modalTempoNote.classList.add('hidden');
    currentSectionKey = sectionKey;
    sectionSelect.value = sectionKey;
    notes = prepareSectionNotes(sectionKey);
    currentIndex = 0;
    hits = 0;
    streak = 0;
    bestStreak = 0;
    sectionRunScored = false;

    if (mode === 'song') {
        waitingForFirstNote = false;
        const startBeat = BACKING_TRACK.sectionStartBeats[sectionKey] ?? 0;
        playheadBeat = startBeat;
        lastClickedBeatInt = Math.floor(playheadBeat) - 1;
        backingTrack.seekToBeat(startBeat);
        lastFrameTime = performance.now();
        setPlayingState(Boolean(autoPlay));
        updateSongStatusUI();
    } else if (mode === 'church') {
        waitingForFirstNote = false;
        const startBeat = BACKING_TRACK.sectionStartBeats[sectionKey] ?? 0;
        playheadBeat = startBeat;
        lastClickedBeatInt = Math.floor(playheadBeat) - 1;
        lastFrameTime = performance.now();
        if (autoPlay) {
            churchSync.forceStart(startBeat);
            setPlayingState(true);
        } else {
            churchSync.arm(startBeat);
            isPlaying = false;
            playPauseBtn.textContent = '▶ Play';
            updateChurchStatusUI();
        }
    } else if (mode === 'tempo') {
        // Tempo Mode waits on the first note right at the blue vertical line until played
        waitingForFirstNote = true;
        tempoSongPhaseOffsetBeats = 0;
        const firstBeat = notes[0] ? notes[0].startBeat : 0;
        playheadBeat = firstBeat;
        lastClickedBeatInt = Math.floor(firstBeat);
        lastFrameTime = performance.now();
        if (tempoWithSong) {
            const introBeat = BACKING_TRACK.sectionStartBeats[sectionKey] ?? 0;
            backingTrack.seekToBeat(introBeat);
            isPlaying = false;
            if (autoPlay) {
                backingTrack.setPlaybackRate(tempoPercent / 100);
                backingTrack.play();
                playPauseBtn.textContent = '⏸ Pause';
            } else {
                playPauseBtn.textContent = '▶ Play';
            }
            updateSongStatusUI();
        } else {
            setPlayingState(false);
        }
    } else {
        waitingForFirstNote = false;
        const firstBeat = notes[0] ? notes[0].startBeat : 0;
        playheadBeat = firstBeat - 1.5;
        lastClickedBeatInt = Math.floor(playheadBeat) - 1;
        lastFrameTime = performance.now();
        setPlayingState(autoPlay);
    }

    updateDisabledNotesSummary();
    updateKeyboardHighlight();
    updateHud();
}

// --- Scrolling Musical Staff Renderer (60fps SimplyPiano Beat Timeline + Optional Grand Staff) ---
function getStaffMetrics(canvasHeight) {
    if (includeLeftHand) {
        const lineSpacing = Math.min(16, Math.max(10, canvasHeight * 0.052));
        return {
            lineSpacing,
            trebleBottomY: canvasHeight * 0.37,
            bassBottomY: canvasHeight * 0.80
        };
    }
    const lineSpacing = Math.min(24, Math.max(15, canvasHeight * 0.085));
    return {
        lineSpacing,
        trebleBottomY: canvasHeight * 0.56,
        bassBottomY: canvasHeight * 0.85
    };
}

function staffPosToY(staffPos, canvasHeight) {
    const { lineSpacing, trebleBottomY } = getStaffMetrics(canvasHeight);
    return trebleBottomY - staffPos * (lineSpacing / 2);
}

function bassPosToY(bassPos, canvasHeight) {
    const { lineSpacing, bassBottomY } = getStaffMetrics(canvasHeight);
    return bassBottomY - bassPos * (lineSpacing / 2);
}

function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function renderStaff(now) {
    const dtSec = Math.min(0.08, Math.max(0, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    const beatsPerSec = getEffectiveBpm() / 60;
    const targetNote = notes[currentIndex];

    // --- Advance Playhead Beat strictly at exact tempo (never jumps on note hit!) ---
    if (isDemoPlaying) {
        playheadBeat += dtSec * beatsPerSec;
        const currBeatInt = Math.floor(playheadBeat);
        if (currBeatInt > lastClickedBeatInt) {
            lastClickedBeatInt = currBeatInt;
            triggerBeatClick(currBeatInt);
        }
    } else if (mode === 'tempo' && !isDemoPlaying) {
        if (waitingForFirstNote && currentIndex === 0) {
            playheadBeat = targetNote ? targetNote.startBeat : 0;
            if (tempoWithSong && !backingTrack.el.paused && now - lastSongHudUpdate >= 250) {
                lastSongHudUpdate = now;
                updateSongStatusUI();
            }
        } else if (isPlaying && currentIndex < notes.length) {
            if (tempoWithSong) {
                // Gently ease small entrance phase offset toward 0 without any jarring jump
                if (Math.abs(tempoSongPhaseOffsetBeats) > 0.005 && Math.abs(tempoSongPhaseOffsetBeats) <= 1.5) {
                    const step = Math.min(Math.abs(tempoSongPhaseOffsetBeats), dtSec * 0.45);
                    tempoSongPhaseOffsetBeats -= Math.sign(tempoSongPhaseOffsetBeats) * step;
                }
                playheadBeat = backingTrack.getSmoothBeat(now) + tempoSongPhaseOffsetBeats;
                const currBeatInt = Math.floor(playheadBeat);
                if (currBeatInt > lastClickedBeatInt) {
                    lastClickedBeatInt = currBeatInt;
                    triggerBeatClick(currBeatInt);
                }

                if (now - lastSongHudUpdate >= 250) {
                    lastSongHudUpdate = now;
                    updateSongStatusUI();
                }

                let missedAny = false;
                while (currentIndex < notes.length && playheadBeat > notes[currentIndex].startBeat + getTimingMargin().late) {
                    streak = 0;
                    missedAny = true;
                    currentIndex++;
                }
                if (missedAny) {
                    showToast('Missed!', 'try');
                    updateHud();
                    if (currentIndex < notes.length) {
                        updateKeyboardHighlight();
                    }
                }
            } else {
                // Continuous SimplyPiano Tempo Scroll with live metronome beat clicks!
                playheadBeat += dtSec * beatsPerSec;
                const currBeatInt = Math.floor(playheadBeat);
                if (currBeatInt > lastClickedBeatInt) {
                    lastClickedBeatInt = currBeatInt;
                    triggerBeatClick(currBeatInt);
                }

                // If a note passes past the late margin-of-error cutoff, count it as missed and advance
                if (targetNote && playheadBeat > targetNote.startBeat + getTimingMargin().late) {
                    streak = 0;
                    showToast('Missed!', 'try');
                    currentIndex++;
                    updateHud();
                    if (currentIndex >= notes.length) {
                        showCelebration();
                    } else {
                        updateKeyboardHighlight();
                    }
                }
            }
        } else if (tempoWithSong && !waitingForFirstNote && isPlaying && currentIndex >= notes.length && !songFinishTriggered) {
            playheadBeat = backingTrack.getSmoothBeat(now) + tempoSongPhaseOffsetBeats;
            const lastNote = notes[notes.length - 1];
            if (!lastNote || playheadBeat >= lastNote.endBeat + 2.5) {
                songFinishTriggered = true;
                backingTrack.pause();
                showCelebration();
            }
        }
    } else if (mode === 'song' && !isDemoPlaying) {
        if (isPlaying) {
            playheadBeat = backingTrack.getSmoothBeat(now);
            const currBeatInt = Math.floor(playheadBeat);
            if (currBeatInt > lastClickedBeatInt) {
                lastClickedBeatInt = currBeatInt;
                triggerBeatClick(currBeatInt);
            }

            if (now - lastSongHudUpdate >= 250) {
                lastSongHudUpdate = now;
                updateSongStatusUI();
            }

            let missedAny = false;
            while (currentIndex < notes.length && playheadBeat > notes[currentIndex].startBeat + getTimingMargin().late) {
                streak = 0;
                missedAny = true;
                currentIndex++;
            }
            if (missedAny) {
                showToast('Missed!', 'try');
                updateHud();
                if (currentIndex < notes.length) {
                    updateKeyboardHighlight();
                }
            }

            if (currentIndex >= notes.length && !songFinishTriggered) {
                const lastNote = notes[notes.length - 1];
                if (!lastNote || playheadBeat >= lastNote.endBeat + 2.5) {
                    songFinishTriggered = true;
                    backingTrack.pause();
                    showCelebration();
                }
            }
        }
    } else if (mode === 'church' && !isDemoPlaying) {
        if (churchSync.state === 'locked') {
            playheadBeat = churchSync.getSmoothBeat(now);
            const currBeatInt = Math.floor(playheadBeat);
            if (currBeatInt > lastClickedBeatInt) {
                lastClickedBeatInt = currBeatInt;
                triggerBeatClick(currBeatInt);
            }

            let missedAny = false;
            while (currentIndex < notes.length && playheadBeat > notes[currentIndex].startBeat + getTimingMargin().late) {
                streak = 0;
                missedAny = true;
                currentIndex++;
            }
            if (missedAny) {
                showToast('Missed!', 'try');
                updateHud();
                if (currentIndex < notes.length) {
                    updateKeyboardHighlight();
                }
            }

            if (currentIndex >= notes.length && !churchFinishTriggered) {
                const lastNote = notes[notes.length - 1];
                if (!lastNote || playheadBeat >= lastNote.endBeat + 2.5) {
                    churchFinishTriggered = true;
                    churchSync.pause();
                    showCelebration();
                }
            }
        }
    } else if (isPlaying && mode === 'wait' && targetNote) {
        // Smooth Wait Mode: scrolls strictly at 1.0x tempo until the next note reaches the Playhead Line, then waits!
        if (playheadBeat < targetNote.startBeat) {
            playheadBeat = Math.min(targetNote.startBeat, playheadBeat + dtSec * beatsPerSec);
        }
    }

    const rect = canvas.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;

    ctx.clearRect(0, 0, w, h);

    const { lineSpacing } = getStaffMetrics(h);
    const playheadX = Math.min(185, Math.max(115, w * 0.23));
    const pixelsPerBeat = Math.min(115, Math.max(76, w * 0.115));

    // 1. Draw Scrolling Vertical Beat Grid Lines & Measure Barlines (SimplyPiano style!)
    const firstVisibleBeat = Math.floor(playheadBeat - 2);
    const lastVisibleBeat = Math.ceil(playheadBeat + (w - playheadX) / pixelsPerBeat + 1);
    const topStaffY = staffPosToY(8, h);
    const botStaffY = includeLeftHand ? bassPosToY(0, h) : staffPosToY(0, h);

    for (let b = firstVisibleBeat; b <= lastVisibleBeat; b++) {
        const bx = playheadX + (b - playheadBeat) * pixelsPerBeat;
        if (bx < 96 || bx > w - 12) continue;

        const isMeasureLine = ((b % 4) + 4) % 4 === 0;
        ctx.strokeStyle = isMeasureLine
            ? 'rgba(148, 163, 184, 0.34)'
            : 'rgba(148, 163, 184, 0.11)';
        ctx.lineWidth = isMeasureLine ? 1.8 : 1;
        ctx.beginPath();
        ctx.moveTo(bx, topStaffY - 12);
        ctx.lineTo(bx, botStaffY + 10);
        ctx.stroke();

        // Beat numbers (1, 2, 3, 4) kept clearly visible above notes & chord symbols
        const beatLabel = (((b % 4) + 4) % 4) + 1;
        ctx.fillStyle = isMeasureLine ? '#fbbf24' : 'rgba(226, 232, 240, 0.75)';
        ctx.font = `bold ${isMeasureLine ? 12 : 11}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(String(beatLabel), bx, Math.max(12, topStaffY - lineSpacing * 1.65));
    }

    // 2. Draw 5 Treble Staff Lines (and 5 Bass Staff Lines when 2-Hand mode is ON)
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.36)';
    ctx.lineWidth = 1.4;
    for (let line = 0; line < 5; line++) {
        const y = staffPosToY(line * 2, h);
        ctx.beginPath();
        ctx.moveTo(16, y);
        ctx.lineTo(w - 16, y);
        ctx.stroke();
    }

    if (includeLeftHand) {
        // Grand Staff connecting bar on left
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(16, staffPosToY(8, h));
        ctx.lineTo(16, bassPosToY(0, h));
        ctx.stroke();

        ctx.strokeStyle = 'rgba(148, 163, 184, 0.36)';
        ctx.lineWidth = 1.4;
        for (let line = 0; line < 5; line++) {
            const by = bassPosToY(line * 2, h);
            ctx.beginPath();
            ctx.moveTo(16, by);
            ctx.lineTo(w - 16, by);
            ctx.stroke();
        }
    }

    // 3. Treble Clef (+ Bass Clef in 2-Hand mode) & Key of D Signature (F#, C#)
    ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
    ctx.font = `${Math.round(lineSpacing * 3.8)}px Georgia, serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('𝄞', 22, staffPosToY(3.4, h));

    ctx.font = `bold ${Math.round(lineSpacing * 1.15)}px system-ui, sans-serif`;
    ctx.fillStyle = '#eab308';
    ctx.fillText('♯', 64, staffPosToY(8, h));
    ctx.fillText('♯', 76, staffPosToY(5, h));

    if (includeLeftHand) {
        ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
        ctx.font = `${Math.round(lineSpacing * 3.2)}px Georgia, serif`;
        ctx.fillText('𝄢', 24, bassPosToY(5.2, h));

        ctx.font = `bold ${Math.round(lineSpacing * 1.15)}px system-ui, sans-serif`;
        ctx.fillStyle = '#eab308';
        ctx.fillText('♯', 64, bassPosToY(6, h)); // F#3
        ctx.fillText('♯', 76, bassPosToY(3, h)); // C#3
    }

    // 4. SimplyPiano Approaching Playhead Line & Margin-of-Error Hit Band
    const { early, late } = getTimingMargin();
    const earlyPx = early * pixelsPerBeat;
    const latePx = late * pixelsPerBeat;
    const targetInZone = Boolean(targetNote && getNoteTimingState(targetNote).status === 'in_zone');

    // Translucent hit zone spanning [playheadX - latePx, playheadX + earlyPx]
    ctx.fillStyle = targetInZone
        ? 'rgba(34, 197, 94, 0.16)'
        : 'rgba(56, 189, 248, 0.10)';
    ctx.fillRect(playheadX - latePx, 16, latePx + earlyPx, h - 30);

    // Subtle dashed boundaries marking exact margin-of-error window
    ctx.save();
    ctx.strokeStyle = targetInZone
        ? 'rgba(34, 197, 94, 0.55)'
        : 'rgba(56, 189, 248, 0.38)';
    ctx.lineWidth = 1.25;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(playheadX - latePx, 16);
    ctx.lineTo(playheadX - latePx, h - 14);
    ctx.moveTo(playheadX + earlyPx, 16);
    ctx.lineTo(playheadX + earlyPx, h - 14);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    const beatPulsePhase = 1 - (Math.abs(playheadBeat - Math.round(playheadBeat)) * 2);
    const glowAlpha = 0.14 + Math.max(0, beatPulsePhase) * 0.12;
    const grad = ctx.createLinearGradient(playheadX - 28, 0, playheadX + 28, 0);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    grad.addColorStop(0.5, targetInZone ? `rgba(34, 197, 94, ${glowAlpha + 0.08})` : `rgba(56, 189, 248, ${glowAlpha})`);
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(playheadX - 28, 10, 56, h - 20);

    // Bright vertical Playhead Line
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(playheadX, 16);
    ctx.lineTo(playheadX, h - 14);
    ctx.stroke();

    // Small diamond/triangle playhead cap at top
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(playheadX - 7, 8);
    ctx.lineTo(playheadX + 7, 8);
    ctx.lineTo(playheadX, 18);
    ctx.closePath();
    ctx.fill();

    // Count-in, First-Note Waiting, Play-with-Song, or Church Sync interlude prompt on canvas
    const drawInterludeCue = () => {
        const interlude = BACKING_TRACK.interludes.find(
            (seg) => playheadBeat >= seg.startBeat && playheadBeat < seg.endBeat
        );
        const beatsLeft = Math.max(1, Math.ceil(targetNote.startBeat - playheadBeat));
        const baseLabel = interlude ? interlude.label : '🎵 Rest — Get Ready!';
        const nextName = interlude && interlude.nextLabel ? interlude.nextLabel : 'Next note';
        const cueText = `${baseLabel} • ${nextName} in ${beatsLeft} ${beatsLeft === 1 ? 'beat' : 'beats'}`;

        ctx.save();
        ctx.font = '700 13px system-ui, sans-serif';
        const textW = ctx.measureText(cueText).width;
        const pillW = Math.min(w - 40, textW + 28);
        const pillH = 28;
        const pillX = (w - pillW) / 2;
        const pillY = 12;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(pillX, pillY, pillW, pillH, 99);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#e0f2fe';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cueText, w / 2, pillY + pillH / 2 + 0.5);
        ctx.restore();
    };

    if (mode === 'song' && !isDemoPlaying) {
        if (!isPlaying && currentIndex === 0) {
            ctx.fillStyle = '#4ade80';
            ctx.font = '800 20px system-ui, sans-serif';
            ctx.textAlign = 'center';
            const promptX = Math.min(w - 190, playheadX + 210);
            ctx.fillText('🎵 Tap ▶ Play to jam with Little Drummer Boy!', promptX, staffPosToY(4, h));
        } else if (isPlaying && targetNote && targetNote.startBeat - playheadBeat > 2.2) {
            drawInterludeCue();
        }
    } else if (mode === 'church' && !isDemoPlaying) {
        if (churchSync.state === 'calibrating') {
            ctx.fillStyle = '#fbbf24';
            ctx.font = '800 19px system-ui, sans-serif';
            ctx.textAlign = 'center';
            const promptX = Math.min(w - 190, playheadX + 220);
            ctx.fillText('⛪ Measuring room noise (1s)...', promptX, staffPosToY(4, h));
        } else if (churchSync.state === 'armed') {
            ctx.fillStyle = '#fde047';
            ctx.font = '800 17px system-ui, sans-serif';
            ctx.textAlign = 'center';
            const promptX = Math.min(w - 220, playheadX + 250);
            ctx.fillText('⛪ Armed! Listening for church band... (or tap ▶ V1 / Tap Beat)', promptX, staffPosToY(4, h));
        } else if (churchSync.state === 'locked' && targetNote && targetNote.startBeat - playheadBeat > 2.2) {
            drawInterludeCue();
        }
    } else if (mode === 'tempo' && waitingForFirstNote && !isDemoPlaying && currentIndex === 0 && targetNote) {
        const firstInfo = KEY_MAP[targetNote.note];
        const firstLabel = firstInfo ? firstInfo.label : targetNote.note;
        ctx.fillStyle = '#4ade80';
        ctx.textAlign = 'center';
        if (tempoWithSong) {
            ctx.font = '800 17px system-ui, sans-serif';
            const promptX = Math.min(w - 230, playheadX + 260);
            const msg = backingTrack.el.paused
                ? `🎵 Tap ▶ Play for band intro, then play ${firstLabel} on "${targetNote.lyric}"!`
                : `🥁 Listen to the band... Play ${firstLabel} on "${targetNote.lyric}" to start!`;
            ctx.fillText(msg, promptX, staffPosToY(4, h));
        } else {
            ctx.font = '800 22px system-ui, sans-serif';
            ctx.fillText(`🎹 Play ${firstLabel} to start!`, playheadX + 190, staffPosToY(4, h));
        }
    } else if (mode === 'tempo' && tempoWithSong && !waitingForFirstNote && isPlaying && !isDemoPlaying && targetNote && targetNote.startBeat - playheadBeat > 2.2) {
        drawInterludeCue();
    } else if (mode === 'tempo' && isPlaying && playheadBeat < 0) {
        const countNum = Math.min(4, Math.max(1, 5 + Math.floor(playheadBeat)));
        ctx.fillStyle = '#fbbf24';
        ctx.font = '900 32px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Ready... ${countNum}`, playheadX + 95, staffPosToY(4, h));
    }

    // 5. Draw Notes positioned accurately on the Beat Timeline
    for (let i = 0; i < notes.length; i++) {
        const item = notes[i];
        const x = playheadX + (item.startBeat - playheadBeat) * pixelsPerBeat;
        if (x < 92 || x > w + 90) continue;

        const keyInfo = KEY_MAP[item.note];
        const y = staffPosToY(keyInfo ? keyInfo.staffPos : 0, h);
        const isPast = i < currentIndex;
        const isCurrent = i === currentIndex;
        const color = item.hit ? '#22c55e' : isPast ? 'rgba(148,163,184,0.45)' : (keyInfo ? keyInfo.color : '#38bdf8');

        // Chord symbol above staff on chord change (spaced cleanly below beat numbers)
        if (i === 0 || item.chord !== notes[i - 1].chord) {
            ctx.fillStyle = isPast ? 'rgba(148,163,184,0.35)' : '#38bdf8';
            ctx.font = 'bold 13px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(item.chord, x, Math.max(26, topStaffY - lineSpacing * 0.9));
        }

        // Duration Ribbon Tail for held notes (>= 1.5 beats, like "Come," = 3 beats or "told" = 2 beats)
        if (item.beats >= 1.5) {
            const tailWidth = Math.max(20, item.beats * pixelsPerBeat - 22);
            ctx.fillStyle = item.hit ? 'rgba(34, 197, 94, 0.22)' : 'rgba(255, 255, 255, 0.10)';
            ctx.strokeStyle = color;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.roundRect(x, y - lineSpacing * 0.32, tailWidth, lineSpacing * 0.64, 8);
            ctx.fill();
            ctx.stroke();
        }

        const radiusX = isCurrent ? lineSpacing * 0.64 : lineSpacing * 0.52;
        const radiusY = isCurrent ? lineSpacing * 0.48 : lineSpacing * 0.39;

        // Pulsing ring when the active note is inside the valid margin-of-error hit window
        if (isCurrent) {
            const distBeats = Math.abs(item.startBeat - playheadBeat);
            const inWindow = getNoteTimingState(item).status === 'in_zone';
            const ringScale = inWindow ? 10 : distBeats < early + 0.25 ? 8 : 6;
            ctx.beginPath();
            ctx.arc(x, y, radiusX + ringScale, 0, Math.PI * 2);
            ctx.fillStyle = inWindow ? 'rgba(34, 197, 94, 0.28)' : 'rgba(255, 255, 255, 0.12)';
            ctx.fill();
        }

        // Stem
        const stemUp = (keyInfo ? keyInfo.staffPos : 0) < 4;
        ctx.strokeStyle = isPast && !item.hit ? 'rgba(148,163,184,0.4)' : color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        if (stemUp) {
            ctx.moveTo(x + radiusX - 1, y);
            ctx.lineTo(x + radiusX - 1, y - lineSpacing * 2.4);
        } else {
            ctx.moveTo(x - radiusX + 1, y);
            ctx.lineTo(x - radiusX + 1, y + lineSpacing * 2.4);
        }
        ctx.stroke();

        // Eighth-note flag
        if (item.beats <= 0.5) {
            ctx.beginPath();
            if (stemUp) {
                ctx.moveTo(x + radiusX - 1, y - lineSpacing * 2.4);
                ctx.quadraticCurveTo(x + radiusX + 12, y - lineSpacing * 1.9, x + radiusX + 8, y - lineSpacing * 1.1);
            } else {
                ctx.moveTo(x - radiusX + 1, y + lineSpacing * 2.4);
                ctx.quadraticCurveTo(x - radiusX + 12, y + lineSpacing * 1.9, x - radiusX + 8, y + lineSpacing * 1.1);
            }
            ctx.stroke();
        }

        // Notehead
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(-0.22);
        ctx.beginPath();
        ctx.ellipse(0, 0, radiusX, radiusY, 0, 0, Math.PI * 2);
        if (item.beats >= 2) {
            ctx.fillStyle = '#0f172a';
            ctx.fill();
            ctx.lineWidth = 3.2;
            ctx.strokeStyle = color;
            ctx.stroke();
        } else {
            ctx.fillStyle = color;
            ctx.fill();
        }
        ctx.restore();

        // Dotted half dot
        if (item.beats === 3) {
            ctx.beginPath();
            ctx.arc(x + radiusX + 7, y, 3.2, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.fill();
        }

        // Natural accidental sign for C5
        if (item.natural) {
            ctx.fillStyle = '#c084fc';
            ctx.font = `bold ${Math.round(lineSpacing * 1.1)}px system-ui, sans-serif`;
            ctx.textAlign = 'right';
            ctx.fillText('♮', x - radiusX - 4, y + 1);
        }

        // Note letter inside notehead
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${isCurrent ? 13 : 11}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(keyInfo ? keyInfo.label : item.note, x, y + 1);

        // Lyric syllable (placed cleanly between staves in 2-hand mode, or below staff in 1-hand mode)
        const lyricY = includeLeftHand
            ? (staffPosToY(-2.4, h) + bassPosToY(9.2, h)) / 2
            : staffPosToY(-3.3, h);
        ctx.fillStyle = isCurrent ? '#ffffff' : isPast ? 'rgba(148,163,184,0.4)' : '#cbd5e1';
        ctx.font = `${isCurrent ? '800 15px' : '600 13px'} system-ui, sans-serif`;
        ctx.fillText(item.lyric, x, lyricY);

        // Numeric finger hint (visible in both 1-hand and 2-hand views)
        if (showFingers && item.finger) {
            ctx.fillStyle = isCurrent ? '#fde047' : 'rgba(148,163,184,0.65)';
            ctx.font = 'bold 11px system-ui, sans-serif';
            ctx.textAlign = 'center';
            if (includeLeftHand) {
                ctx.fillText(String(item.finger), x, y - radiusY - 9);
            } else {
                ctx.fillText(`(${item.finger})`, x, lyricY + 17);
            }
        }

        // Left-Hand Bass Note on Bass Clef (when 2-Hand mode is enabled and chord attacks!)
        if (includeLeftHand && item.lhAttack && item.lhNote) {
            const lhInfo = KEY_MAP[item.lhNote];
            const by = bassPosToY(lhInfo ? lhInfo.bassPos : 4, h);
            const lhColor = item.hit ? '#22c55e' : isPast ? 'rgba(148,163,184,0.4)' : (lhInfo ? lhInfo.color : '#6366f1');

            // Compute held duration until next LH attack (capped to 4 beats so rests/breaks stay clean)
            let holdBeats = 3;
            for (let j = i + 1; j < notes.length; j++) {
                if (notes[j].lhAttack) {
                    holdBeats = Math.min(4, Math.max(1, notes[j].startBeat - item.startBeat));
                    break;
                }
            }
            const lhTailW = Math.max(28, holdBeats * pixelsPerBeat - 20);
            ctx.fillStyle = 'rgba(99, 102, 241, 0.16)';
            ctx.strokeStyle = lhColor;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.roundRect(x, by - lineSpacing * 0.42, lhTailW, lineSpacing * 0.84, 7);
            ctx.fill();
            ctx.stroke();

            // Bass notehead
            ctx.beginPath();
            ctx.ellipse(x, by, lineSpacing * 0.65, lineSpacing * 0.5, -0.2, 0, Math.PI * 2);
            ctx.fillStyle = lhColor;
            ctx.fill();

            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 11px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(lhInfo ? lhInfo.label : item.lhNote, x, by + 1);

            if (showFingers && item.lhFinger) {
                ctx.fillStyle = '#a5b4fc';
                ctx.font = 'bold 10px system-ui, sans-serif';
                ctx.fillText(`L${item.lhFinger}`, x, by + lineSpacing * 1.15);
            }
        }
    }

    // 6. Celebration sparkles
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.12;
        p.life -= 0.035;
        if (p.life <= 0) {
            particles.splice(i, 1);
            continue;
        }
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;

    requestAnimationFrame(renderStaff);
}

async function autoEnableMicOnLoad() {
    try {
        await audio.startMicrophone(handleMicPitch, handleMicStateChange);
        autoMicPendingGesture = false;
    } catch (err) {
        // iPadOS Safari may require a user tap before granting mic/audio; auto-activate on next tap
        autoMicPendingGesture = true;
        micStatusText.textContent = 'Tap anywhere to activate mic (auto-on)';
    }
}

// --- Event Listeners ---
micBtn.addEventListener('click', async () => {
    const health = audio.getHealthStatus();
    if (micActive && health.state === 'listening') {
        autoMicPendingGesture = false;
        audio.stopMicrophone();
        return;
    }

    try {
        autoMicPendingGesture = false;
        micStatusText.textContent = 'Requesting iPad microphone permission...';
        await audio.startMicrophone(handleMicPitch, handleMicStateChange);
    } catch (err) {
        micStatusText.textContent = `Mic blocked: ${err.message}`;
        alert('Could not access the microphone. On iPad Safari, make sure Microphone access is allowed in Settings → Safari.');
    }
});

// Auto-revive iPadOS Safari microphone & AudioContext whenever returning to tab or tapping anywhere
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
        if (micActive) audio.ensureMicrophoneAlive();
        if (isPlaying || micActive) requestScreenWakeLock();
    }
});

window.addEventListener('pageshow', () => {
    if (micActive) audio.ensureMicrophoneAlive();
});

document.addEventListener('pointerdown', (e) => {
    // Don't interfere with the mic button's own toggle handler
    if (e.target && e.target.closest && e.target.closest('#micBtn')) return;
    if (autoMicPendingGesture && !micActive) {
        autoMicPendingGesture = false;
        audio.startMicrophone(handleMicPitch, handleMicStateChange).catch(() => {});
        return;
    }
    if (micActive) {
        audio.ensureMicrophoneAlive();
    }
}, { passive: true });

leftHandToggleBtn.addEventListener('click', () => {
    includeLeftHand = !includeLeftHand;
    leftHandToggleBtn.textContent = includeLeftHand ? '🎹 Left Hand: ON' : '🎹 Left Hand: OFF';
    leftHandToggleBtn.classList.toggle('lh-on', includeLeftHand);
    buildKeyboard();
    updateKeyboardHighlight();
});

beatToggleBtn.addEventListener('click', () => {
    audio.ensureAudioContext();
    beatClickEnabled = !beatClickEnabled;
    beatToggleBtn.textContent = beatClickEnabled ? '🥁 Beat: ON' : '🥁 Beat: OFF';
    beatToggleBtn.classList.toggle('beat-on', beatClickEnabled);
    syncWaitPulse();
});

if (settingsBtn && settingsModal) {
    settingsBtn.addEventListener('click', () => {
        updateAdaptiveTempoStatusUI();
        renderDisableNotesUI();
        settingsModal.classList.remove('hidden');
    });
    settingsModal.addEventListener('click', (e) => {
        if (e.target === settingsModal) settingsModal.classList.add('hidden');
    });
}
if (settingsCloseBtn && settingsModal) {
    settingsCloseBtn.addEventListener('click', () => {
        settingsModal.classList.add('hidden');
    });
}
if (enableAllNotesBtn) {
    enableAllNotesBtn.addEventListener('click', () => {
        disabledNotes.clear();
        saveDisabledNotes(disabledNotes);
        renderDisableNotesUI();
        buildKeyboard();
        resetSection(currentSectionKey, false);
        showToast('All notes enabled!', 'good');
    });
}
if (resetAdaptiveBtn) {
    resetAdaptiveBtn.addEventListener('click', () => {
        adaptiveState = defaultAdaptiveTempoState();
        saveAdaptiveTempoState(adaptiveState);
        applyTempoPercent(adaptiveState.tempoPercent);
        updateAdaptiveTempoStatusUI();
        showToast('Adaptive BPM reset to 100%', 'good');
    });
}

playPauseBtn.addEventListener('click', () => {
    stopDemo();
    if (currentIndex >= notes.length) {
        resetSection(currentSectionKey, true);
        return;
    }
    if (mode === 'song' || mode === 'church') {
        setPlayingState(!isPlaying);
        return;
    }
    if (mode === 'tempo' && waitingForFirstNote && currentIndex === 0) {
        if (tempoWithSong) {
            if (backingTrack.el.paused) {
                backingTrack.setPlaybackRate(tempoPercent / 100);
                backingTrack.play();
                playPauseBtn.textContent = '⏸ Pause';
            } else {
                backingTrack.pause();
                playPauseBtn.textContent = '▶ Play';
            }
            updateSongStatusUI();
            return;
        }
        waitingForFirstNote = false;
        const firstBeat = notes[0] ? notes[0].startBeat : 0;
        playheadBeat = firstBeat - 2.0;
        lastClickedBeatInt = Math.floor(playheadBeat) - 1;
        setPlayingState(true);
        return;
    }
    setPlayingState(!isPlaying);
});

sectionSelect.addEventListener('change', (e) => resetSection(e.target.value, false));
restartBtn.addEventListener('click', () => resetSection(currentSectionKey, mode === 'wait' || (mode === 'tempo' && tempoWithSong)));
demoBtn.addEventListener('click', startDemo);

function updateModeButtons() {
    modeTempoBtn.classList.toggle('active', mode === 'tempo');
    if (modeSongBtn) modeSongBtn.classList.toggle('active', mode === 'song');
    modeWaitBtn.classList.toggle('active', mode === 'wait');
    if (churchSyncBtn) {
        const isChurch = mode === 'church';
        churchSyncBtn.classList.toggle('active', isChurch);
        churchSyncBtn.textContent = isChurch ? '⛪ Church Sync: ON' : '⛪ Sync to Church';
    }
    updateTempoSongButtonUI();
}

function restoreBeatClickAfterExternalMode() {
    if (preExternalBeatClickEnabled !== null) {
        beatClickEnabled = preExternalBeatClickEnabled;
        preExternalBeatClickEnabled = null;
        beatToggleBtn.textContent = beatClickEnabled ? '🥁 Beat: ON' : '🥁 Beat: OFF';
        beatToggleBtn.classList.toggle('beat-on', beatClickEnabled);
    }
}

function muteBeatClickForExternalMode() {
    if (preExternalBeatClickEnabled === null) {
        preExternalBeatClickEnabled = beatClickEnabled;
    }
    beatClickEnabled = false;
    beatToggleBtn.textContent = '🥁 Beat: OFF';
    beatToggleBtn.classList.remove('beat-on');
}

function switchMode(nextMode) {
    if (mode === nextMode) return;
    const prevMode = mode;
    const wasTempoWithSong = prevMode === 'tempo' && tempoWithSong;

    if (wasTempoWithSong && nextMode !== 'tempo') {
        tempoWithSong = false;
        tempoSongPhaseOffsetBeats = 0;
        if (nextMode !== 'song') {
            backingTrack.pause();
            if (songStatusPill) songStatusPill.classList.add('hidden');
        }
        if (nextMode !== 'song' && nextMode !== 'church') {
            restoreBeatClickAfterExternalMode();
        }
    }

    if (prevMode === 'song' && nextMode !== 'song') {
        backingTrack.pause();
        if (songStatusPill) songStatusPill.classList.add('hidden');
        if (nextMode !== 'church') restoreBeatClickAfterExternalMode();
    }

    if (prevMode === 'church' && nextMode !== 'church') {
        churchSync.stop();
        audio.setAudioFrameCallback(null);
        if (churchSyncBar) churchSyncBar.classList.add('hidden');
        if (nextMode !== 'song') restoreBeatClickAfterExternalMode();
    }

    if (nextMode === 'song') {
        audio.ensureAudioContext();
        muteBeatClickForExternalMode();
        if (songStatusPill) songStatusPill.classList.remove('hidden');
        mode = 'song';
        updateModeButtons();
        backingTrack.prepare();
        backingTrack.setPlaybackRate(tempoPercent / 100);
        resetSection(currentSectionKey, false);
        showToast('🎵 Play with Song ready — tap ▶ Play! (Headphones work best with Mic)', 'good');
        return;
    }

    if (nextMode === 'church') {
        stopDemo();
        backingTrack.pause();
        muteBeatClickForExternalMode();
        if (churchSyncBar) churchSyncBar.classList.remove('hidden');
        mode = 'church';
        updateModeButtons();
        audio.setAudioFrameCallback((frame) => churchSync.processFrame(frame));
        resetSection(currentSectionKey, false);
        if (!micActive) {
            autoMicPendingGesture = false;
            audio.startMicrophone(handleMicPitch, handleMicStateChange).catch(() => {
                showToast('Allow microphone access to sync with church audio', 'try');
            });
        }
        showToast('⛪ Sync to Church armed — listening for band!', 'good');
        return;
    }

    mode = nextMode;
    updateModeButtons();
    if (prevMode === 'song' || prevMode === 'church' || (wasTempoWithSong && nextMode === 'wait')) {
        resetSection(currentSectionKey, nextMode === 'wait');
        return;
    }
    if (nextMode === 'wait') {
        waitingForFirstNote = false;
        setPlayingState(true);
    } else if (nextMode === 'tempo') {
        audio.ensureAudioContext();
        stopWaitPulse();
        if (currentIndex === 0) {
            waitingForFirstNote = true;
            const firstBeat = notes[0] ? notes[0].startBeat : 0;
            playheadBeat = firstBeat;
            lastClickedBeatInt = Math.floor(firstBeat);
            setPlayingState(false);
        } else if (notes[currentIndex]) {
            waitingForFirstNote = false;
            playheadBeat = notes[currentIndex].startBeat - 2.0;
            lastClickedBeatInt = Math.floor(playheadBeat) - 1;
            setPlayingState(true);
        }
    }
}

modeWaitBtn.addEventListener('click', () => switchMode('wait'));
modeTempoBtn.addEventListener('click', () => switchMode('tempo'));
if (modeSongBtn) modeSongBtn.addEventListener('click', () => switchMode('song'));

if (tempoPlaySongBtn) {
    tempoPlaySongBtn.addEventListener('click', () => {
        if (mode !== 'tempo') return;
        if (!tempoWithSong) {
            stopDemo();
            audio.ensureAudioContext();
            muteBeatClickForExternalMode();
            tempoWithSong = true;
            if (songStatusPill) songStatusPill.classList.remove('hidden');
            updateTempoSongButtonUI();
            backingTrack.prepare();
            resetSection(currentSectionKey, true);
            const target = notes[0];
            const lbl = target && KEY_MAP[target.note] ? KEY_MAP[target.note].label : 'D';
            const lyr = target ? target.lyric : 'Come,';
            showToast(`🥁 Listen for "${lyr}" then play ${lbl} to start!`, 'good');
        } else {
            tempoWithSong = false;
            tempoSongPhaseOffsetBeats = 0;
            backingTrack.pause();
            if (songStatusPill) songStatusPill.classList.add('hidden');
            restoreBeatClickAfterExternalMode();
            updateTempoSongButtonUI();
            resetSection(currentSectionKey, false);
            showToast('Switched back to silent Tempo mode', 'good');
        }
    });
}

function jumpChurchToVerse(verseBeat, label) {
    if (mode !== 'church') return;
    if (currentSectionKey !== 'full') {
        currentSectionKey = 'full';
        sectionSelect.value = 'full';
        notes = prepareSectionNotes('full');
    }
    let idx = notes.findIndex((n) => n.startBeat >= verseBeat - 0.05);
    if (idx < 0) idx = 0;
    currentIndex = idx;
    hits = 0;
    streak = 0;
    bestStreak = 0;
    churchFinishTriggered = false;
    playheadBeat = verseBeat;
    lastClickedBeatInt = Math.floor(verseBeat) - 1;
    churchSync.jumpToBeat(verseBeat);
    isPlaying = true;
    playPauseBtn.textContent = '⏸ Pause';
    updateKeyboardHighlight();
    updateHud();
    updateChurchStatusUI();
    showToast(`⛪ Synced to ${label}!`, 'good');
}

if (churchSyncBtn) {
    churchSyncBtn.addEventListener('click', () => switchMode(mode === 'church' ? 'tempo' : 'church'));
}
if (churchExitBtn) {
    churchExitBtn.addEventListener('click', () => switchMode('tempo'));
}
if (churchReArmBtn) {
    churchReArmBtn.addEventListener('click', () => resetSection(currentSectionKey, false));
}
if (churchJumpV1Btn) {
    churchJumpV1Btn.addEventListener('click', () => jumpChurchToVerse(16, 'Verse 1'));
}
if (churchJumpV2Btn) {
    churchJumpV2Btn.addEventListener('click', () => jumpChurchToVerse(120, 'Verse 2'));
}
if (churchJumpV3Btn) {
    churchJumpV3Btn.addEventListener('click', () => jumpChurchToVerse(224, 'Verse 3'));
}
if (churchTapBeatBtn) {
    churchTapBeatBtn.addEventListener('click', () => {
        if (mode !== 'church') return;
        churchSync.tapTempo();
        playheadBeat = churchSync.getSmoothBeat();
        isPlaying = churchSync.state === 'locked';
        playPauseBtn.textContent = isPlaying ? '⏸ Pause' : '▶ Play';
        updateChurchStatusUI();
    });
}
if (churchNudgeBackBtn) {
    churchNudgeBackBtn.addEventListener('click', () => {
        churchSync.nudgeBeats(-0.25);
        playheadBeat = churchSync.getSmoothBeat();
        showToast('Sync nudged -¼ beat', 'good');
    });
}
if (churchNudgeFwdBtn) {
    churchNudgeFwdBtn.addEventListener('click', () => {
        churchSync.nudgeBeats(0.25);
        playheadBeat = churchSync.getSmoothBeat();
        showToast('Sync nudged +¼ beat', 'good');
    });
}

if (songVolumeSlider) {
    songVolumeSlider.addEventListener('input', (e) => {
        const pct = Number(e.target.value) || 85;
        backingTrack.setVolume(pct / 100);
        if (songVolumeVal) songVolumeVal.textContent = String(pct);
    });
}

function nudgeSyncOffset(deltaMs) {
    backingTrack.setSyncOffsetMs(backingTrack.syncOffsetMs + deltaMs);
    syncSongSettingsUI();
    showToast(`Song sync: ${backingTrack.syncOffsetMs > 0 ? '+' : ''}${backingTrack.syncOffsetMs}ms`, 'good');
}

if (syncEarlierBtn) syncEarlierBtn.addEventListener('click', () => nudgeSyncOffset(-25));
if (syncLaterBtn) syncLaterBtn.addEventListener('click', () => nudgeSyncOffset(25));
if (syncResetBtn) {
    syncResetBtn.addEventListener('click', () => {
        backingTrack.setSyncOffsetMs(0);
        syncSongSettingsUI();
        showToast('Song sync reset to 0ms', 'good');
    });
}

if (localSongFileInput) {
    localSongFileInput.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const result = await backingTrack.loadLocalFile(file);
        syncSongSettingsUI();
        updatePwaStatusUI();
        if (mode === 'song') {
            resetSection(currentSectionKey, false);
        }
        showToast(
            result && result.savedOffline
                ? `Saved ${file.name} offline on this device!`
                : `Loaded ${file.name}`,
            'good'
        );
        localSongFileInput.value = '';
    });
}

if (resetSongUrlBtn) {
    resetSongUrlBtn.addEventListener('click', async () => {
        await backingTrack.resetToDefaultUrl();
        syncSongSettingsUI();
        updatePwaStatusUI();
        if (mode === 'song') {
            resetSection(currentSectionKey, false);
        }
        showToast('Restored built-in MP3 stream', 'good');
    });
}

if (downloadSongOfflineBtn) {
    downloadSongOfflineBtn.addEventListener('click', () => ensureDefaultSongDownloaded(true));
}

if (pwaUpdateBtn) {
    pwaUpdateBtn.addEventListener('click', async () => {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            showToast('Offline — connect to Wi-Fi to update', 'try');
            return;
        }
        if (!swRegistration) {
            await registerPianoServiceWorker();
            showToast('Offline app cache refreshed!', 'good');
            return;
        }
        try {
            const prevWorker = swRegistration.active;
            await swRegistration.update();
            const waitingOrInstalling = swRegistration.waiting || swRegistration.installing;
            if (waitingOrInstalling) {
                if (waitingOrInstalling === swRegistration.waiting) {
                    waitingOrInstalling.postMessage({ type: 'SKIP_WAITING' });
                }
                showToast('Updating offline app...', 'good');
                waitingOrInstalling.addEventListener('statechange', () => {
                    if (waitingOrInstalling.state === 'activated' && prevWorker !== waitingOrInstalling) {
                        window.location.reload();
                    }
                });
            } else {
                showToast('Checked for latest app update!', 'good');
            }
        } catch (e) {
            showToast('Could not check for update', 'try');
        }
    });
}

tempoSlider.addEventListener('input', (e) => {
    applyTempoPercent(Number(e.target.value));
    adaptiveState.tempoPercent = tempoPercent;
    adaptiveState.consecutivePerfectPasses = 0;
    saveAdaptiveTempoState(adaptiveState);
    updateAdaptiveTempoStatusUI();
});

if (micGainSelect) {
    audio.setSensitivity(Number(micGainSelect.value) || 2.4);
    micGainSelect.addEventListener('change', (e) => {
        audio.setSensitivity(Number(e.target.value) || 2.4);
    });
}

if (timingMarginSelect) {
    timingMarginKey = timingMarginSelect.value || 'tight';
    timingMarginSelect.addEventListener('change', (e) => {
        timingMarginKey = e.target.value || 'tight';
    });
}

if (audioModeSelect) {
    audioModeSelect.addEventListener('change', async (e) => {
        const nextMode = e.target.value || 'piano_filter';
        await audio.setInputMode(nextMode);
        const cfg = INPUT_MODES[nextMode];
        if (micGainSelect && cfg) {
            if (nextMode === 'line_in') micGainSelect.value = '1.3';
            else if (nextMode === 'church_noisy') micGainSelect.value = '4.5';
            else micGainSelect.value = '2.4';
            audio.setSensitivity(cfg.defaultGain);
        }
        if (nextMode === 'line_in') {
            const midiStatus = await audio.connectMidi(handleMidiNoteOn, handleMidiStatus);
            if (!midiStatus.supported || midiStatus.devices.length === 0) {
                showToast('Line-In mode active (cable or MIDI)', 'good');
            } else {
                showToast(`MIDI connected: ${midiStatus.devices[0]}`, 'good');
            }
        } else if (nextMode === 'church_noisy') {
            showToast('Church / Noisy filter active (AGC off)', 'good');
        } else {
            showToast('Piano Only filter active', 'good');
        }
    });
}

if (calibrateNoiseBtn) {
    calibrateNoiseBtn.addEventListener('click', async () => {
        try {
            if (!micActive) {
                micStatusText.textContent = 'Starting mic for calibration...';
                await audio.startMicrophone(handleMicPitch, handleMicStateChange);
            }
            calibrateNoiseBtn.disabled = true;
            calibrateNoiseBtn.textContent = '⏳ Quiet...';
            const res = await audio.calibrateRoomNoise(2500, (pct) => {
                const remain = Math.max(0.1, 2.5 * (1 - pct)).toFixed(1);
                micStatusText.textContent = `Measuring room noise... keep quiet (${remain}s)`;
            });
            showToast(`Room gate calibrated (${Math.round(res.noiseFloorBandDb)} dB)`, 'good');
            micStatusText.textContent = `Room calibrated! Gate @ ${(res.noiseFloorRms * 2).toFixed(3)} RMS`;
        } catch (err) {
            showToast(err.message || 'Calibration failed', 'try');
            micStatusText.textContent = `Calibration error: ${err.message}`;
        } finally {
            calibrateNoiseBtn.disabled = false;
            calibrateNoiseBtn.textContent = '🎛️ Calibrate';
        }
    });
}

octaveFlexCheck.addEventListener('change', (e) => { octaveFlex = e.target.checked; });
showFingersCheck.addEventListener('change', (e) => {
    showFingers = e.target.checked;
    updateKeyboardHighlight();
});

modalReplayBtn.addEventListener('click', () => resetSection(currentSectionKey, true));
modalNextBtn.addEventListener('click', () => {
    const order = ['full', 'v1', 'v2', 'v3'];
    const nextIdx = order.indexOf(currentSectionKey) + 1;
    if (nextIdx < order.length) {
        resetSection(order[nextIdx], true);
    }
});

window.addEventListener('resize', resizeCanvas);

// --- Init ---
beatToggleBtn.classList.add('beat-on');
applyTempoPercent(adaptiveState.tempoPercent);
syncSongSettingsUI();
updatePwaStatusUI();
updateTempoSongButtonUI();
updateAdaptiveTempoStatusUI();
renderDisableNotesUI();
buildKeyboard();
resizeCanvas();
resetSection('full');
registerPianoServiceWorker();
backingTrack.restoreSavedLocalTrack().then((res) => {
    syncSongSettingsUI();
    updatePwaStatusUI();
    if (!res || !res.restored) {
        ensureDefaultSongDownloaded(false);
    }
}).catch(() => {});
audio.connectMidi(handleMidiNoteOn, handleMidiStatus).catch(() => {});
autoEnableMicOnLoad();
requestAnimationFrame(renderStaff);
