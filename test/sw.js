/*
 * Service Worker: macht die App offline-fähig und spielt Updates ein.
 * UPDATE VERÖFFENTLICHEN: Dateien ändern, hier VERSION erhöhen, alles hochladen.
 */
const VERSION = '2.8.1';
// Testversion im Ordner /test/ hat einen eigenen Offline-Speicher
const TEST = /\/test\//.test(self.location.pathname);
const PREFIX = TEST ? 'spidertest-' : 'spider-';
const CACHE = PREFIX + VERSION;
const ASSETS = [
  './', 'index.html', 'style.css', 'spider-core.js', 'deals.js', 'fx.js', 'fritzi.js', 'garden.js', 'app.js',
  'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(ASSETS.map(url => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => (k.startsWith(PREFIX) || (!TEST && k.startsWith('solitaer-'))) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (!TEST && new URL(req.url).pathname.startsWith(new URL('test/', self.registration.scope).pathname)) return; // Testversion nicht bedienen
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    if (req.mode === 'navigate') { const page = await cache.match('index.html'); if (page) return page; }
    return fetch(req);
  })());
});

self.addEventListener('message', event => {
  if (event.data === 'version' && event.ports[0]) event.ports[0].postMessage(VERSION);
});
