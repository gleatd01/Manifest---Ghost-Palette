import {
    KEYBOARD_KEYS,
    RH_KEYS,
    KEY_MAP,
    DIFFICULTY_LEVELS,
    computeSongDifficulty,
    getDifficultyOrderedSongs,
    enrichSongNotes,
    fetchBuiltInCatalog,
    loadBuiltInSongData,
    precacheAllBuiltInXml,
    getAllLocalUserSongs,
    saveLocalUserSong,
    deleteLocalUserSong
} from './song-store.js';
import {
    KEY_SIGNATURES,
    applyKeySignatureToRawNotes,
    parseMusicXmlText,
    importSheetMusicClientSide
} from './omr-engine.js';
import { PianoAudioEngine, INPUT_MODES } from './audio-engine.js';

const audio = new PianoAudioEngine();
const LOCAL_VISION_KEY_STORAGE = 'pianoteacher_local_gemini_key';
const PROGRESS_STORAGE_KEY = 'pianoteacher_song_progress_v1';
const ADAPTIVE_STORAGE_KEY = 'pianoteacher_adaptive_tempo_v1';
const DISABLED_NOTES_STORAGE_KEY = 'pianoteacher_disabled_notes_v1';

// --- Per-Song Adaptive BPM State Machine ---
function defaultAdaptiveEntry() {
    return {
        tempoPercent: 100,
        consecutivePerfectPasses: 0,
        protectedAfterIncrease: false,
        failedSinceIncrease: 0
    };
}

