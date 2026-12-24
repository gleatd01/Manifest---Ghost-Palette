# AGENTS.md — Manifest (Ghost Palette) Host & Multi-Repo Ruleset

This repository (`gleatd01/Manifest---Ghost-Palette`) is the central **Manifest** web app, OAuth/session host, PostgreSQL API server, and Socket.IO multiplayer hub.

To minimize AI context size and credit cost during updates, **all 6 games live in their own private GitHub repositories** and are pulled into this repo automatically at deploy time via `games.config.json`, `scripts/fetch-games.mjs`, and `Dockerfile`.

---

## 1. Split Game Repositories & Deploy Pipeline

| Game | Mount Path | Private GitHub Repo | Local Sibling Folder | Build Step | Auth Gate |
|---|---|---|---|---|---|
| **TaoRPG** | `/taorpg/` | `gleatd01/manifest-taorpg` | `../manifest-taorpg` | Vite (`dist/`) | Manifest Login (`ensureTaoRpgAuth`) |
| **Woodsman: Frontier Dao** | `/woodsman/` | `gleatd01/manifest-woodsman` | `../manifest-woodsman` | Vite (`dist/`) | Manifest Login (`ensureWoodsmanAuth`) |
| **PianoTeacher Studio** | `/pianoteacher/` | `gleatd01/manifest-pianoteacher` | `../manifest-pianoteacher` | Static (none) | Public read / Admin write |
| **Typing Quest Studio** | `/typing/` | `gleatd01/manifest-typing` | `../manifest-typing` | Vite (`dist/`) | Public |
| **Python.io** | `/python/` | `gleatd01/manifest-python` | `../manifest-python` | Vite (`dist/`) | Public (reads Manifest username if signed in) |
| **Piano Trainer** | `/piano/` | `gleatd01/manifest-piano` | `../manifest-piano` | Static (none) | Public |

### How Deploy Pulling Works
- **Production (Coolify / Docker):** Stage 1 of `Dockerfile` runs `DOCKER_BUILD=1 GAMES_GITHUB_TOKEN="$GAMES_GITHUB_TOKEN" node scripts/fetch-games.mjs`, cloning `main` (`--depth 1`) of every repo listed in `games.config.json`, stripping `.git` immediately so no token ever remains on disk, installing deps, building `dist/`, and copying only runtime outputs into Stage 2.
- **Required Coolify Build Variable:** `GAMES_GITHUB_TOKEN` — GitHub Fine-Grained Personal Access Token with **Contents: Read-only** permission for the 6 `manifest-*` private repos. (Optional: pass `GAMES_CACHE_BUST` or use Force Rebuild to guarantee fresh pulls when only a game repo changed.)
- **Local Development:** Run `npm run sync:games` in Manifest to sync from local sibling folders (`../manifest-<game>`) or GitHub. The 6 game folders are git-ignored inside Manifest so they are never committed back here.
- **Working on a single game:** Open ONLY `../manifest-<game>` in your editor/AI assistant and follow its local `AGENTS.md`. Only open Manifest when editing backend routes/sockets, shared auth, or the Manifest core app (`frontend/`, `dev/`).

---

## 2. Shared Authentication & Session Contract (`backend/routes/auth.js`, `backend/middleware/auth.js`)
- **Supported Production Domains:** `buzzedtop.com`, `www.buzzedtop.com`, `ghost.s1.buzzedtop.com` (multi-domain dynamic OAuth callback via `resolveGoogleCallbackUrl`, plus `ALLOWED_AUTH_HOSTS` env override).
- **Login Entry:** `/auth/google?returnTo=/<app>/` (whitelisted `returnTo`: `/`, `/dev/`, `/taorpg/`, `/woodsman/`).
- **Session / API Auth:** Protected endpoints use `ensureAuthenticatedOrApiKey` — accepts either the Passport session cookie (`credentials: 'include'`) OR `x-api-key` header (SHA-256 matched against `user_api_keys`).
- **PWA Bypass on Auth-Gated Apps:** Both `/taorpg/` and `/woodsman/` allow unauthenticated GET requests to `/manifest.json`, `/sw.js`, `/icon-180.png`, `/icon-192.png`, and `/icon-512.png`. All apps serve `index.html` and `sw.js` with `Cache-Control: no-store`.

