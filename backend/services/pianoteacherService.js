import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const SONGS_DIR = path.resolve(__dirname, '../../pianoteacher/songs');
export const CATALOG_PATH = path.join(SONGS_DIR, 'catalog.json');

const KEY_BY_FIFTHS = {
    '-5': 'Db Major',
    '-4': 'Ab Major',
    '-3': 'Eb Major',
    '-2': 'Bb Major',
    '-1': 'F Major',
    '0': 'C Major',
    '1': 'G Major',
    '2': 'D Major',
    '3': 'A Major',
    '4': 'E Major',
    '5': 'B Major'
};

const SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const BLACK_PCS = new Set([1, 3, 6, 8, 10]);

export function slugifySongName(name) {
    const clean = String(name || 'song')
        .toLowerCase()
        .replace(/\.[^.]+$/, '')
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 120);
    return clean || `song_${Date.now()}`;
}

/**
 * Minimal pure-Node ZIP reader for compressed MusicXML (.mxl) archives.
 * Supports stored (method 0) and raw deflate (method 8) entries without external packages.
 */
function readZipEntries(buf) {
    const entries = new Map();
    let eocdOffset = -1;
    const minOffset = Math.max(0, buf.length - 65557);
    for (let i = buf.length - 22; i >= minOffset; i--) {
        if (buf.readUInt32LE(i) === 0x06054b50) {
            eocdOffset = i;
            break;
        }
    }
    if (eocdOffset === -1) {
        throw new Error('Invalid .mxl archive (missing ZIP end-of-central-directory).');
    }

    const totalEntries = buf.readUInt16LE(eocdOffset + 10);
    let cdOffset = buf.readUInt32LE(eocdOffset + 16);

    for (let i = 0; i < totalEntries; i++) {
        if (cdOffset + 46 > buf.length || buf.readUInt32LE(cdOffset) !== 0x02014b50) break;
        const method = buf.readUInt16LE(cdOffset + 10);
        const compressedSize = buf.readUInt32LE(cdOffset + 20);
        const nameLen = buf.readUInt16LE(cdOffset + 28);
        const extraLen = buf.readUInt16LE(cdOffset + 30);
        const commentLen = buf.readUInt16LE(cdOffset + 32);
        const localHeaderOffset = buf.readUInt32LE(cdOffset + 42);
        const name = buf.subarray(cdOffset + 46, cdOffset + 46 + nameLen).toString('utf8');
        cdOffset += 46 + nameLen + extraLen + commentLen;

        if (name.endsWith('/')) continue;
        if (localHeaderOffset + 30 > buf.length || buf.readUInt32LE(localHeaderOffset) !== 0x04034b50) continue;
        const lNameLen = buf.readUInt16LE(localHeaderOffset + 26);
        const lExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
        const dataStart = localHeaderOffset + 30 + lNameLen + lExtraLen;
        const compressed = buf.subarray(dataStart, dataStart + compressedSize);

        if (method === 0) {
            entries.set(name, compressed);
        } else if (method === 8) {
            entries.set(name, zlib.inflateRawSync(compressed));
        }
    }
    return entries;
}

export function extractMusicXmlFromBuffer(buffer, filename = 'upload.musicxml') {
    if (!buffer || buffer.length === 0) {
        throw new Error('Uploaded file is empty.');
    }
    const lower = String(filename || '').toLowerCase();
    if (lower.endsWith('.mxl') || (buffer[0] === 0x50 && buffer[1] === 0x4b)) {
        const entries = readZipEntries(buffer);
        let rootPath = null;
        const containerBuf = entries.get('META-INF/container.xml');
        if (containerBuf) {
            const cXml = containerBuf.toString('utf8');
            const m = cXml.match(/full-path=["']([^"']+)["']/i);
            if (m) rootPath = m[1];
        }
        let targetBuf = rootPath ? entries.get(rootPath) : null;
        if (!targetBuf) {
            for (const [name, data] of entries.entries()) {
                if (!name.startsWith('META-INF') && /\.(musicxml|xml)$/i.test(name)) {
                    targetBuf = data;
                    break;
                }
            }
        }
        if (!targetBuf) {
            throw new Error('No MusicXML score file found inside .mxl archive.');
        }
        return targetBuf.toString('utf8');
    }
    return buffer.toString('utf8');
}

function decodeXmlEntities(str) {
    return String(str || '')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .trim();
}

