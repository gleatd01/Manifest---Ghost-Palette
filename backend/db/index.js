import pg from 'pg';
const { Pool } = pg;
import dotenv from 'dotenv';
import { seedPianoTeacherSongs } from '../services/pianoteacherService.js';
dotenv.config();

export const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    user: process.env.POSTGRES_USER,
    host: process.env.POSTGRES_HOST,
    database: process.env.POSTGRES_DB,
    password: process.env.POSTGRES_PASSWORD,
    port: process.env.POSTGRES_PORT || 5432,
});

let isPgConnected = false;
const allowInMemoryFallback = process.env.ENABLE_IN_MEMORY_DB === 'true' && process.env.NODE_ENV !== 'production';
const inMemoryDb = {
    tasks: [
        {
            id: 1,
            user_id: 1,
            title: 'Sample Study Lecture',
            description: '# Physics Lecture Notes\n\nQuantum mechanics basics.',
            completed: false,
            due_date: null,
            pdf_url: null,
            audio_url: null,
            transcription: 'Welcome to physics lecture 101.',
            handwriting_data: '[]',
            slide_tracking: '[]'
        }
    ],
    users: [{ id: 1, username: 'jules', email: 'jules@example.com', plan_type: 'free' }],
    topics: [],
    taorpg_saves: new Map(),
    taorpg_arena_battles: [],
    taorpg_world_bosses: [],
    taorpg_world_boss_hits: [],
    pianoteacher_songs: [],
    woodsman_characters: new Map(),
    woodsman_duels: [],
    woodsman_chat: [],
    news_posts: []
};

