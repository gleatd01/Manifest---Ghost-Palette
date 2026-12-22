/**
 * 100% Pure Client-Side Sheet Music Importer & OMR (Optical Music Recognition) Engine
 * Runs strictly in the user's browser (PDF/Image OMR + WASM OCR + MusicXML + MIDI + optional client-direct BYOK Vision).
 * Zero files or musical data are ever sent to the application server.
 */

import { KEYBOARD_KEYS, KEY_MAP, enrichSongNotes, chordSymbolToLh } from './song-store.js';

export const KEY_SIGNATURES = [
    { label: 'D♭ Major / B♭ minor (5♭)', sharps: -5, keyName: 'Db Major', altered: { B: 'A#', E: 'D#', A: 'G#', D: 'C#', G: 'F#' } },
    { label: 'A♭ Major / F minor (4♭)',  sharps: -4, keyName: 'Ab Major', altered: { B: 'A#', E: 'D#', A: 'G#', D: 'C#' } },
    { label: 'E♭ Major / C minor (3♭)',  sharps: -3, keyName: 'Eb Major', altered: { B: 'A#', E: 'D#', A: 'G#' } },
    { label: 'B♭ Major / G minor (2♭: B♭, E♭)', sharps: -2, keyName: 'Bb Major', altered: { B: 'A#', E: 'D#' } },
    { label: 'F Major / D minor (1♭: B♭)', sharps: -1, keyName: 'F Major', altered: { B: 'A#' } },
    { label: 'C Major / A minor (0♯/♭)', sharps: 0,  keyName: 'C Major',  altered: {} },
    { label: 'G Major / E minor (1♯: F♯)', sharps: 1, keyName: 'G Major',  altered: { F: 'F#' } },
    { label: 'D Major / B minor (2♯: F♯, C♯)', sharps: 2, keyName: 'D Major', altered: { F: 'F#', C: 'C#' } },
    { label: 'A Major / F♯ minor (3♯: F♯, C♯, G♯)', sharps: 3, keyName: 'A Major', altered: { F: 'F#', C: 'C#', G: 'G#' } },
    { label: 'E Major / C♯ minor (4♯)', sharps: 4, keyName: 'E Major', altered: { F: 'F#', C: 'C#', G: 'G#', D: 'D#' } },
    { label: 'B Major / G♯ minor (5♯)', sharps: 5, keyName: 'B Major', altered: { F: 'F#', C: 'C#', G: 'G#', D: 'D#', A: 'A#' } }
];

// Diatonic treble steps relative to E4 = 0 (E4=0, F4=1, G4=2, A4=3, B4=4, C5=5, D5=6, E5=7, F5=8, G5=9)
const DIATONIC_STEPS = [
    { step: -3, letter: 'B', octave: 3 },
    { step: -2, letter: 'C', octave: 4 },
    { step: -1, letter: 'D', octave: 4 },
    { step: 0,  letter: 'E', octave: 4 },
    { step: 1,  letter: 'F', octave: 4 },
    { step: 2,  letter: 'G', octave: 4 },
    { step: 3,  letter: 'A', octave: 4 },
    { step: 4,  letter: 'B', octave: 4 },
    { step: 5,  letter: 'C', octave: 5 },
    { step: 6,  letter: 'D', octave: 5 },
    { step: 7,  letter: 'E', octave: 5 },
    { step: 8,  letter: 'F', octave: 5 },
    { step: 9,  letter: 'G', octave: 5 }
];

export function staffStepToNoteName(step, sharps = 0, forceNatural = false) {
    const clamped = Math.max(-2, Math.min(9, Math.round(step)));
    const entry = DIATONIC_STEPS.find(d => d.step === clamped) || DIATONIC_STEPS[3];
    const keySig = KEY_SIGNATURES.find(k => k.sharps === sharps) || KEY_SIGNATURES[0];
    const pitchClass = (!forceNatural && keySig.altered[entry.letter]) ? keySig.altered[entry.letter] : entry.letter;
    const candidate = `${pitchClass}${entry.octave}`;
    return KEY_MAP[candidate] ? candidate : `${entry.letter}${entry.octave}`;
}

export function applyKeySignatureToRawNotes(rawNotes, newSharps) {
    return rawNotes.map(n => {
        if (n._staffStep !== undefined) {
            return {
                ...n,
                note: staffStepToNoteName(n._staffStep, newSharps, !!n.natural)
            };
        }
        return n;
    });
}

function quantizeBeats(rawBeats) {
    const allowed = [0.5, 1, 1.5, 2, 3, 4];
    let best = 1;
    let bestDiff = Infinity;
    for (const a of allowed) {
        const d = Math.abs(rawBeats - a);
        if (d < bestDiff) {
            bestDiff = d;
            best = a;
        }
    }
    return best;
}

function midiToExactNote(midi) {
    let exactMidi = Math.round(Number(midi));
    if (!Number.isFinite(exactMidi)) return 'C4';
    while (exactMidi < 36) exactMidi += 12;
    while (exactMidi > 84) exactMidi -= 12;
    const match = KEYBOARD_KEYS.find(k => k.midi === exactMidi);
    return match ? match.note : 'C4';
}

function midiToNearestPlayableNote(midi, hand = 'R') {
    const pool = KEYBOARD_KEYS.filter(k => k.hand === hand);
    let shifted = midi;
    if (hand === 'R') {
        while (shifted < 60) shifted += 12;
        while (shifted > 84) shifted -= 12;
    } else {
        while (shifted < 36) shifted += 12;
        while (shifted > 59) shifted -= 12;
    }
    let best = pool[0];
    let bestDist = Infinity;
    for (const k of pool) {
        const d = Math.abs(k.midi - shifted);
        if (d < bestDist) {
            bestDist = d;
            best = k;
        }
    }
    return best.note;
}

