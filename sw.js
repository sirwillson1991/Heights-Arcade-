// Heights Arcade service worker: lets the arcade install like an app and open offline.
// Always tries the network first so new games and fixes show up right away; falls back to the saved copy.
// Scoreboard calls (Supabase) are never cached.
const CACHE = 'heights-arcade-v1';
const CORE = ['./', 'index.html', 'lobby.js', 'config.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
  'games/basketball.js', 'games/bowling.js', 'games/space.js', 'games/balloons.js', 'games/coffee.js', 'games/dragon.js', 'games/summit.js', 'games/lantern.js', 'games/skykeys.js', 'games/archery.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.pathname.includes('/rest/v1/') || url.hostname.endsWith('supabase.co')) return;
  const same = url.origin === location.origin;
  const extLib = /fonts\.(googleapis|gstatic)\.com$|cdnjs\.cloudflare\.com$/.test(url.hostname);
  if (!same && !extLib) return;
  e.respondWith(fetch(req).then(res => {
    if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: same }).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
