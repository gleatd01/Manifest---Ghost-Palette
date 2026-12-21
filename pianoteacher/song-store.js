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
export function enrichSongNotes(rawNotes, defaultKeySharps = 0, beatsPerMeasure = 4) {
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
        const prevBeat = beatAccum - (Number(rawNotes[idx - 1]?.beats) || 0);
        const crossedMeasure = idx > 0 && Math.floor(beatAccum / beatsPerMeasure) !== Math.floor(prevBeat / beatsPerMeasure);
        const lhAttack = item.lhAttack !== undefined
            ? item.lhAttack
            : (idx === 0 || chord !== prevChord || crossedMeasure);

        prevChord = chord;
        beatAccum += Number(item.beats) || 1;

        return {
            id: `n_${idx}`,
            note: keyInfo.note,
            beats: Math.max(0.25, Number(item.beats) || 1),
            lyric: item.lyric ?? '',
            chord,
            finger: item.finger || autoFinger,
            phrase: item.phrase || 1,
            lhNote: KEY_MAP[lh.note] ? lh.note : 'C3',
            lhFinger: lh.finger || 3,
            lhAttack
        };
    });
}

// --- Public-Domain Starter Songs (100% Pre-1908 Public Domain • Zero Copyright Restrictions) ---
const RAW_STARTER_SONGS = [
    // =========================================================================
    // 1. Classical Masterpieces (Public Domain)
    // =========================================================================
    {
        id: 'pd_ode_to_joy',
        title: 'Ode to Joy (Beethoven, 1824)',
        category: '🎻 Public Domain • Classical Masterpieces',
        key: 'C Major',
        sharps: 0,
        beatsPerMeasure: 4,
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
        ], 0, 4)
    },
    {
        id: 'pd_fur_elise',
        title: 'Für Elise — Main Theme (Beethoven, 1810)',
        category: '🎻 Public Domain • Classical Masterpieces',
        key: 'A Minor',
        sharps: 0,
        beatsPerMeasure: 3,
        pickupBeats: 1,
        bpm: 86,
        isBuiltIn: true,
        notes: enrichSongNotes([
            // Pickup (beat 3)
            { note: 'E5',  beats: 0.5, lyric: '', chord: 'Am', finger: 5, lhAttack: false },
            { note: 'D#5', beats: 0.5, lyric: '', chord: 'Am', finger: 4, lhAttack: false },
            // A1
            { note: 'E5',  beats: 0.5, lyric: '', chord: 'Am', finger: 5, lhAttack: true },
            { note: 'D#5', beats: 0.5, lyric: '', chord: 'Am', finger: 4 },
            { note: 'E5',  beats: 0.5, lyric: '', chord: 'Am', finger: 5 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'Am', finger: 2 },
            { note: 'D5',  beats: 0.5, lyric: '', chord: 'Am', finger: 4 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'Am', finger: 3 },
            { note: 'A4',  beats: 1.5, lyric: '', chord: 'Am', finger: 1, lhAttack: true },
            { note: 'C4',  beats: 0.5, lyric: '', chord: 'Am', finger: 1 },
            { note: 'E4',  beats: 0.5, lyric: '', chord: 'Am', finger: 2 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'Am', finger: 4 },
            { note: 'B4',  beats: 1.5, lyric: '', chord: 'E',  finger: 5, lhAttack: true },
            { note: 'E4',  beats: 0.5, lyric: '', chord: 'E',  finger: 1 },
            { note: 'G#4', beats: 0.5, lyric: '', chord: 'E',  finger: 3 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'E',  finger: 4 },
            { note: 'C5',  beats: 2.0, lyric: '', chord: 'Am', finger: 5, lhAttack: true },
            { note: 'E5',  beats: 0.5, lyric: '', chord: 'Am', finger: 5 },
            { note: 'D#5', beats: 0.5, lyric: '', chord: 'Am', finger: 4 },
            // A2
            { note: 'E5',  beats: 0.5, lyric: '', chord: 'Am', finger: 5, lhAttack: true },
            { note: 'D#5', beats: 0.5, lyric: '', chord: 'Am', finger: 4 },
            { note: 'E5',  beats: 0.5, lyric: '', chord: 'Am', finger: 5 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'Am', finger: 2 },
            { note: 'D5',  beats: 0.5, lyric: '', chord: 'Am', finger: 4 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'Am', finger: 3 },
            { note: 'A4',  beats: 1.5, lyric: '', chord: 'Am', finger: 1, lhAttack: true },
            { note: 'C4',  beats: 0.5, lyric: '', chord: 'Am', finger: 1 },
            { note: 'E4',  beats: 0.5, lyric: '', chord: 'Am', finger: 2 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'Am', finger: 4 },
            { note: 'B4',  beats: 1.5, lyric: '', chord: 'E',  finger: 5, lhAttack: true },
            { note: 'E4',  beats: 0.5, lyric: '', chord: 'E',  finger: 1 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'E',  finger: 5 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'E',  finger: 4 },
            // Bridge into B phrase
            { note: 'A4',  beats: 1.5, lyric: '', chord: 'Am', finger: 3, lhAttack: true },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'Am', finger: 2 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'Am', finger: 3 },
            { note: 'D5',  beats: 0.5, lyric: '', chord: 'Am', finger: 4 },
            { note: 'E5',  beats: 1.5, lyric: '', chord: 'C',  finger: 5, lhAttack: true },
            { note: 'G4',  beats: 0.5, lyric: '', chord: 'C',  finger: 1 },
            { note: 'F5',  beats: 0.5, lyric: '', chord: 'C',  finger: 5 },
            { note: 'E5',  beats: 0.5, lyric: '', chord: 'C',  finger: 4 },
            { note: 'D5',  beats: 1.5, lyric: '', chord: 'G',  finger: 3, lhAttack: true },
            { note: 'F4',  beats: 0.5, lyric: '', chord: 'G',  finger: 1 },
            { note: 'E5',  beats: 0.5, lyric: '', chord: 'G',  finger: 5 },
            { note: 'D5',  beats: 0.5, lyric: '', chord: 'G',  finger: 4 },
            { note: 'C5',  beats: 1.5, lyric: '', chord: 'Am', finger: 3, lhAttack: true },
            { note: 'E4',  beats: 0.5, lyric: '', chord: 'Am', finger: 1 },
            { note: 'D5',  beats: 0.5, lyric: '', chord: 'Am', finger: 5 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'Am', finger: 4 },
            { note: 'B4',  beats: 2.0, lyric: '', chord: 'E',  finger: 3, lhAttack: true },
            { note: 'E5',  beats: 0.5, lyric: '', chord: 'E',  finger: 5 },
            { note: 'D#5', beats: 0.5, lyric: '', chord: 'E',  finger: 4 },
            // Final A return
            { note: 'E5',  beats: 0.5, lyric: '', chord: 'Am', finger: 5, lhAttack: true },
            { note: 'D#5', beats: 0.5, lyric: '', chord: 'Am', finger: 4 },
            { note: 'E5',  beats: 0.5, lyric: '', chord: 'Am', finger: 5 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'Am', finger: 2 },
            { note: 'D5',  beats: 0.5, lyric: '', chord: 'Am', finger: 4 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'Am', finger: 3 },
            { note: 'A4',  beats: 1.5, lyric: '', chord: 'Am', finger: 1, lhAttack: true },
            { note: 'C4',  beats: 0.5, lyric: '', chord: 'Am', finger: 1 },
            { note: 'E4',  beats: 0.5, lyric: '', chord: 'Am', finger: 2 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'Am', finger: 4 },
            { note: 'B4',  beats: 1.5, lyric: '', chord: 'E',  finger: 5, lhAttack: true },
            { note: 'E4',  beats: 0.5, lyric: '', chord: 'E',  finger: 1 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'E',  finger: 5 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'E',  finger: 4 },
            { note: 'A4',  beats: 3.0, lyric: '', chord: 'Am', finger: 3, lhAttack: true }
        ], 0, 3)
    },
    {
        id: 'pd_minuet_in_g',
        title: 'Minuet in G Major (Petzold / Bach Notebook, 1725)',
        category: '🎻 Public Domain • Classical Masterpieces',
        key: 'G Major',
        sharps: 1,
        beatsPerMeasure: 3,
        bpm: 96,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'D5',  beats: 1,   lyric: '', chord: 'G', finger: 5 },
            { note: 'G4',  beats: 0.5, lyric: '', chord: 'G', finger: 1 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'G', finger: 2 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'G', finger: 3 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'G', finger: 4 },
            { note: 'D5',  beats: 1,   lyric: '', chord: 'G', finger: 5 },
            { note: 'G4',  beats: 1,   lyric: '', chord: 'G', finger: 1 },
            { note: 'G4',  beats: 1,   lyric: '', chord: 'G', finger: 1 },
            { note: 'E5',  beats: 1,   lyric: '', chord: 'C', finger: 3 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'C', finger: 1 },
            { note: 'D5',  beats: 0.5, lyric: '', chord: 'C', finger: 2 },
            { note: 'E5',  beats: 0.5, lyric: '', chord: 'C', finger: 3 },
            { note: 'F#5', beats: 0.5, lyric: '', chord: 'C', finger: 4 },
            { note: 'G5',  beats: 1,   lyric: '', chord: 'G', finger: 5 },
            { note: 'G4',  beats: 1,   lyric: '', chord: 'G', finger: 1 },
            { note: 'G4',  beats: 1,   lyric: '', chord: 'G', finger: 1 },
            { note: 'C5',  beats: 1,   lyric: '', chord: 'C', finger: 4 },
            { note: 'D5',  beats: 0.5, lyric: '', chord: 'C', finger: 5 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'C', finger: 4 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'C', finger: 3 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'C', finger: 2 },
            { note: 'B4',  beats: 1,   lyric: '', chord: 'G', finger: 3 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'G', finger: 4 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'G', finger: 3 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'G', finger: 2 },
            { note: 'G4',  beats: 0.5, lyric: '', chord: 'G', finger: 1 },
            { note: 'F#4', beats: 1,   lyric: '', chord: 'D', finger: 2 },
            { note: 'G4',  beats: 0.5, lyric: '', chord: 'D', finger: 1 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'D', finger: 2 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'D', finger: 3 },
            { note: 'G4',  beats: 0.5, lyric: '', chord: 'D', finger: 1 },
            { note: 'A4',  beats: 3,   lyric: '', chord: 'D', finger: 2 },

            { note: 'D5',  beats: 1,   lyric: '', chord: 'G', finger: 5 },
            { note: 'G4',  beats: 0.5, lyric: '', chord: 'G', finger: 1 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'G', finger: 2 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'G', finger: 3 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'G', finger: 4 },
            { note: 'D5',  beats: 1,   lyric: '', chord: 'G', finger: 5 },
            { note: 'G4',  beats: 1,   lyric: '', chord: 'G', finger: 1 },
            { note: 'G4',  beats: 1,   lyric: '', chord: 'G', finger: 1 },
            { note: 'E5',  beats: 1,   lyric: '', chord: 'C', finger: 3 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'C', finger: 1 },
            { note: 'D5',  beats: 0.5, lyric: '', chord: 'C', finger: 2 },
            { note: 'E5',  beats: 0.5, lyric: '', chord: 'C', finger: 3 },
            { note: 'F#5', beats: 0.5, lyric: '', chord: 'C', finger: 4 },
            { note: 'G5',  beats: 1,   lyric: '', chord: 'G', finger: 5 },
            { note: 'G4',  beats: 1,   lyric: '', chord: 'G', finger: 1 },
            { note: 'G4',  beats: 1,   lyric: '', chord: 'G', finger: 1 },
            { note: 'C5',  beats: 1,   lyric: '', chord: 'C', finger: 4 },
            { note: 'D5',  beats: 0.5, lyric: '', chord: 'C', finger: 5 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'C', finger: 4 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'C', finger: 3 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'C', finger: 2 },
            { note: 'B4',  beats: 1,   lyric: '', chord: 'G', finger: 3 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'G', finger: 4 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'G', finger: 3 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'G', finger: 2 },
            { note: 'G4',  beats: 0.5, lyric: '', chord: 'G', finger: 1 },
            { note: 'A4',  beats: 1,   lyric: '', chord: 'D', finger: 3 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'D', finger: 4 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'D', finger: 3 },
            { note: 'G4',  beats: 0.5, lyric: '', chord: 'D', finger: 2 },
            { note: 'F#4', beats: 0.5, lyric: '', chord: 'D', finger: 1 },
            { note: 'G4',  beats: 3,   lyric: '', chord: 'G', finger: 2 }
        ], 1, 3)
    },
    {
        id: 'pd_canon_in_d',
        title: 'Canon in D — Theme (Pachelbel, c. 1680)',
        category: '🎻 Public Domain • Classical Masterpieces',
        key: 'D Major',
        sharps: 2,
        beatsPerMeasure: 4,
        bpm: 76,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'F#5', beats: 2, lyric: '', chord: 'D',   finger: 5 },
            { note: 'E5',  beats: 2, lyric: '', chord: 'A',   finger: 4 },
            { note: 'D5',  beats: 2, lyric: '', chord: 'Bm',  finger: 3 },
            { note: 'C#5', beats: 2, lyric: '', chord: 'F#m', finger: 2 },
            { note: 'B4',  beats: 2, lyric: '', chord: 'G',   finger: 1 },
            { note: 'A4',  beats: 2, lyric: '', chord: 'D',   finger: 1 },
            { note: 'B4',  beats: 2, lyric: '', chord: 'G',   finger: 2 },
            { note: 'C#5', beats: 2, lyric: '', chord: 'A',   finger: 3 },

            { note: 'D5',  beats: 1, lyric: '', chord: 'D',   finger: 4 },
            { note: 'F#5', beats: 1, lyric: '', chord: 'D',   finger: 5 },
            { note: 'A4',  beats: 1, lyric: '', chord: 'A',   finger: 1 },
            { note: 'C#5', beats: 1, lyric: '', chord: 'A',   finger: 3 },
            { note: 'B4',  beats: 1, lyric: '', chord: 'Bm',  finger: 2 },
            { note: 'D5',  beats: 1, lyric: '', chord: 'Bm',  finger: 4 },
            { note: 'F#4', beats: 1, lyric: '', chord: 'F#m', finger: 1 },
            { note: 'A4',  beats: 1, lyric: '', chord: 'F#m', finger: 2 },
            { note: 'G4',  beats: 1, lyric: '', chord: 'G',   finger: 1 },
            { note: 'B4',  beats: 1, lyric: '', chord: 'G',   finger: 3 },
            { note: 'F#4', beats: 1, lyric: '', chord: 'D',   finger: 1 },
            { note: 'A4',  beats: 1, lyric: '', chord: 'D',   finger: 2 },
            { note: 'G4',  beats: 1, lyric: '', chord: 'G',   finger: 1 },
            { note: 'B4',  beats: 1, lyric: '', chord: 'G',   finger: 3 },
            { note: 'A4',  beats: 1, lyric: '', chord: 'A',   finger: 2 },
            { note: 'C#5', beats: 1, lyric: '', chord: 'A',   finger: 4 },
            { note: 'D5',  beats: 4, lyric: '', chord: 'D',   finger: 5 }
        ], 2, 4)
    },
    {
        id: 'pd_new_world_largo',
        title: 'Largo — New World Symphony (Dvořák, 1893)',
        category: '🎻 Public Domain • Classical Masterpieces',
        key: 'C Major',
        sharps: 0,
        beatsPerMeasure: 4,
        bpm: 72,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'E4', beats: 1.5, lyric: 'Go-',   chord: 'C',  finger: 3 },
            { note: 'G4', beats: 0.5, lyric: 'ing',   chord: 'C',  finger: 5 },
            { note: 'G4', beats: 2,   lyric: 'home,', chord: 'C',  finger: 5 },
            { note: 'E4', beats: 1.5, lyric: 'go-',   chord: 'C',  finger: 3 },
            { note: 'D4', beats: 0.5, lyric: 'ing',   chord: 'C',  finger: 2 },
            { note: 'C4', beats: 2,   lyric: 'home,', chord: 'C',  finger: 1 },
            { note: 'D4', beats: 1,   lyric: 'I',     chord: 'G',  finger: 2 },
            { note: 'E4', beats: 1,   lyric: 'am',    chord: 'G',  finger: 3 },
            { note: 'G4', beats: 1.5, lyric: 'go-',   chord: 'G',  finger: 5 },
            { note: 'E4', beats: 0.5, lyric: 'ing',   chord: 'G',  finger: 3 },
            { note: 'D4', beats: 4,   lyric: 'home;', chord: 'G',  finger: 2 },

            { note: 'E4', beats: 1.5, lyric: 'Qui-',  chord: 'C',  finger: 3 },
            { note: 'G4', beats: 0.5, lyric: 'et',    chord: 'C',  finger: 5 },
            { note: 'G4', beats: 2,   lyric: 'like,', chord: 'C',  finger: 5 },
            { note: 'E4', beats: 1.5, lyric: 'some',  chord: 'Am', finger: 3 },
            { note: 'D4', beats: 0.5, lyric: 'still', chord: 'Am', finger: 2 },
            { note: 'C4', beats: 2,   lyric: 'day,',  chord: 'Am', finger: 1 },
            { note: 'D4', beats: 1,   lyric: 'I',     chord: 'G',  finger: 2 },
            { note: 'E4', beats: 1,   lyric: 'am',    chord: 'G',  finger: 3 },
            { note: 'D4', beats: 1.5, lyric: 'go-',   chord: 'G',  finger: 2 },
            { note: 'C4', beats: 0.5, lyric: 'ing',   chord: 'G',  finger: 1 },
            { note: 'C4', beats: 4,   lyric: 'home.', chord: 'C',  finger: 1 }
        ], 0, 4)
    },

    // =========================================================================
    // 2. Hymns & Christmas Carols (Public Domain)
    // =========================================================================
    {
        id: 'pd_amazing_grace',
        title: 'Amazing Grace (Newton, 1779 • New Britain, 1831)',
        category: '⛪ Public Domain • Hymns & Carols',
        key: 'G Major',
        sharps: 1,
        beatsPerMeasure: 3,
        pickupBeats: 1,
        bpm: 84,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'D4', beats: 1,   lyric: 'A-',     chord: 'G', finger: 1, lhAttack: false },
            { note: 'G4', beats: 2,   lyric: 'maz-',   chord: 'G', finger: 2, lhAttack: true },
            { note: 'B4', beats: 0.5, lyric: 'ing',    chord: 'G', finger: 4 },
            { note: 'G4', beats: 0.5, lyric: '',       chord: 'G', finger: 2 },
            { note: 'B4', beats: 2,   lyric: 'grace!', chord: 'G', finger: 4 },
            { note: 'A4', beats: 1,   lyric: 'How',    chord: 'D', finger: 3 },
            { note: 'G4', beats: 2,   lyric: 'sweet',  chord: 'C', finger: 2 },
            { note: 'E4', beats: 1,   lyric: 'the',    chord: 'C', finger: 1 },
            { note: 'D4', beats: 2,   lyric: 'sound',  chord: 'G', finger: 1 },
            { note: 'D4', beats: 1,   lyric: 'That',   chord: 'G', finger: 1 },

            { note: 'G4', beats: 2,   lyric: 'saved',  chord: 'G', finger: 2 },
            { note: 'B4', beats: 0.5, lyric: 'a',      chord: 'G', finger: 4 },
            { note: 'G4', beats: 0.5, lyric: '',       chord: 'G', finger: 2 },
            { note: 'B4', beats: 2,   lyric: 'wretch', chord: 'G', finger: 4 },
            { note: 'A4', beats: 1,   lyric: 'like',   chord: 'D', finger: 3 },
            { note: 'D5', beats: 5,   lyric: 'me!',    chord: 'D', finger: 5 },
            { note: 'B4', beats: 1,   lyric: 'I',      chord: 'D', finger: 4 },

            { note: 'D5', beats: 2,   lyric: 'once',   chord: 'G', finger: 5 },
            { note: 'B4', beats: 0.5, lyric: 'was',    chord: 'G', finger: 4 },
            { note: 'G4', beats: 0.5, lyric: '',       chord: 'G', finger: 2 },
            { note: 'B4', beats: 2,   lyric: 'lost,',  chord: 'G', finger: 4 },
            { note: 'A4', beats: 1,   lyric: 'but',    chord: 'D', finger: 3 },
            { note: 'G4', beats: 2,   lyric: 'now',    chord: 'C', finger: 2 },
            { note: 'E4', beats: 1,   lyric: 'am',     chord: 'C', finger: 1 },
            { note: 'D4', beats: 2,   lyric: 'found,', chord: 'G', finger: 1 },
            { note: 'D4', beats: 1,   lyric: 'Was',    chord: 'G', finger: 1 },

            { note: 'G4', beats: 2,   lyric: 'blind,', chord: 'G', finger: 2 },
            { note: 'B4', beats: 0.5, lyric: 'but',    chord: 'G', finger: 4 },
            { note: 'G4', beats: 0.5, lyric: '',       chord: 'G', finger: 2 },
            { note: 'B4', beats: 2,   lyric: 'now',    chord: 'D', finger: 4 },
            { note: 'A4', beats: 1,   lyric: 'I',      chord: 'D', finger: 3 },
            { note: 'G4', beats: 5,   lyric: 'see!',   chord: 'G', finger: 2 }
        ], 1, 3)
    },
    {
        id: 'pd_holy_holy_holy',
        title: 'Holy, Holy, Holy! (Heber, 1826 • Dykes, 1861)',
        category: '⛪ Public Domain • Hymns & Carols',
        key: 'D Major',
        sharps: 2,
        beatsPerMeasure: 4,
        bpm: 86,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'D4',  beats: 1,   lyric: 'Ho-',    chord: 'D', finger: 1 },
            { note: 'D4',  beats: 1,   lyric: 'ly,',    chord: 'D', finger: 1 },
            { note: 'F#4', beats: 1,   lyric: 'ho-',    chord: 'D', finger: 2 },
            { note: 'F#4', beats: 1,   lyric: 'ly,',    chord: 'D', finger: 2 },
            { note: 'A4',  beats: 2,   lyric: 'ho-',    chord: 'D', finger: 3 },
            { note: 'A4',  beats: 2,   lyric: 'ly!',    chord: 'D', finger: 3 },
            { note: 'B4',  beats: 2,   lyric: 'Lord',   chord: 'G', finger: 4 },
            { note: 'B4',  beats: 1,   lyric: 'God',    chord: 'G', finger: 4 },
            { note: 'B4',  beats: 1,   lyric: 'Al-',    chord: 'G', finger: 4 },
            { note: 'A4',  beats: 2,   lyric: 'might-', chord: 'D', finger: 3 },
            { note: 'F#4', beats: 2,   lyric: 'y!',     chord: 'D', finger: 2 },

            { note: 'A4',  beats: 1.5, lyric: 'Ear-',   chord: 'A', finger: 3 },
            { note: 'A4',  beats: 0.5, lyric: 'ly',     chord: 'A', finger: 3 },
            { note: 'A4',  beats: 1,   lyric: 'in',     chord: 'A', finger: 3 },
            { note: 'A4',  beats: 1,   lyric: 'the',    chord: 'A', finger: 3 },
            { note: 'D5',  beats: 2,   lyric: 'morn-',  chord: 'D', finger: 5 },
            { note: 'C#5', beats: 1,   lyric: 'ing',    chord: 'F#m', finger: 4 },
            { note: 'A4',  beats: 1,   lyric: 'our',    chord: 'F#m', finger: 2 },
            { note: 'E4',  beats: 1,   lyric: 'song',   chord: 'E', finger: 1 },
            { note: 'A4',  beats: 1,   lyric: 'shall',  chord: 'E', finger: 3 },
            { note: 'B4',  beats: 1,   lyric: 'rise',   chord: 'E', finger: 4 },
            { note: 'G#4', beats: 1,   lyric: 'to',     chord: 'E', finger: 2 },
            { note: 'A4',  beats: 4,   lyric: 'Thee;',  chord: 'A', finger: 3 },

            { note: 'D4',  beats: 1,   lyric: 'Ho-',    chord: 'D', finger: 1 },
            { note: 'D4',  beats: 1,   lyric: 'ly,',    chord: 'D', finger: 1 },
            { note: 'F#4', beats: 1,   lyric: 'ho-',    chord: 'D', finger: 2 },
            { note: 'F#4', beats: 1,   lyric: 'ly,',    chord: 'D', finger: 2 },
            { note: 'A4',  beats: 2,   lyric: 'ho-',    chord: 'D', finger: 3 },
            { note: 'A4',  beats: 2,   lyric: 'ly!',    chord: 'D', finger: 3 },
            { note: 'B4',  beats: 1.5, lyric: 'Mer-',   chord: 'G', finger: 4 },
            { note: 'B4',  beats: 0.5, lyric: 'ci-',    chord: 'G', finger: 4 },
            { note: 'B4',  beats: 1,   lyric: 'ful',    chord: 'G', finger: 4 },
            { note: 'B4',  beats: 1,   lyric: 'and',    chord: 'G', finger: 4 },
            { note: 'A4',  beats: 2,   lyric: 'might-', chord: 'D', finger: 3 },
            { note: 'F#4', beats: 2,   lyric: 'y!',     chord: 'D', finger: 2 },

            { note: 'D5',  beats: 2,   lyric: 'God',    chord: 'D', finger: 5 },
            { note: 'A4',  beats: 1,   lyric: 'in',     chord: 'D', finger: 3 },
            { note: 'A4',  beats: 1,   lyric: 'three',  chord: 'D', finger: 3 },
            { note: 'B4',  beats: 2,   lyric: 'Per-',   chord: 'G', finger: 4 },
            { note: 'F#4', beats: 2,   lyric: 'sons,',  chord: 'D', finger: 2 },
            { note: 'G4',  beats: 1,   lyric: 'bless-', chord: 'G', finger: 3 },
            { note: 'E4',  beats: 1,   lyric: 'ed',     chord: 'A', finger: 2 },
            { note: 'E4',  beats: 1.5, lyric: 'Trin-',  chord: 'A', finger: 2 },
            { note: 'D4',  beats: 0.5, lyric: 'i-',     chord: 'A', finger: 1 },
            { note: 'D4',  beats: 4,   lyric: 'ty!',    chord: 'D', finger: 1 }
        ], 2, 4)
    },
    {
        id: 'pd_joy_to_the_world',
        title: 'Joy to the World (Watts, 1719 • Mason, 1839)',
        category: '⛪ Public Domain • Hymns & Carols',
        key: 'C Major',
        sharps: 0,
        beatsPerMeasure: 4,
        bpm: 96,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'C5', beats: 2,   lyric: 'Joy',   chord: 'C', finger: 5 },
            { note: 'B4', beats: 1.5, lyric: 'to',    chord: 'C', finger: 4 },
            { note: 'A4', beats: 0.5, lyric: 'the',   chord: 'C', finger: 3 },
            { note: 'G4', beats: 3,   lyric: 'world,', chord: 'C', finger: 2 },
            { note: 'F4', beats: 1,   lyric: 'the',   chord: 'F', finger: 4 },
            { note: 'E4', beats: 2,   lyric: 'Lord',  chord: 'G', finger: 3 },
            { note: 'D4', beats: 2,   lyric: 'is',    chord: 'G', finger: 2 },
            { note: 'C4', beats: 3,   lyric: 'come!', chord: 'C', finger: 1 },
            { note: 'G4', beats: 1,   lyric: 'Let',   chord: 'C', finger: 2 },

            { note: 'A4', beats: 3,   lyric: 'earth', chord: 'F', finger: 3 },
            { note: 'A4', beats: 1,   lyric: 're-',   chord: 'F', finger: 3 },
            { note: 'B4', beats: 3,   lyric: 'ceive', chord: 'G', finger: 4 },
            { note: 'B4', beats: 1,   lyric: 'her',   chord: 'G', finger: 4 },
            { note: 'C5', beats: 3,   lyric: 'King!', chord: 'C', finger: 5 },
            { note: 'C5', beats: 1,   lyric: 'Let',   chord: 'C', finger: 5 },

            { note: 'C5', beats: 1,   lyric: 'ev-',   chord: 'C', finger: 5 },
            { note: 'B4', beats: 1,   lyric: "'ry",   chord: 'C', finger: 4 },
            { note: 'A4', beats: 1,   lyric: 'heart', chord: 'C', finger: 3 },
            { note: 'G4', beats: 1,   lyric: 'pre-',  chord: 'C', finger: 2 },
            { note: 'G4', beats: 1.5, lyric: 'pare',  chord: 'C', finger: 2 },
            { note: 'F4', beats: 0.5, lyric: 'Him',   chord: 'C', finger: 4 },
            { note: 'E4', beats: 1,   lyric: 'room,', chord: 'C', finger: 3 },
            { note: 'C5', beats: 1,   lyric: 'And',   chord: 'C', finger: 5 },

            { note: 'C5', beats: 1,   lyric: "heav'n", chord: 'C', finger: 5 },
            { note: 'B4', beats: 1,   lyric: 'and',    chord: 'C', finger: 4 },
            { note: 'A4', beats: 1,   lyric: 'na-',    chord: 'C', finger: 3 },
            { note: 'G4', beats: 1,   lyric: 'ture',   chord: 'C', finger: 2 },
            { note: 'G4', beats: 1.5, lyric: 'sing,',  chord: 'C', finger: 2 },
            { note: 'F4', beats: 0.5, lyric: '',       chord: 'C', finger: 4 },
            { note: 'E4', beats: 1,   lyric: 'And',    chord: 'C', finger: 3 },
            { note: 'E4', beats: 1,   lyric: "heav'n,", chord: 'C', finger: 3 },

            { note: 'E4', beats: 1,   lyric: 'and',    chord: 'G', finger: 3 },
            { note: 'E4', beats: 1,   lyric: "heav'n,", chord: 'G', finger: 3 },
            { note: 'E4', beats: 1,   lyric: 'and',    chord: 'G', finger: 3 },
            { note: 'F4', beats: 1,   lyric: 'na-',    chord: 'G', finger: 4 },
            { note: 'G4', beats: 1.5, lyric: 'ture',   chord: 'G', finger: 5 },
            { note: 'F4', beats: 0.5, lyric: '',       chord: 'G', finger: 4 },
            { note: 'E4', beats: 1,   lyric: 'na-',    chord: 'G', finger: 3 },
            { note: 'D4', beats: 1,   lyric: 'ture',   chord: 'G', finger: 2 },
            { note: 'C4', beats: 4,   lyric: 'sing!',  chord: 'C', finger: 1 }
        ], 0, 4)
    },
    {
        id: 'pd_silent_night',
        title: 'Silent Night (Gruber & Mohr, 1818)',
        category: '⛪ Public Domain • Hymns & Carols',
        key: 'C Major',
        sharps: 0,
        beatsPerMeasure: 3,
        bpm: 74,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'G4', beats: 1.5, lyric: 'Si-',    chord: 'C', finger: 2 },
            { note: 'A4', beats: 0.5, lyric: '',       chord: 'C', finger: 3 },
            { note: 'G4', beats: 1,   lyric: 'lent',   chord: 'C', finger: 2 },
            { note: 'E4', beats: 3,   lyric: 'night,', chord: 'C', finger: 1 },
            { note: 'G4', beats: 1.5, lyric: 'Ho-',    chord: 'C', finger: 2 },
            { note: 'A4', beats: 0.5, lyric: '',       chord: 'C', finger: 3 },
            { note: 'G4', beats: 1,   lyric: 'ly',     chord: 'C', finger: 2 },
            { note: 'E4', beats: 3,   lyric: 'night!', chord: 'C', finger: 1 },

            { note: 'D5', beats: 2,   lyric: 'All',    chord: 'G', finger: 5 },
            { note: 'D5', beats: 1,   lyric: 'is',     chord: 'G', finger: 5 },
            { note: 'B4', beats: 3,   lyric: 'calm,',  chord: 'G', finger: 3 },
            { note: 'C5', beats: 2,   lyric: 'all',    chord: 'C', finger: 4 },
            { note: 'C5', beats: 1,   lyric: 'is',     chord: 'C', finger: 4 },
            { note: 'G4', beats: 3,   lyric: 'bright', chord: 'C', finger: 2 },

            { note: 'A4', beats: 2,   lyric: 'Round',  chord: 'F', finger: 3 },
            { note: 'A4', beats: 1,   lyric: 'yon',    chord: 'F', finger: 3 },
            { note: 'C5', beats: 1.5, lyric: 'Vir-',   chord: 'F', finger: 5 },
            { note: 'B4', beats: 0.5, lyric: 'gin',    chord: 'F', finger: 4 },
            { note: 'A4', beats: 1,   lyric: 'Moth-',  chord: 'F', finger: 3 },
            { note: 'G4', beats: 1.5, lyric: 'er',     chord: 'C', finger: 2 },
            { note: 'A4', beats: 0.5, lyric: '',       chord: 'C', finger: 3 },
            { note: 'G4', beats: 1,   lyric: 'and',    chord: 'C', finger: 2 },
            { note: 'E4', beats: 3,   lyric: 'Child!', chord: 'C', finger: 1 },

            { note: 'A4', beats: 2,   lyric: 'Ho-',    chord: 'F', finger: 3 },
            { note: 'A4', beats: 1,   lyric: 'ly',     chord: 'F', finger: 3 },
            { note: 'C5', beats: 1.5, lyric: 'In-',    chord: 'F', finger: 5 },
            { note: 'B4', beats: 0.5, lyric: 'fant',   chord: 'F', finger: 4 },
            { note: 'A4', beats: 1,   lyric: 'so',     chord: 'F', finger: 3 },
            { note: 'G4', beats: 1.5, lyric: 'ten-',   chord: 'C', finger: 2 },
            { note: 'A4', beats: 0.5, lyric: 'der',    chord: 'C', finger: 3 },
            { note: 'G4', beats: 1,   lyric: 'and',    chord: 'C', finger: 2 },
            { note: 'E4', beats: 3,   lyric: 'mild,',  chord: 'C', finger: 1 },

            { note: 'D5', beats: 2,   lyric: 'Sleep',  chord: 'G', finger: 4 },
            { note: 'D5', beats: 1,   lyric: 'in',     chord: 'G', finger: 4 },
            { note: 'F5', beats: 1.5, lyric: 'heav-',  chord: 'G', finger: 5 },
            { note: 'D5', beats: 0.5, lyric: 'en-',    chord: 'G', finger: 4 },
            { note: 'B4', beats: 1,   lyric: 'ly',     chord: 'G', finger: 2 },
            { note: 'C5', beats: 3,   lyric: 'peace,', chord: 'C', finger: 3 },
            { note: 'E5', beats: 3,   lyric: '',       chord: 'C', finger: 5 },

            { note: 'C5', beats: 1,   lyric: 'Sleep',  chord: 'C', finger: 5 },
            { note: 'G4', beats: 1,   lyric: 'in',     chord: 'C', finger: 3 },
            { note: 'E4', beats: 1,   lyric: 'heav-',  chord: 'C', finger: 1 },
            { note: 'G4', beats: 1.5, lyric: 'en-',    chord: 'G', finger: 4 },
            { note: 'F4', beats: 0.5, lyric: '',       chord: 'G', finger: 3 },
            { note: 'D4', beats: 1,   lyric: 'ly',     chord: 'G', finger: 2 },
            { note: 'C4', beats: 3,   lyric: 'peace!', chord: 'C', finger: 1 }
        ], 0, 3)
    },
    {
        id: 'pd_o_come_all_ye_faithful',
        title: 'O Come, All Ye Faithful (Wade, 1743)',
        category: '⛪ Public Domain • Hymns & Carols',
        key: 'G Major',
        sharps: 1,
        beatsPerMeasure: 4,
        pickupBeats: 1,
        bpm: 92,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'G4',  beats: 1,   lyric: 'O',      chord: 'G',  finger: 2, lhAttack: false },
            { note: 'G4',  beats: 2,   lyric: 'come,',  chord: 'G',  finger: 2, lhAttack: true },
            { note: 'D4',  beats: 1,   lyric: 'all',    chord: 'G',  finger: 1 },
            { note: 'G4',  beats: 1,   lyric: 'ye',     chord: 'G',  finger: 2 },
            { note: 'A4',  beats: 2,   lyric: 'faith-', chord: 'D',  finger: 3 },
            { note: 'D4',  beats: 2,   lyric: 'ful,',   chord: 'D',  finger: 1 },
            { note: 'B4',  beats: 1,   lyric: 'Joy-',   chord: 'G',  finger: 4 },
            { note: 'A4',  beats: 1,   lyric: 'ful',    chord: 'G',  finger: 3 },
            { note: 'B4',  beats: 1,   lyric: 'and',    chord: 'G',  finger: 4 },
            { note: 'C5',  beats: 1,   lyric: 'tri-',   chord: 'C',  finger: 5 },
            { note: 'B4',  beats: 2,   lyric: 'um-',    chord: 'G',  finger: 4 },
            { note: 'A4',  beats: 1,   lyric: 'phant!', chord: 'D',  finger: 3 },
            { note: 'G4',  beats: 1,   lyric: 'O',      chord: 'G',  finger: 3 },

            { note: 'G4',  beats: 2,   lyric: 'come',   chord: 'Em', finger: 3 },
            { note: 'F#4', beats: 1,   lyric: 'ye,',    chord: 'D',  finger: 2 },
            { note: 'E4',  beats: 1,   lyric: 'O',      chord: 'A',  finger: 1 },
            { note: 'F#4', beats: 1,   lyric: 'come',   chord: 'A',  finger: 2 },
            { note: 'G4',  beats: 1,   lyric: 'ye',     chord: 'G',  finger: 3 },
            { note: 'A4',  beats: 1,   lyric: 'to',     chord: 'D',  finger: 4 },
            { note: 'B4',  beats: 1,   lyric: 'Beth-',  chord: 'G',  finger: 5 },
            { note: 'F#4', beats: 2,   lyric: 'le-',    chord: 'A',  finger: 3 },
            { note: 'E4',  beats: 1.5, lyric: '',       chord: 'A',  finger: 2 },
            { note: 'D4',  beats: 0.5, lyric: '',       chord: 'D',  finger: 1 },
            { note: 'D4',  beats: 4,   lyric: 'hem!',   chord: 'D',  finger: 1 },

            { note: 'D5',  beats: 2,   lyric: 'Come',   chord: 'G',  finger: 5 },
            { note: 'C5',  beats: 1,   lyric: 'and',    chord: 'G',  finger: 4 },
            { note: 'B4',  beats: 1,   lyric: 'be-',    chord: 'G',  finger: 3 },
            { note: 'C5',  beats: 2,   lyric: 'hold',   chord: 'C',  finger: 4 },
            { note: 'B4',  beats: 2,   lyric: 'Him,',   chord: 'G',  finger: 3 },
            { note: 'A4',  beats: 1,   lyric: 'Born',   chord: 'D',  finger: 2 },
            { note: 'B4',  beats: 1,   lyric: 'the',    chord: 'G',  finger: 3 },
            { note: 'G4',  beats: 1,   lyric: 'King',   chord: 'G',  finger: 1 },
            { note: 'A4',  beats: 1,   lyric: 'of',     chord: 'A',  finger: 4 },
            { note: 'F#4', beats: 1.5, lyric: 'An-',    chord: 'D',  finger: 3 },
            { note: 'E4',  beats: 0.5, lyric: '',       chord: 'D',  finger: 2 },
            { note: 'D4',  beats: 1,   lyric: 'gels!',  chord: 'D',  finger: 1 },
            { note: 'G4',  beats: 1,   lyric: 'O',      chord: 'G',  finger: 2 },

            { note: 'G4',  beats: 1,   lyric: 'come,',  chord: 'G',  finger: 2 },
            { note: 'F#4', beats: 1,   lyric: 'let',    chord: 'D',  finger: 1 },
            { note: 'G4',  beats: 1,   lyric: 'us',     chord: 'G',  finger: 2 },
            { note: 'A4',  beats: 1,   lyric: 'a-',     chord: 'D',  finger: 3 },
            { note: 'G4',  beats: 2,   lyric: 'dore',   chord: 'G',  finger: 2 },
            { note: 'D4',  beats: 1,   lyric: 'Him,',   chord: 'G',  finger: 1 },
            { note: 'B4',  beats: 1,   lyric: 'O',      chord: 'G',  finger: 4 },
            { note: 'B4',  beats: 1,   lyric: 'come,',  chord: 'G',  finger: 4 },
            { note: 'A4',  beats: 1,   lyric: 'let',    chord: 'D',  finger: 3 },
            { note: 'B4',  beats: 1,   lyric: 'us',     chord: 'G',  finger: 4 },
            { note: 'C5',  beats: 1,   lyric: 'a-',     chord: 'C',  finger: 5 },
            { note: 'B4',  beats: 2,   lyric: 'dore',   chord: 'G',  finger: 4 },
            { note: 'A4',  beats: 1,   lyric: 'Him,',   chord: 'D',  finger: 3 },
            { note: 'B4',  beats: 1,   lyric: 'O',      chord: 'G',  finger: 4 },
            { note: 'C5',  beats: 1,   lyric: 'come,',  chord: 'C',  finger: 5 },
            { note: 'B4',  beats: 1,   lyric: 'let',    chord: 'G',  finger: 4 },
            { note: 'A4',  beats: 1,   lyric: 'us',     chord: 'D',  finger: 3 },
            { note: 'G4',  beats: 1,   lyric: 'a-',     chord: 'Em', finger: 2 },
            { note: 'F#4', beats: 2,   lyric: 'dore',   chord: 'D',  finger: 1 },
            { note: 'G4',  beats: 1,   lyric: 'Him,',   chord: 'G',  finger: 2 },
            { note: 'C5',  beats: 1,   lyric: '',       chord: 'C',  finger: 5 },
            { note: 'B4',  beats: 2,   lyric: 'Christ', chord: 'G',  finger: 4 },
            { note: 'A4',  beats: 1.5, lyric: 'the',    chord: 'D',  finger: 3 },
            { note: 'G4',  beats: 0.5, lyric: '',       chord: 'G',  finger: 2 },
            { note: 'G4',  beats: 4,   lyric: 'Lord!',  chord: 'G',  finger: 2 }
        ], 1, 4)
    },
    {
        id: 'pd_jingle_bells',
        title: 'Jingle Bells — Chorus (Pierpont, 1857)',
        category: '⛪ Public Domain • Hymns & Carols',
        key: 'C Major',
        sharps: 0,
        beatsPerMeasure: 4,
        bpm: 112,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'E4', beats: 1,   lyric: 'Jin-',  chord: 'C', finger: 3 },
            { note: 'E4', beats: 1,   lyric: 'gle',   chord: 'C', finger: 3 },
            { note: 'E4', beats: 2,   lyric: 'bells,', chord: 'C', finger: 3 },
            { note: 'E4', beats: 1,   lyric: 'jin-',  chord: 'C', finger: 3 },
            { note: 'E4', beats: 1,   lyric: 'gle',   chord: 'C', finger: 3 },
            { note: 'E4', beats: 2,   lyric: 'bells,', chord: 'C', finger: 3 },
            { note: 'E4', beats: 1,   lyric: 'jin-',  chord: 'C', finger: 3 },
            { note: 'G4', beats: 1,   lyric: 'gle',   chord: 'C', finger: 5 },
            { note: 'C4', beats: 1.5, lyric: 'all',   chord: 'C', finger: 1 },
            { note: 'D4', beats: 0.5, lyric: 'the',   chord: 'G', finger: 2 },
            { note: 'E4', beats: 4,   lyric: 'way!',  chord: 'C', finger: 3 },

            { note: 'F4', beats: 1,   lyric: 'Oh,',   chord: 'F', finger: 4 },
            { note: 'F4', beats: 1,   lyric: 'what',  chord: 'F', finger: 4 },
            { note: 'F4', beats: 1.5, lyric: 'fun',   chord: 'F', finger: 4 },
            { note: 'F4', beats: 0.5, lyric: 'it',    chord: 'F', finger: 4 },
            { note: 'F4', beats: 1,   lyric: 'is',    chord: 'F', finger: 4 },
            { note: 'E4', beats: 1,   lyric: 'to',    chord: 'C', finger: 3 },
            { note: 'E4', beats: 1,   lyric: 'ride',  chord: 'C', finger: 3 },
            { note: 'E4', beats: 0.5, lyric: 'in',    chord: 'C', finger: 3 },
            { note: 'E4', beats: 0.5, lyric: 'a',     chord: 'C', finger: 3 },
            { note: 'E4', beats: 1,   lyric: 'one-',  chord: 'D', finger: 3 },
            { note: 'D4', beats: 1,   lyric: 'horse', chord: 'D', finger: 2 },
            { note: 'D4', beats: 1,   lyric: 'o-',    chord: 'D', finger: 2 },
            { note: 'E4', beats: 1,   lyric: 'pen',   chord: 'D', finger: 3 },
            { note: 'D4', beats: 2,   lyric: 'sleigh,', chord: 'G', finger: 2 },
            { note: 'G4', beats: 2,   lyric: 'hey!',  chord: 'G', finger: 5 },

            { note: 'E4', beats: 1,   lyric: 'Jin-',  chord: 'C', finger: 3 },
            { note: 'E4', beats: 1,   lyric: 'gle',   chord: 'C', finger: 3 },
            { note: 'E4', beats: 2,   lyric: 'bells,', chord: 'C', finger: 3 },
            { note: 'E4', beats: 1,   lyric: 'jin-',  chord: 'C', finger: 3 },
            { note: 'E4', beats: 1,   lyric: 'gle',   chord: 'C', finger: 3 },
            { note: 'E4', beats: 2,   lyric: 'bells,', chord: 'C', finger: 3 },
            { note: 'E4', beats: 1,   lyric: 'jin-',  chord: 'C', finger: 3 },
            { note: 'G4', beats: 1,   lyric: 'gle',   chord: 'C', finger: 5 },
            { note: 'C4', beats: 1.5, lyric: 'all',   chord: 'C', finger: 1 },
            { note: 'D4', beats: 0.5, lyric: 'the',   chord: 'G', finger: 2 },
            { note: 'E4', beats: 4,   lyric: 'way!',  chord: 'C', finger: 3 },

            { note: 'F4', beats: 1,   lyric: 'Oh,',   chord: 'F', finger: 4 },
            { note: 'F4', beats: 1,   lyric: 'what',  chord: 'F', finger: 4 },
            { note: 'F4', beats: 1.5, lyric: 'fun',   chord: 'F', finger: 4 },
            { note: 'F4', beats: 0.5, lyric: 'it',    chord: 'F', finger: 4 },
            { note: 'F4', beats: 1,   lyric: 'is',    chord: 'F', finger: 4 },
            { note: 'E4', beats: 1,   lyric: 'to',    chord: 'C', finger: 3 },
            { note: 'E4', beats: 1,   lyric: 'ride',  chord: 'C', finger: 3 },
            { note: 'E4', beats: 0.5, lyric: 'in',    chord: 'C', finger: 3 },
            { note: 'E4', beats: 0.5, lyric: 'a',     chord: 'C', finger: 3 },
            { note: 'G4', beats: 1,   lyric: 'one-',  chord: 'G', finger: 5 },
            { note: 'G4', beats: 1,   lyric: 'horse', chord: 'G', finger: 5 },
            { note: 'F4', beats: 1,   lyric: 'o-',    chord: 'G', finger: 4 },
            { note: 'D4', beats: 1,   lyric: 'pen',   chord: 'G', finger: 2 },
            { note: 'C4', beats: 4,   lyric: 'sleigh!', chord: 'C', finger: 1 }
        ], 0, 4)
    },

    // =========================================================================
    // 3. Beginner & Folk Favorites (Public Domain)
    // =========================================================================
    {
        id: 'pd_twinkle',
        title: 'Twinkle, Twinkle, Little Star (Traditional, 1761)',
        category: '🌟 Public Domain • Folk & Beginner Favorites',
        key: 'C Major',
        sharps: 0,
        beatsPerMeasure: 4,
        bpm: 92,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'C4', beats: 1, lyric: 'Twin-', chord: 'C', finger: 1 },
            { note: 'C4', beats: 1, lyric: 'kle',   chord: 'C', finger: 1 },
            { note: 'G4', beats: 1, lyric: 'twin-', chord: 'C', finger: 4 },
            { note: 'G4', beats: 1, lyric: 'kle',   chord: 'C', finger: 4 },
            { note: 'A4', beats: 1, lyric: 'lit-',  chord: 'F', finger: 5 },
            { note: 'A4', beats: 1, lyric: 'tle',   chord: 'F', finger: 5 },
            { note: 'G4', beats: 2, lyric: 'star,', chord: 'C', finger: 4 },
            { note: 'F4', beats: 1, lyric: 'How',   chord: 'F', finger: 4 },
            { note: 'F4', beats: 1, lyric: 'I',     chord: 'F', finger: 4 },
            { note: 'E4', beats: 1, lyric: 'won-',  chord: 'C', finger: 3 },
            { note: 'E4', beats: 1, lyric: 'der',   chord: 'C', finger: 3 },
            { note: 'D4', beats: 1, lyric: 'what',  chord: 'G', finger: 2 },
            { note: 'D4', beats: 1, lyric: 'you',   chord: 'G', finger: 2 },
            { note: 'C4', beats: 2, lyric: 'are!',  chord: 'C', finger: 1 },

            { note: 'G4', beats: 1, lyric: 'Up',    chord: 'C', finger: 5 },
            { note: 'G4', beats: 1, lyric: 'a-',    chord: 'C', finger: 5 },
            { note: 'F4', beats: 1, lyric: 'bove',  chord: 'F', finger: 4 },
            { note: 'F4', beats: 1, lyric: 'the',   chord: 'F', finger: 4 },
            { note: 'E4', beats: 1, lyric: 'world', chord: 'C', finger: 3 },
            { note: 'E4', beats: 1, lyric: 'so',    chord: 'C', finger: 3 },
            { note: 'D4', beats: 2, lyric: 'high,', chord: 'G', finger: 2 },
            { note: 'G4', beats: 1, lyric: 'Like',  chord: 'C', finger: 5 },
            { note: 'G4', beats: 1, lyric: 'a',     chord: 'C', finger: 5 },
            { note: 'F4', beats: 1, lyric: 'dia-',  chord: 'F', finger: 4 },
            { note: 'F4', beats: 1, lyric: 'mond',  chord: 'F', finger: 4 },
            { note: 'E4', beats: 1, lyric: 'in',    chord: 'C', finger: 3 },
            { note: 'E4', beats: 1, lyric: 'the',   chord: 'C', finger: 3 },
            { note: 'D4', beats: 2, lyric: 'sky,',  chord: 'G', finger: 2 },

            { note: 'C4', beats: 1, lyric: 'Twin-', chord: 'C', finger: 1 },
            { note: 'C4', beats: 1, lyric: 'kle',   chord: 'C', finger: 1 },
            { note: 'G4', beats: 1, lyric: 'twin-', chord: 'C', finger: 4 },
            { note: 'G4', beats: 1, lyric: 'kle',   chord: 'C', finger: 4 },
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
        ], 0, 4)
    },
    {
        id: 'pd_mary_little_lamb',
        title: 'Mary Had a Little Lamb (Hale & Mason, 1830)',
        category: '🌟 Public Domain • Folk & Beginner Favorites',
        key: 'C Major',
        sharps: 0,
        beatsPerMeasure: 4,
        bpm: 100,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'E4', beats: 1, lyric: 'Ma-',   chord: 'C', finger: 3 },
            { note: 'D4', beats: 1, lyric: 'ry',    chord: 'C', finger: 2 },
            { note: 'C4', beats: 1, lyric: 'had',   chord: 'C', finger: 1 },
            { note: 'D4', beats: 1, lyric: 'a',     chord: 'C', finger: 2 },
            { note: 'E4', beats: 1, lyric: 'lit-',  chord: 'C', finger: 3 },
            { note: 'E4', beats: 1, lyric: 'tle',   chord: 'C', finger: 3 },
            { note: 'E4', beats: 2, lyric: 'lamb,', chord: 'C', finger: 3 },
            { note: 'D4', beats: 1, lyric: 'lit-',  chord: 'G', finger: 2 },
            { note: 'D4', beats: 1, lyric: 'tle',   chord: 'G', finger: 2 },
            { note: 'D4', beats: 2, lyric: 'lamb,', chord: 'G', finger: 2 },
            { note: 'E4', beats: 1, lyric: 'lit-',  chord: 'C', finger: 3 },
            { note: 'G4', beats: 1, lyric: 'tle',   chord: 'C', finger: 5 },
            { note: 'G4', beats: 2, lyric: 'lamb,', chord: 'C', finger: 5 },

            { note: 'E4', beats: 1, lyric: 'Ma-',   chord: 'C', finger: 3 },
            { note: 'D4', beats: 1, lyric: 'ry',    chord: 'C', finger: 2 },
            { note: 'C4', beats: 1, lyric: 'had',   chord: 'C', finger: 1 },
            { note: 'D4', beats: 1, lyric: 'a',     chord: 'C', finger: 2 },
            { note: 'E4', beats: 1, lyric: 'lit-',  chord: 'C', finger: 3 },
            { note: 'E4', beats: 1, lyric: 'tle',   chord: 'C', finger: 3 },
            { note: 'E4', beats: 1, lyric: 'lamb,', chord: 'C', finger: 3 },
            { note: 'E4', beats: 1, lyric: 'its',   chord: 'C', finger: 3 },
            { note: 'D4', beats: 1, lyric: 'fleece', chord: 'G', finger: 2 },
            { note: 'D4', beats: 1, lyric: 'was',   chord: 'G', finger: 2 },
            { note: 'E4', beats: 1, lyric: 'white', chord: 'G', finger: 3 },
            { note: 'D4', beats: 1, lyric: 'as',    chord: 'G', finger: 2 },
            { note: 'C4', beats: 4, lyric: 'snow!', chord: 'C', finger: 1 }
        ], 0, 4)
    },
    {
        id: 'pd_london_bridge',
        title: 'London Bridge Is Falling Down (Traditional, 1744)',
        category: '🌟 Public Domain • Folk & Beginner Favorites',
        key: 'C Major',
        sharps: 0,
        beatsPerMeasure: 4,
        bpm: 104,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'G4', beats: 1.5, lyric: 'Lon-',   chord: 'C', finger: 4 },
            { note: 'A4', beats: 0.5, lyric: 'don',    chord: 'C', finger: 5 },
            { note: 'G4', beats: 1,   lyric: 'Bridge', chord: 'C', finger: 4 },
            { note: 'F4', beats: 1,   lyric: 'is',     chord: 'C', finger: 3 },
            { note: 'E4', beats: 1,   lyric: 'fall-',  chord: 'C', finger: 2 },
            { note: 'F4', beats: 1,   lyric: 'ing',    chord: 'C', finger: 3 },
            { note: 'G4', beats: 2,   lyric: 'down,',  chord: 'C', finger: 4 },
            { note: 'D4', beats: 1,   lyric: 'fall-',  chord: 'G', finger: 1 },
            { note: 'E4', beats: 1,   lyric: 'ing',    chord: 'G', finger: 2 },
            { note: 'F4', beats: 2,   lyric: 'down,',  chord: 'G', finger: 3 },
            { note: 'E4', beats: 1,   lyric: 'fall-',  chord: 'C', finger: 2 },
            { note: 'F4', beats: 1,   lyric: 'ing',    chord: 'C', finger: 3 },
            { note: 'G4', beats: 2,   lyric: 'down,',  chord: 'C', finger: 4 },

            { note: 'G4', beats: 1.5, lyric: 'Lon-',   chord: 'C', finger: 4 },
            { note: 'A4', beats: 0.5, lyric: 'don',    chord: 'C', finger: 5 },
            { note: 'G4', beats: 1,   lyric: 'Bridge', chord: 'C', finger: 4 },
            { note: 'F4', beats: 1,   lyric: 'is',     chord: 'C', finger: 3 },
            { note: 'E4', beats: 1,   lyric: 'fall-',  chord: 'C', finger: 2 },
            { note: 'F4', beats: 1,   lyric: 'ing',    chord: 'C', finger: 3 },
            { note: 'G4', beats: 2,   lyric: 'down,',  chord: 'C', finger: 4 },
            { note: 'D4', beats: 2,   lyric: 'My',     chord: 'G', finger: 2 },
            { note: 'G4', beats: 2,   lyric: 'fair',   chord: 'G', finger: 5 },
            { note: 'E4', beats: 1,   lyric: 'la-',    chord: 'C', finger: 3 },
            { note: 'C4', beats: 3,   lyric: 'dy!',    chord: 'C', finger: 1 }
        ], 0, 4)
    },
    {
        id: 'pd_when_the_saints',
        title: 'When the Saints Go Marching In (Traditional Spiritual)',
        category: '🌟 Public Domain • Folk & Beginner Favorites',
        key: 'C Major',
        sharps: 0,
        beatsPerMeasure: 4,
        pickupBeats: 3,
        bpm: 114,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'C4', beats: 1, lyric: 'Oh,',    chord: 'C', finger: 1, lhAttack: false },
            { note: 'E4', beats: 1, lyric: 'when',   chord: 'C', finger: 3, lhAttack: false },
            { note: 'F4', beats: 1, lyric: 'the',    chord: 'C', finger: 4, lhAttack: false },
            { note: 'G4', beats: 5, lyric: 'Saints', chord: 'C', finger: 5, lhAttack: true },
            { note: 'C4', beats: 1, lyric: 'go',     chord: 'C', finger: 1 },
            { note: 'E4', beats: 1, lyric: 'march-', chord: 'C', finger: 3 },
            { note: 'F4', beats: 1, lyric: 'ing',    chord: 'C', finger: 4 },
            { note: 'G4', beats: 5, lyric: 'in,',    chord: 'C', finger: 5 },
            { note: 'C4', beats: 1, lyric: 'Oh,',    chord: 'C', finger: 1 },
            { note: 'E4', beats: 1, lyric: 'when',   chord: 'C', finger: 3 },
            { note: 'F4', beats: 1, lyric: 'the',    chord: 'C', finger: 4 },
            { note: 'G4', beats: 2, lyric: 'Saints', chord: 'C', finger: 5 },
            { note: 'E4', beats: 2, lyric: 'go',     chord: 'C', finger: 3 },
            { note: 'C4', beats: 2, lyric: 'march-', chord: 'C', finger: 1 },
            { note: 'E4', beats: 2, lyric: 'ing',    chord: 'C', finger: 3 },
            { note: 'D4', beats: 5, lyric: 'in,',    chord: 'G', finger: 2 },

            { note: 'E4', beats: 1, lyric: 'Oh,',    chord: 'G', finger: 3 },
            { note: 'E4', beats: 1, lyric: 'Lord,',  chord: 'G', finger: 3 },
            { note: 'D4', beats: 1, lyric: 'I',      chord: 'G', finger: 2 },
            { note: 'C4', beats: 3, lyric: 'want',   chord: 'C', finger: 1 },
            { note: 'C4', beats: 1, lyric: 'to',     chord: 'C', finger: 1 },
            { note: 'E4', beats: 2, lyric: 'be',     chord: 'C', finger: 3 },
            { note: 'G4', beats: 1, lyric: 'in',     chord: 'C', finger: 5 },
            { note: 'G4', beats: 1, lyric: 'that',   chord: 'C', finger: 5 },
            { note: 'F4', beats: 2, lyric: 'num-',   chord: 'F', finger: 4 },
            { note: 'F4', beats: 4, lyric: 'ber,',   chord: 'F', finger: 4 },
            { note: 'E4', beats: 1, lyric: 'When',   chord: 'F', finger: 3 },
            { note: 'F4', beats: 1, lyric: 'the',    chord: 'F', finger: 4 },
            { note: 'G4', beats: 2, lyric: 'Saints', chord: 'C', finger: 5 },
            { note: 'E4', beats: 2, lyric: 'go',     chord: 'C', finger: 3 },
            { note: 'D4', beats: 2, lyric: 'march-', chord: 'G', finger: 2 },
            { note: 'D4', beats: 2, lyric: 'ing',    chord: 'G', finger: 2 },
            { note: 'C4', beats: 4, lyric: 'in!',    chord: 'C', finger: 1 }
        ], 0, 4)
    },
    {
        id: 'pd_aura_lee',
        title: 'Aura Lee (Poulton & Fosdick, 1861)',
        category: '🌟 Public Domain • Folk & Beginner Favorites',
        key: 'C Major',
        sharps: 0,
        beatsPerMeasure: 4,
        bpm: 82,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'G4', beats: 1, lyric: 'As',    chord: 'C', finger: 1 },
            { note: 'C5', beats: 1, lyric: 'the',   chord: 'C', finger: 4 },
            { note: 'B4', beats: 1, lyric: 'black-', chord: 'C', finger: 3 },
            { note: 'C5', beats: 1, lyric: 'bird',  chord: 'C', finger: 4 },
            { note: 'D5', beats: 1, lyric: 'in',    chord: 'D', finger: 5 },
            { note: 'A4', beats: 1, lyric: 'the',   chord: 'D', finger: 2 },
            { note: 'D5', beats: 2, lyric: 'spring,', chord: 'D', finger: 5 },
            { note: 'C5', beats: 1, lyric: "'Neath", chord: 'G', finger: 4 },
            { note: 'B4', beats: 1, lyric: 'the',   chord: 'G', finger: 3 },
            { note: 'A4', beats: 1, lyric: 'wil-',  chord: 'G', finger: 2 },
            { note: 'B4', beats: 1, lyric: 'low',   chord: 'G', finger: 3 },
            { note: 'C5', beats: 4, lyric: 'tree,', chord: 'C', finger: 4 },

            { note: 'G4', beats: 1, lyric: 'Sat',   chord: 'C', finger: 1 },
            { note: 'C5', beats: 1, lyric: 'and',   chord: 'C', finger: 4 },
            { note: 'B4', beats: 1, lyric: 'piped,', chord: 'C', finger: 3 },
            { note: 'C5', beats: 1, lyric: 'I',     chord: 'C', finger: 4 },
            { note: 'D5', beats: 1, lyric: 'heard', chord: 'D', finger: 5 },
            { note: 'A4', beats: 1, lyric: 'him',   chord: 'D', finger: 2 },
            { note: 'D5', beats: 2, lyric: 'sing,', chord: 'D', finger: 5 },
            { note: 'C5', beats: 1, lyric: 'Sing',  chord: 'G', finger: 4 },
            { note: 'B4', beats: 1, lyric: 'of',    chord: 'G', finger: 3 },
            { note: 'A4', beats: 1, lyric: 'Au-',   chord: 'G', finger: 2 },
            { note: 'B4', beats: 1, lyric: 'ra',    chord: 'G', finger: 3 },
            { note: 'C5', beats: 4, lyric: 'Lee.',  chord: 'C', finger: 4 },

            { note: 'E5',  beats: 1, lyric: 'Au-',   chord: 'C',  finger: 5 },
            { note: 'E5',  beats: 1, lyric: 'ra',    chord: 'C',  finger: 5 },
            { note: 'E5',  beats: 2, lyric: 'Lee,',  chord: 'C',  finger: 5 },
            { note: 'E5',  beats: 1, lyric: 'Au-',   chord: 'E',  finger: 5 },
            { note: 'E5',  beats: 1, lyric: 'ra',    chord: 'E',  finger: 5 },
            { note: 'E5',  beats: 2, lyric: 'Lee,',  chord: 'E',  finger: 5 },
            { note: 'E5',  beats: 1, lyric: 'Maid',  chord: 'Am', finger: 5 },
            { note: 'D5',  beats: 1, lyric: 'of',    chord: 'Am', finger: 4 },
            { note: 'C5',  beats: 1, lyric: 'gold-', chord: 'Am', finger: 3 },
            { note: 'D5',  beats: 1, lyric: 'en',    chord: 'Am', finger: 4 },
            { note: 'E5',  beats: 3, lyric: 'hair!', chord: 'C',  finger: 5 },
            { note: 'E5',  beats: 1, lyric: 'Sun-',  chord: 'C',  finger: 5 },
            { note: 'E5',  beats: 1, lyric: 'shine', chord: 'D',  finger: 5 },
            { note: 'D5',  beats: 1, lyric: 'came',  chord: 'D',  finger: 4 },
            { note: 'C#5', beats: 1, lyric: 'a-',    chord: 'D',  finger: 3 },
            { note: 'D5',  beats: 1, lyric: 'long',  chord: 'D',  finger: 4 },
            { note: 'E5',  beats: 2, lyric: 'with',  chord: 'G',  finger: 4 },
            { note: 'F5',  beats: 2, lyric: 'thee,', chord: 'G',  finger: 5 },
            { note: 'E5',  beats: 1, lyric: 'And',   chord: 'C',  finger: 4 },
            { note: 'D5',  beats: 1, lyric: 'swal-', chord: 'G',  finger: 3 },
            { note: 'C5',  beats: 1, lyric: 'lows',  chord: 'G',  finger: 2 },
            { note: 'D5',  beats: 1, lyric: 'in',    chord: 'G',  finger: 3 },
            { note: 'C5',  beats: 4, lyric: 'air.',  chord: 'C',  finger: 2 }
        ], 0, 4)
    },
    {
        id: 'pd_greensleeves',
        title: 'What Child Is This? / Greensleeves (1580 • Dix, 1865)',
        category: '⛪ Public Domain • Hymns & Carols',
        key: 'A Minor',
        sharps: 0,
        beatsPerMeasure: 3,
        pickupBeats: 1,
        bpm: 92,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'A4',  beats: 1,   lyric: 'What',   chord: 'Am', finger: 2, lhAttack: false },
            { note: 'C5',  beats: 2,   lyric: 'Child',  chord: 'Am', finger: 3, lhAttack: true },
            { note: 'D5',  beats: 1,   lyric: 'is',     chord: 'Am', finger: 4 },
            { note: 'E5',  beats: 1.5, lyric: 'this,',  chord: 'C',  finger: 5 },
            { note: 'F5',  beats: 0.5, lyric: 'who,',   chord: 'C',  finger: 5 },
            { note: 'E5',  beats: 1,   lyric: 'laid',   chord: 'C',  finger: 4 },
            { note: 'D5',  beats: 2,   lyric: 'to',     chord: 'G',  finger: 3 },
            { note: 'B4',  beats: 1,   lyric: 'rest,',  chord: 'G',  finger: 2 },
            { note: 'G4',  beats: 1.5, lyric: 'On',     chord: 'G',  finger: 1 },
            { note: 'A4',  beats: 0.5, lyric: 'Ma-',    chord: 'G',  finger: 2 },
            { note: 'B4',  beats: 1,   lyric: "ry's",   chord: 'G',  finger: 3 },
            { note: 'C5',  beats: 2,   lyric: 'lap',    chord: 'Am', finger: 4 },
            { note: 'A4',  beats: 1,   lyric: 'is',     chord: 'Am', finger: 2 },
            { note: 'A4',  beats: 1.5, lyric: 'sleep-', chord: 'Am', finger: 2 },
            { note: 'G#4', beats: 0.5, lyric: '',       chord: 'E',  finger: 1 },
            { note: 'A4',  beats: 1,   lyric: '',       chord: 'E',  finger: 2 },
            { note: 'B4',  beats: 2,   lyric: 'ing?',   chord: 'E',  finger: 3 },
            { note: 'G#4', beats: 1,   lyric: '',       chord: 'E',  finger: 2 },
            { note: 'E4',  beats: 2,   lyric: '',       chord: 'E',  finger: 1 },
            { note: 'A4',  beats: 1,   lyric: 'Whom',   chord: 'Am', finger: 2 },

            { note: 'C5',  beats: 2,   lyric: 'an-',    chord: 'Am', finger: 3 },
            { note: 'D5',  beats: 1,   lyric: 'gels',   chord: 'Am', finger: 4 },
            { note: 'E5',  beats: 1.5, lyric: 'greet',  chord: 'C',  finger: 5 },
            { note: 'F5',  beats: 0.5, lyric: 'with',   chord: 'C',  finger: 5 },
            { note: 'E5',  beats: 1,   lyric: 'an-',    chord: 'C',  finger: 4 },
            { note: 'D5',  beats: 2,   lyric: 'thems',  chord: 'G',  finger: 3 },
            { note: 'B4',  beats: 1,   lyric: 'sweet,', chord: 'G',  finger: 2 },
            { note: 'G4',  beats: 1.5, lyric: 'While',  chord: 'G',  finger: 1 },
            { note: 'A4',  beats: 0.5, lyric: 'shep-',  chord: 'G',  finger: 2 },
            { note: 'B4',  beats: 1,   lyric: 'herds',  chord: 'G',  finger: 3 },
            { note: 'C5',  beats: 1.5, lyric: 'watch',  chord: 'Am', finger: 4 },
            { note: 'B4',  beats: 0.5, lyric: 'are',    chord: 'Am', finger: 3 },
            { note: 'A4',  beats: 1,   lyric: 'keep-',  chord: 'Am', finger: 2 },
            { note: 'G#4', beats: 1.5, lyric: '',       chord: 'E',  finger: 2 },
            { note: 'F#4', beats: 0.5, lyric: '',       chord: 'E',  finger: 1 },
            { note: 'G#4', beats: 1,   lyric: '',       chord: 'E',  finger: 2 },
            { note: 'A4',  beats: 6,   lyric: 'ing?',   chord: 'Am', finger: 3 },

            { note: 'G5',  beats: 3,   lyric: 'This,',  chord: 'C',  finger: 5 },
            { note: 'G5',  beats: 1.5, lyric: 'this',   chord: 'C',  finger: 5 },
            { note: 'F#5', beats: 0.5, lyric: 'is',     chord: 'C',  finger: 4 },
            { note: 'E5',  beats: 1,   lyric: 'Christ', chord: 'C',  finger: 3 },
            { note: 'D5',  beats: 2,   lyric: 'the',    chord: 'G',  finger: 3 },
            { note: 'B4',  beats: 1,   lyric: 'King,',  chord: 'G',  finger: 2 },
            { note: 'G4',  beats: 1.5, lyric: 'Whom',   chord: 'G',  finger: 1 },
            { note: 'A4',  beats: 0.5, lyric: 'shep-',  chord: 'G',  finger: 2 },
            { note: 'B4',  beats: 1,   lyric: 'herds',  chord: 'G',  finger: 3 },
            { note: 'C5',  beats: 2,   lyric: 'guard',  chord: 'Am', finger: 4 },
            { note: 'A4',  beats: 1,   lyric: 'and',    chord: 'Am', finger: 2 },
            { note: 'A4',  beats: 1.5, lyric: 'an-',    chord: 'Am', finger: 2 },
            { note: 'G#4', beats: 0.5, lyric: 'gels',   chord: 'E',  finger: 1 },
            { note: 'A4',  beats: 1,   lyric: 'sing:',  chord: 'E',  finger: 2 },
            { note: 'B4',  beats: 2,   lyric: '',       chord: 'E',  finger: 3 },
            { note: 'G#4', beats: 1,   lyric: '',       chord: 'E',  finger: 2 },
            { note: 'E4',  beats: 3,   lyric: '',       chord: 'E',  finger: 1 },

            { note: 'G5',  beats: 3,   lyric: 'Haste,', chord: 'C',  finger: 5 },
            { note: 'G5',  beats: 1.5, lyric: 'haste',  chord: 'C',  finger: 5 },
            { note: 'F#5', beats: 0.5, lyric: 'to',     chord: 'C',  finger: 4 },
            { note: 'E5',  beats: 1,   lyric: 'bring',  chord: 'C',  finger: 3 },
            { note: 'D5',  beats: 2,   lyric: 'Him',    chord: 'G',  finger: 3 },
            { note: 'B4',  beats: 1,   lyric: 'laud,',  chord: 'G',  finger: 2 },
            { note: 'G4',  beats: 1.5, lyric: 'The',    chord: 'G',  finger: 1 },
            { note: 'A4',  beats: 0.5, lyric: 'Babe,',  chord: 'G',  finger: 2 },
            { note: 'B4',  beats: 1,   lyric: 'the',    chord: 'G',  finger: 3 },
            { note: 'C5',  beats: 1.5, lyric: 'Son',    chord: 'Am', finger: 4 },
            { note: 'B4',  beats: 0.5, lyric: 'of',     chord: 'Am', finger: 3 },
            { note: 'A4',  beats: 1,   lyric: 'Ma-',    chord: 'Am', finger: 2 },
            { note: 'G#4', beats: 1.5, lyric: '',       chord: 'E',  finger: 2 },
            { note: 'F#4', beats: 0.5, lyric: '',       chord: 'E',  finger: 1 },
            { note: 'G#4', beats: 1,   lyric: '',       chord: 'E',  finger: 2 },
            { note: 'A4',  beats: 3,   lyric: 'ry!',    chord: 'Am', finger: 3 }
        ], 0, 3)
    },
    {
        id: 'pd_brahms_lullaby',
        title: "Brahms' Lullaby — Wiegenlied (Brahms, 1868)",
        category: '🎻 Public Domain • Classical Masterpieces',
        key: 'C Major',
        sharps: 0,
        beatsPerMeasure: 3,
        pickupBeats: 1,
        bpm: 76,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'E4', beats: 0.5, lyric: 'Lul-',  chord: 'C', finger: 2, lhAttack: false },
            { note: 'E4', beats: 0.5, lyric: 'la-',   chord: 'C', finger: 2, lhAttack: false },
            { note: 'G4', beats: 2,   lyric: 'by,',   chord: 'C', finger: 4, lhAttack: true },
            { note: 'E4', beats: 0.5, lyric: 'and',   chord: 'C', finger: 2 },
            { note: 'E4', beats: 0.5, lyric: 'good',  chord: 'C', finger: 2 },
            { note: 'G4', beats: 2,   lyric: 'night,', chord: 'C', finger: 4 },
            { note: 'E4', beats: 0.5, lyric: 'with',  chord: 'C', finger: 1 },
            { note: 'G4', beats: 0.5, lyric: 'ro-',   chord: 'C', finger: 2 },
            { note: 'C5', beats: 1,   lyric: 'ses',   chord: 'G', finger: 5 },
            { note: 'B4', beats: 1.5, lyric: 'be-',   chord: 'G', finger: 4 },
            { note: 'A4', beats: 0.5, lyric: 'dight,', chord: 'F', finger: 3 },
            { note: 'A4', beats: 1,   lyric: '',      chord: 'G', finger: 3 },
            { note: 'G4', beats: 1,   lyric: 'With',  chord: 'C', finger: 3 },
            { note: 'D4', beats: 0.5, lyric: 'lil-',  chord: 'G', finger: 1 },
            { note: 'E4', beats: 0.5, lyric: 'ies',   chord: 'G', finger: 2 },
            { note: 'F4', beats: 1,   lyric: "o'er-", chord: 'G', finger: 3 },
            { note: 'D4', beats: 1,   lyric: 'spread', chord: 'G', finger: 1 },
            { note: 'D4', beats: 0.5, lyric: 'is',    chord: 'G', finger: 1 },
            { note: 'E4', beats: 0.5, lyric: 'ba-',   chord: 'G', finger: 2 },
            { note: 'F4', beats: 2,   lyric: "by's",  chord: 'G', finger: 3 },
            { note: 'D4', beats: 0.5, lyric: 'wee',   chord: 'G', finger: 1 },
            { note: 'F4', beats: 0.5, lyric: 'bed;',  chord: 'G', finger: 2 },
            { note: 'B4', beats: 0.5, lyric: '',      chord: 'G', finger: 5 },
            { note: 'A4', beats: 0.5, lyric: '',      chord: 'G', finger: 4 },
            { note: 'G4', beats: 1,   lyric: 'Lay',   chord: 'G', finger: 3 },
            { note: 'B4', beats: 1,   lyric: 'thee',  chord: 'G', finger: 4 },
            { note: 'C5', beats: 2,   lyric: 'down',  chord: 'C', finger: 5 },
            { note: 'C4', beats: 0.5, lyric: 'now',   chord: 'C', finger: 1 },
            { note: 'C4', beats: 0.5, lyric: 'and',   chord: 'C', finger: 1 },

            { note: 'C5', beats: 2,   lyric: 'rest,', chord: 'F', finger: 5 },
            { note: 'A4', beats: 0.5, lyric: 'may',   chord: 'F', finger: 3 },
            { note: 'F4', beats: 0.5, lyric: 'thy',   chord: 'F', finger: 2 },
            { note: 'G4', beats: 2,   lyric: 'slum-', chord: 'C', finger: 4 },
            { note: 'E4', beats: 0.5, lyric: 'ber',   chord: 'C', finger: 2 },
            { note: 'C4', beats: 0.5, lyric: 'be',    chord: 'C', finger: 1 },
            { note: 'F4', beats: 1,   lyric: 'blest!', chord: 'G', finger: 2 },
            { note: 'G4', beats: 1,   lyric: 'Lay',   chord: 'G', finger: 3 },
            { note: 'A4', beats: 1,   lyric: 'thee',  chord: 'G', finger: 4 },
            { note: 'G4', beats: 2,   lyric: 'down',  chord: 'C', finger: 3 },
            { note: 'C4', beats: 0.5, lyric: 'now',   chord: 'C', finger: 1 },
            { note: 'C4', beats: 0.5, lyric: 'and',   chord: 'C', finger: 1 },
            { note: 'C5', beats: 2,   lyric: 'rest,', chord: 'F', finger: 5 },
            { note: 'A4', beats: 0.5, lyric: 'may',   chord: 'F', finger: 3 },
            { note: 'F4', beats: 0.5, lyric: 'thy',   chord: 'F', finger: 2 },
            { note: 'G4', beats: 2,   lyric: 'slum-', chord: 'C', finger: 4 },
            { note: 'E4', beats: 0.5, lyric: 'ber',   chord: 'C', finger: 2 },
            { note: 'C4', beats: 0.5, lyric: 'be',    chord: 'C', finger: 1 },
            { note: 'F4', beats: 1,   lyric: 'blest,', chord: 'G', finger: 4 },
            { note: 'E4', beats: 1,   lyric: 'so',    chord: 'G', finger: 3 },
            { note: 'D4', beats: 1,   lyric: 'be',    chord: 'G', finger: 2 },
            { note: 'C4', beats: 3,   lyric: 'blest!', chord: 'C', finger: 1 }
        ], 0, 3)
    },
    {
        id: 'pd_auld_lang_syne',
        title: 'Auld Lang Syne (Robert Burns, 1788 • Traditional)',
        category: '🌟 Public Domain • Folk & Beginner Favorites',
        key: 'G Major',
        sharps: 1,
        beatsPerMeasure: 4,
        pickupBeats: 1,
        bpm: 88,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'D4', beats: 1,   lyric: 'Should', chord: 'G',  finger: 1, lhAttack: false },
            { note: 'G4', beats: 1.5, lyric: 'auld',   chord: 'G',  finger: 2, lhAttack: true },
            { note: 'G4', beats: 0.5, lyric: 'ac-',    chord: 'G',  finger: 2 },
            { note: 'G4', beats: 1,   lyric: 'quain-', chord: 'G',  finger: 2 },
            { note: 'B4', beats: 1,   lyric: 'tance',  chord: 'G',  finger: 4 },
            { note: 'A4', beats: 1.5, lyric: 'be',     chord: 'D',  finger: 3 },
            { note: 'G4', beats: 0.5, lyric: 'for-',   chord: 'D',  finger: 2 },
            { note: 'A4', beats: 1,   lyric: 'got,',   chord: 'D',  finger: 3 },
            { note: 'B4', beats: 1,   lyric: 'and',    chord: 'D',  finger: 4 },
            { note: 'G4', beats: 1.5, lyric: 'nev-',   chord: 'Em', finger: 2 },
            { note: 'G4', beats: 0.5, lyric: 'er',     chord: 'Em', finger: 2 },
            { note: 'B4', beats: 1,   lyric: 'brought', chord: 'G', finger: 3 },
            { note: 'D5', beats: 1,   lyric: 'to',     chord: 'G',  finger: 4 },
            { note: 'E5', beats: 3,   lyric: 'mind?',  chord: 'C',  finger: 5 },
            { note: 'E5', beats: 1,   lyric: 'Should', chord: 'C',  finger: 5 },

            { note: 'D5', beats: 1.5, lyric: 'auld',   chord: 'G',  finger: 4 },
            { note: 'B4', beats: 0.5, lyric: 'ac-',    chord: 'G',  finger: 3 },
            { note: 'B4', beats: 1,   lyric: 'quain-', chord: 'G',  finger: 3 },
            { note: 'G4', beats: 1,   lyric: 'tance',  chord: 'G',  finger: 1 },
            { note: 'A4', beats: 1.5, lyric: 'be',     chord: 'D',  finger: 2 },
            { note: 'G4', beats: 0.5, lyric: 'for-',   chord: 'D',  finger: 1 },
            { note: 'A4', beats: 1,   lyric: 'got,',   chord: 'D',  finger: 2 },
            { note: 'B4', beats: 1,   lyric: 'and',    chord: 'D',  finger: 3 },
            { note: 'G4', beats: 1.5, lyric: 'days',   chord: 'C',  finger: 3 },
            { note: 'E4', beats: 0.5, lyric: 'of',     chord: 'C',  finger: 2 },
            { note: 'E4', beats: 1,   lyric: 'auld',   chord: 'D',  finger: 2 },
            { note: 'D4', beats: 1,   lyric: 'lang',   chord: 'D',  finger: 1 },
            { note: 'G4', beats: 3,   lyric: 'syne!',  chord: 'G',  finger: 2 },
            { note: 'E5', beats: 1,   lyric: 'For',    chord: 'G',  finger: 5 },

            { note: 'D5', beats: 1.5, lyric: 'auld',   chord: 'G',  finger: 4 },
            { note: 'B4', beats: 0.5, lyric: '',       chord: 'G',  finger: 3 },
            { note: 'B4', beats: 1,   lyric: 'lang',   chord: 'G',  finger: 3 },
            { note: 'G4', beats: 1,   lyric: '',       chord: 'G',  finger: 1 },
            { note: 'A4', beats: 1.5, lyric: 'syne,',  chord: 'D',  finger: 2 },
            { note: 'G4', beats: 0.5, lyric: 'my',     chord: 'D',  finger: 1 },
            { note: 'A4', beats: 1,   lyric: 'dear,',  chord: 'D',  finger: 2 },
            { note: 'E5', beats: 1,   lyric: 'for',    chord: 'D',  finger: 5 },
            { note: 'D5', beats: 1.5, lyric: 'auld',   chord: 'G',  finger: 4 },
            { note: 'B4', beats: 0.5, lyric: '',       chord: 'G',  finger: 3 },
            { note: 'B4', beats: 1,   lyric: 'lang',   chord: 'G',  finger: 3 },
            { note: 'D5', beats: 1,   lyric: '',       chord: 'G',  finger: 4 },
            { note: 'E5', beats: 3,   lyric: 'syne,',  chord: 'C',  finger: 5 },
            { note: 'E5', beats: 1,   lyric: "We'll",  chord: 'C',  finger: 5 },

            { note: 'D5', beats: 1.5, lyric: 'take',   chord: 'G',  finger: 4 },
            { note: 'B4', beats: 0.5, lyric: 'a',      chord: 'G',  finger: 3 },
            { note: 'B4', beats: 1,   lyric: 'cup',    chord: 'G',  finger: 3 },
            { note: 'G4', beats: 1,   lyric: "o'",     chord: 'G',  finger: 1 },
            { note: 'A4', beats: 1.5, lyric: 'kind-',  chord: 'D',  finger: 2 },
            { note: 'G4', beats: 0.5, lyric: 'ness',   chord: 'D',  finger: 1 },
            { note: 'A4', beats: 1,   lyric: 'yet,',   chord: 'D',  finger: 2 },
            { note: 'B4', beats: 1,   lyric: 'for',    chord: 'D',  finger: 3 },
            { note: 'G4', beats: 1.5, lyric: 'auld',   chord: 'C',  finger: 3 },
            { note: 'E4', beats: 0.5, lyric: '',       chord: 'C',  finger: 2 },
            { note: 'E4', beats: 1,   lyric: 'lang',   chord: 'D',  finger: 2 },
            { note: 'D4', beats: 1,   lyric: '',       chord: 'D',  finger: 1 },
            { note: 'G4', beats: 4,   lyric: 'syne!',  chord: 'G',  finger: 2 }
        ], 1, 4)
    },

    // =========================================================================
    // Expanded Pre-1920 Public-Domain Curriculum (+16 Songs -> 35 Total)
    // =========================================================================
    {
        id: 'pd_hot_cross_buns',
        title: 'Hot Cross Buns (Traditional, 1798)',
        category: '🌟 Public Domain • Folk & Beginner Favorites',
        key: 'C Major',
        sharps: 0,
        beatsPerMeasure: 4,
        bpm: 88,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'E4', beats: 1,   lyric: 'Hot',   chord: 'C', finger: 3 },
            { note: 'D4', beats: 1,   lyric: 'cross', chord: 'G', finger: 2 },
            { note: 'C4', beats: 2,   lyric: 'buns!', chord: 'C', finger: 1 },
            { note: 'E4', beats: 1,   lyric: 'Hot',   chord: 'C', finger: 3 },
            { note: 'D4', beats: 1,   lyric: 'cross', chord: 'G', finger: 2 },
            { note: 'C4', beats: 2,   lyric: 'buns!', chord: 'C', finger: 1 },
            { note: 'C4', beats: 0.5, lyric: 'One',   chord: 'C', finger: 1 },
            { note: 'C4', beats: 0.5, lyric: 'a',     chord: 'C', finger: 1 },
            { note: 'C4', beats: 0.5, lyric: 'pen-',  chord: 'C', finger: 1 },
            { note: 'C4', beats: 0.5, lyric: 'ny,',   chord: 'C', finger: 1 },
            { note: 'D4', beats: 0.5, lyric: 'two',   chord: 'G', finger: 2 },
            { note: 'D4', beats: 0.5, lyric: 'a',     chord: 'G', finger: 2 },
            { note: 'D4', beats: 0.5, lyric: 'pen-',  chord: 'G', finger: 2 },
            { note: 'D4', beats: 0.5, lyric: 'ny,',   chord: 'G', finger: 2 },
            { note: 'E4', beats: 1,   lyric: 'Hot',   chord: 'C', finger: 3 },
            { note: 'D4', beats: 1,   lyric: 'cross', chord: 'G', finger: 2 },
            { note: 'C4', beats: 2,   lyric: 'buns!', chord: 'C', finger: 1 }
        ], 0, 4)
    },
    {
        id: 'pd_lightly_row',
        title: 'Lightly Row (German Folk, 19th c.)',
        category: '🌟 Public Domain • Folk & Beginner Favorites',
        key: 'C Major',
        sharps: 0,
        beatsPerMeasure: 4,
        bpm: 96,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'G4', beats: 1, lyric: 'Light-', chord: 'C', finger: 5 },
            { note: 'E4', beats: 1, lyric: 'ly',     chord: 'C', finger: 3 },
            { note: 'E4', beats: 2, lyric: 'row,',   chord: 'C', finger: 3 },
            { note: 'F4', beats: 1, lyric: 'light-', chord: 'G', finger: 4 },
            { note: 'D4', beats: 1, lyric: 'ly',     chord: 'G', finger: 2 },
            { note: 'D4', beats: 2, lyric: 'row,',   chord: 'G', finger: 2 },
            { note: 'C4', beats: 1, lyric: 'o\'er',  chord: 'C', finger: 1 },
            { note: 'D4', beats: 1, lyric: 'the',    chord: 'C', finger: 2 },
            { note: 'E4', beats: 1, lyric: 'glass-', chord: 'C', finger: 3 },
            { note: 'F4', beats: 1, lyric: 'y',      chord: 'F', finger: 4 },
            { note: 'G4', beats: 1, lyric: 'waves',  chord: 'C', finger: 5 },
            { note: 'G4', beats: 1, lyric: 'we',     chord: 'C', finger: 5 },
            { note: 'G4', beats: 2, lyric: 'go.',    chord: 'C', finger: 5 },

            { note: 'G4', beats: 1, lyric: 'Smooth-', chord: 'C', finger: 5 },
            { note: 'E4', beats: 1, lyric: 'ly',      chord: 'C', finger: 3 },
            { note: 'E4', beats: 2, lyric: 'glide,',  chord: 'C', finger: 3 },
            { note: 'F4', beats: 1, lyric: 'smooth-', chord: 'G', finger: 4 },
            { note: 'D4', beats: 1, lyric: 'ly',      chord: 'G', finger: 2 },
            { note: 'D4', beats: 2, lyric: 'glide,',  chord: 'G', finger: 2 },
            { note: 'C4', beats: 1, lyric: 'on',      chord: 'C', finger: 1 },
            { note: 'E4', beats: 1, lyric: 'the',     chord: 'C', finger: 3 },
            { note: 'G4', beats: 1, lyric: 'si-',     chord: 'G', finger: 5 },
            { note: 'G4', beats: 1, lyric: 'lent',    chord: 'G', finger: 5 },
            { note: 'C4', beats: 4, lyric: 'tide!',   chord: 'C', finger: 1 },

            { note: 'D4', beats: 1, lyric: 'Let',     chord: 'G', finger: 2 },
            { note: 'D4', beats: 1, lyric: 'the',     chord: 'G', finger: 2 },
            { note: 'D4', beats: 1, lyric: 'winds',   chord: 'G', finger: 2 },
            { note: 'D4', beats: 1, lyric: 'and',     chord: 'G', finger: 2 },
            { note: 'D4', beats: 1, lyric: 'wa-',     chord: 'G', finger: 2 },
            { note: 'E4', beats: 1, lyric: 'ters',    chord: 'G', finger: 3 },
            { note: 'F4', beats: 2, lyric: 'be,',     chord: 'G', finger: 4 },
            { note: 'E4', beats: 1, lyric: 'min-',    chord: 'C', finger: 3 },
            { note: 'E4', beats: 1, lyric: 'gled',    chord: 'C', finger: 3 },
            { note: 'E4', beats: 1, lyric: 'with',    chord: 'C', finger: 3 },
            { note: 'E4', beats: 1, lyric: 'our',     chord: 'C', finger: 3 },
            { note: 'E4', beats: 1, lyric: 'mel-',    chord: 'C', finger: 3 },
            { note: 'F4', beats: 1, lyric: 'o-',      chord: 'F', finger: 4 },
            { note: 'G4', beats: 2, lyric: 'dy.',     chord: 'C', finger: 5 },

            { note: 'G4', beats: 1, lyric: 'Sing',    chord: 'C', finger: 5 },
            { note: 'E4', beats: 1, lyric: 'and',     chord: 'C', finger: 3 },
            { note: 'E4', beats: 2, lyric: 'float,',  chord: 'C', finger: 3 },
            { note: 'F4', beats: 1, lyric: 'sing',    chord: 'G', finger: 4 },
            { note: 'D4', beats: 1, lyric: 'and',     chord: 'G', finger: 2 },
            { note: 'D4', beats: 2, lyric: 'float,',  chord: 'G', finger: 2 },
            { note: 'C4', beats: 1, lyric: 'in',      chord: 'C', finger: 1 },
            { note: 'E4', beats: 1, lyric: 'our',     chord: 'C', finger: 3 },
            { note: 'G4', beats: 1, lyric: 'lit-',    chord: 'G', finger: 5 },
            { note: 'G4', beats: 1, lyric: 'tle',     chord: 'G', finger: 5 },
            { note: 'C4', beats: 4, lyric: 'boat!',   chord: 'C', finger: 1 }
        ], 0, 4)
    },
    {
        id: 'pd_go_tell_aunt_rhody',
        title: 'Go Tell Aunt Rhody (Traditional / Rousseau, 1752)',
        category: '🌟 Public Domain • Folk & Beginner Favorites',
        key: 'C Major',
        sharps: 0,
        beatsPerMeasure: 4,
        bpm: 92,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'E4', beats: 2, lyric: 'Go',    chord: 'C', finger: 3 },
            { note: 'E4', beats: 1, lyric: 'tell',  chord: 'C', finger: 3 },
            { note: 'D4', beats: 1, lyric: 'Aunt',  chord: 'C', finger: 2 },
            { note: 'C4', beats: 2, lyric: 'Rho-',  chord: 'C', finger: 1 },
            { note: 'C4', beats: 2, lyric: 'dy,',   chord: 'C', finger: 1 },
            { note: 'D4', beats: 2, lyric: 'go',    chord: 'G', finger: 2 },
            { note: 'D4', beats: 1, lyric: 'tell',  chord: 'G', finger: 2 },
            { note: 'F4', beats: 1, lyric: 'Aunt',  chord: 'G', finger: 4 },
            { note: 'E4', beats: 1, lyric: 'Rho-',  chord: 'C', finger: 3 },
            { note: 'D4', beats: 1, lyric: 'dy,',   chord: 'G', finger: 2 },
            { note: 'C4', beats: 2, lyric: 'go',    chord: 'C', finger: 1 },

            { note: 'G4', beats: 2, lyric: 'tell',  chord: 'C', finger: 5 },
            { note: 'G4', beats: 1, lyric: 'Aunt',  chord: 'C', finger: 5 },
            { note: 'F4', beats: 1, lyric: 'Rho-',  chord: 'F', finger: 4 },
            { note: 'E4', beats: 2, lyric: 'dy',    chord: 'C', finger: 3 },
            { note: 'E4', beats: 2, lyric: 'the',   chord: 'C', finger: 3 },
            { note: 'D4', beats: 1, lyric: 'old',   chord: 'G', finger: 2 },
            { note: 'C4', beats: 1, lyric: 'gray',  chord: 'C', finger: 1 },
            { note: 'D4', beats: 1, lyric: 'goose', chord: 'G', finger: 2 },
            { note: 'E4', beats: 1, lyric: 'is',    chord: 'C', finger: 3 },
            { note: 'C4', beats: 4, lyric: 'dead!', chord: 'C', finger: 1 }
        ], 0, 4)
    },
    {
        id: 'pd_row_your_boat',
        title: 'Row, Row, Row Your Boat (Traditional, 1852)',
        category: '🌟 Public Domain • Folk & Beginner Favorites',
        key: 'C Major',
        sharps: 0,
        beatsPerMeasure: 3,
        bpm: 100,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'C4', beats: 1.5, lyric: 'Row,',    chord: 'C', finger: 1 },
            { note: 'C4', beats: 1.5, lyric: 'row,',    chord: 'C', finger: 1 },
            { note: 'C4', beats: 1,   lyric: 'row',     chord: 'C', finger: 1 },
            { note: 'D4', beats: 0.5, lyric: 'your',    chord: 'C', finger: 2 },
            { note: 'E4', beats: 1.5, lyric: 'boat,',   chord: 'C', finger: 3 },
            { note: 'E4', beats: 1,   lyric: 'gent-',   chord: 'C', finger: 3 },
            { note: 'D4', beats: 0.5, lyric: 'ly',      chord: 'G', finger: 2 },
            { note: 'E4', beats: 1,   lyric: 'down',    chord: 'C', finger: 3 },
            { note: 'F4', beats: 0.5, lyric: 'the',     chord: 'F', finger: 4 },
            { note: 'G4', beats: 3,   lyric: 'stream.', chord: 'C', finger: 5 },

            { note: 'C5', beats: 0.5, lyric: 'Mer-',    chord: 'C', finger: 5 },
            { note: 'C5', beats: 0.5, lyric: 'ri-',     chord: 'C', finger: 5 },
            { note: 'C5', beats: 0.5, lyric: 'ly,',     chord: 'C', finger: 5 },
            { note: 'G4', beats: 0.5, lyric: 'mer-',    chord: 'C', finger: 3 },
            { note: 'G4', beats: 0.5, lyric: 'ri-',     chord: 'C', finger: 3 },
            { note: 'G4', beats: 0.5, lyric: 'ly,',     chord: 'C', finger: 3 },
            { note: 'E4', beats: 0.5, lyric: 'mer-',    chord: 'C', finger: 2 },
            { note: 'E4', beats: 0.5, lyric: 'ri-',     chord: 'C', finger: 2 },
            { note: 'E4', beats: 0.5, lyric: 'ly,',     chord: 'C', finger: 2 },
            { note: 'C4', beats: 0.5, lyric: 'mer-',    chord: 'C', finger: 1 },
            { note: 'C4', beats: 0.5, lyric: 'ri-',     chord: 'C', finger: 1 },
            { note: 'C4', beats: 0.5, lyric: 'ly,',     chord: 'C', finger: 1 },
            { note: 'G4', beats: 1,   lyric: 'life',    chord: 'G', finger: 5 },
            { note: 'F4', beats: 0.5, lyric: 'is',      chord: 'G', finger: 4 },
            { note: 'E4', beats: 1,   lyric: 'but',     chord: 'C', finger: 3 },
            { note: 'D4', beats: 0.5, lyric: 'a',       chord: 'G', finger: 2 },
            { note: 'C4', beats: 3,   lyric: 'dream!',  chord: 'C', finger: 1 }
        ], 0, 3)
    },
    {
        id: 'pd_frere_jacques',
        title: 'Frère Jacques / Are You Sleeping? (French Folk, 1780)',
        category: '🌟 Public Domain • Folk & Beginner Favorites',
        key: 'G Major',
        sharps: 1,
        beatsPerMeasure: 4,
        bpm: 100,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'G4', beats: 1,   lyric: 'Are',   chord: 'G', finger: 1 },
            { note: 'A4', beats: 1,   lyric: 'you',   chord: 'G', finger: 2 },
            { note: 'B4', beats: 1,   lyric: 'sleep-',chord: 'G', finger: 3 },
            { note: 'G4', beats: 1,   lyric: 'ing,',  chord: 'G', finger: 1 },
            { note: 'G4', beats: 1,   lyric: 'are',   chord: 'G', finger: 1 },
            { note: 'A4', beats: 1,   lyric: 'you',   chord: 'G', finger: 2 },
            { note: 'B4', beats: 1,   lyric: 'sleep-',chord: 'G', finger: 3 },
            { note: 'G4', beats: 1,   lyric: 'ing,',  chord: 'G', finger: 1 },

            { note: 'B4', beats: 1,   lyric: 'Broth-',chord: 'G', finger: 3 },
            { note: 'C5', beats: 1,   lyric: 'er',    chord: 'C', finger: 4 },
            { note: 'D5', beats: 2,   lyric: 'John,', chord: 'G', finger: 5 },
            { note: 'B4', beats: 1,   lyric: 'Broth-',chord: 'G', finger: 3 },
            { note: 'C5', beats: 1,   lyric: 'er',    chord: 'C', finger: 4 },
            { note: 'D5', beats: 2,   lyric: 'John?', chord: 'G', finger: 5 },

            { note: 'D5', beats: 0.5, lyric: 'Morn-', chord: 'G', finger: 4 },
            { note: 'E5', beats: 0.5, lyric: 'ing',   chord: 'C', finger: 5 },
            { note: 'D5', beats: 0.5, lyric: 'bells', chord: 'G', finger: 4 },
            { note: 'C5', beats: 0.5, lyric: 'are',   chord: 'D', finger: 3 },
            { note: 'B4', beats: 1,   lyric: 'ring-', chord: 'G', finger: 2 },
            { note: 'G4', beats: 1,   lyric: 'ing,',  chord: 'G', finger: 1 },
            { note: 'D5', beats: 0.5, lyric: 'morn-', chord: 'G', finger: 4 },
            { note: 'E5', beats: 0.5, lyric: 'ing',   chord: 'C', finger: 5 },
            { note: 'D5', beats: 0.5, lyric: 'bells', chord: 'G', finger: 4 },
            { note: 'C5', beats: 0.5, lyric: 'are',   chord: 'D', finger: 3 },
            { note: 'B4', beats: 1,   lyric: 'ring-', chord: 'G', finger: 2 },
            { note: 'G4', beats: 1,   lyric: 'ing,',  chord: 'G', finger: 1 },

            { note: 'G4', beats: 1,   lyric: 'Ding,', chord: 'G', finger: 4 },
            { note: 'D4', beats: 1,   lyric: 'ding,', chord: 'D', finger: 1 },
            { note: 'G4', beats: 2,   lyric: 'dong,', chord: 'G', finger: 4 },
            { note: 'G4', beats: 1,   lyric: 'ding,', chord: 'G', finger: 4 },
            { note: 'D4', beats: 1,   lyric: 'ding,', chord: 'D', finger: 1 },
            { note: 'G4', beats: 2,   lyric: 'dong!', chord: 'G', finger: 4 }
        ], 1, 4)
    },
    {
        id: 'pd_old_macdonald',
        title: 'Old MacDonald Had a Farm (Traditional, 1917)',
        category: '🌟 Public Domain • Folk & Beginner Favorites',
        key: 'G Major',
        sharps: 1,
        beatsPerMeasure: 4,
        bpm: 104,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'G4', beats: 1,   lyric: 'Old',   chord: 'G', finger: 4 },
            { note: 'G4', beats: 1,   lyric: 'Mac-',  chord: 'G', finger: 4 },
            { note: 'G4', beats: 1,   lyric: 'Don-',  chord: 'G', finger: 4 },
            { note: 'D4', beats: 1,   lyric: 'ald',   chord: 'D', finger: 1 },
            { note: 'E4', beats: 1,   lyric: 'had',   chord: 'C', finger: 2 },
            { note: 'E4', beats: 1,   lyric: 'a',     chord: 'C', finger: 2 },
            { note: 'D4', beats: 2,   lyric: 'farm,', chord: 'D', finger: 1 },
            { note: 'B4', beats: 1,   lyric: 'E-',    chord: 'G', finger: 5 },
            { note: 'B4', beats: 1,   lyric: 'I-',    chord: 'G', finger: 5 },
            { note: 'A4', beats: 1,   lyric: 'E-',    chord: 'D', finger: 4 },
            { note: 'A4', beats: 1,   lyric: 'I-',    chord: 'D', finger: 4 },
            { note: 'G4', beats: 3,   lyric: 'O!',    chord: 'G', finger: 3 },
            { note: 'D4', beats: 1,   lyric: 'And',   chord: 'D', finger: 1 },

            { note: 'G4', beats: 1,   lyric: 'on',    chord: 'G', finger: 4 },
            { note: 'G4', beats: 1,   lyric: 'that',  chord: 'G', finger: 4 },
            { note: 'G4', beats: 1,   lyric: 'farm',  chord: 'G', finger: 4 },
            { note: 'D4', beats: 1,   lyric: 'he',    chord: 'D', finger: 1 },
            { note: 'E4', beats: 1,   lyric: 'had',   chord: 'C', finger: 2 },
            { note: 'E4', beats: 1,   lyric: 'a',     chord: 'C', finger: 2 },
            { note: 'D4', beats: 2,   lyric: 'cow,',  chord: 'D', finger: 1 },
            { note: 'B4', beats: 1,   lyric: 'E-',    chord: 'G', finger: 5 },
            { note: 'B4', beats: 1,   lyric: 'I-',    chord: 'G', finger: 5 },
            { note: 'A4', beats: 1,   lyric: 'E-',    chord: 'D', finger: 4 },
            { note: 'A4', beats: 1,   lyric: 'I-',    chord: 'D', finger: 4 },
            { note: 'G4', beats: 2,   lyric: 'O!',    chord: 'G', finger: 3 },
            { note: 'D4', beats: 0.5, lyric: 'With',  chord: 'D', finger: 1 },
            { note: 'D4', beats: 0.5, lyric: 'a',     chord: 'D', finger: 1 },

            { note: 'G4', beats: 1,   lyric: 'moo-',  chord: 'G', finger: 4 },
            { note: 'G4', beats: 1,   lyric: 'moo',   chord: 'G', finger: 4 },
            { note: 'G4', beats: 1,   lyric: 'here,', chord: 'G', finger: 4 },
            { note: 'D4', beats: 0.5, lyric: 'and',   chord: 'D', finger: 1 },
            { note: 'D4', beats: 0.5, lyric: 'a',     chord: 'D', finger: 1 },
            { note: 'G4', beats: 1,   lyric: 'moo-',  chord: 'G', finger: 4 },
            { note: 'G4', beats: 1,   lyric: 'moo',   chord: 'G', finger: 4 },
            { note: 'G4', beats: 2,   lyric: 'there,',chord: 'G', finger: 4 },

            { note: 'G4', beats: 1,   lyric: 'Old',   chord: 'G', finger: 4 },
            { note: 'G4', beats: 1,   lyric: 'Mac-',  chord: 'G', finger: 4 },
            { note: 'G4', beats: 1,   lyric: 'Don-',  chord: 'G', finger: 4 },
            { note: 'D4', beats: 1,   lyric: 'ald',   chord: 'D', finger: 1 },
            { note: 'E4', beats: 1,   lyric: 'had',   chord: 'C', finger: 2 },
            { note: 'E4', beats: 1,   lyric: 'a',     chord: 'C', finger: 2 },
            { note: 'D4', beats: 2,   lyric: 'farm,', chord: 'D', finger: 1 },
            { note: 'B4', beats: 1,   lyric: 'E-',    chord: 'G', finger: 5 },
            { note: 'B4', beats: 1,   lyric: 'I-',    chord: 'G', finger: 5 },
            { note: 'A4', beats: 1,   lyric: 'E-',    chord: 'D', finger: 4 },
            { note: 'A4', beats: 1,   lyric: 'I-',    chord: 'D', finger: 4 },
            { note: 'G4', beats: 4,   lyric: 'O!',    chord: 'G', finger: 3 }
        ], 1, 4)
    },
    {
        id: 'pd_camptown_races',
        title: 'Camptown Races (Stephen Foster, 1850)',
        category: '🌟 Public Domain • Folk & Beginner Favorites',
        key: 'C Major',
        sharps: 0,
        beatsPerMeasure: 4,
        bpm: 108,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'G4', beats: 0.5, lyric: 'Camp-', chord: 'C', finger: 4 },
            { note: 'G4', beats: 0.5, lyric: 'town',  chord: 'C', finger: 4 },
            { note: 'E4', beats: 0.5, lyric: 'la-',   chord: 'C', finger: 3 },
            { note: 'G4', beats: 0.5, lyric: 'dies',  chord: 'C', finger: 4 },
            { note: 'A4', beats: 0.5, lyric: 'sing',  chord: 'F', finger: 5 },
            { note: 'G4', beats: 0.5, lyric: 'this',  chord: 'C', finger: 4 },
            { note: 'E4', beats: 1,   lyric: 'song,', chord: 'C', finger: 3 },
            { note: 'E4', beats: 0.5, lyric: 'Doo-',  chord: 'G', finger: 3 },
            { note: 'D4', beats: 1.5, lyric: 'dah,',  chord: 'G', finger: 2 },
            { note: 'E4', beats: 0.5, lyric: 'doo-',  chord: 'G', finger: 3 },
            { note: 'D4', beats: 1.5, lyric: 'dah!',  chord: 'G', finger: 2 },

            { note: 'G4', beats: 0.5, lyric: 'Camp-', chord: 'C', finger: 4 },
            { note: 'G4', beats: 0.5, lyric: 'town',  chord: 'C', finger: 4 },
            { note: 'E4', beats: 0.5, lyric: 'race-', chord: 'C', finger: 3 },
            { note: 'G4', beats: 0.5, lyric: 'track', chord: 'C', finger: 4 },
            { note: 'A4', beats: 0.5, lyric: 'five',  chord: 'F', finger: 5 },
            { note: 'G4', beats: 0.5, lyric: 'miles', chord: 'C', finger: 4 },
            { note: 'E4', beats: 1,   lyric: 'long,', chord: 'C', finger: 3 },
            { note: 'D4', beats: 1,   lyric: 'Oh,',   chord: 'G', finger: 2 },
            { note: 'E4', beats: 0.5, lyric: 'doo-',  chord: 'G', finger: 3 },
            { note: 'D4', beats: 0.5, lyric: 'dah',   chord: 'G', finger: 2 },
            { note: 'C4', beats: 2,   lyric: 'day!',  chord: 'C', finger: 1 },

            { note: 'C4', beats: 1.5, lyric: 'Going', chord: 'C', finger: 1 },
            { note: 'C4', beats: 0.5, lyric: 'to',    chord: 'C', finger: 1 },
            { note: 'E4', beats: 1,   lyric: 'run',   chord: 'C', finger: 2 },
            { note: 'G4', beats: 1,   lyric: 'all',   chord: 'C', finger: 3 },
            { note: 'C5', beats: 3,   lyric: 'night!',chord: 'C', finger: 5 },
            { note: 'A4', beats: 1.5, lyric: 'Going', chord: 'F', finger: 4 },
            { note: 'A4', beats: 0.5, lyric: 'to',    chord: 'F', finger: 4 },
            { note: 'C5', beats: 1,   lyric: 'run',   chord: 'F', finger: 5 },
            { note: 'A4', beats: 1,   lyric: 'all',   chord: 'F', finger: 4 },
            { note: 'G4', beats: 3,   lyric: 'day!',  chord: 'C', finger: 3 },

            { note: 'G4', beats: 0.5, lyric: 'Bet',   chord: 'C', finger: 4 },
            { note: 'G4', beats: 0.5, lyric: 'my',    chord: 'C', finger: 4 },
            { note: 'E4', beats: 0.5, lyric: 'mon-',  chord: 'C', finger: 3 },
            { note: 'G4', beats: 0.5, lyric: 'ey',    chord: 'C', finger: 4 },
            { note: 'A4', beats: 0.5, lyric: 'on',    chord: 'F', finger: 5 },
            { note: 'G4', beats: 0.5, lyric: 'the',   chord: 'C', finger: 4 },
            { note: 'E4', beats: 1,   lyric: 'bob-',  chord: 'C', finger: 3 },
            { note: 'D4', beats: 1,   lyric: 'tail',  chord: 'G', finger: 2 },
            { note: 'E4', beats: 0.5, lyric: 'nag,',  chord: 'G', finger: 3 },
            { note: 'D4', beats: 0.5, lyric: 'Oh,',   chord: 'G', finger: 2 },
            { note: 'C4', beats: 2,   lyric: 'day!',  chord: 'C', finger: 1 }
        ], 0, 4)
    },
    {
        id: 'pd_scarborough_fair',
        title: 'Scarborough Fair (Traditional English Ballad, 17th c.)',
        category: '🌟 Public Domain • Folk & Beginner Favorites',
        key: 'D Dorian',
        sharps: 0,
        beatsPerMeasure: 3,
        bpm: 84,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'D4', beats: 2,   lyric: 'Are',   chord: 'Dm', finger: 1 },
            { note: 'D4', beats: 1,   lyric: 'you',   chord: 'Dm', finger: 1 },
            { note: 'A4', beats: 2,   lyric: 'go-',   chord: 'Dm', finger: 5 },
            { note: 'A4', beats: 1,   lyric: 'ing',   chord: 'Dm', finger: 5 },
            { note: 'E4', beats: 1.5, lyric: 'to',    chord: 'C',  finger: 2 },
            { note: 'F4', beats: 0.5, lyric: 'Scar-', chord: 'F',  finger: 3 },
            { note: 'E4', beats: 1,   lyric: 'bor-',  chord: 'C',  finger: 2 },
            { note: 'D4', beats: 3,   lyric: 'ough',  chord: 'Dm', finger: 1 },

            { note: 'A4', beats: 2,   lyric: 'Pars-', chord: 'Dm', finger: 2 },
            { note: 'C5', beats: 1,   lyric: 'ley,',  chord: 'C',  finger: 4 },
            { note: 'D5', beats: 2,   lyric: 'sage,', chord: 'Dm', finger: 5 },
            { note: 'C5', beats: 1,   lyric: 'rose-', chord: 'C',  finger: 4 },
            { note: 'A4', beats: 1,   lyric: 'mar-',  chord: 'Dm', finger: 2 },
            { note: 'B4', beats: 1,   lyric: 'y',     chord: 'G',  finger: 3 },
            { note: 'G4', beats: 1,   lyric: 'and',   chord: 'G',  finger: 1 },
            { note: 'A4', beats: 3,   lyric: 'thyme,',chord: 'Dm', finger: 2 },

            { note: 'D5', beats: 2,   lyric: 'Re-',   chord: 'Dm', finger: 5 },
            { note: 'D5', beats: 1,   lyric: 'mem-',  chord: 'Dm', finger: 5 },
            { note: 'D5', beats: 1.5, lyric: 'ber',   chord: 'Dm', finger: 5 },
            { note: 'C5', beats: 0.5, lyric: 'me',    chord: 'C',  finger: 4 },
            { note: 'A4', beats: 1,   lyric: 'to',    chord: 'Dm', finger: 2 },
            { note: 'A4', beats: 1,   lyric: 'one',   chord: 'F',  finger: 2 },
            { note: 'G4', beats: 1,   lyric: 'who',   chord: 'G',  finger: 1 },
            { note: 'F4', beats: 1,   lyric: 'lives', chord: 'F',  finger: 3 },
            { note: 'E4', beats: 2,   lyric: 'there,',chord: 'C',  finger: 2 },
            { note: 'C4', beats: 1,   lyric: 'She',   chord: 'C',  finger: 1 },

            { note: 'D4', beats: 1.5, lyric: 'once',  chord: 'Dm', finger: 2 },
            { note: 'A4', beats: 0.5, lyric: 'was',   chord: 'Dm', finger: 5 },
            { note: 'G4', beats: 1,   lyric: 'a',     chord: 'G',  finger: 4 },
            { note: 'F4', beats: 1,   lyric: 'true',  chord: 'F',  finger: 3 },
            { note: 'E4', beats: 1,   lyric: 'love',  chord: 'C',  finger: 2 },
            { note: 'C4', beats: 1,   lyric: 'of',    chord: 'C',  finger: 1 },
            { note: 'D4', beats: 3,   lyric: 'mine.', chord: 'Dm', finger: 2 }
        ], 0, 3)
    },
    {
        id: 'pd_swan_lake',
        title: 'Swan Lake — Main Theme (Tchaikovsky, 1877)',
        category: '🎻 Public Domain • Classical Masterpieces',
        key: 'A Minor',
        sharps: 0,
        beatsPerMeasure: 4,
        bpm: 76,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'E5', beats: 2,   lyric: '', chord: 'Am', finger: 5 },
            { note: 'A4', beats: 0.5, lyric: '', chord: 'Am', finger: 1 },
            { note: 'B4', beats: 0.5, lyric: '', chord: 'Am', finger: 2 },
            { note: 'C5', beats: 0.5, lyric: '', chord: 'Am', finger: 3 },
            { note: 'D5', beats: 0.5, lyric: '', chord: 'Dm', finger: 4 },
            { note: 'E5', beats: 1.5, lyric: '', chord: 'Am', finger: 5 },
            { note: 'C5', beats: 0.5, lyric: '', chord: 'Am', finger: 3 },
            { note: 'E5', beats: 1.5, lyric: '', chord: 'Am', finger: 5 },
            { note: 'C5', beats: 0.5, lyric: '', chord: 'Am', finger: 3 },

            { note: 'E5', beats: 1.5, lyric: '', chord: 'F',  finger: 5 },
            { note: 'A4', beats: 0.5, lyric: '', chord: 'F',  finger: 2 },
            { note: 'C5', beats: 0.5, lyric: '', chord: 'F',  finger: 4 },
            { note: 'A4', beats: 0.5, lyric: '', chord: 'F',  finger: 2 },
            { note: 'F4', beats: 0.5, lyric: '', chord: 'F',  finger: 1 },
            { note: 'C5', beats: 0.5, lyric: '', chord: 'F',  finger: 4 },
            { note: 'A4', beats: 2,   lyric: '', chord: 'Am', finger: 2 },
            { note: 'C5', beats: 0.5, lyric: '', chord: 'Dm', finger: 4 },
            { note: 'B4', beats: 0.5, lyric: '', chord: 'Dm', finger: 3 },
            { note: 'A4', beats: 0.5, lyric: '', chord: 'E',  finger: 2 },
            { note: 'G4', beats: 0.5, lyric: '', chord: 'E',  finger: 1 },

            { note: 'E5', beats: 2,   lyric: '', chord: 'Am', finger: 5 },
            { note: 'A4', beats: 0.5, lyric: '', chord: 'Am', finger: 1 },
            { note: 'B4', beats: 0.5, lyric: '', chord: 'Am', finger: 2 },
            { note: 'C5', beats: 0.5, lyric: '', chord: 'Am', finger: 3 },
            { note: 'D5', beats: 0.5, lyric: '', chord: 'Dm', finger: 4 },
            { note: 'E5', beats: 1.5, lyric: '', chord: 'Am', finger: 5 },
            { note: 'C5', beats: 0.5, lyric: '', chord: 'Am', finger: 3 },
            { note: 'E5', beats: 1.5, lyric: '', chord: 'C',  finger: 5 },
            { note: 'C5', beats: 0.5, lyric: '', chord: 'C',  finger: 3 },

            { note: 'E5', beats: 1.5, lyric: '', chord: 'F',  finger: 5 },
            { note: 'A4', beats: 0.5, lyric: '', chord: 'F',  finger: 2 },
            { note: 'C5', beats: 1,   lyric: '', chord: 'Dm', finger: 4 },
            { note: 'B4', beats: 1,   lyric: '', chord: 'E',  finger: 3 },
            { note: 'A4', beats: 4,   lyric: '', chord: 'Am', finger: 2 }
        ], 0, 4)
    },
    {
        id: 'pd_morning_mood',
        title: 'Morning Mood — Peer Gynt (Edvard Grieg, 1875)',
        category: '🎻 Public Domain • Classical Masterpieces',
        key: 'G Major',
        sharps: 1,
        beatsPerMeasure: 3,
        bpm: 84,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'D5', beats: 0.5, lyric: '', chord: 'G',  finger: 4 },
            { note: 'B4', beats: 0.5, lyric: '', chord: 'G',  finger: 3 },
            { note: 'A4', beats: 0.5, lyric: '', chord: 'G',  finger: 2 },
            { note: 'G4', beats: 0.5, lyric: '', chord: 'G',  finger: 1 },
            { note: 'A4', beats: 0.5, lyric: '', chord: 'G',  finger: 2 },
            { note: 'B4', beats: 0.5, lyric: '', chord: 'G',  finger: 3 },

            { note: 'D5', beats: 0.5, lyric: '', chord: 'G',  finger: 4 },
            { note: 'B4', beats: 0.5, lyric: '', chord: 'G',  finger: 3 },
            { note: 'A4', beats: 0.5, lyric: '', chord: 'G',  finger: 2 },
            { note: 'G4', beats: 0.5, lyric: '', chord: 'G',  finger: 1 },
            { note: 'A4', beats: 0.5, lyric: '', chord: 'D',  finger: 2 },
            { note: 'B4', beats: 0.5, lyric: '', chord: 'D',  finger: 3 },

            { note: 'D5', beats: 0.5, lyric: '', chord: 'G',  finger: 4 },
            { note: 'B4', beats: 0.5, lyric: '', chord: 'G',  finger: 2 },
            { note: 'D5', beats: 0.5, lyric: '', chord: 'G',  finger: 4 },
            { note: 'E5', beats: 0.5, lyric: '', chord: 'C',  finger: 5 },
            { note: 'B4', beats: 0.5, lyric: '', chord: 'G',  finger: 2 },
            { note: 'E5', beats: 0.5, lyric: '', chord: 'C',  finger: 5 },

            { note: 'D5', beats: 1,   lyric: '', chord: 'D',  finger: 4 },
            { note: 'B4', beats: 0.5, lyric: '', chord: 'G',  finger: 3 },
            { note: 'A4', beats: 0.5, lyric: '', chord: 'D',  finger: 2 },
            { note: 'G4', beats: 1,   lyric: '', chord: 'G',  finger: 1 },

            { note: 'F#4', beats: 0.5, lyric: '', chord: 'D',  finger: 2 },
            { note: 'A4', beats: 0.5, lyric: '', chord: 'D',  finger: 3 },
            { note: 'D5', beats: 0.5, lyric: '', chord: 'D',  finger: 5 },
            { note: 'B4', beats: 0.5, lyric: '', chord: 'G',  finger: 3 },
            { note: 'A4', beats: 0.5, lyric: '', chord: 'D',  finger: 2 },
            { note: 'G4', beats: 0.5, lyric: '', chord: 'G',  finger: 1 },

            { note: 'B4', beats: 1,   lyric: '', chord: 'Em', finger: 3 },
            { note: 'D5', beats: 1,   lyric: '', chord: 'G',  finger: 4 },
            { note: 'E5', beats: 1,   lyric: '', chord: 'C',  finger: 5 },
            { note: 'D5', beats: 1.5, lyric: '', chord: 'D',  finger: 4 },
            { note: 'A4', beats: 0.5, lyric: '', chord: 'D',  finger: 2 },
            { note: 'B4', beats: 1,   lyric: '', chord: 'G',  finger: 3 },
            { note: 'G4', beats: 3,   lyric: '', chord: 'G',  finger: 1 }
        ], 1, 3)
    },
    {
        id: 'pd_jesu_joy',
        title: "Jesu, Joy of Man's Desiring — Theme (J.S. Bach, 1723)",
        category: '🎻 Public Domain • Classical Masterpieces',
        key: 'G Major',
        sharps: 1,
        beatsPerMeasure: 3,
        bpm: 78,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'G4',  beats: 0.5, lyric: '', chord: 'G',  finger: 1 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'G',  finger: 2 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'G',  finger: 3 },
            { note: 'D5',  beats: 0.5, lyric: '', chord: 'G',  finger: 5 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'C',  finger: 4 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'C',  finger: 4 },

            { note: 'E5',  beats: 0.5, lyric: '', chord: 'C',  finger: 4 },
            { note: 'D5',  beats: 0.5, lyric: '', chord: 'G',  finger: 3 },
            { note: 'D5',  beats: 0.5, lyric: '', chord: 'G',  finger: 3 },
            { note: 'G5',  beats: 0.5, lyric: '', chord: 'G',  finger: 5 },
            { note: 'F#5', beats: 0.5, lyric: '', chord: 'D',  finger: 4 },
            { note: 'G5',  beats: 0.5, lyric: '', chord: 'G',  finger: 5 },

            { note: 'D5',  beats: 0.5, lyric: '', chord: 'G',  finger: 5 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'G',  finger: 3 },
            { note: 'G4',  beats: 0.5, lyric: '', chord: 'G',  finger: 1 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'D',  finger: 2 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'G',  finger: 3 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'C',  finger: 4 },

            { note: 'D5',  beats: 0.5, lyric: '', chord: 'D',  finger: 4 },
            { note: 'E5',  beats: 0.5, lyric: '', chord: 'C',  finger: 5 },
            { note: 'D5',  beats: 0.5, lyric: '', chord: 'G',  finger: 4 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'C',  finger: 3 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'G',  finger: 2 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'D',  finger: 1 },

            { note: 'B4',  beats: 0.5, lyric: '', chord: 'G',  finger: 3 },
            { note: 'G4',  beats: 0.5, lyric: '', chord: 'G',  finger: 2 },
            { note: 'F#4', beats: 0.5, lyric: '', chord: 'D',  finger: 1 },
            { note: 'G4',  beats: 0.5, lyric: '', chord: 'G',  finger: 2 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'D',  finger: 3 },
            { note: 'D4',  beats: 0.5, lyric: '', chord: 'D',  finger: 1 },

            { note: 'G4',  beats: 0.5, lyric: '', chord: 'G',  finger: 1 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'G',  finger: 2 },
            { note: 'D5',  beats: 0.5, lyric: '', chord: 'G',  finger: 4 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'C',  finger: 3 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'D',  finger: 2 },
            { note: 'F#4', beats: 0.5, lyric: '', chord: 'D',  finger: 1 },

            { note: 'G4',  beats: 3,   lyric: '', chord: 'G',  finger: 2 }
        ], 1, 3)
    },
    {
        id: 'pd_danny_boy',
        title: 'Danny Boy / Londonderry Air (Traditional Irish, 1855)',
        category: '🌟 Public Domain • Folk & Beginner Favorites',
        key: 'G Major',
        sharps: 1,
        beatsPerMeasure: 4,
        pickupBeats: 3,
        bpm: 72,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'F#4', beats: 1,   lyric: 'Oh',    chord: 'D',  finger: 1, lhAttack: false },
            { note: 'G4',  beats: 1,   lyric: 'Dan-',  chord: 'G',  finger: 2, lhAttack: false },
            { note: 'A4',  beats: 1,   lyric: 'ny',    chord: 'D',  finger: 3, lhAttack: false },

            { note: 'B4',  beats: 1.5, lyric: 'boy,',  chord: 'G',  finger: 4, lhAttack: true },
            { note: 'A4',  beats: 0.5, lyric: 'the',   chord: 'G',  finger: 3 },
            { note: 'B4',  beats: 1,   lyric: 'pipes,',  chord: 'G',  finger: 4 },
            { note: 'E5',  beats: 1,   lyric: 'the',   chord: 'C',  finger: 5 },
            { note: 'D5',  beats: 1.5, lyric: 'pipes', chord: 'G',  finger: 4 },
            { note: 'B4',  beats: 0.5, lyric: 'are',   chord: 'G',  finger: 2 },
            { note: 'A4',  beats: 1,   lyric: 'call-', chord: 'D',  finger: 1 },
            { note: 'G4',  beats: 1,   lyric: 'ing,',  chord: 'G',  finger: 2 },

            { note: 'E4',  beats: 2,   lyric: 'From',  chord: 'C',  finger: 1 },
            { note: 'G4',  beats: 1,   lyric: 'glen',  chord: 'G',  finger: 2 },
            { note: 'B4',  beats: 1,   lyric: 'to',    chord: 'G',  finger: 3 },
            { note: 'C5',  beats: 1.5, lyric: 'glen',  chord: 'C',  finger: 4 },
            { note: 'B4',  beats: 0.5, lyric: 'and',   chord: 'G',  finger: 3 },
            { note: 'A4',  beats: 1,   lyric: 'down',  chord: 'D',  finger: 2 },
            { note: 'G4',  beats: 1,   lyric: 'the',   chord: 'G',  finger: 1 },

            { note: 'A4',  beats: 2,   lyric: 'moun-', chord: 'D',  finger: 3 },
            { note: 'F#4', beats: 1,   lyric: 'tain',  chord: 'D',  finger: 2 },
            { note: 'D4',  beats: 1,   lyric: 'side.', chord: 'D',  finger: 1 },

            { note: 'D5',  beats: 1.5, lyric: 'The',   chord: 'G',  finger: 3 },
            { note: 'E5',  beats: 0.5, lyric: 'sum-',  chord: 'C',  finger: 4 },
            { note: 'F#5', beats: 1,   lyric: 'mer\'s',chord: 'D',  finger: 5 },
            { note: 'G5',  beats: 1,   lyric: 'gone,', chord: 'G',  finger: 5 },
            { note: 'F#5', beats: 1.5, lyric: 'and',   chord: 'D',  finger: 4 },
            { note: 'E5',  beats: 0.5, lyric: 'all',   chord: 'C',  finger: 3 },
            { note: 'D5',  beats: 1,   lyric: 'the',   chord: 'G',  finger: 2 },
            { note: 'B4',  beats: 1,   lyric: 'ros-',  chord: 'G',  finger: 1 },

            { note: 'C5',  beats: 1.5, lyric: 'es',    chord: 'C',  finger: 4 },
            { note: 'B4',  beats: 0.5, lyric: 'fall-', chord: 'G',  finger: 3 },
            { note: 'A4',  beats: 1,   lyric: 'ing,',  chord: 'D',  finger: 2 },
            { note: 'G4',  beats: 1,   lyric: 'I\'ll', chord: 'G',  finger: 1 },
            { note: 'A4',  beats: 1.5, lyric: 'wait',  chord: 'D',  finger: 3 },
            { note: 'G4',  beats: 0.5, lyric: 'for',   chord: 'G',  finger: 2 },
            { note: 'F#4', beats: 1,   lyric: 'thee.', chord: 'D',  finger: 1 },
            { note: 'G4',  beats: 3,   lyric: '',      chord: 'G',  finger: 2 }
        ], 1, 4)
    },
    {
        id: 'pd_mountain_king',
        title: 'In the Hall of the Mountain King (Edvard Grieg, 1875)',
        category: '🎻 Public Domain • Classical Masterpieces',
        key: 'E Minor',
        sharps: 1,
        beatsPerMeasure: 4,
        bpm: 108,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'E4',  beats: 0.5, lyric: '', chord: 'Em', finger: 1 },
            { note: 'F#4', beats: 0.5, lyric: '', chord: 'Em', finger: 2 },
            { note: 'G4',  beats: 0.5, lyric: '', chord: 'Em', finger: 3 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'Em', finger: 4 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'Em', finger: 5 },
            { note: 'G4',  beats: 0.5, lyric: '', chord: 'Em', finger: 3 },
            { note: 'B4',  beats: 1,   lyric: '', chord: 'Em', finger: 5 },

            { note: 'A#4', beats: 0.5, lyric: '', chord: 'F#', finger: 4 },
            { note: 'F#4', beats: 0.5, lyric: '', chord: 'F#', finger: 2 },
            { note: 'A#4', beats: 1,   lyric: '', chord: 'F#', finger: 4 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'F',  finger: 4 },
            { note: 'F4',  beats: 0.5, lyric: '', chord: 'F',  finger: 2 },
            { note: 'A4',  beats: 1,   lyric: '', chord: 'F',  finger: 4 },

            { note: 'E4',  beats: 0.5, lyric: '', chord: 'Em', finger: 1 },
            { note: 'F#4', beats: 0.5, lyric: '', chord: 'Em', finger: 2 },
            { note: 'G4',  beats: 0.5, lyric: '', chord: 'Em', finger: 3 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'Em', finger: 4 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'Em', finger: 5 },
            { note: 'G4',  beats: 0.5, lyric: '', chord: 'Em', finger: 3 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'Em', finger: 4 },
            { note: 'E5',  beats: 0.5, lyric: '', chord: 'Em', finger: 5 },

            { note: 'D5',  beats: 0.5, lyric: '', chord: 'G',  finger: 4 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'G',  finger: 3 },
            { note: 'G4',  beats: 0.5, lyric: '', chord: 'G',  finger: 1 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'G',  finger: 3 },
            { note: 'D5',  beats: 2,   lyric: '', chord: 'G',  finger: 4 },

            { note: 'B4',  beats: 0.5, lyric: '', chord: 'B',  finger: 2 },
            { note: 'C#5', beats: 0.5, lyric: '', chord: 'B',  finger: 3 },
            { note: 'D5',  beats: 0.5, lyric: '', chord: 'B',  finger: 4 },
            { note: 'E5',  beats: 0.5, lyric: '', chord: 'Em', finger: 5 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'Em', finger: 2 },
            { note: 'D#5', beats: 0.5, lyric: '', chord: 'B',  finger: 4 },
            { note: 'F#4', beats: 1,   lyric: '', chord: 'B',  finger: 1 },

            { note: 'B4',  beats: 0.5, lyric: '', chord: 'Em', finger: 2 },
            { note: 'G4',  beats: 0.5, lyric: '', chord: 'Em', finger: 1 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'Em', finger: 2 },
            { note: 'E5',  beats: 0.5, lyric: '', chord: 'Em', finger: 5 },
            { note: 'D5',  beats: 1,   lyric: '', chord: 'B',  finger: 4 },
            { note: 'B4',  beats: 1,   lyric: '', chord: 'Em', finger: 2 },
            { note: 'E4',  beats: 2,   lyric: '', chord: 'Em', finger: 1 }
        ], 1, 4)
    },
    {
        id: 'pd_moonlight_sonata',
        title: 'Moonlight Sonata — Adagio Theme (Beethoven, 1801)',
        category: '🎻 Public Domain • Classical Masterpieces',
        key: 'A Minor',
        sharps: 0,
        beatsPerMeasure: 4,
        bpm: 66,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'E4',  beats: 0.5, lyric: '', chord: 'Am', finger: 1 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'Am', finger: 2 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'Am', finger: 4 },
            { note: 'E4',  beats: 0.5, lyric: '', chord: 'Am', finger: 1 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'Am', finger: 2 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'Am', finger: 4 },
            { note: 'E4',  beats: 0.5, lyric: '', chord: 'Am', finger: 1 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'Am', finger: 2 },

            { note: 'E4',  beats: 0.5, lyric: '', chord: 'G',  finger: 1 },
            { note: 'G4',  beats: 0.5, lyric: '', chord: 'G',  finger: 2 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'G',  finger: 4 },
            { note: 'E4',  beats: 0.5, lyric: '', chord: 'G',  finger: 1 },
            { note: 'G4',  beats: 0.5, lyric: '', chord: 'G',  finger: 2 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'G',  finger: 4 },
            { note: 'E4',  beats: 0.5, lyric: '', chord: 'G',  finger: 1 },
            { note: 'G4',  beats: 0.5, lyric: '', chord: 'G',  finger: 2 },

            { note: 'F4',  beats: 0.5, lyric: '', chord: 'F',  finger: 1 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'F',  finger: 2 },
            { note: 'D5',  beats: 0.5, lyric: '', chord: 'Dm', finger: 5 },
            { note: 'F4',  beats: 0.5, lyric: '', chord: 'Dm', finger: 1 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'Dm', finger: 2 },
            { note: 'D5',  beats: 0.5, lyric: '', chord: 'Dm', finger: 5 },
            { note: 'E4',  beats: 0.5, lyric: '', chord: 'E',  finger: 1 },
            { note: 'G#4', beats: 0.5, lyric: '', chord: 'E',  finger: 2 },

            { note: 'E5',  beats: 1.5, lyric: '', chord: 'Am', finger: 5 },
            { note: 'E5',  beats: 0.5, lyric: '', chord: 'Am', finger: 5 },
            { note: 'E5',  beats: 2,   lyric: '', chord: 'Am', finger: 5 },
            { note: 'F5',  beats: 1.5, lyric: '', chord: 'Dm', finger: 5 },
            { note: 'E5',  beats: 0.5, lyric: '', chord: 'Dm', finger: 4 },
            { note: 'D5',  beats: 2,   lyric: '', chord: 'E',  finger: 3 },

            { note: 'C#5', beats: 1.5, lyric: '', chord: 'A',  finger: 4 },
            { note: 'D5',  beats: 0.5, lyric: '', chord: 'Dm', finger: 5 },
            { note: 'C5',  beats: 1,   lyric: '', chord: 'Am', finger: 4 },
            { note: 'B4',  beats: 1,   lyric: '', chord: 'E',  finger: 3 },
            { note: 'G#4', beats: 1,   lyric: '', chord: 'E',  finger: 2 },
            { note: 'A4',  beats: 3,   lyric: '', chord: 'Am', finger: 2 }
        ], 0, 4)
    },
    {
        id: 'pd_turkish_march',
        title: 'Turkish March — Rondo Alla Turca (Mozart, 1783)',
        category: '🎻 Public Domain • Classical Masterpieces',
        key: 'A Minor',
        sharps: 0,
        beatsPerMeasure: 4,
        pickupBeats: 2,
        bpm: 116,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'Am', finger: 3, lhAttack: false },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'Am', finger: 2, lhAttack: false },
            { note: 'G#4', beats: 0.5, lyric: '', chord: 'E',  finger: 1, lhAttack: false },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'Am', finger: 2, lhAttack: false },

            { note: 'C5',  beats: 1.5, lyric: '', chord: 'Am', finger: 4, lhAttack: true },
            { note: 'D5',  beats: 0.5, lyric: '', chord: 'Dm', finger: 5 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'Am', finger: 3 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'E',  finger: 2 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'Am', finger: 3 },
            { note: 'E5',  beats: 1.5, lyric: '', chord: 'Am', finger: 5 },

            { note: 'F5',  beats: 0.5, lyric: '', chord: 'Dm', finger: 5 },
            { note: 'E5',  beats: 0.5, lyric: '', chord: 'Am', finger: 4 },
            { note: 'D#5', beats: 0.5, lyric: '', chord: 'B',  finger: 3 },
            { note: 'E5',  beats: 0.5, lyric: '', chord: 'Am', finger: 4 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'E',  finger: 2 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'Am', finger: 1 },
            { note: 'G#4', beats: 0.5, lyric: '', chord: 'E',  finger: 2 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'Am', finger: 3 },

            { note: 'B4',  beats: 0.5, lyric: '', chord: 'E',  finger: 2 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'Am', finger: 1 },
            { note: 'G#4', beats: 0.5, lyric: '', chord: 'E',  finger: 2 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'Am', finger: 3 },
            { note: 'C5',  beats: 1,   lyric: '', chord: 'Am', finger: 4 },
            { note: 'A4',  beats: 1,   lyric: '', chord: 'Am', finger: 2 },

            { note: 'C5',  beats: 0.5, lyric: '', chord: 'C',  finger: 2 },
            { note: 'D5',  beats: 0.5, lyric: '', chord: 'G',  finger: 3 },
            { note: 'E5',  beats: 0.5, lyric: '', chord: 'C',  finger: 4 },
            { note: 'F5',  beats: 0.5, lyric: '', chord: 'F',  finger: 5 },
            { note: 'E5',  beats: 0.5, lyric: '', chord: 'C',  finger: 4 },
            { note: 'D5',  beats: 0.5, lyric: '', chord: 'G',  finger: 3 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'C',  finger: 2 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'E',  finger: 1 },

            { note: 'A4',  beats: 0.5, lyric: '', chord: 'Am', finger: 2 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'E',  finger: 3 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'Am', finger: 4 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'E',  finger: 3 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'Am', finger: 2 },
            { note: 'G#4', beats: 0.5, lyric: '', chord: 'E',  finger: 1 },
            { note: 'A4',  beats: 2,   lyric: '', chord: 'Am', finger: 2 }
        ], 0, 4)
    },
    {
        id: 'pd_the_entertainer',
        title: 'The Entertainer — Main Theme (Scott Joplin, 1902)',
        category: '🎻 Public Domain • Classical Masterpieces',
        key: 'C Major',
        sharps: 0,
        beatsPerMeasure: 4,
        pickupBeats: 1.5,
        bpm: 92,
        isBuiltIn: true,
        notes: enrichSongNotes([
            { note: 'D4',  beats: 0.5, lyric: '', chord: 'C', finger: 1, lhAttack: false },
            { note: 'D#4', beats: 0.5, lyric: '', chord: 'C', finger: 2, lhAttack: false },
            { note: 'E4',  beats: 0.5, lyric: '', chord: 'C', finger: 3, lhAttack: false },

            { note: 'C5',  beats: 1,   lyric: '', chord: 'C', finger: 5, lhAttack: true },
            { note: 'E4',  beats: 0.5, lyric: '', chord: 'C', finger: 1 },
            { note: 'C5',  beats: 1,   lyric: '', chord: 'C', finger: 5 },
            { note: 'E4',  beats: 0.5, lyric: '', chord: 'C', finger: 1 },
            { note: 'C5',  beats: 1.5, lyric: '', chord: 'C', finger: 5 },

            { note: 'C5',  beats: 0.5, lyric: '', chord: 'F', finger: 2 },
            { note: 'D5',  beats: 0.5, lyric: '', chord: 'F', finger: 3 },
            { note: 'D#5', beats: 0.5, lyric: '', chord: 'F', finger: 4 },
            { note: 'E5',  beats: 0.5, lyric: '', chord: 'C', finger: 5 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'C', finger: 2 },
            { note: 'D5',  beats: 0.5, lyric: '', chord: 'C', finger: 3 },
            { note: 'E5',  beats: 1,   lyric: '', chord: 'C', finger: 5 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'G', finger: 1 },
            { note: 'D5',  beats: 1,   lyric: '', chord: 'G', finger: 4 },
            { note: 'C5',  beats: 2,   lyric: '', chord: 'C', finger: 3 },

            { note: 'D4',  beats: 0.5, lyric: '', chord: 'C', finger: 1 },
            { note: 'D#4', beats: 0.5, lyric: '', chord: 'C', finger: 2 },
            { note: 'E4',  beats: 0.5, lyric: '', chord: 'C', finger: 3 },
            { note: 'C5',  beats: 1,   lyric: '', chord: 'C', finger: 5 },
            { note: 'E4',  beats: 0.5, lyric: '', chord: 'C', finger: 1 },
            { note: 'C5',  beats: 1,   lyric: '', chord: 'C', finger: 5 },
            { note: 'E4',  beats: 0.5, lyric: '', chord: 'C', finger: 1 },
            { note: 'C5',  beats: 1.5, lyric: '', chord: 'C', finger: 5 },

            { note: 'A4',  beats: 0.5, lyric: '', chord: 'G', finger: 3 },
            { note: 'G4',  beats: 0.5, lyric: '', chord: 'G', finger: 2 },
            { note: 'F#4', beats: 0.5, lyric: '', chord: 'D', finger: 1 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'D', finger: 2 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'D', finger: 4 },
            { note: 'E5',  beats: 1,   lyric: '', chord: 'D', finger: 5 },
            { note: 'D5',  beats: 0.5, lyric: '', chord: 'G', finger: 4 },
            { note: 'C5',  beats: 0.5, lyric: '', chord: 'G', finger: 3 },
            { note: 'A4',  beats: 0.5, lyric: '', chord: 'G', finger: 2 },
            { note: 'D5',  beats: 2,   lyric: '', chord: 'G', finger: 4 },

            { note: 'D4',  beats: 0.5, lyric: '', chord: 'C', finger: 1 },
            { note: 'D#4', beats: 0.5, lyric: '', chord: 'C', finger: 2 },
            { note: 'E4',  beats: 0.5, lyric: '', chord: 'C', finger: 3 },
            { note: 'C5',  beats: 1,   lyric: '', chord: 'C', finger: 5 },
            { note: 'D5',  beats: 0.5, lyric: '', chord: 'C', finger: 4 },
            { note: 'E5',  beats: 1,   lyric: '', chord: 'C', finger: 5 },
            { note: 'B4',  beats: 0.5, lyric: '', chord: 'G', finger: 2 },
            { note: 'D5',  beats: 1,   lyric: '', chord: 'G', finger: 4 },
            { note: 'C5',  beats: 2.5, lyric: '', chord: 'C', finger: 3 }
        ], 0, 4)
    }
];

