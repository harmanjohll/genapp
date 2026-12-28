/* Beatty for Parents: keeps the last guide readable with no signal. */
const CACHE = 'bps-1.31';
const SHELL = ['./', 'index.html', 'app.css', 'motion.js', 'walk.js', 'app.js', 'stories.js', 'clips.js', 'places.js', 'tunein.js', 'learn.js', 'widgets.js', 'assets/footer-band.jpg', 'assets/crest.png', 'assets/pg.png', 'assets/singpass.png', 'assets/nexus.svg', 'assets/nexus-mark.svg', 'manifest.webmanifest', 'icons/icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('studio.html')) return;
  if (u.pathname.includes('/api/')) {
    if (u.pathname.endsWith('.php') || u.searchParams.get('r') !== 'state') return;                       // everything else always goes to the server
    e.respondWith(fetch(e.request).then(r => { if (r.ok) caches.open(CACHE).then(c => c.put('api-state' + (u.searchParams.get('y') || ''), r.clone())); return r.clone(); }).catch(() => caches.match('api-state' + (u.searchParams.get('y') || ''))));
    return;
  }
  if (u.pathname.includes('/media/films/')) return;                                                       // films stream straight from the site
  // The newest page first. The saved copy is for no signal, or when the site takes longer than four seconds.
  const saved = () => caches.match(e.request, { ignoreSearch: true });
  const net = fetch(e.request, ...(e.request.mode === 'navigate' ? [] : [{ cache: 'no-cache' }])).then(r => { if (r.status === 200) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; });
  e.respondWith(Promise.race([net, new Promise((_, no) => setTimeout(no, 4000))]).catch(() => saved().then(hit => hit || net)));
});

/* A nudge arrives with nothing in it. The device asks the school's server what is new, and shows that. */
self.addEventListener('push', e => e.waitUntil((async () => {
  let title = "Beatty for Parents", body = 'There is something new from the school.', tag = 'bps';
  try { const j = await (await fetch('api/?r=state', { cache: 'no-store' })).json(), u = (j.updates || [])[0]; if (u) { title = u.title; body = (u.body || [])[0] || body; tag = u.id; } } catch {}
  await self.registration.showNotification(title, { body: body.slice(0, 180), tag, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { url: './#letters' } });
})()));
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil((async () => {
  const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }), url = new URL(e.notification.data.url, self.registration.scope).href;
  for (const c of all) if (c.url.startsWith(self.registration.scope)) { await c.navigate(url).catch(() => {}); return c.focus(); }
  return self.clients.openWindow(url);
})()); });
