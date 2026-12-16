/* ===== MODULE: engine v3 — input missions & stats, rituals, new paths, the Seven Sins, timed missions, proof gallery ===== */
const hash = str => { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const HOUR = 3600e3;
const atHour = (day, h) => { const d = A.parseDay(day); d.setHours(h, 0, 0, 0); return d; };
E.attrCat = attr => ({ finDiscipline: 'finance', finAwareness: 'finance', vitality: 'health', intelligence: 'education', productivity: 'career', consistency: 'personal', social: 'social', resilience: 'mental' }[attr] || 'personal');
E.fmtAttr = v => (Math.round(v * 10) / 10).toString();

/* ---------- quotes & taunts ---------- */
E.quote = seed => A.QUOTES[hash(seed + A.today()) % A.QUOTES.length];
E.sinFor = c => (c && c.sin && A.SIN[c.sin]) || (() => { const act = E.activeSin(); if (act && c && act.cats.includes(c.cat)) return act; return A.SINS.find(x => c && x.cats.includes(c.cat)) || act || A.SINS[0]; })();
E.taunt = c => { const sin = E.sinFor(c); return { sin, line: sin.taunts[hash((c && c.id) + A.today()) % sin.taunts.length] }; };
E.isHard = c => c && (c.diff === 'hard' || c.diff === 'elite' || c.cad === 'epic' || c.cad === 'boss' || !!c.deadline || E.challengeExp(c) >= 50);

/* ---------- the Seven Sins ---------- */
E.foes = sin => { const i = A.SINS.indexOf(sin), k = 1 + i * 0.3;
  return [...sin.minions.map(n => ({ name: n, kind: 'Underling', hp: Math.round(100 * k) })), { name: sin.companion, kind: 'Companion', hp: Math.round(250 * k) }, { name: sin.name, kind: 'Sin', hp: Math.round(600 * k) }]; };
E.boss = id => { const s = S(); if (!s.bosses[id]) { const f = E.foes(A.SIN[id]); s.bosses[id] = { stage: 0, hp: f[0].hp, dealt: 0, heals: 0, startedAt: A.iso(), defeatedAt: null }; } return s.bosses[id]; };
E.activeSin = () => { const L = E.levelInfo().level; for (const x of A.SINS) { const b = S().bosses[x.id]; if (b && b.defeatedAt) continue; return L >= x.level ? x : null; } return null; };
E.nextSin = () => A.SINS.find(x => !(S().bosses[x.id] && S().bosses[x.id].defeatedAt)) || null;
E.currentFoe = () => { const sin = E.activeSin(); if (!sin) return null; const b = E.boss(sin.id), foes = E.foes(sin), foe = foes[Math.min(b.stage, foes.length - 1)]; return { sin, b, foe, hp: b.hp, max: foe.hp, stage: b.stage, foes }; };
E.NO_DMG = new Set(['achievement', 'migration', 'boss']);
E.damage = (amount, cat) => {
  const cur = E.currentFoe(); if (!cur || amount <= 0) return null;
  const { sin, b, foes } = cur, mult = sin.cats.includes(cat) ? 1.5 : 0.75, dealt = Math.max(1, Math.round(amount * mult));
  const out = { sin: sin.id, foe: cur.foe.name, kind: cur.foe.kind, dealt, defeated: false, bossDefeated: false };
  b.hp = Math.max(0, b.hp - dealt); b.dealt += dealt;
  if (b.hp === 0) {
    out.defeated = true; b.stage++;
    if (b.stage >= foes.length) { b.defeatedAt = A.iso(); out.bossDefeated = true; }
    else { b.hp = foes[b.stage].hp; if (b.stage === foes.length - 1) out.trial = E.spawnTrial(sin); }
  }
  return out;
};
E.heal = (sinId, pct = 0.15) => { const sin = A.SIN[sinId]; if (!sin) return 0; const b = E.boss(sinId); if (b.defeatedAt) return 0; const max = E.foes(sin)[b.stage].hp, h = Math.round(max * pct); const before = b.hp; b.hp = Math.min(max, b.hp + h); b.heals++; return b.hp - before; };
// Every reward also strikes the current foe; actions in the Sin's own areas hit harder.
const baseGrant = E.grant;
E.grant = o => {
  const r = baseGrant(o);
  if (r.granted > 0 && !E.NO_DMG.has(o.src)) {
    const d = E.damage(r.granted + (o.bonusDmg || 0), o.cat || E.attrCat(o.attr));
    if (d) {
      r.damage = d;
      if (d.defeated) r.events.push({ type: 'foe', ...d });
      if (d.bossDefeated) { const g = baseGrant({ key: 'boss:' + d.sin, src: 'boss', exp: 200, capped: false, label: 'Defeated ' + A.SIN[d.sin].name }); r.events.push(...g.events, ...E.checkAchievements()); }
      else if (d.defeated) r.events.push(...E.checkAchievements());
    }
  }
  return r;
};

/* ---------- timed missions & interference ---------- */
E.timeLeft = c => c && c.deadline ? new Date(c.deadline) - A.now() : Infinity;
E.fmtLeft = ms => { if (!Number.isFinite(ms)) return ''; if (ms <= 0) return 'time up'; const m = Math.ceil(ms / 60000); if (m < 60) return m + 'm left'; const h = Math.floor(m / 60); return h < 48 ? h + 'h ' + (m % 60) + 'm left' : Math.round(h / 24) + 'd left'; };
E.stalling = c => !!(c && c.deadline && c.status === 'active' && !E.isDone(c) && (A.now() - new Date(c.createdAt)) / (new Date(c.deadline) - new Date(c.createdAt)) >= 0.6);
E.failChallenge = (c, why = 'time') => {
  if (!c || c.status !== 'active') return null;
  c.status = 'failed'; c.failedAt = A.iso(); A.touch(c);
  const healed = c.sin ? E.heal(c.sin) : 0, sin = E.sinFor(c);
  const f = { id: A.uid(), cid: c.id, title: c.title, sin: sin.id, why, healed, at: A.iso(), line: sin.fail[hash(c.id) % sin.fail.length], seen: false };
  S().failures.push(f); if (S().failures.length > 100) S().failures.splice(0, S().failures.length - 100);
  return f;
};
E.sweepExpired = () => { const out = []; for (const c of S().challenges) if (c.status === 'active' && c.deadline && E.timeLeft(c) <= 0 && !E.isDone(c)) { const f = E.failChallenge(c, 'time'); if (f) out.push(f); } return out; };
const INPUT_CAT = { spend: 'finance', water: 'health', sleep: 'health', move: 'health', study: 'education', task: 'career', mood: 'emotional', journal: 'emotional', gratitude: 'purpose', connect: 'relationships', breathe: 'mental' };
E.spawnInterference = (force) => {
  const s = S(), sin = E.activeSin(), t = A.today(), h = A.now().getHours();
  if (!s.profile.onboarded || !sin) return null;
  if (s.challenges.some(c => c.source === 'sin' && c.status === 'active' && c.cad === 'daily')) return null;
  if (!force && (s.meta.lastSpawn === t || h < 8 || h >= 21)) return null;
  const pool = sin.interfere, pick = pool[hash(t + sin.id) % pool.length], cur = E.currentFoe();
  const minion = cur.foe.kind === 'Underling' ? cur.foe.name : sin.minions[hash(t) % sin.minions.length];
  const c = { id: A.uid(), title: pick[0], desc: `${minion} was sent by ${sin.name} to stop you.`, minion, cat: INPUT_CAT[pick[1]] || sin.cats[0], cad: 'daily', diff: 'normal',
    attr: A.CATS[INPUT_CAT[pick[1]] || sin.cats[0]].attr, verify: null, input: pick[1] || null, proof: false, source: 'sin', sin: sin.id, once: true, dmg: 40,
    deadline: new Date(A.now().getTime() + pick[2] * HOUR).toISOString(), status: 'active', mainId: null, doneKeys: [], createdAt: A.iso() };
  s.challenges.push(c); s.meta.lastSpawn = t; return c;
};
const TRIAL = { sloth: 'Do a 30-minute workout or a task you have avoided for weeks', gluttony: 'Cook a healthy meal at home', greed: 'Move money into savings and keep the record',
  envy: 'Celebrate someone else’s win, in person or by message', wrath: 'Settle one conflict calmly', lust: 'Spend a full evening with no social media or games', pride: 'Ask for honest feedback and act on it' };
E.spawnTrial = sin => {
  const s = S(); if (s.challenges.some(c => c.trial && c.sin === sin.id && c.status === 'active')) return null;
  const max = E.foes(sin).pop().hp;
  const c = { id: A.uid(), title: 'Trial of ' + sin.id[0].toUpperCase() + sin.id.slice(1) + ': ' + TRIAL[sin.id], desc: `Face ${sin.name}, ${sin.title}. Show proof to strike a heavy blow.`, cat: sin.cats[0], cad: 'epic', diff: 'hard',
    attr: A.CATS[sin.cats[0]].attr, verify: null, input: null, proof: true, source: 'sin', sin: sin.id, trial: true, once: true, dmg: Math.round(max * 0.4),
    deadline: new Date(A.now().getTime() + 72 * HOUR).toISOString(), status: 'active', mainId: null, doneKeys: [], createdAt: A.iso() };
  s.challenges.push(c); s.meta.lastTrial = A.today(); return c;
};
E.ensureTrial = () => { const cur = E.currentFoe(); if (cur && cur.foe.kind === 'Sin' && S().meta.lastTrial !== A.today()) return E.spawnTrial(cur.sin); return null; };
E.giveUp = id => E.failChallenge(S().challenges.find(c => c.id === id), 'gave up');

/* ---------- new paths, introduced over time ---------- */
E.ASPECT_POOL = ['emotional', 'mental', 'relationships', 'purpose', 'social', 'health', 'finance', 'education', 'career', 'personal', 'lifestyle'];
E.aspectTick = () => {
  const s = S(), t = A.today(); if (!s.profile.onboarded || !s.profile.onboardedAt) return null;
  const pend = Object.entries(s.aspects).find(([, a]) => a.stage === 'new'); if (pend) return pend[0];
  const start = s.profile.onboardedAt.slice(0, 10);
  if (A.daysBetween(start, t) < 1) return null;
  if (s.meta.lastAspect && A.daysBetween(s.meta.lastAspect, t) < 3) return null;
  const busy = new Set([...s.mains.filter(m => m.status !== 'removed').map(m => m.cat), ...(s.profile.secondary || [])]);
  const cat = E.ASPECT_POOL.find(k => !busy.has(k) && (!s.aspects[k] || (s.aspects[k].stage === 'later' && s.aspects[k].until <= t)));
  if (!cat) return null;
  s.aspects[cat] = { stage: 'new', at: t }; s.meta.lastAspect = t; return cat;
};
E.acceptAspect = cat => {
  const s = S(), a = s.aspects[cat] || (s.aspects[cat] = { at: A.today() }), T = A.TEMPLATES[cat];
  const tpl = T.ch.find(x => x[1] === 'daily' && !E.hasDuplicateChallenge(x[0])) || T.ch[0];
  const c = E.makeChallenge(cat, tpl, { difficulty: 'easy' }); c.aspect = cat; s.challenges.push(c);
  a.stage = 'trial'; a.trialId = c.id; return { challenge: c, events: E.checkAchievements() };
};
E.snoozeAspect = cat => { const a = S().aspects[cat]; if (a) { a.stage = 'later'; a.until = A.addDays(A.today(), 3); } };
E.aspectCount = cat => { const a = S().aspects[cat], c = a && S().challenges.find(x => x.id === a.trialId); return c ? c.doneKeys.length : 0; };
E.ASPECT_GROW = 3;
E.aspectsReady = () => Object.entries(S().aspects).filter(([k, a]) => a.stage === 'trial' && a.snoozedReady !== A.today() && E.aspectCount(k) >= E.ASPECT_GROW).map(([k]) => k);
E.promoteAspect = cat => { const s = S(), g = E.generate({ cat, difficulty: s.profile.difficulty || 'normal' }); const ev = E.addMain(g); s.aspects[cat].stage = 'main'; return { main: g.main, events: ev }; };

/* ---------- rituals (small missions that repeat through the day) ---------- */
E.ritualNext = r => {
  const today = A.today();
  let next = r.last ? new Date(new Date(r.last).getTime() + r.every * HOUR) : atHour(today, r.from);
  const day = A.dayKey(next);
  if (next.getHours() < r.from) next = atHour(day, r.from);
  if (next.getHours() > r.to || (next.getHours() === r.to && next.getMinutes() > 0)) next = atHour(A.addDays(day, 1), r.from);
  const now = A.now();
  if (next < now) { // missed: a new day starts fresh at "from"; after the window closes, wait for tomorrow
    if (A.dayKey(next) !== today) next = atHour(today, r.from);
    if (now.getHours() >= r.to) next = atHour(A.addDays(today, 1), r.from);
  }
  return next;
};
E.EARLY_MS = 20 * 60000;
E.ritualState = r => { const n = E.ritualNext(r), now = A.now(); return { next: n, due: now >= n, open: now >= n - E.EARLY_MS }; };
E.ritualsDue = () => S().rituals.filter(r => r.enabled && E.ritualState(r).due);
E.ritualCheck = id => {
  const s = S(), r = s.rituals.find(x => x.id === id); if (!r) return { ok: false };
  const stt = E.ritualState(r); if (!stt.open) return { ok: false, next: stt.next };
  r.last = A.iso(); r.count = (r.countDay === A.today() ? r.count || 0 : 0) + 1; r.countDay = A.today();
  if (r.kind === 'hydrate') s.health.logs.push({ id: A.uid(), type: 'water', value: 1, note: 'Ritual', date: A.today(), at: A.iso() });
  if (r.kind === 'breathe') s.mind.calm.push({ id: A.uid(), minutes: 1, date: A.today(), at: A.iso() });
  const res = E.grant({ key: 'rt:' + r.id + ':' + r.last, src: 'ritual', kind: 'ritual', ref: r.id, exp: E.RULES.kinds.ritual.exp, attr: r.attr, attrGain: r.gain, label: r.title, cat: E.attrCat(r.attr), noCooldown: true });
  return { ok: true, res, ritual: r };
};

/* ---------- input missions: record real data, then show what it means ---------- */
const sumDays = (days, fn) => days.reduce((a, d) => a + fn(d), 0);
const weekD = () => A.lastDays(7), prevWeekD = () => A.lastDays(14).slice(0, 7);
E.MOODS = ['Rough', 'Low', 'Okay', 'Good', 'Great'];
E.recordInput = (type, d = {}) => {
  const s = S(), t = A.today(), at = A.iso(), num = v => Number(v);
  const bad = msg => ({ ok: false, error: msg });
  switch (type) {
    case 'spend': {
      if (d.none) { if (!s.finance.noSpend.includes(t)) s.finance.noSpend.push(t); return { ok: true, summary: 'No spending today' }; }
      const items = (d.items || []).map(x => ({ amount: A.round2(num(x.amount)), cat: x.cat || 'Other', note: x.note || '' })).filter(x => x.amount > 0);
      if (!items.length) return bad('Enter at least one amount, or tick “I spent nothing today”.');
      if (items.some(x => x.amount > 1e9)) return bad('One amount is too large.');
      let acc = s.finance.accounts.find(a => a.id === d.accountId) || s.finance.accounts.find(a => !F.isLiability(a) && !F.isInvestment(a)), created = false;
      if (!acc) { acc = { id: A.uid(), name: 'Cash wallet', type: 'Cash', opening: 0, updatedAt: at }; s.finance.accounts.push(acc); created = true; }
      items.forEach(x => s.finance.transactions.push({ id: A.uid(), type: 'expense', amount: x.amount, accountId: acc.id, toAccountId: null, category: x.cat, description: x.note || 'Logged in a mission', date: t, updatedAt: at }));
      s.finance.noSpend = s.finance.noSpend.filter(x => x !== t);
      return { ok: true, created, summary: A.money(A.sumMoney(items.map(x => x.amount))) + ' recorded' };
    }
    case 'water': { const g = Math.round(num(d.glasses)); if (!(g >= 1 && g <= 40)) return bad('Enter 1 to 40 glasses.'); s.health.logs.push({ id: A.uid(), type: 'water', value: g, note: '', date: t, at }); return { ok: true }; }
    case 'sleep': { const h = num(d.hours), q = Math.round(num(d.quality) || 3); if (!(h >= 0.5 && h <= 24)) return bad('Enter hours between 0.5 and 24.'); s.health.logs.push({ id: A.uid(), type: 'sleep', value: A.round2(h), quality: A.clamp(q, 1, 5), note: '', date: t, at }); return { ok: true }; }
    case 'move': { const m = Math.round(num(d.minutes)); if (!(m >= 1 && m <= 600)) return bad('Enter 1 to 600 minutes.'); s.health.logs.push({ id: A.uid(), type: 'workout', value: m, note: d.what || '', date: t, at }); return { ok: true }; }
    case 'study': { const m = Math.round(num(d.minutes)); if (!d.subject) return bad('Enter a subject.'); if (!(m >= 1 && m <= 600)) return bad('Enter 1 to 600 minutes.'); s.learning.sessions.push({ id: A.uid(), subject: d.subject, minutes: m, note: '', date: t, at }); return { ok: true }; }
    case 'task': {
      const ex = d.taskId && s.tasks.find(x => x.id === d.taskId && !x.done);
      if (ex) { ex.done = true; ex.doneDay = t; A.touch(ex); return { ok: true }; }
      if (!d.title) return bad('Write what you finished.');
      s.tasks.push({ id: A.uid(), title: d.title, due: '', pri: 'high', cat: 'career', done: true, doneDay: t, createdAt: at, updatedAt: at }); return { ok: true };
    }
    case 'mood': { const m = Math.round(num(d.mood)); if (!(m >= 1 && m <= 5)) return bad('Pick how you feel.'); s.mind.moods.push({ id: A.uid(), mood: m, note: d.note || '', date: t, at }); return { ok: true }; }
    case 'journal': { const x = String(d.text || '').trim(); if (x.length < 3) return bad('Write at least a few words.'); s.mind.entries.push({ id: A.uid(), kind: 'journal', text: x.slice(0, 4000), date: t, at }); return { ok: true }; }
    case 'gratitude': { const items = (d.items || []).map(x => String(x || '').trim()).filter(Boolean); if (items.length < 3) return bad('Write three things.'); s.mind.entries.push({ id: A.uid(), kind: 'gratitude', items: items.slice(0, 3).map(x => x.slice(0, 200)), date: t, at }); return { ok: true }; }
    case 'connect': { const who = String(d.who || '').trim(); if (!who) return bad('Who did you reach out to?'); s.social.logs.push({ id: A.uid(), who: who.slice(0, 60), how: d.how || 'message', note: d.note || '', date: t, at }); return { ok: true }; }
    case 'breathe': { const m = Math.round(num(d.minutes)); if (!(m >= 1 && m <= 120)) return bad('Enter 1 to 120 minutes.'); s.mind.calm.push({ id: A.uid(), minutes: m, date: t, at }); return { ok: true }; }
  }
  return bad('Unknown entry.');
};
// Stats grow as the player keeps recording: [label, value, note?]
E.stats = type => {
  const s = S(), t = A.today(), w = weekD(), pw = prevWeekD(), m30 = A.lastDays(30);
  const health = (ty, days) => s.health.logs.filter(l => l.type === ty && days.includes(l.date));
  switch (type) {
    case 'spend': {
      const exp = s.finance.transactions.filter(x => x.type === 'expense'), byDay = {};
      exp.filter(x => m30.includes(x.date)).forEach(x => { byDay[x.date] = (byDay[x.date] || 0) + A.cents(x.amount); });
      s.finance.noSpend.filter(d => m30.includes(d)).forEach(d => { byDay[d] = byDay[d] || 0; });
      const days = Object.keys(byDay).length, total = Object.values(byDay).reduce((a, b) => a + b, 0) / 100, avg = days ? total / days : 0;
      const mo = F.month(), budget = A.sumMoney(s.finance.budgets.map(b => b.amount));
      return [['Spent today', A.money((byDay[t] || 0) / 100)], ['Average per day', A.money(avg), days + ' day' + (days === 1 ? '' : 's') + ' recorded'], ['Expected this week', A.money(avg * 7)],
        budget > 0 ? ['Left in budgets', A.money(budget - mo.expense), 'this month'] : ['Saved this month', A.money(mo.income - mo.expense), 'income minus spending']];
    }
    case 'water': { const by = d => sumDays([d], x => health('water', [x]).reduce((a, l) => a + Number(l.value), 0)); const today = by(t), avg = sumDays(w, by) / 7;
      return [['Today', today + ' glasses'], ['7-day average', avg.toFixed(1) + ' / day'], ['Goal days this week', w.filter(d => by(d) >= 8).length + ' of 7', '8+ glasses']]; }
    case 'sleep': { const l = health('sleep', w), avg = l.length ? l.reduce((a, x) => a + Number(x.value), 0) / l.length : 0, q = l.filter(x => x.quality); const last = l[l.length - 1];
      return [['Last night', last ? last.value + ' h' : '—'], ['7-day average', avg.toFixed(1) + ' h'], ['Rested score', q.length ? (q.reduce((a, x) => a + x.quality, 0) / q.length).toFixed(1) + ' / 5' : '—']]; }
    case 'move': { const l = health('workout', w), today = health('workout', [t]).reduce((a, x) => a + Number(x.value), 0), tot = l.reduce((a, x) => a + Number(x.value), 0);
      return [['Today', today + ' min'], ['This week', tot + ' min'], ['Sessions this week', String(l.length)], ['Average session', (l.length ? Math.round(tot / l.length) : 0) + ' min']]; }
    case 'study': { const ss = s.learning.sessions.filter(x => w.includes(x.date)), tot = ss.reduce((a, x) => a + Number(x.minutes), 0), by = {}; ss.forEach(x => { by[x.subject] = (by[x.subject] || 0) + Number(x.minutes); });
      const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0];
      return [['Today', s.learning.sessions.filter(x => x.date === t).reduce((a, x) => a + Number(x.minutes), 0) + ' min'], ['This week', tot + ' min'], ['Top subject', top ? top[0] : '—']]; }
    case 'task': return [['Done today', String(s.tasks.filter(x => x.doneDay === t).length)], ['Done this week', String(s.tasks.filter(x => w.includes(x.doneDay)).length)], ['Still open', String(s.tasks.filter(x => !x.done).length)]];
    case 'mood': { const avg = days => { const l = s.mind.moods.filter(x => days.includes(x.date)); return l.length ? l.reduce((a, x) => a + x.mood, 0) / l.length : 0; };
      const a = avg(w), b = avg(pw), last = s.mind.moods[s.mind.moods.length - 1], count = {}; s.mind.moods.filter(x => m30.includes(x.date)).forEach(x => { count[x.mood] = (count[x.mood] || 0) + 1; });
      const common = Object.entries(count).sort((x, y) => y[1] - x[1])[0];
      return [['Right now', last ? E.MOODS[last.mood - 1] : '—'], ['7-day average', a ? a.toFixed(1) + ' / 5' : '—'], ['Versus last week', a && b ? (a >= b ? '+' : '') + (a - b).toFixed(1) : 'Not enough data yet'], ['Most common', common ? E.MOODS[common[0] - 1] : '—']]; }
    case 'journal': case 'gratitude': { const l = s.mind.entries.filter(x => x.kind === type), days = new Set(l.map(x => x.date)); let streak = 0, d = t; while (days.has(d)) { streak++; d = A.addDays(d, -1); }
      return [['Entries', String(l.length)], ['This week', String(l.filter(x => w.includes(x.date)).length)], ['Streak', streak + ' day' + (streak === 1 ? '' : 's')]]; }
    case 'connect': { const l = s.social.logs; return [['This week', String(l.filter(x => w.includes(x.date)).length)], ['People this month', String(new Set(l.filter(x => m30.includes(x.date)).map(x => A.norm(x.who))).size)], ['Total connections', String(l.length)]]; }
    case 'breathe': { const l = s.mind.calm.filter(x => w.includes(x.date)); return [['Calm minutes this week', String(l.reduce((a, x) => a + x.minutes, 0))], ['Sessions this week', String(l.length)]]; }
  }
  return [];
};

