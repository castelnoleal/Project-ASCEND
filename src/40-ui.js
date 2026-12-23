/* ===== MODULE: ui — icons, router, sheets, system notifications ===== */
const U = A.ui = {};
const $ = id => document.getElementById(id);
const esc = A.esc;

/* --- icon set (stroke icons, 24px grid) --- */
const P = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h12l-2 4 2 4H5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 5-6 8-6s6.5 2 8 6"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', chev: '<path d="M9 5l7 7-7 7"/>', check: '<path d="M5 12.5l4.5 4.5L19 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  wallet: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18"/><circle cx="16.5" cy="14.5" r="1"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20z"/>',
  book: '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3"/>',
  tasks: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  repeat: '<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12"/><path d="M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>',
  spark: '<path d="M12 3l6 9-6 9-6-9z"/><path d="M12 8.5l2.3 3.5L12 15.5 9.7 12z"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M3 13h18"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  users: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 20c.9-3.6 3.4-5.2 6-5.2s5.1 1.6 6 5.2"/><path d="M15.5 5.6a3 3 0 0 1 0 5.8M17.5 15.2c1.7.6 3 2 3.5 4.8"/>',
  star: '<path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M8.5 20h7M10 17h4"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>', dots: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M9 7V4h6v3M6 7l1 13h10l1-13"/>', pause: '<path d="M9 5v14M15 5v14"/>', play: '<path d="M7 5l12 7-12 7z"/>',
  swap: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>', download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  cloud: '<path d="M7 18a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 9.5a4 4 0 0 1-.5 8.5z"/>', shield: '<path d="M12 3l7 3v6c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9V6z"/>',
  brain: '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 3 3h0a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z"/><path d="M15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-3 3 2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  drop: '<path d="M12 3s6 6.6 6 11a6 6 0 0 1-12 0c0-4.4 6-11 6-11z"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/>',
  pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
  wind: '<path d="M3 9h11a3 3 0 1 0-3-3M3 15h15a3 3 0 1 1-3 3M3 12h7"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  sword: '<path d="M14.5 3H21v6.5L10 20.5 3.5 14z"/><path d="M6 17l-3 3M8 13l3 3"/>',
  crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
  chart: '<path d="M4 20V4M4 20h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-5-5-9 8.5"/>',
  flame: '<path d="M12 21c4 0 7-2.7 7-6.7 0-3.6-2.6-5.6-3.8-8.3-.7 2-1.8 3-3.2 3.5C12.4 6.8 11 4.3 8.6 3c.4 3.4-3.6 6.3-3.6 11.3C5 18.3 8 21 12 21z"/>'
};
const I = U.icon = (name, size = 20) => `<svg class="i" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || P.star}</svg>`;

