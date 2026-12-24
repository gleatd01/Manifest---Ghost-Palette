/**
 * Site & Feature Flag Configuration
 *
 * Allows launching the exact same codebase as either:
 *   - SITE_PRESET=manifest        (default — News Reel, Planner, Tools/Bible, Games, Piano, Math Lab)
 *   - SITE_PRESET=worship-direct  (Church CMS — Announcements/News Reel, Service Planner, Bible & Tools, Piano; Games off by default)
 *
 * Every individual feature can also be overridden with FEATURE_<NAME>=true|false.
 */

function parseBoolEnv(key, fallback) {
    const raw = process.env[key];
    if (raw === undefined || raw === null || raw === '') return fallback;
    const norm = String(raw).trim().toLowerCase();
    if (['1', 'true', 'yes', 'on'].includes(norm)) return true;
    if (['0', 'false', 'no', 'off'].includes(norm)) return false;
    return fallback;
}

const PRESETS = {
    manifest: {
        siteName: 'Manifest',
        siteTagline: 'News Reel, Planner, Tools & Games',
        features: {
            newsReel: true,
            newsChangelogs: true,
            planner: true,
            tools: true,
            bible: true,
            games: true,
            piano: true,
            mathLab: true
        }
    },
    'worship-direct': {
        siteName: 'Worship Direct',
        siteTagline: 'Church CMS, Announcements, Service Planner & Scripture',
        features: {
            newsReel: true,
            newsChangelogs: false,
            planner: true,
            tools: true,
            bible: true,
            games: false,
            piano: true,
            mathLab: false
        }
    }
};

export function getSiteConfig() {
    const rawPreset = (process.env.SITE_PRESET || 'manifest').trim().toLowerCase();
    const presetKey = PRESETS[rawPreset] ? rawPreset : 'manifest';
    const base = PRESETS[presetKey];

    return {
        preset: presetKey,
        siteName: (process.env.SITE_NAME || '').trim() || base.siteName,
        siteTagline: (process.env.SITE_TAGLINE || '').trim() || base.siteTagline,
        features: {
            newsReel: parseBoolEnv('FEATURE_NEWS_REEL', base.features.newsReel),
            newsChangelogs: parseBoolEnv('FEATURE_NEWS_CHANGELOGS', base.features.newsChangelogs),
            planner: parseBoolEnv('FEATURE_PLANNER', base.features.planner),
            tools: parseBoolEnv('FEATURE_TOOLS', base.features.tools),
            bible: parseBoolEnv('FEATURE_BIBLE', base.features.bible),
            games: parseBoolEnv('FEATURE_GAMES', base.features.games),
            piano: parseBoolEnv('FEATURE_PIANO', base.features.piano),
            mathLab: parseBoolEnv('FEATURE_MATHLAB', base.features.mathLab)
        }
    };
}