// ============================================================================
// 1. PURE CLIENT-SIDE W3C MUSICXML (.musicxml / .xml / .mxl) PARSER
//    Supports compressed .mxl (META-INF/container.xml), 2-hand Grand Staff
//    (<staff>1</staff> + <staff>2</staff> with <backup>/<forward>), multi-part
//    piano scores, <harmony> chords, slash bass, and hyphenated <lyric> syllables.
//    HARD RULE: Zero invented notes, zero octave-shifting inside C2..C6, and
//    zero fabricated left-hand notes when the score has only one staff/part.
// ============================================================================
export function parseMusicXmlText(xmlText, fallbackTitle = 'Untitled') {
    const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
    if (doc.querySelector('parsererror')) {
        throw new Error('Invalid XML syntax in MusicXML file.');
    }

    const titleEl = doc.querySelector('work-title, movement-title, credit-words');
    const title = (titleEl?.textContent?.trim()) || fallbackTitle;
    const composerEls = Array.from(doc.querySelectorAll('identification creator[type="composer"]'));
    const composer = composerEls.map(el => el.textContent?.trim()).filter(Boolean).join(' • ');

    const fifthsEl = doc.querySelector('attributes key fifths');
    const sharps = fifthsEl ? Math.max(-5, Math.min(5, parseInt(fifthsEl.textContent, 10) || 0)) : 0;
    const keySig = KEY_SIGNATURES.find(k => k.sharps === sharps) || KEY_SIGNATURES.find(k => k.sharps === 0);

    const soundTempo = doc.querySelector('sound[tempo]');
    const perMinEl = doc.querySelector('metronome per-minute, per-minute');
    const bpm = Math.min(200, Math.max(45, Math.round(Number(soundTempo?.getAttribute('tempo') || perMinEl?.textContent || 100)) || 100));

    const parts = Array.from(doc.querySelectorAll('part'));
    if (parts.length === 0) throw new Error('No <part> element found in MusicXML');

    const semitoneMap = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

    // Helper to extract timed note & harmony events from a <part>
    function extractPartEvents(partEl) {
        let divisions = 1;
        let globalBeatCursor = 0;
        const rhEvents = [];
        const lhEvents = [];
        const chordEvents = [];
        let firstMeasureBeats = 0;

        const measures = Array.from(partEl.querySelectorAll('measure'));
        measures.forEach((measure, mIdx) => {
            const divEl = measure.querySelector('attributes divisions');
            if (divEl) divisions = Math.max(1, parseInt(divEl.textContent, 10) || 1);

            let measureTick = 0;
            let maxMeasureTick = 0;
            let lastNoteOnsetTick = 0;

            for (const child of Array.from(measure.children)) {
                const tag = child.tagName;
                if (tag === 'backup') {
                    const d = parseInt(child.querySelector('duration')?.textContent || '0', 10);
                    measureTick = Math.max(0, measureTick - d);
                } else if (tag === 'forward') {
                    const d = parseInt(child.querySelector('duration')?.textContent || '0', 10);
                    measureTick += d;
                    if (measureTick > maxMeasureTick) maxMeasureTick = measureTick;
                } else if (tag === 'harmony') {
                    const rootStep = child.querySelector('root-step')?.textContent?.trim() || '';
                    const rootAlter = parseInt(child.querySelector('root-alter')?.textContent || '0', 10);
                    const kindText = child.querySelector('kind')?.getAttribute('text') || '';
                    const bassStep = child.querySelector('bass-step')?.textContent?.trim() || '';
                    const bassAlter = parseInt(child.querySelector('bass-alter')?.textContent || '0', 10);
                    if (rootStep) {
                        let sym = rootStep + (rootAlter === 1 ? '#' : rootAlter === -1 ? 'b' : '');
                        if (kindText && kindText.length <= 5) sym += kindText;
                        if (bassStep) sym += '/' + bassStep + (bassAlter === 1 ? '#' : bassAlter === -1 ? 'b' : '');
                        chordEvents.push({ beat: globalBeatCursor + measureTick / divisions, chord: sym });
                    }
                } else if (tag === 'note') {
                    if (child.querySelector('grace')) continue;
                    const isChordTone = !!child.querySelector('chord');
                    const durRaw = parseInt(child.querySelector('duration')?.textContent || String(divisions), 10);
                    const onsetTick = isChordTone ? lastNoteOnsetTick : measureTick;

                    if (!isChordTone) {
                        lastNoteOnsetTick = measureTick;
                        measureTick += durRaw;
                        if (measureTick > maxMeasureTick) maxMeasureTick = measureTick;
                    }

                    if (child.querySelector('rest')) continue;

                    const staffNum = child.querySelector('staff')?.textContent?.trim() || '1';
                    const step = child.querySelector('pitch step')?.textContent?.trim() || 'C';
                    const alter = parseInt(child.querySelector('pitch alter')?.textContent || '0', 10);
                    const octave = parseInt(child.querySelector('pitch octave')?.textContent || '4', 10);
                    const midi = (octave + 1) * 12 + (semitoneMap[step] ?? 0) + alter;

                    const tieStop = Array.from(child.querySelectorAll('tie')).some(t => t.getAttribute('type') === 'stop');
                    const tieStart = Array.from(child.querySelectorAll('tie')).some(t => t.getAttribute('type') === 'start');

                    let lyricText = child.querySelector('lyric text')?.textContent?.trim() || '';
                    const syllabic = child.querySelector('lyric syllabic')?.textContent?.trim() || '';
                    if (lyricText && (syllabic === 'begin' || syllabic === 'middle') && !lyricText.endsWith('-')) {
                        lyricText += '-';
                    }

                    const ev = {
                        beat: globalBeatCursor + onsetTick / divisions,
                        rawBeats: durRaw / divisions,
                        voice: child.querySelector('voice')?.textContent?.trim() || '1',
                        midi,
                        lyric: lyricText,
                        tieStop,
                        tieStart,
                        measureIdx: mIdx
                    };

                    if (staffNum === '2') {
                        lhEvents.push(ev);
                    } else {
                        rhEvents.push(ev);
                    }
                }
            }

            if (mIdx === 0) firstMeasureBeats = maxMeasureTick / divisions;
            globalBeatCursor += Math.max(0.25, maxMeasureTick / divisions);
        });

        return { rhEvents, lhEvents, chordEvents, firstMeasureBeats };
    }

    // Multi-voice staves (e.g. SATB hymns): the melody is the voice with the highest average
    // pitch (soprano) and the left hand is the voice with the lowest average pitch (bass).
    // Only voices that really exist in the file are used; nothing is invented.
    function pickVoice(events, wantHighest) {
        const byVoice = new Map();
        for (const e of events) {
            if (!byVoice.has(e.voice)) byVoice.set(e.voice, []);
            byVoice.get(e.voice).push(e);
        }
        if (byVoice.size <= 1) return events;
        let best = null;
        let bestAvg = wantHighest ? -Infinity : Infinity;
        for (const list of byVoice.values()) {
            const avg = list.reduce((s, n) => s + n.midi, 0) / list.length;
            if (wantHighest ? avg > bestAvg : avg < bestAvg) {
                bestAvg = avg;
                best = list;
            }
        }
        return best || events;
    }

    const firstPartData = extractPartEvents(parts[0]);
    let rhRaw = pickVoice(firstPartData.rhEvents, true);
    let lhRaw = pickVoice(firstPartData.lhEvents, false);
    const chordEvents = firstPartData.chordEvents;

    // If Part 1 only had 1 staff and there is a Part 2 (e.g. separate Left-Hand piano part), use Part 2 for LH
    if (lhRaw.length === 0 && parts.length > 1) {
        const secondPart = extractPartEvents(parts[1]);
        if (secondPart.rhEvents.length > 0) {
            const secondVoice = pickVoice(secondPart.rhEvents, false);
            const avgP1 = rhRaw.reduce((s, n) => s + n.midi, 0) / Math.max(1, rhRaw.length);
            const avgP2 = secondVoice.reduce((s, n) => s + n.midi, 0) / secondVoice.length;
            if (avgP2 < avgP1) {
                lhRaw = secondVoice;
            }
        }
    }

    // Collapse simultaneous RH chord tones to the highest melody note & merge tied continuations
    rhRaw.sort((a, b) => a.beat - b.beat || b.midi - a.midi);
    const monoRh = [];
    for (const ev of rhRaw) {
        const prev = monoRh[monoRh.length - 1];
        if (prev && Math.abs(ev.beat - prev.beat) < 0.08) {
            if (ev.midi > prev.midi) {
                if (!ev.lyric && prev.lyric) ev.lyric = prev.lyric;
                monoRh[monoRh.length - 1] = ev;
            } else if (!prev.lyric && ev.lyric) {
                prev.lyric = ev.lyric;
            }
            continue;
        }
        if (ev.tieStop && prev && prev.midi === ev.midi) {
            prev.rawBeats += ev.rawBeats;
            prev.tieStart = ev.tieStart;
            continue;
        }
        monoRh.push({ ...ev });
    }

    if (monoRh.length === 0) {
        throw new Error('No playable melody notes found in MusicXML file.');
    }

    const hasWrittenLeftHand = lhRaw.length > 0;
    lhRaw.sort((a, b) => a.beat - b.beat || a.midi - b.midi);
    let activeChord = '';
    let lastLhBeatMatched = -999;

    const extracted = monoRh.map((ev, evIdx) => {
        for (const ce of chordEvents) {
            if (ce.beat <= ev.beat + 0.1) activeChord = ce.chord;
        }

        let lhNote = undefined;
        let lhAttack = false;
        if (hasWrittenLeftHand) {
            const nearLh = lhRaw.find(l => Math.abs(l.beat - ev.beat) < 0.35);
            if (nearLh && Math.abs(nearLh.beat - lastLhBeatMatched) > 0.2) {
                lhNote = midiToExactNote(nearLh.midi);
                lastLhBeatMatched = nearLh.beat;
                lhAttack = true;
            }
        }

        const prevEv = evIdx > 0 ? monoRh[evIdx - 1] : null;
        const restGap = prevEv ? ev.beat - (prevEv.beat + prevEv.rawBeats) : 0;

        return {
            note: midiToExactNote(ev.midi),
            restBefore: restGap > 0.06 ? Math.round(restGap * 4) / 4 : 0,
            beats: Math.max(0.25, Math.round(ev.rawBeats * 4) / 4),
            lyric: ev.lyric,
            chord: activeChord,
            lhNote,
            lhAttack: lhNote ? lhAttack : undefined,
            phrase: Math.floor(ev.measureIdx / 4) + 1
        };
    });

    // Meter + pickup (anacrusis) taken from the file itself
    const beatsEl = doc.querySelector('attributes time beats');
    const beatTypeEl = doc.querySelector('attributes time beat-type');
    const tsNum = parseInt(beatsEl?.textContent || '4', 10) || 4;
    const tsDen = parseInt(beatTypeEl?.textContent || '4', 10) || 4;
    const measureQuarters = (tsNum * 4) / tsDen;
    const beatsPerMeasure = Math.max(2, Math.round(measureQuarters));
    const firstMeasureBeats = firstPartData.firstMeasureBeats;
    const pickupBeats = firstMeasureBeats > 0 && firstMeasureBeats < measureQuarters - 0.01
        ? Math.round(firstMeasureBeats * 4) / 4
        : 0;
    const firstOnset = monoRh[0].beat;
    const timingGaps = monoRh.reduce((n, ev, i) => {
        if (i === 0) return n;
        const prev = monoRh[i - 1];
        return Math.abs(ev.beat - (prev.beat + prev.rawBeats)) > 0.06 ? n + 1 : n;
    }, 0);

    return {
        title,
        composer,
        key: keySig.keyName,
        sharps,
        bpm,
        beatsPerMeasure,
        pickupBeats,
        timingGaps,
        firstOnset,
        hasLeftHand: hasWrittenLeftHand,
        format: 'MusicXML',
        notes: enrichSongNotes(extracted, sharps, beatsPerMeasure)
    };
}

