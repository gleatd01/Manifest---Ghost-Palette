import { PIANO_KEYS, KEY_MAP, SECTIONS, SONG_META } from './song-data.js';
import { PianoAudioEngine } from './audio-engine.js';

const audio = new PianoAudioEngine();

// --- App State ---
let currentSectionKey = 'v1';
let notes = SECTIONS.v1.notes;
let currentIndex = 0;
let mode = 'wait'; // 'wait' (SimplyPiano Wait Mode) | 'tempo'
let tempoPercent = 75;
let octaveFlex = true;
let showFingers = true;

let streak = 0;
let bestStreak = 0;
let hits = 0;
let isDemoPlaying = false;
let demoTimeout = null;
let tempoRafId = null;
let lastTempoTimestamp = 0;

// Smooth visual scroll offset (in note indices)
let visualIndex = 0;
let particles = [];

// Microphone validation & repeated-note debounce state
let micActive = false;
let lastMatchedTime = 0;
let lastMatchedPitchClass = null;
let silentFramesSinceHit = 0;
let lastWrongNote = null;
let wrongFlashTimer = null;
let rightFlashTimer = null;

// --- DOM References ---
const canvas = document.getElementById('staffCanvas');
const ctx = canvas.getContext('2d');
const keyboardEl = document.getElementById('pianoKeyboard');
const sectionSelect = document.getElementById('sectionSelect');
const modeWaitBtn = document.getElementById('modeWaitBtn');
const modeTempoBtn = document.getElementById('modeTempoBtn');
const tempoWrap = document.getElementById('tempoWrap');
const tempoSlider = document.getElementById('tempoSlider');
const tempoVal = document.getElementById('tempoVal');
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

// --- Build Interactive 1-Hand Piano Keyboard (C4 to D5) ---
const keyElements = {};

function buildKeyboard() {
    keyboardEl.innerHTML = '';
    const whiteKeys = PIANO_KEYS.filter(k => !k.isBlack);
    const blackKeys = PIANO_KEYS.filter(k => k.isBlack);
    const whiteCount = whiteKeys.length; // 9 white keys: C4..D5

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

    // Position black keys cleanly between their white key neighbors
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
    // Clear previous target badges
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

    // Update top target callout banner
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

    hits++;
    streak++;
    if (streak > bestStreak) bestStreak = streak;

    // Sparkles at playhead
    const rect = canvas.getBoundingClientRect();
    const keyInfo = KEY_MAP[target.note];
    const playheadX = Math.min(180, rect.width * 0.24);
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
    // Update live volume meter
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
    const now = performance.now();
    const isSameNoteAsLastHit = lastMatchedPitchClass === noteInfo.pitchClass;

    // Prevent one sustained note from double-triggering repeated notes (like "told me Pa")
    // Allow re-trigger if: different pitch class, OR brief silence occurred, OR new key attack detected, OR >480ms passed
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
        // Gently highlight the heard note on the keyboard if it's in range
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
}

function startDemo() {
    if (isDemoPlaying) {
        stopDemo();
        return;
    }
    stopTempoLoop();
    audio.ensureAudioContext();
    isDemoPlaying = true;
    demoBtn.textContent = '⏹ Stop';

    if (currentIndex >= notes.length) {
        currentIndex = 0;
        visualIndex = 0;
    }

    const playStep = () => {
        if (!isDemoPlaying || currentIndex >= notes.length) {
            stopDemo();
            return;
        }
        const item = notes[currentIndex];
        const keyInfo = KEY_MAP[item.note];
        const beatMs = (60000 / SONG_META.bpm) * (100 / Math.max(50, tempoPercent));
        const durMs = Math.max(180, item.beats * beatMs);

        updateKeyboardHighlight();
        if (keyInfo) {
            audio.playNote(keyInfo.freq, durMs / 1000, 0.3);
            flashKey(item.note, 'heard-right');
        }

        demoTimeout = setTimeout(() => {
            if (!isDemoPlaying) return;
            currentIndex++;
            updateHud();
            if (currentIndex >= notes.length) {
                stopDemo();
                currentIndex = 0;
                visualIndex = 0;
                updateKeyboardHighlight();
                updateHud();
            } else {
                playStep();
            }
        }, durMs);
    };

    playStep();
}

