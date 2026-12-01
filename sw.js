// Network-first with cache fallback: always fresh while developing or online,
// fully usable offline. Bump CACHE on release to drop old entries.
const CACHE = 'checksix-v0.9.0';
const SHELL = [
  './', './manifest.webmanifest', './css/app.css',
  './js/app.js', './js/store.js', './js/logic.js', './js/ui.js', './js/savecard.js', './js/icons.js',
  './js/views/header.js', './js/views/ops.js', './js/views/locker.js',
  './js/views/vault.js', './js/views/sheets.js', './js/views/onboarding.js', './js/views/earn.js', './js/views/runbtn.js',
  './data/game-data.json',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(async () => {
        const hit = await caches.match(req, { ignoreSearch: true });
        if (hit) return hit;
        if (req.mode === 'navigate') return caches.match('./'); // the host redirects /index.html to /
        return Response.error();
      }),
  );
});
