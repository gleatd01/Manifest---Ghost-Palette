/**
 * Little Drummer Boy - Key of D Major (1-Handed Lead Sheet)
 * Transcribed directly from the PraiseCharts Lead Sheet (q = 104 BPM, 4/4 time)
 * Completely standalone for /piano/ side project.
 */

export const SONG_META = {
    title: 'Little Drummer Boy',
    key: 'D Major (F♯, C♯)',
    bpm: 104,
    timeSignature: '4/4'
};

export const BACKING_TRACK = {
    defaultUrl: 'https://cs1.mp3.pm/download/39536746/Q3RrODJRN2ZsWlVsL1kwY0k3bWl5dHBOd3J0VjhUZzNUdnM2cktvVDMvSlNWOWRxMVFBUlJGNVZRYU1GUzlkbXlubkc3V3U4UGNsTW5mUXhET3lRdDVYd1NudnR0Y2FMTFluS2NST21CbHpBWjFFdDhOaGRhc2RWN2ZNZjN2SUY/For_King_And_Country_-_Little_Drummer_Boy_(mp3.pm).mp3',
    proxyUrl: './backing-track.mp3',
    bpm: 104,
    originSec: 1.230,
    durationSec: 213.94,
    sectionStartBeats: {
        full: 0,
        v1: 8,
        v2: 112,
        v3: 216
    },
    interludes: [
        { startBeat: 0,   endBeat: 16,  label: '🥁 Intro — Band In (Toms Groove)', nextLabel: 'Verse 1' },
        { startBeat: 106, endBeat: 120, label: '🥁 Instrumental Break — Toms Groove', nextLabel: 'Verse 2' },
        { startBeat: 210, endBeat: 224, label: '🥁 Instrumental Break — Toms Groove', nextLabel: 'Verse 3' },
        { startBeat: 314, endBeat: 360, label: '🥁 Outro — Toms & Drums!', nextLabel: 'Finish' }
    ]
};

// Left-Hand Bass keys (C3 - B3) for 2-Hand Mode + Right-Hand Melody keys (C4 - D5)
// bassStaffPos: relative to G2 = 0 (Bass Clef lines: G2=0, B2=2, D3=4, F3=6, A3=8)
export const LH_PIANO_KEYS = [
    { note: 'C3',  midi: 48, freq: 130.81, isBlack: false, label: 'C',  bassPos: 3, color: '#a855f7', hand: 'L' },
    { note: 'C#3', midi: 49, freq: 138.59, isBlack: true,  label: 'C♯', bassPos: 3, color: '#64748b', hand: 'L' },
    { note: 'D3',  midi: 50, freq: 146.83, isBlack: false, label: 'D',  bassPos: 4, color: '#ef4444', hand: 'L' },
    { note: 'D#3', midi: 51, freq: 155.56, isBlack: true,  label: 'D♯', bassPos: 4, color: '#64748b', hand: 'L' },
    { note: 'E3',  midi: 52, freq: 164.81, isBlack: false, label: 'E',  bassPos: 5, color: '#f97316', hand: 'L' },
    { note: 'F3',  midi: 53, freq: 174.61, isBlack: false, label: 'F',  bassPos: 6, color: '#64748b', hand: 'L' },
    { note: 'F#3', midi: 54, freq: 185.00, isBlack: true,  label: 'F♯', bassPos: 6, color: '#eab308', hand: 'L' },
    { note: 'G3',  midi: 55, freq: 196.00, isBlack: false, label: 'G',  bassPos: 7, color: '#22c55e', hand: 'L' },
    { note: 'G#3', midi: 56, freq: 207.65, isBlack: true,  label: 'G♯', bassPos: 7, color: '#64748b', hand: 'L' },
    { note: 'A3',  midi: 57, freq: 220.00, isBlack: false, label: 'A',  bassPos: 8, color: '#06b6d4', hand: 'L' },
    { note: 'A#3', midi: 58, freq: 233.08, isBlack: true,  label: 'A♯', bassPos: 8, color: '#64748b', hand: 'L' },
    { note: 'B3',  midi: 59, freq: 246.94, isBlack: false, label: 'B',  bassPos: 9, color: '#3b82f6', hand: 'L' }
];