// --- Progressive 5-Level Difficulty Curriculum (1 Easiest -> 35 Hardest, 7 per Level) ---
export const DIFFICULTY_LEVELS = [
    {
        level: 1,
        label: 'Level 1 • First Steps',
        badge: '🌱 Lv.1',
        description: '5-finger C-Major white keys, zero hand shifts'
    },
    {
        level: 2,
        label: 'Level 2 • Growing Range',
        badge: '🌿 Lv.2',
        description: 'Expanding beyond 5 fingers, eighth notes & lively rhythms'
    },
    {
        level: 3,
        label: 'Level 3 • Octave, 3/4 & Sharps',
        badge: '🎹 Lv.3',
        description: 'Full octaves, 3/4 waltz meter, pickup beats & first accidentals'
    },
    {
        level: 4,
        label: 'Level 4 • Keys & Endurance',
        badge: '🎼 Lv.4',
        description: 'G Major / D Major key signatures & longer multi-phrase hymns'
    },
    {
        level: 5,
        label: 'Level 5 • Classical Mastery',
        badge: '🏆 Lv.5',
        description: 'Chromatic accidentals, expressive phrasing & wide leaps'
    }
];

const DIFFICULTY_LEVEL_MAP = Object.fromEntries(DIFFICULTY_LEVELS.map((d) => [d.level, d]));