function loadAllAdaptiveTempo() {
    try {
        const raw = localStorage.getItem(ADAPTIVE_STORAGE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (e) {
        return {};
    }
}

function saveAllAdaptiveTempo(map) {
    try {
        localStorage.setItem(ADAPTIVE_STORAGE_KEY, JSON.stringify(map));
    } catch (e) {}
}

let adaptiveTempoMap = loadAllAdaptiveTempo();

function getAdaptiveEntry(songId) {
    const raw = adaptiveTempoMap[songId];
    if (!raw || typeof raw !== 'object') return defaultAdaptiveEntry();
    return {
        tempoPercent: Math.max(40, Math.min(115, Number(raw.tempoPercent) || 100)),
        consecutivePerfectPasses: Math.max(0, Number(raw.consecutivePerfectPasses) || 0),
        protectedAfterIncrease: Boolean(raw.protectedAfterIncrease),
        failedSinceIncrease: Math.max(0, Number(raw.failedSinceIncrease) || 0)
    };
}

function setAdaptiveEntry(songId, entry) {
    adaptiveTempoMap = { ...adaptiveTempoMap, [songId]: entry };
    saveAllAdaptiveTempo(adaptiveTempoMap);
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

// --- Per-Song Disabled Notes (Simplify Song) ---
function loadAllDisabledNotes() {
    try {
        const raw = localStorage.getItem(DISABLED_NOTES_STORAGE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (e) {
        return {};
    }
}

function saveAllDisabledNotes(map) {
    try {
        localStorage.setItem(DISABLED_NOTES_STORAGE_KEY, JSON.stringify(map));
    } catch (e) {}
}

let disabledNotesMap = loadAllDisabledNotes();
let disabledNotes = new Set();
let songMelodyNotes = [];

function getSongUniqueNotes(song) {
    if (!song || !Array.isArray(song.notes)) return [];
    return Array.from(new Set(song.notes.map((n) => n.note)))
        .sort((a, b) => (KEY_MAP[a]?.midi || 0) - (KEY_MAP[b]?.midi || 0));
}

function syncDisabledNotesForSong(song) {
    songMelodyNotes = getSongUniqueNotes(song);
    const saved = Array.isArray(disabledNotesMap[song?.id]) ? disabledNotesMap[song.id] : [];
    const valid = saved.filter((n) => songMelodyNotes.includes(n));
    disabledNotes = valid.length >= songMelodyNotes.length ? new Set() : new Set(valid);
}

function persistDisabledNotesForSong(songId, noteSet) {
    disabledNotesMap = { ...disabledNotesMap, [songId]: Array.from(noteSet) };
    saveAllDisabledNotes(disabledNotesMap);
}

function loadSongProgress() {
    try {
        const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (e) {
        return {};
    }
}

function saveSongProgress(map) {
    try {
        localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(map));
    } catch (e) {}
}

let songProgress = loadSongProgress();
let orderedBuiltInSongs = [];
let orderedLocalSongs = [];
let loadSongReqId = 0;

function recordSongCompletion(songId, accuracyPct) {
    const earnedStars = accuracyPct >= 95 ? 3 : accuracyPct >= 80 ? 2 : accuracyPct >= 50 ? 1 : 0;
    const prev = songProgress[songId] || {
        bestAccuracy: 0,
        bestStars: 0,
        passed: false,
        completions: 0,
        lastPlayedAt: 0
    };
    const passed = prev.passed || accuracyPct >= 80;
    const next = {
        bestAccuracy: Math.max(prev.bestAccuracy || 0, accuracyPct),
        bestStars: Math.max(prev.bestStars || 0, earnedStars),
        passed,
        completions: (prev.completions || 0) + 1,
        lastPlayedAt: Date.now()
    };
    songProgress = { ...songProgress, [songId]: next };
    saveSongProgress(songProgress);
    return { earnedStars, passed, newlyPassed: !prev.passed && passed };
}

function getNextRecommendedSong() {
    return (
        orderedBuiltInSongs.find((s) => !songProgress[s.id]?.passed) ||
        orderedBuiltInSongs[0] ||
        orderedLocalSongs[0] ||
        null
    );
}

function getNextSongInOrder(currentSong) {
    if (!currentSong) return null;
    if (currentSong.isBuiltIn) {
        const idx = orderedBuiltInSongs.findIndex((s) => s.id === currentSong.id);
        if (idx >= 0 && idx + 1 < orderedBuiltInSongs.length) {
            return orderedBuiltInSongs[idx + 1];
        }
        return null;
    }
    const localIdx = orderedLocalSongs.findIndex((s) => s.id === currentSong.id);
    if (localIdx >= 0 && localIdx + 1 < orderedLocalSongs.length) {
        return orderedLocalSongs[localIdx + 1];
    }
    return null;
}

function getShortSongTitle(title) {
    const noParen = String(title || '').split('(')[0].split('—')[0].trim();
    return noParen.length > 22 ? `${noParen.slice(0, 21)}…` : noParen;
}

function formatStars(count) {
    const filled = Math.max(0, Math.min(3, count || 0));
    return `${'⭐'.repeat(filled)}${'☆'.repeat(3 - filled)}`;
}

// --- App State ---
let allSongs = [];
let activeSong = null;
let notes = [];
let currentIndex = 0;

let mode = 'tempo';
let isPlaying = false;
let waitingForFirstNote = true;
let includeLeftHand = false;
let tempoPercent = 100;
let beatClickEnabled = true;
let octaveFlex = true;
let showFingers = true;

let streak = 0;
let bestStreak = 0;
let hits = 0;
let isDemoPlaying = false;
let demoTimeout = null;

// Beat timeline state
let playheadBeat = -2.0;
let lastFrameTime = performance.now();
let lastClickedBeatInt = -999;
let waitPulseTimer = null;
let waitPulseBeat = 0;
let particles = [];

// Cached canvas dimensions (prevents 60fps getBoundingClientRect layout thrashing)
let canvasCssWidth = 800;
let canvasCssHeight = 240;

// Timing margin-of-error presets around the blue vertical playhead line (in beats)
const TIMING_MARGINS = {
    tight:   { early: 0.22, late: 0.28 },
    normal:  { early: 0.35, late: 0.40 },
    relaxed: { early: 0.50, late: 0.55 }
};
let timingMarginKey = 'tight';
let lastTooEarlyToastTime = 0;
let lastFilterStatusTime = 0;

// Offline PWA state
let swRegistration = null;
let isSwCachedReady = false;
let isOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;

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

function getBeatsPerMeasure() {
    return activeSong?.beatsPerMeasure || 4;
}

function updateBeatDotsVisibility() {
    const bpmCount = getBeatsPerMeasure();
    beatDotEls.forEach((el, i) => el.classList.toggle('hidden', i >= bpmCount));
}

// Mic & Wake Lock state
let micActive = false;
let autoMicPendingGesture = false;
let wakeLockSentinel = null;
let lastMatchedTime = 0;
let lastMatchedPitchClass = null;
let silentFramesSinceHit = 0;
let lastWrongNote = null;
let wrongFlashTimer = null;

// Upload / Draft Editor state
let currentDraft = null;
let isAuditioningDraft = false;
let auditionTimer = null;

// --- DOM References ---
const canvas = document.getElementById('staffCanvas');
const ctx = canvas.getContext('2d');
const keyboardEl = document.getElementById('pianoKeyboard');
const songTitleHeading = document.getElementById('songTitleHeading');
const songMetaSubtitle = document.getElementById('songMetaSubtitle');
const songSelect = document.getElementById('songSelect');
const learningPathBtn = document.getElementById('learningPathBtn');
const uploadSheetBtn = document.getElementById('uploadSheetBtn');
const editSongBtn = document.getElementById('editSongBtn');
const modeWaitBtn = document.getElementById('modeWaitBtn');
const modeTempoBtn = document.getElementById('modeTempoBtn');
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
const audioModeSelect = document.getElementById('audioModeSelect');
const calibrateNoiseBtn = document.getElementById('calibrateNoiseBtn');
const pwaOfflineStatus = document.getElementById('pwaOfflineStatus');
const pwaCacheSongsBtn = document.getElementById('pwaCacheSongsBtn');
const pwaUpdateBtn = document.getElementById('pwaUpdateBtn');
const micBtn = document.getElementById('micBtn');
const micDot = document.getElementById('micDot');
const micStatusText = document.getElementById('micStatusText');
const micMeterFill = document.getElementById('micMeterFill');
const micGainSelect = document.getElementById('micGainSelect');
const timingMarginSelect = document.getElementById('timingMarginSelect');
const octaveFlexCheck = document.getElementById('octaveFlexCheck');
const showFingersCheck = document.getElementById('showFingersCheck');
const backupLibBtn = document.getElementById('backupLibBtn');
const restoreLibInput = document.getElementById('restoreLibInput');
const streakVal = document.getElementById('streakVal');
const progressVal = document.getElementById('progressVal');
const progressBarFill = document.getElementById('progressBarFill');
const calloutNote = document.getElementById('calloutNote');
const calloutLyric = document.getElementById('calloutLyric');
const calloutHint = document.getElementById('calloutHint');
const feedbackToast = document.getElementById('feedbackToast');

// Upload Modal DOM
const uploadModal = document.getElementById('uploadModal');
const closeUploadModalBtn = document.getElementById('closeUploadModalBtn');
const dropzoneLabel = document.getElementById('dropzoneLabel');
const keySigSelect = document.getElementById('keySigSelect');
const sheetFileInput = document.getElementById('sheetFileInput');
const enableOcrCheck = document.getElementById('enableOcrCheck');
const clientVisionKeyInput = document.getElementById('clientVisionKeyInput');
const scanProgressWrap = document.getElementById('scanProgressWrap');
const scanProgressText = document.getElementById('scanProgressText');
const scanProgressFill = document.getElementById('scanProgressFill');
const draftEditorSection = document.getElementById('draftEditorSection');
const draftTitleInput = document.getElementById('draftTitleInput');
const draftBpmInput = document.getElementById('draftBpmInput');
const auditionDraftBtn = document.getElementById('auditionDraftBtn');
const addDraftNoteBtn = document.getElementById('addDraftNoteBtn');
const deleteSongBtn = document.getElementById('deleteSongBtn');
const saveDraftBtn = document.getElementById('saveDraftBtn');
const draftNotesGrid = document.getElementById('draftNotesGrid');

// Learning Path Modal DOM
const pathModal = document.getElementById('pathModal');
const closePathModalBtn = document.getElementById('closePathModalBtn');
const pathProgressText = document.getElementById('pathProgressText');
const pathProgressFill = document.getElementById('pathProgressFill');
const pathLevelsContainer = document.getElementById('pathLevelsContainer');

// Celebration Modal DOM
const celebrationModal = document.getElementById('celebrationModal');
const modalStars = document.getElementById('modalStars');
const modalTitle = document.getElementById('modalTitle');
const modalSummary = document.getElementById('modalSummary');
const modalPassNote = document.getElementById('modalPassNote');
const modalTempoNote = document.getElementById('modalTempoNote');
const modalReplayBtn = document.getElementById('modalReplayBtn');
const modalNextSongBtn = document.getElementById('modalNextSongBtn');
const modalCloseBtn = document.getElementById('modalCloseBtn');
let pendingNextSong = null;

const FINGER_NAMES = {
    1: 'Finger 1 (Thumb)',
    2: 'Finger 2 (Index)',
    3: 'Finger 3 (Middle)',
    4: 'Finger 4 (Ring)',
    5: 'Finger 5 (Pinky)'
};

function getEffectiveBpm() {
    const baseBpm = activeSong?.bpm || 100;
    return Math.max(30, Math.round((baseBpm * tempoPercent) / 100));
}

// --- Wake Lock & Mic Health ---
async function requestScreenWakeLock() {
    if (!('wakeLock' in navigator)) return;
    try {
        if (!wakeLockSentinel) {
            wakeLockSentinel = await navigator.wakeLock.request('screen');
            wakeLockSentinel.addEventListener('release', () => { wakeLockSentinel = null; });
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

// --- Song Library Management (IndexedDB + Difficulty-Ordered Public Domain Curriculum) ---
function updatePathButtonLabel() {
    if (!learningPathBtn) return;
    const passedCount = orderedBuiltInSongs.filter((s) => songProgress[s.id]?.passed).length;
    learningPathBtn.textContent = `🎓 Path (${passedCount}/${orderedBuiltInSongs.length})`;
}

function populateSongSelect() {
    const recommended = getNextRecommendedSong();
    songSelect.innerHTML = '';

    DIFFICULTY_LEVELS.forEach((lvl) => {
        const list = orderedBuiltInSongs.filter((s) => s.difficultyLevel === lvl.level);
        if (list.length === 0) return;
        const group = document.createElement('optgroup');
        group.label = `${lvl.badge} ${lvl.label}`;
        list.forEach((s) => {
            const prog = songProgress[s.id];
            const isRec = recommended && recommended.id === s.id && !prog?.passed;
            const prefix = prog?.passed
                ? `✅ ${'⭐'.repeat(prog.bestStars || 2)} `
                : isRec
                    ? '▶ '
                    : '';
            const opt = document.createElement('option');
            opt.value = s.id;
            opt.textContent = `${prefix}#${s.difficultyOrder} ${s.title}`;
            group.appendChild(opt);
        });
        songSelect.appendChild(group);
    });

    if (orderedLocalSongs.length > 0) {
        const localGroup = document.createElement('optgroup');
        localGroup.label = `📚 My Local Cached Songs (${orderedLocalSongs.length}, easiest → hardest)`;
        orderedLocalSongs.forEach((s) => {
            const diff = computeSongDifficulty(s);
            const prog = songProgress[s.id];
            const prefix = prog?.passed ? '✅ ' : '';
            const opt = document.createElement('option');
            opt.value = s.id;
            opt.textContent = `${prefix}[${diff.badge}] ${s.title}`;
            localGroup.appendChild(opt);
        });
        songSelect.appendChild(localGroup);
    }

    if (activeSong && allSongs.some((s) => s.id === activeSong.id)) {
        songSelect.value = activeSong.id;
    }
    updatePathButtonLabel();
}

function renderLearningPathModal() {
    if (!pathLevelsContainer) return;
    const total = orderedBuiltInSongs.length;
    const passedCount = orderedBuiltInSongs.filter((s) => songProgress[s.id]?.passed).length;
    const pct = total > 0 ? Math.round((passedCount / total) * 100) : 0;
    const recommended = getNextRecommendedSong();

    if (pathProgressText) {
        pathProgressText.textContent = `${passedCount} / ${total} songs passed (${pct}%) • Score 80%+ to check off each song`;
    }
    if (pathProgressFill) {
        pathProgressFill.style.width = `${pct}%`;
    }

    pathLevelsContainer.innerHTML = '';

    DIFFICULTY_LEVELS.forEach((lvl) => {
        const list = orderedBuiltInSongs.filter((s) => s.difficultyLevel === lvl.level);
        if (list.length === 0) return;

        const section = document.createElement('section');
        section.className = 'path-level-section';

        const lvlPassed = list.filter((s) => songProgress[s.id]?.passed).length;
        const head = document.createElement('div');
        head.className = 'path-level-head';
        head.innerHTML = `<div class="path-level-title">${lvl.badge} ${lvl.label} (${lvlPassed}/${list.length})</div><div class="path-level-desc">${lvl.description}</div>`;
        section.appendChild(head);

        const grid = document.createElement('div');
        grid.className = 'path-song-grid';

        list.forEach((s) => {
            const prog = songProgress[s.id];
            const isNextUp = recommended && recommended.id === s.id && !prog?.passed;
            const isActive = activeSong && activeSong.id === s.id;
            const card = document.createElement('button');
            card.type = 'button';
            card.className = `path-song-card${prog?.passed ? ' is-passed' : ''}${isNextUp ? ' is-next-up' : ''}${isActive ? ' is-active' : ''}`;

            const top = document.createElement('div');
            top.className = 'path-song-top';
            top.innerHTML = `<span class="path-step-badge">#${s.difficultyOrder}</span>${isNextUp ? '<span class="path-next-pill">Next Up</span>' : `<span class="path-song-stars">${formatStars(prog?.bestStars || 0)}</span>`}`;

            const title = document.createElement('div');
            title.className = 'path-song-title';
            title.textContent = s.title;

            const meta = document.createElement('div');
            meta.className = 'path-song-meta';
            const lhTag = s.hasLeftHand ? ' • 👐 2-Hand' : '';
            meta.textContent = `${s.key || 'C Major'} • ${s.beatsPerMeasure || 4}/4 • ${s.bpm || 96} BPM${lhTag}${prog?.bestAccuracy ? ` • Best ${prog.bestAccuracy}%` : ''}`;

            card.appendChild(top);
            card.appendChild(title);
            card.appendChild(meta);

            if (s.skillFocus || s.source) {
                const focus = document.createElement('div');
                focus.className = 'path-song-focus';
                focus.textContent = [s.skillFocus, s.source].filter(Boolean).join(' • ');
                card.appendChild(focus);
            }

            card.addEventListener('click', () => {
                pathModal.classList.add('hidden');
                loadSong(s, false);
                showToast(`Loaded #${s.difficultyOrder} ${getShortSongTitle(s.title)}`, 'good');
            });

            grid.appendChild(card);
        });

        section.appendChild(grid);
        pathLevelsContainer.appendChild(section);
    });

    if (orderedLocalSongs.length > 0) {
        const localSection = document.createElement('section');
        localSection.className = 'path-level-section';
        localSection.innerHTML = `<div class="path-level-head"><div class="path-level-title">📚 My Local Uploaded Songs (${orderedLocalSongs.length})</div><div class="path-level-desc">Auto-sorted easiest to hardest by pitch range, accidentals & leaps</div></div>`;

        const grid = document.createElement('div');
        grid.className = 'path-song-grid';
        orderedLocalSongs.forEach((s) => {
            const diff = computeSongDifficulty(s);
            const prog = songProgress[s.id];
            const card = document.createElement('button');
            card.type = 'button';
            card.className = `path-song-card${prog?.passed ? ' is-passed' : ''}${activeSong?.id === s.id ? ' is-active' : ''}`;
            card.innerHTML = `<div class="path-song-top"><span class="path-step-badge">${diff.badge}</span><span class="path-song-stars">${formatStars(prog?.bestStars || 0)}</span></div>`;

            const title = document.createElement('div');
            title.className = 'path-song-title';
            title.textContent = s.title;

            const meta = document.createElement('div');
            meta.className = 'path-song-meta';
            meta.textContent = `${s.key || 'C Major'} • ${s.beatsPerMeasure || 4}/4 • ${s.bpm || 96} BPM • Local Cache`;

            card.appendChild(title);
            card.appendChild(meta);
            card.addEventListener('click', () => {
                pathModal.classList.add('hidden');
                loadSong(s, false);
                showToast(`Loaded ${getShortSongTitle(s.title)}`, 'good');
            });
            grid.appendChild(card);
        });

        localSection.appendChild(grid);
        pathLevelsContainer.appendChild(localSection);
    }
}

async function refreshSongLibrary(selectSongId = null) {
    const [catalog, localSongs] = await Promise.all([
        fetchBuiltInCatalog(),
        getAllLocalUserSongs()
    ]);
    const ordered = getDifficultyOrderedSongs(catalog, localSongs);
    orderedBuiltInSongs = ordered.builtInOrdered;
    orderedLocalSongs = ordered.localOrdered;
    allSongs = [...orderedBuiltInSongs, ...orderedLocalSongs];

    if (allSongs.length === 0) {
        songTitleHeading.textContent = 'PianoTeacher Studio';
        songMetaSubtitle.textContent = 'No songs available yet — upload a MusicXML file locally or sync the Manifest DB in Admin.';
        populateSongSelect();
        return;
    }

    const recommended = getNextRecommendedSong();
    const targetId = selectSongId || recommended?.id || allSongs[0]?.id;
    const found = allSongs.find((s) => s.id === targetId) || allSongs[0];
    populateSongSelect();
    await loadSong(found, false);
}

function updateAdaptiveTempoStatusUI() {
    if (!adaptiveTempoStatus) return;
    const entry = getAdaptiveEntry(activeSong?.id);
    const parts = [`Current target: ${entry.tempoPercent}% BPM`];
    if (entry.tempoPercent < 100) {
        parts.push(`100% streak: ${entry.consecutivePerfectPasses}/2`);
    }
    if (entry.protectedAfterIncrease) {
        parts.push(`Fail shield: ${entry.failedSinceIncrease}/5 fails`);
    }
    adaptiveTempoStatus.textContent = `${parts.join(' • ')} — Default 100%; slows -10% on <90%, speeds +10% after 2× 100%`;
}

function applyTempoPercent(pct, persist = true) {
    tempoPercent = Math.max(40, Math.min(115, Number(pct) || 100));
    if (tempoSlider) tempoSlider.value = String(tempoPercent);
    if (tempoVal) tempoVal.textContent = String(tempoPercent);
    if (tempoBpmVal) tempoBpmVal.textContent = String(getEffectiveBpm());
    if (persist && activeSong?.id) {
        const cur = getAdaptiveEntry(activeSong.id);
        setAdaptiveEntry(activeSong.id, { ...cur, tempoPercent });
        updateAdaptiveTempoStatusUI();
    }
    syncWaitPulse();
}

function updatePwaStatusUI() {
    if (!pwaOfflineStatus) return;
    if (!isOnline) {
        pwaOfflineStatus.textContent = 'Offline mode active — running from local cache';
    } else if (isSwCachedReady) {
        pwaOfflineStatus.textContent = 'Ready offline • Cached on this device • Share → Add to Home Screen on iPad';
    } else {
        pwaOfflineStatus.textContent = 'Preparing offline app cache... • Share → Add to Home Screen on iPad';
    }
}

async function registerPianoTeacherSW() {
    if (!('serviceWorker' in navigator)) return;
    try {
        const reg = await navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' });
        swRegistration = reg;
        isSwCachedReady = Boolean(navigator.serviceWorker.controller || reg.active);
        if (reg.installing) {
            reg.installing.addEventListener('statechange', () => {
                if (reg.installing?.state === 'activated') {
                    isSwCachedReady = true;
                    updatePwaStatusUI();
                }
            });
        }
        reg.addEventListener('updatefound', () => {
            const next = reg.installing;
            if (!next) return;
            next.addEventListener('statechange', () => {
                if (next.state === 'activated') {
                    isSwCachedReady = true;
                    updatePwaStatusUI();
                }
            });
        });
        updatePwaStatusUI();
    } catch (e) {
        // Ignore on unsupported local dev origins
    }
}

function formatNoteDisplayLabel(noteName) {
    const info = KEY_MAP[noteName];
    const octave = noteName.replace(/[^0-9-]/g, '');
    return info ? `${info.label}${octave}` : noteName;
}

function buildNoteStaffSvg(noteName, isDisabled) {
    const info = KEY_MAP[noteName];
    const staffPos = info ? (info.staffPos ?? 0) : 0;
    const cy = Math.max(8, Math.min(48, 42 - staffPos * 3.5));
    const cx = 39;
    const stemUp = staffPos < 4;
    const noteColor = isDisabled ? '#64748b' : (info ? info.color : '#38bdf8');
    const stemX = stemUp ? cx + 5.2 : cx - 5.2;
    const stemY2 = stemUp ? Math.max(4, cy - 20) : Math.min(52, cy + 20);

    let ledgerLines = [];
    if (staffPos <= -2) {
        for (let p = -2; p >= staffPos; p -= 2) ledgerLines.push(p);
    } else if (staffPos >= 10) {
        for (let p = 10; p <= staffPos; p += 2) ledgerLines.push(p);
    }
    const ledgerSvg = ledgerLines
        .map(p => {
            const ly = Math.max(4, Math.min(52, 42 - p * 3.5));
            return `<line x1="${cx - 9}" y1="${ly}" x2="${cx + 9}" y2="${ly}" stroke="rgba(226,232,240,0.65)" stroke-width="1.4" />`;
        })
        .join('');
    const accidentalSvg = noteName.includes('#')
        ? `<text x="26" y="${cy + 4}" font-size="14" font-weight="800" fill="${isDisabled ? '#64748b' : '#eab308'}" font-family="system-ui, sans-serif">♯</text>`
        : '';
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
        ${ledgerSvg}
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
            const labels = songMelodyNotes.filter((n) => disabledNotes.has(n)).map(formatNoteDisplayLabel);
            const rawCount = activeSong?.notes?.length || 0;
            const skippedCount = (activeSong?.notes || []).filter((n) => disabledNotes.has(n.note)).length;
            disabledNotesSummary.textContent = `Skipping: ${labels.join(', ')} • ${skippedCount} hidden (${rawCount - skippedCount} left)`;
        }
    }
    if (enableAllNotesBtn) {
        enableAllNotesBtn.classList.toggle('hidden', disabledNotes.size === 0);
    }
}

function renderDisableNotesUI() {
    if (disableNotesGrid) {
        disableNotesGrid.innerHTML = '';
        songMelodyNotes.forEach((noteName) => {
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
    if (!activeSong) return;
    if (!disabledNotes.has(noteName)) {
        const remaining = (activeSong.notes || []).filter(
            (n) => n.note !== noteName && !disabledNotes.has(n.note)
        ).length;
        if (disabledNotes.size >= songMelodyNotes.length - 1 || remaining === 0) {
            showToast('Keep at least 1 note enabled!', 'try');
            return;
        }
        disabledNotes.add(noteName);
    } else {
        disabledNotes.delete(noteName);
    }
    persistDisabledNotesForSong(activeSong.id, disabledNotes);
    renderDisableNotesUI();
    buildKeyboard();
    loadSong(activeSong, false);
    const label = formatNoteDisplayLabel(noteName);
    showToast(
        disabledNotes.has(noteName)
            ? `Disabled ${label} (removed from song)`
            : `Re-enabled ${label}`,
        'good'
    );
}

function isAnyOverlayOpen() {
    return (
        (uploadModal && !uploadModal.classList.contains('hidden')) ||
        (settingsModal && !settingsModal.classList.contains('hidden')) ||
        (pathModal && !pathModal.classList.contains('hidden'))
    );
}

function beginFromFirstNoteIfWaiting(target, viaMic) {
    if (mode !== 'tempo' || !waitingForFirstNote || currentIndex !== 0 || !target) {
        return false;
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

function prepareTimelineNotes(rawNotes, pickupBeats = 0) {
    let cursorBeat = -(pickupBeats || 0);
    const positioned = rawNotes.map((item) => {
        cursorBeat += item.restBefore || 0;
        const entry = {
            ...item,
            startBeat: cursorBeat,
            endBeat: cursorBeat + item.beats,
            hit: false
        };
        cursorBeat += item.beats;
        return entry;
    });
    if (disabledNotes.size === 0) return positioned;
    const filtered = positioned.filter((entry) => !disabledNotes.has(entry.note));
    return filtered.map((entry) => ({
        ...entry,
        lhAttack: Boolean(entry.lhExplicit && entry.lhAttack)
    }));
}

async function loadSong(song, autoPlay = false) {
    if (!song) return;
    stopDemo();
    celebrationModal.classList.add('hidden');
    const reqId = ++loadSongReqId;

    let resolvedSong = song;
    if (song.isBuiltIn && (!Array.isArray(song.notes) || song.notes.length === 0)) {
        activeSong = song;
        songSelect.value = song.id;
        songTitleHeading.textContent = song.title;
        songMetaSubtitle.textContent = 'Loading verified MusicXML score...';
        try {
            resolvedSong = await loadBuiltInSongData(song, parseMusicXmlText);
            if (reqId !== loadSongReqId) return;
            const bIdx = orderedBuiltInSongs.findIndex(s => s.id === song.id);
            if (bIdx >= 0) orderedBuiltInSongs[bIdx] = resolvedSong;
            const aIdx = allSongs.findIndex(s => s.id === song.id);
            if (aIdx >= 0) allSongs[aIdx] = resolvedSong;
        } catch (err) {
            if (reqId !== loadSongReqId) return;
            songMetaSubtitle.textContent = `Could not load MusicXML: ${err.message}`;
            showToast(`Failed to load "${getShortSongTitle(song.title)}"`, 'try');
            return;
        }
    }

    if (reqId !== loadSongReqId) return;
    activeSong = resolvedSong;
    songSelect.value = resolvedSong.id;

    syncDisabledNotesForSong(resolvedSong);
    const entry = getAdaptiveEntry(resolvedSong.id);
    tempoPercent = entry.tempoPercent;
    if (tempoSlider) tempoSlider.value = String(tempoPercent);
    if (tempoVal) tempoVal.textContent = String(tempoPercent);
    updateAdaptiveTempoStatusUI();
    renderDisableNotesUI();

    updateBeatDotsVisibility();
    const bpmCount = getBeatsPerMeasure();
    songTitleHeading.textContent = resolvedSong.title;
    const diff = computeSongDifficulty(resolvedSong);
    const stepLabel = resolvedSong.isBuiltIn && resolvedSong.difficultyOrder
        ? `${diff.badge} (#${resolvedSong.difficultyOrder}/${orderedBuiltInSongs.length})`
        : `${diff.badge}`;
    const focusPart = resolvedSong.skillFocus ? ` • ${resolvedSong.skillFocus}` : '';
    const sourcePart = resolvedSong.isBuiltIn && resolvedSong.source ? ` • ${resolvedSong.source}` : '';
    const lhPart = resolvedSong.hasLeftHand ? ' • 2-Hand' : '';
    const cacheTag = resolvedSong.isBuiltIn ? '' : ' • 🔒 Device Only';
    songMetaSubtitle.textContent = `${stepLabel} • ${resolvedSong.key || 'C Major'} • ${bpmCount}/4 • ${resolvedSong.notes.length} notes${lhPart}${focusPart}${sourcePart}${cacheTag}`;
    editSongBtn.classList.toggle('hidden', !!resolvedSong.isBuiltIn);
    if (tempoBpmVal) tempoBpmVal.textContent = String(getEffectiveBpm());

    notes = prepareTimelineNotes(resolvedSong.notes, resolvedSong.pickupBeats || 0);
    currentIndex = 0;
    hits = 0;
    streak = 0;
    bestStreak = 0;

    const firstBeat = notes[0]?.startBeat ?? 0;
    waitingForFirstNote = mode === 'tempo';
    playheadBeat = mode === 'tempo'
        ? firstBeat
        : firstBeat - 1.5;
    lastClickedBeatInt = Math.floor(playheadBeat) - 1;
    lastFrameTime = performance.now();

    refreshLeftHandAvailability();
    buildKeyboard();
    setPlayingState(mode === 'tempo' ? false : autoPlay);
    updateKeyboardHighlight();
    updateHud();
}

// --- Beat Metronome ---
function highlightBeatDot(beatInMeasure) {
    const bpmCount = getBeatsPerMeasure();
    const idx = ((beatInMeasure % bpmCount) + bpmCount) % bpmCount;
    beatDotEls.forEach((el, i) => el.classList.toggle('active', i === idx));
}

function triggerBeatClick(beatInt) {
    const bpmCount = getBeatsPerMeasure();
    const beatInMeasure = ((beatInt % bpmCount) + bpmCount) % bpmCount;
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
    syncWaitPulse();
}

function syncWaitPulse() {
    stopWaitPulse();
    if (mode === 'wait' && isPlaying && beatClickEnabled && !isDemoPlaying) {
        const beatMs = 60000 / getEffectiveBpm();
        waitPulseTimer = setInterval(() => {
            if (mode !== 'wait' || !isPlaying || !beatClickEnabled || isDemoPlaying) return;
            waitPulseBeat = (waitPulseBeat + 1) % getBeatsPerMeasure();
            highlightBeatDot(waitPulseBeat);
            if (audio.audioCtx && audio.audioCtx.state === 'running') {
                audio.playClick(waitPulseBeat === 0);
            }
        }, beatMs);
    }
}

// --- Keyboard Builder ---
let keyElements = {};

function buildKeyboard() {
    keyboardEl.innerHTML = '';
    keyElements = {};
    // Right-hand keyboard always starts at C4 (MIDI 60) unless the real MusicXML melody
    // contains notes below C4, in which case expand down to the lowest real written note.
    const songNotes = activeSong?.notes || [];
    const rhMidis = songNotes.map((n) => KEY_MAP[n.note]?.midi).filter((m) => Number.isFinite(m));
    const songMinRhMidi = rhMidis.length > 0 ? Math.min(...rhMidis) : 60;
    const songMaxRhMidi = rhMidis.length > 0 ? Math.max(...rhMidis) : 67;
    let bottomMidi = includeLeftHand ? 48 : Math.min(60, songMinRhMidi);
    if (includeLeftHand) {
        const lhMidis = songNotes
            .filter((n) => n.lhExplicit && n.lhNote)
            .map((n) => KEY_MAP[n.lhNote]?.midi)
            .filter((m) => Number.isFinite(m));
        if (lhMidis.length > 0) bottomMidi = Math.min(bottomMidi, ...lhMidis);
    }
    bottomMidi = Math.max(36, bottomMidi);
    if (KEYBOARD_KEYS.find((k) => k.midi === bottomMidi)?.isBlack && bottomMidi > 36) bottomMidi -= 1;

    let topMidi = Math.min(84, Math.max(67, songMaxRhMidi));
    if (KEYBOARD_KEYS.find((k) => k.midi === topMidi)?.isBlack && topMidi < 84) topMidi += 1;

    const activeKeys = KEYBOARD_KEYS.filter((k) => k.midi >= bottomMidi && k.midi <= topMidi);
    keyboardEl.classList.toggle('two-hand', includeLeftHand);

    const whiteKeys = activeKeys.filter(k => !k.isBlack);
    const blackKeys = activeKeys.filter(k => k.isBlack);
    const whiteCount = whiteKeys.length;
    const blackWidthPct = (100 / whiteCount) * 0.8;
    const blackOffsetPct = blackWidthPct / 2;

    whiteKeys.forEach((k) => {
        const btn = document.createElement('button');
        btn.className = `white-key${disabledNotes.has(k.note) ? ' disabled-key' : ''}`;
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
        btn.className = `black-key${disabledNotes.has(k.note) ? ' disabled-key' : ''}`;
        btn.dataset.note = k.note;
        btn.style.left = `${leftPercent}%`;
        btn.style.width = `${blackWidthPct}%`;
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
        calloutLhNote.textContent = lhInfo ? lhInfo.label : target.lhNote;
        calloutLhNote.style.background = lhInfo ? lhInfo.color : '#6366f1';
        calloutLhHint.textContent = `LH ${target.lhFinger} (${target.chord || ''})`;
    } else {
        lhCalloutGroup.classList.add('hidden');
    }

    if (rhCalloutLabel) {
        rhCalloutLabel.classList.toggle('hidden', !includeLeftHand);
    }

    calloutNote.textContent = keyInfo ? keyInfo.label : target.note;
    calloutNote.style.background = keyInfo ? keyInfo.color : '#38bdf8';
    calloutLyric.textContent = target.lyric ? `"${target.lyric}"` : target.note;
    if (calloutHint) {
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
    toastTimer = setTimeout(() => feedbackToast.classList.remove('show'), 650);
}

function spawnSparkles(x, y, color) {
    for (let i = 0; i < 15; i++) {
        const angle = (Math.PI * 2 * i) / 15 + Math.random() * 0.3;
        const speed = 1.8 + Math.random() * 3.8;
        particles.push({
            x, y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 1.2,
            life: 1.0,
            color: i % 2 === 0 ? '#fde047' : color,
            size: 3 + Math.random() * 3.5
        });
    }
}

// --- Note Validation ---
function pitchMatchesTarget(detectedNote, targetNote) {
    if (!detectedNote || !targetNote) return false;
    if (detectedNote === targetNote) return true;
    if (octaveFlex) {
        return detectedNote.replace(/[0-9]/g, '') === targetNote.replace(/[0-9]/g, '');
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

    const keyInfo = KEY_MAP[target.note];
    const playheadX = Math.min(185, Math.max(115, canvasCssWidth * 0.23));
    const staffY = staffPosToY(keyInfo ? keyInfo.staffPos : 0, canvasCssHeight);
    spawnSparkles(playheadX, staffY, keyInfo ? keyInfo.color : '#22c55e');
    flashKey(target.note, 'heard-right');

    const delta = playheadBeat - target.startBeat;
    if (streak > 0 && streak % 8 === 0) {
        showToast(`🔥 ${streak} in a row!`, 'good');
    } else if (mode === 'tempo') {
        if (Math.abs(delta) <= 0.16) {
            showToast(`🎯 Perfect! ${keyInfo.label}`, 'good');
        } else if (delta < -0.16) {
            showToast(`⚡ Early (${keyInfo.label})`, 'good');
        } else {
            showToast(`✓ Good! ${keyInfo.label}`, 'good');
        }
    } else {
        showToast(`✓ ${keyInfo.label}!`, 'good');
    }

    currentIndex++;
    updateHud();

    if (currentIndex >= notes.length) {
        setTimeout(() => { if (currentIndex >= notes.length) showCelebration(); }, mode === 'tempo' ? 800 : 100);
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

    if (includeLeftHand && keyInfo.hand === 'L') {
        if (keyInfo.note === target.lhNote) flashKey(keyInfo.note, 'heard-right');
        return;
    }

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
    if (isDemoPlaying || isAnyOverlayOpen() || currentIndex >= notes.length) return;

    const target = notes[currentIndex];
    const matched = pitchMatchesTarget(noteInfo.note, target.note);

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
        if (matched) setPlayingState(true);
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
    } else if (keyElements[noteInfo.note] && noteInfo.note !== lastWrongNote) {
        lastWrongNote = noteInfo.note;
        flashKey(noteInfo.note, 'heard-wrong');
        if (wrongFlashTimer) clearTimeout(wrongFlashTimer);
        wrongFlashTimer = setTimeout(() => { lastWrongNote = null; }, 350);
    }
}

function handleMicPitch({ noteInfo, spectralNoteInfo, activeSpectralNotes, rms, confidence, isAttack, rejectedReason }) {
    micMeterFill.style.width = `${Math.min(100, Math.round(rms * 1100))}%`;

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

    if (isDemoPlaying || isAnyOverlayOpen() || currentIndex >= notes.length) {
        micStatusText.textContent = `Hearing: ${primaryHeard.note} (${primaryHeard.freq} Hz)`;
        return;
    }

    const target = notes[currentIndex];
    const matchedInfo = findMatchingDetectedNote(target.note, noteInfo, spectralNoteInfo, activeSpectralNotes);
    const displayInfo = matchedInfo || primaryHeard;
    micStatusText.textContent = `Hearing: ${displayInfo.note} (${displayInfo.freq} Hz)`;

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

    if (!isPlaying) {
        if (matchedInfo) {
            setPlayingState(true);
        }
        return;
    }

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
        const isSameNote = lastMatchedPitchClass === matchedInfo.pitchClass;
        const hasFreshOnset = isAttack || !!matchedInfo.isOnset || silentFramesSinceHit >= 2;
        if (isSameNote && !hasFreshOnset && mode === 'tempo' && playheadBeat < target.startBeat - Math.min(0.15, getTimingMargin().early)) {
            return;
        }
        const minCooldown = isSameNote ? (hasFreshOnset ? 165 : 540) : 115;

        if (now - lastMatchedTime >= minCooldown) {
            lastMatchedTime = now;
            lastMatchedPitchClass = matchedInfo.pitchClass;
            silentFramesSinceHit = 0;
            advanceNote(true);
        }
    } else {
        silentFramesSinceHit = 0;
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

// --- Demonstrate Song Playback (with 1-second rolling start) ---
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
    stopWaitPulse();
    audio.ensureAudioContext();
    waitingForFirstNote = false;
    isDemoPlaying = true;
    demoBtn.textContent = '⏹ Stop Demo';

    if (currentIndex >= notes.length) {
        currentIndex = 0;
    }
    const beatsPerSec = getEffectiveBpm() / 60;
    // 1.0-second rolling start so notes visibly approach the blue vertical line before Note 0 plays
    playheadBeat = (notes[currentIndex]?.startBeat ?? 0) - beatsPerSec * 1.0;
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
        const durMs = Math.max(170, stepBeats * beatMs);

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
                loadSong(activeSong, false);
            } else {
                playStep();
            }
        }, durMs);
    };

    demoTimeout = setTimeout(() => {
        if (!isDemoPlaying) return;
        playheadBeat = notes[currentIndex]?.startBeat ?? 0;
        playStep();
    }, 1000);
}

function showCelebration() {
    stopDemo();
    stopWaitPulse();
    isPlaying = false;
    playPauseBtn.textContent = '▶ Play';
    const pct = notes.length > 0 ? Math.round((hits / notes.length) * 100) : 100;
    const { earnedStars, passed, newlyPassed } = recordSongCompletion(activeSong.id, pct);

    // Evaluate per-song Adaptive BPM rule
    const curAdaptive = getAdaptiveEntry(activeSong.id);
    const { next: nextAdaptive, message: tempoMessage } = evaluateAdaptiveTempoState(curAdaptive, pct);
    setAdaptiveEntry(activeSong.id, nextAdaptive);
    applyTempoPercent(nextAdaptive.tempoPercent, false);
    updateAdaptiveTempoStatusUI();

    populateSongSelect();

    modalStars.textContent = earnedStars >= 3 ? '⭐⭐⭐' : earnedStars === 2 ? '⭐⭐' : '⭐';
    modalTitle.textContent = pct >= 95
        ? 'Mastered! 🎉'
        : pct >= 80
            ? 'Song Passed! 🌟'
            : 'Great Practice! 🎹';
    modalSummary.textContent = `Finished "${activeSong.title}" with ${hits}/${notes.length} notes hit (${pct}%) and a best streak of ${bestStreak}!`;

    if (modalPassNote) {
        if (newlyPassed) {
            modalPassNote.textContent = '✅ Checked off in your Difficulty Path! Ready for the next song.';
        } else if (passed) {
            modalPassNote.textContent = `✅ Passed (${songProgress[activeSong.id]?.bestAccuracy || pct}% best) — replay for 3 stars or advance!`;
        } else {
            modalPassNote.textContent = 'Hit 80%+ to pass and check this song off in your Difficulty Path!';
        }
        modalPassNote.classList.remove('hidden');
    }

    if (modalTempoNote) {
        modalTempoNote.textContent = tempoMessage;
        modalTempoNote.classList.toggle('hidden', !tempoMessage);
    }

    pendingNextSong = getNextSongInOrder(activeSong);
    if (modalNextSongBtn) {
        if (pendingNextSong) {
            const labelNum = pendingNextSong.isBuiltIn && pendingNextSong.difficultyOrder
                ? ` (#${pendingNextSong.difficultyOrder})`
                : '';
            modalNextSongBtn.textContent = `Next${labelNum}: ${getShortSongTitle(pendingNextSong.title)} →`;
            modalNextSongBtn.classList.remove('hidden');
        } else {
            modalNextSongBtn.classList.add('hidden');
        }
    }

    celebrationModal.classList.remove('hidden');
}

// --- 60fps SimplyPiano Scrolling Staff Renderer ---
function getStaffMetrics(canvasHeight) {
    if (includeLeftHand) {
        const lineSpacing = Math.min(16, Math.max(10, canvasHeight * 0.052));
        return { lineSpacing, trebleBottomY: canvasHeight * 0.38, bassBottomY: canvasHeight * 0.81 };
    }
    const lineSpacing = Math.min(24, Math.max(15, canvasHeight * 0.085));
    return { lineSpacing, trebleBottomY: canvasHeight * 0.56, bassBottomY: canvasHeight * 0.85 };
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
    canvasCssWidth = Math.max(1, rect.width);
    canvasCssHeight = Math.max(1, rect.height);
    canvas.width = Math.max(1, Math.floor(canvasCssWidth * dpr));
    canvas.height = Math.max(1, Math.floor(canvasCssHeight * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function renderStaff(now) {
    const dtSec = Math.min(0.08, Math.max(0, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    const beatsPerSec = getEffectiveBpm() / 60;
    const targetNote = notes[currentIndex];

    if (isDemoPlaying) {
        playheadBeat += dtSec * beatsPerSec;
        const currBeatInt = Math.floor(playheadBeat);
        if (currBeatInt > lastClickedBeatInt) {
            lastClickedBeatInt = currBeatInt;
            triggerBeatClick(currBeatInt);
        }
    } else if (isPlaying && mode === 'tempo' && currentIndex < notes.length) {
        playheadBeat += dtSec * beatsPerSec;
        const currBeatInt = Math.floor(playheadBeat);
        if (currBeatInt > lastClickedBeatInt) {
            lastClickedBeatInt = currBeatInt;
            triggerBeatClick(currBeatInt);
        }
        if (targetNote && playheadBeat > targetNote.startBeat + getTimingMargin().late) {
            streak = 0;
            showToast('Missed!', 'try');
            currentIndex++;
            updateHud();
            if (currentIndex >= notes.length) showCelebration();
            else updateKeyboardHighlight();
        }
    } else if (isPlaying && mode === 'wait' && targetNote) {
        if (playheadBeat < targetNote.startBeat) {
            playheadBeat = Math.min(targetNote.startBeat, playheadBeat + dtSec * beatsPerSec);
        }
    }

    const w = canvasCssWidth;
    const h = canvasCssHeight;
    ctx.clearRect(0, 0, w, h);

    const { lineSpacing } = getStaffMetrics(h);
    const playheadX = Math.min(185, Math.max(115, w * 0.23));
    const pixelsPerBeat = Math.min(115, Math.max(76, w * 0.115));

    // 1. Beat Grid & Measure Bars
    const firstVisibleBeat = Math.floor(playheadBeat - 2);
    const lastVisibleBeat = Math.ceil(playheadBeat + (w - playheadX) / pixelsPerBeat + 1);
    const topStaffY = staffPosToY(8, h);
    const botStaffY = includeLeftHand ? bassPosToY(0, h) : staffPosToY(0, h);

    const bpmCount = getBeatsPerMeasure();
    for (let b = firstVisibleBeat; b <= lastVisibleBeat; b++) {
        const bx = playheadX + (b - playheadBeat) * pixelsPerBeat;
        if (bx < 96 || bx > w - 12) continue;
        const isMeasureLine = ((b % bpmCount) + bpmCount) % bpmCount === 0;
        ctx.strokeStyle = isMeasureLine ? 'rgba(148, 163, 184, 0.34)' : 'rgba(148, 163, 184, 0.11)';
        ctx.lineWidth = isMeasureLine ? 1.8 : 1;
        ctx.beginPath();
        ctx.moveTo(bx, topStaffY - 12);
        ctx.lineTo(bx, botStaffY + 10);
        ctx.stroke();

        const beatLabel = (((b % bpmCount) + bpmCount) % bpmCount) + 1;
        ctx.fillStyle = isMeasureLine ? 'rgba(251, 191, 36, 0.55)' : 'rgba(148, 163, 184, 0.32)';
        ctx.font = `bold ${isMeasureLine ? 11 : 10}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(String(beatLabel), bx, topStaffY - 20);
    }

    // 2. Staff Lines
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

    // 3. Clefs & Active Song Key Signature
    ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
    ctx.font = `${Math.round(lineSpacing * 3.8)}px Georgia, serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('𝄞', 22, staffPosToY(3.4, h));

    const sharps = activeSong?.sharps || 0;
    const sharpPositions = [8, 5, 9, 6, 3]; // F#, C#, G#, D#, A#
    const flatPositions = [4, 7, 3, 6, 2];  // Bb, Eb, Ab, Db, Gb
    ctx.font = `bold ${Math.round(lineSpacing * 1.1)}px system-ui, sans-serif`;
    ctx.fillStyle = '#eab308';
    if (sharps > 0) {
        for (let s = 0; s < Math.min(5, sharps); s++) {
            ctx.fillText('♯', 62 + s * 10, staffPosToY(sharpPositions[s], h));
        }
    } else if (sharps < 0) {
        for (let f = 0; f < Math.min(5, -sharps); f++) {
            ctx.fillText('♭', 62 + f * 10, staffPosToY(flatPositions[f], h));
        }
    }

    if (includeLeftHand) {
        ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
        ctx.font = `${Math.round(lineSpacing * 3.2)}px Georgia, serif`;
        ctx.fillText('𝄢', 24, bassPosToY(5.2, h));
    }

    // 4. Playhead Line & Margin-of-Error Hit Band
    const { early, late } = getTimingMargin();
    const earlyPx = early * pixelsPerBeat;
    const latePx = late * pixelsPerBeat;
    const targetInZone = Boolean(targetNote && getNoteTimingState(targetNote).status === 'in_zone');

    ctx.fillStyle = targetInZone
        ? 'rgba(34, 197, 94, 0.16)'
        : 'rgba(56, 189, 248, 0.10)';
    ctx.fillRect(playheadX - latePx, 16, latePx + earlyPx, h - 30);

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

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(playheadX, 16);
    ctx.lineTo(playheadX, h - 14);
    ctx.stroke();

    const firstBeat = notes[0]?.startBeat ?? 0;
    if (mode === 'tempo' && waitingForFirstNote && !isDemoPlaying && currentIndex === 0 && targetNote) {
        const firstInfo = KEY_MAP[targetNote.note];
        const firstLabel = firstInfo ? firstInfo.label : targetNote.note;
        ctx.fillStyle = '#4ade80';
        ctx.font = '800 22px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`🎹 Play ${firstLabel} to start!`, Math.min(w - 160, playheadX + 190), staffPosToY(4, h));
    } else if (mode === 'tempo' && !isPlaying && !isDemoPlaying && currentIndex === 0) {
        ctx.fillStyle = '#38bdf8';
        ctx.font = '800 20px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Tap ▶ Play (or play first key) to start scrolling!', Math.min(w - 200, playheadX + 225), staffPosToY(4, h));
    } else if (mode === 'tempo' && isPlaying && playheadBeat < firstBeat) {
        const countNum = Math.min(bpmCount, Math.max(1, bpmCount + 1 + Math.floor(playheadBeat - firstBeat)));
        ctx.fillStyle = '#fbbf24';
        ctx.font = '900 32px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Ready... ${countNum}`, playheadX + 95, staffPosToY(4, h));
    }

    // 5. Draw Notes
    for (let i = 0; i < notes.length; i++) {
        const item = notes[i];
        const x = playheadX + (item.startBeat - playheadBeat) * pixelsPerBeat;
        if (x < 92 || x > w + 90) continue;

        const keyInfo = KEY_MAP[item.note] || KEY_MAP['C4'];
        const y = staffPosToY(keyInfo.staffPos ?? 0, h);
        const isPast = i < currentIndex;
        const isCurrent = i === currentIndex;
        const color = item.hit ? '#22c55e' : isPast ? 'rgba(148,163,184,0.45)' : keyInfo.color;

        // Ledger lines for notes below E4 (staffPos <= -2) or above F5 (staffPos >= 10)
        const sp = keyInfo.staffPos ?? 0;
        if (sp <= -2 || sp >= 10) {
            ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
            ctx.lineWidth = 1.6;
            const stepDir = sp <= -2 ? -2 : 2;
            const startPos = sp <= -2 ? -2 : 10;
            for (let lp = startPos; sp <= -2 ? lp >= sp : lp <= sp; lp += stepDir) {
                const ly = staffPosToY(lp, h);
                ctx.beginPath();
                ctx.moveTo(x - lineSpacing * 0.8, ly);
                ctx.lineTo(x + lineSpacing * 0.8, ly);
                ctx.stroke();
            }
        }

        if (item.chord && (i === 0 || item.chord !== notes[i - 1].chord)) {
            ctx.fillStyle = isPast ? 'rgba(148,163,184,0.35)' : '#38bdf8';
            ctx.font = 'bold 13px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(item.chord, x, staffPosToY(10.6, h));
        }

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

        if (isCurrent) {
            const distBeats = Math.abs(item.startBeat - playheadBeat);
            const inWindow = getNoteTimingState(item).status === 'in_zone';
            const ringScale = inWindow ? 10 : distBeats < early + 0.25 ? 8 : 6;
            ctx.beginPath();
            ctx.arc(x, y, radiusX + ringScale, 0, Math.PI * 2);
            ctx.fillStyle = inWindow ? 'rgba(34, 197, 94, 0.28)' : 'rgba(255, 255, 255, 0.12)';
            ctx.fill();
        }

        const stemUp = (keyInfo.staffPos ?? 0) < 4;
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

        if (item.beats === 3 || item.beats === 1.5) {
            ctx.beginPath();
            ctx.arc(x + radiusX + 7, y, 3.2, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.fill();
        }

        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${isCurrent ? 13 : 11}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(keyInfo.label, x, y + 1);

        const lyricY = includeLeftHand
            ? (staffPosToY(-2.4, h) + bassPosToY(9.2, h)) / 2
            : staffPosToY(-3.3, h);
        if (item.lyric) {
            ctx.fillStyle = isCurrent ? '#ffffff' : isPast ? 'rgba(148,163,184,0.4)' : '#cbd5e1';
            ctx.font = `${isCurrent ? '800 15px' : '600 13px'} system-ui, sans-serif`;
            ctx.fillText(item.lyric, x, lyricY);
        }

        if (showFingers && item.finger) {
            ctx.fillStyle = isCurrent ? '#fde047' : 'rgba(148,163,184,0.65)';
            ctx.font = 'bold 11px system-ui, sans-serif';
            ctx.textAlign = 'center';
            if (includeLeftHand) {
                ctx.fillText(String(item.finger), x, y - radiusY - 9);
            } else {
                ctx.fillText(`(${item.finger})`, x, lyricY + (item.lyric ? 17 : 2));
            }
        }

        if (includeLeftHand && item.lhAttack && item.lhNote) {
            const lhInfo = KEY_MAP[item.lhNote];
            const bp = lhInfo ? lhInfo.bassPos : 4;
            const by = bassPosToY(bp, h);
            const lhColor = item.hit ? '#22c55e' : isPast ? 'rgba(148,163,184,0.4)' : (lhInfo ? lhInfo.color : '#6366f1');

            if (bp <= -2 || bp >= 10) {
                ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
                ctx.lineWidth = 1.6;
                const stepDir = bp <= -2 ? -2 : 2;
                const startPos = bp <= -2 ? -2 : 10;
                for (let lp = startPos; bp <= -2 ? lp >= bp : lp <= bp; lp += stepDir) {
                    const ly = bassPosToY(lp, h);
                    ctx.beginPath();
                    ctx.moveTo(x - lineSpacing * 0.8, ly);
                    ctx.lineTo(x + lineSpacing * 0.8, ly);
                    ctx.stroke();
                }
            }

            let holdBeats = 3;
            for (let j = i + 1; j < notes.length; j++) {
                if (notes[j].lhAttack) {
                    holdBeats = Math.max(1, notes[j].startBeat - item.startBeat);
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

// ============================================================================
// PURE CLIENT-SIDE SHEET MUSIC UPLOADER & INTERACTIVE DRAFT EDITOR
// ============================================================================
function populateKeySigDropdown() {
    keySigSelect.innerHTML = '';
    KEY_SIGNATURES.forEach(ks => {
        const opt = document.createElement('option');
        opt.value = String(ks.sharps);
        opt.textContent = ks.label;
        keySigSelect.appendChild(opt);
    });
}

function stopDraftAudition() {
    isAuditioningDraft = false;
    if (auditionTimer) {
        clearTimeout(auditionTimer);
        auditionTimer = null;
    }
    auditionDraftBtn.textContent = '🔊 Preview Audio';
}

function renderDraftNotesEditor() {
    if (!currentDraft) return;
    draftTitleInput.value = currentDraft.title || 'Untitled Song';
    draftBpmInput.value = String(currentDraft.bpm || 100);
    keySigSelect.value = String(currentDraft.sharps || 0);
    deleteSongBtn.classList.toggle('hidden', !currentDraft.id);

    draftNotesGrid.innerHTML = '';
    const rhOptionsHtml = RH_KEYS.map(k => `<option value="${k.note}">${k.note}</option>`).join('');
    const beatOptions = [0.5, 1, 1.5, 2, 3, 4];

    currentDraft.notes.forEach((n, idx) => {
        const card = document.createElement('div');
        card.className = 'note-edit-card';
        card.innerHTML = `
            <div class="note-edit-top">
                <strong>#${idx + 1}</strong>
                <button class="del-note-btn" title="Remove note">✕</button>
            </div>
            <select class="note-pitch-sel">${rhOptionsHtml}</select>
            <select class="note-beat-sel">
                ${beatOptions.map(b => `<option value="${b}">${b} beat${b === 1 ? '' : 's'}</option>`).join('')}
            </select>
            <input type="text" class="note-lyric-inp" placeholder="Lyric..." value="${(n.lyric || '').replace(/"/g, '&quot;')}" />
            <input type="text" class="note-chord-inp" placeholder="Chord (e.g. D, G)" value="${(n.chord || '').replace(/"/g, '&quot;')}" />
        `;

        const pitchSel = card.querySelector('.note-pitch-sel');
        const beatSel = card.querySelector('.note-beat-sel');
        const lyricInp = card.querySelector('.note-lyric-inp');
        const chordInp = card.querySelector('.note-chord-inp');
        const delBtn = card.querySelector('.del-note-btn');

        pitchSel.value = KEY_MAP[n.note] ? n.note : 'C4';
        beatSel.value = String(beatOptions.includes(n.beats) ? n.beats : 1);

        pitchSel.addEventListener('change', (e) => {
            n.note = e.target.value;
            delete n._staffStep;
            const ki = KEY_MAP[n.note];
            if (ki) audio.playNote(ki.freq, 0.35);
        });
        beatSel.addEventListener('change', (e) => { n.beats = Number(e.target.value); });
        lyricInp.addEventListener('input', (e) => { n.lyric = e.target.value; });
        chordInp.addEventListener('input', (e) => { n.chord = e.target.value; });
        delBtn.addEventListener('click', () => {
            currentDraft.notes.splice(idx, 1);
            renderDraftNotesEditor();
        });

        draftNotesGrid.appendChild(card);
    });

    draftEditorSection.classList.remove('hidden');
}

uploadSheetBtn.addEventListener('click', () => {
    setPlayingState(false);
    stopDemo();
    currentDraft = null;
    draftEditorSection.classList.add('hidden');
    scanProgressWrap.classList.add('hidden');
    sheetFileInput.value = '';
    clientVisionKeyInput.value = localStorage.getItem(LOCAL_VISION_KEY_STORAGE) || '';
    uploadModal.classList.remove('hidden');
});

editSongBtn.addEventListener('click', () => {
    if (!activeSong || activeSong.isBuiltIn) return;
    setPlayingState(false);
    stopDemo();
    currentDraft = JSON.parse(JSON.stringify(activeSong));
    scanProgressWrap.classList.add('hidden');
    renderDraftNotesEditor();
    uploadModal.classList.remove('hidden');
});

closeUploadModalBtn.addEventListener('click', () => {
    stopDraftAudition();
    uploadModal.classList.add('hidden');
});

clientVisionKeyInput.addEventListener('change', () => {
    const val = clientVisionKeyInput.value.trim();
    if (val) localStorage.setItem(LOCAL_VISION_KEY_STORAGE, val);
    else localStorage.removeItem(LOCAL_VISION_KEY_STORAGE);
});

keySigSelect.addEventListener('change', () => {
    const newSharps = Number(keySigSelect.value);
    const ks = KEY_SIGNATURES.find(k => k.sharps === newSharps) || KEY_SIGNATURES[0];
    if (currentDraft) {
        currentDraft.sharps = newSharps;
        currentDraft.key = ks.keyName;
        if (currentDraft.rawNotes) {
            currentDraft.rawNotes = applyKeySignatureToRawNotes(currentDraft.rawNotes, newSharps);
            currentDraft.notes = enrichSongNotes(currentDraft.rawNotes, newSharps);
            renderDraftNotesEditor();
        }
    }
});

async function processUploadedSheetFile(file) {
    if (!file) return;
    stopDraftAudition();
    const visionKey = clientVisionKeyInput.value.trim();
    if (visionKey) localStorage.setItem(LOCAL_VISION_KEY_STORAGE, visionKey);

    scanProgressWrap.classList.remove('hidden');
    draftEditorSection.classList.add('hidden');
    scanProgressFill.style.width = '5%';
    scanProgressText.textContent = `Reading "${file.name}" locally...`;

    try {
        const scanned = await importSheetMusicClientSide(
            file,
            {
                sharps: Number(keySigSelect.value),
                enableOcr: enableOcrCheck.checked,
                clientVisionApiKey: visionKey
            },
            (msg, pct) => {
                scanProgressText.textContent = msg;
                scanProgressFill.style.width = `${pct}%`;
            }
        );

        currentDraft = scanned;
        const fmtTag = scanned.format ? ` (${scanned.format} • 100% Exact)` : '';
        scanProgressText.textContent = `✅ Imported ${scanned.notes.length} notes${fmtTag}! Review or save below:`;
        scanProgressFill.style.width = '100%';
        renderDraftNotesEditor();
    } catch (err) {
        scanProgressText.textContent = `⚠️ ${err.message}`;
        scanProgressFill.style.width = '0%';
    }
}

sheetFileInput.addEventListener('change', (e) => {
    processUploadedSheetFile(e.target.files?.[0]);
});

if (dropzoneLabel) {
    ['dragenter', 'dragover'].forEach(evName => {
        dropzoneLabel.addEventListener(evName, (e) => {
            e.preventDefault();
            dropzoneLabel.classList.add('drag-over');
        });
    });
    ['dragleave', 'drop'].forEach(evName => {
        dropzoneLabel.addEventListener(evName, (e) => {
            e.preventDefault();
            dropzoneLabel.classList.remove('drag-over');
        });
    });
    dropzoneLabel.addEventListener('drop', (e) => {
        const file = e.dataTransfer?.files?.[0];
        if (file) processUploadedSheetFile(file);
    });
}

auditionDraftBtn.addEventListener('click', () => {
    if (!currentDraft || currentDraft.notes.length === 0) return;
    if (isAuditioningDraft) {
        stopDraftAudition();
        return;
    }
    audio.ensureAudioContext();
    isAuditioningDraft = true;
    auditionDraftBtn.textContent = '⏹ Stop Preview';
    const bpm = Number(draftBpmInput.value) || 100;
    const beatMs = 60000 / bpm;
    let idx = 0;

    const step = () => {
        if (!isAuditioningDraft || idx >= currentDraft.notes.length) {
            stopDraftAudition();
            return;
        }
        const n = currentDraft.notes[idx];
        const ki = KEY_MAP[n.note];
        const durMs = Math.max(160, (Number(n.beats) || 1) * beatMs);
        if (ki) audio.playNote(ki.freq, durMs / 1000, 0.28);
        idx++;
        auditionTimer = setTimeout(step, durMs);
    };
    step();
});

addDraftNoteBtn.addEventListener('click', () => {
    if (!currentDraft) return;
    currentDraft.notes.push({ note: 'C4', beats: 1, lyric: '', chord: 'C' });
    renderDraftNotesEditor();
    draftNotesGrid.scrollTop = draftNotesGrid.scrollHeight;
});

saveDraftBtn.addEventListener('click', async () => {
    if (!currentDraft || currentDraft.notes.length === 0) return;
    stopDraftAudition();
    const sharps = Number(keySigSelect.value) || 0;
    const ks = KEY_SIGNATURES.find(k => k.sharps === sharps) || KEY_SIGNATURES[0];
    currentDraft.title = draftTitleInput.value.trim() || 'Uploaded Sheet Music';
    currentDraft.bpm = Math.min(200, Math.max(40, Number(draftBpmInput.value) || 100));
    currentDraft.sharps = sharps;
    currentDraft.key = ks.keyName;

    const saved = await saveLocalUserSong(currentDraft);
    uploadModal.classList.add('hidden');
    await refreshSongLibrary(saved.id);
    showToast('💾 Saved to Local Cache!', 'good');
});

deleteSongBtn.addEventListener('click', async () => {
    if (!currentDraft?.id) return;
    if (!confirm(`Remove "${currentDraft.title}" from your local browser cache?`)) return;
    stopDraftAudition();
    await deleteLocalUserSong(currentDraft.id);
    uploadModal.classList.add('hidden');
    await refreshSongLibrary(getNextRecommendedSong()?.id || null);
});

// Local Cache Backup / Restore JSON
backupLibBtn.addEventListener('click', async () => {
    const localSongs = await getAllLocalUserSongs();
    const payload = {
        version: 3,
        songs: localSongs,
        progress: songProgress,
        adaptiveTempo: adaptiveTempoMap,
        disabledNotes: disabledNotesMap
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pianoteacher-local-songs.json';
    a.click();
    URL.revokeObjectURL(url);
});

restoreLibInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
        const parsed = JSON.parse(await file.text());
        const list = Array.isArray(parsed) ? parsed : (parsed.songs || []);
        if (parsed && !Array.isArray(parsed)) {
            if (parsed.progress && typeof parsed.progress === 'object') {
                songProgress = { ...songProgress, ...parsed.progress };
                saveSongProgress(songProgress);
            }
            if (parsed.adaptiveTempo && typeof parsed.adaptiveTempo === 'object') {
                adaptiveTempoMap = { ...adaptiveTempoMap, ...parsed.adaptiveTempo };
                saveAllAdaptiveTempo(adaptiveTempoMap);
            }
            if (parsed.disabledNotes && typeof parsed.disabledNotes === 'object') {
                disabledNotesMap = { ...disabledNotesMap, ...parsed.disabledNotes };
                saveAllDisabledNotes(disabledNotesMap);
            }
        }
        let lastId = null;
        for (const s of list) {
            if (s.notes && s.notes.length > 0) {
                const saved = await saveLocalUserSong(s);
                lastId = saved.id;
            }
        }
        await refreshSongLibrary(lastId);
        showToast(`Restored ${list.length} song(s)!`, 'good');
    } catch (err) {
        alert('Invalid backup JSON file: ' + err.message);
    }
});

// Settings Modal Wiring
if (settingsBtn && settingsModal) {
    settingsBtn.addEventListener('click', () => {
        updateAdaptiveTempoStatusUI();
        renderDisableNotesUI();
        updatePwaStatusUI();
        settingsModal.classList.remove('hidden');
    });
}
if (settingsCloseBtn && settingsModal) {
    settingsCloseBtn.addEventListener('click', () => settingsModal.classList.add('hidden'));
}
if (settingsModal) {
    settingsModal.addEventListener('click', (e) => {
        if (e.target === settingsModal) settingsModal.classList.add('hidden');
    });
}
if (enableAllNotesBtn) {
    enableAllNotesBtn.addEventListener('click', () => {
        if (!activeSong) return;
        disabledNotes.clear();
        persistDisabledNotesForSong(activeSong.id, disabledNotes);
        renderDisableNotesUI();
        buildKeyboard();
        loadSong(activeSong, false);
        showToast('All notes re-enabled!', 'good');
    });
}
if (resetAdaptiveBtn) {
    resetAdaptiveBtn.addEventListener('click', () => {
        if (!activeSong) return;
        setAdaptiveEntry(activeSong.id, defaultAdaptiveEntry());
        applyTempoPercent(100, false);
        updateAdaptiveTempoStatusUI();
        showToast('Adaptive BPM reset to 100%', 'good');
    });
}
if (audioModeSelect) {
    audioModeSelect.addEventListener('change', async (e) => {
        const modeVal = e.target.value;
        await audio.setInputMode(modeVal);
        if (micGainSelect && INPUT_MODES[modeVal]) {
            const matchOpt = Array.from(micGainSelect.options).find(
                (o) => Math.abs(Number(o.value) - INPUT_MODES[modeVal].defaultGain) < 0.2
            );
            if (matchOpt) micGainSelect.value = matchOpt.value;
        }
        showToast(`Filter: ${INPUT_MODES[modeVal]?.label || modeVal}`, 'good');
    });
}
if (calibrateNoiseBtn) {
    calibrateNoiseBtn.addEventListener('click', async () => {
        if (!micActive) {
            showToast('Turn on microphone first!', 'try');
            return;
        }
        calibrateNoiseBtn.disabled = true;
        const origLabel = calibrateNoiseBtn.textContent;
        try {
            await audio.calibrateRoomNoise(2500, (p) => {
                calibrateNoiseBtn.textContent = `Listening ${Math.round(p * 100)}%`;
            });
            showToast('Room noise calibrated!', 'good');
        } catch (err) {
            showToast(err.message || 'Calibration failed', 'try');
        } finally {
            calibrateNoiseBtn.textContent = origLabel;
            calibrateNoiseBtn.disabled = false;
        }
    });
}
if (pwaCacheSongsBtn) {
    pwaCacheSongsBtn.addEventListener('click', async () => {
        if (orderedBuiltInSongs.length === 0) {
            showToast('No catalog songs loaded yet.', 'try');
            return;
        }
        pwaCacheSongsBtn.disabled = true;
        const origText = pwaCacheSongsBtn.textContent;
        try {
            const res = await precacheAllBuiltInXml(orderedBuiltInSongs, (done, total) => {
                pwaCacheSongsBtn.textContent = `Caching ${done}/${total}...`;
            });
            showToast(`Cached ${res.cachedCount}/${res.total} songs offline!`, res.failedCount ? 'try' : 'good');
            if (pwaOfflineStatus) {
                pwaOfflineStatus.textContent = `Offline songs cached: ${res.cachedCount}/${res.total} MusicXML scores ready on this device`;
            }
        } catch (e) {
            showToast('Could not finish caching songs offline.', 'try');
        } finally {
            pwaCacheSongsBtn.textContent = origText;
            pwaCacheSongsBtn.disabled = false;
        }
    });
}
if (pwaUpdateBtn) {
    pwaUpdateBtn.addEventListener('click', async () => {
        if (!isOnline) {
            showToast('Offline — connect to Wi-Fi to update.', 'try');
            return;
        }
        if (!swRegistration) {
            showToast('Offline cache initializes on live build.', 'good');
            return;
        }
        try {
            const prevActive = swRegistration.active;
            await swRegistration.update();
            const pending = swRegistration.waiting || swRegistration.installing;
            if (pending) {
                if (pending === swRegistration.waiting) {
                    pending.postMessage({ type: 'SKIP_WAITING' });
                }
                showToast('Updating offline cache…', 'good');
                pending.addEventListener('statechange', () => {
                    if (pending.state === 'activated' && prevActive !== pending) {
                        window.location.reload();
                    }
                });
            } else {
                showToast('PianoTeacher is up to date!', 'good');
            }
        } catch (e) {
            showToast('Could not check for update right now.', 'try');
        }
    });
}

// --- Main Controls Event Listeners ---
if (learningPathBtn) {
    learningPathBtn.addEventListener('click', () => {
        renderLearningPathModal();
        pathModal.classList.remove('hidden');
    });
}
if (closePathModalBtn) {
    closePathModalBtn.addEventListener('click', () => pathModal.classList.add('hidden'));
}
if (pathModal) {
    pathModal.addEventListener('click', (e) => {
        if (e.target === pathModal) pathModal.classList.add('hidden');
    });
}

songSelect.addEventListener('change', (e) => {
    const found = allSongs.find(s => s.id === e.target.value);
    if (found) loadSong(found, false);
});

async function autoEnableMicOnLoad() {
    try {
        await audio.startMicrophone(handleMicPitch, handleMicStateChange);
        autoMicPendingGesture = false;
    } catch (err) {
        autoMicPendingGesture = true;
        micStatusText.textContent = 'Tap anywhere to activate mic (auto-on)';
    }
}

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
        alert('Could not access the microphone. Check Safari microphone permissions.');
    }
});

document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
        if (micActive) audio.ensureMicrophoneAlive();
        if (isPlaying || micActive) requestScreenWakeLock();
    }
});

window.addEventListener('pageshow', () => {
    if (micActive) audio.ensureMicrophoneAlive();
});

window.addEventListener('online', () => { isOnline = true; updatePwaStatusUI(); });
window.addEventListener('offline', () => { isOnline = false; updatePwaStatusUI(); });

document.addEventListener('pointerdown', (e) => {
    if (e.target && e.target.closest && e.target.closest('#micBtn')) return;
    if (autoMicPendingGesture && !micActive) {
        autoMicPendingGesture = false;
        audio.startMicrophone(handleMicPitch, handleMicStateChange).catch(() => {});
        return;
    }
    if (micActive) audio.ensureMicrophoneAlive();
}, { passive: true });

// Left hand is only offered when the song itself has a written bass part.
function songHasLeftHand(song) {
    return Boolean(song?.notes?.some((n) => n.lhExplicit));
}

function refreshLeftHandAvailability() {
    const available = songHasLeftHand(activeSong);
    if (!available) includeLeftHand = false;
    leftHandToggleBtn.disabled = !available;
    leftHandToggleBtn.textContent = !available
        ? '🎹 Left Hand: not in this song'
        : (includeLeftHand ? '🎹 Left Hand: ON' : '🎹 Left Hand: OFF');
    leftHandToggleBtn.classList.toggle('lh-on', includeLeftHand);
}

leftHandToggleBtn.addEventListener('click', () => {
    if (!songHasLeftHand(activeSong)) return;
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

playPauseBtn.addEventListener('click', () => {
    stopDemo();
    if (currentIndex >= notes.length) {
        loadSong(activeSong, true);
        return;
    }
    setPlayingState(!isPlaying);
});

restartBtn.addEventListener('click', () => loadSong(activeSong, true));
demoBtn.addEventListener('click', startDemo);

modeWaitBtn.addEventListener('click', () => {
    mode = 'wait';
    modeWaitBtn.classList.add('active');
    modeTempoBtn.classList.remove('active');
    setPlayingState(true);
});

modeTempoBtn.addEventListener('click', () => {
    audio.ensureAudioContext();
    mode = 'tempo';
    modeTempoBtn.classList.add('active');
    modeWaitBtn.classList.remove('active');
    stopWaitPulse();
    if (currentIndex === 0) {
        const bpmCount = getBeatsPerMeasure();
        const firstBeat = notes[0]?.startBeat ?? 0;
        playheadBeat = Math.floor((firstBeat - 3) / bpmCount) * bpmCount;
        lastClickedBeatInt = Math.floor(playheadBeat) - 1;
    } else if (notes[currentIndex]) {
        playheadBeat = notes[currentIndex].startBeat - 2.0;
        lastClickedBeatInt = Math.floor(playheadBeat) - 1;
    }
    setPlayingState(true);
});

tempoSlider.addEventListener('input', (e) => {
    applyTempoPercent(Number(e.target.value), true);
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

octaveFlexCheck.addEventListener('change', (e) => { octaveFlex = e.target.checked; });
showFingersCheck.addEventListener('change', (e) => {
    showFingers = e.target.checked;
    updateKeyboardHighlight();
});

modalReplayBtn.addEventListener('click', () => loadSong(activeSong, true));
if (modalNextSongBtn) {
    modalNextSongBtn.addEventListener('click', () => {
        if (pendingNextSong) {
            loadSong(pendingNextSong, false);
            showToast(`Up next: ${getShortSongTitle(pendingNextSong.title)}`, 'good');
        } else {
            celebrationModal.classList.add('hidden');
        }
    });
}
modalCloseBtn.addEventListener('click', () => celebrationModal.classList.add('hidden'));
window.addEventListener('resize', resizeCanvas);

// Observe staff container resizes so canvas size is always cached without 60fps layout reads
const staffWrapEl = document.querySelector('.staff-wrap');
if (staffWrapEl && typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => resizeCanvas()).observe(staffWrapEl);
}

// --- Init ---
populateKeySigDropdown();
beatToggleBtn.classList.add('beat-on');
resizeCanvas();
refreshSongLibrary();
registerPianoTeacherSW();
audio.connectMidi(handleMidiNoteOn, handleMidiStatus);
autoEnableMicOnLoad();
requestAnimationFrame(renderStaff);
