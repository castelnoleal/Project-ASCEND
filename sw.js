/* Metanoia service worker: offline app shell, refreshed in the background when online,
   plus best-effort reminders from the schedule the app saves (see src/47-notify.js). */
const CACHE = 'metanoia-shell-v6-1';
const KEEP = [CACHE, 'ascend-notify'];
const CORE = ['./', './index.html', './manifest.webmanifest', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => !KEEP.includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.includes('/admin/')) return; // the admin app is separate and always loads fresh, never the game in its place
  e.respondWith(caches.open(CACHE).then(async cache => {
    const cached = await cache.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' ? await cache.match('./index.html') : undefined);
    const network = fetch(req).then(res => { if (res && res.ok) cache.put(req, res.clone()); return res; }).catch(() => cached);
    return cached || network;
  }));
});
// Tapping a notification opens Metanoia on the right screen.
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '#home', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if ('focus' in c) { c.navigate && c.navigate(url); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
// Chrome on Android may wake an installed app now and then; show anything due from the saved schedule.
async function showDue() {
  const c = await caches.open('ascend-notify'), res = await c.match('schedule.json'); if (!res) return;
  const data = await res.json(), now = Date.now(), sent = data.sent || {};
  const open = await self.clients.matchAll({ type: 'window' }); if (open.length) return; // the open app handles it
  for (const n of data.list || []) if (n.at <= now && n.at > now - 3600e3 && !sent[n.key]) {
    sent[n.key] = now;
    await self.registration.showNotification(n.title, { body: n.body, tag: n.tag, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { url: n.url } });
  }
  data.sent = sent; await c.put('schedule.json', new Response(JSON.stringify(data), { headers: { 'content-type': 'application/json' } }));
}
self.addEventListener('periodicsync', e => { if (e.tag === 'ascend-reminders') e.waitUntil(showDue()); });
self.addEventListener('message', e => { if (e.data === 'ascend-check') e.waitUntil(showDue()); });