// --- Tempo Play-Along Mode ---
function stopTempoLoop() {
    if (tempoRafId) {
        cancelAnimationFrame(tempoRafId);
        tempoRafId = null;
    }
}

let beatAccumMs = 0;
function startTempoLoop() {
    stopTempoLoop();
    lastTempoTimestamp = performance.now();
    beatAccumMs = 0;

    const tick = (now) => {
        if (mode !== 'tempo' || isDemoPlaying || currentIndex >= notes.length) {
            tempoRafId = null;
            return;
        }
        const dt = now - lastTempoTimestamp;
        lastTempoTimestamp = now;

        const target = notes[currentIndex];
        const beatMs = (60000 / SONG_META.bpm) * (100 / tempoPercent);
        const noteMs = target.beats * beatMs;

        beatAccumMs += dt;
        if (beatAccumMs >= noteMs) {
            beatAccumMs -= noteMs;
            audio.playClick(target.beats >= 2);
            currentIndex++;
            if (currentIndex >= notes.length) {
                showCelebration();
                return;
            }
            updateKeyboardHighlight();
            updateHud();
        }
        tempoRafId = requestAnimationFrame(tick);
    };
    tempoRafId = requestAnimationFrame(tick);
}

// --- Celebration Modal ---
function showCelebration() {
    stopTempoLoop();
    stopDemo();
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
    stopTempoLoop();
    celebrationModal.classList.add('hidden');
    currentSectionKey = sectionKey;
    sectionSelect.value = sectionKey;
    notes = SECTIONS[sectionKey].notes;
    currentIndex = 0;
    visualIndex = 0;
    hits = 0;
    streak = 0;
    bestStreak = 0;
    updateKeyboardHighlight();
    updateHud();
    if (mode === 'tempo') startTempoLoop();
}