const DIFFICULTY_CURRICULUM = {
    // Level 1: First Steps (7 songs)
    pd_hot_cross_buns:         { difficultyLevel: 1, difficultyOrder: 1,  skillFocus: 'First 3 white keys (E–D–C), steady beat' },
    pd_lightly_row:            { difficultyLevel: 1, difficultyOrder: 2,  skillFocus: 'Gentle 5-finger C position, zero shifts' },
    pd_mary_little_lamb:       { difficultyLevel: 1, difficultyOrder: 3,  skillFocus: '5-finger C position, quarter notes' },
    pd_go_tell_aunt_rhody:     { difficultyLevel: 1, difficultyOrder: 4,  skillFocus: 'Classic 5-finger contour & half notes' },
    pd_new_world_largo:        { difficultyLevel: 1, difficultyOrder: 5,  skillFocus: 'Slow 5-finger legato & dotted rhythms' },
    pd_ode_to_joy:             { difficultyLevel: 1, difficultyOrder: 6,  skillFocus: 'Classic 5-finger stepwise melody' },
    pd_when_the_saints:        { difficultyLevel: 1, difficultyOrder: 7,  skillFocus: 'Upbeat 5-finger rhythm & pickup beat' },
    // Level 2: Growing Range (7 songs)
    pd_row_your_boat:          { difficultyLevel: 2, difficultyOrder: 8,  skillFocus: '3/4 arpeggio skips across C4–C5' },
    pd_frere_jacques:          { difficultyLevel: 2, difficultyOrder: 9,  skillFocus: 'All-white-key G position & eighth runs' },
    pd_twinkle:                { difficultyLevel: 2, difficultyOrder: 10, skillFocus: 'Stretching up to A4 with steady leaps' },
    pd_london_bridge:          { difficultyLevel: 2, difficultyOrder: 11, skillFocus: 'Dotted eighth rhythms & nimble steps' },
    pd_old_macdonald:          { difficultyLevel: 2, difficultyOrder: 12, skillFocus: 'Repeated notes & wide G-position jumps' },
    pd_jingle_bells:           { difficultyLevel: 2, difficultyOrder: 13, skillFocus: 'Faster tempo & repeated-note endurance' },
    pd_camptown_races:         { difficultyLevel: 2, difficultyOrder: 14, skillFocus: 'Bouncy syncopation & octave stretch' },
    // Level 3: Octave, 3/4 & Sharps (7 songs)
    pd_joy_to_the_world:       { difficultyLevel: 3, difficultyOrder: 15, skillFocus: 'Full descending C-Major octave scale' },
    pd_aura_lee:               { difficultyLevel: 3, difficultyOrder: 16, skillFocus: 'Wide phrasing & first black key (F♯)' },
    pd_amazing_grace:          { difficultyLevel: 3, difficultyOrder: 17, skillFocus: '3/4 waltz meter in G Major with pickup' },
    pd_scarborough_fair:       { difficultyLevel: 3, difficultyOrder: 18, skillFocus: 'Expressive D-Dorian 3/4 ballad leaps' },
    pd_brahms_lullaby:         { difficultyLevel: 3, difficultyOrder: 19, skillFocus: 'Gentle 3/4 phrasing & hand shifts' },
    pd_silent_night:           { difficultyLevel: 3, difficultyOrder: 20, skillFocus: 'Wide 1.5-octave span & dotted 3/4 pulse' },
    pd_swan_lake:              { difficultyLevel: 3, difficultyOrder: 21, skillFocus: 'A-Minor dotted leaps & soaring legato' },
    // Level 4: Keys & Endurance (7 songs)
    pd_canon_in_d:             { difficultyLevel: 4, difficultyOrder: 22, skillFocus: 'Key of D Major (F♯ & C♯) at calm tempo' },
    pd_morning_mood:           { difficultyLevel: 4, difficultyOrder: 23, skillFocus: 'Flowing G-Major 3/4 arpeggios' },
    pd_auld_lang_syne:         { difficultyLevel: 4, difficultyOrder: 24, skillFocus: 'Longer G-Major melody with dotted rhythms' },
    pd_holy_holy_holy:         { difficultyLevel: 4, difficultyOrder: 25, skillFocus: 'Full D-Major hymn with wide leaps' },
    pd_jesu_joy:               { difficultyLevel: 4, difficultyOrder: 26, skillFocus: 'Running Baroque eighth notes in G Major' },
    pd_o_come_all_ye_faithful: { difficultyLevel: 4, difficultyOrder: 27, skillFocus: '62-note G-Major carol & hand shifts' },
    pd_danny_boy:              { difficultyLevel: 4, difficultyOrder: 28, skillFocus: 'Soaring Irish ballad spanning E4–G5' },
    // Level 5: Classical Mastery (7 songs)
    pd_minuet_in_g:            { difficultyLevel: 5, difficultyOrder: 29, skillFocus: 'Baroque 3/4 phrasing & 11 melodic leaps' },
    pd_greensleeves:           { difficultyLevel: 5, difficultyOrder: 30, skillFocus: 'A-Minor 3/4 with 12 raised-scale accidentals' },
    pd_mountain_king:          { difficultyLevel: 5, difficultyOrder: 31, skillFocus: 'Brisk E-Minor chromatic climb & accents' },
    pd_moonlight_sonata:       { difficultyLevel: 5, difficultyOrder: 32, skillFocus: 'Sustained arpeggio voicings & G♯/C♯ turns' },
    pd_turkish_march:          { difficultyLevel: 5, difficultyOrder: 33, skillFocus: 'Fast chromatic Mozart turns & articulation' },
    pd_the_entertainer:        { difficultyLevel: 5, difficultyOrder: 34, skillFocus: 'Ragtime syncopation & chromatic D♯ slides' },
    pd_fur_elise:              { difficultyLevel: 5, difficultyOrder: 35, skillFocus: 'Rapid chromatic E5–D♯5 turns & wide leaps' }
};

