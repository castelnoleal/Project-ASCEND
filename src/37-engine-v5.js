/* ===== MODULE: engine v5 — the familiar, online play (local side), co-op missions and rallies =====
   Game rewards never write to finance records. Nothing here sends data anywhere: the network layer (39-net-v5)
   reads E.publicProfile(), which only ever holds the fields listed in A.ONLINE.publicFields. */
(() => {
const F = A.FAMILIAR, O = A.ONLINE;

/* ---------- save format: additive v5 fields ---------- */
const freshV4 = A.fresh;
A.fresh = () => {
  const s = freshV4();
  s.familiar = null; s.memorial = [];
  s.online = { enabled: false, board: false, pid: null, uid: null, friends: [], requests: { in: [], out: [] }, coops: [], rallies: { received: [], sent: {} },
    outbox: [], lastSync: null, seen: {}, key: null };
  Object.assign(s.settings, { clickSound: true });
  return s;
};
const normalizeV4 = A.normalize;
A.normalize = s => {
  normalizeV4(s);
  if (!Array.isArray(s.memorial)) s.memorial = [];
  const o = s.online;
  ['friends', 'coops', 'outbox'].forEach(k => { if (!Array.isArray(o[k])) o[k] = []; });
  if (!o.requests || typeof o.requests !== 'object') o.requests = { in: [], out: [] };
  ['in', 'out'].forEach(k => { if (!Array.isArray(o.requests[k])) o.requests[k] = []; });
  if (!o.rallies || typeof o.rallies !== 'object') o.rallies = { received: [], sent: {} };
  if (!Array.isArray(o.rallies.received)) o.rallies.received = [];
  if (!o.rallies.sent || typeof o.rallies.sent !== 'object') o.rallies.sent = {};
  // a player's online identity is a signing key made on the phone; an ID left from an older build without one is replaced
  if (!o.key || typeof o.key !== 'object' || !o.key.pub || !o.key.priv) { o.key = null; if (o.uid && !/^a[0-9a-f]{24}$/.test(String(o.uid))) o.uid = null; }
  delete o.gist; delete o.login;
  const f = s.familiar;
  if (f) { f.health = A.clamp(Number(f.health) || 0, 0, 100); f.affinity = A.clamp(Number(f.affinity) || 0, 0, 100); if (!Array.isArray(f.log)) f.log = []; }
  return s;
};

/* ---------- small helpers ---------- */
const dayOf = iso => { try { return A.dayKey(new Date(iso)); } catch (e) { return null; } };
const expOn = d => S().rewards.reduce((n, r) => n + (r.day === d && r.src !== 'migration' && r.src !== 'achievement' ? r.exp || 0 : 0), 0);
const missionsOn = d => S().rewards.filter(r => r.day === d && (r.src === 'challenge' || r.src === 'coop')).length;
const failsOn = d => S().failures.filter(x => dayOf(x.at) === d).length;
const flog = (f, text, kind = 'info', day = A.today()) => { f.log.unshift({ day, kind, text }); if (f.log.length > 40) f.log.length = 40; };

/* ---------- the familiar ---------- */
E.familiarUnlocked = () => E.levelInfo().level >= F.unlockLevel;
E.familiar = () => S().familiar;
E.familiarAlive = () => { const f = S().familiar; return !!(f && (f.status === 'alive' || f.status === 'fading')); };
// Choose a species and a name. The egg hatches after A.FAMILIAR.hatchDays days of real progress.
E.adoptFamiliar = (species, name) => {
  const s = S(); if (!E.familiarUnlocked() || !F.species[species]) return null;
  if (s.familiar && s.familiar.status !== 'fallen') return null;
  const sp = F.species[species];
  s.familiar = { id: A.uid(), species, name: String(name || sp.name).trim().slice(0, 18) || sp.name, status: 'egg', eggAt: A.iso(), incubate: 0, hatchedAt: null,
    health: 80, affinity: 0, neglect: 0, lastDay: A.addDays(A.today(), -1), fadingAt: null, revive: 0, petDay: null, base: null, log: [] };
  flog(s.familiar, 'An egg appeared. It is warm to the touch.', 'egg');
  return s.familiar;
};
E.renameFamiliar = name => { const f = S().familiar; const n = String(name || '').trim().slice(0, 18); if (!f || !n) return false; f.name = n; return true; };
E.familiarAge = f => f && f.hatchedAt ? Math.max(0, A.daysBetween(f.hatchedAt, A.today())) : 0;
E.familiarStage = f => {
  if (!f || f.status === 'egg') return null;
  const age = E.familiarAge(f); let st = F.stages[0];
  for (const x of F.stages) if (f.affinity >= x.affinity && age >= x.age) st = x;
  return st;
};
E.familiarMood = f => {
  if (!f) return null;
  if (f.status === 'fading') return { id: 'fading', label: 'Fading', line: `It is fading. Finish ${Math.max(0, F.reviveMissions - f.revive)} more mission${F.reviveMissions - f.revive === 1 ? '' : 's'} before ${A.fmtDay(A.addDays(f.fadingAt, F.grace))} to bring it back.` };
  if (f.status === 'fallen') return { id: 'fallen', label: 'Fallen', line: 'It is gone. It stayed with you as long as it could.' };
  if (f.status === 'egg') return { id: 'egg', label: 'Egg', line: `It hatches after ${Math.max(0, F.hatchDays - f.incubate)} more day${F.hatchDays - f.incubate === 1 ? '' : 's'} of real progress.` };
  const today = expOn(A.today()), h = A.clamp(f.health + (today >= F.activeExp ? 6 : 0), 0, 100);
  return F.moods.find(m => h >= m.min) || F.moods[F.moods.length - 1];
};
// Stats grow from the attributes you train after it hatches, plus its bond with you and its stage.
E.familiarStats = f => {
  if (!f || f.status === 'egg' || !f.base) return null;
  const sp = F.species[f.species], at = S().attributes, st = F.stages.indexOf(E.familiarStage(f) || F.stages[0]);
  const weak = f.status === 'fading' ? 0.4 : f.health < 30 ? 0.75 : 1, out = {};
  for (const [k, attrs] of Object.entries(sp.stats)) {
    const grown = attrs.reduce((n, a) => n + Math.max(0, (at[a] || 0) - (f.base[a] || 0)), 0);
    out[k] = Math.round((6 + grown * 1.5 + f.affinity / 5 + st * 4) * weak);
  }
  return out;
};
// Its share in battle: a percentage of extra damage on missions against a Sin (never extra EXP).
E.familiarDmg = () => {
  const f = S().familiar; if (!f || f.status !== 'alive') return 0;
  const st = E.familiarStage(f); return st ? st.dmg * (f.health < 30 ? 0.5 : 1) : 0;
};
const hatch = (f, day) => {
  f.status = 'alive'; f.hatchedAt = day; f.health = 80; f.base = Object.assign({}, S().attributes);
  flog(f, `${f.name} hatched.`, 'hatch', day); return { type: 'familiar', what: 'hatch', name: f.name, species: f.species };
};
// Judge one finished day: progress feeds it, neglect and failed missions hurt it.
const judgeDay = (f, d, evs) => {
  const exp = expOn(d), fails = failsOn(d), ms = missionsOn(d);
  if (f.status === 'egg') { if (exp >= F.activeExp) { f.incubate++; if (f.incubate >= F.hatchDays) evs.push(hatch(f, d)); } return; }
  if (f.status === 'fading') {
    // missions while fading are counted live in E.grant, so they are not counted again here
    if (f.revive >= F.reviveMissions) { f.status = 'alive'; f.health = 30; f.neglect = 0; f.affinity = Math.floor(f.affinity / 2); f.fadingAt = null; flog(f, `${f.name} came back to you.`, 'revive', d); evs.push({ type: 'familiar', what: 'revive', name: f.name }); }
    else if (A.daysBetween(f.fadingAt, d) >= F.grace) fall(f, d, evs);
    return;
  }
  if (f.status !== 'alive') return;
  const st0 = E.familiarStage(f);
  if (exp >= F.activeExp) { f.health += 6 + Math.min(6, Math.floor(exp / 40)); f.affinity += 1 + Math.min(3, Math.floor(exp / 50)); f.neglect = 0; }
  else if (exp > 0) { f.health += 1; f.neglect = 0; }
  else { f.neglect++; f.health -= 8 + 4 * Math.min(f.neglect, 4); }
  if (fails) { f.health -= 5 * Math.min(fails, 3); f.affinity -= Math.min(fails, 3); }
  f.health = A.clamp(f.health, 0, 100); f.affinity = A.clamp(f.affinity, 0, 100);
  const st1 = E.familiarStage(f);
  if (st0 && st1 && st1 !== st0 && F.stages.indexOf(st1) > F.stages.indexOf(st0)) { flog(f, `${f.name} grew into a ${st1.name}.`, 'grow', d); evs.push({ type: 'familiar', what: 'grow', name: f.name, stage: st1.name }); }
  if (f.neglect === 2) flog(f, `${f.name} waited for you all day.`, 'warn', d);
  if (f.health <= 0 && f.neglect >= F.fallAfter) { f.status = 'fading'; f.fadingAt = d; f.revive = 0; flog(f, `${f.name} is fading.`, 'fade', d); evs.push({ type: 'familiar', what: 'fading', name: f.name }); }
  else if (f.health < 30 && f.neglect >= 3) evs.push({ type: 'familiar', what: 'weak', name: f.name });
};
const fall = (f, d, evs) => {
  f.status = 'fallen'; f.fellOn = d;
  const st = E.familiarStage(Object.assign({}, f, { status: 'alive' }));
  S().memorial.unshift({ name: f.name, species: f.species, stage: st ? st.name : 'Hatchling', affinity: f.affinity, from: f.hatchedAt, to: d });
  if (S().memorial.length > 20) S().memorial.length = 20;
  flog(f, `${f.name} fell.`, 'fall', d); evs.push({ type: 'familiar', what: 'fall', name: f.name });
};
// Catch up on every day since the last check (up to 60). Returns events for the UI.
E.familiarSync = () => {
  const f = S().familiar, evs = []; if (!f || f.status === 'fallen') return evs;
  const y = A.addDays(A.today(), -1); let d = f.lastDay ? A.addDays(f.lastDay, 1) : y, n = 0;
  if (A.daysBetween(d, y) > 60) d = A.addDays(y, -59);
  while (d <= y && n < 61) { judgeDay(f, d, evs); if (f.status === 'fallen') break; d = A.addDays(d, 1); n++; }
  f.lastDay = y;
  return evs;
};
// Once a day you can spend a moment with it: a small bond, never EXP.
E.petFamiliar = () => {
  const f = S().familiar, t = A.today(); if (!f || f.status !== 'alive' || f.petDay === t) return false;
  f.petDay = t; f.affinity = A.clamp(f.affinity + 1, 0, 100); return true;
};
// A new egg can be adopted once a familiar has fallen.
E.canAdopt = () => E.familiarUnlocked() && (!S().familiar || S().familiar.status === 'fallen');

/* ---------- online: identity and public profile ---------- */
const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
E.makePid = () => {
  const b = new Uint8Array(8); try { crypto.getRandomValues(b); } catch (e) { for (let i = 0; i < 8; i++) b[i] = Math.random() * 256 | 0; }
  const c = Array.from(b, x => B32[x % 32]).join(''); return `${O.idPrefix}-${c.slice(0, 4)}-${c.slice(4, 8)}`;
};
E.validPid = p => new RegExp(`^${O.idPrefix}-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$`).test(String(p || '').toUpperCase().trim());
E.normPid = p => String(p || '').toUpperCase().replace(/\s+/g, '').replace(/O/g, '0').replace(/[IL]/g, '1').replace(/U/g, 'V').trim();
E.ensurePid = () => { const o = S().online; if (!o.pid) o.pid = E.makePid(); return o.pid; };
E.weekMissions = () => { const wk = A.weekKey(); return S().rewards.filter(r => (r.src === 'challenge' || r.src === 'coop') && A.weekKey(A.parseDay(r.day)) === wk).length; };
// The ONLY data that ever leaves the phone, and only when online play is switched on.
E.publicProfile = () => {
  const s = S(), L = E.levelInfo(), f = s.familiar, st = f ? E.familiarStage(f) : null;
  const p = { pid: E.ensurePid(), name: String(s.profile.name || 'Player').slice(0, 24), level: L.level, rank: E.rank(L.level), title: s.profile.title ? String(s.profile.title).slice(0, 40) : '',
    streak: E.streakNow(), weekMissions: E.weekMissions(), familiar: f && f.status === 'alive' && st ? `${f.species}:${st.id}` : '', board: !!s.online.board, updatedAt: A.iso() };
  return Object.fromEntries(O.publicFields.map(k => [k, p[k]]));
};

/* ---------- online: friends ---------- */
E.friend = uid => S().online.friends.find(x => x.uid === uid);
E.addFriend = p => {
  const o = S().online; if (!p || !p.uid || p.uid === o.uid || E.friend(p.uid)) return false;
  o.friends.push({ uid: p.uid, pid: p.pid, name: String(p.name || 'Player').slice(0, 24), level: p.level || 1, since: A.iso() });
  o.requests.in = o.requests.in.filter(r => r.uid !== p.uid); o.requests.out = o.requests.out.filter(r => r.uid !== p.uid);
  return true;
};
E.removeFriend = uid => { const o = S().online, n = o.friends.length; o.friends = o.friends.filter(x => x.uid !== uid); return o.friends.length < n; };

/* ---------- online: rallies (a friend cheers you on) ---------- */
// A rally adds a quarter more damage to your next mission against a Sin. It never gives EXP, so it cannot be farmed for levels.
E.rallyReceive = r => {
  const o = S().online; if (!r || !r.id || o.rallies.received.some(x => x.id === r.id)) return false;
  if (!E.friend(r.from)) return false;
  o.rallies.received.push({ id: r.id, from: r.from, name: String(r.name || 'A friend').slice(0, 24), at: r.at || A.iso(), used: null });
  if (o.rallies.received.length > 300) o.rallies.received.splice(0, o.rallies.received.length - 300);
  return true;
};
E.ralliesUsedToday = () => S().online.rallies.received.filter(x => x.used === A.today()).length;
E.rallyReady = () => E.ralliesUsedToday() < O.rallyPerDay ? S().online.rallies.received.find(x => !x.used) || null : null;
E.canRally = uid => !!E.friend(uid) && S().online.rallies.sent[uid] !== A.today();
E.markRallySent = uid => { if (!E.canRally(uid)) return false; S().online.rallies.sent[uid] = A.today(); return true; };

/* ---------- online: co-op missions ---------- */
const coopChallenge = (k, tpl) => ({ id: A.uid(), title: tpl[0], desc: 'A co-op mission. You both have to finish it.', cat: tpl[1], cad: 'daily', diff: 'normal', attr: tpl[2],
  verify: null, input: null, proof: false, source: 'coop', coopId: k.id, once: true, deadline: k.deadline, status: 'active', mainId: null, doneKeys: [], createdAt: A.iso() });
E.coopOpen = () => S().online.coops.filter(k => k.status === 'open');
// Start a co-op mission with a friend from one of the templates in A.COOP.
E.coopCreate = (uid, ti) => {
  const s = S(), fr = E.friend(uid), tpl = A.COOP[ti]; if (!fr || !tpl || E.coopOpen().length >= O.coopOpen) return null;
  const k = { id: A.uid(), tpl: ti, title: tpl[0], cat: tpl[1], exp: tpl[3], host: s.online.uid, partner: { uid: fr.uid, pid: fr.pid, name: fr.name },
    mine: null, theirs: null, deadline: new Date(A.now().getTime() + O.coopHours * 3600e3).toISOString(), status: 'open', createdAt: A.iso(), cid: null };
  const c = coopChallenge(k, tpl); k.cid = c.id; s.challenges.push(c); s.online.coops.push(k); return k;
};
// A co-op mission a friend started with you arrives from the network.
E.coopReceive = r => {
  const s = S(); if (!r || !r.id || s.online.coops.some(k => k.id === r.id)) return null;
  const fr = E.friend(r.from), tpl = A.COOP[r.tpl]; if (!fr || !tpl || E.coopOpen().length >= O.coopOpen) return null;
  if (new Date(r.deadline) <= A.now()) return null;
  const k = { id: r.id, tpl: r.tpl, title: tpl[0], cat: tpl[1], exp: tpl[3], host: r.from, partner: { uid: fr.uid, pid: fr.pid, name: fr.name },
    mine: null, theirs: null, deadline: r.deadline, status: 'open', createdAt: A.iso(), cid: null };
  const c = coopChallenge(k, tpl); k.cid = c.id; s.challenges.push(c); s.online.coops.push(k); return k;
};
// Both parts done: the shared bonus is granted once, through the normal reward gate (so the daily cap applies).
const coopSettle = k => {
  if (k.status !== 'open' || !k.mine || !k.theirs) return null;
  k.status = 'done'; k.doneAt = A.iso();
  return E.grant({ key: 'coop:' + k.id, src: 'coop', ref: k.id, exp: k.exp, attr: A.COOP[k.tpl][2], attrGain: 1, capped: true, label: 'Co-op: ' + k.title, cat: k.cat });
};
E.coopPartner = (id, at) => { const k = S().online.coops.find(x => x.id === id); if (!k || k.status !== 'open' || k.theirs) return null; k.theirs = at || A.iso(); return coopSettle(k) || { granted: 0, reason: 'waiting', events: [] }; };
E.coopSweep = () => {
  const s = S(), out = [];
  for (const k of s.online.coops) if (k.status === 'open' && new Date(k.deadline) <= A.now()) {
    k.status = 'expired'; const c = s.challenges.find(x => x.id === k.cid); if (c && c.status === 'active') { c.status = 'expired'; A.touch(c); } out.push(k);
  }
  return out;
};

/* ---------- hooks into the reward gate ---------- */
const grantV4 = E.grant;
E.grant = o => {
  const s = S(), boss = E.currentFoe && E.currentFoe();
  // the familiar and a friend's rally add damage against a Sin, never EXP
  if (boss && !E.NO_DMG.has(o.src) && o.src === 'challenge') {
    const base = Math.max(0, Math.round(o.exp || 0)); let extra = 0;
    extra += Math.round(base * E.familiarDmg());
    const r = E.rallyReady(); if (r) { r.used = A.today(); extra += Math.round(base * O.rallyDmg); o = Object.assign({}, o, { rally: r.name }); }
    if (extra) o = Object.assign({}, o, { bonusDmg: (o.bonusDmg || 0) + extra });
  }
  const res = grantV4(o);
  const f = s.familiar;
  if (res.granted > 0 && f && f.status === 'fading' && (o.src === 'challenge' || o.src === 'coop')) {
    f.revive++;
    if (f.revive >= A.FAMILIAR.reviveMissions) { f.status = 'alive'; f.health = 30; f.neglect = 0; f.affinity = Math.floor(f.affinity / 2); f.fadingAt = null; flog(f, `${f.name} came back to you.`, 'revive'); res.events.push({ type: 'familiar', what: 'revive', name: f.name }); }
  }
  if (o.rally) res.rally = o.rally;
  // keep the public profile (level, streak, missions this week) fresh for allies and the board
  if (res.granted > 0 && s.online && s.online.enabled && A.net) A.net.queue('profile', {});
  return res;
};
const completeV4 = E.completeChallenge;
E.completeChallenge = id => {
  const c = S().challenges.find(x => x.id === id);
  if (c && c.source === 'coop') { const k = S().online.coops.find(x => x.id === c.coopId); if (k && k.status !== 'open') return { granted: 0, reason: 'duplicate', events: [] }; }
  const r = completeV4(id);
  if (c && c.source === 'coop' && E.isDone(c)) {
    const k = S().online.coops.find(x => x.id === c.coopId);
    if (k && !k.mine) { k.mine = A.iso(); r.coop = k; const b = coopSettle(k); if (b) { r.events.push(...b.events); r.coopBonus = b.granted; } if (A.net) A.net.queue('coopPart', { id: k.id, at: k.mine }); }
  }
  return r;
};
// Co-op missions expire quietly: a partner who runs out of time never hands a Sin a free heal.
const sweepV4 = E.sweepExpired;
E.sweepExpired = () => { E.coopSweep(); return sweepV4(); };
})();
