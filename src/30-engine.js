/* ===== MODULE: engine — rewards, levels, streaks, mission generation, recommendations, finance maths ===== */
const E = A.E = {};
const S = () => A.state;

/* --- levels & ranks --- */
E.xpNeeded = A.xpNeeded;
E.totalXp = () => S().rewards.reduce((s, r) => s + (r.exp || 0), 0); // EXP is always derived from the reward ledger
E.levelInfo = (total = E.totalXp()) => { let level = 1, rem = total; while (rem >= E.xpNeeded(level)) { rem -= E.xpNeeded(level); level++; } return { level, xp: rem, need: E.xpNeeded(level), total }; };
E.rank = l => l >= 201 ? 'NATIONAL' : l >= 151 ? 'SSS' : l >= 101 ? 'SS' : l >= 76 ? 'S' : l >= 51 ? 'A' : l >= 36 ? 'B' : l >= 21 ? 'C' : l >= 11 ? 'D' : 'E';

/* --- reward rules --- */
E.DIFF = { easy: 10, normal: 20, hard: 35, elite: 50 };
E.DIFF_ORDER = ['easy', 'normal', 'hard', 'elite'];
E.CAD = { daily: 1, weekly: 3, monthly: 6, epic: 10, boss: 15 };
E.RULES = {
  dailyCap: 300,               // max EXP per day from repeatable sources (milestones are not capped)
  cooldownMs: 60 * 1000,       // min gap between two rewarded logs of the same kind
  verifiedBonus: 0.25,         // challenge proven by your own data
  customFactor: 0.8,           // self-defined challenges earn a little less
  kinds: {                     // per-day limits for activity logs (no EXP for volume or money amount)
    tx: { exp: 2, max: 5 }, health: { exp: 5, max: 3 }, study: { exp: 0, max: 3 }, task: { exp: 8, max: 10 }, habit: { exp: 5, max: 8 }, subtask: { exp: 8, max: 12 },
    ritual: { exp: 2, max: 16 }, mind: { exp: 4, max: 4 }, social: { exp: 4, max: 4 }
  },
  sub: 60, main: 300, achievement: 50
};
E.challengeExp = c => { let x = E.DIFF[c.diff] || 20; x *= E.CAD[c.cad] || 1; if (c.source === 'custom') x *= E.RULES.customFactor; return Math.round(x); };
E.periodKey = (cad, d = A.now()) => cad === 'daily' ? A.dayKey(d) : cad === 'weekly' ? A.weekKey(d) : cad === 'monthly' ? A.monthKey(d) : 'once';
E.isDone = c => c.doneKeys.includes(c.once ? 'once' : E.periodKey(c.cad));
E.cappedUsedToday = () => { const t = A.today(); return S().rewards.filter(r => r.day === t && r.capped).reduce((s, r) => s + r.exp, 0); };

/* Grant EXP through one gate: idempotency key, per-kind daily limit, cooldown, daily cap.
   Returns { granted, reason, events } — events are level-ups and achievements for the UI. */
E._depth = 0;
E.grant = o => {
  const s = S(), t = A.today(), events = [];
  if (s.rewards.some(r => r.key === o.key)) return { granted: 0, reason: 'duplicate', events };
  if (o.kind) {
    const k = E.RULES.kinds[o.kind], same = s.rewards.filter(r => r.kind === o.kind && r.day === t);
    if (k && same.length >= k.max) return { granted: 0, reason: 'limit', events };
    const last = same[same.length - 1];
    if (last && !o.noCooldown && A.now() - new Date(last.at) < E.RULES.cooldownMs) return { granted: 0, reason: 'cooldown', events };
  }
  let exp = Math.max(0, Math.round(o.exp));
  if (o.capped !== false) { const left = E.RULES.dailyCap - E.cappedUsedToday(); if (left <= 0) return { granted: 0, reason: 'cap', events }; exp = Math.min(exp, left); }
  if (exp <= 0) return { granted: 0, reason: 'zero', events };
  const before = E.levelInfo().level;
  s.rewards.push({ id: A.uid(), key: o.key, src: o.src, ref: o.ref || null, kind: o.kind || null, cad: o.cad || null, exp, attr: o.attr || null,
    day: t, at: A.iso(), label: o.label || '', capped: o.capped !== false });
  const gain = o.attrGain || 1;
  if (o.attr && s.attributes[o.attr] != null) s.attributes[o.attr] = A.clamp(Math.round((s.attributes[o.attr] + gain) * 10) / 10, 0, 100);
  E.touchStreak(t);
  const after = E.levelInfo().level;
  if (after > before) events.push({ type: 'level', level: after });
  if (E._depth === 0) { E._depth++; try { events.push(...E.checkAchievements()); } finally { E._depth--; } }
  return { granted: exp, reason: exp < o.exp ? 'partial' : 'ok', events, attr: o.attr || null, attrGain: o.attr ? gain : 0, attrNow: o.attr ? s.attributes[o.attr] : null };
};
E.reasonText = r => ({ duplicate: 'Already rewarded', limit: 'Daily EXP limit for this activity reached', cooldown: 'EXP cooldown — wait a minute between entries', cap: 'Daily EXP cap reached', zero: 'No EXP for this entry', partial: 'Daily EXP cap reached' }[r] || '');

