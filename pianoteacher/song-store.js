/**
 * MusicXML-Backed Song Store (Manifest DB Catalog + Static Local Reference Fallback + Device-Only IndexedDB Cache)
 *
 * HARD RULE (see /AGENTS.md):
 * Zero hand-typed or invented notes live here. All built-in songs come exclusively from
 * verified public-domain MusicXML files served from the Manifest database (or ./songs/ fallback).
 * User-uploaded sheet music stays strictly in the user's browser IndexedDB (user_songs) and
 * never touches or pollutes the shared Manifest database.
 */

const PITCH_META = [
    { name: 'C',  label: 'C',  isBlack: false, diatonic: 0, color: '#a855f7' },
    { name: 'C#', label: 'C♯', isBlack: true,  diatonic: 0, color: '#8b5cf6' },
    { name: 'D',  label: 'D',  isBlack: false, diatonic: 1, color: '#ef4444' },
    { name: 'D#', label: 'D♯', isBlack: true,  diatonic: 1, color: '#f43f5e' },
    { name: 'E',  label: 'E',  isBlack: false, diatonic: 2, color: '#f97316' },
    { name: 'F',  label: 'F',  isBlack: false, diatonic: 3, color: '#eab308' },
    { name: 'F#', label: 'F♯', isBlack: true,  diatonic: 3, color: '#eab308' },
    { name: 'G',  label: 'G',  isBlack: false, diatonic: 4, color: '#22c55e' },
    { name: 'G#', label: 'G♯', isBlack: true,  diatonic: 4, color: '#10b981' },
    { name: 'A',  label: 'A',  isBlack: false, diatonic: 5, color: '#06b6d4' },
    { name: 'A#', label: 'A♯', isBlack: true,  diatonic: 5, color: '#0ea5e9' },
    { name: 'B',  label: 'B',  isBlack: false, diatonic: 6, color: '#3b82f6' }
];

// Full piano range C2 (MIDI 36) through C6 (MIDI 84) so real MusicXML notes are never clamped or transposed.
// staffPos is treble diatonic step relative to E4 = 0 (E4=0, G4=2, B4=4, D5=6, F5=8).
// bassPos is bass diatonic step relative to G2 = 0 (G2=0, B2=2, D3=4, F3=6, A3=8).
function buildPianoKeys() {
    const keys = [];
    for (let midi = 36; midi <= 84; midi++) {
        const pc = midi % 12;
        const octave = Math.floor(midi / 12) - 1;
        const meta = PITCH_META[pc];
        const absDiatonic = octave * 7 + meta.diatonic;
        const staffPos = absDiatonic - (4 * 7 + 2); // E4 = 30
        const bassPos = absDiatonic - (2 * 7 + 4);  // G2 = 18
        const freq = Math.round(440 * Math.pow(2, (midi - 69) / 12) * 100) / 100;
        keys.push({
            note: `${meta.name}${octave}`,
            midi,
            freq,
            isBlack: meta.isBlack,
            label: meta.label,
            staffPos,
            bassPos,
            color: meta.isBlack && midi < 60 ? '#64748b' : meta.color,
            hand: midi < 60 ? 'L' : 'R'
        });
    }
    return keys;
}