export async function parseMusicXmlFile(file) {
    let xmlText = '';
    const lowerName = file.name.toLowerCase();

    if (lowerName.endsWith('.mxl')) {
        if (!window.JSZip) throw new Error('JSZip library not loaded yet for .mxl archive.');
        const zip = await window.JSZip.loadAsync(await file.arrayBuffer());

        // W3C MusicXML compressed .mxl standard: inspect META-INF/container.xml first
        let rootPath = null;
        const containerFile = zip.file('META-INF/container.xml');
        if (containerFile) {
            const containerXml = await containerFile.async('string');
            const cDoc = new DOMParser().parseFromString(containerXml, 'application/xml');
            rootPath = cDoc.querySelector('rootfile')?.getAttribute('full-path') || null;
        }

        const scoreEntry = (rootPath && zip.file(rootPath)) || Object.values(zip.files).find(f =>
            !f.dir && /\.(musicxml|xml)$/i.test(f.name) && !f.name.startsWith('META-INF')
        );
        if (!scoreEntry) throw new Error('No MusicXML score found inside .mxl archive');
        xmlText = await scoreEntry.async('string');
    } else {
        xmlText = await file.text();
    }

    const parsed = parseMusicXmlText(xmlText, file.name.replace(/\.[^.]+$/, ''));
    return {
        ...parsed,
        musicxml: xmlText
    };
}