const originalQuery = pool.query.bind(pool);
pool.query = async (text, params) => {
    try {
        if (isPgConnected) {
            return await originalQuery(text, params);
        }
        const res = await originalQuery(text, params);
        isPgConnected = true;
        return res;
    } catch (err) {
        if (!allowInMemoryFallback) {
            throw err;
        }
        const queryText = (typeof text === 'string' ? text : (text && text.text) || '').toLowerCase();
        if (queryText.includes('select * from tasks')) {
            const userId = params?.[0];
            return { rows: inMemoryDb.tasks.filter(task => task.user_id == userId) };
        }
        if (queryText.includes('insert into tasks')) {
            const newTask = {
                id: inMemoryDb.tasks.length + 1,
                user_id: params[0] || 1,
                title: params[1] || 'Untitled Task',
                due_date: params[2] || null,
                topic_id: params[3] || null,
                parent_id: params[4] || null,
                completed: false,
                created_at: new Date()
            };
            inMemoryDb.tasks.push(newTask);
            return { rows: [newTask] };
        }
        if (queryText.includes('update tasks set')) {
            const userId = params[params.length - 1];
            const id = params[params.length - 2];
            const taskIndex = inMemoryDb.tasks.findIndex(t => t.id == id && t.user_id == userId);
            if (taskIndex !== -1) {
                inMemoryDb.tasks[taskIndex] = {
                    ...inMemoryDb.tasks[taskIndex],
                    title: params[0],
                    description: params[1],
                    completed: params[2],
                    due_date: params[3],
                    pdf_url: params[4],
                    audio_url: params[5],
                    transcription: params[6],
                    drive_pdf_id: params[7],
                    drive_audio_id: params[8],
                    slide_tracking: params[9],
                    predecessors: params[10],
                    assignees: params[11],
                    reminder_time: params[12],
                    reminder_frequency: params[13],
                    topic_id: params[14],
                    parent_id: params[15],
                    handwriting_data: params[16]
                };
            }
            return { rows: [inMemoryDb.tasks[taskIndex] || {}] };
        }
        if (queryText.includes('delete from tasks')) {
            const id = params[0];
            const userId = params[1];
            inMemoryDb.tasks = inMemoryDb.tasks.filter(t => !(t.id == id && t.user_id == userId));
            return { rows: [] };
        }
        if (queryText.includes('from taorpg_saves') && queryText.includes('join users')) {
            const joinRow = (row) => {
                const u = inMemoryDb.users.find((usr) => String(usr.id) === String(row.user_id)) || {
                    id: row.user_id,
                    username: `Player${row.user_id}`,
                    email: null
                };
                return { ...row, username: u.username, email: u.email };
            };
            let rows = Array.from(inMemoryDb.taorpg_saves.values()).map(joinRow);
            if (queryText.includes('where s.user_id = $1')) {
                rows = rows.filter((r) => String(r.user_id) === String(params?.[0]));
            } else if (queryText.includes('where s.user_id != $1')) {
                rows = rows.filter((r) => String(r.user_id) !== String(params?.[0]));
                const refPower = Number(params?.[1]) || 0;
                rows.sort((a, b) => Math.abs(a.combat_power - refPower) - Math.abs(b.combat_power - refPower));
                rows = rows.slice(0, 8);
            } else {
                rows.sort((a, b) => (b.arena_rating - a.arena_rating) || (b.combat_power - a.combat_power));
                rows = rows.slice(0, 25);
            }
            return { rows };
        }
        if (queryText.includes('update taorpg_saves set arena_rating')) {
            const userId = String(params?.[3]);
            const existing = inMemoryDb.taorpg_saves.get(userId);
            if (existing) {
                existing.arena_rating = Number(params?.[0]) || 1000;
                existing.arena_wins = Number(params?.[1]) || 0;
                existing.arena_losses = Number(params?.[2]) || 0;
                existing.updated_at = new Date().toISOString();
            }
            return { rows: existing ? [existing] : [] };
        }
        if (queryText.includes('insert into taorpg_arena_battles')) {
            const battle = {
                id: inMemoryDb.taorpg_arena_battles.length + 1,
                attacker_user_id: params?.[0],
                attacker_name: params?.[1],
                defender_user_id: params?.[2] ?? null,
                defender_name: params?.[3],
                defender_is_npc: Boolean(params?.[4]),
                attacker_power: Number(params?.[5]) || 0,
                defender_power: Number(params?.[6]) || 0,
                attacker_won: Boolean(params?.[7]),
                rating_delta: Number(params?.[8]) || 0,
                summary: params?.[9] || '',
                created_at: new Date().toISOString()
            };
            inMemoryDb.taorpg_arena_battles.unshift(battle);
            return { rows: [{ id: battle.id, created_at: battle.created_at }] };
        }
        if (queryText.includes('from taorpg_world_bosses')) {
            let rows = [...inMemoryDb.taorpg_world_bosses];
            if (queryText.includes('defeated = false')) {
                rows = rows.filter((b) => !b.defeated).sort((a, b) => b.tier - a.tier).slice(0, 1);
            } else if (queryText.includes('count(*)')) {
                const count = rows.filter((b) => b.defeated).length;
                return { rows: [{ count, max_tier: rows.reduce((m, b) => Math.max(m, b.tier), 0) }] };
            }
            return { rows };
        }
        if (queryText.includes('insert into taorpg_world_bosses')) {
            const boss = {
                id: inMemoryDb.taorpg_world_bosses.length + 1,
                tier: Number(params?.[0]) || 1,
                name: params?.[1] || 'Ashen Leviathan',
                element: params?.[2] || 'fire',
                max_hp: Number(params?.[3]) || 25000,
                current_hp: Number(params?.[4] ?? params?.[3]) || 25000,
                defeated: false,
                spawned_at: new Date().toISOString(),
                defeated_at: null
            };
            inMemoryDb.taorpg_world_bosses.push(boss);
            return { rows: [boss] };
        }
        if (queryText.includes('update taorpg_world_bosses')) {
            const id = params?.[2];
            const boss = inMemoryDb.taorpg_world_bosses.find((b) => String(b.id) === String(id));
            if (boss) {
                boss.current_hp = Math.max(0, Number(params?.[0]) || 0);
                boss.defeated = Boolean(params?.[1]);
                if (boss.defeated) boss.defeated_at = new Date().toISOString();
            }
            return { rows: boss ? [boss] : [] };
        }
        if (queryText.includes('insert into taorpg_world_boss_hits')) {
            const bossId = params?.[0];
            const userId = params?.[1];
            const username = params?.[2];
            const dmg = Number(params?.[3]) || 0;
            let hit = inMemoryDb.taorpg_world_boss_hits.find(
                (h) => String(h.boss_id) === String(bossId) && String(h.user_id) === String(userId)
            );
            if (hit) {
                hit.total_damage += dmg;
                hit.hits += 1;
                hit.username = username;
            } else {
                hit = {
                    id: inMemoryDb.taorpg_world_boss_hits.length + 1,
                    boss_id: bossId,
                    user_id: userId,
                    username,
                    total_damage: dmg,
                    hits: 1
                };
                inMemoryDb.taorpg_world_boss_hits.push(hit);
            }
            return { rows: [hit] };
        }
        if (queryText.includes('from taorpg_world_boss_hits')) {
            const bossId = String(params?.[0]);
            const rows = inMemoryDb.taorpg_world_boss_hits
                .filter((h) => String(h.boss_id) === bossId)
                .sort((a, b) => b.total_damage - a.total_damage);
            if (queryText.includes('and user_id = $2')) {
                return { rows: rows.filter((h) => String(h.user_id) === String(params?.[1])) };
            }
            return { rows: rows.slice(0, 10) };
        }
        if (queryText.includes('from taorpg_arena_battles')) {
            const userId = String(params?.[0]);
            const rows = inMemoryDb.taorpg_arena_battles
                .filter((b) => String(b.attacker_user_id) === userId || String(b.defender_user_id) === userId)
                .slice(0, 15);
            return { rows };
        }
        if (queryText.includes('update woodsman_characters set enhancement_points')) {
            const uid = String(params?.[4]);
            const row = inMemoryDb.woodsman_characters.get(uid);
            if (row) {
                row.enhancement_points = Number(params?.[0]) || 0;
                row.pvp_wins = Number(params?.[1]) || 0;
                row.pvp_losses = Number(params?.[2]) || 0;
                row.pvp_rating = Number(params?.[3]) || 1000;
                row.updated_at = new Date().toISOString();
            }
            return { rows: row ? [row] : [] };
        }
        if (queryText.includes('from woodsman_characters')) {
            if (queryText.includes('where user_id = $1')) {
                const row = inMemoryDb.woodsman_characters.get(String(params?.[0]));
                return { rows: row ? [{ ...row }] : [] };
            }
            const rows = Array.from(inMemoryDb.woodsman_characters.values())
                .sort((a, b) => (b.combat_power - a.combat_power) || (b.level - a.level))
                .slice(0, 50)
                .map(r => ({ ...r }));
            return { rows };
        }
        if (queryText.includes('insert into woodsman_characters')) {
            const uid = String(params?.[0]);
            const prev = inMemoryDb.woodsman_characters.get(uid);
            const nowIso = new Date().toISOString();
            const parsedSave = typeof params?.[8] === 'string' ? JSON.parse(params[8]) : params?.[8];
            const row = {
                user_id: params?.[0],
                char_name: params?.[1] || 'Trailblazer',
                class_id: params?.[2] || 'woodsman',
                level: Number(params?.[3]) || 1,
                realm_index: Number(params?.[4]) || 0,
                combat_power: Number(params?.[5]) || 100,
                zone_id: params?.[6] || 'homestead_outpost',
                enhancement_points: Number(params?.[7]) || 0,
                pvp_wins: prev ? prev.pvp_wins : 0,
                pvp_losses: prev ? prev.pvp_losses : 0,
                pvp_rating: prev ? prev.pvp_rating : 1000,
                save_json: parsedSave,
                updated_at: nowIso
            };
            inMemoryDb.woodsman_characters.set(uid, row);
            return { rows: [{ updated_at: nowIso }] };
        }
        if (queryText.includes('insert into woodsman_duels')) {
            const duel = {
                id: inMemoryDb.woodsman_duels.length + 1,
                challenger_user_id: params?.[0],
                challenger_name: params?.[1],
                opponent_user_id: params?.[2] ?? null,
                opponent_name: params?.[3],
                challenger_power: Number(params?.[4]) || 0,
                opponent_power: Number(params?.[5]) || 0,
                challenger_won: Boolean(params?.[6]),
                enhancement_reward: Number(params?.[7]) || 0,
                rating_delta: Number(params?.[8]) || 0,
                created_at: new Date().toISOString()
            };
            inMemoryDb.woodsman_duels.unshift(duel);
            return { rows: [duel] };
        }
        if (queryText.includes('from woodsman_duels')) {
            const uid = String(params?.[0]);
            const rows = inMemoryDb.woodsman_duels
                .filter(d => String(d.challenger_user_id) === uid || String(d.opponent_user_id) === uid)
                .slice(0, 15);
            return { rows };
        }
        if (queryText.includes('insert into woodsman_chat')) {
            const msg = {
                id: inMemoryDb.woodsman_chat.length + 1,
                zone_id: params?.[0] || 'world',
                user_id: params?.[1] ?? null,
                char_name: params?.[2] || 'Player',
                message: params?.[3] || '',
                msg_type: queryText.includes("'loot'") ? 'loot' : 'chat',
                created_at: new Date().toISOString()
            };
            inMemoryDb.woodsman_chat.push(msg);
            return { rows: [msg] };
        }
        if (queryText.includes('from woodsman_chat')) {
            const zoneId = String(params?.[0] || 'world');
            const rows = inMemoryDb.woodsman_chat
                .filter(m => m.zone_id === zoneId || m.zone_id === 'world')
                .slice(-30)
                .reverse();
            return { rows };
        }
        if (queryText.includes('delete from pianoteacher_songs')) {
            const id = Number(params?.[0]);
            const idx = inMemoryDb.pianoteacher_songs.findIndex(s => Number(s.id) === id);
            if (idx === -1) return { rows: [] };
            const [removed] = inMemoryDb.pianoteacher_songs.splice(idx, 1);
            return { rows: [{ id: removed.id, slug: removed.slug, title: removed.title }] };
        }
        if (queryText.includes('from pianoteacher_songs')) {
            const sortSongs = (list) => list.slice().sort((a, b) =>
                (a.difficulty_level - b.difficulty_level) ||
                (a.difficulty_order - b.difficulty_order) ||
                (a.difficulty_score - b.difficulty_score) ||
                (a.id - b.id)
            );
            if (queryText.includes('where slug = $1')) {
                const slug = String(params?.[0] || '');
                const row = inMemoryDb.pianoteacher_songs.find(s => s.slug === slug);
                return { rows: row ? [{ ...row }] : [] };
            }
            if (queryText.includes('where id = $1')) {
                const id = Number(params?.[0]);
                const row = inMemoryDb.pianoteacher_songs.find(s => Number(s.id) === id);
                return { rows: row ? [{ ...row }] : [] };
            }
            const rows = sortSongs(inMemoryDb.pianoteacher_songs).map(({ musicxml, ...meta }) => meta);
            return { rows };
        }
        if (queryText.includes('insert into pianoteacher_songs')) {
            const slug = String(params?.[0] || '');
            const existingIdx = inMemoryDb.pianoteacher_songs.findIndex(s => s.slug === slug);
            const isDoNothing = queryText.includes('do nothing');
            const nowIso = new Date().toISOString();
            if (existingIdx !== -1 && isDoNothing) {
                return { rows: [] };
            }
            const isSeeded = queryText.includes(',true)') || queryText.includes(',true,');
            const uploadedBy = isSeeded ? null : (params?.[17] ?? null);
            const record = {
                id: existingIdx !== -1 ? inMemoryDb.pianoteacher_songs[existingIdx].id : (inMemoryDb.pianoteacher_songs.reduce((mx, s) => Math.max(mx, s.id), 0) + 1),
                slug,
                title: params?.[1] || slug,
                composer: params?.[2] || '',
                category: params?.[3] || 'Public Domain',
                source: params?.[4] || '',
                license: params?.[5] || 'Public Domain',
                difficulty_level: Number(params?.[6]) || 1,
                difficulty_order: Number(params?.[7]) || 999,
                difficulty_score: Number(params?.[8]) || 0,
                skill_focus: params?.[9] || '',
                key_signature: params?.[10] || 'C Major',
                beats_per_measure: Number(params?.[11]) || 4,
                bpm: Number(params?.[12]) || 96,
                note_count: Number(params?.[13]) || 0,
                has_left_hand: Boolean(params?.[14]),
                filename: params?.[15] || `${slug}.musicxml`,
                musicxml: params?.[16] || '',
                is_seeded: isSeeded,
                uploaded_by: uploadedBy,
                created_at: existingIdx !== -1 ? inMemoryDb.pianoteacher_songs[existingIdx].created_at : nowIso,
                updated_at: nowIso
            };
            if (existingIdx !== -1) inMemoryDb.pianoteacher_songs[existingIdx] = record;
            else inMemoryDb.pianoteacher_songs.push(record);
            const { musicxml, ...meta } = record;
            return { rows: [meta] };
        }
        if (queryText.includes('update pianoteacher_songs')) {
            const id = Number(params?.[8]);
            const row = inMemoryDb.pianoteacher_songs.find(s => Number(s.id) === id);
            if (!row) return { rows: [] };
            if (params?.[0] !== null && params?.[0] !== undefined) row.title = params[0];
            if (params?.[1] !== null && params?.[1] !== undefined) row.composer = params[1];
            if (params?.[2] !== null && params?.[2] !== undefined) row.category = params[2];
            if (params?.[3] !== null && params?.[3] !== undefined) row.source = params[3];
            if (params?.[4] !== null && params?.[4] !== undefined) row.license = params[4];
            if (params?.[5] !== null && params?.[5] !== undefined) row.skill_focus = params[5];
            if (params?.[6] !== null && params?.[6] !== undefined) row.difficulty_level = Number(params[6]);
            if (params?.[7] !== null && params?.[7] !== undefined) row.difficulty_order = Number(params[7]);
            row.updated_at = new Date().toISOString();
            const { musicxml, ...meta } = row;
            return { rows: [meta] };
        }
        if (queryText.includes('from taorpg_saves')) {
            const userId = String(params?.[0]);
            const row = inMemoryDb.taorpg_saves.get(userId);
            return { rows: row ? [row] : [] };
        }
        if (queryText.includes('insert into taorpg_saves')) {
            const userId = String(params?.[0]);
            const nowIso = new Date().toISOString();
            const parsedSave = typeof params?.[1] === 'string' ? JSON.parse(params[1]) : params?.[1];
            const prev = inMemoryDb.taorpg_saves.get(userId);
            const row = {
                user_id: params?.[0],
                save_json: parsedSave,
                save_version: Number(params?.[2]) || 4,
                level: Number(params?.[3]) || 1,
                generation: Number(params?.[4]) || 3,
                realm_index: Number(params?.[5]) || 0,
                combat_power: Number(params?.[6]) || 0,
                client_saved_at: Number(params?.[7]) || 0,
                arena_rating: prev ? prev.arena_rating : 1000,
                arena_wins: prev ? prev.arena_wins : 0,
                arena_losses: prev ? prev.arena_losses : 0,
                updated_at: nowIso
            };
            inMemoryDb.taorpg_saves.set(userId, row);
            return { rows: [{ updated_at: nowIso }] };
        }
        return { rows: [] };
    }
};

