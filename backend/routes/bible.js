import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const bibleDir = path.resolve(__dirname, '../../bible/en');

const VERSIONS = {
    kjv: { id: 'kjv', name: 'King James Version', shortName: 'KJV', language: 'en', license: 'Public Domain', source: 'https://github.com/worship-direct/webpage' },
    asv: { id: 'asv', name: 'American Standard Version', shortName: 'ASV', language: 'en', license: 'Public Domain', source: 'https://github.com/worship-direct/webpage' }
};

const bibleCache = new Map();

function cleanVerseText(text) {
    if (typeof text !== 'string') return '';
    return text.replace(/^#\s+/, '').trim();
}

function loadVersion(versionKey) {
    const key = String(versionKey || 'kjv').toLowerCase();
    if (!VERSIONS[key]) return null;
    if (bibleCache.has(key)) return bibleCache.get(key);

    const filePath = path.join(bibleDir, `${key}.json`);
    if (!fs.existsSync(filePath)) return null;
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const books = Object.keys(raw);
    const lowerMap = new Map();
    for (const b of books) {
        lowerMap.set(b.toLowerCase(), b);
    }
    // Common abbreviations & Psalm/Psalms alias
    const aliases = {
        psalm: 'Psalms',
        ps: 'Psalms',
        gen: 'Genesis',
        ex: 'Exodus',
        exod: 'Exodus',
        lev: 'Leviticus',
        num: 'Numbers',
        deut: 'Deuteronomy',
        josh: 'Joshua',
        judg: 'Judges',
        prov: 'Proverbs',
        eccl: 'Ecclesiastes',
        isa: 'Isaiah',
        jer: 'Jeremiah',
        ezek: 'Ezekiel',
        dan: 'Daniel',
        matt: 'Matthew',
        mat: 'Matthew',
        mk: 'Mark',
        lk: 'Luke',
        jn: 'John',
        rom: 'Romans',
        '1 cor': '1 Corinthians',
        '2 cor': '2 Corinthians',
        gal: 'Galatians',
        eph: 'Ephesians',
        phil: 'Philippians',
        col: 'Colossians',
        '1 thess': '1 Thessalonians',
        '2 thess': '2 Thessalonians',
        '1 tim': '1 Timothy',
        '2 tim': '2 Timothy',
        heb: 'Hebrews',
        jas: 'James',
        '1 pet': '1 Peter',
        '2 pet': '2 Peter',
        '1 jn': '1 John',
        '2 jn': '2 John',
        '3 jn': '3 John',
        rev: 'Revelation'
    };
    for (const [alias, canonical] of Object.entries(aliases)) {
        if (raw[canonical] && !lowerMap.has(alias)) {
            lowerMap.set(alias, canonical);
        }
    }

    const entry = { data: raw, books, lowerMap };
    bibleCache.set(key, entry);
    return entry;
}

function resolveBook(bible, input) {
    const cleaned = String(input || '').trim().replace(/\s+/g, ' ').toLowerCase();
    if (!cleaned) return null;
    if (bible.lowerMap.has(cleaned)) return bible.lowerMap.get(cleaned);
    // Prefix match fallback
    for (const b of bible.books) {
        if (b.toLowerCase().startsWith(cleaned)) return b;
    }
    return null;
}

/**
 * Parses references like:
 *   "John 3:16"
 *   "John 3 16"
 *   "Genesis 1:1-5"
 *   "Genesis 1:1 - 2:3"
 *   "Psalm 23"
 */
function lookupReference(bible, versionId, refRaw) {
    const ref = String(refRaw || '').trim().replace(/\s+/g, ' ');
    if (!ref) return { error: 'Missing scripture reference (e.g. John 3:16)' };

    // Match book + remainder starting with first chapter digit
    const m = ref.match(/^([1-3]?\s*[A-Za-z][A-Za-z\s.]*?)\s+(\d+.*)$/);
    if (!m) {
        return { error: `Could not parse reference "${ref}". Try "John 3:16" or "Psalm 23".` };
    }

    const bookName = resolveBook(bible, m[1].replace(/\.$/, ''));
    if (!bookName) {
        return { error: `Book "${m[1].trim()}" not found in ${versionId.toUpperCase()}.` };
    }

    const bookObj = bible.data[bookName];
    const rest = m[2].trim();
    const verses = [];

    // 1. Cross-chapter range: "1:1 - 2:3" or "1:1-2:3"
    const crossRange = rest.match(/^(\d+):(\d+)\s*[-–]\s*(\d+):(\d+)$/);
    // 2. Same-chapter verse range: "1:1-5" or "1:1 - 5"
    const verseRange = rest.match(/^(\d+):(\d+)\s*[-–]\s*(\d+)$/);
    // 3. Single verse: "3:16" or "3 16"
    const singleVerse = rest.match(/^(\d+)[:\s]+(\d+)$/);
    // 4. Whole chapter: "23"
    const wholeChapter = rest.match(/^(\d+)$/);

    if (crossRange) {
        const c1 = parseInt(crossRange[1], 10);
        const v1 = parseInt(crossRange[2], 10);
        const c2 = parseInt(crossRange[3], 10);
        const v2 = parseInt(crossRange[4], 10);
        for (let c = c1; c <= c2; c++) {
            const chObj = bookObj[String(c)];
            if (!chObj) continue;
            const vNums = Object.keys(chObj).map(Number).sort((a, b) => a - b);
            for (const v of vNums) {
                if (c === c1 && v < v1) continue;
                if (c === c2 && v > v2) continue;
                verses.push({ book: bookName, chapter: c, verse: v, text: cleanVerseText(chObj[String(v)]) });
                if (verses.length >= 160) break;
            }
            if (verses.length >= 160) break;
        }
    } else if (verseRange) {
        const c = parseInt(verseRange[1], 10);
        const v1 = parseInt(verseRange[2], 10);
        const v2 = parseInt(verseRange[3], 10);
        const chObj = bookObj[String(c)];
        if (!chObj) return { error: `${bookName} chapter ${c} not found.` };
        for (let v = v1; v <= v2; v++) {
            if (chObj[String(v)] !== undefined) {
                verses.push({ book: bookName, chapter: c, verse: v, text: cleanVerseText(chObj[String(v)]) });
            }
        }
    } else if (singleVerse) {
        const c = parseInt(singleVerse[1], 10);
        const v = parseInt(singleVerse[2], 10);
        const txt = bookObj[String(c)]?.[String(v)];
        if (!txt) return { error: `${bookName} ${c}:${v} not found.` };
        verses.push({ book: bookName, chapter: c, verse: v, text: cleanVerseText(txt) });
    } else if (wholeChapter) {
        const c = parseInt(wholeChapter[1], 10);
        const chObj = bookObj[String(c)];
        if (!chObj) return { error: `${bookName} chapter ${c} not found.` };
        const vNums = Object.keys(chObj).map(Number).sort((a, b) => a - b);
        for (const v of vNums) {
            verses.push({ book: bookName, chapter: c, verse: v, text: cleanVerseText(chObj[String(v)]) });
        }
    } else {
        return { error: `Unsupported reference format "${ref}".` };
    }

    if (verses.length === 0) {
        return { error: `No verses found for "${ref}".` };
    }

    const first = verses[0];
    const last = verses[verses.length - 1];
    const formattedRef = verses.length === 1
        ? `${first.book} ${first.chapter}:${first.verse}`
        : first.chapter === last.chapter
            ? `${first.book} ${first.chapter}:${first.verse}-${last.verse}`
            : `${first.book} ${first.chapter}:${first.verse} - ${last.chapter}:${last.verse}`;

    return {
        reference: formattedRef,
        version: versionId.toUpperCase(),
        book: bookName,
        chapter: first.chapter,
        verses,
        text: verses.map((v) => v.text).join(' '),
        widgetUrl: `/bible/en/${versionId}.html?ref=${encodeURIComponent(formattedRef)}&format=widget`,
        webUrl: `/bible/en/${versionId}.html?ref=${encodeURIComponent(formattedRef)}&format=web`
    };
}

const router = express.Router();

// List available translations
router.get('/versions', (req, res) => {
    const available = Object.values(VERSIONS).filter((v) => fs.existsSync(path.join(bibleDir, `${v.id}.json`)));
    res.json({ versions: available });
});

// List books & chapter counts for a translation
router.get('/books', (req, res) => {
    const version = String(req.query.version || 'kjv').toLowerCase();
    const bible = loadVersion(version);
    if (!bible) return res.status(404).json({ error: `Bible version "${version}" not available` });

    const books = bible.books.map((name) => ({
        name,
        chapters: Object.keys(bible.data[name]).length
    }));
    res.json({ version: version.toUpperCase(), books });
});

// Fetch an entire chapter
router.get('/chapter', (req, res) => {
    const version = String(req.query.version || 'kjv').toLowerCase();
    const bible = loadVersion(version);
    if (!bible) return res.status(404).json({ error: `Bible version "${version}" not available` });

    const bookName = resolveBook(bible, req.query.book || 'Genesis');
    if (!bookName) return res.status(404).json({ error: `Book "${req.query.book}" not found` });

    const chapterNum = parseInt(String(req.query.chapter || '1'), 10);
    const chObj = bible.data[bookName][String(chapterNum)];
    if (!chObj) return res.status(404).json({ error: `${bookName} chapter ${chapterNum} not found` });

    const verses = Object.keys(chObj)
        .map(Number)
        .sort((a, b) => a - b)
        .map((v) => ({
            book: bookName,
            chapter: chapterNum,
            verse: v,
            text: cleanVerseText(chObj[String(v)])
        }));

    res.json({
        reference: `${bookName} ${chapterNum}`,
        version: version.toUpperCase(),
        book: bookName,
        chapter: chapterNum,
        totalChapters: Object.keys(bible.data[bookName]).length,
        verses
    });
});

// Lookup single verse, verse range, cross-chapter range, or chapter (?version=kjv&ref=John+3:16&format=json|txt)
router.get('/lookup', (req, res) => {
    const version = String(req.query.version || 'kjv').toLowerCase();
    const bible = loadVersion(version);
    if (!bible) return res.status(404).json({ error: `Bible version "${version}" not available` });

    const result = lookupReference(bible, version, req.query.ref);
    if (result.error) return res.status(400).json(result);

    if (String(req.query.format || '').toLowerCase() === 'txt') {
        res.type('text/plain; charset=utf-8').send(result.text);
        return;
    }
    res.json(result);
});

// Full-Bible keyword search (?version=kjv&q=let+there+be+light&limit=40)
router.get('/search', (req, res) => {
    const version = String(req.query.version || 'kjv').toLowerCase();
    const bible = loadVersion(version);
    if (!bible) return res.status(404).json({ error: `Bible version "${version}" not available` });

    const q = String(req.query.q || '').trim();
    if (q.length < 2) return res.status(400).json({ error: 'Search query must be at least 2 characters.' });

    const limit = Math.max(1, Math.min(80, parseInt(String(req.query.limit || '40'), 10) || 40));
    const needle = q.toLowerCase();
    const matches = [];
    let totalMatches = 0;

    for (const bookName of bible.books) {
        const chapters = bible.data[bookName];
        for (const chKey of Object.keys(chapters)) {
            const verses = chapters[chKey];
            for (const vKey of Object.keys(verses)) {
                const text = cleanVerseText(verses[vKey]);
                if (text.toLowerCase().includes(needle)) {
                    totalMatches += 1;
                    if (matches.length < limit) {
                        matches.push({
                            reference: `${bookName} ${chKey}:${vKey}`,
                            book: bookName,
                            chapter: Number(chKey),
                            verse: Number(vKey),
                            text
                        });
                    }
                }
            }
        }
    }

    res.json({
        version: version.toUpperCase(),
        query: q,
        totalMatches,
        results: matches
    });
});

export default router;