// --- Scrolling Musical Staff Renderer (60fps Canvas) ---
function staffPosToY(staffPos, canvasHeight) {
    // Center staff vertically. E4 (staffPos=0) is bottom line; F5 (staffPos=8) is top line.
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

function renderStaff() {
    const rect = canvas.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;

    ctx.clearRect(0, 0, w, h);

    // Smoothly interpolate visual scroll toward currentIndex
    visualIndex += (currentIndex - visualIndex) * 0.16;

    const lineSpacing = Math.min(24, Math.max(15, h * 0.085));
    const playheadX = Math.min(185, Math.max(110, w * 0.23));
    const noteSpacing = Math.min(108, Math.max(74, w * 0.11));

    // 1. Draw 5 Staff Lines (E4, G4, B4, D5, F5 -> staffPos 0, 2, 4, 6, 8)
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
    ctx.lineWidth = 1.5;
    for (let line = 0; line < 5; line++) {
        const y = staffPosToY(line * 2, h);
        ctx.beginPath();
        ctx.moveTo(16, y);
        ctx.lineTo(w - 16, y);
        ctx.stroke();
    }

    // 2. Treble Clef + Key of D Signature (F#5 and C#5)
    ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
    ctx.font = `${Math.round(lineSpacing * 3.8)}px Georgia, serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('𝄞', 22, staffPosToY(3.4, h));

    ctx.font = `bold ${Math.round(lineSpacing * 1.15)}px system-ui, sans-serif`;
    ctx.fillStyle = '#eab308';
    ctx.fillText('♯', 66, staffPosToY(8, h)); // F#
    ctx.fillText('♯', 80, staffPosToY(5, h)); // C#

    // 3. Glowing Playhead Zone
    const grad = ctx.createLinearGradient(playheadX - 24, 0, playheadX + 24, 0);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    grad.addColorStop(0.5, 'rgba(56, 189, 248, 0.16)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(playheadX - 24, 10, 48, h - 20);

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(playheadX, 14);
    ctx.lineTo(playheadX, h - 14);
    ctx.stroke();

    // 4. Draw Notes along the Scrolling Ribbon
    const startIdx = Math.max(0, Math.floor(visualIndex) - 2);
    const endIdx = Math.min(notes.length - 1, Math.ceil(visualIndex) + 11);

    for (let i = startIdx; i <= endIdx; i++) {
        const item = notes[i];
        const keyInfo = KEY_MAP[item.note];
        const x = playheadX + (i - visualIndex) * noteSpacing;
        const y = staffPosToY(keyInfo ? keyInfo.staffPos : 0, h);
        const isPast = i < currentIndex;
        const isCurrent = i === currentIndex;

        // Phrase divider barline when phrase changes
        if (i > 0 && item.phrase !== notes[i - 1].phrase) {
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(x - noteSpacing * 0.45, staffPosToY(8, h));
            ctx.lineTo(x - noteSpacing * 0.45, staffPosToY(0, h));
            ctx.stroke();
        }

        // Chord label above staff on phrase starts or chord changes
        if (i === 0 || item.chord !== notes[i - 1].chord) {
            ctx.fillStyle = isPast ? 'rgba(148,163,184,0.35)' : '#38bdf8';
            ctx.font = 'bold 13px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(item.chord, x, staffPosToY(10.3, h));
        }

        const radiusX = isCurrent ? lineSpacing * 0.62 : lineSpacing * 0.52;
        const radiusY = isCurrent ? lineSpacing * 0.46 : lineSpacing * 0.39;
        const color = isPast ? '#22c55e' : (keyInfo ? keyInfo.color : '#38bdf8');

        // Glow ring for active target note
        if (isCurrent) {
            ctx.beginPath();
            ctx.arc(x, y, radiusX + 8, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
            ctx.fill();
        }

        // Stem (up for notes below B4, down for B4+)
        const stemUp = (keyInfo ? keyInfo.staffPos : 0) < 4;
        ctx.strokeStyle = isPast ? 'rgba(34, 197, 94, 0.55)' : color;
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

        // Eighth-note flag for 0.5-beat notes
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

        // Notehead (hollow ring for half / dotted-half notes, solid for quarter / eighth)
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

        // Dotted half dot (e.g. "Come," = 3 beats)
        if (item.beats === 3) {
            ctx.beginPath();
            ctx.arc(x + radiusX + 7, y, 3.2, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.fill();
        }

        // Natural accidental sign for C5!
        if (item.natural) {
            ctx.fillStyle = '#c084fc';
            ctx.font = `bold ${Math.round(lineSpacing * 1.1)}px system-ui, sans-serif`;
            ctx.textAlign = 'right';
            ctx.fillText('♮', x - radiusX - 4, y + 1);
        }

        // Note name badge inside/above note
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${isCurrent ? 13 : 11}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(keyInfo ? keyInfo.label : item.note, x, y + 1);

        // Lyric syllable below the staff
        const lyricY = staffPosToY(-3.3, h);
        ctx.fillStyle = isCurrent ? '#ffffff' : isPast ? 'rgba(148,163,184,0.4)' : '#cbd5e1';
        ctx.font = `${isCurrent ? '800 17px' : '600 14px'} system-ui, sans-serif`;
        ctx.fillText(item.lyric, x, lyricY);

        // Finger number hint below lyric
        if (showFingers && item.finger) {
            ctx.fillStyle = isCurrent ? '#fde047' : 'rgba(148,163,184,0.55)';
            ctx.font = 'bold 11px system-ui, sans-serif';
            ctx.fillText(`(${item.finger})`, x, lyricY + 18);
        }
    }

    // 5. Render celebration sparkles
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

sectionSelect.addEventListener('change', (e) => resetSection(e.target.value));
restartBtn.addEventListener('click', () => resetSection(currentSectionKey));
demoBtn.addEventListener('click', startDemo);

modeWaitBtn.addEventListener('click', () => {
    mode = 'wait';
    modeWaitBtn.classList.add('active');
    modeTempoBtn.classList.remove('active');
    tempoWrap.classList.add('hidden');
    stopTempoLoop();
});

modeTempoBtn.addEventListener('click', () => {
    mode = 'tempo';
    modeTempoBtn.classList.add('active');
    modeWaitBtn.classList.remove('active');
    tempoWrap.classList.remove('hidden');
    audio.ensureAudioContext();
    startTempoLoop();
});

tempoSlider.addEventListener('input', (e) => {
    tempoPercent = Number(e.target.value);
    tempoVal.textContent = String(tempoPercent);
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
buildKeyboard();
resizeCanvas();
updateKeyboardHighlight();
updateHud();
requestAnimationFrame(renderStaff);
