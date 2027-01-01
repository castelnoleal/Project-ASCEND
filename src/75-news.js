/* ===== MODULE: news — announcements and notices from the Metanoia admin =====
   The admin app (admin/index.html) writes admin/news.json in the ASCEND-Online repository, signed with the admin's own key.
   Every player's app reads it (no account, nothing is sent), checks the signature against the admin ID that the
   game's board Action pinned in players.json, and shows what is current. Anything else in that file is ignored, so the
   shared game key alone cannot post announcements. Works with online play off: reading a public file shares nothing.
   Phone notifications use the same system as reminders, while Metanoia is open or recently used. */
(() => {
const N = A.news = { items: [], adminId: null, at: null, busy: false, error: '' };
const S = () => A.state;
const KINDS = { announcement: 'ANNOUNCEMENT', notice: 'NOTICE', event: 'EVENT', maintenance: 'MAINTENANCE', update: 'UPDATE' };
const OPEN = { journal: 'Journal', mind: 'Mind & Heart', missions: 'Missions', familiar: 'Familiar', records: 'Records', support: 'Support', status: 'Status' };
N.KINDS = KINDS;

/* ---------- save fields ---------- */
const freshN = A.fresh;
A.fresh = () => { const s = freshN(); s.news = { on: true, notify: true, read: {}, notified: {} }; return s; };
const normN = A.normalize;
A.normalize = s => {
  normN(s);
  if (!s.news || typeof s.news !== 'object') s.news = { on: true, notify: true, read: {}, notified: {} };
  ['read', 'notified'].forEach(k => { if (!s.news[k] || typeof s.news[k] !== 'object') s.news[k] = {}; });
  if (typeof s.news.on !== 'boolean') s.news.on = true; if (typeof s.news.notify !== 'boolean') s.news.notify = true;
  return s;
};

/* ---------- reading and checking ---------- */
const httpsOk = u => typeof u === 'string' && u.length <= 300 && /^https:\/\/[^\s"'<>]+$/.test(u);
// Keeps only well-formed items; nothing unexpected reaches the screen.
N.clean = (it, now = A.now().getTime()) => {
  if (!it || typeof it !== 'object' || typeof it.id !== 'string' || !/^[A-Za-z0-9_-]{4,40}$/.test(it.id)) return null;
  if (typeof it.title !== 'string' || !it.title.trim() || it.title.length > 80 || typeof it.body !== 'string' || it.body.length > 1000) return null;
  const at = Date.parse(it.at); if (!at) return null;
  const until = it.until ? Date.parse(it.until) : 0; if (until && until < now) return null;
  const to = Array.isArray(it.to) ? it.to.filter(x => A.net && A.net.UID.test(String(x))).slice(0, 200) : [];
  if (to.length) { const me = S().online && S().online.uid; if (!me || !to.includes(me)) return null; }
  return { id: it.id, kind: KINDS[it.kind] ? it.kind : 'announcement', title: it.title.trim(), body: it.body, link: httpsOk(it.link) ? it.link : '', open: OPEN[it.open] ? it.open : '',
    priority: it.priority === 'high' ? 'high' : 'normal', notify: it.notify !== false, at: new Date(at).toISOString(), until: until ? new Date(until).toISOString() : '', personal: to.length > 0 };
};
N.adminFrom = idx => { const cfg = A.net.config(); const id = cfg.adminId || (idx && idx.admin); return A.net.UID.test(String(id || '')) ? id : null; };
N.refresh = async (force) => {
  const s = S(); if (!s || !s.profile.onboarded || !s.news.on || N.busy || !A.net) return N.items;
  if (navigator.onLine === false) return N.items;
  N.busy = true; const before = N.items.map(x => x.id).join();
  try {
    const cfg = A.net.config(), bust = force ? Date.now() : Math.floor(Date.now() / 60e3);
    const ir = await fetch(`https://raw.githubusercontent.com/${cfg.repo}/${cfg.branch}/players.json?t=${bust}`, { cache: 'no-store' });
    const idx = ir.ok ? await ir.json() : null; N.adminId = N.adminFrom(idx);
    if (N.adminId) {
      const r = await fetch(`https://raw.githubusercontent.com/${cfg.dataRepo}/${cfg.dataBranch}/admin/news.json?t=${bust}`, { cache: 'no-store' });
      const doc = r.ok ? await r.json() : null, b = doc ? await A.net.unseal(doc, N.adminId) : null;
      if (b && Array.isArray(b.items)) { const now = A.now().getTime(); N.items = b.items.slice(0, 100).map(x => N.clean(x, now)).filter(Boolean).sort((x, y) => y.at.localeCompare(x.at)); N.error = ''; }
      else if (doc) N.error = 'An announcement file was found but its signature did not match, so it was ignored.';
      else N.items = [];
    }
    N.at = A.iso(); N.notifyNew();
  } catch (e) { N.error = 'Could not check for news.'; }
  N.busy = false;
  if (N.items.map(x => x.id).join() !== before && U.current && ['home', 'news', 'modules'].includes(U.current.name) && !document.querySelector('.sheet')) U.refresh();
  return N.items;
};
N.unread = () => N.items.filter(x => !S().news.read[x.id]);
N.markRead = () => { const s = S(); N.items.forEach(x => { s.news.read[x.id] = 1; }); trim(s.news.read); A.save(); };
const trim = o => { const k = Object.keys(o); if (k.length > 300) k.slice(0, k.length - 300).forEach(x => delete o[x]); };
// A phone notification for each new item that asks for one, once, when the player allowed notifications.
N.notifyNew = () => {
  const s = S(), nt = A.notify; if (!s.news.notify || !nt || !nt.cfg().on || nt.permission() !== 'granted') return [];
  const out = [];
  for (const it of N.items) if (it.notify && !s.news.notified[it.id] && !s.news.read[it.id]) {
    s.news.notified[it.id] = A.iso(); out.push(it);
    nt.show({ title: it.title, body: it.body.slice(0, 180), tag: 'news-' + it.id, url: '#news' });
  }
  if (out.length) { trim(s.news.notified); A.save(); }
  return out;
};

/* ---------- screens ---------- */
U.titles.news = 'News';
const tag = it => `<span class="tag">${esc(it.personal ? 'FOR YOU' : KINDS[it.kind])}</span>`;
U.newsLine = () => {
  const s = S(); if (!s.news.on) return '';
  const u = N.unread(); if (!u.length) return '';
  const it = u.find(x => x.priority === 'high') || u[0];
  return `<button class="sys news${it.priority === 'high' ? ' alert' : ''}" onclick="ASC.ui.go('news')">${tag(it)}<span class="grow">${esc(it.title)}${u.length > 1 ? ` <span class="s">+${u.length - 1} more</span>` : ''}</span>${I('chev', 16)}</button>`;
};
V.news = () => {
  const s = S(), list = N.items;
  setTimeout(() => { if (N.unread().length) N.markRead(); }, 0);
  return `<div class="stack">
  ${list.map(it => `<section class="card news-item${it.priority === 'high' ? ' hi' : ''}"><div class="row between"><span class="eyebrow ${it.priority === 'high' ? 'gold' : 'blue'}">${esc(it.personal ? 'For you' : KINDS[it.kind])}</span><span class="tiny dim">${esc(A.fmtDay(it.at.slice(0, 10)))}</span></div>
    <h2 style="font-size:16px;margin:6px 0 4px">${esc(it.title)}</h2><p class="small muted" style="white-space:pre-wrap">${esc(it.body)}</p>
    ${it.open ? `<button type="button" class="btn sm primary" style="margin-top:10px;margin-right:6px" onclick="ASC.ui.go('${it.open}')">Open ${esc(OPEN[it.open])}</button>` : ''}${it.link ? `<a class="btn sm" style="margin-top:10px" href="${esc(it.link)}" target="_blank" rel="noopener noreferrer">${I('share', 15)} Open link</a>` : ''}</section>`).join('')
    || `<section class="card">${U.empty(s.news.on ? (N.adminId ? 'No news right now.' : 'News from the game will show here.') : 'Game news is off.')}</section>`}
  ${N.error ? `<p class="tiny red">${esc(N.error)}</p>` : ''}
  <section class="card"><label class="row small" style="margin-bottom:10px"><input type="checkbox" style="width:20px;min-height:20px" ${s.news.on ? 'checked' : ''} onchange="ASC.act.newsOn(this.checked)"> Check for game news</label>
    <label class="row small"><input type="checkbox" style="width:20px;min-height:20px" ${s.news.notify ? 'checked' : ''} onchange="ASC.act.newsNotify(this.checked)"> Show news as phone notifications</label>
    <p class="tiny dim" style="margin-top:8px">Reading news sends nothing about you. Notifications appear while Metanoia is open or recently used.</p>
    <button class="link" style="margin-top:4px" onclick="ASC.act.newsCheck()">Check now</button></section></div>`;
};
A.act.newsOn = v => { S().news.on = !!v; A.save(); if (v) N.refresh(true); else N.items = []; U.refresh(); };
A.act.newsNotify = async v => {
  S().news.notify = !!v; A.save();
  if (v && A.notify && (!A.notify.cfg().on || A.notify.permission() !== 'granted')) await A.notify.enable();
  U.refresh();
};
A.act.newsCheck = () => { U.toast('Checking…'); N.refresh(true).then(() => U.refresh()); };

// Home: one line for the newest unread news, after anything urgent. Modules: an entry.
const alertN = U.alertV5;
U.alertV5 = () => { const a = alertN(); return a && /sys alert/.test(a) ? a : (U.newsLine() || a); };
const modulesN = V.modules;
V.modules = () => modulesN().replace('<div class="section"><h2>Your life</h2></div>', `<div class="card" style="margin-top:12px"><div class="list"><div class="item tap" onclick="ASC.ui.go('news')"><div class="ico-box">${I('bell')}</div><div class="grow"><div class="t" style="font-weight:600">News</div><div class="s">${esc(N.unread().length ? N.unread().length + ' new' : 'Announcements from the game')}</div></div>${I('chev', 18)}</div></div></div><div class="section"><h2>Your life</h2></div>`);

// Check on start, every 10 minutes while open, and when the connection returns.
let last = 0;
const tickN = U.tick;
U.tick = quiet => { tickN(quiet); const s = S(); if (s && s.profile.onboarded && Date.now() - last > 10 * 60e3) { last = Date.now(); N.refresh(); } };
window.addEventListener('online', () => { last = 0; if (S()) N.refresh(); });
})();