/* ---------- proof gallery ---------- */
E.addProof = ({ challenge: c, mediaId, honor, how, sacrifice }) => {
  const e = { id: A.uid(), cid: c.id, title: c.title, honor: String(honor || A.HONORS[c.trial ? 'trial' : c.source === 'custom' ? 'custom' : c.cad] || 'Victor').slice(0, 60),
    how: String(how || '').slice(0, 600), sacrifice: String(sacrifice || '').slice(0, 600), cat: c.cat, cad: c.cad, sin: c.sin || null, exp: E.challengeExp(c), mediaId: mediaId || null, date: A.today(), at: A.iso() };
  S().gallery.unshift(e); return e;
};

/* ---------- photo storage: IndexedDB on the device, memory only if the browser blocks it ---------- */
A.media = (() => {
  const mem = new Map(); let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => { if (!window.indexedDB) return rej(new Error('no indexedDB')); const r = indexedDB.open('ascend-media', 1); r.onupgradeneeded = () => r.result.createObjectStore('m'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  const run = (mode, fn) => open().then(db => new Promise((res, rej) => { const t = db.transaction('m', mode), q = fn(t.objectStore('m')); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }));
  return {
    durable: () => !!window.indexedDB,
    put: (id, v) => run('readwrite', st => st.put(v, id)).catch(() => { mem.set(id, v); }),
    get: id => run('readonly', st => st.get(id)).then(v => v == null ? mem.get(id) : v).catch(() => mem.get(id)),
    del: id => run('readwrite', st => st.delete(id)).catch(() => {}).then(() => { mem.delete(id); })
  };
})();