export function computeSongDifficulty(song) {
    const notesList = Array.isArray(song?.notes) ? song.notes : [];
    const midis = notesList.map((n) => KEY_MAP[n.note]?.midi || 60);
    const span = midis.length > 0 ? Math.max(...midis) - Math.min(...midis) : 0;
    const blackKeys = notesList.filter((n) => KEY_MAP[n.note]?.isBlack).length;
    const leaps = midis.slice(1).filter((m, i) => Math.abs(m - midis[i]) >= 5).length;
    const hasShortNotes = notesList.some((n) => Number(n.beats) <= 0.5);
    const bpm = Number(song?.bpm) || 96;
    const isTriple = Number(song?.beatsPerMeasure) === 3;
    const sharps = Math.abs(Number(song?.sharps) || 0);
    const noteCount = notesList.length;

    const rawScore =
        Math.max(0, span - 5) * 2.1 +
        blackKeys * 3.2 +
        leaps * 2.4 +
        (hasShortNotes ? 7 : 0) +
        Math.max(0, bpm - 85) * 0.25 +
        (isTriple ? 6 : 0) +
        sharps * 5 +
        Math.max(0, noteCount - 20) * 0.35;
    const score = Math.round(rawScore);

    let level = 1;
    if (song?.difficultyLevel >= 1 && song?.difficultyLevel <= 5) {
        level = song.difficultyLevel;
    } else if (score >= 62) {
        level = 5;
    } else if (score >= 42) {
        level = 4;
    } else if (score >= 26) {
        level = 3;
    } else if (score >= 13) {
        level = 2;
    }

    const meta = DIFFICULTY_LEVEL_MAP[level] || DIFFICULTY_LEVELS[0];
    return {
        level,
        score,
        label: meta.label,
        badge: meta.badge
    };
}

