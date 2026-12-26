/* ===== MODULE: boot ===== */
A.state = A.load();
// Safe mode (chosen on the start-up problem screen): no intro and gentle animations, until it starts once.
A.safeMode = (() => { try { return localStorage.getItem('metanoia.safe') === '1'; } catch (e) { return false; } })();
if (A.safeMode) { A.state.settings.motion = 'reduced'; A.state.meta.prologueSeen = true; try { localStorage.removeItem('metanoia.safe'); } catch (e) {} if (FX.applyMode) FX.applyMode(); }
window.addEventListener('online', () => U.render(true));
window.addEventListener('offline', () => U.render(true));
// Another tab saved newer data: reload it rather than overwrite it.
window.addEventListener('storage', e => { if (e.key === A.KEY && e.newValue) { A.state = A.load(); U.render(true); } });
FX.ambient();
if (A.state.profile.onboarded) U.render(); else if (A.story.shouldPlay()) A.story.play(); else A.onboarding.start();
// Game clock: time limits, Sin attacks, rituals and reminders keep moving while the app is open.
setInterval(() => { if (A.story.root) return; if (!document.querySelector('.sheet')) U.tick(); else if (A.notify) A.notify.tick(); }, 30000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && A.state.profile.onboarded && !A.story.root) { U.tick(true); U.refresh(); } });
if (A.newerData) U.toast('This data was saved by a newer Metanoia version. Changes will not be saved here.', 'warn');
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').then(reg => {
    reg.addEventListener('updatefound', () => { const w = reg.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) U.toast('An update is ready. It applies next time you open Metanoia.'); }); });
  }).catch(() => {}));
}