/* --- router: #name/arg · Android back button works through history --- */
U.TABS = ['home', 'missions', 'modules', 'status'];
U.screens = {};
U.titles = { finance: 'Finance', health: 'Health & Fitness', learning: 'Learning', tasks: 'Tasks', habits: 'Habits', settings: 'Settings', advisor: 'System Administrator', mission: 'Main Mission', boss: 'The Seven Sins', gallery: 'Hall of Proof', rituals: 'Rituals', mind: 'Mind & Heart', insights: 'Insights', checkin: 'Check in' };
U.parse = () => { const h = (location.hash || '#home').slice(1).split('/'); return { name: h[0] || 'home', arg: h.slice(1).join('/') || '' }; };
U.go = path => { if (location.hash.slice(1) === path) U.render(); else location.hash = path; };
U.back = () => { if (history.length > 1) history.back(); else U.go('home'); };
U.current = { name: 'home', arg: '' };
U.render = (keepScroll) => {
  if (!A.state.profile.onboarded) { A.onboarding.render(); return; }
  FX.applyMode();
  if (!keepScroll) U.tick(true);
  const r = U.parse(), fn = U.screens[r.name] || U.screens.home;
  const changed = r.name !== U.current.name || r.arg !== U.current.arg, from = U.current.name;
  U.current = U.screens[r.name] ? r : { name: 'home', arg: '' };
  const isTab = U.TABS.includes(U.current.name);
  $('top').innerHTML = isTab
    ? `<div class="brand"><span class="logo">${U.logo ? U.logo(22) : 'M'}</span>Metanoia</div><div class="spacer"></div>${navigator.onLine ? '' : '<span class="net mono">OFFLINE</span>'}<button class="icon-btn" aria-label="Settings" onclick="ASC.ui.go('settings')">${I('gear')}</button>`
    : `<button class="icon-btn" aria-label="Back" onclick="ASC.ui.back()">${I('back')}</button><div class="top-title">${esc(U.screenTitle())}</div>${navigator.onLine ? '' : '<span class="net mono">OFFLINE</span>'}`;
  $('view').innerHTML = fn(U.current.arg);
  if (U.hydrate) U.hydrate($('view'));
  if (changed && !keepScroll) FX.enter($('view'), from, U.current.name);
  $('nav').classList.remove('hidden');
  const tabs = [['home', 'home', 'Home'], ['missions', 'flag', 'Missions'], ['+', 'plus', ''], ['modules', 'grid', 'Modules'], ['status', 'user', 'Status']], on = tabs.findIndex(t => t[0] === U.current.name);
  $('nav').innerHTML = tabs.map(([k, ic, lab]) =>
    k === '+' ? `<button aria-label="Quick add" onclick="ASC.ui.quickAdd()"><span class="add">${I('plus', 24)}</span></button>`
      : `<button class="${U.current.name === k ? 'on' : ''}" onclick="ASC.ui.go('${k}')">${I(ic, 22)}${lab}</button>`).join('') + `<i class="nav-ind" style="--i:${on < 0 ? -9 : on};opacity:${on < 0 ? 0 : 1}"></i>`;
  if (changed && !keepScroll) window.scrollTo(0, 0);
};
U.screenTitle = () => { const c = U.current; if (c.name === 'mission') { const m = A.state.mains.find(x => x.id === c.arg); return m ? m.title : 'Main Mission'; } return U.titles[c.name] || 'Metanoia'; };
U.refresh = () => U.render(true);

/* --- bottom sheet; the Android back gesture closes it instead of leaving the screen --- */
let sheetOpen = false, afterPop = null;
U.sheet = (title, body) => {
  $('sheetRoot').innerHTML = `<div class="backdrop" onclick="if(event.target===this)ASC.ui.close()"><form class="sheet" onsubmit="return false" role="dialog" aria-label="${esc(title)}"><div class="grab"></div>${title ? `<h2>${esc(title)}</h2>` : ''}${body}</form></div>`;
  if (!sheetOpen) { sheetOpen = true; history.pushState({ sheet: 1 }, ''); }
  const f = $('sheetRoot').querySelector('input:not([type=hidden]),select'); if (f && f.dataset.autofocus !== 'no' && window.innerWidth > 700) f.focus();
};
U.close = then => { $('sheetRoot').innerHTML = ''; if (sheetOpen) { sheetOpen = false; afterPop = then || null; history.back(); } else if (then) then(); };
window.addEventListener('popstate', () => {
  if (sheetOpen) { sheetOpen = false; $('sheetRoot').innerHTML = ''; return; }
  if (afterPop) { const f = afterPop; afterPop = null; f(); }
});
window.addEventListener('hashchange', () => { if (sheetOpen) { sheetOpen = false; $('sheetRoot').innerHTML = ''; } U.render(); });
U.val = id => { const el = $(id); return el ? el.value.trim() : ''; };
U.num = id => { const v = Number(U.val(id)); return Number.isFinite(v) ? v : NaN; };