// ============================================================================
// 2. PURE CLIENT-SIDE STANDARD MIDI (.mid / .midi) PARSER
//    Supports Format 0 (single-track split at Middle C) & Format 1 (multi-track
//    Right/Left hand), Key Signature meta-events, Tempo, and embedded MIDI Lyrics.
// ============================================================================
export async function parseMidiFile(file) {
    const buf = new Uint8Array(await file.arrayBuffer());
    let pos = 0;

    function readStr(len) {
        let s = '';
        for (let i = 0; i < len && pos < buf.length; i++) s += String.fromCharCode(buf[pos++]);
        return s;
    }
    function readU16() {
        const v = (buf[pos] << 8) | buf[pos + 1];
        pos += 2;
        return v;
    }
    function readU32() {
        const v = ((buf[pos] << 24) >>> 0) + (buf[pos + 1] << 16) + (buf[pos + 2] << 8) + buf[pos + 3];
        pos += 4;
        return v;
    }
    function readVarLen() {
        let val = 0;
        while (pos < buf.length) {
            const b = buf[pos++];
            val = (val << 7) | (b & 0x7f);
            if ((b & 0x80) === 0) break;
        }
        return val;
    }

    if (readStr(4) !== 'MThd') throw new Error('Invalid MIDI header');
    const hdrLen = readU32();
    readU16(); // format 0 or 1
    const numTracks = readU16();
    const division = readU16();
    pos = 8 + hdrLen;

    const ticksPerBeat = Math.max(1, division & 0x7fff);
    let bpm = 100;
    let sharps = 0;
    let midiTitle = '';
    const allTrackNotes = [];
    const lyricEvents = [];

    for (let t = 0; t < numTracks && pos < buf.length; t++) {
        const chunkId = readStr(4);
        const chunkLen = readU32();
        const trackEnd = Math.min(buf.length, pos + chunkLen);
        if (chunkId !== 'MTrk') {
            pos = trackEnd;
            continue;
        }

        let tick = 0;
        let runningStatus = 0;
        const active = new Map();
        const trackNotes = [];

        while (pos < trackEnd) {
            tick += readVarLen();
            let status = buf[pos];
            if (status < 0x80) {
                status = runningStatus;
            } else {
                pos++;
                if (status < 0xf0) runningStatus = status;
            }

            const type = status & 0xf0;
            const ch = status & 0x0f;

            if (type === 0x90 || type === 0x80) {
                const pitch = buf[pos++];
                const vel = buf[pos++];
                if (ch === 9) continue; // Skip drum channel 10
                if (type === 0x90 && vel > 0) {
                    active.set(pitch, tick);
                } else if (active.has(pitch)) {
                    const startTick = active.get(pitch);
                    active.delete(pitch);
                    trackNotes.push({ pitch, startTick, durTicks: Math.max(1, tick - startTick) });
                }
            } else if (type === 0xa0 || type === 0xb0 || type === 0xe0) {
                pos += 2;
            } else if (type === 0xc0 || type === 0xd0) {
                pos += 1;
            } else if (status === 0xff) {
                const metaType = buf[pos++];
                const len = readVarLen();
                if (metaType === 0x51 && len === 3) {
                    const usPerBeat = (buf[pos] << 16) | (buf[pos + 1] << 8) | buf[pos + 2];
                    if (usPerBeat > 0) bpm = Math.min(190, Math.max(45, Math.round(60000000 / usPerBeat)));
                } else if (metaType === 0x59 && len >= 2) {
                    // MIDI Key Signature: signed byte (-7..+7 flats/sharps)
                    const sf = buf[pos] > 127 ? buf[pos] - 256 : buf[pos];
                    sharps = Math.max(-2, Math.min(4, sf));
                } else if (metaType === 0x03 && !midiTitle && len > 0) {
                    let s = '';
                    for (let k = 0; k < len; k++) s += String.fromCharCode(buf[pos + k]);
                    const cleaned = s.replace(/[^\x20-\x7E]/g, '').trim();
                    if (cleaned && !/^(piano|track|right|left|untitled)/i.test(cleaned)) midiTitle = cleaned;
                } else if (metaType === 0x05 && len > 0) {
                    let lyr = '';
                    for (let k = 0; k < len; k++) lyr += String.fromCharCode(buf[pos + k]);
                    const cleaned = lyr.replace(/[\r\n\/\\]/g, '').trim();
                    if (cleaned) lyricEvents.push({ tick, text: cleaned });
                }
                pos += len;
            } else if (status === 0xf0 || status === 0xf7) {
                const len = readVarLen();
                pos += len;
            } else {
                break;
            }
        }
        pos = trackEnd;
        if (trackNotes.length > 0) allTrackNotes.push(trackNotes);
    }

    if (allTrackNotes.length === 0) throw new Error('No playable MIDI notes found.');

    let melodyRaw = [];
    let bassRaw = [];

    if (allTrackNotes.length >= 2) {
        // Format 1 Multi-Track MIDI: highest-pitched track = Right Hand, lowest = Left Hand
        allTrackNotes.sort((a, b) => {
            const avgA = a.reduce((s, n) => s + n.pitch, 0) / a.length;
            const avgB = b.reduce((s, n) => s + n.pitch, 0) / b.length;
            return avgB - avgA;
        });
        melodyRaw = allTrackNotes[0];
        bassRaw = allTrackNotes[allTrackNotes.length - 1];
    } else {
        // Format 0 Single-Track Piano MIDI: split hands around Middle C (MIDI 60)
        const single = allTrackNotes[0];
        const aboveC4 = single.filter(n => n.pitch >= 58);
        const belowC4 = single.filter(n => n.pitch < 58);
        if (aboveC4.length > 0 && belowC4.length > 0) {
            melodyRaw = aboveC4;
            bassRaw = belowC4;
        } else {
            melodyRaw = single;
        }
    }

    melodyRaw.sort((a, b) => a.startTick - b.startTick || b.pitch - a.pitch);
    bassRaw.sort((a, b) => a.startTick - b.startTick || a.pitch - b.pitch);

    // Monophonize top melody line (highest simultaneous pitch wins)
    const grouped = [];
    for (const n of melodyRaw) {
        const last = grouped[grouped.length - 1];
        if (last && Math.abs(n.startTick - last.startTick) < ticksPerBeat * 0.18) {
            if (n.pitch > last.pitch) grouped[grouped.length - 1] = n;
        } else {
            grouped.push(n);
        }
    }

    const keySig = KEY_SIGNATURES.find(k => k.sharps === sharps) || KEY_SIGNATURES.find(k => k.sharps === 0);
    let currentLh = null;
    let lastBassTick = -99999;

    const notes = grouped.slice(0, 350).map((n, idx) => {
        const next = grouped[idx + 1];
        const rawBeatDur = next
            ? Math.min(4, Math.max(0.5, (next.startTick - n.startTick) / ticksPerBeat))
            : (n.durTicks / ticksPerBeat);
        const beats = quantizeBeats(rawBeatDur);
        const rhNote = midiToExactNote(n.pitch);

        let lhNote = undefined;
        let lhAttack = false;
        if (bassRaw.length > 0) {
            const nearBass = bassRaw.find(b => Math.abs(b.startTick - n.startTick) < ticksPerBeat * 0.45);
            if (nearBass && Math.abs(nearBass.startTick - lastBassTick) > ticksPerBeat * 0.25) {
                currentLh = midiToExactNote(nearBass.pitch);
                lhNote = currentLh;
                lastBassTick = nearBass.startTick;
                lhAttack = true;
            }
        }
        const nearLyric = lyricEvents.find(l => Math.abs(l.tick - n.startTick) < ticksPerBeat * 0.25);

        return {
            note: rhNote,
            beats,
            lyric: nearLyric ? nearLyric.text : '',
            chord: '',
            lhNote,
            lhAttack: lhNote ? lhAttack : undefined,
            phrase: Math.floor((n.startTick / ticksPerBeat) / 16) + 1
        };
    });

    return {
        title: midiTitle || file.name.replace(/\.[^.]+$/, ''),
        key: keySig.keyName,
        sharps,
        bpm,
        format: 'MIDI',
        notes: enrichSongNotes(notes, sharps)
    };
}

