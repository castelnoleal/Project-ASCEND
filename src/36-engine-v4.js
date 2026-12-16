/* ===== MODULE: engine v4 — elites and boss phases, mission archive and briefings, time, calendar, reports,
   Lockdown, plans and entitlements, billing and AI interfaces, sync adapter =====
   Game rewards never write to finance records; finance figures here are read-only summaries. */

/* ---------- save format: additive v4 fields (same schema family, older saves fill in) ---------- */
const freshV3 = A.fresh;
A.fresh = () => {
  const s = freshV3();
  Object.assign(s.settings, { clock24: false, music: true, vol: { music: 0.45, sfx: 0.8, voice: 1 },
    lockdown: { on: false, minutes: 15, onFail: true, onGiveUp: true, perDay: 2 } });
  s.lockdown = { until: null, startedAt: null, reason: '', log: [] };
  s.account = { plan: 'free', provider: null, sub: null, purchases: [], history: [], cosmetics: [], equipped: {} };
  s.ai = { consent: {}, consentAt: null, usage: [] };
  return s;
};
const normalizeV3 = A.normalize;
A.normalize = s => {
  const firstV4 = !(s.meta && s.meta.v4);
  normalizeV3(s);
  if (firstV4) {
    s.meta.v4 = A.iso();
    // Main missions from before v4 were already accepted; only new ones get a briefing to accept.
    s.mains.forEach(m => { if (!m.acceptedAt) m.acceptedAt = m.createdAt || s.meta.v4; });
  }
  if (!Array.isArray(s.lockdown.log)) s.lockdown.log = [];
  ['purchases', 'history', 'cosmetics'].forEach(k => { if (!Array.isArray(s.account[k])) s.account[k] = []; });
  if (!Array.isArray(s.ai.usage)) s.ai.usage = [];
  return s;
};

/* ---------- the reward ledger now keeps the area of life (for the calendar and reports) ---------- */
const grantV3 = E.grant;
E.grant = o => {
  const s = S();
  if (E.lockActive() && o.src !== 'achievement' && o.src !== 'migration') return { granted: 0, reason: 'locked', events: [] };
  const n = s.rewards.length, before = E.currentFoe(), ph0 = before ? E.phaseOf(before) : 0;
  const r = grantV3(o);
  for (let i = n; i < s.rewards.length; i++) if (!s.rewards[i].cat) s.rewards[i].cat = s.rewards[i].key === o.key && o.cat ? o.cat : s.rewards[i].attr ? E.attrCat(s.rewards[i].attr) : null;
  // A Sin changes phase at two thirds and one third of its health.
  if (before && before.foe.kind === 'Sin' && r.damage && !r.damage.defeated) {
    const now = E.currentFoe(), ph = now ? E.phaseOf(now) : 0;
    if (now && now.stage === before.stage && ph > ph0) { now.b.phase = ph; r.events.push({ type: 'phase', sin: now.sin.id, phase: ph, line: A.ARENAS[now.sin.id].phase[ph - 2] }); }
  }
  return r;
};
const reasonV3 = E.reasonText;
E.reasonText = r => r === 'locked' ? 'Lockdown is on, so no EXP until it ends' : reasonV3(r);
E.catOf = r => r.cat || (r.attr ? E.attrCat(r.attr) : null);