export async function initDB() {
    try {
        await pool.query(`CREATE TABLE IF NOT EXISTS users (id SERIAL PRIMARY KEY, username VARCHAR(100) UNIQUE, google_id VARCHAR(255) UNIQUE, plan_type VARCHAR(50) DEFAULT 'free', stripe_customer_id VARCHAR(255));`);
        try { await pool.query(`ALTER TABLE users ADD COLUMN email VARCHAR(255) UNIQUE`); } catch (e) {}
        try { await pool.query(`ALTER TABLE users ADD COLUMN google_access_token TEXT`); } catch (e) {}
        try { await pool.query(`ALTER TABLE users ADD COLUMN google_refresh_token TEXT`); } catch (e) {}
        try { await pool.query(`ALTER TABLE users ADD COLUMN timezone VARCHAR(100) DEFAULT 'UTC'`); } catch (e) {}
        try { await pool.query(`ALTER TABLE users ADD COLUMN drive_handwriting_model_id VARCHAR(255)`); } catch (e) {}
        try { await pool.query(`ALTER TABLE users ADD COLUMN handwriting_model_json TEXT`); } catch (e) {}

        await pool.query(`CREATE TABLE IF NOT EXISTS topics (id SERIAL PRIMARY KEY, user_id INTEGER REFERENCES users(id) ON DELETE CASCADE, name VARCHAR(255) NOT NULL, color VARCHAR(50) DEFAULT '#646cff', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);`);

        await pool.query(`CREATE TABLE IF NOT EXISTS tasks (id SERIAL PRIMARY KEY, user_id INTEGER REFERENCES users(id), title VARCHAR(255) NOT NULL, completed BOOLEAN DEFAULT false, due_date DATE, description TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);`);

        try { await pool.query(`ALTER TABLE tasks ADD COLUMN topic_id INTEGER REFERENCES topics(id) ON DELETE SET NULL`); } catch (e) {}
        try { await pool.query(`ALTER TABLE tasks ADD COLUMN pdf_url VARCHAR(1024)`); } catch (e) {}
        try { await pool.query(`ALTER TABLE tasks ADD COLUMN audio_url VARCHAR(1024)`); } catch (e) {}
        try { await pool.query(`ALTER TABLE tasks ADD COLUMN transcription TEXT`); } catch (e) {}
        try { await pool.query(`ALTER TABLE tasks ADD COLUMN drive_pdf_id VARCHAR(255)`); } catch (e) {}
        try { await pool.query(`ALTER TABLE tasks ADD COLUMN drive_audio_id VARCHAR(255)`); } catch (e) {}
        try { await pool.query(`ALTER TABLE tasks ADD COLUMN slide_tracking TEXT`); } catch (e) {}
        try { await pool.query(`ALTER TABLE tasks ADD COLUMN predecessors JSONB DEFAULT '[]'`); } catch (e) {}
        try { await pool.query(`ALTER TABLE tasks ADD COLUMN assignees JSONB DEFAULT '[]'`); } catch (e) {}
        try { await pool.query(`ALTER TABLE tasks ADD COLUMN reminder_time VARCHAR(50)`); } catch (e) {}
        try { await pool.query(`ALTER TABLE tasks ADD COLUMN reminder_frequency VARCHAR(50)`); } catch (e) {}
        try { await pool.query(`ALTER TABLE tasks ADD COLUMN parent_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE`); } catch (e) {}
        try { await pool.query(`ALTER TABLE tasks ADD COLUMN handwriting_data TEXT`); } catch (e) {}

        await pool.query(`CREATE TABLE IF NOT EXISTS user_api_keys (id SERIAL PRIMARY KEY, user_id INTEGER REFERENCES users(id) ON DELETE CASCADE, key_name VARCHAR(100) NOT NULL, api_key_hash VARCHAR(64) UNIQUE NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);`);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS taorpg_saves (
                user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                save_json JSONB NOT NULL,
                save_version INTEGER NOT NULL DEFAULT 4,
                level INTEGER NOT NULL DEFAULT 1,
                generation INTEGER NOT NULL DEFAULT 3,
                realm_index INTEGER NOT NULL DEFAULT 0,
                combat_power BIGINT NOT NULL DEFAULT 0,
                client_saved_at BIGINT NOT NULL DEFAULT 0,
                arena_rating INTEGER NOT NULL DEFAULT 1000,
                arena_wins INTEGER NOT NULL DEFAULT 0,
                arena_losses INTEGER NOT NULL DEFAULT 0,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);
        try { await pool.query(`ALTER TABLE taorpg_saves ADD COLUMN arena_rating INTEGER NOT NULL DEFAULT 1000`); } catch (e) {}
        try { await pool.query(`ALTER TABLE taorpg_saves ADD COLUMN arena_wins INTEGER NOT NULL DEFAULT 0`); } catch (e) {}
        try { await pool.query(`ALTER TABLE taorpg_saves ADD COLUMN arena_losses INTEGER NOT NULL DEFAULT 0`); } catch (e) {}

        await pool.query(`
            CREATE TABLE IF NOT EXISTS taorpg_arena_battles (
                id SERIAL PRIMARY KEY,
                attacker_user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                attacker_name VARCHAR(120) NOT NULL,
                defender_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
                defender_name VARCHAR(120) NOT NULL,
                defender_is_npc BOOLEAN NOT NULL DEFAULT false,
                attacker_power BIGINT NOT NULL DEFAULT 0,
                defender_power BIGINT NOT NULL DEFAULT 0,
                attacker_won BOOLEAN NOT NULL,
                rating_delta INTEGER NOT NULL DEFAULT 0,
                summary TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS taorpg_world_bosses (
                id SERIAL PRIMARY KEY,
                tier INTEGER NOT NULL DEFAULT 1,
                name VARCHAR(120) NOT NULL,
                element VARCHAR(20) NOT NULL,
                max_hp BIGINT NOT NULL,
                current_hp BIGINT NOT NULL,
                defeated BOOLEAN NOT NULL DEFAULT false,
                spawned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                defeated_at TIMESTAMP
            );
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS taorpg_world_boss_hits (
                id SERIAL PRIMARY KEY,
                boss_id INTEGER REFERENCES taorpg_world_bosses(id) ON DELETE CASCADE,
                user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                username VARCHAR(120) NOT NULL,
                total_damage BIGINT NOT NULL DEFAULT 0,
                hits INTEGER NOT NULL DEFAULT 0,
                UNIQUE(boss_id, user_id)
            );
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS pianoteacher_songs (
                id SERIAL PRIMARY KEY,
                slug VARCHAR(160) UNIQUE NOT NULL,
                title VARCHAR(255) NOT NULL,
                composer VARCHAR(255) DEFAULT '',
                category VARCHAR(120) DEFAULT 'Public Domain',
                source TEXT DEFAULT '',
                license VARCHAR(120) DEFAULT 'Public Domain',
                difficulty_level INTEGER NOT NULL DEFAULT 1,
                difficulty_order INTEGER NOT NULL DEFAULT 999,
                difficulty_score INTEGER NOT NULL DEFAULT 0,
                skill_focus VARCHAR(255) DEFAULT '',
                key_signature VARCHAR(40) DEFAULT 'C Major',
                beats_per_measure INTEGER NOT NULL DEFAULT 4,
                bpm INTEGER NOT NULL DEFAULT 96,
                note_count INTEGER NOT NULL DEFAULT 0,
                has_left_hand BOOLEAN NOT NULL DEFAULT false,
                filename VARCHAR(255) NOT NULL,
                musicxml TEXT NOT NULL,
                is_seeded BOOLEAN NOT NULL DEFAULT false,
                uploaded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        try {
            const seedResult = await seedPianoTeacherSongs(pool, { overwrite: false });
            if (seedResult.inserted > 0) {
                console.log(`Seeded ${seedResult.inserted}/${seedResult.totalLocal} PianoTeacher MusicXML songs.`);
            }
        } catch (seedErr) {
            console.warn('PianoTeacher seed warning:', seedErr.message);
        }

        await pool.query(`
            CREATE TABLE IF NOT EXISTS woodsman_characters (
                user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                char_name VARCHAR(80) NOT NULL,
                class_id VARCHAR(32) NOT NULL DEFAULT 'woodsman',
                level INTEGER NOT NULL DEFAULT 1,
                realm_index INTEGER NOT NULL DEFAULT 0,
                combat_power INTEGER NOT NULL DEFAULT 100,
                zone_id VARCHAR(64) NOT NULL DEFAULT 'homestead_outpost',
                enhancement_points INTEGER NOT NULL DEFAULT 0,
                pvp_wins INTEGER NOT NULL DEFAULT 0,
                pvp_losses INTEGER NOT NULL DEFAULT 0,
                pvp_rating INTEGER NOT NULL DEFAULT 1000,
                save_json JSONB NOT NULL,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS woodsman_duels (
                id SERIAL PRIMARY KEY,
                challenger_user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                challenger_name VARCHAR(80) NOT NULL,
                opponent_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
                opponent_name VARCHAR(80) NOT NULL,
                challenger_power INTEGER NOT NULL DEFAULT 0,
                opponent_power INTEGER NOT NULL DEFAULT 0,
                challenger_won BOOLEAN NOT NULL,
                enhancement_reward INTEGER NOT NULL DEFAULT 0,
                rating_delta INTEGER NOT NULL DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS woodsman_chat (
                id SERIAL PRIMARY KEY,
                zone_id VARCHAR(64) NOT NULL DEFAULT 'world',
                user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
                char_name VARCHAR(80) NOT NULL,
                message TEXT NOT NULL,
                msg_type VARCHAR(24) NOT NULL DEFAULT 'chat',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS news_posts (
                id SERIAL PRIMARY KEY,
                title VARCHAR(200) NOT NULL,
                summary TEXT NOT NULL,
                category VARCHAR(48) NOT NULL DEFAULT 'Announcement',
                accent_color VARCHAR(24) NOT NULL DEFAULT '#38bdf8',
                image_url TEXT,
                link_url TEXT,
                link_label VARCHAR(80),
                pinned BOOLEAN NOT NULL DEFAULT false,
                author_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
                author_name VARCHAR(120) NOT NULL DEFAULT 'Manifest Admin',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        try {
            const countRes = await pool.query('SELECT COUNT(*)::int AS cnt FROM news_posts');
            if ((countRes.rows[0]?.cnt ?? 0) === 0) {
                await pool.query(
                    `INSERT INTO news_posts (title, summary, category, accent_color, link_url, link_label, pinned, author_name)
                     VALUES
                     ($1, $2, 'Announcement', '#38bdf8', '/planner/', 'Open Manifest Planner →', true, 'Manifest Admin'),
                     ($3, $4, 'Game Drop', '#facc15', '/cosmos/', 'Launch Genesis Worlds →', true, 'Manifest Admin'),
                     ($5, $6, 'Update', '#34d399', '/python/', 'Play Python.io →', false, 'Manifest Admin')`,
                    [
                        'Welcome to the Manifest News Reel & Dedicated Planner App',
                        'Your Task List, Schedule Calendar, Agenda, Gantt chart, and Study Mode now live in their own focused Manifest Planner app (/planner/). Admins can publish announcements, release notes, and featured cards directly to this main News Reel.',
                        'New Cosmic Game: Genesis Worlds Is Live!',
                        'Speak the universe into existence from the primordial void, pull stardust into your gravity well, slingshot comets with real collision physics to shatter collectible debris, and claim rival worlds across endless sectors.',
                        'Faster Multi-Repo Releases & Offline Python.io Arena',
                        'Every Manifest app and game now runs on its own lean repository and assembles cleanly before deployment, with lag-free binary networking and offline solo mode in Python.io.'
                    ]
                );
            }
        } catch (newsSeedErr) {
            console.warn('News reel seed warning:', newsSeedErr.message);
        }

        console.log("Database initialized.");
    } catch (err) { console.error("DB Error:", err); }
}
