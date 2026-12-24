# PianoTeacher Song Audit (MusicXML Library)

Policy: see [`/AGENTS.md`](../AGENTS.md). Every song in `/pianoteacher/songs/` MUST come from a real, public-domain MusicXML file or a published public-domain ABC score converted verbatim to `.musicxml`. Zero hand-typed or invented notes are permitted.

## Status: 100 / 100 Verified Public-Domain MusicXML Songs

All 35 legacy hand-typed note arrays previously in `pianoteacher/song-store.js` (`RAW_STARTER_SONGS`) have been **completely removed**.

The library now consists of **100 MusicXML files** stored in `/pianoteacher/songs/*.musicxml` (local reference copy) and indexed in `/pianoteacher/songs/catalog.json`, automatically seeded into the Manifest PostgreSQL table `pianoteacher_songs` on startup.

### Categories
| Category | Count |
|---|---|
| Nursery Rhymes & Children's Classics | 16 |
| Christmas Carols & Holiday | 24 |
| Children's Church & Hymns | 42 |
| Folk & Patriotic Favorites | 14 |
| Easy Classical & Piano | 4 |
| **Total** | **100** |

### Difficulty Levels
- Balanced 20 songs per level (`Lv.1` through `Lv.5`), ordered `#1` to `#100` by computed `difficultyScore` derived directly from parsed MusicXML notes (range, accidentals, leaps, tempo, meter, note count).

### Verified Sources
- **Fun Sheet Music** (`github.com/mvndaai/fun-sheet-music`) — native public-domain W3C MusicXML nursery rhymes.
- **The Open Hymnal Project** (`openhymnal.org`, 2026 Edition) — published public-domain 4-part scores + English lyrics, converted verbatim via `abc2xml.py`.
- **Nottingham Music Database** (`github.com/jukedeck/nottingham-dataset`) — traditional carols and folk tunes, converted verbatim via `abc2xml.py`.
- **music21 Corpus** (`github.com/cuthbertLab/music21`, `miscFolk`) — traditional American/English folk & patriotic tunes, converted verbatim via `abc2xml.py`.
- **music-abc** (`github.com/econrad003/music-abc`) — *Skip to My Lou*, converted verbatim via `abc2xml.py`.
- **MuseTrainer Library** (`github.com/musetrainer/library`) — unpacked verbatim `.mxl` -> `.musicxml` pre-1928 public-domain classical piano scores.

### Left-Hand Parts & Pitch Fidelity
- **64 / 100** songs contain a genuine written left-hand / bass part from the source score (`hasLeftHand: true`). The remaining 36 songs are melody-only and keep the Left Hand toggle disabled — zero bass notes are ever fabricated from chords.
- **95 / 100** melodies stay entirely at or above `C4` (keyboard defaults to starting at `C4`). For the 5 songs written with real `B3` / `B♭3` pickup or lower melody notes (*Softly Now the Day Is Ending*, *The Ants Go Marching*, *Silent Night*, *Be Thou My Vision*, *What Child Is This?*), the keyboard automatically expands downward so no written note is dropped or transposed.
- Full key signatures `-5` flats through `+5` sharps are preserved verbatim (no clamping).

### Device Uploads vs Shared Database
- Uploads from `/pianoteacher/` stay strictly inside the user's browser IndexedDB (`user_songs`) and never touch the server.
- Uploads from the Manifest Admin Dashboard (`/api/admin/pianoteacher/songs`) are validated, stored in PostgreSQL `pianoteacher_songs`, and mirrored to `/pianoteacher/songs/<slug>.musicxml` when writable.