/* ---------- bosses: underlings, an elite, the companion, then the Sin in three phases ---------- */
const foesV3 = E.foes;
E.foes = sin => {
  const b = S().bosses[sin.id], k = (b && b.scale) || 1, F4 = A.FORCES[sin.id];
  return foesV3(sin).map((f, i) => {
    const kind = i === 2 ? 'Elite' : f.kind, hp = Math.round(f.hp * (i === 2 ? 1.6 : 1) * k);
    const look = i < 3 ? F4.foes[i] : i === 3 ? F4.companion : { shape: sin.id, cls: sin.title, attack: A.ARENAS[sin.id].attacks[0], move: A.ARENAS[sin.id].personality, sound: 'boss' };
    return Object.assign({}, f, look, { kind, hp, rel: i < 4 ? F4.rel[i] : 'The Sin itself.', threat: E.threat(sin, i) });
  });
};
E.threat = (sin, i) => A.THREAT[Math.min(A.THREAT.length - 1, A.SINS.indexOf(sin) + [0, 0, 1, 2, 3][i])];
// Difficulty grows with progress: a Sin met later in the game is tougher, fixed when it first appears.
E.boss = id => {
  const s = S();
  if (!s.bosses[id]) {
    const sin = A.SIN[id], L = E.levelInfo().level;
    s.bosses[id] = { stage: 0, hp: 0, dealt: 0, heals: 0, startedAt: A.iso(), defeatedAt: null, phase: 1, scale: Math.round(Math.min(1.6, 1 + 0.03 * Math.max(0, L - sin.level)) * 100) / 100 };
    s.bosses[id].hp = E.foes(sin)[0].hp;
  }
  return s.bosses[id];
};
E.phaseOf = cur => { if (!cur || cur.foe.kind !== 'Sin') return 0; const p = cur.hp / cur.max; return p > 2 / 3 ? 1 : p > 1 / 3 ? 2 : 3; };
E.encounter = () => { const cur = E.currentFoe(); return cur ? Object.assign({}, cur, { arena: A.ARENAS[cur.sin.id], phase: E.phaseOf(cur) }) : null; };

/* ---------- missions: acceptance, archive, abandon ---------- */
E.acceptMain = id => { const m = S().mains.find(x => x.id === id); if (!m || m.acceptedAt) return false; m.acceptedAt = A.iso(); A.touch(m); return true; };
E.setMainStatus = (id, status) => {
  const s = S(), m = s.mains.find(x => x.id === id); if (!m || !['active', 'paused', 'abandoned'].includes(status)) return null;
  m.status = status; m[status + 'At'] = A.iso(); if (status !== 'active') m.primary = false; A.touch(m);
  // An abandoned mission's sub-missions and challenges pause with it; restoring it brings them back.
  const subS = status === 'abandoned' ? 'paused' : null;
  if (subS) { s.subs.filter(x => x.mainId === id && x.status === 'active').forEach(x => { x.status = 'paused'; x.pausedBy = 'main'; A.touch(x); });
    s.challenges.filter(c => c.mainId === id && c.status === 'active').forEach(c => { c.status = 'paused'; c.pausedBy = 'main'; A.touch(c); }); }
  if (status === 'active') { s.subs.filter(x => x.mainId === id && x.pausedBy === 'main').forEach(x => { x.status = 'active'; delete x.pausedBy; });
    s.challenges.filter(c => c.mainId === id && c.pausedBy === 'main').forEach(c => { c.status = 'active'; delete c.pausedBy; }); }
  if (!E.primaryMain() && s.mains.some(x => x.status === 'active')) E.setPrimary((s.mains.find(x => x.status === 'active' && x.id === id) || s.mains.find(x => x.status === 'active')).id);
  return m;
};
E.ARCHIVE_STATUS = { done: 'Completed', failed: 'Failed', paused: 'Paused', abandoned: 'Abandoned', removed: 'Removed' };
E.archive = (filter = 'all') => {
  const s = S(), out = [];
  s.mains.forEach(m => { if (m.status !== 'active') out.push({ kind: 'Main', id: m.id, title: m.title, status: m.status, cat: m.cat, at: m.completedAt || m.abandonedAt || m.pausedAt || m.updatedAt || m.createdAt }); });
  s.subs.forEach(x => { if (x.status === 'done' || (x.status === 'paused' && !x.pausedBy)) out.push({ kind: 'Sub', id: x.id, title: x.title, status: x.status, cat: E.catOfSub(x), at: x.completedAt || x.updatedAt, ref: x.mainId }); });
  s.challenges.forEach(c => { if (c.status === 'failed' || c.status === 'removed' || (c.status === 'paused' && !c.pausedBy) || (c.status === 'done' && c.once !== false)) out.push({ kind: c.source === 'sin' ? 'Sin attack' : 'Challenge', id: c.id, title: c.title, status: c.status, cat: c.cat, at: c.failedAt || c.completedAt || c.updatedAt || c.createdAt }); });
  return out.filter(x => filter === 'all' || x.status === filter).sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));
};
E.briefing = m => {
  const s = S(), subs = s.subs.filter(x => x.mainId === m.id && x.status !== 'removed'), active = subs.filter(x => x.status === 'active' || x.status === 'done' || x.status === 'paused');
  const f = { easy: 0.7, normal: 1, hard: 1.4 }[m.difficulty || 'normal'] || 1, perSub = Math.round(E.RULES.sub * f);
  const weeks = Math.max(2, Math.round(active.length * ({ easy: 1, normal: 1.5, hard: 2 }[m.difficulty || 'normal'] || 1.5)));
  const cat = A.CATS[m.cat] || A.CATS.custom;
  return {
    objective: m.goal || m.title, significance: m.why || `This is the area you chose to grow first: ${cat.blurb.toLowerCase()}. Progress here moves your ${A.ATTRS[cat.attr]} attribute.`,
    difficulty: { easy: 'Easy', normal: 'Normal', hard: 'Hard' }[m.difficulty || 'normal'], duration: `About ${weeks} weeks at a steady pace`,
    milestones: active.map(x => ({ id: x.id, title: x.title, status: x.status, prog: E.subProgress(x) })), reserve: subs.filter(x => x.status === 'suggested').length,
    activities: s.challenges.filter(c => c.mainId === m.id && c.status === 'active').slice(0, 4).map(c => c.title),
    completion: 'Finish every active sub-mission, then confirm the mission is complete. You choose when it is done.',
    rewards: { main: E.RULES.main, perSub, subs: active.length, attr: A.ATTRS[cat.attr] }, prog: E.mainProgress(m)
  };
};

