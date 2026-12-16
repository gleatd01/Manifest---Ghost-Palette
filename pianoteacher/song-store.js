/**
 * Pure Client-Side IndexedDB Song Library + Public-Domain Starter Songs
 * Zero copyrighted music is shipped here; all user-uploaded sheet music stays strictly in the user's browser IndexedDB.
 */

export const KEYBOARD_KEYS = [
    // Left-Hand Bass Octave (C3 - B3), bassPos relative to G2=0 (G2=0, B2=2, D3=4, F3=6, A3=8)
    { note: 'C3',  midi: 48, freq: 130.81, isBlack: false, label: 'C',  bassPos: 3,  color: '#a855f7', hand: 'L' },
    { note: 'C#3', midi: 49, freq: 138.59, isBlack: true,  label: 'C♯', bassPos: 3,  color: '#64748b', hand: 'L' },
    { note: 'D3',  midi: 50, freq: 146.83, isBlack: false, label: 'D',  bassPos: 4,  color: '#ef4444', hand: 'L' },
    { note: 'D#3', midi: 51, freq: 155.56, isBlack: true,  label: 'D♯', bassPos: 4,  color: '#64748b', hand: 'L' },
    { note: 'E3',  midi: 52, freq: 164.81, isBlack: false, label: 'E',  bassPos: 5,  color: '#f97316', hand: 'L' },
    { note: 'F3',  midi: 53, freq: 174.61, isBlack: false, label: 'F',  bassPos: 6,  color: '#eab308', hand: 'L' },
    { note: 'F#3', midi: 54, freq: 185.00, isBlack: true,  label: 'F♯', bassPos: 6,  color: '#eab308', hand: 'L' },
    { note: 'G3',  midi: 55, freq: 196.00, isBlack: false, label: 'G',  bassPos: 7,  color: '#22c55e', hand: 'L' },
    { note: 'G#3', midi: 56, freq: 207.65, isBlack: true,  label: 'G♯', bassPos: 7,  color: '#64748b', hand: 'L' },
    { note: 'A3',  midi: 57, freq: 220.00, isBlack: false, label: 'A',  bassPos: 8,  color: '#06b6d4', hand: 'L' },
    { note: 'A#3', midi: 58, freq: 233.08, isBlack: true,  label: 'A♯', bassPos: 8,  color: '#64748b', hand: 'L' },
    { note: 'B3',  midi: 59, freq: 246.94, isBlack: false, label: 'B',  bassPos: 9,  color: '#3b82f6', hand: 'L' },

    // Right-Hand Range (C4 - G5), staffPos relative to E4=0 (E4=0, G4=2, B4=4, D5=6, F5=8)
    { note: 'C4',  midi: 60, freq: 261.63, isBlack: false, label: 'C',  staffPos: -2, color: '#a855f7', hand: 'R' },
    { note: 'C#4', midi: 61, freq: 277.18, isBlack: true,  label: 'C♯', staffPos: -2, color: '#8b5cf6', hand: 'R' },
    { note: 'D4',  midi: 62, freq: 293.66, isBlack: false, label: 'D',  staffPos: -1, color: '#ef4444', hand: 'R' },
    { note: 'D#4', midi: 63, freq: 311.13, isBlack: true,  label: 'D♯', staffPos: -1, color: '#f43f5e', hand: 'R' },
    { note: 'E4',  midi: 64, freq: 329.63, isBlack: false, label: 'E',  staffPos: 0,  color: '#f97316', hand: 'R' },
    { note: 'F4',  midi: 65, freq: 349.23, isBlack: false, label: 'F',  staffPos: 1,  color: '#eab308', hand: 'R' },
    { note: 'F#4', midi: 66, freq: 369.99, isBlack: true,  label: 'F♯', staffPos: 1,  color: '#eab308', hand: 'R' },
    { note: 'G4',  midi: 67, freq: 392.00, isBlack: false, label: 'G',  staffPos: 2,  color: '#22c55e', hand: 'R' },
    { note: 'G#4', midi: 68, freq: 415.30, isBlack: true,  label: 'G♯', staffPos: 2,  color: '#10b981', hand: 'R' },
    { note: 'A4',  midi: 69, freq: 440.00, isBlack: false, label: 'A',  staffPos: 3,  color: '#06b6d4', hand: 'R' },
    { note: 'A#4', midi: 70, freq: 466.16, isBlack: true,  label: 'A♯', staffPos: 3,  color: '#0ea5e9', hand: 'R' },
    { note: 'B4',  midi: 71, freq: 493.88, isBlack: false, label: 'B',  staffPos: 4,  color: '#3b82f6', hand: 'R' },
    { note: 'C5',  midi: 72, freq: 523.25, isBlack: false, label: 'C',  staffPos: 5,  color: '#a855f7', hand: 'R' },
    { note: 'C#5', midi: 73, freq: 554.37, isBlack: true,  label: 'C♯', staffPos: 5,  color: '#8b5cf6', hand: 'R' },
    { note: 'D5',  midi: 74, freq: 587.33, isBlack: false, label: 'D',  staffPos: 6,  color: '#ef4444', hand: 'R' },
    { note: 'D#5', midi: 75, freq: 622.25, isBlack: true,  label: 'D♯', staffPos: 6,  color: '#f43f5e', hand: 'R' },
    { note: 'E5',  midi: 76, freq: 659.25, isBlack: false, label: 'E',  staffPos: 7,  color: '#f97316', hand: 'R' },
    { note: 'F5',  midi: 77, freq: 698.46, isBlack: false, label: 'F',  staffPos: 8,  color: '#eab308', hand: 'R' },
    { note: 'F#5', midi: 78, freq: 739.99, isBlack: true,  label: 'F♯', staffPos: 8,  color: '#eab308', hand: 'R' },
    { note: 'G5',  midi: 79, freq: 783.99, isBlack: false, label: 'G',  staffPos: 9,  color: '#22c55e', hand: 'R' }
];

