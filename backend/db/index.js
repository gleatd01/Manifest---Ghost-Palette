import pg from 'pg';
const { Pool } = pg;
import dotenv from 'dotenv';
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
    taorpg_arena_battles: []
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
        if (queryText.includes('from taorpg_arena_battles')) {
            const userId = String(params?.[0]);
            const rows = inMemoryDb.taorpg_arena_battles
                .filter((b) => String(b.attacker_user_id) === userId || String(b.defender_user_id) === userId)
                .slice(0, 15);
            return { rows };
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

        console.log("Database initialized.");
    } catch (err) { console.error("DB Error:", err); }
}