/* ---------- time ---------- */
const pad2 = n => String(n).padStart(2, '0');
A.DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
A.MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
E.tz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local time'; } catch (e) { return 'Local time'; } };
E.fmtTime = (d, h24) => { const H = d.getHours(), M = pad2(d.getMinutes()); if (h24) return pad2(H) + ':' + M; return ((H + 11) % 12 + 1) + ':' + M + (H < 12 ? ' AM' : ' PM'); };
E.clock = () => { const d = A.now(), h24 = !!(S().settings && S().settings.clock24);
  return { time: E.fmtTime(d, h24), weekday: A.DOW[d.getDay()], date: `${A.MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`, short: `${A.DOW[d.getDay()].slice(0, 3)} · ${A.MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}`, tz: E.tz() }; };
const isoDay = iso => iso ? A.dayKey(new Date(iso)) : null;

/* ---------- calendar: every record of the day, from the source data ---------- */
E.CAL = { mission: ['Missions', 'flag', '#4fc3ff'], finance: ['Finance', 'wallet', '#4fd6a0'], health: ['Fitness & health', 'heart', '#ff8fa3'], study: ['Study', 'book', '#b48cff'],
  habit: ['Habits & rituals', 'repeat', '#5ad1c8'], mind: ['Mind & heart', 'brain', '#f7a8d8'], boss: ['Boss battles', 'crown', '#ff4d6d'], ach: ['Achievements', 'trophy', '#f6c65b'],
  due: ['Deadlines & reminders', 'clock', '#ffb547'] };
