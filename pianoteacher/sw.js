const CACHE_NAME = 'pianoteacher-pwa-v2';
const PRECACHE_URLS = [
    './',
    './index.html',
    './style.css',
    './app.js',
    './song-store.js',
    './audio-engine.js',
    './omr-engine.js',
    './songs/catalog.json',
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
                    .filter((key) => key.startsWith('pianoteacher-pwa-') && key !== CACHE_NAME)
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
    if (!url.pathname.startsWith('/pianoteacher/') && !url.pathname.startsWith('/api/pianoteacher/')) return;

    // Network-first with short timeout so online gets fresh updates and offline/Airplane Mode boots from cache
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