// ============================================================================
// 3. PURE CLIENT-SIDE PDF / PHOTO OPTICAL MUSIC RECOGNITION (OMR) ENGINE
// ============================================================================

async function fileToPageCanvases(file, onProgress) {
    const ext = file.name.toLowerCase();
    if (ext.endsWith('.pdf')) {
        if (!window.pdfjsLib) throw new Error('PDF.js library is still loading. Try again in a moment.');
        const buf = await file.arrayBuffer();
        const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
        const canvases = [];
        const maxPages = Math.min(pdf.numPages, 5);
        for (let p = 1; p <= maxPages; p++) {
            onProgress?.(`Rendering PDF page ${p} of ${maxPages} in browser...`, 10 + Math.round((p / maxPages) * 20));
            const page = await pdf.getPage(p);
            const viewport = page.getViewport({ scale: 2.2 });
            const c = document.createElement('canvas');
            c.width = Math.floor(viewport.width);
            c.height = Math.floor(viewport.height);
            await page.render({ canvasContext: c.getContext('2d'), viewport }).promise;
            canvases.push(c);
        }
        return canvases;
    }

    // Image file (.png, .jpg, .jpeg, .webp, iPad camera photo)
    onProgress?.('Loading sheet music image in browser...', 15);
    const imgUrl = URL.createObjectURL(file);
    try {
        const img = await new Promise((resolve, reject) => {
            const el = new Image();
            el.onload = () => resolve(el);
            el.onerror = () => reject(new Error('Could not decode image file'));
            el.src = imgUrl;
        });
        const scale = img.width < 1200 ? (1600 / Math.max(1, img.width)) : (img.width > 2600 ? 2400 / img.width : 1);
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        return [c];
    } finally {
        URL.revokeObjectURL(imgUrl);
    }
}

/**
 * Adaptive Integral-Image Binarization (handles uneven iPad camera shadows & PDF gray watermarks)
 */
function adaptiveBinarize(canvas) {
    const w = canvas.width;
    const h = canvas.height;
    const imgData = canvas.getContext('2d').getImageData(0, 0, w, h).data;
    const gray = new Uint8Array(w * h);
    for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
        // Alpha-aware luminance (transparent pixels treated as white paper)
        const alpha = imgData[p + 3] / 255;
        const lum = 0.299 * imgData[p] + 0.587 * imgData[p + 1] + 0.114 * imgData[p + 2];
        gray[i] = Math.round(lum * alpha + 255 * (1 - alpha));
    }

    // Build integral image
    const integral = new Float64Array((w + 1) * (h + 1));
    const stride = w + 1;
    for (let y = 1; y <= h; y++) {
        let rowSum = 0;
        for (let x = 1; x <= w; x++) {
            rowSum += gray[(y - 1) * w + (x - 1)];
            integral[y * stride + x] = integral[(y - 1) * stride + x] + rowSum;
        }
    }

    const bin = new Uint8Array(w * h); // 1 = dark ink, 0 = white paper
    const winR = Math.max(14, Math.round(w * 0.015));
    for (let y = 0; y < h; y++) {
        const y0 = Math.max(0, y - winR);
        const y1 = Math.min(h, y + winR + 1);
        for (let x = 0; x < w; x++) {
            const x0 = Math.max(0, x - winR);
            const x1 = Math.min(w, x + winR + 1);
            const area = (x1 - x0) * (y1 - y0);
            const sum = integral[y1 * stride + x1] - integral[y0 * stride + x1] - integral[y1 * stride + x0] + integral[y0 * stride + x0];
            const mean = sum / area;
            bin[y * w + x] = (gray[y * w + x] < mean * 0.84 && gray[y * w + x] < 200) ? 1 : 0;
        }
    }
    return { bin, w, h };
}

/**
 * Detect 5-line musical staves via horizontal ink projection
 */