E.dayLog = day => {
  const s = S(), out = [], add = (type, title, at, extra) => out.push(Object.assign({ type, title, at: at || null }, extra || {}));
  s.rewards.filter(r => r.day === day && ['challenge', 'sub', 'main', 'task', 'todo'].includes(r.src)).forEach(r => add('mission', r.label || 'Mission', r.at, { exp: r.exp, cat: E.catOf(r), src: r.src }));
  s.rewards.filter(r => r.day === day && r.src === 'boss').forEach(r => add('boss', r.label, r.at, { exp: r.exp }));
  s.finance.transactions.filter(t => t.date === day).forEach(t => add('finance', `${t.type === 'income' ? 'Income' : t.type === 'expense' ? 'Spent' : 'Transfer'} ${A.money(t.amount)} · ${t.description || t.category || ''}`, t.updatedAt, { amount: t.amount, tx: t.type }));
  s.finance.goals.filter(g => g.date === day).forEach(g => add('due', 'Savings goal date: ' + g.name, null, { upcoming: day >= A.today() }));
  s.health.logs.filter(l => l.date === day).forEach(l => add('health', `${(A.HEALTH_TYPES[l.type] || [l.type])[0]} · ${l.value} ${(A.HEALTH_TYPES[l.type] || ['', ''])[1]}`, l.at));
  s.learning.sessions.filter(x => x.date === day).forEach(x => add('study', `${x.subject} · ${x.minutes} min`, x.at));
  s.habits.forEach(h => { if (h.checks.includes(day)) add('habit', h.title, null); });
  s.rewards.filter(r => r.day === day && r.src === 'ritual').forEach(r => add('habit', r.label || 'Ritual', r.at));
  s.mind.moods.filter(m => m.date === day).forEach(m => add('mind', 'Mood check-in · ' + m.mood + '/5', m.at));
  s.mind.entries.filter(m => m.date === day).forEach(m => add('mind', m.kind === 'gratitude' ? 'Gratitude' : 'Journal entry', m.at));
  s.tasks.filter(x => x.due === day && !x.done).forEach(x => add('due', 'Task due: ' + x.title, null, { upcoming: true }));
  s.challenges.filter(c => c.deadline && isoDay(c.deadline) === day && c.status === 'active').forEach(c => add('due', 'Deadline: ' + c.title, c.deadline, { upcoming: true }));
  s.failures.filter(f => isoDay(f.at) === day).forEach(f => add('boss', 'Failed: ' + f.title, f.at, { fail: true }));
  Object.entries(s.bosses).forEach(([id, b]) => { if (b.defeatedAt && isoDay(b.defeatedAt) === day && A.SIN[id]) add('boss', 'Defeated ' + A.SIN[id].name, b.defeatedAt); if (isoDay(b.startedAt) === day && A.SIN[id]) add('boss', A.SIN[id].name + ' appeared', b.startedAt); });
  Object.entries(s.achievements).forEach(([id, at]) => { const a = A.ACH.find(x => x.id === id); if (a && isoDay(at) === day) add('ach', a.name, at); });
  s.gallery.filter(g => g.date === day).forEach(g => add('ach', 'Proof: ' + g.title, g.at));
  return out.sort((a, b) => String(a.at || '').localeCompare(String(b.at || '')));
};
E.dayMarks = day => { const t = new Set(); E.dayLog(day).forEach(x => t.add(x.type)); return [...t]; };
E.monthGrid = (y, m) => {
  const first = new Date(y, m, 1), start = A.addDays(A.dayKey(first), -first.getDay()), weeks = [];
  for (let w = 0; w < 6; w++) { const row = []; for (let i = 0; i < 7; i++) { const d = A.addDays(start, w * 7 + i), dt = A.parseDay(d); row.push({ day: d, inMonth: dt.getMonth() === m, marks: dt.getMonth() === m ? E.dayMarks(d) : [] }); } weeks.push(row); if (A.parseDay(A.addDays(start, w * 7 + 7)).getMonth() !== m) break; }
  return weeks;
};
E.weekOf = day => { const d = A.parseDay(day), start = A.addDays(day, -d.getDay()); return Array.from({ length: 7 }, (_, i) => A.addDays(start, i)); };

