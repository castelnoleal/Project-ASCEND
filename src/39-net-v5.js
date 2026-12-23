/* ===== MODULE: net v5 — online play when the phone is connected =====
   Offline-first: everything works without the internet. Online play runs entirely on GitHub, and players need no
   GitHub account (the same way MeiNote works): the app is the portal.
   - The game owner saves one key, limited to the public ASCEND-Online repository, from the owner setup in Allies.
     The app stores it there, scrambled, in key.json, and every player's app reads it from there.
   - Each player's phone makes a signing key; the player's online ID is made from it. The player's public profile
     (A.ONLINE.publicFields only) and messages to other players live in one signed file, p/<id>.json.
     Nobody can write a valid file for someone else, so nobody can send in another player's name.
   - A GitHub Action in the game's repository checks the files and publishes players.json (index and board).
   Actions taken offline wait in an outbox and are sent when the connection returns. No Supabase, no other service.
   The memory adapter runs the same flows in tests. See docs/ONLINE.md. */
(() => {
const O = A.ONLINE;
const net = A.net = { adapter: null, status: 'off', error: '', board: [], boardAt: null, unlisten: null, adapters: {}, busy: false };
const st = () => A.state, on = () => st().online;
const say = (msg, kind) => { if (A.ui && A.ui.toast) A.ui.toast(msg, kind); };
const refresh = () => { if (A.ui && A.ui.refresh && A.ui.current && ['social', 'board', 'home', 'familiar'].includes(A.ui.current.name)) A.ui.refresh(); };
const fail = (msg, code) => { const e = new Error(msg); e.code = code; return e; };

/* ---------- configuration ---------- */
net.config = () => Object.assign({}, O.github, window.ASCEND_ONLINE && window.ASCEND_ONLINE.repo ? window.ASCEND_ONLINE : {});
net.pick = () => window.ASCEND_NET_ADAPTER || 'github';
net.pollNow = () => net.adapter && net.adapter.pollNow ? net.adapter.pollNow() : Promise.resolve();

/* ---------- small helpers: text, base64, signatures ---------- */
const TE = { encode: t => new TextEncoder().encode(t) }, TD = { decode: u => new TextDecoder().decode(u) };
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(String(s).replace(/\s+/g, '')), c => c.charCodeAt(0));
net.b64text = t => b64(TE.encode(t));
net.textb64 = s => TD.decode(unb64(s));
const hex = buf => Array.from(new Uint8Array(buf), x => x.toString(16).padStart(2, '0')).join('');
const subtle = () => (window.crypto && window.crypto.subtle) || null;
const EC = { name: 'ECDSA', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', hash: 'SHA-256' };
const B64U = /^[A-Za-z0-9_-]{43}$/;
net.UID = /^a[0-9a-f]{24}$/;
// A player's ID is the first 24 hex digits of SHA-256 of their public key, so an ID can only be used with its own key.
net.idFor = async pub => 'a' + hex(await subtle().digest('SHA-256', TE.encode(pub.x + '.' + pub.y))).slice(0, 24);
net.ensureKey = async () => {
  const o = on(); if (o.key && o.uid) return o.uid;
  if (!subtle()) throw fail('This device cannot sign messages, so online play is not available on it.', 'nocrypto');
  const kp = await subtle().generateKey(EC, true, ['sign', 'verify']);
  const pub = await subtle().exportKey('jwk', kp.publicKey), priv = await subtle().exportKey('jwk', kp.privateKey);
  o.key = { pub: { kty: 'EC', crv: 'P-256', x: pub.x, y: pub.y }, priv: { kty: 'EC', crv: 'P-256', x: priv.x, y: priv.y, d: priv.d } };
  o.uid = await net.idFor(o.key.pub); A.save(); return o.uid;
};
let signer = null;
net.sign = async body => {
  const k = on().key; if (!signer || signer.d !== k.priv.d) signer = { d: k.priv.d, key: await subtle().importKey('jwk', Object.assign({ ext: true }, k.priv), EC, false, ['sign']) };
  return b64(new Uint8Array(await subtle().sign(SIG, signer.key, TE.encode(body))));
};
net.seal = async obj => { const body = JSON.stringify(obj); return { v: 2, body, sig: await net.sign(body) }; };
// Opens a signed file. Returns its contents only if the signature matches the key its ID was made from.
net.unseal = async (doc, expectUid) => {
  try {
    if (!doc || doc.v !== 2 || typeof doc.body !== 'string' || typeof doc.sig !== 'string' || doc.body.length > 200000) return null;
    const b = JSON.parse(doc.body); if (!b || !b.pub || !B64U.test(b.pub.x) || !B64U.test(b.pub.y) || !net.UID.test(b.uid)) return null;
    if ((await net.idFor(b.pub)) !== b.uid || (expectUid && b.uid !== expectUid)) return null;
    const k = await subtle().importKey('jwk', { kty: 'EC', crv: 'P-256', x: b.pub.x, y: b.pub.y, ext: true }, EC, false, ['verify']);
    return (await subtle().verify(SIG, k, unb64(doc.sig), TE.encode(doc.body))) ? b : null;
  } catch (e) { return null; }
};

/* ---------- the game's online key: saved once by the game owner, read by every player's app ---------- */
net.KEY_CACHE = 'ascend.portalkey';
const xor = (t, k) => { let o = ''; for (let i = 0; i < t.length; i++) o += String.fromCharCode(t.charCodeAt(i) ^ k.charCodeAt(i % k.length)); return o; };
net.scramble = t => btoa(xor(t, net.config().scramble));
net.unscramble = s => { try { return xor(atob(s), net.config().scramble); } catch (e) { return ''; } };
net.validKey = t => /^github_pat_[A-Za-z0-9_]{40,120}$/.test(String(t || '').trim());
net.loadKey = async force => {
  const cfg = net.config(); let cached = '';
  try { cached = localStorage.getItem(net.KEY_CACHE) || ''; } catch (e) {}
  if (cached && !force) { const t = net.unscramble(cached); if (net.validKey(t)) return t; }
  try {
    const r = await fetch(`https://raw.githubusercontent.com/${cfg.dataRepo}/${cfg.dataBranch}/${cfg.keyFile}?_=${Date.now()}`, { cache: 'no-store' });
    if (r.ok) { const j = await r.json(); const t = j && typeof j.k === 'string' ? net.unscramble(j.k) : ''; if (net.validKey(t)) { try { localStorage.setItem(net.KEY_CACHE, j.k); } catch (e) {} return t; } }
  } catch (e) {}
  const t = cached ? net.unscramble(cached) : ''; return force || !net.validKey(t) ? '' : t;
};
net.forgetKey = () => { try { localStorage.removeItem(net.KEY_CACHE); } catch (e) {} };
// Owner setup. The key must be a fine-grained GitHub key limited to the ASCEND-Online repository (Contents: read and write).
net.installKey = async tok => {
  tok = String(tok || '').trim(); const cfg = net.config(), name = cfg.dataRepo.split('/')[1];
  if (!net.validKey(tok)) throw fail('That is not a fine-grained GitHub key. It starts with github_pat_.', 'format');
  const h = { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + tok, 'X-GitHub-Api-Version': '2022-11-28' };
  const repo = await fetch(`https://api.github.com/repos/${cfg.dataRepo}`, { headers: h, cache: 'no-store' });
  if (repo.status === 401) throw fail('GitHub did not accept that key.', 'auth');
  if (!repo.ok) throw fail(`Create a public repository named ${name} first, then give the key access to it.`, 'repo');
  const rj = await repo.json(); if (rj && rj.private) throw fail(`${name} must be public, so players' apps can read it.`, 'private');
  const path = `https://api.github.com/repos/${cfg.dataRepo}/contents/${cfg.keyFile}`;
  const cur = await fetch(`${path}?ref=${encodeURIComponent(cfg.dataBranch)}`, { headers: h, cache: 'no-store' });
  const sha = cur.ok ? (await cur.json()).sha : undefined;
  const k = net.scramble(tok);
  const put = await fetch(path, { method: 'PUT', headers: Object.assign({ 'Content-Type': 'application/json' }, h), body: JSON.stringify({ message: 'Metanoia online key', content: net.b64text(JSON.stringify({ v: 1, k })), branch: cfg.dataBranch, sha }) });
  if (put.status === 403 || put.status === 404) throw fail(`The key needs Contents: Read and write on ${name}.`, 'perm');
  if (!put.ok) throw fail(`GitHub would not save the key (error ${put.status}).`, 'save');
  try { localStorage.setItem(net.KEY_CACHE, k); } catch (e) {}
  net.adapter = null; return true;
};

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
  } catch (e) { net.status = e && e.code === 'nokey' ? 'unconfigured' : 'error'; net.error = String((e && e.message) || e).slice(0, 160); }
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

/* ---------- adapter: GitHub (one signed file per player in ASCEND-Online, plus the index the game's Action builds) ----------
   p/<id>.json  { v: 2, body, sig }: body = { uid, pub, profile, out: [messages to other players, kept 7 days], at }
   i/<ASC-ID>.json  a signed claim that links a friend ID to a player, so new players can be found before the next index.
   Reads of other players' files use ETags, so a file that has not changed costs nothing against GitHub's hourly limit. */
const GH = 'https://api.github.com';
const cleanProfile = (p, extra) => { const out = {}; for (const k of O.publicFields) if (p && p[k] !== undefined) out[k] = p[k]; return Object.assign(out, extra || {}); };
net.adapters.github = async cfg => {
  const tok = await net.loadKey(); if (!tok) throw fail('Online play is not open yet.', 'nokey');
  if (!subtle()) throw fail('This device cannot sign messages, so online play is not available on it.', 'nocrypto');
  const etags = {}, cache = {}, shas = {};
  const api = async (path, opt = {}) => {
    const h = { Accept: opt.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', Authorization: 'Bearer ' + tok, 'X-GitHub-Api-Version': '2022-11-28' };
    if (opt.body) h['Content-Type'] = 'application/json';
    if (opt.etag && etags[path]) h['If-None-Match'] = etags[path];
    const res = await fetch(GH + path, { method: opt.method || 'GET', headers: h, body: opt.body ? JSON.stringify(opt.body) : undefined, cache: 'no-store' });
    if (res.status === 304) return { same: true, data: cache[path] };
    if (res.status === 401) { net.forgetKey(); net.adapter = null; throw fail('Online play is paused until the game owner renews its key.', 'auth'); }
    if (res.status === 403 || res.status === 429) throw fail('GitHub is busy right now. Your actions wait and send later.', 'busy');
    if (res.status === 404) return { data: null };
    if (res.status === 409 || res.status === 422) return { conflict: true };
    if (!res.ok) throw fail('GitHub error ' + res.status, 'http');
    let data; if (opt.raw) { const t = await res.text(); try { data = JSON.parse(t); } catch (e) { data = null; } } else data = res.status === 204 ? {} : await res.json();
    if (opt.etag) { const e = res.headers.get('ETag'); if (e) { etags[path] = e; cache[path] = data; } }
    return { data };
  };
  const file = p => `/repos/${cfg.dataRepo}/contents/${p}`, ref = `?ref=${encodeURIComponent(cfg.dataBranch)}`;
  const getSha = async p => { const r = await api(file(p) + ref); shas[p] = r.data && r.data.sha; return r.data; };
  const put = async (p, obj, msg) => {
    const doc = await net.seal(obj);
    for (let i = 0; i < 2; i++) {
      const body = { message: msg, content: net.b64text(JSON.stringify(doc)), branch: cfg.dataBranch }; if (shas[p]) body.sha = shas[p];
      const r = await api(file(p), { method: 'PUT', body });
      if (r.conflict) { await getSha(p); continue; } // the file changed on GitHub (or was damaged): take its new version number and write again
      shas[p] = r.data && r.data.content && r.data.content.sha; return true;
    }
    throw fail('GitHub would not save your update. It will try again later.', 'save');
  };
  // reads a player's signed file; returns { b, same } where b is the opened file or null
  const readPlayer = async uid => {
    if (!net.UID.test(String(uid))) return { b: null };
    const p = file(`p/${uid}.json`) + ref, r = await api(p, { raw: true, etag: true });
    if (r.same && cache[p + '#b'] !== undefined) return { b: cache[p + '#b'], same: true };
    const b = await net.unseal(r.data, uid); cache[p + '#b'] = b; return { b, same: false };
  };
  let me = null, index = null, indexAt = 0, polling = null, lastWrite = 0, writeTimer = null;
  const mine = { uid: null, pub: null, profile: null, out: [], at: null };
  const loadIndex = async force => {
    if (!force && index && Date.now() - indexAt < 60e3) return index;
    try { const r = await fetch(`https://raw.githubusercontent.com/${cfg.repo}/${cfg.branch}/players.json?t=${Math.floor(Date.now() / 60e3)}`, { cache: 'no-store' }); index = r.ok ? await r.json() : { players: [] }; }
    catch (e) { index = index || { players: [] }; }
    if (!index || !Array.isArray(index.players)) index = { players: [] };
    indexAt = Date.now(); return index;
  };
  const write = async () => {
    clearTimeout(writeTimer); writeTimer = null;
    const cut = A.now().getTime() - cfg.keepDays * 864e5;
    mine.out = mine.out.filter(m => Date.parse(m.at) > cut).slice(-150); mine.at = A.iso();
    await put(`p/${me.uid}.json`, mine, 'player update'); lastWrite = Date.now();
  };
  const pollOnce = async (uid, force) => {
    const o = on(), ix = await loadIndex(force);
    const who = new Set([...o.friends.map(f => f.uid), ...o.requests.out.map(r => r.uid), ...o.coops.filter(k => k.status === 'open').map(k => k.partner.uid)]);
    ix.players.forEach(p => { if (Array.isArray(p.pending) && p.pending.includes(uid)) who.add(p.uid); });
    who.delete(uid);
    for (const id of who) {
      const { b, same } = await readPlayer(id); if (!b || same || !Array.isArray(b.out)) continue;
      for (const m of b.out) if (m && m.to === uid && typeof m.id === 'string' && typeof m.type === 'string') await net.receive(Object.assign({}, m, { from: id }), id + ':' + m.id);
    }
  };
  const fromClaim = async pid => {
    const r = await api(file(`i/${pid}.json`) + ref, { raw: true }); const c = await net.unseal(r.data);
    return c && c.pid === pid ? c.uid : null;
  };
  return { name: 'github',
    init: async () => {
      if (me) return me;
      const uid = await net.ensureKey(), o = on();
      me = { uid }; mine.uid = uid; mine.pub = { x: o.key.pub.x, y: o.key.pub.y };
      const cur = await getSha(`p/${uid}.json`);
      if (cur && typeof cur.content === 'string') { try { const b = await net.unseal(JSON.parse(net.textb64(cur.content)), uid); if (b && Array.isArray(b.out)) mine.out = b.out.filter(m => m && typeof m.id === 'string'); } catch (e) {} }
      return me;
    },
    claimPid: async (pid, uid) => {
      if ((await loadIndex()).players.some(p => p.pid === pid && p.uid !== uid)) return false;
      const holder = await fromClaim(pid); if (holder && holder !== uid) return false;
      if (holder !== uid) { await getSha(`i/${pid}.json`); await put(`i/${pid}.json`, { uid, pub: mine.pub, pid, at: A.iso() }, 'claim ID'); }
      return true;
    },
    putProfile: async (uid, p) => {
      mine.profile = Object.assign(cleanProfile(p), { week: A.weekKey() });
      const wait = cfg.profileGap * 1000 - (Date.now() - lastWrite);
      if (!lastWrite || wait <= 0) return write();
      if (!writeTimer) writeTimer = setTimeout(() => write().catch(e => { net.error = String((e && e.message) || e).slice(0, 160); }), wait); // progress is published at most every few minutes
    },
    lookup: async pid => {
      const ix = (await loadIndex(true)).players.find(x => x.pid === pid);
      if (ix) return cleanProfile(ix, { uid: ix.uid, week: ix.week });
      const uid = await fromClaim(pid); if (!uid) return null;
      const { b } = await readPlayer(uid); return b && b.profile && b.profile.pid === pid ? cleanProfile(b.profile, { uid, week: b.profile.week }) : null;
    },
    send: async (to, msg) => { mine.out.push(Object.assign({}, msg, { id: A.uid(), to, at: A.iso() })); await write(); },
    listen: uid => {
      let stop = false, t = null;
      const tick = async () => { if (stop) return; polling = pollOnce(uid).catch(e => { net.error = String((e && e.message) || e).slice(0, 160); }); await polling; if (!stop) t = setTimeout(tick, cfg.poll * 1000); };
      t = setTimeout(tick, 0);
      return () => { stop = true; clearTimeout(t); clearTimeout(writeTimer); };
    },
    pollNow: async () => { if (polling) await polling; if (me) await pollOnce(me.uid, true); },
    flushNow: async () => { if (writeTimer) await write(); },
    ack: async () => {},
    board: async (week, n) => (await loadIndex(true)).players.filter(p => p.board && p.week === week).map(p => cleanProfile(p, { uid: p.uid, week: p.week }))
      .sort((a, b) => b.weekMissions - a.weekMissions).slice(0, n),
    profiles: async uids => {
      const out = [];
      for (const u of uids) {
        if (me && u === me.uid) { if (mine.profile) out.push(cleanProfile(mine.profile, { uid: u, week: mine.profile.week })); continue; }
        const { b } = await readPlayer(u); if (b && b.profile) out.push(cleanProfile(b.profile, { uid: u, week: b.profile.week }));
      }
      return out;
    }
  };
};

// Reconnect when the phone comes back online; publish progress now and then.
window.addEventListener('online', () => { if (A.state && on().enabled) net.start(); });
window.addEventListener('offline', () => { if (A.state && on().enabled) { net.stop(); refresh(); } });
})();
