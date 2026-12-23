/* ===== MODULE: engine v5.1 — every mission step needs a real record =====
   Ticking is gone. Each challenge, sub-mission step, sub-mission and main mission now asks for the data it is about:
   amounts, minutes, names, lists, plans or a written account of what was done. The record goes where it belongs
   (spending to the ledger, workouts and sleep to Health, study to Learning, plans to Tasks, contacts to the
   relationship log, savings to a goal) and into the Records log. Multi-day steps count real entries on separate days.
   Without the record the mission cannot be completed, and timed missions still fail when their time runs out. */
(() => {
const S = () => A.state;
const WORDS = { a: 1, an: 1, one: 1, two: 2, twice: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, ten: 10 };
const numOf = w => (w == null ? null : /^\d+$/.test(w) ? Number(w) : WORDS[String(w).toLowerCase()] || null);

/* ---------- what record a mission needs ----------
   { k: kind, n: items per record, days: separate days needed, times: records needed, label } */
E.REC_KINDS = Object.assign({}, ...Object.keys(A.INPUTS).map(k => ({ [k]: A.INPUTS[k] })), {
  list: ['Write it down', 'list', 'Each item on its own line'],
  plan: ['Make the plan', 'calendar', 'What, and when'],
  note: ['Record what you did', 'pen', 'What you did and what came of it'],
  amount: ['Record the amount', 'wallet', 'How much, and where it went']
});
const BASE = new Set(Object.keys(A.INPUTS));
E.inferRec = (title, fixed, cat) => {
  const t = String(title || '').toLowerCase(), r = {};
  let m = t.match(/(\d+|a|one|two|three|four|five|seven|ten) (day|night)s?\b|(\d+|a|one|two|three|four) weeks?\b|for a month|for (\d+) days?/);
  if (m && !/this week|every (monday|friday)|each day/.test(t.slice(0, m.index))) {
    if (m[1]) r.days = numOf(m[1]); else if (m[3]) r.days = numOf(m[3]) * 7; else if (m[4]) r.days = Number(m[4]); else r.days = 30;
  }
  if ((!r.days || r.days === 1) && /for a week|all week/.test(t) && /a day|each day|every day|daily/.test(t)) r.days = 7;
  if (r.days === 1) delete r.days;
  if (/^plan meals for/.test(t)) delete r.days; if (r.days > 90) r.days = 90;
  m = t.match(/(\d+|three|twice|two|four|five) (workouts|times|sessions)|\b(twice)\b/); if (m && !r.days) r.times = numOf(m[1] || m[3]) || 2;
  const listN = (t.match(/^(?:list|write down|write your top|write|name|pick|choose|set budgets for your top|gather|find)\s+(?:your\s+|every\s+|the\s+|one\s+|a\s+)?(?:top\s+)?(\d+|one|two|three|five|ten)\b/) || [])[1];
  const k = fixed && BASE.has(fixed) ? fixed
    : /^(set budgets|plan meals|send \d|spot one|name one|write down|list)/.test(t) ? 'list'
    : /spending|transactions|expenses?\b/.test(t) ? 'spend'
    : /\bwater\b/.test(t) ? 'water'
    : /\bsleep\b/.test(t) ? 'sleep'
    : /\bmood/.test(t) ? 'mood'
    : /grateful|gratitude/.test(t) ? 'gratitude'
    : /breath|quiet|stillness|calm break|meditat/.test(t) ? 'breathe'
    : /^(journal|write about|write a letter|weekly (reflection|mind check|values)|journal)/.test(t) || /journal|reflection|did well each day/.test(t) ? 'journal'
    : /^(list|write down|write your top|write \d|write 3|name|pick|choose|set budgets|add the accounts|gather)/.test(t) ? 'list'
    : /reach out|message|conversation|\bcall\b|thank|tell (them|someone)|listen|meet-?up|follow-up question|keep in touch|gathering|friendship|quality time|start one conversation/.test(t) ? 'connect'
    : /contribution|\bsave\b|savings|extra payment|emergency fund|25% of the target/.test(t) ? 'amount'
    : /workout|\bmove\b|active|exercise|\btrain|walk|jog|fitness|baseline|retest|low-impact/.test(t) ? 'move'
    : /study|practi[sc]e|chapter|module|course|notes|lesson|questions|practice test|explain it/.test(t) ? 'study'
    : /^plan|schedule|target date|review plan|give each|make a (review )?plan|plan tomorrow|plan your day/.test(t) ? 'plan'
    : /priority task|finish your top/.test(t) ? 'task'
    : 'note';
  r.k = k;
  if (k === 'note' && cat === 'fitness' && (r.days || r.times || /week/.test(t))) r.k = 'move';
  if (k === 'note' && cat === 'learning' && (r.days || r.times)) r.k = 'study';
  if (r.k === 'list') { const sn = t.match(/^(?:send|plan meals for) (\d+)/); r.n = Math.min(Math.max((sn && Number(sn[1])) || numOf(listN) || (/^list\b/.test(t) ? 3 : 1), 1), 12); }
  if (k === 'connect') { const c = t.match(/(\d+|three|five) (people|of them)/); if (c && !r.days) r.n = Math.min(numOf(c[1]) || 1, 10); }
  return r;
};
E.specOf = (item, type) => {
  if (!item) return null;
  if (!item.rec || typeof item.rec !== 'object' || !E.REC_KINDS[item.rec.k]) {
    let cat = item.cat;
    if (!cat && type === 'step') { const sub = S().subs.find(x => (x.tasks || []).includes(item)), m = sub && S().mains.find(y => y.id === sub.mainId); cat = m && m.cat; }
    item.rec = E.inferRec(item.title, type === 'ch' ? item.input : null, cat);
  }
  return item.rec;
};

/* ---------- counting real entries ---------- */
const weekStart = d => { let s = A.dayKey(d); const wk = A.weekKey(d); for (let i = 0; i < 7; i++) { const p = A.addDays(s, -1); if (A.weekKey(A.parseDay(p)) !== wk) break; s = p; } return s; };
const dayOf = iso => { const d = iso ? new Date(iso) : null; return d && !isNaN(d) ? A.dayKey(d) : A.today(); };
E.periodStart = c => {
  if (!c || c.once || !['daily', 'weekly', 'monthly'].includes(c.cad)) return dayOf(c && c.createdAt);
  return c.cad === 'daily' ? A.today() : c.cad === 'weekly' ? weekStart(A.now()) : A.monthKey() + '-01';
};
// Dates of entries of a kind since a day. Entries kept elsewhere in Metanoia count, so a workout logged in Health counts too.
E.entryDates = (k, since, ref) => {
  const s = S(), ok = d => d && d >= since;
  const pick = (arr, f = x => x.date) => arr.map(f).filter(ok);
  switch (k) {
    case 'spend': return pick(s.finance.transactions.filter(t => t.type === 'expense')).concat((s.finance.noSpend || []).filter(ok));
    case 'water': return pick(s.health.logs.filter(l => l.type === 'water'));
    case 'sleep': return pick(s.health.logs.filter(l => l.type === 'sleep'));
    case 'move': return pick(s.health.logs.filter(l => l.type === 'workout' || l.type === 'steps'));
    case 'study': return pick(s.learning.sessions);
    case 'task': return pick(s.tasks.filter(x => x.done), x => x.doneDay);
    case 'mood': return pick(s.mind.moods);
    case 'journal': return pick(s.mind.entries.filter(e => e.kind === 'journal'));
    case 'gratitude': return pick(s.mind.entries.filter(e => e.kind === 'gratitude'));
    case 'connect': return pick(s.social.logs);
    case 'breathe': return pick(s.mind.calm);
  }
  return pick((s.records || []).filter(r => r.ref === ref));
};
// Where an item stands: { need, have, unit, ready, label }
E.recState = (item, type) => {
  const sp = E.specOf(item, type); if (!sp) return { ready: true, need: 0, have: 0 };
  const since = type === 'ch' ? E.periodStart(item) : dayOf(item.createdAt);
  const pk = type === 'ch' ? (item.once ? 'once' : E.periodKey(item.cad)) : 'once';
  const own = (S().records || []).filter(r => r.ref === item.id && (type !== 'ch' || r.pk === pk));
  let need, have, unit;
  if (sp.days) { need = sp.days; unit = 'day'; have = new Set(E.entryDates(sp.k, since, item.id).concat(own.map(r => r.date))).size; }
  else if (sp.times) { need = sp.times; unit = 'time'; have = Math.max(own.length, BASE.has(sp.k) ? E.entryDates(sp.k, since, item.id).length : 0); }
  else { need = 1; unit = 'record'; have = own.length ? 1 : 0;
    // Real data already logged elsewhere in Metanoia (the ledger, Health, Learning, Mind) counts too.
    if (!have && BASE.has(sp.k) && E.entryDates(sp.k, since, item.id).length) have = 1;
    if (!have && type === 'ch' && item.verify && E.VERIFY && E.VERIFY[item.verify]) { try { if (E.VERIFY[item.verify]()) have = 1; } catch (e) {} } }
  return { need, have: Math.min(have, need), unit, ready: have >= need, spec: sp, recordedToday: own.some(r => r.date === A.today()) };
};
E.recLabel = st => st.unit === 'record' ? (st.ready ? 'Recorded' : 'Needs a record') : `${st.have} of ${st.need} ${st.unit}s recorded`;

/* ---------- saving a record ---------- */
E.baseSummary = (k, d) => { const n = x => Math.round(Number(x) || 0), cut = x => { x = String(x || '').trim(); return x.length > 90 ? x.slice(0, 88) + '…' : x; };
  switch (k) {
    case 'spend': { if (d.none) return 'No spending today'; const its = (d.items || []).filter(i => Number(i.amount) > 0); return its.map(i => A.money(Number(i.amount)) + ' ' + (i.note || i.cat || '')).join(', '); }
    case 'water': return n(d.glasses) + ' glasses of water';
    case 'sleep': return (Number(d.hours) || 0) + ' h of sleep, rested ' + n(d.quality || 3) + ' of 5';
    case 'move': return n(d.minutes) + ' min' + (d.what ? ' · ' + cut(d.what) : '');
    case 'study': return cut(d.subject) + ' · ' + n(d.minutes) + ' min';
    case 'task': return cut(d.title) || 'Task finished';
    case 'mood': return (E.MOODS && E.MOODS[n(d.mood) - 1]) || 'Mood logged';
    case 'journal': return cut(d.text);
    case 'gratitude': return (d.items || []).filter(Boolean).map(cut).join(' · ');
    case 'connect': return cut(d.who) + (d.how ? ' · ' + d.how : '');
    case 'breathe': return n(d.minutes) + ' min of calm';
  } return ''; };
const clip = (x, n) => String(x == null ? '' : x).trim().slice(0, n);
E.saveRecord = (item, type, d = {}) => {
  const s = S(), sp = E.specOf(item, type); if (!sp) return { ok: false, error: 'Nothing to record.' };
  const t = A.today(), at = A.iso(), bad = error => ({ ok: false, error });
  const title = item.title, pk = type === 'ch' ? (item.once ? 'once' : E.periodKey(item.cad)) : 'once';
  let summary = '', data = {};
  if (sp.k === 'connect' && (sp.n || 1) > 1) {
    const who = (d.people || []).map(x => clip(x, 60)).filter(Boolean);
    if (new Set(who.map(A.norm)).size < sp.n) return bad(`Write the names of ${sp.n} different people.`);
    who.slice(0, sp.n).forEach(w => s.social.logs.push({ id: A.uid(), who: w, how: d.how || 'message', note: clip(d.note, 120), date: t, at }));
    data = { people: who.slice(0, sp.n), how: d.how || 'message' }; summary = who.slice(0, sp.n).join(', ');
  } else if (BASE.has(sp.k)) {
    const r = E.recordInput(sp.k, d); if (!r.ok) return r;
    data = Object.assign({}, d); delete data.accountId; summary = r.summary || E.baseSummary(sp.k, d) || A.INPUTS[sp.k][0];
    if (r.created) data.createdWallet = true;
  } else if (sp.k === 'list') {
    const items = (d.items || []).map(x => clip(x, 160)).filter(Boolean), n = sp.n || 3;
    if (items.length < n) return bad(n === 1 ? 'Write your answer first.' : `Write all ${n}. You have ${items.length}.`);
    if (new Set(items.map(A.norm)).size < Math.min(items.length, n)) return bad('Each line should be different.');
    data = { items: items.slice(0, 12) }; summary = items.slice(0, n).join(' · ');
  } else if (sp.k === 'plan') {
    const what = clip(d.what, 120), when = String(d.when || '');
    if (what.length < 4) return bad('Write what you plan to do.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(when)) return bad('Pick the day.');
    if (when < t) return bad('Pick today or a day ahead.');
    s.tasks.push({ id: A.uid(), title: what, due: when, pri: 'high', cat: 'personal', done: false, createdAt: at, updatedAt: at });
    data = { what, when }; summary = what + ' · ' + A.fmtDay(when);
  } else if (sp.k === 'amount') {
    const amt = A.round2(Number(d.amount)); if (!(amt > 0 && amt <= 1e9)) return bad('Enter the amount.');
    const g = d.goalId && s.finance.goals.find(x => x.id === d.goalId);
    if (g) { g.current = A.round2(Number(g.current || 0) + amt); A.touch(g); }
    data = { amount: amt, note: clip(d.note, 120), goal: g ? g.name : '' }; summary = A.money(amt) + (g ? ' to ' + g.name : '') + (data.note ? ' · ' + data.note : '');
  } else { // note
    const text = clip(d.text, 2000); if (text.length < 15) return bad('Write a little more about what you did (at least 15 characters).');
    data = { text }; summary = text.length > 90 ? text.slice(0, 88) + '…' : text;
  }
  s.records = s.records || [];
  s.records.push({ id: A.uid(), ref: item.id, refType: type, pk, kind: sp.k, title: clip(title, 90), summary: clip(summary, 240), data, date: t, at });
  if (s.records.length > 3000) s.records.splice(0, s.records.length - 3000);
  item.updatedAt = at;
  return { ok: true, summary, state: E.recState(item, type) };
};

/* ---------- completing now needs the record ---------- */
const needRec = (st) => ({ granted: 0, reason: 'record', events: [], need: st });
const completeV51 = E.completeChallenge;
E.completeChallenge = (id, o = {}) => {
  const c = S().challenges.find(x => x.id === id);
  if (c && c.status === 'active' && !E.isDone(c) && !o.skipRecord) { const st = E.recState(c, 'ch'); if (!st.ready) return needRec(st); }
  return completeV51(id);
};
const toggleV51 = E.toggleTask;
E.toggleTask = (subId, taskId) => {
  const x = S().subs.find(y => y.id === subId), t = x && x.tasks.find(k => k.id === taskId);
  if (t && !t.done) { if (!t.createdAt) t.createdAt = x.createdAt; const st = E.recState(t, 'step'); if (!st.ready) return needRec(st); }
  return toggleV51(subId, taskId);
};
// A sub-mission clears when its steps are done; one with no steps needs a written record of its own.
const subV51 = E.completeSub;
E.completeSub = id => {
  const x = S().subs.find(y => y.id === id); if (!x) return { granted: 0, events: [] };
  if (x.tasks.length ? x.tasks.some(k => !k.done) : !E.recState(x, 'sub').ready) return needRec(x.tasks.length ? { unit: 'step', need: x.tasks.length, have: x.tasks.filter(k => k.done).length } : E.recState(x, 'sub'));
  return subV51(id);
};
const mainV51 = E.completeMain;
E.completeMain = id => {
  const m = S().mains.find(y => y.id === id); if (!m) return { granted: 0, events: [] };
  const subs = S().subs.filter(x => x.mainId === id && x.status !== 'suggested' && x.status !== 'removed');
  if (subs.length ? subs.some(x => x.status !== 'done') : !E.recState(m, 'main').ready) return needRec(subs.length ? { unit: 'sub-mission', need: subs.length, have: subs.filter(x => x.status === 'done').length } : E.recState(m, 'main'));
  return mainV51(id);
};
E.reasonTextV51 = E.reasonText;
E.reasonText = r => r === 'record' ? 'Record it first. This mission completes only with a real entry.' : (E.reasonTextV51 ? E.reasonTextV51(r) : '');
E.recSpecFor = (item, type) => (type === 'sub' || type === 'main') && !item.rec ? (item.rec = { k: 'note' }) : E.specOf(item, type);

/* ---------- save fields ---------- */
const freshR = A.fresh;
A.fresh = () => { const s = freshR(); s.records = []; return s; };
const normR = A.normalize;
A.normalize = s => {
  normR(s);
  if (!Array.isArray(s.records)) s.records = [];
  s.records = s.records.filter(r => r && typeof r.ref === 'string' && E.REC_KINDS[r.kind]).slice(-3000);
  (s.challenges || []).forEach(c => { if (c.rec && !E.REC_KINDS[c.rec.k]) delete c.rec; });
  (s.subs || []).forEach(x => (x.tasks || []).forEach(t => { if (t.rec && !E.REC_KINDS[t.rec.k]) delete t.rec; if (!t.createdAt) t.createdAt = x.createdAt; }));
  return s;
};
})();