/* ---------- growth timeline and reports ---------- */
E.levelAt = total => { let l = 1, xp = total; while (xp >= E.xpNeeded(l)) { xp -= E.xpNeeded(l); l++; } return l; };
E.growth = (n = 30) => {
  const s = S(), days = A.lastDays(n), first = days[0];
  let total = s.rewards.filter(r => r.day < first).reduce((a, r) => a + r.exp, 0);
  return days.map(d => {
    const rs = s.rewards.filter(r => r.day === d), exp = rs.reduce((a, r) => a + r.exp, 0), before = E.levelAt(total); total += exp;
    const level = E.levelAt(total), log = E.dayLog(d);
    return { day: d, exp, total, level, levelUp: level > before, missions: rs.filter(r => ['challenge', 'sub', 'main', 'task'].includes(r.src)).length,
      fails: log.filter(x => x.fail).length, milestones: log.filter(x => x.type === 'ach' || (x.type === 'boss' && !x.fail) || x.src === 'main' || x.src === 'sub').map(x => x.title) };
  });
};
E.period = (kind, offset = 0) => {
  const t = A.parseDay(A.today());
  if (kind === 'day') { const d = A.addDays(A.today(), offset); return { kind, from: d, to: d, label: A.fmtDay(d) }; }
  if (kind === 'week') { const end0 = A.addDays(A.today(), -t.getDay() + 6), to = A.addDays(end0, offset * 7), from = A.addDays(to, -6); return { kind, from, to, label: `${A.fmtDay(from)} – ${A.fmtDay(to)}` }; }
  if (kind === 'month') { const d = new Date(t.getFullYear(), t.getMonth() + offset, 1), e = new Date(d.getFullYear(), d.getMonth() + 1, 0); return { kind, from: A.dayKey(d), to: A.dayKey(e), label: `${A.MONTHS[d.getMonth()]} ${d.getFullYear()}` }; }
  const y = t.getFullYear() + offset; return { kind: 'year', from: `${y}-01-01`, to: `${y}-12-31`, label: String(y) };
};
E.report = (kind, offset = 0) => {
  const s = S(), p = E.period(kind, offset), inP = d => d && d >= p.from && d <= p.to;
  const rs = s.rewards.filter(r => inP(r.day)), tx = s.finance.transactions.filter(t => inP(t.date));
  const inc = A.sumMoney(tx.filter(t => t.type === 'income').map(t => t.amount)), exp = A.sumMoney(tx.filter(t => t.type === 'expense').map(t => t.amount));
  const byCat = {}; rs.forEach(r => { const k = E.catOf(r) || 'other'; byCat[k] = (byCat[k] || 0) + r.exp; });
  return { period: p, exp: rs.reduce((a, r) => a + r.exp, 0), missions: rs.filter(r => ['challenge', 'sub', 'main', 'task'].includes(r.src)).length,
    fails: s.failures.filter(f => inP(isoDay(f.at))).length, activeDays: new Set(rs.map(r => r.day)).size, income: inc, expense: exp, net: A.round2 ? A.round2(inc - exp) : inc - exp,
    workouts: s.health.logs.filter(l => l.type === 'workout' && inP(l.date)).length, studyMin: s.learning.sessions.filter(x => inP(x.date)).reduce((a, x) => a + Number(x.minutes || 0), 0),
    habitChecks: s.habits.reduce((a, h) => a + h.checks.filter(inP).length, 0), achievements: Object.values(s.achievements).filter(at => inP(isoDay(at))).length,
    bosses: Object.values(s.bosses).filter(b => inP(isoDay(b.defeatedAt))).length, byCat };
};
E.compare = (kind, offset = 0) => { const cur = E.report(kind, offset), prev = E.report(kind, offset - 1), keys = ['exp', 'missions', 'fails', 'activeDays', 'income', 'expense', 'net', 'workouts', 'studyMin', 'habitChecks'];
  const delta = {}; keys.forEach(k => { delta[k] = Math.round((cur[k] - prev[k]) * 100) / 100; }); return { cur, prev, delta }; };

/* ---------- Lockdown: an opt-in penalty that locks ASCEND itself for a while ---------- */
// A web app cannot lock the phone or other apps. See docs/NATIVE-LOCKDOWN.md for the native add-on design.
E.lockActive = () => { const L = S() && S().lockdown; return !!(L && L.until && new Date(L.until) > A.now()); };
E.lockLeft = () => E.lockActive() ? new Date(S().lockdown.until) - A.now() : 0;
E.locksToday = () => S().lockdown.log.filter(x => isoDay(x.at) === A.today()).length;
E.startLock = (reason, minutes) => {
  const s = S(), cfg = s.settings.lockdown; if (!cfg || !cfg.on || E.lockActive()) return null;
  if (E.locksToday() >= Math.min(A.LOCK.maxPerDay, cfg.perDay || 2)) return null;
  const min = A.clamp(Math.round(minutes || cfg.minutes || 15), A.LOCK.minMinutes, A.LOCK.maxMinutes), until = new Date(A.now().getTime() + min * 60000).toISOString();
  s.lockdown.until = until; s.lockdown.startedAt = A.iso(); s.lockdown.reason = String(reason || 'A challenge was failed').slice(0, 120);
  s.lockdown.log.push({ at: A.iso(), until, minutes: min, reason: s.lockdown.reason, early: false }); if (s.lockdown.log.length > 60) s.lockdown.log.splice(0, s.lockdown.log.length - 60);
  return s.lockdown;
};
// Ending early is always possible. It is recorded, and the current enemy recovers a little.
E.endLock = (early = false) => {
  const s = S(); if (!s.lockdown.until) return null; const last = s.lockdown.log[s.lockdown.log.length - 1];
  let healed = 0; if (early && E.lockActive()) { if (last) last.early = true; const cur = E.currentFoe(); if (cur) healed = E.heal(cur.sin.id, 0.1); }
  s.lockdown.until = null; s.lockdown.reason = ''; return { early, healed };
};
const failV3 = E.failChallenge;
E.failChallenge = (c, why = 'time') => {
  const f = failV3(c, why); const cfg = S().settings.lockdown;
  if (f && cfg && cfg.on && ((why === 'time' && cfg.onFail) || (why === 'gave up' && cfg.onGiveUp))) { const L = E.startLock(`${why === 'gave up' ? 'You gave up on' : 'Time ran out on'} “${c.title}”`); if (L) f.lock = L.until; }
  return f;
};