export function inspectMusicXmlMetadata(xmlText, fallbackTitle = 'Untitled Song') {
    if (typeof xmlText !== 'string' || xmlText.trim().length < 20) {
        throw new Error('Invalid MusicXML content (file too short).');
    }
    if (!/<score-(partwise|timewise)\b/i.test(xmlText)) {
        throw new Error('File does not contain a valid MusicXML <score-partwise> or <score-timewise> root element.');
    }
    const partMatches = xmlText.match(/<part\b[^>]*>[\s\S]*?<\/part>/gi) || [];
    if (partMatches.length === 0) {
        throw new Error('MusicXML file contains no <part> elements.');
    }

    const titleMatch =
        xmlText.match(/<work-title[^>]*>([\s\S]*?)<\/work-title>/i) ||
        xmlText.match(/<movement-title[^>]*>([\s\S]*?)<\/movement-title>/i) ||
        xmlText.match(/<credit-words[^>]*>([\s\S]*?)<\/credit-words>/i);
    const title = decodeXmlEntities(titleMatch?.[1]) || fallbackTitle;

    const composerMatches = Array.from(
        xmlText.matchAll(/<creator[^>]*type=["']composer["'][^>]*>([\s\S]*?)<\/creator>/gi)
    );
    const composer = composerMatches.map(m => decodeXmlEntities(m[1])).filter(Boolean).join(' • ');

    const fifthsMatch = xmlText.match(/<key\b[\s\S]*?<fifths>\s*(-?\d+)\s*<\/fifths>/i);
    const rawSharps = fifthsMatch ? parseInt(fifthsMatch[1], 10) : 0;
    const sharps = Number.isFinite(rawSharps) ? Math.max(-5, Math.min(5, rawSharps)) : 0;
    const keySignature = KEY_BY_FIFTHS[String(sharps)] || 'C Major';

    const beatsMatch = xmlText.match(/<time\b[\s\S]*?<beats>\s*(\d+)\s*<\/beats>[\s\S]*?<beat-type>\s*(\d+)\s*<\/beat-type>/i);
    const tsNum = beatsMatch ? parseInt(beatsMatch[1], 10) : 4;
    const tsDen = beatsMatch ? parseInt(beatsMatch[2], 10) : 4;
    const measureQuarters = (tsNum * 4) / (tsDen || 4);
    const beatsPerMeasure = Math.max(2, Math.round(measureQuarters));

    const soundTempoMatch = xmlText.match(/<sound[^>]*tempo=["']([0-9.]+)["']/i);
    const perMinMatch = xmlText.match(/<per-minute>\s*([0-9.]+)\s*<\/per-minute>/i);
    const rawBpm = Number(soundTempoMatch?.[1] || perMinMatch?.[1] || 100);
    const bpm = Math.min(200, Math.max(45, Math.round(Number.isFinite(rawBpm) ? rawBpm : 100)));

    // Inspect pitched notes in Part 1 to estimate note count & difficulty score
    const firstPart = partMatches[0];
    const hasStaff2 = /<staff>\s*2\s*<\/staff>/i.test(firstPart);
    const hasPart2 = partMatches.length > 1 && /<pitch>/i.test(partMatches[1]);
    const hasLeftHand = hasStaff2 || hasPart2;

    const noteRegex = /<note\b[^>]*>([\s\S]*?)<\/note>/gi;
    let match;
    const rhMidis = [];
    let totalPitchedNotes = 0;
    let hasShortNotes = false;
    while ((match = noteRegex.exec(firstPart)) !== null) {
        const block = match[1];
        if (/<rest\b|<grace\b/i.test(block)) continue;
        const pMatch = block.match(/<pitch>[\s\S]*?<step>([A-G])<\/step>(?:[\s\S]*?<alter>(-?\d+)<\/alter>)?[\s\S]*?<octave>(\d+)<\/octave>[\s\S]*?<\/pitch>/i);
        if (!pMatch) continue;
        totalPitchedNotes++;
        const isStaff2 = /<staff>\s*2\s*<\/staff>/i.test(block);
        const isChord = /<chord\b/i.test(block);
        if (isStaff2 || isChord) continue;
        const alter = pMatch[2] ? parseInt(pMatch[2], 10) : 0;
        const octave = parseInt(pMatch[3], 10);
        const midi = (octave + 1) * 12 + (SEMITONES[pMatch[1].toUpperCase()] ?? 0) + alter;
        rhMidis.push(midi);
        if (/<type>(eighth|16th|32nd)<\/type>/i.test(block)) hasShortNotes = true;
    }

    if (totalPitchedNotes === 0) {
        throw new Error('MusicXML file contains no pitched notes.');
    }

    const noteCount = rhMidis.length || totalPitchedNotes;
    const span = rhMidis.length > 0 ? Math.max(...rhMidis) - Math.min(...rhMidis) : 0;
    const blackKeys = rhMidis.filter(m => BLACK_PCS.has(((m % 12) + 12) % 12)).length;
    const leaps = rhMidis.slice(1).filter((m, i) => Math.abs(m - rhMidis[i]) >= 5).length;

    const difficultyScore = Math.round(
        Math.max(0, span - 5) * 2.1 +
        blackKeys * 3.2 +
        leaps * 2.4 +
        (hasShortNotes ? 7 : 0) +
        Math.max(0, bpm - 85) * 0.25 +
        (beatsPerMeasure === 3 ? 6 : 0) +
        Math.abs(sharps) * 5 +
        Math.max(0, noteCount - 20) * 0.35
    );

    let suggestedLevel = 1;
    if (difficultyScore >= 145) suggestedLevel = 5;
    else if (difficultyScore >= 105) suggestedLevel = 4;
    else if (difficultyScore >= 75) suggestedLevel = 3;
    else if (difficultyScore >= 52) suggestedLevel = 2;

    return {
        title,
        composer,
        keySignature,
        sharps,
        beatsPerMeasure,
        bpm,
        noteCount,
        hasLeftHand,
        difficultyScore,
        suggestedLevel
    };
}

export function writeLocalReferenceCopy(slug, xmlText) {
    try {
        fs.mkdirSync(SONGS_DIR, { recursive: true });
        const safeSlug = slugifySongName(slug);
        const dest = path.join(SONGS_DIR, `${safeSlug}.musicxml`);
        fs.writeFileSync(dest, xmlText, 'utf8');
        return `${safeSlug}.musicxml`;
    } catch (err) {
        console.warn('Warning: could not write local MusicXML reference copy:', err.message);
        return null;
    }
}

export function getLocalReferenceStats() {
    try {
        if (!fs.existsSync(SONGS_DIR)) return { localReferenceCount: 0, hasCatalog: false };
        const files = fs.readdirSync(SONGS_DIR).filter(f => /\.(musicxml|xml)$/i.test(f));
        return {
            localReferenceCount: files.length,
            hasCatalog: fs.existsSync(CATALOG_PATH)
        };
    } catch (e) {
        return { localReferenceCount: 0, hasCatalog: false };
    }
}

export async function seedPianoTeacherSongs(pool, { overwrite = false } = {}) {
    if (!fs.existsSync(CATALOG_PATH)) {
        return { totalLocal: 0, inserted: 0, skipped: 0 };
    }
    const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
    const list = Array.isArray(catalog?.songs) ? catalog.songs : [];
    let inserted = 0;
    let skipped = 0;

    for (const s of list) {
        const xmlPath = path.join(SONGS_DIR, s.file);
        if (!fs.existsSync(xmlPath)) {
            skipped++;
            continue;
        }
        const xmlText = fs.readFileSync(xmlPath, 'utf8');
        if (overwrite) {
            await pool.query(
                `INSERT INTO pianoteacher_songs (
                    slug, title, composer, category, source, license,
                    difficulty_level, difficulty_order, difficulty_score, skill_focus,
                    key_signature, beats_per_measure, bpm, note_count, has_left_hand,
                    filename, musicxml, is_seeded, updated_at
                ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,true,CURRENT_TIMESTAMP)
                ON CONFLICT (slug) DO UPDATE SET
                    title = EXCLUDED.title,
                    composer = EXCLUDED.composer,
                    category = EXCLUDED.category,
                    source = EXCLUDED.source,
                    license = EXCLUDED.license,
                    difficulty_level = EXCLUDED.difficulty_level,
                    difficulty_order = EXCLUDED.difficulty_order,
                    difficulty_score = EXCLUDED.difficulty_score,
                    skill_focus = EXCLUDED.skill_focus,
                    key_signature = EXCLUDED.key_signature,
                    beats_per_measure = EXCLUDED.beats_per_measure,
                    bpm = EXCLUDED.bpm,
                    note_count = EXCLUDED.note_count,
                    has_left_hand = EXCLUDED.has_left_hand,
                    filename = EXCLUDED.filename,
                    musicxml = EXCLUDED.musicxml,
                    updated_at = CURRENT_TIMESTAMP`,
                [
                    s.slug, s.title, s.composer || '', s.category || 'Public Domain',
                    s.source || '', s.license || 'Public Domain',
                    Number(s.difficultyLevel) || 1, Number(s.difficultyOrder) || 999,
                    Number(s.difficultyScore) || 0, s.skillFocus || '',
                    s.key || 'C Major', Number(s.beatsPerMeasure) || 4,
                    Number(s.bpm) || 96, Number(s.noteCount) || 0,
                    Boolean(s.hasLeftHand), s.file, xmlText
                ]
            );
            inserted++;
        } else {
            const res = await pool.query(
                `INSERT INTO pianoteacher_songs (
                    slug, title, composer, category, source, license,
                    difficulty_level, difficulty_order, difficulty_score, skill_focus,
                    key_signature, beats_per_measure, bpm, note_count, has_left_hand,
                    filename, musicxml, is_seeded
                ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,true)
                ON CONFLICT (slug) DO NOTHING
                RETURNING id`,
                [
                    s.slug, s.title, s.composer || '', s.category || 'Public Domain',
                    s.source || '', s.license || 'Public Domain',
                    Number(s.difficultyLevel) || 1, Number(s.difficultyOrder) || 999,
                    Number(s.difficultyScore) || 0, s.skillFocus || '',
                    s.key || 'C Major', Number(s.beatsPerMeasure) || 4,
                    Number(s.bpm) || 96, Number(s.noteCount) || 0,
                    Boolean(s.hasLeftHand), s.file, xmlText
                ]
            );
            if (res.rows && res.rows.length > 0) inserted++;
            else skipped++;
        }
    }

    return { totalLocal: list.length, inserted, skipped };
}
