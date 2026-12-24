const CACHE_NAME = 'python-io-pwa-v1';
const CORE_PRECACHE = [
  './',
  './index.html',
  './manifest.json',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png'
];

async function precacheAppAndBundles() {
  const cache = await caches.open(CACHE_NAME);
  await Promise.allSettled(CORE_PRECACHE.map((u) => cache.add(u)));
  try {
    const res = await fetch('./index.html', { cache: 'no-store' });
    if (res && res.ok) {
      await cache.put('./index.html', res.clone());
      const html = await res.text();
      const assetUrls = new Set();
      const re = /\/python\/assets\/[^"'()\s>]+\.(?:js|css|svg|png|woff2?)/g;
      let match;
      while ((match = re.exec(html)) !== null) {
        assetUrls.add(match[0]);
      }
      await Promise.allSettled(Array.from(assetUrls).map((u) => cache.add(u)));
    }
  } catch (e) {
    // Offline during install: rely on existing precache entries
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    precacheAppAndBundles()
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith('python-io-pwa-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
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
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/auth/') || url.pathname.startsWith('/socket.io/')) return;
  if (!url.pathname.startsWith('/python/')) return;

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
