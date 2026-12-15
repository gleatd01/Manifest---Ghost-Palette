import { PIANO_KEYS, KEY_MAP, SECTIONS, SONG_META } from './song-data.js';
import { PianoAudioEngine } from './audio-engine.js';

const audio = new PianoAudioEngine();

// --- App State ---
let currentSectionKey = 'v1';
let notes = [];
let currentIndex = 0;
let mode = 'wait'; // 'wait' (SimplyPiano Wait Mode) | 'tempo' (Continuous Beat Scroll)
let tempoPercent = 75;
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

// Microphone validation & repeated-note debounce state
let micActive = false;
let lastMatchedTime = 0;
let lastMatchedPitchClass = null;
let silentFramesSinceHit = 0;
let lastWrongNote = null;
let wrongFlashTimer = null;

// --- DOM References ---
const canvas = document.getElementById('staffCanvas');
const ctx = canvas.getContext('2d');
const keyboardEl = document.getElementById('pianoKeyboard');
const sectionSelect = document.getElementById('sectionSelect');
const modeWaitBtn = document.getElementById('modeWaitBtn');
const modeTempoBtn = document.getElementById('modeTempoBtn');
const tempoSlider = document.getElementById('tempoSlider');
const tempoVal = document.getElementById('tempoVal');
const tempoBpmVal = document.getElementById('tempoBpmVal');
const beatToggleBtn = document.getElementById('beatToggleBtn');
const beatDotEls = Array.from(document.querySelectorAll('.beat-dot'));
const demoBtn = document.getElementById('demoBtn');
const restartBtn = document.getElementById('restartBtn');
const micBtn = document.getElementById('micBtn');
const micDot = document.getElementById('micDot');
const micStatusText = document.getElementById('micStatusText');
const micMeterFill = document.getElementById('micMeterFill');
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
const modalReplayBtn = document.getElementById('modalReplayBtn');
const modalNextBtn = document.getElementById('modalNextBtn');

const FINGER_NAMES = {
    1: 'Finger 1 (Thumb)',
    2: 'Finger 2 (Index)',
    3: 'Finger 3 (Middle)',
    4: 'Finger 4 (Ring)',
    5: 'Finger 5 (Pinky)'
};

function getEffectiveBpm() {
    return Math.round((SONG_META.bpm * tempoPercent) / 100);
}

/**
 * Assign exact beat positions (`startBeat`) to every note in the selected section
 * so notes scroll smoothly by musical time toward the SimplyPiano playhead line.
 */