// Right-Hand Melody keys (C4 to D5)
export const PIANO_KEYS = [
    { note: 'C4',  midi: 60, freq: 261.63, isBlack: false, label: 'C',  staffPos: -2, color: '#94a3b8', hand: 'R' },
    { note: 'C#4', midi: 61, freq: 277.18, isBlack: true,  label: 'C♯', staffPos: -2, color: '#64748b', hand: 'R' },
    { note: 'D4',  midi: 62, freq: 293.66, isBlack: false, label: 'D',  staffPos: -1, color: '#ef4444', hand: 'R' }, // Red
    { note: 'D#4', midi: 63, freq: 311.13, isBlack: true,  label: 'D♯', staffPos: -1, color: '#64748b', hand: 'R' },
    { note: 'E4',  midi: 64, freq: 329.63, isBlack: false, label: 'E',  staffPos: 0,  color: '#f97316', hand: 'R' }, // Orange
    { note: 'F4',  midi: 65, freq: 349.23, isBlack: false, label: 'F',  staffPos: 1,  color: '#64748b', hand: 'R' },
    { note: 'F#4', midi: 66, freq: 369.99, isBlack: true,  label: 'F♯', staffPos: 1,  color: '#eab308', hand: 'R' }, // Gold/Yellow
    { note: 'G4',  midi: 67, freq: 392.00, isBlack: false, label: 'G',  staffPos: 2,  color: '#22c55e', hand: 'R' }, // Green
    { note: 'G#4', midi: 68, freq: 415.30, isBlack: true,  label: 'G♯', staffPos: 2,  color: '#64748b', hand: 'R' },
    { note: 'A4',  midi: 69, freq: 440.00, isBlack: false, label: 'A',  staffPos: 3,  color: '#06b6d4', hand: 'R' }, // Cyan
    { note: 'A#4', midi: 70, freq: 466.16, isBlack: true,  label: 'A♯', staffPos: 3,  color: '#64748b', hand: 'R' },
    { note: 'B4',  midi: 71, freq: 493.88, isBlack: false, label: 'B',  staffPos: 4,  color: '#3b82f6', hand: 'R' }, // Blue
    { note: 'C5',  midi: 72, freq: 523.25, isBlack: false, label: 'C♮', staffPos: 5,  color: '#a855f7', hand: 'R' }, // Purple (C natural!)
    { note: 'C#5', midi: 73, freq: 554.37, isBlack: true,  label: 'C♯', staffPos: 5,  color: '#64748b', hand: 'R' },
    { note: 'D5',  midi: 74, freq: 587.33, isBlack: false, label: 'D',  staffPos: 6,  color: '#ef4444', hand: 'R' }
];

export const ALL_PIANO_KEYS = [...LH_PIANO_KEYS, ...PIANO_KEYS];
export const KEY_MAP = Object.fromEntries(ALL_PIANO_KEYS.map(k => [k.note, k]));

// Chord -> Left Hand bass note & suggested LH finger (5=Pinky, 1=Thumb)
export const CHORD_TO_LH = {
    'D':    { note: 'D3',  finger: 4 },
    'Dsus': { note: 'D3',  finger: 4 },
    'Em7':  { note: 'E3',  finger: 3 },
    'D/F#': { note: 'F#3', finger: 2 },
    'G':    { note: 'G3',  finger: 1 },
    'A':    { note: 'A3',  finger: 1 },
    'Asus': { note: 'A3',  finger: 1 },
    'C':    { note: 'C3',  finger: 5 }
};