function detectStaves(bin, w, h) {
    const rowProj = new Float32Array(h);
    const xStart = Math.floor(w * 0.08);
    const xEnd = Math.floor(w * 0.92);
    const span = Math.max(1, xEnd - xStart);

    for (let y = 0; y < h; y++) {
        let count = 0;
        const rowOff = y * w;
        for (let x = xStart; x < xEnd; x++) count += bin[rowOff + x];
        rowProj[y] = count / span;
    }

    // Find horizontal line candidates (rows with >32% ink across the page width)
    const linePeaks = [];
    let y = 2;
    while (y < h - 2) {
        if (rowProj[y] > 0.30) {
            let startY = y;
            let bestY = y;
            let maxVal = rowProj[y];
            while (y < h - 2 && rowProj[y] > 0.24) {
                if (rowProj[y] > maxVal) {
                    maxVal = rowProj[y];
                    bestY = y;
                }
                y++;
            }
            const thickness = y - startY;
            if (thickness <= Math.max(8, h * 0.008)) {
                linePeaks.push({ y: bestY, thickness, strength: maxVal });
            }
        } else {
            y++;
        }
    }

    // Group sets of 5 equidistant lines into musical staves
    const staves = [];
    let i = 0;
    while (i <= linePeaks.length - 5) {
        const g = linePeaks.slice(i, i + 5);
        const spacings = [
            g[1].y - g[0].y,
            g[2].y - g[1].y,
            g[3].y - g[2].y,
            g[4].y - g[3].y
        ];
        const avgSpace = spacings.reduce((a, b) => a + b, 0) / 4;
        const consistent = avgSpace >= 6 && avgSpace <= h * 0.045 &&
            spacings.every(s => Math.abs(s - avgSpace) <= Math.max(3.5, avgSpace * 0.28));

        if (consistent) {
            const avgThick = g.reduce((s, p) => s + p.thickness, 0) / 5;
            staves.push({
                lines: g.map(p => p.y), // [topLine(F5), D5, B4, G4, bottomLine(E4)]
                topY: g[0].y,
                bottomY: g[4].y,
                spaceH: avgSpace,
                lineH: Math.max(1, avgThick)
            });
            i += 5;
        } else {
            i += 1;
        }
    }

    // Identify paired Grand Staves / BGV secondary staves (two staves closer than 5.5 * spaceH connected on the left)
    // Mark the lower staff as secondary/bass so primary melody extraction stays clean
    for (let s = 0; s < staves.length - 1; s++) {
        const upper = staves[s];
        const lower = staves[s + 1];
        const gap = lower.topY - upper.bottomY;
        if (!upper.isSecondary && gap < upper.spaceH * 6.2) {
            // Check if connected by a left system barline between upper.topY and lower.bottomY
            let connectedCols = 0;
            const checkMaxX = Math.min(w - 1, Math.floor(w * 0.18));
            for (let x = 8; x < checkMaxX; x++) {
                let darkInGap = 0;
                const gapH = Math.max(1, lower.topY - upper.bottomY);
                for (let gy = upper.bottomY; gy <= lower.topY; gy++) {
                    darkInGap += bin[gy * w + x];
                }
                if (darkInGap / gapH > 0.80) {
                    connectedCols++;
                    break;
                }
            }
            if (connectedCols > 0) {
                lower.isSecondary = true;
                s++; // Pair consumed
            }
        }
    }

    return staves;
}

/**
 * Extract noteheads, rhythmic values, accidentals, and key signature estimate from one staff
 */
function extractNotesFromStaff(bin, w, h, staff, sharps) {
    const { topY, bottomY, spaceH, lineH } = staff;
    const padY = Math.round(spaceH * 3.2);
    const bandY0 = Math.max(0, Math.floor(topY - padY));
    const bandY1 = Math.min(h - 1, Math.ceil(bottomY + padY));
    const bandH = bandY1 - bandY0 + 1;

    // 1. Copy band & erase thin horizontal staff lines while keeping thicker vertical crossings (noteheads/stems)
    const clean = new Uint8Array(w * bandH);
    for (let y = bandY0; y <= bandY1; y++) {
        for (let x = 0; x < w; x++) {
            clean[(y - bandY0) * w + x] = bin[y * w + x];
        }
    }

    const maxEraseRun = Math.max(2, Math.ceil(lineH * 1.85));
    for (const ly of staff.lines) {
        const localLy = Math.round(ly) - bandY0;
        for (let x = 0; x < w; x++) {
            let runTop = localLy;
            while (runTop > 0 && clean[(runTop - 1) * w + x] && (localLy - runTop) <= maxEraseRun + 1) runTop--;
            let runBot = localLy;
            while (runBot < bandH - 1 && clean[(runBot + 1) * w + x] && (runBot - localLy) <= maxEraseRun + 1) runBot++;
            const vRun = runBot - runTop + 1;
            if (vRun <= maxEraseRun) {
                for (let ry = runTop; ry <= runBot; ry++) clean[ry * w + x] = 0;
            }
        }
    }

    // Find left staff start X (first dark column of the staff) and skip clef + key/time signature header (~4.6 * spaceH)
    let staffLeftX = Math.floor(w * 0.06);
    for (let x = 10; x < Math.floor(w * 0.25); x++) {
        let hits = 0;
        for (const ly of staff.lines) {
            if (bin[Math.round(ly) * w + x]) hits++;
        }
        if (hits >= 3) {
            staffLeftX = x;
            break;
        }
    }
    const musicStartX = staffLeftX + Math.round(spaceH * 5.2);
    const musicEndX = Math.floor(w * 0.96);

    // 2. Sliding Elliptical Notehead Detector across columns
    const rx = Math.max(3, Math.round(spaceH * 0.56));
    const ry = Math.max(3, Math.round(spaceH * 0.42));
    const candidates = [];

    for (let x = musicStartX; x < musicEndX - rx; x += 2) {
        for (let localY = ry + 2; localY < bandH - ry - 2; localY += 2) {
            // Check outer ellipse ring vs inner core to catch both SOLID and HOLLOW noteheads
            let ringInk = 0, ringTotal = 0;
            let coreInk = 0, coreTotal = 0;

            for (let dy = -ry; dy <= ry; dy += 1) {
                for (let dx = -rx; dx <= rx; dx += 1) {
                    const normDist = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
                    if (normDist <= 1.05) {
                        const val = clean[(localY + dy) * w + (x + dx)];
                        if (normDist <= 0.28) {
                            coreTotal++;
                            coreInk += val;
                        } else {
                            ringTotal++;
                            ringInk += val;
                        }
                    }
                }
            }

            const ringFill = ringInk / Math.max(1, ringTotal);
            const coreFill = coreInk / Math.max(1, coreTotal);

            // Solid quarter/eighth notehead: high ring + high core
            const isSolid = ringFill >= 0.58 && coreFill >= 0.68;
            // Hollow half/whole notehead: strong elliptical ring + hollow white center
            const isHollow = ringFill >= 0.44 && coreFill <= 0.34;

            if (!isSolid && !isHollow) continue;

            // Reject full-height barlines or diagonal rhythm slashes:
            // Check that ink doesn't extend uniformly straight above AND below at the exact center X
            let aboveMid = 0, belowMid = 0;
            const checkSpan = Math.round(spaceH * 1.2);
            for (let k = ry + 2; k <= ry + 2 + checkSpan; k++) {
                if (localY - k >= 0) aboveMid += clean[(localY - k) * w + x];
                if (localY + k < bandH) belowMid += clean[(localY + k) * w + x];
            }
            if (aboveMid > checkSpan * 0.65 && belowMid > checkSpan * 0.65) continue; // Barline

            const score = isSolid ? (ringFill * 0.5 + coreFill * 0.5) : (ringFill + (0.35 - coreFill) * 0.5);
            candidates.push({
                x,
                y: localY + bandY0,
                localY,
                isHollow,
                score
            });
        }
    }

    // 3. Non-Maximum Suppression (merge nearby detections within 1.35 * spaceH horizontally)
    candidates.sort((a, b) => b.score - a.score);
    const kept = [];
    const minDistX = spaceH * 1.45;
    for (const c of candidates) {
        const overlaps = kept.some(k => Math.abs(k.x - c.x) < minDistX);
        if (!overlaps) kept.push(c);
    }
    kept.sort((a, b) => a.x - b.x);

    // 4. Determine Rhythm (Stem, Eighth Beam/Flag, Dotted Note) & Pitch for each kept notehead
    const staffNotes = [];
    for (const n of kept) {
        const step = Math.round((bottomY - n.y) / (spaceH / 2));
        if (step < -3 || step > 10) continue; // Outside plausible melody range

        // Check for vertical stem on right side (stem up) or left side (stem down)
        let stemUpLen = 0, stemDownLen = 0;
        const maxStemCheck = Math.round(spaceH * 3.6);
        for (let sx = n.x + Math.round(rx * 0.55); sx <= Math.min(w - 1, n.x + rx + 3); sx++) {
            let run = 0;
            for (let sy = n.localY; sy >= Math.max(0, n.localY - maxStemCheck); sy--) {
                if (clean[sy * w + sx]) run++;
            }
            if (run > stemUpLen) stemUpLen = run;
        }
        for (let sx = Math.max(0, n.x - rx - 3); sx <= n.x - Math.round(rx * 0.55); sx++) {
            let run = 0;
            for (let sy = n.localY; sy <= Math.min(bandH - 1, n.localY + maxStemCheck); sy++) {
                if (clean[sy * w + sx]) run++;
            }
            if (run > stemDownLen) stemDownLen = run;
        }

        const hasStem = Math.max(stemUpLen, stemDownLen) >= spaceH * 1.5;
        // Reject isolated rhythm-slash marks (diagonal slash marks in lead sheets have no vertical stem AND aren't hollow)
        if (!hasStem && !n.isHollow) continue;

        let beats = n.isHollow ? (hasStem ? 2 : 4) : 1;

        // Check for eighth-note beam or flag near stem tip (thick horizontal ink near stem end)
        if (!n.isHollow && hasStem) {
            const tipY = stemUpLen >= stemDownLen
                ? Math.max(2, n.localY - stemUpLen + 3)
                : Math.min(bandH - 3, n.localY + stemDownLen - 3);
            let beamInk = 0, beamChecks = 0;
            for (let by = tipY - 3; by <= tipY + 3; by++) {
                if (by < 0 || by >= bandH) continue;
                for (let bx = Math.max(0, n.x - Math.round(spaceH * 1.2)); bx <= Math.min(w - 1, n.x + Math.round(spaceH * 1.8)); bx++) {
                    beamChecks++;
                    beamInk += clean[by * w + bx];
                }
            }
            if (beamInk / Math.max(1, beamChecks) > 0.24) {
                beats = 0.5;
            }
        }

        // Check for augmentation dot immediately to the right of the notehead
        let dotPixels = 0;
        const dotX0 = Math.min(w - 1, n.x + rx + 3);
        const dotX1 = Math.min(w - 1, n.x + rx + Math.round(spaceH * 0.85));
        for (let dy = Math.max(0, n.localY - Math.round(spaceH * 0.45)); dy <= Math.min(bandH - 1, n.localY + Math.round(spaceH * 0.45)); dy++) {
            for (let dx = dotX0; dx <= dotX1; dx++) {
                dotPixels += clean[dy * w + dx];
            }
        }
        if (dotPixels >= 4 && dotPixels <= spaceH * spaceH * 0.35 && (beats === 2 || beats === 1)) {
            beats = beats * 1.5; // 2 -> 3 (dotted half!), 1 -> 1.5 (dotted quarter!)
        }

        const noteName = staffStepToNoteName(step, sharps, false);
        staffNotes.push({
            x: n.x,
            y: n.y,
            _staffStep: step,
            note: noteName,
            beats,
            lyric: '',
            chord: ''
        });
    }

    return staffNotes;
}