/* --- streak: a day counts when any EXP is earned --- */
E.touchStreak = day => { const k = S().streak; if (k.last === day) return; k.current = k.last === A.addDays(day, -1) ? k.current + 1 : 1; k.last = day; k.best = Math.max(k.best, k.current); };
E.streakNow = () => { const k = S().streak, t = A.today(); return k.last === t || k.last === A.addDays(t, -1) ? k.current : 0; };

/* --- achievements --- */
E.checkAchievements = () => {
  const s = S(), out = [];
  for (const a of A.ACH) {
    if (s.achievements[a.id]) continue;
    let ok = false; try { ok = a.test(s); } catch (e) { ok = false; }
    if (!ok) continue;
    s.achievements[a.id] = A.iso();
    const r = E.grant({ key: 'ach:' + a.id, src: 'achievement', exp: E.RULES.achievement, capped: false, label: a.name });
    out.push({ type: 'ach', name: a.name, title: a.title }, ...r.events);
  }
  return out;
};
E.titles = () => A.ACH.filter(a => a.title && S().achievements[a.id]).map(a => a.title);

/* --- verification: a challenge is "verified" when your own records prove it --- */
E.VERIFY = {
  tx_today: () => S().finance.transactions.some(t => t.date === A.today()),
  budget_exists: () => S().finance.budgets.length > 0,
  move_today: () => S().health.logs.some(l => l.date === A.today() && (l.type === 'workout' || l.type === 'steps')),
  water_today: () => S().health.logs.some(l => l.date === A.today() && l.type === 'water'),
  sleep_today: () => S().health.logs.some(l => l.date === A.today() && l.type === 'sleep'),
  study_today: () => S().learning.sessions.some(x => x.date === A.today()),
  task_today: () => S().tasks.some(x => x.doneDay === A.today()),
  habit_today: () => S().habits.some(h => h.checks.includes(A.today()))
};

/* --- challenges --- */
E.completeChallenge = id => {
  const c = S().challenges.find(x => x.id === id);
  if (!c || c.status !== 'active' || E.isDone(c)) return { granted: 0, reason: 'duplicate', events: [] };
  const pk = c.once ? 'once' : E.periodKey(c.cad);
  const verified = !!(c.verify && E.VERIFY[c.verify] && E.VERIFY[c.verify]());
  c.doneKeys.push(pk); if (c.doneKeys.length > 120) c.doneKeys.splice(0, c.doneKeys.length - 120);
  const big = c.cad === 'epic' || c.cad === 'boss' || !!c.once;
  if (big) c.status = 'done';
  const exp = E.challengeExp(c) * (verified ? 1 + E.RULES.verifiedBonus : 1);
  const res = E.grant({ key: 'ch:' + c.id + ':' + pk, src: 'challenge', ref: c.id, cad: c.cad, exp, attr: c.attr || A.CATS[c.cat].attr,
    attrGain: c.cad === 'boss' ? 3 : c.cad === 'epic' ? 2 : 1, capped: !big, label: c.title, cat: c.cat, bonusDmg: c.dmg || 0 });
  res.verified = verified; res.challenge = c;
  return res;
};
E.makeChallenge = (cat, tpl, o = {}) => { const x = tpl[6] || {};
  return { id: A.uid(), title: tpl[0], desc: '', cat, cad: tpl[1], diff: E.shiftDiff(tpl[2], o.difficulty), attr: tpl[3] || A.CATS[cat].attr,
  verify: tpl[4] || null, input: tpl[5] || A.VERIFY_INPUT[tpl[4]] || null, proof: !!x.proof || tpl[1] === 'epic' || tpl[1] === 'boss',
  source: 'system', status: 'active', mainId: o.mainId || null, doneKeys: [], createdAt: A.iso() }; };