---

## 3. Required API & Socket.IO Contracts by Game

> **Contract Stability Rule:** Never rename endpoints, change response keys, alter Socket.IO event names, or modify binary byte layouts in `backend/` without updating BOTH the affected game's private repo AND its `AGENTS.md`.

### A. TaoRPG (`/taorpg/` — `backend/routes/taorpg.js`)
- **Auth:** Required (`ensureTaoRpgAuth` + `ensureAuthenticatedOrApiKey`).
- **Tables:** `taorpg_saves`, `taorpg_arena_battles`, `taorpg_world_bosses`, `taorpg_world_boss_hits`.
- **Endpoints:**
  - `GET /api/taorpg/save` → `{ save, saveVersion, clientSavedAt, updatedAt, arena: { rating, wins, losses } }`
  - `PUT /api/taorpg/save` body `{ save, force?, combatPower }` → validates `isValidTaoRpgSave(save)` (`cultivators[]` with `isSelf`, finite `qi`, `spiritStones`, `generation`); returns `409 { conflict: true, serverSave, serverSavedAt }` if server is >2s newer without `force`, else `{ success: true, clientSavedAt, updatedAt }`.
  - `GET /api/taorpg/arena/overview?power=&realm=` → caller stats, matched Manifest players, 4 NPC rivals, leaderboard, recent battles.
  - `POST /api/taorpg/arena/battle` body `{ opponentType: 'player'|'npc', targetUserId?, npcSnapshot?, attackerPower, attackerElement, attackerCritPct, attackerMethodName, attackerName?, attackerRealmQi }`.
  - `GET /api/taorpg/world-boss` → `{ boss, topContributors[], myContribution, totalDefeated }`.
  - `POST /api/taorpg/world-boss/attack` body `{ attackerPower, attackerElement, attackerCritPct, attackerRealmQi, energySpent: 10|25 }`.

### B. Woodsman: Frontier Dao (`/woodsman/` — `backend/routes/woodsman.js`, `backend/services/woodsmanSocket.js`)
- **Auth:** Required (`ensureWoodsmanAuth` + `ensureAuthenticatedOrApiKey` + Socket.IO session middleware).
- **Tables:** `woodsman_characters`, `woodsman_duels`, `woodsman_chat`.
- **Valid Classes:** `'woodsman' | 'hunter' | 'hiker' | 'offgrid'`.
- **REST Endpoints:**
  - `GET /api/woodsman/me` → `{ user: { id, username }, character, onlineCounts }`
  - `PUT /api/woodsman/save` body `{ save_json }` → `{ ok: true, updatedAt }`
  - `GET /api/woodsman/players` → top 50 `{ players[], onlineCounts }`
  - `GET /api/woodsman/players/:userId` → public inspection snapshot (`equipped`, `baseStats`, `appearance`, PvP stats)
  - `POST /api/woodsman/duel/result` body `{ won, opponentUserId?, opponentName, opponentPower, challengerPower? }` → awards EP (`100`/`15`) & rating (`+22`/`-10`)
  - `GET /api/woodsman/duels/recent` → `{ duels[] }`
  - `GET /api/woodsman/chat/:zoneId` → `{ messages[] }`
- **Socket.IO Namespace `/woodsman`:**
  - Client → Server: `zone:join`, `player:state`, `player:skill`, `boss:damage`, `chat:send`, `loot:announce`, `duel:challenge`, `duel:accept`.
  - Server → Client: `zone:roster`, `player:joined`, `player:moved`, `player:left`, `player:skill`, `boss:hp`, `boss:defeated`, `boss:respawned`, `chat:message`, `duel:invite`, `duel:accepted`, `world:counts`.

