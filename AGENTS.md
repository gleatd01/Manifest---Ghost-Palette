# AGENTS.md — `Manifest---Ghost-Palette` (Assembled Release Repository for Coolify)

> **IMPORTANT FOR AI AGENTS (SAVE AI CREDITS):**
> This repository (`gleatd01/Manifest---Ghost-Palette`) is the **assembled release repository** deployed by Coolify.
> **Do NOT make day-to-day feature edits directly here.** Instead, open and edit the small, dedicated private source repository for the app you are changing:

| Component | Mount Path | Private Source Repo | Local Folder |
|---|---|---|---|
| **Manifest Core (Backend, Auth, News Reel, Svelte UI & Dev)** | `/`, `/dev/`, `/api/*`, `/auth/*` | `gleatd01/manifest-core` | `../manifest-core` |
| **Manifest Planner (Tasks, Schedule, Agenda & Gantt)** | `/planner/` | `gleatd01/manifest-planner` | `../manifest-planner` |
| **TaoRPG** | `/taorpg/` | `gleatd01/manifest-taorpg` | `../manifest-taorpg` |
| **Woodsman: Frontier Dao** | `/woodsman/` | `gleatd01/manifest-woodsman` | `../manifest-woodsman` |
| **PianoTeacher Studio** | `/pianoteacher/` | `gleatd01/manifest-pianoteacher` | `../manifest-pianoteacher` |
| **Typing Quest Studio** | `/typing/` | `gleatd01/manifest-typing` | `../manifest-typing` |
| **Python.io** | `/python/` | `gleatd01/manifest-python` | `../manifest-python` |
| **Genesis Worlds** | `/cosmos/` | `gleatd01/manifest-cosmos` | `../manifest-cosmos` |
| **Liberty Quest: K–12 U.S. History** | `/history/` | `gleatd01/manifest-history` | `../manifest-history` |
| **Apex Math: K–12 Mastery Quest** | `/math/` | `gleatd01/manifest-math` | `../manifest-math` |
| **Piano Trainer** | `/piano/` | `gleatd01/manifest-piano` | `../manifest-piano` |

---

## 1. How Automated Assembly & Coolify Deployment Works
1. You push changes to `main` in **any** of the 9 private source repos (`manifest-core` or any `manifest-<app>`).
2. That repo's `.github/workflows/notify-release.yml` dispatches a `source-updated` event to `gleatd01/Manifest---Ghost-Palette`.
3. This repo's `.github/workflows/assemble-release.yml` runs `node scripts/assemble-release.mjs --remote` (driven by `release.config.json`), installs dependencies, **builds and verifies the entire set** (`frontend`, `dev`, `planner`, `taorpg`, `woodsman`, `typing`, `python`, `cosmos`, plus backend syntax checks), removes temporary `node_modules`/`dist`, and pushes the complete assembled source tree to `main`.
4. **Coolify** pulls this single self-contained repo with **zero private-repo tokens or special build variables**, runs the self-contained `Dockerfile`, and deploys immediately.
5. **Local assembly:** Run `npm run assemble` inside `Manifest---Ghost-Palette` to assemble from local sibling folders (`../manifest-core`, `../manifest-*`), or `node scripts/assemble-release.mjs --remote` to pull from GitHub.

### Required GitHub Actions Secret (Configured Once on GitHub — NOT in Coolify)
- Secret name: `MANIFEST_RELEASE_TOKEN` (Fine-Grained PAT with **Contents: Read-only** on the 9 private `manifest-*` repos and **Contents: Read & write** on `Manifest---Ghost-Palette`).
  - Set on `Manifest---Ghost-Palette` (for `assemble-release.yml`) and on the 9 source repos (for `notify-release.yml` to dispatch `source-updated`).

---

## 2. Shared Auth & API Communication Ruleset

> **Contract Stability Rule:** Never break an endpoint path, JSON field, Socket.IO event name, or binary byte offset in `manifest-core` without updating the affected game's private repo AND its `AGENTS.md`.

### Shared Auth (`backend/routes/auth.js`, `backend/middleware/auth.js`)
- **Multi-domain OAuth:** `buzzedtop.com`, `www.buzzedtop.com`, `ghost.s1.buzzedtop.com` (dynamic callback via `resolveGoogleCallbackUrl`).
- **Login Entry:** `/auth/google?returnTo=/<app>/` (`returnTo` whitelist: `/`, `/dev/`, `/taorpg/`, `/woodsman/`).
- **Session / API Key:** `ensureAuthenticatedOrApiKey` accepts Passport session cookies (`credentials: 'include'`) OR `x-api-key` header (SHA-256 matched against `user_api_keys`).
- **PWA Bypass on Auth-Gated Games:** `/taorpg/` and `/woodsman/` whitelist `/manifest.json`, `/sw.js`, `/icon-180.png`, `/icon-192.png`, `/icon-512.png`. `index.html` and `sw.js` always return `Cache-Control: no-store`.

