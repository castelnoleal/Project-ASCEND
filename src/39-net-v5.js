/* ===== MODULE: net v5 — online play when the phone is connected =====
   Offline-first: everything works without the internet. When you switch online play on and the phone is connected,
   ASCEND links the player's GitHub account, publishes a small public profile (A.ONLINE.publicFields only) in a public
   gist, delivers friend requests, rallies and co-op missions as messages in that gist, and reads the board that a
   GitHub Action builds. Actions taken offline wait in an outbox and are sent when the connection returns.
   Everything runs on GitHub (no Supabase, no other service). The memory adapter runs the same flows in tests.
   See docs/ONLINE.md. */
(() => {
const O = A.ONLINE;
const net = A.net = { adapter: null, status: 'off', error: '', board: [], boardAt: null, unlisten: null, adapters: {}, busy: false };
const st = () => A.state, on = () => st().online;
const say = (msg, kind) => { if (A.ui && A.ui.toast) A.ui.toast(msg, kind); };
const refresh = () => { if (A.ui && A.ui.refresh && A.ui.current && ['social', 'board', 'home', 'familiar'].includes(A.ui.current.name)) A.ui.refresh(); };

/* ---------- configuration: the game's GitHub repository, and the player's GitHub key kept only on this phone ---------- */
net.TOKEN_KEY = 'ascend.ghtoken';
net.config = () => Object.assign({}, O.github, window.ASCEND_ONLINE && window.ASCEND_ONLINE.repo ? window.ASCEND_ONLINE : {});
net.token = () => { try { return localStorage.getItem(net.TOKEN_KEY) || ''; } catch (e) { return ''; } };
// A classic key with only the "gist" scope (ghp_...) or a fine-grained key with Gists access (github_pat_...).
net.validToken = t => /^(ghp_[A-Za-z0-9]{30,60}|github_pat_[A-Za-z0-9_]{40,120})$/.test(String(t || '').trim());
net.saveToken = t => { t = String(t || '').trim(); if (!net.validToken(t)) return false; try { localStorage.setItem(net.TOKEN_KEY, t); } catch (e) { return false; } net.adapter = null; return true; };
net.clearToken = () => { try { localStorage.removeItem(net.TOKEN_KEY); } catch (e) {} net.adapter = null; };
net.linked = () => !!net.token() || !!window.ASCEND_NET_ADAPTER;
net.pick = () => window.ASCEND_NET_ADAPTER || (net.token() ? 'github' : null);
net.pollNow = () => net.adapter && net.adapter.pollNow ? net.adapter.pollNow() : Promise.resolve();

/* ---------- lifecycle ---------- */
net.start = async () => {
  const o = on(); if (!o.enabled) { net.status = 'off'; return net.status; }
  if (navigator.onLine === false) { net.status = 'offline'; return net.status; }
  const name = net.pick(); if (!name || !net.adapters[name]) { net.status = 'unconfigured'; return net.status; }
  if (net.busy) return net.status; net.busy = true; net.status = 'connecting'; refresh();
  try {
    if (!net.adapter || net.adapter.name !== name) net.adapter = await net.adapters[name](net.config());
    const me = await net.adapter.init(); o.uid = me.uid;
    E.ensurePid();
    for (let i = 0; i < 4; i++) { if (await net.adapter.claimPid(o.pid, o.uid)) break; o.pid = E.makePid(); }
    await net.adapter.putProfile(o.uid, E.publicProfile());
    if (net.unlisten) net.unlisten();
    net.unlisten = net.adapter.listen(o.uid, net.receive);
    net.status = 'online'; net.error = ''; o.lastSync = A.iso(); A.save();
    await net.flush();
  } catch (e) { net.status = 'error'; net.error = String((e && e.message) || e).slice(0, 160); }
  net.busy = false; refresh();
  return net.status;
};
net.stop = () => { if (net.unlisten) { try { net.unlisten(); } catch (e) {} } net.unlisten = null; net.status = on().enabled ? 'offline' : 'off'; };
net.online = () => net.status === 'online' && !!net.adapter;

/* ---------- outbox: actions wait here until they can be delivered ---------- */
net.queue = (op, data) => {
  const o = on(); if (!o.enabled) return false;
  if (op === 'profile' && o.outbox.some(x => x.op === 'profile')) { if (net.online()) net.flush(); return true; } // one pending profile update is enough
  o.outbox.push({ id: A.uid(), op, data, at: A.iso() }); if (o.outbox.length > 200) o.outbox.splice(0, o.outbox.length - 200);
  A.save(); if (net.online()) net.flush(); return true;
};
net.OPS = {
  profile: async () => net.adapter.putProfile(on().uid, E.publicProfile()),
  friendRequest: async d => net.adapter.send(d.to, { type: 'friendRequest', pid: on().pid, name: E.publicProfile().name, level: E.publicProfile().level }),
  friendAccept: async d => net.adapter.send(d.to, { type: 'friendAccept', pid: on().pid, name: E.publicProfile().name, level: E.publicProfile().level }),
  friendRemove: async d => net.adapter.send(d.to, { type: 'friendRemove' }),
  rally: async d => net.adapter.send(d.to, { type: 'rally', rid: d.rid, name: E.publicProfile().name }),
  coopCreate: async d => net.adapter.send(d.to, { type: 'coop', cid: d.id, tpl: d.tpl, deadline: d.deadline, name: E.publicProfile().name }),
  coopPart: async d => { const k = on().coops.find(x => x.id === d.id); if (k) await net.adapter.send(k.partner.uid, { type: 'coopPart', cid: d.id, at: d.at }); }
};
net.flush = async () => {
  if (!net.online()) return 0; const o = on(); let n = 0;
  while (o.outbox.length) {
    const it = o.outbox[0], fn = net.OPS[it.op];
    try { if (fn) await fn(it.data); } catch (e) { net.error = String((e && e.message) || e).slice(0, 160); break; }
    o.outbox.shift(); n++;
  }
  if (n) A.save(); return n;
};

/* ---------- inbox: what other players send you ---------- */
net.receive = async (msg, id) => {
  const o = on(); if (!msg || !msg.from || msg.from === o.uid) { if (id) try { await net.adapter.ack(o.uid, id); } catch (e) {} return; }
  if (o.seen[id]) { try { await net.adapter.ack(o.uid, id); } catch (e) {} return; }
  const fr = E.friend(msg.from), name = String(msg.name || (fr && fr.name) || 'A player').slice(0, 24);
  switch (msg.type) {
    case 'friendRequest':
      if (!fr && !o.requests.in.some(r => r.uid === msg.from)) { o.requests.in.push({ uid: msg.from, pid: msg.pid, name, level: msg.level || 1, at: A.iso() }); say(`${name} wants to be allies`, ''); }
      break;
    case 'friendAccept':
      if (o.requests.out.some(r => r.uid === msg.from)) { E.addFriend({ uid: msg.from, pid: msg.pid, name, level: msg.level }); say(`${name} is now your ally`, 'gold'); }
      break;
    case 'friendRemove': E.removeFriend(msg.from); break;
    case 'rally': if (E.rallyReceive({ id: msg.rid || id, from: msg.from, name, at: msg.at })) say(`${name} rallied you. Your next mission hits harder.`, 'gold'); break;
    case 'coop': { const k = E.coopReceive({ id: msg.cid, tpl: msg.tpl, deadline: msg.deadline, from: msg.from }); if (k) say(`${name} started a co-op mission with you: ${k.title}`, 'gold'); break; }
    case 'coopPart': { const kk = o.coops.find(x => x.id === msg.cid); if (!kk || kk.partner.uid !== msg.from) break; // only the real partner can finish their part
      const r = E.coopPartner(msg.cid, msg.at); if (r && r.granted > 0) { say(`Co-op mission done together · +${r.granted} EXP`, 'gold'); if (A.ui) A.ui.events(r.events); } break; }
    default: break;
  }
  o.seen[id] = 1; const ks = Object.keys(o.seen); if (ks.length > 3000) ks.slice(0, ks.length - 3000).forEach(k => delete o.seen[k]);
  A.save();
  try { await net.adapter.ack(o.uid, id); } catch (e) {}
  refresh();
};

/* ---------- actions the screens call ---------- */
net.find = async pid => {
  if (!net.online()) throw new Error('offline');
  const raw = String(pid || '').trim();
  if (E.isGhName(raw)) { if (!net.adapter.lookupUser) throw new Error('invalid'); return net.adapter.lookupUser(raw.replace(/^@/, '')); }
  const p = E.normPid(pid); if (!E.validPid(p)) throw new Error('invalid');
  return net.adapter.lookup(p);
};
net.requestFriend = async pid => {
  const p = await net.find(pid), o = on();
  if (!p) return { ok: false, why: 'notfound' };
  if (p.uid === o.uid) return { ok: false, why: 'self' };
  if (E.friend(p.uid)) return { ok: false, why: 'already' };
  // if they already asked us, this is an accept
  if (o.requests.in.some(r => r.uid === p.uid)) return net.accept(p.uid);
  if (!o.requests.out.some(r => r.uid === p.uid)) o.requests.out.push({ uid: p.uid, pid: p.pid, name: p.name, level: p.level, at: A.iso() });
  net.queue('friendRequest', { to: p.uid }); return { ok: true, profile: p };
};
net.accept = uid => {
  const o = on(), r = o.requests.in.find(x => x.uid === uid); if (!r) return { ok: false, why: 'none' };
  E.addFriend(r); net.queue('friendAccept', { to: uid }); return { ok: true };
};
net.decline = uid => { const o = on(); o.requests.in = o.requests.in.filter(x => x.uid !== uid); A.save(); return { ok: true }; };
net.unfriend = uid => { if (!E.removeFriend(uid)) return { ok: false }; net.queue('friendRemove', { to: uid }); return { ok: true }; };
net.rally = uid => { if (!E.markRallySent(uid)) return { ok: false, why: 'today' }; net.queue('rally', { to: uid, rid: A.uid() }); return { ok: true }; };
net.coop = (uid, ti) => { const k = E.coopCreate(uid, ti); if (!k) return { ok: false }; net.queue('coopCreate', { to: uid, id: k.id, tpl: k.tpl, deadline: k.deadline }); return { ok: true, coop: k }; };
net.publish = () => net.queue('profile', {});
net.leaderboard = async (scope = 'all') => {
  if (!net.online()) throw new Error('offline');
  const wk = A.weekKey();
  let rows = scope === 'friends' ? await net.adapter.profiles(on().friends.map(f => f.uid).concat(on().uid)) : await net.adapter.board(wk, O.boardSize);
  rows = (rows || []).filter(r => r && (scope === 'friends' || r.board)).map(r => Object.assign({}, r, { weekMissions: r.week === wk ? r.weekMissions : 0 }));
  rows.sort((a, b) => b.weekMissions - a.weekMissions || b.streak - a.streak || b.level - a.level);
  net.board = rows.slice(0, O.boardSize); net.boardScope = scope; net.boardAt = A.iso(); return net.board;
};

/* ---------- adapter: memory (tests and demos). Several windows can share one hub to act as separate players. ---------- */
net.adapters.memory = async () => {
  const hub = window.__ascHub = window.__ascHub || { n: 0, pids: {}, players: {}, inbox: {}, subs: {} };
  let me = null;
  const deliver = uid => { const box = hub.inbox[uid] || {}, fn = hub.subs[uid]; if (fn) Object.entries(box).forEach(([id, m]) => fn(m, id)); };
  return { name: 'memory',
    init: async () => { me = me || { uid: 'u' + (++hub.n) + '-' + Math.random().toString(36).slice(2, 7) }; return me; },
    claimPid: async (pid, uid) => { if (hub.pids[pid] && hub.pids[pid] !== uid) return false; hub.pids[pid] = uid; return true; },
    putProfile: async (uid, p) => { const keys = Object.keys(p); if (keys.some(k => !O.publicFields.includes(k))) throw new Error('rules: field not allowed'); hub.players[uid] = Object.assign({ uid, week: A.weekKey() }, p); },
    lookup: async pid => { const uid = hub.pids[pid]; return uid && hub.players[uid] ? Object.assign({}, hub.players[uid]) : null; },
    send: async (to, msg) => { const id = 'm' + (++hub.n); (hub.inbox[to] = hub.inbox[to] || {})[id] = Object.assign({ from: me.uid, at: A.iso() }, msg); setTimeout(() => deliver(to), 0); },
    listen: (uid, fn) => { hub.subs[uid] = fn; setTimeout(() => deliver(uid), 0); return () => { if (hub.subs[uid] === fn) delete hub.subs[uid]; }; },
    ack: async (uid, id) => { if (hub.inbox[uid]) delete hub.inbox[uid][id]; },
    board: async (week, n) => Object.values(hub.players).filter(p => p.board && p.week === week).sort((a, b) => b.weekMissions - a.weekMissions).slice(0, n),
    profiles: async uids => uids.map(u => hub.players[u]).filter(Boolean)
  };
};

/* ---------- adapter: GitHub (public gists + the board the game's GitHub Action builds) ----------
   - The game owner's first connection creates the registry gist (description "ASCEND registry"); it is also the owner's player gist.
   - Every other player's gist is a fork of the registry, so anyone can list all players from GitHub without a server.
   - A player's gist holds { v, login, profile, out }: the public profile and messages to other players (kept 7 days).
   - Who sent a message is the gist it sits in, so nobody can send in someone else's name.
   - tools/board.js, run by .github/workflows/board.yml every 15 minutes, publishes players.json on the "data" branch. */
const GH = 'https://api.github.com';
const cleanProfile = (p, extra) => { const out = {}; for (const k of O.publicFields) if (p && p[k] !== undefined) out[k] = p[k]; return Object.assign(out, extra || {}); };
net.adapters.github = async cfg => {
  const tok = net.token(); if (!tok) throw new Error('Link your GitHub account first.');
  const owner = cfg.repo.split('/')[0], etags = {}, cache = {};
  const api = async (path, opt = {}) => {
    const h = { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + tok, 'X-GitHub-Api-Version': '2022-11-28' };
    if (opt.body) h['Content-Type'] = 'application/json';
    if (opt.etag && etags[path]) h['If-None-Match'] = etags[path];
    const res = await fetch(GH + path, { method: opt.method || 'GET', headers: h, body: opt.body ? JSON.stringify(opt.body) : undefined, cache: 'no-store' });
    if (res.status === 304) return cache[path];
    if (res.status === 401) throw new Error('GitHub did not accept your key. Link your account again.');
    if (res.status === 403 || res.status === 429) throw new Error('GitHub is limiting requests or the key lacks gist access. Try again later.');
    if (res.status === 404) return null;
    if (!res.ok) throw new Error('GitHub error ' + res.status);
    const data = res.status === 204 ? {} : await res.json();
    if (opt.etag) { const e = res.headers.get('ETag'); if (e) { etags[path] = e; cache[path] = data; } }
    return data;
  };
  const readDoc = g => { try { const f = g && g.files && g.files[cfg.file]; if (!f || f.truncated || typeof f.content !== 'string' || f.content.length > 200000) return null; const d = JSON.parse(f.content); return d && typeof d === 'object' ? d : null; } catch (e) { return null; } };
  let me = null, reg = null, index = null, indexAt = 0, stopPoll = null, polling = null;
  const mine = { v: 1, login: '', profile: null, out: [] };
  const isPlayerGist = g => !!(g && reg && (g.id === reg || (g.fork_of && g.fork_of.id === reg)));
  const findRegistry = async () => {
    if (reg) return reg;
    const list = await api(`/users/${encodeURIComponent(owner)}/gists?per_page=100`) || [];
    const g = list.find(x => x.description === cfg.registry && x.files && x.files[cfg.file]); reg = g ? g.id : null; return reg;
  };
  const loadIndex = async force => {
    if (!force && index && Date.now() - indexAt < 60e3) return index;
    try { const r = await fetch(`https://raw.githubusercontent.com/${cfg.repo}/${cfg.branch}/players.json?t=${Math.floor(Date.now() / 60e3)}`, { cache: 'no-store' }); index = r.ok ? await r.json() : { players: [] }; }
    catch (e) { index = index || { players: [] }; }
    if (!index || !Array.isArray(index.players)) index = { players: [] };
    indexAt = Date.now(); return index;
  };
  const write = async () => {
    const cut = A.now().getTime() - cfg.keepDays * 864e5;
    mine.out = mine.out.filter(m => Date.parse(m.at) > cut).slice(-150);
    await api(`/gists/${me.uid}`, { method: 'PATCH', body: { files: { [cfg.file]: { content: JSON.stringify(mine) } } } });
  };
  const pollOnce = async (uid, force) => {
    const o = on(), ix = await loadIndex(force);
    const who = new Set([...o.friends.map(f => f.uid), ...o.requests.out.map(r => r.uid), ...o.coops.filter(k => k.status === 'open').map(k => k.partner.uid)]);
    ix.players.forEach(p => { if (Array.isArray(p.pending) && p.pending.includes(uid)) who.add(p.uid); });
    who.delete(uid);
    for (const id of who) {
      if (!/^[0-9a-f]{20,40}$/i.test(String(id))) continue;
      const g = await api(`/gists/${id}`, { etag: true }); if (!isPlayerGist(g)) continue;
      const d = readDoc(g); if (!d || !Array.isArray(d.out)) continue;
      for (const m of d.out) if (m && m.to === uid && typeof m.id === 'string' && typeof m.type === 'string') await net.receive(Object.assign({}, m, { from: id }), id + ':' + m.id);
    }
  };
  return { name: 'github',
    init: async () => {
      if (me) return me;
      const u = await api('/user'); if (!u || !u.login) throw new Error('GitHub did not accept your key. Link your account again.');
      const isOwner = u.login.toLowerCase() === owner.toLowerCase();
      await findRegistry(); let gid = null, fresh = false;
      if (!reg) {
        if (!isOwner) throw new Error('Online play opens after the game owner connects for the first time. Try again later.');
        mine.login = u.login;
        const g = await api('/gists', { method: 'POST', body: { description: cfg.registry, public: true, files: { [cfg.file]: { content: JSON.stringify(mine) } } } });
        if (!g || !g.id) throw new Error('Could not create the player registry on GitHub.');
        reg = gid = g.id; fresh = true;
      } else if (isOwner) gid = reg;
      else {
        const saved = on().gist;
        if (saved) { const g = await api(`/gists/${saved}`); if (isPlayerGist(g) && g.owner && g.owner.login === u.login) gid = saved; }
        if (!gid) {
          const list = await api('/gists?per_page=100') || [];
          for (const x of list) if (x.files && x.files[cfg.file]) { const g = await api(`/gists/${x.id}`); if (isPlayerGist(g)) { gid = x.id; break; } }
        }
        if (!gid) { const f = await api(`/gists/${reg}/forks`, { method: 'POST' }); if (!f || !f.id) throw new Error('Could not create your player page on GitHub.'); gid = f.id; fresh = true; }
      }
      me = { uid: gid, login: u.login }; mine.login = u.login;
      if (!fresh) { const d = readDoc(await api(`/gists/${gid}`)); if (d && d.login === u.login && Array.isArray(d.out)) mine.out = d.out.filter(m => m && typeof m.id === 'string'); }
      if (fresh && gid !== reg) await write(); // a new fork starts as a copy of the owner's page: clear it straight away
      on().gist = gid; on().login = u.login;
      return me;
    },
    claimPid: async (pid, uid) => !(await loadIndex()).players.some(p => p.pid === pid && p.uid !== uid),
    putProfile: async (uid, p) => { mine.profile = Object.assign(cleanProfile(p), { week: A.weekKey() }); await write(); },
    lookup: async pid => { const p = (await loadIndex(true)).players.find(x => x.pid === pid); return p ? cleanProfile(p, { uid: p.uid, week: p.week }) : null; },
    lookupUser: async login => {
      const list = await api(`/users/${encodeURIComponent(login)}/gists?per_page=100`); if (!list) return null;
      for (const x of list) if (x.files && x.files[cfg.file]) { const g = await api(`/gists/${x.id}`); if (isPlayerGist(g)) { const d = readDoc(g); if (d && d.profile) return cleanProfile(d.profile, { uid: g.id, week: d.profile.week }); } }
      return null;
    },
    send: async (to, msg) => { mine.out.push(Object.assign({}, msg, { id: A.uid(), to, at: A.iso() })); await write(); },
    listen: uid => {
      let stop = false, t = null;
      const tick = async () => { if (stop) return; polling = pollOnce(uid).catch(e => { net.error = String((e && e.message) || e).slice(0, 160); }); await polling; if (!stop) t = setTimeout(tick, cfg.poll * 1000); };
      t = setTimeout(tick, 0);
      stopPoll = () => { stop = true; clearTimeout(t); };
      return stopPoll;
    },
    pollNow: async () => { if (polling) await polling; if (me) await pollOnce(me.uid, true); },
    ack: async () => {},
    board: async (week, n) => (await loadIndex(true)).players.filter(p => p.board && p.week === week).map(p => cleanProfile(p, { uid: p.uid, week: p.week }))
      .sort((a, b) => b.weekMissions - a.weekMissions).slice(0, n),
    profiles: async uids => {
      const out = [];
      for (const u of uids) {
        if (me && u === me.uid) { if (mine.profile) out.push(cleanProfile(mine.profile, { uid: u, week: mine.profile.week })); continue; }
        const g = await api(`/gists/${u}`, { etag: true }); if (!isPlayerGist(g)) continue;
        const d = readDoc(g); if (d && d.profile) out.push(cleanProfile(d.profile, { uid: u, week: d.profile.week }));
      }
      return out;
    }
  };
};

// Reconnect when the phone comes back online; publish progress now and then.
window.addEventListener('online', () => { if (A.state && on().enabled) net.start(); });
window.addEventListener('offline', () => { if (A.state && on().enabled) { net.stop(); refresh(); } });
})();
