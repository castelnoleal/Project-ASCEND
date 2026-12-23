/* ===== MODULE: reminders after the app is closed (Metanoia v6) =====
   A web page cannot set a real alarm. What this module does, from most to least reliable:
   1. Native alarms. When Metanoia runs inside an Android wrapper that offers the bridge described in
      docs/REMINDERS.md (window.MetanoiaNative, or Capacitor's LocalNotifications plugin), every reminder for the
      next 7 days is handed to Android as an exact alarm. These ring with the app closed, the screen off and after
      a restart, like an alarm clock.
   2. Scheduled notifications (Notification Triggers) where a browser still offers them.
   3. The service worker's periodic check (installed app, Chrome on Android): best effort, often hours late.
   4. While the app is open or just in the background: on time (src/47-notify.js).
   Reminder texts carry a short verse. */
(() => {
const N = A.notify, DAY = 864e5;
N.native = () => {
  const w = window;
  if (w.MetanoiaNative && typeof w.MetanoiaNative.schedule === 'function') return 'bridge';
  const cap = w.Capacitor && w.Capacitor.Plugins && w.Capacitor.Plugins.LocalNotifications; if (cap && typeof cap.schedule === 'function') return 'capacitor';
  return '';
};
N.triggers = () => typeof window.TimestampTrigger === 'function' && typeof Notification === 'function' && 'showTrigger' in Notification.prototype;
N.mode = () => N.native() ? 'alarm' : N.triggers() ? 'scheduled' : 'open';

// Every reminder for the next `days` days. Rituals and the daily reminder repeat each day; timed missions once.
N.plan = (days = 7, now = A.now()) => {
  const out = [], t = now.getTime(), end = t + days * DAY, seen = new Set();
  for (const n of N.upcoming(now)) {
    const daily = /^(rt|daily):/.test(n.key);
    const base = Object.assign({}, n, { body: n.body + (n.verse === false ? '' : '\n' + U.verse(n.key.startsWith('daily') ? 'dawn' : n.key.startsWith('rt') ? 'health' : 'sin')) });
    for (let at = n.at, k = 0; at < end && k < days; at += DAY, k++) {
      const key = daily ? n.key.split(':').slice(0, 2).join(':') + ':' + new Date(at).toISOString().slice(0, 10) : n.key;
      if (seen.has(key) || at < t - 60e3) { if (!daily) break; continue; } seen.add(key);
      out.push(Object.assign({}, base, { key, at, id: N.idOf(key) }));
      if (!daily) break;
    }
  }
  return out.sort((a, b) => a.at - b.at).slice(0, 60);
};
// Android notification ids are 31-bit integers; derive a stable one from the key.
N.idOf = key => { let h = 7; for (const c of String(key)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) % 2147483000 + 1; };

N.lastSync = '';
N.syncClosed = async () => {
  const s = A.state; if (!s || !s.profile.onboarded) return { mode: N.mode(), count: 0 };
  const list = N.cfg().on ? N.plan() : [], sig = JSON.stringify(list.map(x => [x.id, x.at, x.title]));
  if (sig === N.lastSync) return { mode: N.mode(), count: list.length, same: true };
  N.lastSync = sig; const mode = N.native();
  try {
    if (mode === 'bridge') {
      const nb = window.MetanoiaNative; if (nb.cancelAll) nb.cancelAll();
      nb.schedule(JSON.stringify(list.map(n => ({ id: n.id, at: n.at, title: n.title, body: n.body, url: n.url || '#home', exact: true, alarm: true }))));
    } else if (mode === 'capacitor') {
      const LN = window.Capacitor.Plugins.LocalNotifications;
      try { const p = await LN.checkPermissions(); if (p.display !== 'granted') await LN.requestPermissions(); } catch (e) {}
      try { const pend = await LN.getPending(); if (pend && pend.notifications && pend.notifications.length) await LN.cancel({ notifications: pend.notifications.map(x => ({ id: x.id })) }); } catch (e) {}
      if (list.length) await LN.schedule({ notifications: list.map(n => ({ id: n.id, title: n.title, body: n.body, schedule: { at: new Date(n.at), allowWhileIdle: true }, extra: { url: n.url || '#home' } })) });
    } else if (N.triggers() && N.permission() === 'granted') {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) for (const n of list) if (n.at > Date.now()) await reg.showNotification(n.title, { body: n.body, tag: 'mt-' + n.id, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { url: n.url }, showTrigger: new window.TimestampTrigger(n.at) });
    }
  } catch (e) { N.lastSync = ''; }
  return { mode: N.mode(), count: list.length };
};
const save0 = N.saveSchedule;
N.saveSchedule = () => { save0(); N.syncClosed(); };
// The native side calls this when a reminder is tapped, to open the right screen.
window.MetanoiaOpen = url => { if (typeof url === 'string' && /^#[a-z0-9/_-]*$/i.test(url)) { location.hash = url; U.render(); } };

// Settings shows, in plain words, which kind of reminder this phone gets.
N.modeText = () => ({
  alarm: 'Alarm reminders are on. They ring with Metanoia closed, the screen off and after a restart.',
  scheduled: 'Reminders are scheduled with your browser. They should arrive with Metanoia closed.',
  open: 'In a browser, reminders arrive on time only while Metanoia is open or recently used. With the app closed they can be hours late or not come at all. The Android app version can ring like an alarm.'
}[N.mode()]);
const settings0 = V.settings;
V.settings = (...a) => { const out = settings0(...a); const at = out.search(/<[^>]*>[^<]*Notifications/i); const note = `<p class="small muted mt-remind" data-mode="${N.mode()}">${esc(N.modeText())}</p>`;
  if (at < 0) return out; const close = out.indexOf('</section>', at); return close > 0 ? out.slice(0, close) + note + out.slice(close) : out; };
})();
