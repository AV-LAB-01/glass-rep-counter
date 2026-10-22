const CACHE_NAME = 'glass-rep-counter-v3-' + self.registration.scope;
const ASSETS = ['./', './index.html', './demo.html', './app.js', './styles.css', './manifest.json', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // Other apps share this origin; leave their caches alone.
  e.waitUntil(self.clients.claim());
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(CACHE_NAME).then(async cache => {
    const cached = await cache.match(e.request);
    if (cached) return cached;
    return fetch(e.request);
  }));
});