export const KEYBOARD_KEYS = buildPianoKeys();
export const RH_KEYS = KEYBOARD_KEYS.filter(k => k.midi >= 60 && k.midi <= 84);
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
    const slashMatch = chordStr.match(/\/([A-G][#b♯♭]?)/);
    const rootRaw = slashMatch ? slashMatch[1] : (chordStr.match(/^([A-G][#b♯♭]?)/)?.[1] || 'C');
    const normalized = rootRaw.replace('♯', '#').replace('♭', 'b');
    return CHORD_ROOT_TO_LH[normalized] || { note: 'C3', finger: 5 };
}

/**
 * Normalize parsed song notes and assign comfortable 1..5 right-hand fingerings.
 * HARD RULE: Never auto-generate left-hand / bass notes from chord symbols.
 * lhNote / lhExplicit / lhAttack are set ONLY when the source score itself includes an explicit LH note.
 */
export function enrichSongNotes(rawNotes, defaultKeySharps = 0, beatsPerMeasure = 4) {
    if (!rawNotes || rawNotes.length === 0) return [];

    const midis = rawNotes.map(n => KEY_MAP[n.note]?.midi || 64).sort((a, b) => a - b);
    const baseMidi = midis[Math.floor(midis.length * 0.2)] || 60;

    let prevChord = '';

    return rawNotes.map((item, idx) => {
        const keyInfo = KEY_MAP[item.note] || KEY_MAP['C4'];
        const autoFinger = Math.max(1, Math.min(5, Math.round((keyInfo.midi - baseMidi) / 2) + 1));
        const chord = item.chord !== undefined ? (item.chord || '') : prevChord;
        prevChord = chord;

        const hasExplicitLh = Boolean(item.lhNote && KEY_MAP[item.lhNote]);
        const lhFinger = hasExplicitLh ? (item.lhFinger || 3) : null;
        const lhAttack = hasExplicitLh ? Boolean(item.lhAttack) : false;

        return {
            id: `n_${idx}`,
            note: keyInfo.note,
            beats: Math.max(0.25, Number(item.beats) || 1),
            restBefore: Number(item.restBefore) || 0,
            lyric: item.lyric ?? '',
            chord,
            finger: item.finger || autoFinger,
            phrase: item.phrase || 1,
            lhNote: hasExplicitLh ? item.lhNote : null,
            lhExplicit: hasExplicitLh,
            lhFinger,
            lhAttack
        };
    });
}

// --- Progressive 5-Level Difficulty Curriculum (Metadata driven by DB / catalog.json) ---
export const DIFFICULTY_LEVELS = [
    {
        level: 1,
        label: 'Level 1 • First Steps',
        badge: '🌱 Lv.1',
        description: 'Gentle beginner melodies, narrow hand spans & steady beats'
    },
    {
        level: 2,
        label: 'Level 2 • Growing Range',
        badge: '🌿 Lv.2',
        description: 'Expanding range, eighth-note motion & classic folk tunes'
    },
    {
        level: 3,
        label: 'Level 3 • Keys, 3/4 & Phrasing',
        badge: '🎹 Lv.3',
        description: 'Wider spans, triple meter, pickup beats & introductory sharps/flats'
    },
    {
        level: 4,
        label: 'Level 4 • Hymns, Carols & Endurance',
        badge: '🎼 Lv.4',
        description: 'Multi-phrase scores, key signatures & optional written bass parts'
    },
    {
        level: 5,
        label: 'Level 5 • Advancing Repertoire',
        badge: '🏆 Lv.5',
        description: 'Longer melodies, chromatic accidentals & expressive leaps'
    }
];

const DIFFICULTY_LEVEL_MAP = Object.fromEntries(DIFFICULTY_LEVELS.map((d) => [d.level, d]));

export const STARTER_SONGS = [];

export function computeSongDifficulty(song) {
    const notesList = Array.isArray(song?.notes) ? song.notes : [];
    if (notesList.length === 0) {
        const level = (song?.difficultyLevel >= 1 && song?.difficultyLevel <= 5) ? song.difficultyLevel : 1;
        const meta = DIFFICULTY_LEVEL_MAP[level] || DIFFICULTY_LEVELS[0];
        return {
            level,
            score: Number(song?.difficultyScore) || 0,
            label: meta.label,
            badge: meta.badge
        };
    }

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

export function getDifficultyOrderedSongs(builtInCatalog = [], localSongs = []) {
    const builtInOrdered = (Array.isArray(builtInCatalog) ? builtInCatalog : [])
        .slice()
        .sort((a, b) =>
            (Number(a.difficultyLevel) || 99) - (Number(b.difficultyLevel) || 99) ||
            (Number(a.difficultyOrder) || 9999) - (Number(b.difficultyOrder) || 9999) ||
            (Number(a.difficultyScore) || 0) - (Number(b.difficultyScore) || 0) ||
            String(a.title || '').localeCompare(String(b.title || ''))
        );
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

// --- Client-Side IndexedDB (User Local Uploads + Cached DB Catalog & MusicXML Blobs) ---
const DB_NAME = 'PianoTeacherLocalSongsDB';
const DB_VERSION = 2;
const STORE_NAME = 'user_songs';
const CATALOG_STORE = 'db_catalog';
const XML_CACHE_STORE = 'xml_cache';

function openLocalSongsDB() {
    return new Promise((resolve, reject) => {
        if (typeof indexedDB === 'undefined') {
            reject(new Error('IndexedDB unavailable'));
            return;
        }
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            }
            if (!db.objectStoreNames.contains(CATALOG_STORE)) {
                db.createObjectStore(CATALOG_STORE, { keyPath: 'key' });
            }
            if (!db.objectStoreNames.contains(XML_CACHE_STORE)) {
                db.createObjectStore(XML_CACHE_STORE, { keyPath: 'slug' });
            }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}

async function idbGet(storeName, key) {
    try {
        const db = await openLocalSongsDB();
        return await new Promise((resolve, reject) => {
            const tx = db.transaction(storeName, 'readonly');
            const req = tx.objectStore(storeName).get(key);
            req.onsuccess = () => resolve(req.result || null);
            req.onerror = () => reject(req.error);
        });
    } catch (e) {
        return null;
    }
}

async function idbPut(storeName, value) {
    try {
        const db = await openLocalSongsDB();
        await new Promise((resolve, reject) => {
            const tx = db.transaction(storeName, 'readwrite');
            tx.objectStore(storeName).put(value);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    } catch (e) {
        // Ignore cache write errors in private/restricted browsers
    }
}

function fetchWithTimeout(url, timeoutMs = 3500) {
    if (typeof AbortController === 'undefined') {
        return fetch(url);
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    return fetch(url, { signal: controller.signal })
        .finally(() => clearTimeout(timer));
}

function mapCatalogEntry(raw) {
    const slug = raw.slug || raw.id;
    const filename = raw.filename || raw.file || `${slug}.musicxml`;
    return {
        id: `db_${slug}`,
        dbId: raw.id ?? null,
        slug,
        file: filename,
        title: raw.title || slug,
        composer: raw.composer || '',
        category: raw.category || 'Public Domain',
        source: raw.source || '',
        license: raw.license || 'Public Domain',
        difficultyLevel: Number(raw.difficulty_level ?? raw.difficultyLevel) || 1,
        difficultyOrder: Number(raw.difficulty_order ?? raw.difficultyOrder) || 999,
        difficultyScore: Number(raw.difficulty_score ?? raw.difficultyScore) || 0,
        skillFocus: raw.skill_focus ?? raw.skillFocus ?? '',
        key: raw.key_signature ?? raw.key ?? 'C Major',
        sharps: Number(raw.sharps) || 0,
        beatsPerMeasure: Number(raw.beats_per_measure ?? raw.beatsPerMeasure) || 4,
        bpm: Number(raw.bpm) || 96,
        noteCount: Number(raw.note_count ?? raw.noteCount) || 0,
        hasLeftHand: Boolean(raw.has_left_hand ?? raw.hasLeftHand),
        updatedAt: raw.updated_at ?? raw.updatedAt ?? '',
        isBuiltIn: true,
        notes: null
    };
}

/**
 * Load the shared MusicXML song catalog from the Manifest PostgreSQL DB (/api/pianoteacher/songs),
 * falling back to IndexedDB offline cache, and then the static ./songs/catalog.json reference copy.
 */
export async function fetchBuiltInCatalog() {
    // 1. Live Manifest Database API
    try {
        const res = await fetchWithTimeout('/api/pianoteacher/songs', 3500);
        if (res.ok) {
            const payload = await res.json();
            const list = Array.isArray(payload?.songs) ? payload.songs : (Array.isArray(payload) ? payload : []);
            if (list.length > 0) {
                const mapped = list.map(mapCatalogEntry);
                await idbPut(CATALOG_STORE, { key: 'main', updatedAt: Date.now(), songs: mapped });
                return mapped;
            }
        }
    } catch (e) {
        // Offline or standalone static host — fall through
    }

    // 2. Cached catalog from IndexedDB
    const cached = await idbGet(CATALOG_STORE, 'main');
    if (cached && Array.isArray(cached.songs) && cached.songs.length > 0) {
        return cached.songs;
    }

    // 3. Static local reference copy bundled in ./songs/catalog.json
    try {
        const res = await fetchWithTimeout('./songs/catalog.json', 3500);
        if (res.ok) {
            const payload = await res.json();
            const list = Array.isArray(payload?.songs) ? payload.songs : [];
            const mapped = list.map(mapCatalogEntry);
            if (mapped.length > 0) {
                await idbPut(CATALOG_STORE, { key: 'main', updatedAt: Date.now(), songs: mapped });
            }
            return mapped;
        }
    } catch (e) {
        // Return empty array if completely unavailable
    }

    return [];
}

async function fetchMusicXmlTextForSong(songMeta) {
    const slug = songMeta.slug;
    const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
    const cached = await idbGet(XML_CACHE_STORE, slug);

    if (cached && cached.musicxml) {
        if (!isOnline || (songMeta.updatedAt && cached.updatedAt === songMeta.updatedAt)) {
            return cached.musicxml;
        }
        if (!songMeta.updatedAt && cached.musicxml) {
            return cached.musicxml;
        }
    }

    // 1. Live DB MusicXML endpoint
    if (isOnline) {
        try {
            const res = await fetchWithTimeout(`/api/pianoteacher/songs/${encodeURIComponent(slug)}/musicxml`, 5000);
            if (res.ok) {
                const xmlText = await res.text();
                if (xmlText && xmlText.includes('<score-')) {
                    await idbPut(XML_CACHE_STORE, { slug, updatedAt: songMeta.updatedAt || '', musicxml: xmlText });
                    return xmlText;
                }
            }
        } catch (e) {
            // Fall through to static file or cached entry
        }
    }

    // 2. Static reference file ./songs/<file>
    try {
        const fileName = songMeta.file || `${slug}.musicxml`;
        const res = await fetchWithTimeout(`./songs/${encodeURIComponent(fileName)}`, 5000);
        if (res.ok) {
            const xmlText = await res.text();
            if (xmlText && xmlText.includes('<score-')) {
                await idbPut(XML_CACHE_STORE, { slug, updatedAt: songMeta.updatedAt || '', musicxml: xmlText });
                return xmlText;
            }
        }
    } catch (e) {
        // Fall through to stale offline cache
    }

    if (cached && cached.musicxml) {
        return cached.musicxml;
    }

    throw new Error(`Could not load MusicXML for "${songMeta.title}"`);
}

export async function loadBuiltInSongData(songMeta, parseMusicXmlTextFn) {
    if (!songMeta) throw new Error('No song selected');
    if (Array.isArray(songMeta.notes) && songMeta.notes.length > 0) {
        return songMeta;
    }
    const xmlText = await fetchMusicXmlTextForSong(songMeta);
    const parsed = parseMusicXmlTextFn(xmlText, songMeta.title);
    const merged = {
        ...songMeta,
        ...parsed,
        id: songMeta.id,
        dbId: songMeta.dbId ?? null,
        slug: songMeta.slug,
        file: songMeta.file,
        title: songMeta.title || parsed.title,
        composer: songMeta.composer || parsed.composer || '',
        category: songMeta.category || 'Public Domain',
        source: songMeta.source || '',
        license: songMeta.license || 'Public Domain',
        difficultyLevel: songMeta.difficultyLevel || 1,
        difficultyOrder: songMeta.difficultyOrder || 999,
        difficultyScore: songMeta.difficultyScore || 0,
        skillFocus: songMeta.skillFocus || '',
        hasLeftHand: Boolean(parsed.hasLeftHand || songMeta.hasLeftHand),
        noteCount: parsed.notes.length,
        isBuiltIn: true,
        musicxml: xmlText
    };
    return merged;
}

export async function precacheAllBuiltInXml(catalogSongs, onProgress = null) {
    const list = Array.isArray(catalogSongs) ? catalogSongs : [];
    let cachedCount = 0;
    let failedCount = 0;
    for (let i = 0; i < list.length; i++) {
        const song = list[i];
        try {
            await fetchMusicXmlTextForSong(song);
            cachedCount++;
        } catch (e) {
            failedCount++;
        }
        onProgress?.(i + 1, list.length, cachedCount, failedCount);
    }
    return { total: list.length, cachedCount, failedCount };
}

// --- Pure Device-Local User Uploads (NEVER sent to Manifest server/database) ---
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
        noteCount: enrichedNotes.length,
        hasLeftHand: enrichedNotes.some(n => n.lhExplicit),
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