### C. PianoTeacher Studio (`/pianoteacher/` — `backend/routes/pianoteacher.js`, `backend/services/pianoteacherService.js`)
- **Tables:** `pianoteacher_songs` (seeded/synced from `pianoteacher/songs/catalog.json` & `.musicxml` files).
- **Public Endpoints:**
  - `GET /api/pianoteacher/songs` → `{ songs[] }` ordered by `difficulty_level, difficulty_order, difficulty_score, id`.
  - `GET /api/pianoteacher/songs/:slug/musicxml` → raw MusicXML (`application/vnd.recordare.musicxml+xml; charset=utf-8`).
- **Admin Endpoints (`ensureAdmin`):**
  - `GET /api/admin/pianoteacher/songs`
  - `POST /api/admin/pianoteacher/songs` (`multipart/form-data` `files` up to 25 `.musicxml`/`.xml`/`.mxl`, or JSON `{ musicxml, title, filename }`)
  - `PUT /api/admin/pianoteacher/songs/:id`
  - `DELETE /api/admin/pianoteacher/songs/:id`
  - `GET /api/admin/pianoteacher/songs/:id/download`
  - `POST /api/admin/pianoteacher/sync-local`

### D. Python.io (`/python/` — `backend/services/pythonGame.js`)
- **REST Endpoint:** `GET /api/python/info` → `{ worldRadius, hideRatio, fadeStartRatio, onlineHumans, npcCount, topMass, lastTickAt, user }`.
- **Socket.IO Namespace `/python`** (`perMessageDeflate: false`, `pingInterval: 15000`, `pingTimeout: 30000` in `backend/server.js`):
  - **Lifecycle Events:** `python:join`, `python:respawn`, `python:resume` (`clientToken` 8s grace window), `python:ping` (ack), `python:leave`, `python:input` (JSON fallback) → emits `python:joined`, `python:kill`, `python:dead`.
  - **Binary Protocol v1:**
    - Client → Server `'i'`: 4 bytes `[uint16LE seq, uint8 angleByte, uint8 flags]`.
    - Server → Client `'b'`: 32-byte header (with `ackSeq` for CS 1.6 replay) + delta `removedSnakes`, `addedSnakes` (12-pt spine on first view), `updatedSnakes` (12B head-only), `removedOrbs`, `addedOrbs` (11B), and optional `leaderboard` + `radar` every 10th tick.
  - **Physics Parity:** `calcRadius`, `calcSegmentSpacing`, `calcSegmentCount`, `calcCameraZoom`, `calcSpeed`, `calcTurnRate`, `SKIN_IDS`, and `ORB_PALETTE` MUST stay identical between `backend/services/pythonGame.js` and `manifest-python/src/engine/physics.ts` / `binaryProtocol.ts`.

### E. Typing Quest Studio (`/typing/`)
- Public static SPA (`dist/`). Zero backend API dependencies.

### F. Piano Trainer (`/piano/` — `backend/server.js`)
- Public static PWA (`piano/`).
- **Audio Proxy:** `GET/HEAD /piano/backing-track.mp3` (Range-capable MP3 proxy).

---

## 4. HARD RULE: Never make up notes for any song (`/piano/`, `/pianoteacher/`, and any future music feature)

Every note, rhythm, chord, and hand part in a song must come from the real, traditional/published sheet music (public-domain source or the user's supplied score). Do not invent, guess, or auto-generate musical content.

**Forbidden:**
- Inventing melody notes, rhythms, lyrics alignment, or fingerings that are not in the source score.
- Auto-generating a left-hand / bass part from chord symbols (e.g. "C chord -> C3"). Left-hand notes exist only if the source score has them.
- Filling gaps, "simplifying", transposing, or extending a song with notes not in the source, unless the user explicitly asks for it and it is labeled as an arrangement.
- Adding a song when its notes cannot be verified against a real source.

**Required:**
- Cite the source (composer/tradition, year, edition) in the song's metadata or comments.
- If a part is unknown or unavailable, leave it out (e.g. no left hand) and say so, rather than guessing.
- Song data must be explicit. `lhNote` is only set on notes taken from a written bass part. The app only enables the Left Hand toggle for songs that have such notes (`lhExplicit`).
- If unsure whether a note is correct, ask the user instead of guessing.

This rule applies to all future work and overrides convenience.