/* --- system notifications --- */
U.toast = (msg, kind = '', label) => {
  const el = document.createElement('div');
  el.className = 'toast ' + kind;
  el.innerHTML = `<span class="k">${esc(label || (kind === 'gold' ? 'REWARD' : kind === 'warn' ? 'ALERT' : 'SYSTEM'))}</span><span>${esc(msg)}</span>`;
  const root = $('toasts'); root.appendChild(el); while (root.children.length > 3) root.firstChild.remove();
  setTimeout(() => el.remove(), 2800);
};
// Show the result of a reward attempt. Missions get a full scene; small actions get a toast. Level-ups, achievements and defeated foes get their own scenes.
U.reward = (res, what, scene) => {
  if (!res) return;
  if (scene && (res.granted > 0 || scene.force)) FX.push('complete', Object.assign({ title: what, granted: res.granted, verified: res.verified, attr: res.attr, attrGain: res.attrGain, attrNow: res.attrNow, damage: res.damage, streak: E.streakNow() }, scene));
  else if (res.granted > 0) U.toast(`${what ? what + ' · ' : ''}+${res.granted} EXP${res.verified ? ' · verified' : ''}${res.reason === 'partial' ? ' (daily cap)' : ''}${res.damage ? ' · −' + res.damage.dealt + ' HP' : ''}`, 'gold');
  else if (what) U.toast(what + (res.reason && res.reason !== 'duplicate' ? ' · ' + E.reasonText(res.reason) : ''));
  U.events(res.events);
};
U.events = evs => {
  for (const ev of evs || []) {
    if (ev.type === 'ach') { const a = A.ACH.find(x => x.name === ev.name); FX.push('ach', { name: ev.name, title: ev.title, icon: a && a.icon }); U.toast(`Achievement unlocked: ${ev.name}${ev.title ? ' · title "' + ev.title + '"' : ''}`, 'gold', 'ACHIEVEMENT'); }
    if (ev.type === 'level') U.levelUp(ev.level);
    if (ev.type === 'foe') { const cur = E.currentFoe(); FX.push('foe', Object.assign({}, ev, { next: cur && cur.sin.id === ev.sin ? cur.foe.name : '' })); }
  }
};
U.levelUp = level => FX.push('level', { level });
// The game tick: time limits, Sin attacks, new paths and notifications. Runs on navigation and every 30 seconds.
U.tick = (quiet) => {
  const s = A.state; if (!s || !s.profile.onboarded) return;
  const before = JSON.stringify([s.challenges.length, s.failures.length, s.aspects, s.meta.lastTrial]);
  E.sweepExpired(); E.spawnInterference(); E.ensureTrial(); E.aspectTick();
  const sin = E.activeSin();
  if (sin && s.meta.sinMet !== sin.id) { s.meta.sinMet = sin.id; FX.push('intro', { sin }); }
  for (const f of s.failures.filter(x => !x.seen)) { f.seen = true; const cur = E.currentFoe(); FX.push('fail', Object.assign({}, f, { sin: A.SIN[f.sin], foe: cur && cur.foe.name })); }
  const changed = before !== JSON.stringify([s.challenges.length, s.failures.length, s.aspects, s.meta.lastTrial]);
  if (changed || s.meta.sinMet) A.save();
  if (changed && !quiet) U.refresh();
  if (A.notify) A.notify.tick();
};
U.commit = () => { A.save(); U.refresh(); };

/* --- small components --- */
U.bar = (pct, cls = '') => `<div class="bar ${cls}"><i style="width:${A.clamp(pct || 0, 0, 100).toFixed(1)}%"></i></div>`;
U.empty = text => `<div class="empty">${esc(text)}</div>`;
U.seg = (name, opts, cur, onPick) => `<div class="seg" data-seg="${name}">${opts.map(([v, l]) => `<button type="button" class="${v === cur ? 'on' : ''}" onclick="${onPick}('${v}',this)">${esc(l)}</button>`).join('')}</div>`;
U.pickSeg = (el) => { el.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === el)); };
U.opts = (list, cur) => list.map(x => Array.isArray(x) ? `<option value="${esc(x[0])}" ${x[0] === cur ? 'selected' : ''}>${esc(x[1])}</option>` : `<option ${x === cur ? 'selected' : ''}>${esc(x)}</option>`).join('');
U.confirm = (msg) => window.confirm(msg);