function prepareSectionNotes(sectionKey) {
    const raw = SECTIONS[sectionKey].notes;
    let cursorBeat = 0;
    return raw.map((item, idx) => {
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

function syncWaitPulse() {
    stopWaitPulse();
    // In Wait Mode, if Beat is ON and user is actively practicing (not demo), tick softly in the background
    if (mode === 'wait' && beatClickEnabled && !isDemoPlaying) {
        const beatMs = 60000 / getEffectiveBpm();
        waitPulseTimer = setInterval(() => {
            if (mode !== 'wait' || !beatClickEnabled || isDemoPlaying) return;
            waitPulseBeat = (waitPulseBeat + 1) % 4;
            highlightBeatDot(waitPulseBeat);
            // Only emit sound after user has interacted with audio context
            if (audio.audioCtx && audio.audioCtx.state === 'running') {
                audio.playClick(waitPulseBeat === 0);
            }
        }, beatMs);
    }
}

// --- Build Interactive 1-Hand Piano Keyboard (C4 to D5) ---
const keyElements = {};

function buildKeyboard() {
    keyboardEl.innerHTML = '';
    const whiteKeys = PIANO_KEYS.filter(k => !k.isBlack);
    const blackKeys = PIANO_KEYS.filter(k => k.isBlack);
    const whiteCount = whiteKeys.length;

    whiteKeys.forEach((k) => {
        const btn = document.createElement('button');
        btn.className = 'white-key';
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
        const leftPercent = ((leftWhiteIdx + 1) / whiteCount) * 100 - 3.7;
        const btn = document.createElement('button');
        btn.className = 'black-key';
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
        el.classList.remove('target');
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

    calloutNote.textContent = keyInfo ? keyInfo.label : target.note;
    calloutNote.style.background = keyInfo ? keyInfo.color : '#38bdf8';
    calloutLyric.textContent = `"${target.lyric}"`;
    calloutHint.textContent = target.natural
        ? `C Natural! (White key) • ${FINGER_NAMES[target.finger] || ''}`
        : (FINGER_NAMES[target.finger] || target.note);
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
    if (streak > 0 && streak % 8 === 0) {
        showToast(`🔥 ${streak} in a row!`, 'good');
    } else {
        showToast(viaMic ? `✓ ${keyInfo.label}!` : `✓ ${keyInfo.label}`, 'good');
    }

    currentIndex++;
    updateHud();

    if (currentIndex >= notes.length) {
        showCelebration();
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

function handleMicPitch({ noteInfo, rms, confidence, isAttack }) {
    const meterPct = Math.min(100, Math.round(rms * 550));
    micMeterFill.style.width = `${meterPct}%`;

    if (!noteInfo || confidence < 0.72) {
        silentFramesSinceHit++;
        if (silentFramesSinceHit > 6) {
            micStatusText.textContent = 'Listening... play your piano!';
        }
        return;
    }

    micStatusText.textContent = `Hearing: ${noteInfo.note} (${noteInfo.freq} Hz)`;

    if (isDemoPlaying || currentIndex >= notes.length) return;

    const target = notes[currentIndex];
    // In Tempo Mode, only match if the note is approaching the playhead (within 1.2 beats)
    if (mode === 'tempo' && target.startBeat - playheadBeat > 1.2) {
        return;
    }

    const now = performance.now();
    const isSameNoteAsLastHit = lastMatchedPitchClass === noteInfo.pitchClass;

    const minCooldown = isSameNoteAsLastHit
        ? (isAttack || silentFramesSinceHit >= 3 ? 210 : 520)
        : 140;

    if (pitchMatchesTarget(noteInfo.note, target.note)) {
        if (now - lastMatchedTime >= minCooldown) {
            lastMatchedTime = now;
            lastMatchedPitchClass = noteInfo.pitchClass;
            silentFramesSinceHit = 0;
            advanceNote(true);
        }
    } else {
        silentFramesSinceHit = 0;
        if (keyElements[noteInfo.note] && noteInfo.note !== lastWrongNote) {
            lastWrongNote = noteInfo.note;
            flashKey(noteInfo.note, 'heard-wrong');
            if (wrongFlashTimer) clearTimeout(wrongFlashTimer);
            wrongFlashTimer = setTimeout(() => { lastWrongNote = null; }, 350);
        }
    }
}

// --- Demo Playback ("Listen First") ---
function stopDemo() {
    isDemoPlaying = false;
    if (demoTimeout) {
        clearTimeout(demoTimeout);
        demoTimeout = null;
    }
    demoBtn.textContent = '▶ Listen';
    syncWaitPulse();
}

function startDemo() {
    if (isDemoPlaying) {
        stopDemo();
        return;
    }
    stopWaitPulse();
    audio.ensureAudioContext();
    isDemoPlaying = true;
    demoBtn.textContent = '⏹ Stop';

    if (currentIndex >= notes.length) {
        currentIndex = 0;
        playheadBeat = -1.0;
    } else {
        playheadBeat = notes[currentIndex].startBeat;
    }
    lastClickedBeatInt = Math.floor(playheadBeat) - 1;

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

    playStep();
}

// --- Celebration Modal ---
function showCelebration() {
    stopDemo();
    stopWaitPulse();
    const pct = notes.length > 0 ? Math.round((hits / notes.length) * 100) : 100;
    modalStars.textContent = pct >= 90 ? '⭐⭐⭐' : pct >= 65 ? '⭐⭐' : '⭐';
    modalTitle.textContent = pct >= 90 ? 'Sunday Ready! 🎉' : 'Great Practice! 🎹';
    modalSummary.textContent = `You finished ${SECTIONS[currentSectionKey].name} with ${hits}/${notes.length} notes hit and a best streak of ${bestStreak}!`;

    const order = ['v1', 'v2', 'v3', 'full'];
    const nextIdx = order.indexOf(currentSectionKey) + 1;
    if (nextIdx < order.length) {
        modalNextBtn.classList.remove('hidden');
        modalNextBtn.textContent = `Try ${SECTIONS[order[nextIdx]].name.split(' ')[0]} ${SECTIONS[order[nextIdx]].name.split(' ')[1] || ''} →`;
    } else {
        modalNextBtn.classList.add('hidden');
    }

    celebrationModal.classList.remove('hidden');
}

function resetSection(sectionKey = currentSectionKey) {
    stopDemo();
    celebrationModal.classList.add('hidden');
    currentSectionKey = sectionKey;
    sectionSelect.value = sectionKey;
    notes = prepareSectionNotes(sectionKey);
    currentIndex = 0;
    hits = 0;
    streak = 0;
    bestStreak = 0;

    // Count-in: 4 beats in Tempo Mode, 1.5-beat smooth glide in Wait Mode
    playheadBeat = mode === 'tempo' ? -4.0 : -1.5;
    lastClickedBeatInt = Math.floor(playheadBeat) - 1;
    lastFrameTime = performance.now();

    updateKeyboardHighlight();
    updateHud();
    syncWaitPulse();
}

// --- Scrolling Musical Staff Renderer (60fps SimplyPiano Beat Timeline) ---
function staffPosToY(staffPos, canvasHeight) {
    const lineSpacing = Math.min(24, Math.max(15, canvasHeight * 0.085));
    const step = lineSpacing / 2;
    const bottomLineY = canvasHeight * 0.56;
    return bottomLineY - staffPos * step;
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

    // --- Advance Playhead Beat smoothly ---
    if (isDemoPlaying) {
        playheadBeat += dtSec * beatsPerSec;
        const currBeatInt = Math.floor(playheadBeat);
        if (currBeatInt > lastClickedBeatInt) {
            lastClickedBeatInt = currBeatInt;
            triggerBeatClick(currBeatInt);
        }
    } else if (mode === 'tempo' && currentIndex < notes.length) {
        // Continuous SimplyPiano Tempo Scroll with live metronome beat clicks!
        playheadBeat += dtSec * beatsPerSec;
        const currBeatInt = Math.floor(playheadBeat);
        if (currBeatInt > lastClickedBeatInt) {
            lastClickedBeatInt = currBeatInt;
            triggerBeatClick(currBeatInt);
        }

        // If a note passes past the playhead grace window (0.65 beats late), advance to the next note
        if (targetNote && playheadBeat > targetNote.startBeat + 0.65) {
            streak = 0;
            currentIndex++;
            updateHud();
            if (currentIndex >= notes.length) {
                showCelebration();
            } else {
                updateKeyboardHighlight();
            }
        }
    } else if (mode === 'wait' && targetNote) {
        // Smooth SimplyPiano Wait Mode: glides continuously at tempo until the next note hits the Playhead Line, then waits!
        if (playheadBeat < targetNote.startBeat) {
            playheadBeat = Math.min(targetNote.startBeat, playheadBeat + dtSec * beatsPerSec * 1.35);
        } else {
            playheadBeat += (targetNote.startBeat - playheadBeat) * 0.25;
        }
    }

    const rect = canvas.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;

    ctx.clearRect(0, 0, w, h);

    const lineSpacing = Math.min(24, Math.max(15, h * 0.085));
    const playheadX = Math.min(185, Math.max(115, w * 0.23));
    const pixelsPerBeat = Math.min(115, Math.max(76, w * 0.115));

    // 1. Draw Scrolling Vertical Beat Grid Lines & Measure Barlines (SimplyPiano style!)
    const firstVisibleBeat = Math.floor(playheadBeat - 2);
    const lastVisibleBeat = Math.ceil(playheadBeat + (w - playheadX) / pixelsPerBeat + 1);
    const topStaffY = staffPosToY(8, h);
    const botStaffY = staffPosToY(0, h);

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
        ctx.lineTo(bx, botStaffY + 12);
        ctx.stroke();

        // Subtle beat numbers (1, 2, 3, 4) along top of grid
        const beatLabel = (((b % 4) + 4) % 4) + 1;
        ctx.fillStyle = isMeasureLine ? 'rgba(251, 191, 36, 0.55)' : 'rgba(148, 163, 184, 0.32)';
        ctx.font = `bold ${isMeasureLine ? 11 : 10}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(String(beatLabel), bx, topStaffY - 22);
    }

    // 2. Draw 5 Staff Lines (E4, G4, B4, D5, F5 -> staffPos 0, 2, 4, 6, 8)
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.36)';
    ctx.lineWidth = 1.5;
    for (let line = 0; line < 5; line++) {
        const y = staffPosToY(line * 2, h);
        ctx.beginPath();
        ctx.moveTo(16, y);
        ctx.lineTo(w - 16, y);
        ctx.stroke();
    }

    // 3. Treble Clef + Key of D Signature (F#5 and C#5)
    ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
    ctx.font = `${Math.round(lineSpacing * 3.8)}px Georgia, serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('𝄞', 22, staffPosToY(3.4, h));

    ctx.font = `bold ${Math.round(lineSpacing * 1.15)}px system-ui, sans-serif`;
    ctx.fillStyle = '#eab308';
    ctx.fillText('♯', 66, staffPosToY(8, h));
    ctx.fillText('♯', 80, staffPosToY(5, h));

    // 4. SimplyPiano Approaching Playhead Line & Hit Zone
    const beatPulsePhase = 1 - (Math.abs(playheadBeat - Math.round(playheadBeat)) * 2);
    const glowAlpha = 0.14 + Math.max(0, beatPulsePhase) * 0.12;
    const grad = ctx.createLinearGradient(playheadX - 28, 0, playheadX + 28, 0);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    grad.addColorStop(0.5, `rgba(56, 189, 248, ${glowAlpha})`);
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

    // Count-in indicator when playheadBeat < 0 in Tempo Mode
    if (mode === 'tempo' && playheadBeat < 0) {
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

        // Chord symbol above staff on chord change
        if (i === 0 || item.chord !== notes[i - 1].chord) {
            ctx.fillStyle = isPast ? 'rgba(148,163,184,0.35)' : '#38bdf8';
            ctx.font = 'bold 13px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(item.chord, x, staffPosToY(10.6, h));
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

        // Pulsing ring when the active note is right at or approaching the playhead line
        if (isCurrent) {
            const distBeats = Math.abs(item.startBeat - playheadBeat);
            const ringScale = distBeats < 0.35 ? 10 : 6;
            ctx.beginPath();
            ctx.arc(x, y, radiusX + ringScale, 0, Math.PI * 2);
            ctx.fillStyle = distBeats < 0.35 ? 'rgba(56, 189, 248, 0.25)' : 'rgba(255, 255, 255, 0.12)';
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

        // Lyric syllable below staff
        const lyricY = staffPosToY(-3.3, h);
        ctx.fillStyle = isCurrent ? '#ffffff' : isPast ? 'rgba(148,163,184,0.4)' : '#cbd5e1';
        ctx.font = `${isCurrent ? '800 17px' : '600 14px'} system-ui, sans-serif`;
        ctx.fillText(item.lyric, x, lyricY);

        // Finger hint
        if (showFingers && item.finger) {
            ctx.fillStyle = isCurrent ? '#fde047' : 'rgba(148,163,184,0.55)';
            ctx.font = 'bold 11px system-ui, sans-serif';
            ctx.fillText(`(${item.finger})`, x, lyricY + 18);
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

// --- Event Listeners ---
micBtn.addEventListener('click', async () => {
    if (micActive) {
        audio.stopMicrophone();
        micActive = false;
        micBtn.textContent = '🎤 Turn On Mic';
        micBtn.classList.remove('active');
        micBtn.classList.add('pulse');
        micDot.classList.remove('live');
        micStatusText.textContent = 'Mic off — tap "Turn On Mic" or tap keys below';
        micMeterFill.style.width = '0%';
        return;
    }

    try {
        micStatusText.textContent = 'Requesting iPad microphone permission...';
        await audio.startMicrophone(handleMicPitch);
        micActive = true;
        micBtn.textContent = '🎤 Mic On';
        micBtn.classList.add('active');
        micBtn.classList.remove('pulse');
        micDot.classList.add('live');
        micStatusText.textContent = 'Listening... play your piano!';
    } catch (err) {
        micStatusText.textContent = `Mic blocked: ${err.message}`;
        alert('Could not access the microphone. On iPad Safari, make sure Microphone access is allowed in Settings → Safari.');
    }
});

beatToggleBtn.addEventListener('click', () => {
    audio.ensureAudioContext();
    beatClickEnabled = !beatClickEnabled;
    beatToggleBtn.textContent = beatClickEnabled ? '🥁 Beat: ON' : '🥁 Beat: OFF';
    beatToggleBtn.classList.toggle('beat-on', beatClickEnabled);
    syncWaitPulse();
});

sectionSelect.addEventListener('change', (e) => resetSection(e.target.value));
restartBtn.addEventListener('click', () => resetSection(currentSectionKey));
demoBtn.addEventListener('click', startDemo);

modeWaitBtn.addEventListener('click', () => {
    mode = 'wait';
    modeWaitBtn.classList.add('active');
    modeTempoBtn.classList.remove('active');
    syncWaitPulse();
});

modeTempoBtn.addEventListener('click', () => {
    audio.ensureAudioContext();
    mode = 'tempo';
    modeTempoBtn.classList.add('active');
    modeWaitBtn.classList.remove('active');
    stopWaitPulse();
    // Give a 4-beat count-in if starting at the beginning
    if (currentIndex === 0) {
        playheadBeat = -4.0;
        lastClickedBeatInt = -5;
    } else if (notes[currentIndex]) {
        playheadBeat = notes[currentIndex].startBeat - 2.0;
        lastClickedBeatInt = Math.floor(playheadBeat) - 1;
    }
    lastFrameTime = performance.now();
});

tempoSlider.addEventListener('input', (e) => {
    tempoPercent = Number(e.target.value);
    tempoVal.textContent = String(tempoPercent);
    tempoBpmVal.textContent = String(getEffectiveBpm());
    syncWaitPulse();
});

octaveFlexCheck.addEventListener('change', (e) => { octaveFlex = e.target.checked; });
showFingersCheck.addEventListener('change', (e) => {
    showFingers = e.target.checked;
    updateKeyboardHighlight();
});

modalReplayBtn.addEventListener('click', () => resetSection(currentSectionKey));
modalNextBtn.addEventListener('click', () => {
    const order = ['v1', 'v2', 'v3', 'full'];
    const nextIdx = order.indexOf(currentSectionKey) + 1;
    if (nextIdx < order.length) {
        resetSection(order[nextIdx]);
    }
});

window.addEventListener('resize', resizeCanvas);

// --- Init ---
beatToggleBtn.classList.add('beat-on');
tempoBpmVal.textContent = String(getEffectiveBpm());
buildKeyboard();
resizeCanvas();
resetSection('v1');
requestAnimationFrame(renderStaff);