/**
 * Optional In-Browser WASM Text OCR (Tesseract.js) to attach Title, Chords & Lyrics by X-alignment
 */
async function attachOcrLyricsAndChords(pageCanvas, staves, notesByStaff, onProgress) {
    if (!window.Tesseract) return null;
    try {
        onProgress?.('Reading lyrics & chord symbols locally (WASM OCR)...', 72);
        const result = await window.Tesseract.recognize(pageCanvas, 'eng');
        const words = result?.data?.words || [];
        if (words.length === 0) return null;

        let detectedTitle = '';
        const firstStaffTop = staves[0]?.topY || pageCanvas.height * 0.2;
        const titleWords = words
            .filter(w => w.bbox.y1 < firstStaffTop - 20 && w.confidence > 55 && w.text.length > 1)
            .sort((a, b) => (a.bbox.y0 - b.bbox.y0) || (a.bbox.x0 - b.bbox.x0));
        if (titleWords.length > 0) {
            const topRowY = titleWords[0].bbox.y0;
            detectedTitle = titleWords
                .filter(w => Math.abs(w.bbox.y0 - topRowY) < 45)
                .map(w => w.text.trim())
                .join(' ')
                .replace(/[^a-zA-Z0-9 '\-&]/g, '')
                .trim();
        }

        const chordRegex = /^([A-G][#b♯♭]?)(m|min|maj|sus|sus4|sus2|dim|aug|7|maj7|m7|2|4|9)?(\/[A-G][#b♯♭]?)?$/;

        staves.forEach((staff, sIdx) => {
            const sNotes = notesByStaff[sIdx];
            if (!sNotes || sNotes.length === 0) return;

            // Chords sit in the band 0.3..3.5 * spaceH ABOVE topY
            const chordBandTop = staff.topY - staff.spaceH * 3.8;
            const chordBandBot = staff.topY - staff.spaceH * 0.2;
            const chordTokens = words
                .filter(w => {
                    const cy = (w.bbox.y0 + w.bbox.y1) / 2;
                    return cy >= chordBandTop && cy <= chordBandBot && chordRegex.test(w.text.trim());
                })
                .sort((a, b) => a.bbox.x0 - b.bbox.x0);

            let activeChord = '';
            for (const note of sNotes) {
                for (const ct of chordTokens) {
                    if (ct.bbox.x0 <= note.x + staff.spaceH * 1.2) {
                        activeChord = ct.text.trim();
                    }
                }
                if (activeChord) note.chord = activeChord;
            }

            // Lyrics sit in the band 0.3..4.2 * spaceH BELOW bottomY
            const lyricBandTop = staff.bottomY + staff.spaceH * 0.3;
            const lyricBandBot = staff.bottomY + staff.spaceH * 4.2;
            const lyricTokens = words
                .filter(w => {
                    const cy = (w.bbox.y0 + w.bbox.y1) / 2;
                    const txt = w.text.trim();
                    return cy >= lyricBandTop && cy <= lyricBandBot && txt.length >= 1 && /[a-zA-Z]/.test(txt);
                })
                .sort((a, b) => a.bbox.x0 - b.bbox.x0);

            for (const lt of lyricTokens) {
                const lx = (lt.bbox.x0 + lt.bbox.x1) / 2;
                let nearest = null;
                let bestDx = staff.spaceH * 2.4;
                for (const note of sNotes) {
                    const dx = Math.abs(note.x - lx);
                    if (dx < bestDx && !note.lyric) {
                        bestDx = dx;
                        nearest = note;
                    }
                }
                if (nearest) {
                    nearest.lyric = lt.text.trim();
                }
            }
        });

        return detectedTitle;
    } catch (e) {
        console.warn('Local WASM OCR skipped:', e);
        return null;
    }
}

/**
 * Optional Pure Client-Side Direct Browser -> Gemini Vision OMR (only if user provides their own personal API key in localStorage)
 */
async function scanWithClientDirectVisionKey(canvases, apiKey, defaultTitle, onProgress) {
    onProgress?.('Running Client-Direct Vision AI on sheet music pages...', 45);
    const parts = [
        {
            text: `Transcribe the melody, rhythmic durations (in quarter-note beats: 0.5, 1, 1.5, 2, 3, 4), lyrics, and chord symbols from these sheet music page images into strict JSON:
{"title":"string","bpm":100,"sharps":0,"notes":[{"note":"D4","beats":1,"lyric":"word","chord":"D"}]}
Use scientific pitch notation between C4 and G5 (with # for sharps like F#4, C#5; convert flats to enharmonic sharps: Bb->A#, Eb->D#). Skip multi-measure instrumental rests.`
        }
    ];

    for (const c of canvases) {
        const base64 = c.toDataURL('image/jpeg', 0.84).split(',')[1];
        parts.push({ inline_data: { mime_type: 'image/jpeg', data: base64 } });
    }

    const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts }],
                generationConfig: { responseMimeType: 'application/json' }
            })
        }
    );

    if (!res.ok) {
        throw new Error(`Direct Vision key returned HTTP ${res.status}`);
    }
    const data = await res.json();
    const rawJson = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(rawJson);
    const sharps = Math.max(-2, Math.min(4, Number(parsed.sharps) || 0));
    const keySig = KEY_SIGNATURES.find(k => k.sharps === sharps) || KEY_SIGNATURES[0];
    return {
        title: parsed.title || defaultTitle,
        key: keySig.keyName,
        sharps,
        bpm: Number(parsed.bpm) || 100,
        notes: enrichSongNotes(parsed.notes || [], sharps)
    };
}

