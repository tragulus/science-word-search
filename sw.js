// Offline support: serve from the cache at once, refresh it in the background.
const CACHE = 'science-words-v22';
const FILES = ['./', 'index.html', 'css/style.css', 'js/engine.js', 'js/strings.js', 'js/songs.js', 'js/sound.js', 'js/app.js', 'data/terms.en.js', 'data/terms.id.js',
  'manifest.webmanifest', 'assets/icon-192.png', 'assets/background.webp', 'assets/owl-search.webp', 'assets/owl-trophy.webp', 'assets/owl-idea.webp', 'assets/owl-happy.webp',
  ...['medicine', 'biology', 'chemistry', 'physics', 'astronomy', 'psychology'].map(n => `assets/${n}.webp`)];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('science-words-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(e.request, {ignoreSearch: e.request.mode === 'navigate'});
    const fresh = fetch(e.request).then(res => {
      if (res.ok) cache.put(e.request, res.clone());
      return res;
    });
    if (!hit) return fresh;
    e.waitUntil(fresh.catch(() => {}));
    return hit;
  }));
});