// Helper to build a verse using the exact melodic structure from the 3-page Lead Sheet
function buildVerse(sectionId, sectionName, lyrics, verseStartTrackBeat = 16) {
    // Each note: { note, beats, lyric, chord, measure, finger, natural? }
    const [
        l1, l2, l3, l4, l5, l6, l7, l8, l9,
        l10, l11, l12, l13, l14, l15, l16, l17, l18, l19, l20,
        l21, l22, l23, l24, l25, l26, l27, l28, l29, l30, l31,
        l32, l33, l34, l35, l36, l37, l38, l39, l40, l41, l42,
        l43, l44, l45, l46,
        l47, l48, l49, l50,
        l51, l52, l53, l54, l55, l56, l57, l58, l59, l60,
        l61, l62, l63, l64
    ] = lyrics;

    const raw = [
        // Phrase 1: "Come, they told me Pa rum pa pum pum"
        { note: 'D4',  beats: 3,   lyric: l1,  chord: 'D',    finger: 1, phrase: 1 },
        { note: 'E4',  beats: 1,   lyric: l2,  chord: 'D',    finger: 2, phrase: 1 },
        { note: 'F#4', beats: 2,   lyric: l3,  chord: 'D',    finger: 3, phrase: 1 },
        { note: 'F#4', beats: 1,   lyric: l4,  chord: 'D',    finger: 3, phrase: 1 },
        { note: 'F#4', beats: 1,   lyric: l5,  chord: 'D',    finger: 3, phrase: 1 },
        { note: 'G4',  beats: 0.5, lyric: l6,  chord: 'D',    finger: 4, phrase: 1 },
        { note: 'F#4', beats: 0.5, lyric: l7,  chord: 'D',    finger: 3, phrase: 1 },
        { note: 'G4',  beats: 1,   lyric: l8,  chord: 'D',    finger: 4, phrase: 1 },
        { note: 'F#4', beats: 2,   lyric: l9,  chord: 'D',    finger: 3, phrase: 1 },

        // Phrase 2: "Our newborn King to see Pa rum pa pum pum"
        { note: 'D4',  beats: 1,   lyric: l10, chord: 'D',    finger: 1, phrase: 2 },
        { note: 'D4',  beats: 1,   lyric: l11, chord: 'D',    finger: 1, phrase: 2 },
        { note: 'E4',  beats: 1,   lyric: l12, chord: 'D',    finger: 2, phrase: 2 },
        { note: 'F#4', beats: 1,   lyric: l13, chord: 'D',    finger: 3, phrase: 2 },
        { note: 'F#4', beats: 1,   lyric: l14, chord: 'D',    finger: 3, phrase: 2 },
        { note: 'F#4', beats: 1,   lyric: l15, chord: 'D',    finger: 3, phrase: 2 },
        { note: 'F#4', beats: 1,   lyric: l16, chord: 'D',    finger: 3, phrase: 2 },
        { note: 'G4',  beats: 0.5, lyric: l17, chord: 'D',    finger: 4, phrase: 2 },
        { note: 'F#4', beats: 0.5, lyric: l18, chord: 'D',    finger: 3, phrase: 2 },
        { note: 'G4',  beats: 1,   lyric: l19, chord: 'D',    finger: 4, phrase: 2 },
        { note: 'F#4', beats: 2,   lyric: l20, chord: 'D',    finger: 3, phrase: 2 },

        // Phrase 3: "Our finest gifts we bring Pa rum pa pum pum"
        { note: 'E4',  beats: 1,   lyric: l21, chord: 'Em7',  finger: 1, phrase: 3 },
        { note: 'F#4', beats: 1,   lyric: l22, chord: 'Em7',  finger: 2, phrase: 3 },
        { note: 'G4',  beats: 1,   lyric: l23, chord: 'Em7',  finger: 3, phrase: 3 },
        { note: 'A4',  beats: 1,   lyric: l24, chord: 'G',    finger: 4, phrase: 3 },
        { note: 'A4',  beats: 1,   lyric: l25, chord: 'G',    finger: 4, phrase: 3 },
        { note: 'A4',  beats: 1,   lyric: l26, chord: 'G',    finger: 4, phrase: 3 },
        { note: 'B4',  beats: 1,   lyric: l27, chord: 'G',    finger: 5, phrase: 3 },
        { note: 'A4',  beats: 0.5, lyric: l28, chord: 'D/F#', finger: 4, phrase: 3 },
        { note: 'G4',  beats: 0.5, lyric: l29, chord: 'D/F#', finger: 3, phrase: 3 },
        { note: 'F#4', beats: 1,   lyric: l30, chord: 'D/F#', finger: 2, phrase: 3 },
        { note: 'E4',  beats: 2,   lyric: l31, chord: 'A',    finger: 1, phrase: 3 },

        // Phrase 4: "To lay before the King Pa rum pa pum pum" (C natural!)
        { note: 'E4',  beats: 1,   lyric: l32, chord: 'Em7',  finger: 1, phrase: 4 },
        { note: 'F#4', beats: 1,   lyric: l33, chord: 'Em7',  finger: 2, phrase: 4 },
        { note: 'G4',  beats: 1,   lyric: l34, chord: 'Em7',  finger: 2, phrase: 4 },
        { note: 'A4',  beats: 1,   lyric: l35, chord: 'G',    finger: 3, phrase: 4 },
        { note: 'A4',  beats: 1,   lyric: l36, chord: 'G',    finger: 3, phrase: 4 },
        { note: 'A4',  beats: 1,   lyric: l37, chord: 'G',    finger: 3, phrase: 4 },
        { note: 'B4',  beats: 1,   lyric: l38, chord: 'G',    finger: 4, phrase: 4 },
        { note: 'C5',  beats: 0.5, lyric: l39, chord: 'C',    finger: 5, phrase: 4, natural: true },
        { note: 'B4',  beats: 0.5, lyric: l40, chord: 'C',    finger: 4, phrase: 4 },
        { note: 'A4',  beats: 1,   lyric: l41, chord: 'C',    finger: 3, phrase: 4 },
        { note: 'G4',  beats: 2,   lyric: l42, chord: 'C',    finger: 2, phrase: 4 },

        // Phrase 5: "Rum pa pum pum, rum pa pum pum"
        { note: 'B4',  beats: 0.5, lyric: l43, chord: 'G',    finger: 5, phrase: 5 },
        { note: 'A4',  beats: 0.5, lyric: l44, chord: 'G',    finger: 4, phrase: 5 },
        { note: 'G4',  beats: 1,   lyric: l45, chord: 'G',    finger: 3, phrase: 5 },
        { note: 'F#4', beats: 2,   lyric: l46, chord: 'G',    finger: 2, phrase: 5 },
        { note: 'A4',  beats: 0.5, lyric: l47, chord: 'Asus', finger: 4, phrase: 5 },
        { note: 'G4',  beats: 0.5, lyric: l48, chord: 'Asus', finger: 3, phrase: 5 },
        { note: 'F#4', beats: 1,   lyric: l49, chord: 'Asus', finger: 2, phrase: 5 },
        { note: 'E4',  beats: 2,   lyric: l50, chord: 'Asus', finger: 1, phrase: 5 },

        // Phrase 6: "So to honor Him Pa rum pa pum pum, When we come"
        { note: 'D4',  beats: 2,   lyric: l51, chord: 'D',    finger: 1, phrase: 6 },
        { note: 'E4',  beats: 1,   lyric: l52, chord: 'D',    finger: 2, phrase: 6 },
        { note: 'F#4', beats: 1,   lyric: l53, chord: 'D',    finger: 3, phrase: 6 },
        { note: 'F#4', beats: 1,   lyric: l54, chord: 'D',    finger: 3, phrase: 6 },
        { note: 'F#4', beats: 1,   lyric: l55, chord: 'D',    finger: 3, phrase: 6 },
        { note: 'F#4', beats: 1,   lyric: l56, chord: 'D',    finger: 3, phrase: 6 },
        { note: 'G4',  beats: 0.5, lyric: l57, chord: 'D',    finger: 4, phrase: 6 },
        { note: 'F#4', beats: 0.5, lyric: l58, chord: 'D',    finger: 3, phrase: 6 },
        { note: 'G4',  beats: 1,   lyric: l59, chord: 'D',    finger: 4, phrase: 6 },
        { note: 'F#4', beats: 2,   lyric: l60, chord: 'D',    finger: 3, phrase: 6 },
        { note: 'E4',  beats: 0.5, lyric: l61, chord: 'D',    finger: 2, phrase: 6 },
        { note: 'D4',  beats: 0.5, lyric: l62, chord: 'D',    finger: 1, phrase: 6 },
        { note: 'E4',  beats: 1,   lyric: l63, chord: 'D',    finger: 2, phrase: 6 },
        { note: 'D4',  beats: 2,   lyric: l64, chord: 'D',    finger: 1, phrase: 6 }
    ];

    // Exact recording rest gaps (in beats) matching the studio MP3 & PraiseCharts Lead Sheet
    const TRACK_REST_BEFORE = { 9: 5, 20: 5, 31: 5, 50: 5, 60: 2 };
    let trackCursor = verseStartTrackBeat;

    return {
        id: sectionId,
        name: sectionName,
        notes: raw.map((item, idx) => {
            trackCursor += TRACK_REST_BEFORE[idx] || 0;
            const trackBeat = trackCursor;
            trackCursor += item.beats;
            const lh = CHORD_TO_LH[item.chord] || { note: 'D3', finger: 4 };
            const isLhAttack = idx === 0 || item.chord !== raw[idx - 1].chord || item.phrase !== raw[idx - 1].phrase;
            return {
                ...item,
                id: `${sectionId}_${idx}`,
                section: sectionName,
                trackBeat,
                lhNote: lh.note,
                lhFinger: lh.finger,
                lhAttack: isLhAttack
            };
        })
    };
}