E.shiftDiff = (d, pref) => { const i = E.DIFF_ORDER.indexOf(d), j = A.clamp(i + (pref === 'easy' ? -1 : pref === 'hard' ? 1 : 0), 0, 3); return E.DIFF_ORDER[j]; };
E.hasDuplicateChallenge = (title, exceptId) => S().challenges.some(c => c.id !== exceptId && c.status !== 'removed' && A.norm(c.title) === A.norm(title) && c.status !== 'done');
E.alternatives = c => { const tpl = A.TEMPLATES[c.cat]; if (!tpl) return []; return tpl.ch.filter(t => t[1] === c.cad && !E.hasDuplicateChallenge(t[0], c.id) && A.norm(t[0]) !== A.norm(c.title)); };

/* --- main missions & sub-missions --- */
E.generate = ({ cat, goal, tags = [], difficulty = 'normal', primary = false }) => {
  const T = A.TEMPLATES[cat] || A.TEMPLATES.custom, at = A.iso();
  const main = { id: A.uid(), cat, title: cat === 'custom' && goal ? goal.slice(0, 60) : T.main, goal: goal || '', status: 'active', primary, difficulty, createdAt: at, updatedAt: at };
  const activeN = { easy: 2, normal: 3, hard: 5 }[difficulty] || 3;
  // the user's own situation (tagged subs) is addressed first, then general ones fill the remaining slots
  const order = T.subs.map((x, i) => i).sort((a, b) => (T.subs[b][2] && tags.includes(T.subs[b][2]) ? 1 : 0) - (T.subs[a][2] && tags.includes(T.subs[a][2]) ? 1 : 0));
  const on = new Set();
  for (const i of order) { const tag = T.subs[i][2]; if (on.size < activeN && (!tag || tags.includes(tag))) on.add(i); }
  const subs = T.subs.map(([title, tasks], i) => ({ id: A.uid(), mainId: main.id, title, status: on.has(i) ? 'active' : 'suggested', tasks: tasks.map(t => ({ id: A.uid(), title: t, done: false })), createdAt: at, updatedAt: at }));
  // tagged subs the user chose go first so their situation is addressed early
  subs.sort((a, b) => (a.status === 'active' ? 0 : 1) - (b.status === 'active' ? 0 : 1));
  const want = { easy: { daily: 1 }, normal: { daily: 2 }, hard: { daily: 3 } }[difficulty] || { daily: 2 };
  const counts = {}, challenges = [];
  for (const t of T.ch) {
    const lim = t[1] === 'daily' ? want.daily : 1;
    counts[t[1]] = counts[t[1]] || 0;
    if (counts[t[1]] >= lim) continue;
    if (E.hasDuplicateChallenge(t[0])) continue;
    counts[t[1]]++;
    challenges.push(E.makeChallenge(cat, t, { difficulty, mainId: main.id }));
  }
  return { main, subs, challenges };
};
E.addMain = (gen) => { const s = S(); s.mains.push(gen.main); s.subs.push(...gen.subs); s.challenges.push(...gen.challenges); return E.checkAchievements(); };
E.mainProgress = m => { const subs = S().subs.filter(x => x.mainId === m.id && (x.status === 'active' || x.status === 'done' || x.status === 'paused')); const done = subs.filter(x => x.status === 'done').length; return { done, total: subs.length, pct: subs.length ? done / subs.length * 100 : 0 }; };
E.subProgress = x => { const d = x.tasks.filter(t => t.done).length; return { done: d, total: x.tasks.length, pct: x.tasks.length ? d / x.tasks.length * 100 : 0 }; };
E.primaryMain = () => { const act = S().mains.filter(m => m.status === 'active'); return act.find(m => m.primary) || act[0] || null; };
E.setPrimary = id => { S().mains.forEach(m => { m.primary = m.id === id; }); const m = S().mains.find(x => x.id === id); if (m) S().profile.primary = m.cat; };
E.nextTask = m => { if (!m) return null; for (const x of S().subs.filter(y => y.mainId === m.id && y.status === 'active')) { const t = x.tasks.find(k => !k.done); if (t) return { sub: x, task: t }; } return null; };
E.toggleTask = (subId, taskId) => {
  const x = S().subs.find(y => y.id === subId); if (!x) return null; const t = x.tasks.find(k => k.id === taskId); if (!t) return null;
  t.done = !t.done; t.doneAt = t.done ? A.iso() : null; A.touch(x);
  let res = { granted: 0, events: [] };
  if (t.done) res = E.grant({ key: 'st:' + t.id, src: 'task', kind: 'subtask', ref: x.id, exp: E.RULES.kinds.subtask.exp, attr: A.CATS[E.catOfSub(x)].attr, label: t.title, cat: E.catOfSub(x) });
  if (x.status === 'active' && x.tasks.length && x.tasks.every(k => k.done)) { const r2 = E.completeSub(x.id); res.sub = r2; res.events = res.events.concat(r2.events); }
  else if (!t.done && x.status === 'done') x.status = 'active'; // reopen; the milestone reward stays idempotent
  return res;
};
E.catOfSub = x => { const m = S().mains.find(y => y.id === x.mainId); return m ? m.cat : 'personal'; };
E.completeSub = id => {
  const x = S().subs.find(y => y.id === id); if (!x) return { granted: 0, events: [] };
  x.status = 'done'; x.completedAt = A.iso(); A.touch(x);
  const m = S().mains.find(y => y.id === x.mainId);
  const f = { easy: 0.7, normal: 1, hard: 1.4 }[(m && m.difficulty) || 'normal'] || 1;
  return E.grant({ key: 'sub:' + x.id, src: 'sub', ref: x.id, exp: E.RULES.sub * f, capped: false, attr: A.CATS[E.catOfSub(x)].attr, attrGain: 2, label: x.title, cat: E.catOfSub(x) });
};
E.completeMain = id => {
  const m = S().mains.find(y => y.id === id); if (!m) return { granted: 0, events: [] };
  m.status = 'done'; m.completedAt = A.iso(); m.primary = false; A.touch(m);
  if (!E.primaryMain() && S().mains.some(x => x.status === 'active')) E.setPrimary(S().mains.find(x => x.status === 'active').id);
  return E.grant({ key: 'main:' + m.id, src: 'main', ref: m.id, exp: E.RULES.main, capped: false, attr: A.CATS[m.cat].attr, attrGain: 3, label: m.title, cat: m.cat });
};
E.replaceSub = id => {
  const x = S().subs.find(y => y.id === id); if (!x) return null;
  const alt = S().subs.find(y => y.mainId === x.mainId && y.status === 'suggested'); if (!alt) return null;
  x.status = 'suggested'; alt.status = 'active'; A.touch(x); A.touch(alt); return alt;
};

