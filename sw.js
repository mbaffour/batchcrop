// BatchCrop service worker — precache the app shell so it works fully offline,
// including ZIP export (JSZip is vendored locally, not loaded from a CDN).
const CACHE = 'batchcrop-v1';

// Same-origin assets required for the app to run offline.
const PRECACHE = [
  './',
  './index.html',
  './lib/jszip.min.js',
  './manifest.webmanifest',
  './icon.svg',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Cache-first for GET requests; fall back to network and cache successful responses.
// The Google Fonts stylesheet (cross-origin) is cached opportunistically so a second
// offline load still gets the font, but a first-run CDN outage never breaks the app.
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  event.respondWith(
    caches.match(req).then(cached => {
      if (cached) return cached;
      return fetch(req).then(res => {
        if (res && res.ok && (res.type === 'basic' || res.type === 'cors')) {
          const copy = res.clone();
          caches.open(CACHE).then(cache => cache.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => cached);
    })
  );
});