export const STARTER_SONGS = RAW_STARTER_SONGS.map((song) => {
    const meta = DIFFICULTY_CURRICULUM[song.id] || {};
    const diff = computeSongDifficulty({ ...song, difficultyLevel: meta.difficultyLevel });
    return {
        ...song,
        difficultyLevel: meta.difficultyLevel || diff.level,
        difficultyOrder: meta.difficultyOrder || 999,
        difficultyScore: diff.score,
        skillFocus: meta.skillFocus || ''
    };
}).sort((a, b) => a.difficultyOrder - b.difficultyOrder);

export function getDifficultyOrderedSongs(localSongs = []) {
    const builtInOrdered = [...STARTER_SONGS].sort((a, b) => a.difficultyOrder - b.difficultyOrder);
    const localOrdered = (Array.isArray(localSongs) ? localSongs : [])
        .map((song) => {
            const diff = computeSongDifficulty(song);
            return {
                ...song,
                difficultyLevel: diff.level,
                difficultyScore: diff.score
            };
        })
        .sort((a, b) => a.difficultyScore - b.difficultyScore);
    return { builtInOrdered, localOrdered };
}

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
    const enrichedNotes = enrichSongNotes(song.notes, song.sharps || 0, song.beatsPerMeasure || 4);
    const diff = computeSongDifficulty({ ...song, notes: enrichedNotes, difficultyLevel: undefined });
    const record = {
        ...song,
        id: song.id || ('local_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
        isBuiltIn: false,
        createdAt: song.createdAt || Date.now(),
        difficultyLevel: diff.level,
        difficultyScore: diff.score,
        notes: enrichedNotes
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