### TaoRPG (`/taorpg/` — `backend/routes/taorpg.js`)
- Auth required (`ensureTaoRpgAuth` + `ensureAuthenticatedOrApiKey`). Tables: `taorpg_saves`, `taorpg_arena_battles`, `taorpg_world_bosses`, `taorpg_world_boss_hits`.
- `GET /api/taorpg/save`, `PUT /api/taorpg/save` (`{ save, force?, combatPower }`, `409` on stale conflict), `GET /api/taorpg/arena/overview?power=&realm=`, `POST /api/taorpg/arena/battle`, `GET /api/taorpg/world-boss`, `POST /api/taorpg/world-boss/attack`.

### Woodsman (`/woodsman/` — `backend/routes/woodsman.js`, `backend/services/woodsmanSocket.js`)
- Auth required (`ensureWoodsmanAuth` + Socket.IO session middleware). Valid classes: `'woodsman' | 'hunter' | 'hiker' | 'offgrid'`. Tables: `woodsman_characters`, `woodsman_duels`, `woodsman_chat`.
- REST: `GET /api/woodsman/me`, `PUT /api/woodsman/save`, `GET /api/woodsman/players`, `GET /api/woodsman/players/:userId`, `POST /api/woodsman/duel/result`, `GET /api/woodsman/duels/recent`, `GET /api/woodsman/chat/:zoneId`.
- Socket.IO `/woodsman`: `zone:join`, `zone:roster`, `player:state`, `player:joined`, `player:moved`, `player:left`, `player:skill`, `boss:damage`, `boss:hp`, `boss:defeated`, `boss:respawned`, `chat:send`, `chat:message`, `loot:announce`, `duel:challenge`, `duel:invite`, `duel:accept`, `duel:accepted`, `world:counts`.

### PianoTeacher (`/pianoteacher/` — `backend/routes/pianoteacher.js`, `backend/services/pianoteacherService.js`)
- Table: `pianoteacher_songs` (synced from `pianoteacher/songs/catalog.json` & `.musicxml`).
- Public: `GET /api/pianoteacher/songs`, `GET /api/pianoteacher/songs/:slug/musicxml`.
- Admin (`ensureAdmin`): `GET/POST /api/admin/pianoteacher/songs`, `PUT/DELETE /api/admin/pianoteacher/songs/:id`, `GET /api/admin/pianoteacher/songs/:id/download`, `POST /api/admin/pianoteacher/sync-local`.
- User uploads in `/pianoteacher/` stay device-only in `IndexedDB`.

### Python.io (`/python/` — `backend/services/pythonGame.js`)
- Public REST: `GET /api/python/info`.
- Socket.IO `/python` (`perMessageDeflate: false`, `pingInterval: 15000`, `pingTimeout: 30000`):
  - Lifecycle: `python:join`, `python:respawn`, `python:resume` (8s `clientToken` grace window), `python:ping` (ack), `python:leave`, `python:input` (JSON fallback) → `python:joined`, `python:kill`, `python:dead`.
  - **Binary Protocol v1:** `'i'` (4 bytes: `u16 seq`, `u8 angleByte`, `u8 flags`) & `'b'` (32-byte header with `ackSeq` + delta snakes/orbs + optional meta every 10th tick).
  - Exact physics parity required between `backend/services/pythonGame.js` and `manifest-python/src/engine/physics.ts` / `binaryProtocol.ts`.

### Genesis Worlds (`/cosmos/`), Typing Quest (`/typing/`) & Piano (`/piano/`)
- `/cosmos/`: public static SPA (`manifest-cosmos`), zero backend APIs; local progress saved in `localStorage`.
- `/typing/`: public static SPA, zero backend APIs.
- `/piano/`: public static PWA + `GET/HEAD /piano/backing-track.mp3` Range proxy in `backend/server.js`.

---

## 3. HARD RULE: Never make up notes for any song (`/piano/`, `/pianoteacher/`, and any future music feature)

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


---

## 4. Site Feature Flags, Worship Direct Bible API & Running-History Changelogs
- **Multi-Tenant / Church CMS Feature Flags (`backend/config/features.js`):** Launch this exact codebase as Manifest (`SITE_PRESET=manifest`) or Worship Direct Church CMS (`SITE_PRESET=worship-direct`) with per-feature overrides (`FEATURE_NEWS_REEL`, `FEATURE_NEWS_CHANGELOGS`, `FEATURE_PLANNER`, `FEATURE_TOOLS`, `FEATURE_BIBLE`, `FEATURE_GAMES`, `FEATURE_PIANO`, `FEATURE_MATHLAB`, `SITE_NAME`, `SITE_TAGLINE`) exposed at `GET /api/config/features`.
- **Worship Direct Bible API (`backend/routes/bible.js` & `/bible/en/`):** Public-domain KJV & ASV dataset pulled from `https://github.com/worship-direct/webpage`, served via `/api/bible/{versions,books,chapter,lookup,search}` and static `/bible/en/{kjv,asv}.{json,html}` (including iframe widget embeds).
- **Running-History Post-Form Changelog Rule (`CHANGELOG.md`):** Every source repository MUST maintain a running-history `CHANGELOG.md` in News Reel post form (`## [YYYY-MM-DD] Headline`, `- **App:**`, `- **Category:**`, `- **Accent:**`, `- **Link:**`, `- **Pinned:**`, followed by a concise announcement paragraph). Never delete previous entries — prepend new entries so Manifest's News Reel pulls announcements automatically via `backend/services/changelogService.js`.