/**
 * Master entry point: Scans any uploaded Sheet Music file 100% client-side in the browser!
 */
export async function importSheetMusicClientSide(file, options = {}, onProgress = null) {
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.musicxml') || lower.endsWith('.xml') || lower.endsWith('.mxl')) {
        onProgress?.('Parsing MusicXML score in browser...', 40);
        const song = await parseMusicXmlFile(file);
        onProgress?.('MusicXML imported!', 100);
        return song;
    }

    if (lower.endsWith('.mid') || lower.endsWith('.midi')) {
        onProgress?.('Parsing MIDI file in browser...', 40);
        const song = await parseMidiFile(file);
        onProgress?.('MIDI imported!', 100);
        return song;
    }

    // PDF or Image -> Render to offscreen browser canvases
    const sharps = options.sharps ?? 0;
    const defaultTitle = file.name.replace(/\.[^.]+$/, '');
    const canvases = await fileToPageCanvases(file, onProgress);

    // If user explicitly provided their own client-side Vision key and enabled it, run direct browser Vision OMR
    if (options.clientVisionApiKey && options.clientVisionApiKey.trim()) {
        try {
            const visionSong = await scanWithClientDirectVisionKey(canvases, options.clientVisionApiKey.trim(), defaultTitle, onProgress);
            onProgress?.('Vision transcription complete!', 100);
            return visionSong;
        } catch (err) {
            console.warn('Client Vision key failed, falling back to built-in offline OMR scanner:', err);
        }
    }

    // Built-in 100% Offline In-Browser OMR Scanner
    const allExtractedNotes = [];
    let detectedTitle = '';

    for (let pIdx = 0; pIdx < canvases.length; pIdx++) {
        const c = canvases[pIdx];
        onProgress?.(`Scanning musical staves & noteheads on page ${pIdx + 1}/${canvases.length}...`, 35 + Math.round((pIdx / canvases.length) * 35));
        await new Promise(r => setTimeout(r, 10));

        const { bin, w, h } = adaptiveBinarize(c);
        const staves = detectStaves(bin, w, h).filter(s => !s.isSecondary);
        const notesByStaff = staves.map(staff => extractNotesFromStaff(bin, w, h, staff, sharps));

        if (options.enableOcr !== false) {
            const pageTitle = await attachOcrLyricsAndChords(c, staves, notesByStaff, onProgress);
            if (pIdx === 0 && pageTitle && pageTitle.length >= 3) {
                detectedTitle = pageTitle;
            }
        }

        notesByStaff.forEach((sNotes, sIdx) => {
            sNotes.forEach(n => {
                allExtractedNotes.push({
                    ...n,
                    phrase: pIdx * 10 + sIdx + 1
                });
            });
        });
    }

    if (allExtractedNotes.length === 0) {
        throw new Error('Could not detect clear 5-line musical staves on this page. Try a clearer PDF/image, or upload a MusicXML (.musicxml) / MIDI (.mid) file.');
    }

    onProgress?.('Building interactive SimplyPiano timeline...', 95);
    const keySig = KEY_SIGNATURES.find(k => k.sharps === sharps) || KEY_SIGNATURES[0];
    return {
        title: detectedTitle || defaultTitle,
        key: keySig.keyName,
        sharps,
        bpm: 100,
        notes: enrichSongNotes(allExtractedNotes, sharps),
        rawNotes: allExtractedNotes
    };
}
