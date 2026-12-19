const CACHE_NAME = 'piano-trainer-pwa-v2';
const PRECACHE_URLS = [
    './',
    './index.html',
    './style.css',
    './app.js',
    './song-data.js',
    './audio-engine.js',
    './backing-track.js',
    './church-sync.js',
    './version-switcher.js',
    './manifest.json',
    './icon-180.png',
    './icon-192.png',
    './icon-512.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(PRECACHE_URLS))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(
                keys
                    .filter((key) => key.startsWith('piano-trainer-pwa-') && key !== CACHE_NAME)
                    .map((key) => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
});

function fetchWithTimeout(request, timeoutMs = 2500) {
    if (typeof AbortController === 'undefined') {
        return fetch(request);
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    return fetch(request, { signal: controller.signal })
        .finally(() => clearTimeout(timer));
}

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    let url;
    try {
        url = new URL(req.url);
    } catch (e) {
        return;
    }

    if (url.origin !== self.location.origin) return;
    if (!url.pathname.startsWith('/piano/')) return;
    if (url.pathname.startsWith('/piano/versions/')) return;
    if (url.pathname === '/piano/backing-track.mp3') return;

    // Network-first with short timeout so home Wi-Fi gets updates and Airplane Mode / church boots instantly
    event.respondWith(
        fetchWithTimeout(req, 2500)
            .then((response) => {
                if (response && response.status === 200 && response.type === 'basic') {
                    const copy = response.clone();
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(req, copy).catch(() => {});
                    });
                }
                return response;
            })
            .catch(async () => {
                const cached = await caches.match(req, { ignoreSearch: true });
                if (cached) return cached;
                if (req.mode === 'navigate') {
                    return (
                        (await caches.match('./index.html')) ||
                        (await caches.match('./'))
                    );
                }
                return Response.error();
            })
    );
});