/* --- daily list for the home screen --- */
E.todayItems = () => {
  const s = S(), prim = E.primaryMain(), pc = prim ? prim.cat : null;
  const daily = s.challenges.filter(c => c.status === 'active' && c.cad === 'daily' && !c.once);
  daily.sort((a, b) => (E.isDone(a) - E.isDone(b)) || ((b.cat === pc) - (a.cat === pc)));
  return { daily, done: daily.filter(E.isDone).length };
};

/* --- offline rule-based "System Administrator" --- */
E.recommend = () => {
  const s = S(), out = [], t = A.today(), hour = A.now().getHours();
  const streak = E.streakNow(), earnedToday = s.rewards.some(r => r.day === t);
  if (streak > 0 && !earnedToday && hour >= 12) out.push({ p: 90, text: `Complete one challenge today to keep your ${streak}-day streak.`, go: 'missions' });
  for (const b of s.finance.budgets) { const used = F.budgetUsed(b); if (b.amount > 0 && used / b.amount >= 0.9) out.push({ p: 80, text: `${b.name} budget is at ${Math.round(used / b.amount * 100)}% for this month.`, go: 'finance/budgets' }); }
  for (const m of s.mains.filter(x => x.status === 'active')) {
    const last = s.rewards.filter(r => r.src === 'task' || r.src === 'sub').filter(r => { const x = s.subs.find(y => y.id === r.ref); return x && x.mainId === m.id; }).map(r => r.day).sort().pop() || (m.createdAt || '').slice(0, 10);
    const n = last ? A.daysBetween(last, t) : 0, nx = E.nextTask(m);
    if (n >= 7 && nx) out.push({ p: 70, text: `No progress on ${m.title} for ${n} days. Next step: ${nx.task.title}.`, go: 'mission/' + m.id });
  }
  const vals = A.ATTR_KEYS.map(k => [k, s.attributes[k]]).sort((a, b) => a[1] - b[1]);
  if (vals[vals.length - 1][1] - vals[0][1] >= 25) out.push({ p: 40, text: `${A.ATTRS[vals[0][0]]} is your lowest attribute. A small challenge there would balance your growth.`, go: 'missions/challenges' });
  const hasData = s.finance.transactions.length + s.tasks.length + s.health.logs.length > 5;
  const lb = s.meta.lastBackup ? s.meta.lastBackup.slice(0, 10) : null;
  if (hasData && (!lb || A.daysBetween(lb, t) > 14)) out.push({ p: 30, text: lb ? 'Your last backup is over two weeks old.' : 'You have not exported a backup yet.', go: 'settings' });
  const prim = E.primaryMain(), nx = E.nextTask(prim);
  if (nx) out.push({ p: 20, text: `Next step on ${prim.title}: ${nx.task.title}.`, go: 'mission/' + prim.id });
  if (!prim) out.push({ p: 10, text: 'No active main mission. Choose one to get personalised challenges.', go: 'missions' });
  return out.sort((a, b) => b.p - a.p);
};

