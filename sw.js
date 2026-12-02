// App shell: network-first with cache fallback, so code is always fresh online and works offline.
// Game data: stale-while-revalidate from its own cache (kept across releases): launches get the
// saved copy instantly and a newer one is fetched in the background for next time.
// Bump CACHE on release to drop old shell entries.
const CACHE = 'checksix-v1.0.1'; // keep in sync with js/version.js
const DATA_CACHE = 'checksix-data';
const DATA_PATH = '/data/game-data.json';
const SHELL = [
  './', './manifest.webmanifest', './css/app.css',
  './js/app.js', './js/store.js', './js/version.js', './js/telemetry.js', './js/account.js', './js/passkey.js', './js/logic.js', './js/ui.js', './js/savecard.js', './js/icons.js',
  './js/views/header.js', './js/views/ops.js', './js/views/locker.js',
  './js/views/vault.js', './js/views/sheets.js', './js/views/onboarding.js', './js/views/earn.js', './js/views/runbtn.js',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(Promise.all([
    caches.open(CACHE).then((c) => c.addAll(SHELL)),
    // Seed the data cache only if it's empty; an existing copy is refreshed on next use.
    caches.open(DATA_CACHE).then(async (c) => (await c.match(DATA_PATH)) || c.add(DATA_PATH)),
  ]).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== DATA_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  // API calls (account, board sync, stats) always go to the network and are never cached.
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/') || url.pathname.startsWith('/admin')) return;
  if (url.pathname === DATA_PATH) return e.respondWith(gameData(e));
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

// Stale-while-revalidate for the game data. The background refresh revalidates with the server
// (ETag), so an unchanged file costs a bodyless 304.
async function gameData(e) {
  const cache = await caches.open(DATA_CACHE);
  const saved = await cache.match(DATA_PATH);
  const refresh = fetch(DATA_PATH, { cache: 'no-cache' })
    .then((res) => { if (res.ok) return cache.put(DATA_PATH, res.clone()).then(() => res); return res; })
    .catch(() => null);
  if (saved) {
    e.waitUntil(refresh);
    return saved;
  }
  return (await refresh) || Response.error();
}
