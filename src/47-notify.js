/* ===== MODULE: notify — system notifications for rituals, timed missions, daily missions and Sin attacks =====
   What works in a PWA: alerts fire while Metanoia is open or recently in the background; the service worker
   also checks a saved schedule when the browser wakes it (periodic sync, Chrome on Android, installed app only).
   Reliable alerts while the app is fully closed need the packaged Android build (native alarms) or a push server. */
const N = A.notify = {};
N.supported = () => typeof window.Notification === 'function';
N.permission = () => N.supported() ? Notification.permission : 'unsupported';
N.cfg = () => A.state.settings.notify;
// Pure planner: everything that should alert from `now` forward (and anything due within the last 15 minutes).
N.upcoming = (now = A.now()) => {
  const s = A.state, c = N.cfg(), out = [], t = now.getTime();
  if (!s.profile.onboarded) return out;
  if (c.rituals) for (const r of s.rituals.filter(x => x.enabled)) {
    const at = E.ritualNext(r); out.push({ key: 'rt:' + r.id + ':' + at.toISOString(), at: Math.max(at.getTime(), t), title: r.title, body: 'Ritual · +' + r.gain + ' ' + (A.ATTRS[r.attr] || '') + '. Tap to check in.', url: '#checkin/' + r.id, tag: 'ritual-' + r.id });
  }
  for (const ch of s.challenges.filter(x => x.status === 'active' && x.deadline && !E.isDone(x))) {
    const end = new Date(ch.deadline).getTime(), sin = ch.sin && A.SIN[ch.sin];
    if (c.timed || (c.boss && sin)) {
      if (end - 3600e3 > t - 900e3) out.push({ key: 'warn:' + ch.id, at: end - 3600e3, title: (sin ? sin.name + ' is closing in' : 'One hour left'), body: ch.title + ' · ends in 1 hour. ' + E.quote(ch.id), url: '#missions/challenges', tag: 'timed-' + ch.id });
      out.push({ key: 'end:' + ch.id, at: end - 600e3, title: '10 minutes left', body: ch.title + ' will be marked failed if it is not done.', url: '#missions/challenges', tag: 'timed-' + ch.id });
    }
    if (c.boss && sin && ch.source === 'sin') out.push({ key: 'spawn:' + ch.id, at: new Date(ch.createdAt).getTime(), title: (ch.minion || sin.name) + ' attacks', body: ch.title, url: '#missions/challenges', tag: 'sin-' + ch.id });
  }
  if (c.daily && /^\d{2}:\d{2}$/.test(c.daily)) {
    const [h, m] = c.daily.split(':').map(Number), d = new Date(now); d.setHours(h, m, 0, 0);
    const left = E.todayItems().daily.filter(x => !E.isDone(x)).length;
    if (left) out.push({ key: 'daily:' + A.today(), at: d.getTime(), title: left + ' daily mission' + (left === 1 ? '' : 's') + ' left', body: E.quote('daily'), url: '#home', tag: 'daily' });
  }
  return out.filter(x => x.at > t - 900e3).sort((a, b) => a.at - b.at);
};
N.show = async (n) => {
  const opts = { body: n.body, tag: n.tag, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { url: n.url }, renotify: true };
  try { const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (reg && reg.showNotification) return reg.showNotification(n.title, opts); } catch (e) {}
  try { new Notification(n.title, opts); } catch (e) {}
};
// Called every 30 s while the app is open, and on boot.
N.tick = () => {
  const s = A.state; if (!s || !s.profile.onboarded) return [];
  const fired = [];
  if (N.cfg().on && N.permission() === 'granted') {
    const now = A.now().getTime();
    for (const n of N.upcoming()) if (n.at <= now && !s.notifySent[n.key]) { s.notifySent[n.key] = A.iso(); fired.push(n); N.show(n); }
    const old = now - 3 * 864e5; for (const k in s.notifySent) if (new Date(s.notifySent[k]).getTime() < old) delete s.notifySent[k];
    if (fired.length) A.save();
  }
  N.saveSchedule();
  return fired;
};
// Hand the next 24 hours to the service worker, which can show them if the browser wakes it.
N.saveSchedule = () => {
  try { if (!('caches' in window) || !N.cfg().on) return; const now = A.now().getTime(), list = N.upcoming().filter(n => n.at < now + 864e5);
    caches.open('ascend-notify').then(c => c.put('schedule.json', new Response(JSON.stringify({ at: now, list }), { headers: { 'content-type': 'application/json' } }))).catch(() => {}); } catch (e) {}
};
N.enable = async () => {
  if (!N.supported()) { U.toast('This browser does not support notifications.', 'warn'); return false; }
  let p = Notification.permission; if (p === 'default') { try { p = await Notification.requestPermission(); } catch (e) { p = 'denied'; } }
  if (p !== 'granted') { U.toast('Notifications are blocked. Allow them for Metanoia in your browser or phone settings.', 'warn'); return false; }
  N.cfg().on = true; A.save();
  try { const reg = await navigator.serviceWorker.ready; if (reg.periodicSync) await reg.periodicSync.register('ascend-reminders', { minInterval: 15 * 60e3 }); } catch (e) {}
  N.saveSchedule(); return true;
};