/* ---------- plans, subscription state and entitlements ---------- */
// A subscription record only ever comes from a verified store purchase (see A.billing). Nothing here grants one.
E.subState = (sub, now = A.now()) => {
  if (!sub || !sub.verified) return 'none';
  const t = +now, exp = sub.expiresAt ? +new Date(sub.expiresAt) : 0, trial = sub.trialEndsAt ? +new Date(sub.trialEndsAt) : 0, grace = sub.graceUntil ? +new Date(sub.graceUntil) : 0;
  if (sub.revoked) return 'expired';
  if (trial && t < trial) return sub.autoRenew === false ? 'trial_ending' : 'trial';
  if (t < exp) return sub.autoRenew === false ? 'cancelled' : 'active';
  if (grace && t < grace) return 'grace';
  if (sub.onHold) return 'on_hold';
  return 'expired';
};
E.SUB_TEXT = { none: 'Free plan', trial: 'Free trial', trial_ending: 'Trial ends soon, renewal is off', active: 'Active', cancelled: 'Cancelled, active until the end of the period',
  grace: 'Payment issue, Premium kept during the grace period', on_hold: 'On hold until payment is fixed in Google Play', expired: 'Expired' };
E.isPremium = () => ['trial', 'trial_ending', 'active', 'cancelled', 'grace'].includes(E.subState(S().account.sub));
E.has = feature => !A.PREMIUM_FEATURES[feature] || E.isPremium();
E.owns = cosmeticId => S().account.cosmetics.includes(cosmeticId);

/* ---------- billing: Google Play Billing through the Digital Goods API, inside the Play Store app only ---------- */
// Prices come from the store, never from this file. Card details never reach ASCEND: Google Play handles payment.
A.billing = {
  config: { verifyUrl: '' },    // the purchase-verification server; empty in this build, so no purchase can start
  PLAY: 'https://play.google.com/billing',
  available: () => typeof window.getDigitalGoodsService === 'function' && typeof window.PaymentRequest === 'function',
  status: () => !A.billing.available() ? { ok: false, why: 'store', text: 'Purchases open when ASCEND is installed from Google Play.' }
    : !A.billing.config.verifyUrl ? { ok: false, why: 'server', text: 'The purchase server is not connected in this test build, so nothing can be bought yet.' }
      : { ok: true, text: 'Google Play Billing is ready.' },
  async buy(sku) {
    const st0 = A.billing.status(); if (!st0.ok) throw new Error(st0.text);
    const svc = await window.getDigitalGoodsService(A.billing.PLAY), [item] = await svc.getDetails([sku]); if (!item) throw new Error('This item is not available in Google Play.');
    const req = new window.PaymentRequest([{ supportedMethods: A.billing.PLAY, data: { sku } }], { total: { label: item.title || sku, amount: item.price } });
    const resp = await req.show();
    try { const ent = await A.billing.verify(sku, resp.details.purchaseToken); await resp.complete('success'); return ent; }
    catch (e) { await resp.complete('fail'); throw e; }
  },
  async restore() {
    const st0 = A.billing.status(); if (!st0.ok) throw new Error(st0.text);
    const svc = await window.getDigitalGoodsService(A.billing.PLAY), list = await svc.listPurchases(), out = [];
    for (const p of list) out.push(await A.billing.verify(p.itemId, p.purchaseToken));
    return out;
  },
  // The server checks the token with Google and answers with the entitlement. Only that answer changes the plan.
  async verify(sku, token) {
    const r = await fetch(A.billing.config.verifyUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sku, token, device: S().meta.deviceId }) });
    if (!r.ok) throw new Error('The purchase could not be verified.');
    return A.billing.apply(await r.json());
  },
  apply(ent) {
    const s = S(); if (!ent || !ent.verified) return null;
    if (ent.kind === 'subscription') s.account.sub = { sku: ent.sku, period: ent.period, startedAt: ent.startedAt, expiresAt: ent.expiresAt, trialEndsAt: ent.trialEndsAt || null, graceUntil: ent.graceUntil || null, autoRenew: ent.autoRenew !== false, onHold: !!ent.onHold, revoked: !!ent.revoked, verified: true, orderId: ent.orderId || null };
    if (ent.kind === 'cosmetic' && ent.id && !s.account.cosmetics.includes(ent.id)) s.account.cosmetics.push(ent.id);
    if (ent.kind === 'supporter') s.account.supporter = { tier: ent.sku, at: ent.at || A.iso() };
    s.account.history.unshift({ at: ent.at || A.iso(), sku: ent.sku, kind: ent.kind, amount: ent.amount || '', orderId: ent.orderId || '' });
    s.account.history = s.account.history.slice(0, 100); A.save(); return ent;
  }
};

