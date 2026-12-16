/* ===== MODULE: net v5 — online play when the phone is connected =====
   Offline-first: everything works without the internet. When you switch online play on and the phone is connected,
   ASCEND signs in with your project's online service, publishes a small public profile (A.ONLINE.publicFields only),
   delivers friend requests, rallies and co-op missions through a per-player inbox, and reads the leaderboard.
   Actions taken offline wait in an outbox and are sent when the connection returns.
   Supabase is not used. The live adapter is Firebase (Authentication + Cloud Firestore), loaded from Google's CDN
   only when online play is on; the memory adapter runs the same flows in tests. See docs/ONLINE.md. */
(() => {
const O = A.ONLINE;
const net = A.net = { adapter: null, status: 'off', error: '', board: [], boardAt: null, unlisten: null, adapters: {}, busy: false };
const st = () => A.state, on = () => st().online;
const say = (msg, kind) => { if (A.ui && A.ui.toast) A.ui.toast(msg, kind); };
const refresh = () => { if (A.ui && A.ui.refresh && A.ui.current && ['social', 'board', 'home', 'familiar'].includes(A.ui.current.name)) A.ui.refresh(); };

/* ---------- configuration: a file next to index.html (config.js) or settings saved on this phone ---------- */
net.CFG_KEY = 'ascend.netconfig';
net.config = () => {
  if (window.ASCEND_ONLINE && window.ASCEND_ONLINE.apiKey) return window.ASCEND_ONLINE;
  try { const c = JSON.parse(localStorage.getItem(net.CFG_KEY) || 'null'); return c && c.apiKey && c.projectId ? c : null; } catch (e) { return null; }
};
// Accepts the config object Firebase shows in its console (JSON or the JavaScript snippet). Only known keys are kept.
net.saveConfig = text => {
  const KEYS = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'];
  let obj = null; const t = String(text || '').trim();
  try { obj = JSON.parse(t); } catch (e) {
    obj = {}; for (const k of KEYS) { const m = t.match(new RegExp(k + '\\s*:\\s*["\\\']([^"\\\']+)["\\\']')); if (m) obj[k] = m[1]; }
  }
  const out = {}; for (const k of KEYS) if (obj && typeof obj[k] === 'string' && obj[k].length < 200) out[k] = obj[k];
  if (!out.apiKey || !out.projectId) return false;
  try { localStorage.setItem(net.CFG_KEY, JSON.stringify(out)); } catch (e) { return false; }
  return true;
};
net.clearConfig = () => { try { localStorage.removeItem(net.CFG_KEY); } catch (e) {} };
net.pick = () => window.ASCEND_NET_ADAPTER || (net.config() ? 'firebase' : null);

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
    case 'coopPart': { const r = E.coopPartner(msg.cid, msg.at); if (r && r.granted > 0) { say(`Co-op mission done together · +${r.granted} EXP`, 'gold'); if (A.ui) A.ui.events(r.events); } break; }
    default: break;
  }
  o.seen[id] = 1; const ks = Object.keys(o.seen); if (ks.length > 300) ks.slice(0, ks.length - 300).forEach(k => delete o.seen[k]);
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

/* ---------- adapter: Firebase (Authentication + Cloud Firestore). Rules: firestore.rules ---------- */
net.adapters.firebase = async cfg => {
  if (!cfg) throw new Error('Online play is not set up yet');
  const v = O.sdk, base = `https://www.gstatic.com/firebasejs/${v}/`;
  const [appM, authM, fsM] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-firestore.js')]);
  const app = appM.getApps().length ? appM.getApp() : appM.initializeApp(cfg);
  const auth = authM.getAuth(app), db = fsM.getFirestore(app);
  const { doc, getDoc, setDoc, runTransaction, collection, addDoc, deleteDoc, onSnapshot, query, where, orderBy, limit, getDocs, serverTimestamp, documentId } = fsM;
  return { name: 'firebase',
    init: async () => {
      if (!auth.currentUser) await new Promise(res => { const u = authM.onAuthStateChanged(auth, () => { u(); res(); }); });
      if (!auth.currentUser) await authM.signInAnonymously(auth);
      return { uid: auth.currentUser.uid };
    },
    claimPid: async (pid, uid) => runTransaction(db, async tx => {
      const ref = doc(db, 'pids', pid), cur = await tx.get(ref);
      if (cur.exists()) return cur.data().uid === uid;
      tx.set(ref, { uid }); return true;
    }),
    putProfile: async (uid, p) => setDoc(doc(db, 'players', uid), Object.assign({}, p, { week: A.weekKey(), ts: serverTimestamp() })),
    lookup: async pid => {
      const ref = await getDoc(doc(db, 'pids', pid)); if (!ref.exists()) return null;
      const uid = ref.data().uid, pl = await getDoc(doc(db, 'players', uid)); return pl.exists() ? Object.assign({ uid }, pl.data()) : null;
    },
    send: async (to, msg) => addDoc(collection(db, 'inbox', to, 'msgs'), Object.assign({}, msg, { from: auth.currentUser.uid, at: A.iso(), ts: serverTimestamp() })),
    listen: (uid, fn) => onSnapshot(collection(db, 'inbox', uid, 'msgs'), snap => snap.docChanges().forEach(ch => { if (ch.type === 'added') fn(ch.doc.data(), ch.doc.id); })),
    ack: async (uid, id) => deleteDoc(doc(db, 'inbox', uid, 'msgs', id)),
    board: async (week, n) => (await getDocs(query(collection(db, 'players'), where('board', '==', true), where('week', '==', week), orderBy('weekMissions', 'desc'), limit(n)))).docs.map(d => Object.assign({ uid: d.id }, d.data())),
    profiles: async uids => {
      const out = [];
      for (let i = 0; i < uids.length; i += 10) { const q = query(collection(db, 'players'), where(documentId(), 'in', uids.slice(i, i + 10))); (await getDocs(q)).docs.forEach(d => out.push(Object.assign({ uid: d.id }, d.data()))); }
      return out;
    }
  };
};

// Reconnect when the phone comes back online; publish progress now and then.
window.addEventListener('online', () => { if (A.state && on().enabled) net.start(); });
window.addEventListener('offline', () => { if (A.state && on().enabled) { net.stop(); refresh(); } });
})();
