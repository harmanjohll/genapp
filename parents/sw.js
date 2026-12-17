/* Beatty Parents' Space: keeps the last guide readable with no signal. */
const CACHE = 'bps-0.4';
const SHELL = ['./', 'index.html', 'app.css', 'app.js', 'assets/footer-band.jpg', 'manifest.webmanifest', 'icons/icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('studio.html')) return;
  if (u.pathname.includes('/api/')) {
    if (u.searchParams.get('r') !== 'state') return;                       // everything else always goes to the server
    e.respondWith(fetch(e.request).then(r => { if (r.ok) caches.open(CACHE).then(c => c.put('api-state', r.clone())); return r.clone(); }).catch(() => caches.match('api-state')));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => {
    const net = fetch(e.request).then(r => { if (r.ok) caches.open(CACHE).then(c => c.put(e.request, r.clone())); return r.clone(); }).catch(() => hit);
    return hit || net;
  }));
});