/* ===== finance maths (all in cents) ===== */
const F = A.F = {};
F.isLiability = a => /credit/i.test(a.type);
F.isInvestment = a => /invest/i.test(a.type);
F.balanceC = id => {
  const s = S(), a = s.finance.accounts.find(x => x.id === id); if (!a) return 0;
  let c = A.cents(a.opening);
  for (const t of s.finance.transactions) {
    const v = A.cents(t.amount);
    if (t.accountId === id) c += t.type === 'income' ? v : -v;
    if (t.type === 'transfer' && t.toAccountId === id) c += v;
  }
  return c;
};
F.balance = id => F.balanceC(id) / 100;
F.liquid = () => S().finance.accounts.filter(a => !F.isLiability(a) && !F.isInvestment(a)).reduce((c, a) => c + F.balanceC(a.id), 0) / 100;
F.netWorth = () => {
  const acc = S().finance.accounts.reduce((c, a) => c + F.balanceC(a.id), 0);
  const debts = S().finance.debts.reduce((c, d) => c + A.cents(d.balance), 0);
  return (acc - debts) / 100;
};
F.month = (mk = A.monthKey()) => {
  let inc = 0, exp = 0;
  for (const t of S().finance.transactions) { if (String(t.date).slice(0, 7) !== mk) continue; if (t.type === 'income') inc += A.cents(t.amount); else if (t.type === 'expense') exp += A.cents(t.amount); }
  return { income: inc / 100, expense: exp / 100, net: (inc - exp) / 100 };
};
F.budgetUsed = (b, mk = A.monthKey()) => S().finance.transactions.filter(t => t.type === 'expense' && t.category === b.category && String(t.date).slice(0, 7) === mk).reduce((c, t) => c + A.cents(t.amount), 0) / 100;
F.byCategory = (mk = A.monthKey()) => { const g = {}; for (const t of S().finance.transactions) if (t.type === 'expense' && String(t.date).slice(0, 7) === mk) g[t.category] = (g[t.category] || 0) + A.cents(t.amount); return Object.entries(g).map(([k, v]) => [k, v / 100]).sort((a, b) => b[1] - a[1]); };
F.series = n => { const out = [], d = A.now(); for (let i = n - 1; i >= 0; i--) { const x = new Date(d.getFullYear(), d.getMonth() - i, 1); const mk = A.monthKey(x); out.push({ mk, label: x.toLocaleDateString(undefined, { month: 'short' }), ...F.month(mk) }); } return out; };
F.totalDebt = () => A.sumMoney(S().finance.debts.map(d => d.balance));

/* --- module summaries (used by the Modules hub) --- */
E.weekDays = () => A.lastDays(7);
E.summary = {
  finance: () => { const m = F.month(); return S().finance.accounts.length ? `${A.moneyShort(F.liquid())} available · ${A.moneyShort(m.expense)} spent this month` : 'Add your first account'; },
  health: () => { const w = E.weekDays(), l = S().health.logs.filter(x => w.includes(x.date) && x.type === 'workout'); return `${l.length} workout${l.length === 1 ? '' : 's'} this week · ${A.sumMoney(l.map(x => x.value))} min`; },
  learning: () => { const w = E.weekDays(), m = S().learning.sessions.filter(x => w.includes(x.date)).reduce((a, x) => a + (Number(x.minutes) || 0), 0); return `${m} min studied this week`; },
  tasks: () => { const o = S().tasks.filter(x => !x.done), due = o.filter(x => x.due && x.due <= A.today()).length; return `${o.length} open${due ? ` · ${due} due` : ''}`; },
  habits: () => { const h = S().habits.filter(x => !x.archived); return h.length ? `${h.filter(x => x.checks.includes(A.today())).length} of ${h.length} done today` : 'Build your first habit'; }
};
E.habitStreak = h => { let n = 0, d = A.today(); if (!h.checks.includes(d)) d = A.addDays(d, -1); while (h.checks.includes(d)) { n++; d = A.addDays(d, -1); } return n; };