export const VERSE_1 = buildVerse('v1', 'Verse 1', [
    'Come,', 'they', 'told', 'me', 'Pa', 'rum', 'pa', 'pum', 'pum',
    'Our', 'new-', 'born', 'King', 'to', 'see', 'Pa', 'rum', 'pa', 'pum', 'pum',
    'Our', 'fin-', 'est', 'gifts', 'we', 'bring', 'Pa', 'rum', 'pa', 'pum', 'pum',
    'To', 'lay', 'be-', 'fore', 'the', 'King', 'Pa', 'rum', 'pa', 'pum', 'pum',
    'Rum', 'pa', 'pum', 'pum',
    'rum', 'pa', 'pum', 'pum',
    'So', 'to', 'hon-', 'or', 'Him', 'Pa', 'rum', 'pa', 'pum', 'pum',
    'When', '—', 'we', 'come'
], 16);

export const VERSE_2 = buildVerse('v2', 'Verse 2', [
    'Lit-', 'tle', 'Ba-', 'by', 'Pa', 'rum', 'pa', 'pum', 'pum',
    'I', 'am', 'a', 'poor', 'boy', 'too', 'Pa', 'rum', 'pa', 'pum', 'pum',
    'I', 'have', 'no', 'gifts', 'to', 'bring', 'Pa', 'rum', 'pa', 'pum', 'pum',
    "That's", 'fit', 'to', 'give', 'a', 'King', 'Pa', 'rum', 'pa', 'pum', 'pum',
    'Rum', 'pa', 'pum', 'pum',
    'rum', 'pa', 'pum', 'pum',
    'Shall', 'I', 'play', 'for', 'you', 'Pa', 'rum', 'pa', 'pum', 'pum',
    'On', '—', 'my', 'drum'
], 120);

export const VERSE_3 = buildVerse('v3', 'Verse 3', [
    'Mar-', 'y', 'nod-', 'ded', 'Pa', 'rum', 'pa', 'pum', 'pum',
    'The', 'ox', 'and', 'lamb', 'kept', 'time', 'Pa', 'rum', 'pa', 'pum', 'pum',
    'I', 'played', 'my', 'drum', 'for', 'Him', 'Pa', 'rum', 'pa', 'pum', 'pum',
    'I', 'played', 'my', 'best', 'for', 'Him', 'Pa', 'rum', 'pa', 'pum', 'pum',
    'Rum', 'pa', 'pum', 'pum',
    'rum', 'pa', 'pum', 'pum',
    'Then', 'He', 'smiled', 'at', 'me', 'Pa', 'rum', 'pa', 'pum', 'pum',
    'Me', 'and', 'my', 'drum'
], 224);

export const SECTIONS = {
    v1: VERSE_1,
    v2: VERSE_2,
    v3: VERSE_3,
    full: {
        id: 'full',
        name: 'Full Song (Verses 1–3)',
        notes: [...VERSE_1.notes, ...VERSE_2.notes, ...VERSE_3.notes]
    }
};