/* ---------- AI administrator: provider interface, consent per scope, usage meter ---------- */
// No provider is configured in this build, so nothing is ever sent. The preview shows exactly what would be.
A.ai = {
  provider: null,   // { name, send(payload) → { text, tokens, cost } } — plugged in by a future backend
  allowed: scope => !!S().ai.consent[scope],
  payload: () => {
    const s = S(), p = { asked: A.iso() }, m = E.report('month');
    if (A.ai.allowed('progress')) { const L = E.levelInfo(); p.progress = { level: L.level, totalExp: L.total, streak: E.streakNow(), missions: s.mains.filter(x => x.status === 'active').map(x => x.title) }; }
    if (A.ai.allowed('finance')) { p.finance = { month: m.period.label, income: m.income, expense: m.expense, byCategory: Object.fromEntries(F.byCategory()) }; }
    if (A.ai.allowed('health')) p.health = { workoutsThisMonth: m.workouts, sleepLogs: s.health.logs.filter(l => l.type === 'sleep').slice(-7).map(l => l.value) };
    if (A.ai.allowed('mind')) p.mind = { moods: s.mind.moods.slice(-7).map(x => x.mood) };
    return p;
  },
  status: () => !E.has('ai') ? { ok: false, why: 'premium', text: 'The AI administrator is part of ASCEND Premium.' }
    : !A.ai.provider ? { ok: false, why: 'provider', text: 'No AI provider is connected in this test build.' } : { ok: true, text: 'Ready' },
  async ask(question) {
    const st0 = A.ai.status(); if (!st0.ok) throw new Error(st0.text);
    if (!Object.values(S().ai.consent).some(Boolean)) throw new Error('Choose what the AI may see first.');
    const res = await A.ai.provider.send({ question: String(question).slice(0, 500), context: A.ai.payload() });
    S().ai.usage.push({ at: A.iso(), tokens: res.tokens || 0, cost: res.cost || 0 }); A.save(); return res.text;
  },
  usage: () => { const mk = A.monthKey(), u = S().ai.usage.filter(x => String(x.at).slice(0, 7) === mk); return { calls: u.length, tokens: u.reduce((a, x) => a + x.tokens, 0), cost: u.reduce((a, x) => a + x.cost, 0), limit: 100 }; }
};

/* ---------- accounts and sync: adapter interface; only the on-device adapter exists in this build ---------- */
A.sync = {
  adapter: 'device',
  adapters: { device: { name: 'This device only', ready: true } },
  status: () => ({ mode: S().meta.mode || 'guest', adapter: A.sync.adapter, lastSync: S().meta.lastSync || null, text: 'Guest mode. Everything stays on this device.' })
};