export const RH_KEYS = KEYBOARD_KEYS.filter(k => k.hand === 'R');
export const KEY_MAP = Object.fromEntries(KEYBOARD_KEYS.map(k => [k.note, k]));

export const CHORD_ROOT_TO_LH = {
    'C':  { note: 'C3',  finger: 5 },
    'C#': { note: 'C#3', finger: 4 },
    'Db': { note: 'C#3', finger: 4 },
    'D':  { note: 'D3',  finger: 4 },
    'D#': { note: 'D#3', finger: 3 },
    'Eb': { note: 'D#3', finger: 3 },
    'E':  { note: 'E3',  finger: 3 },
    'F':  { note: 'F3',  finger: 2 },
    'F#': { note: 'F#3', finger: 2 },
    'Gb': { note: 'F#3', finger: 2 },
    'G':  { note: 'G3',  finger: 1 },
    'G#': { note: 'G#3', finger: 1 },
    'Ab': { note: 'G#3', finger: 1 },
    'A':  { note: 'A3',  finger: 1 },
    'A#': { note: 'A#3', finger: 1 },
    'Bb': { note: 'A#3', finger: 1 },
    'B':  { note: 'B3',  finger: 1 }
};

export function chordSymbolToLh(chordStr) {
    if (!chordStr) return { note: 'C3', finger: 5 };
    // Check slash bass first (e.g. D/F# -> F#3)
    const slashMatch = chordStr.match(/\/([A-G][#b♯♭]?)/);
    const rootRaw = slashMatch ? slashMatch[1] : (chordStr.match(/^([A-G][#b♯♭]?)/)?.[1] || 'C');
    const normalized = rootRaw.replace('♯', '#').replace('♭', 'b');
    return CHORD_ROOT_TO_LH[normalized] || { note: 'C3', finger: 5 };
}

/**
 * Auto-assign comfortable 1..5 right-hand finger numbers and left-hand bass attacks
 */
export function enrichSongNotes(rawNotes, defaultKeySharps = 0) {
    if (!rawNotes || rawNotes.length === 0) return [];

    // Estimate median MIDI to map comfortable 1-5 hand position
    const midis = rawNotes.map(n => KEY_MAP[n.note]?.midi || 64).sort((a, b) => a - b);
    const baseMidi = midis[Math.floor(midis.length * 0.2)] || 60;

    let prevChord = null;
    let beatAccum = 0;

    return rawNotes.map((item, idx) => {
        const keyInfo = KEY_MAP[item.note] || KEY_MAP['C4'];
        const autoFinger = Math.max(1, Math.min(5, Math.round((keyInfo.midi - baseMidi) / 2) + 1));
        const chord = item.chord || prevChord || (defaultKeySharps === 2 ? 'D' : defaultKeySharps === 1 ? 'G' : 'C');
        const lh = item.lhNote ? { note: item.lhNote, finger: item.lhFinger || 3 } : chordSymbolToLh(chord);
        const lhAttack = item.lhAttack !== undefined
            ? item.lhAttack
            : (idx === 0 || chord !== prevChord || Math.floor(beatAccum / 4) !== Math.floor((beatAccum - (rawNotes[idx - 1]?.beats || 0)) / 4));

        prevChord = chord;
        beatAccum += Number(item.beats) || 1;

        return {
            id: `n_${idx}`,
            note: keyInfo.note,
            beats: Math.max(0.25, Number(item.beats) || 1),
            lyric: item.lyric ?? '',
            chord,
            finger: item.finger || autoFinger,
            phrase: item.phrase || (Math.floor(beatAccum / 8) + 1),
            lhNote: KEY_MAP[lh.note] ? lh.note : 'C3',
            lhFinger: lh.finger || 3,
            lhAttack
        };
    });
}

// --- Public-Domain Starter Songs (Zero Copyright Restrictions) ---
export const STARTER_SONGS = [
    {
        id: 'pd_ode_to_joy',
        title: 'Ode to Joy (Beethoven • Public Domain)',
        key: 'C Major',
        sharps: 0,
        bpm: 100,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'E4', beats: 1, lyric: 'Joy-', chord: 'C', finger: 3 },
            { note: 'E4', beats: 1, lyric: 'ful,', chord: 'C', finger: 3 },
            { note: 'F4', beats: 1, lyric: 'joy-', chord: 'C', finger: 4 },
            { note: 'G4', beats: 1, lyric: 'ful',  chord: 'C', finger: 5 },
            { note: 'G4', beats: 1, lyric: 'we',   chord: 'G', finger: 5 },
            { note: 'F4', beats: 1, lyric: 'a-',   chord: 'G', finger: 4 },
            { note: 'E4', beats: 1, lyric: 'dore', chord: 'G', finger: 3 },
            { note: 'D4', beats: 1, lyric: 'Thee', chord: 'G', finger: 2 },
            { note: 'C4', beats: 1, lyric: 'God',  chord: 'C', finger: 1 },
            { note: 'C4', beats: 1, lyric: 'of',   chord: 'C', finger: 1 },
            { note: 'D4', beats: 1, lyric: 'glo-', chord: 'C', finger: 2 },
            { note: 'E4', beats: 1, lyric: 'ry',   chord: 'C', finger: 3 },
            { note: 'E4', beats: 1.5, lyric: 'Lord', chord: 'G', finger: 3 },
            { note: 'D4', beats: 0.5, lyric: 'of',   chord: 'G', finger: 2 },
            { note: 'D4', beats: 2, lyric: 'love!', chord: 'G', finger: 2 },

            { note: 'E4', beats: 1, lyric: 'Hearts', chord: 'C', finger: 3 },
            { note: 'E4', beats: 1, lyric: 'un-',    chord: 'C', finger: 3 },
            { note: 'F4', beats: 1, lyric: 'fold',   chord: 'C', finger: 4 },
            { note: 'G4', beats: 1, lyric: 'like',   chord: 'C', finger: 5 },
            { note: 'G4', beats: 1, lyric: 'flow-',  chord: 'G', finger: 5 },
            { note: 'F4', beats: 1, lyric: 'ers',    chord: 'G', finger: 4 },
            { note: 'E4', beats: 1, lyric: 'be-',    chord: 'G', finger: 3 },
            { note: 'D4', beats: 1, lyric: 'fore',   chord: 'G', finger: 2 },
            { note: 'C4', beats: 1, lyric: 'Thee',   chord: 'C', finger: 1 },
            { note: 'C4', beats: 1, lyric: 'hail',   chord: 'C', finger: 1 },
            { note: 'D4', beats: 1, lyric: 'Thee',   chord: 'G', finger: 2 },
            { note: 'E4', beats: 1, lyric: 'as',     chord: 'G', finger: 3 },
            { note: 'D4', beats: 1.5, lyric: 'the',  chord: 'G', finger: 2 },
            { note: 'C4', beats: 0.5, lyric: 'sun',  chord: 'C', finger: 1 },
            { note: 'C4', beats: 2, lyric: 'above!', chord: 'C', finger: 1 }
        ], 0)
    },
    {
        id: 'pd_twinkle',
        title: 'Twinkle, Twinkle, Little Star (Public Domain)',
        key: 'C Major',
        sharps: 0,
        bpm: 92,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'C4', beats: 1, lyric: 'Twin-', chord: 'C', finger: 1 },
            { note: 'C4', beats: 1, lyric: 'kle',   chord: 'C', finger: 1 },
            { note: 'G4', beats: 1, lyric: 'twin-', chord: 'C', finger: 5 },
            { note: 'G4', beats: 1, lyric: 'kle',   chord: 'C', finger: 5 },
            { note: 'A4', beats: 1, lyric: 'lit-',  chord: 'F', finger: 5 },
            { note: 'A4', beats: 1, lyric: 'tle',   chord: 'F', finger: 5 },
            { note: 'G4', beats: 2, lyric: 'star,', chord: 'C', finger: 4 },
            { note: 'F4', beats: 1, lyric: 'How',   chord: 'F', finger: 4 },
            { note: 'F4', beats: 1, lyric: 'I',     chord: 'F', finger: 4 },
            { note: 'E4', beats: 1, lyric: 'won-',  chord: 'C', finger: 3 },
            { note: 'E4', beats: 1, lyric: 'der',   chord: 'C', finger: 3 },
            { note: 'D4', beats: 1, lyric: 'what',  chord: 'G', finger: 2 },
            { note: 'D4', beats: 1, lyric: 'you',   chord: 'G', finger: 2 },
            { note: 'C4', beats: 2, lyric: 'are!',  chord: 'C', finger: 1 }
        ], 0)
    }
];

// --- Pure Client-Side IndexedDB Storage ---
const DB_NAME = 'PianoTeacherLocalSongsDB';
const DB_VERSION = 1;
const STORE_NAME = 'user_songs';

function openLocalSongsDB() {
    return new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}

export async function getAllLocalUserSongs() {
    try {
        const db = await openLocalSongsDB();
        return await new Promise((resolve, reject) => {
            const tx = db.transaction(STORE_NAME, 'readonly');
            const store = tx.objectStore(STORE_NAME);
            const req = store.getAll();
            req.onsuccess = () => {
                const list = (req.result || []).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
                resolve(list);
            };
            req.onerror = () => reject(req.error);
        });
    } catch (e) {
        console.warn('IndexedDB read fallback:', e);
        return [];
    }
}

export async function saveLocalUserSong(song) {
    const db = await openLocalSongsDB();
    const record = {
        ...song,
        id: song.id || ('local_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
        isBuiltIn: false,
        createdAt: song.createdAt || Date.now(),
        notes: enrichSongNotes(song.notes, song.sharps || 0)
    };
    await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
    return record;
}

export async function deleteLocalUserSong(songId) {
    const db = await openLocalSongsDB();
    await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(songId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}
