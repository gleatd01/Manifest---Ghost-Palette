import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const appRoot = path.resolve(__dirname, '../..');

const APP_SOURCES = [
    { id: 'core', name: 'Manifest Core', relPath: 'CHANGELOG.md', siblingRepo: 'manifest-core', defaultLink: '/', defaultLabel: 'Open Manifest →', defaultAccent: '#38bdf8' },
    { id: 'planner', name: 'Manifest Planner', relPath: 'planner/CHANGELOG.md', siblingRepo: 'manifest-planner', defaultLink: '/planner/', defaultLabel: 'Open Planner →', defaultAccent: '#38bdf8' },
    { id: 'cosmos', name: 'Genesis Worlds', relPath: 'cosmos/CHANGELOG.md', siblingRepo: 'manifest-cosmos', defaultLink: '/cosmos/', defaultLabel: 'Play Genesis Worlds →', defaultAccent: '#facc15' },
    { id: 'history', name: 'Liberty Quest: K–12 U.S. History', relPath: 'history/CHANGELOG.md', siblingRepo: 'manifest-history', defaultLink: '/history/', defaultLabel: 'Play Liberty Quest →', defaultAccent: '#f59e0b' },
    { id: 'math', name: 'Apex Math: K–12 Mastery Quest', relPath: 'math/CHANGELOG.md', siblingRepo: 'manifest-math', defaultLink: '/math/', defaultLabel: 'Play Apex Math →', defaultAccent: '#38bdf8' },
    { id: 'python', name: 'Python.io', relPath: 'python/CHANGELOG.md', siblingRepo: 'manifest-python', defaultLink: '/python/', defaultLabel: 'Play Python.io →', defaultAccent: '#34d399' },
    { id: 'typing', name: 'Typing Quest', relPath: 'typing/CHANGELOG.md', siblingRepo: 'manifest-typing', defaultLink: '/typing/', defaultLabel: 'Play Typing Quest →', defaultAccent: '#a78bfa' },
    { id: 'woodsman', name: 'Woodsman: Frontier Dao', relPath: 'woodsman/CHANGELOG.md', siblingRepo: 'manifest-woodsman', defaultLink: '/woodsman/', defaultLabel: 'Play Woodsman →', defaultAccent: '#fb923c' },
    { id: 'taorpg', name: 'TaoRPG', relPath: 'taorpg/CHANGELOG.md', siblingRepo: 'manifest-taorpg', defaultLink: '/taorpg/', defaultLabel: 'Play TaoRPG →', defaultAccent: '#34d399' },
    { id: 'pianoteacher', name: 'PianoTeacher Studio', relPath: 'pianoteacher/CHANGELOG.md', siblingRepo: 'manifest-pianoteacher', defaultLink: '/pianoteacher/', defaultLabel: 'Open PianoTeacher →', defaultAccent: '#38bdf8' },
    { id: 'piano', name: 'Piano Trainer', relPath: 'piano/CHANGELOG.md', siblingRepo: 'manifest-piano', defaultLink: '/piano/', defaultLabel: 'Open Piano Trainer →', defaultAccent: '#38bdf8' }
];

const VALID_CATEGORIES = new Set(['Announcement', 'Update', 'Game Drop', 'Release', 'Community', 'Tip']);

let cache = { at: 0, posts: [] };
const CACHE_TTL_MS = 15_000;

function resolveChangelogFile(source) {
    const assembledPath = path.join(appRoot, source.relPath);
    if (fs.existsSync(assembledPath)) return assembledPath;
    // Fallback to sibling repo during local development inside manifest-core
    const siblingPath = path.resolve(appRoot, '..', source.siblingRepo, 'CHANGELOG.md');
    if (fs.existsSync(siblingPath)) return siblingPath;
    return null;
}

/**
 * Parses a running-history post-form CHANGELOG.md file.
 *
 * Expected post block format:
 *   ## [YYYY-MM-DD] Post Title
 *   - **App:** App Name
 *   - **Category:** Release | Update | Game Drop | Announcement | Community | Tip
 *   - **Accent:** #38bdf8
 *   - **Link:** /path/ | Button Label
 *   - **Pinned:** false
 *
 *   Post summary paragraph(s)...
 */
export function parseChangelogMarkdown(markdown, source) {
    if (!markdown || typeof markdown !== 'string') return [];
    const lines = markdown.replace(/\r\n/g, '\n').split('\n');
    const posts = [];
    let current = null;

    const flush = () => {
        if (!current) return;
        const summary = current.bodyLines.join('\n').trim();
        if (current.title && summary) {
            const isoDate = /^\d{4}-\d{2}-\d{2}/.test(current.dateStr)
                ? new Date(`${current.dateStr.slice(0, 10)}T12:00:00Z`).toISOString()
                : new Date().toISOString();
            const slug = current.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);
            posts.push({
                id: `changelog:${source.id}:${current.dateStr}:${slug}`,
                title: current.title,
                summary,
                category: VALID_CATEGORIES.has(current.category) ? current.category : 'Release',
                accent_color: /^#[0-9a-fA-F]{6}$/.test(current.accent || '') ? current.accent : source.defaultAccent,
                image_url: current.imageUrl || null,
                link_url: current.linkUrl ?? source.defaultLink,
                link_label: current.linkLabel ?? source.defaultLabel,
                pinned: Boolean(current.pinned),
                author_name: `${current.appName || source.name} Changelog`,
                source: 'changelog',
                app_id: source.id,
                created_at: isoDate,
                updated_at: isoDate
            });
        }
        current = null;
    };

    for (const line of lines) {
        const headingMatch = line.match(/^##\s+\[([^\]]+)\]\s+(.+)$/);
        if (headingMatch) {
            flush();
            current = {
                dateStr: headingMatch[1].trim(),
                title: headingMatch[2].trim(),
                appName: source.name,
                category: 'Release',
                accent: source.defaultAccent,
                linkUrl: undefined,
                linkLabel: undefined,
                imageUrl: null,
                pinned: false,
                bodyLines: []
            };
            continue;
        }

        if (!current) continue;

        const metaMatch = line.match(/^-\s+\*\*([A-Za-z]+):\*\*\s*(.+)$/);
        if (metaMatch && current.bodyLines.length === 0) {
            const key = metaMatch[1].toLowerCase();
            const val = metaMatch[2].trim();
            if (key === 'app') current.appName = val;
            else if (key === 'category') current.category = val;
            else if (key === 'accent') current.accent = val;
            else if (key === 'pinned') current.pinned = val.toLowerCase() === 'true';
            else if (key === 'image') current.imageUrl = val;
            else if (key === 'link') {
                const [u, lbl] = val.split('|').map((s) => s.trim());
                current.linkUrl = u || null;
                current.linkLabel = lbl || source.defaultLabel;
            }
            continue;
        }

        current.bodyLines.push(line);
    }

    flush();
    return posts;
}

export function getChangelogPosts({ forceRefresh = false } = {}) {
    const now = Date.now();
    if (!forceRefresh && now - cache.at < CACHE_TTL_MS) {
        return cache.posts;
    }

    const all = [];
    for (const source of APP_SOURCES) {
        const filePath = resolveChangelogFile(source);
        if (!filePath) continue;
        try {
            const raw = fs.readFileSync(filePath, 'utf8');
            const parsed = parseChangelogMarkdown(raw, source);
            all.push(...parsed);
        } catch (err) {
            console.warn(`[changelog] Could not parse ${filePath}:`, err.message);
        }
    }

    all.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    cache = { at: now, posts: all };
    return all;
}
