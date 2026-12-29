/* The app's own files are kept on the phone so it opens without a connection. The version is stamped by stamp.mjs. */
const V = 'workout-b51f25d7271b';
const FILES = ['/', '/style.css', '/app.js', '/logic.js', '/store.js', '/manifest.webmanifest', '/fonts/vazirmatn.woff2', '/fonts/lalezar.woff2', '/img/back.webp', '/img/front.webp', '/icons/192.png', '/icons/180.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('workout-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  e.respondWith(caches.open(V).then(async c => await c.match(e.request.mode === 'navigate' ? '/' : e.request, { ignoreSearch: true }) || fetch(e.request)));
});
