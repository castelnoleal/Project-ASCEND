/* ===== MODULE: core — utilities, dates, money, storage, migration ===== */
'use strict';
const A = window.ASC = window.ASC || {};
A.VERSION = '5.0.0-test';
A.SCHEMA = 2;
A.KEY = 'ascend.data.v2';
A.KEY_PREV = 'ascend.data.v2.prev';
A.KEY_V1 = 'ascend.offline.v1';

/* --- time (A._clock lets tests fix "now") --- */
const pad = n => String(n).padStart(2, '0');
A.now = () => new Date(A._clock != null ? A._clock : Date.now());
A.iso = () => A.now().toISOString();
// Local calendar day. v1 used toISOString(), which is UTC and rolled the day over at 8 AM in the Philippines.
A.dayKey = (d = A.now()) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
A.today = () => A.dayKey(A.now());
A.monthKey = (d = A.now()) => A.dayKey(d).slice(0, 7);
A.weekKey = (d = A.now()) => {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear();
  const w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7);
  return y + '-W' + pad(w);
};
A.parseDay = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
A.addDays = (s, n) => { const d = A.parseDay(s); d.setDate(d.getDate() + n); return A.dayKey(d); };
A.daysBetween = (a, b) => Math.round((A.parseDay(b) - A.parseDay(a)) / 864e5);
A.lastDays = n => { const out = [], t = A.today(); for (let i = n - 1; i >= 0; i--) out.push(A.addDays(t, -i)); return out; };
A.fmtDay = s => { if (!s) return ''; const t = A.today(); if (s === t) return 'Today'; if (s === A.addDays(t, -1)) return 'Yesterday';
  return A.parseDay(s).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); };

/* --- ids, escaping, numbers --- */
A.uid = () => (globalThis.crypto && crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10));
A.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
A.norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
A.clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
// Money is stored as decimals (v1-compatible) but always summed in whole cents to avoid float drift.
A.cents = v => Math.round((Number(v) || 0) * 100);
A.round2 = v => Math.round((Number(v) || 0) * 100) / 100;
A.sumMoney = arr => arr.reduce((s, v) => s + A.cents(v), 0) / 100;
A.money = (n, opts) => {
  const cur = (A.state && A.state.settings && A.state.settings.currency) || 'PHP';
  try { return new Intl.NumberFormat('en-PH', Object.assign({ style: 'currency', currency: cur }, opts || {})).format(Number(n) || 0); }
  catch (e) { return cur + ' ' + (Number(n) || 0).toFixed(2); }
};
A.moneyShort = n => A.money(n, { maximumFractionDigits: 0 });

/* --- schema v2 --- */
A.ATTR_KEYS = ['finDiscipline', 'finAwareness', 'vitality', 'intelligence', 'productivity', 'consistency', 'social', 'resilience'];
A.fresh = () => {
  const at = A.iso();
  return {
    version: 2, createdAt: at, updatedAt: at,
    meta: { deviceId: A.uid(), mode: 'guest', account: null, migratedFrom: null, lastBackup: null, tombstones: [] },
    profile: { name: 'Player', onboarded: false, onboardedAt: null, primary: null, secondary: [], difficulty: 'normal', title: null, classification: null },
    attributes: { finDiscipline: 10, finAwareness: 10, vitality: 10, intelligence: 10, productivity: 10, consistency: 10, social: 10, resilience: 10 },
    mains: [], subs: [], challenges: [], rewards: [],
    streak: { current: 0, best: 0, last: null },
    achievements: {},
    finance: { accounts: [], transactions: [], budgets: [], goals: [], debts: [], noSpend: [] },
    health: { logs: [] }, learning: { sessions: [] }, tasks: [], habits: [],
    // v3 (additive, same schema family): mind & relationships logs, rituals, paths, bosses, proof gallery, failures
    mind: { moods: [], entries: [], calm: [] }, social: { logs: [] },
    rituals: [], aspects: {}, bosses: {}, gallery: [], failures: [], notifySent: {},
    settings: { currency: 'PHP', aiConsent: false, reduceMotion: false, motion: 'full', haptics: true, sound: true, voice: true, intro: true,
      notify: { on: false, rituals: true, timed: true, boss: true, daily: '19:00' } }
  };
};

// Fill any missing keys from defaults so older or partial saves keep working (forward-compatible normalisation).
A.normalize = s => {
  const d = A.fresh();
  const fill = (t, src) => { for (const k in src) { if (t[k] === undefined || t[k] === null && src[k] !== null) t[k] = src[k];
    else if (src[k] && typeof src[k] === 'object' && !Array.isArray(src[k]) && typeof t[k] === 'object' && !Array.isArray(t[k])) fill(t[k], src[k]); } };
  const hadMotion = !!(s.settings && s.settings.motion);
  fill(s, d);
  if (!hadMotion) s.settings.motion = s.settings.reduceMotion ? 'reduced' : 'full';
  for (const k of A.ATTR_KEYS) s.attributes[k] = A.clamp(Number(s.attributes[k]) || 0, 0, 100);
  s.challenges.forEach(c => {
    if (!Array.isArray(c.doneKeys)) c.doneKeys = [];
    // v3: missions with an auto-verify rule ask for the real entry; system epic and boss missions ask for photo proof
    if (c.input === undefined) c.input = (A.VERIFY_INPUT && A.VERIFY_INPUT[c.verify]) || (A.TITLE_INPUT && A.TITLE_INPUT[c.title]) || null;
    if (c.proof === undefined) c.proof = c.source === 'system' && (c.cad === 'epic' || c.cad === 'boss');
  });
  if (!s.meta.ritualsSeeded && A.RITUAL_DEFAULTS) { s.meta.ritualsSeeded = true; if (!s.rituals.length) s.rituals = A.RITUAL_DEFAULTS.map(r => Object.assign({ id: A.uid(), last: null }, r)); }
  s.subs.forEach(x => { if (!Array.isArray(x.tasks)) x.tasks = []; });
  s.habits.forEach(h => { if (!Array.isArray(h.checks)) h.checks = []; });
  return s;
};

/* --- v1 → v2 migration (v1 key is left untouched as a rollback copy) --- */
A.xpNeeded = l => 100 + Math.max(0, l - 1) * 35;
A.migrateV1 = o => {
  const s = A.fresh(), at = A.iso();
  s.meta.migratedFrom = 'v1';
  s.profile.name = String((o.profile && o.profile.name) || 'Player').slice(0, 28);
  const num = v => (Number.isFinite(Number(v)) ? Number(v) : 0);
  s.finance.accounts = (o.accounts || []).map(a => ({ id: String(a.id || A.uid()), name: String(a.name || 'Account'), type: String(a.type || 'Other'), opening: num(a.opening), updatedAt: at }));
  s.finance.transactions = (o.transactions || []).filter(t => t && ['income', 'expense', 'transfer'].includes(t.type)).map(t => ({
    id: String(t.id || A.uid()), type: t.type, amount: A.round2(Math.abs(num(t.amount))), accountId: String(t.accountId || ''),
    toAccountId: t.toAccountId ? String(t.toAccountId) : null, category: String(t.category || 'Other'),
    description: String(t.description || ''), date: String(t.date || A.today()).slice(0, 10), updatedAt: at }));
  s.finance.budgets = (o.budgets || []).map(b => ({ id: String(b.id || A.uid()), name: String(b.name || b.category || 'Budget'), category: String(b.category || 'Other'), amount: num(b.amount), period: 'monthly', updatedAt: at }));
  s.finance.goals = (o.goals || []).map(g => ({ id: String(g.id || A.uid()), name: String(g.name || 'Goal'), target: num(g.target), current: num(g.current), date: g.date || '', updatedAt: at }));
  const a = o.attributes || {};
  const map = { discipline: 'finDiscipline', awareness: 'finAwareness', vitality: 'vitality', intelligence: 'intelligence', consistency: 'consistency' };
  for (const k in map) if (a[k] != null) s.attributes[map[k]] = A.clamp(num(a[k]), 0, 100);
  // Carry over EXP exactly: everything earned in finished levels plus the current bar.
  let total = Math.max(0, num(o.xp));
  for (let l = 1; l < Math.max(1, num(o.level) || 1); l++) total += A.xpNeeded(l);
  if (total > 0) s.rewards.push({ id: A.uid(), key: 'migrate:v1', src: 'migration', exp: total, day: A.today(), at, label: 'Progress carried over from the test build', capped: false });
  const catOf = k => ({ finance: 'finance', discipline: 'personal', health: 'health', learning: 'education' }[k] || 'personal');
  (o.missions || []).forEach(m => {
    s.challenges.push({ id: String(m.id || A.uid()), title: String(m.title || 'Mission'), desc: String(m.desc || ''), cat: catOf(m.kind), cad: 'daily',
      diff: 'normal', source: /^m[1-5]$/.test(m.id) ? 'system' : 'custom', status: 'active', mainId: null, verify: m.id === 'm1' ? 'tx_today' : null,
      doneKeys: m.doneOn ? [String(m.doneOn)] : [], createdAt: at });
  });
  if (Array.isArray(o.completed) && o.completed.length) s.achievements.quest_starter = at;
  return A.normalize(s);
};

/* --- persistence --- */
A.readKey = k => { try { const raw = localStorage.getItem(k); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } };
A.load = () => {
  A.newerData = false;
  for (const k of [A.KEY, A.KEY_PREV]) {
    const o = A.readKey(k);
    if (o && typeof o === 'object' && o.version === 2) return A.normalize(o);
    if (o && o.version > 2) { A.newerData = true; return A.normalize(o); }
  }
  const v1 = A.readKey(A.KEY_V1);
  if (v1 && v1.version === 1) { const s = A.migrateV1(v1); A.state = s; A.save(); return s; }
  return A.normalize(A.fresh());
};
A.save = () => {
  if (A.newerData) { A.ui && A.ui.toast('Saved data is from a newer ASCEND version. Changes are not being saved.', 'warn'); return false; }
  A.state.updatedAt = A.iso();
  try {
    const old = localStorage.getItem(A.KEY);
    if (old) localStorage.setItem(A.KEY_PREV, old); // one-step recovery copy
    localStorage.setItem(A.KEY, JSON.stringify(A.state));
    return true;
  } catch (e) { A.ui && A.ui.toast('Device storage is full or blocked. Export a backup now.', 'warn'); return false; }
};
A.tomb = (coll, id) => { const t = A.state.meta.tombstones; t.push({ coll, id, at: A.iso() }); if (t.length > 500) t.splice(0, t.length - 500); };
A.touch = obj => { obj.updatedAt = A.iso(); return obj; };

/* --- backup --- */
A.parseBackup = text => {
  const o = JSON.parse(text);
  if (o && o.version === 1 && Array.isArray(o.accounts) && Array.isArray(o.transactions)) return A.migrateV1(o);
  if (o && o.version === 2 && o.profile && o.finance && Array.isArray(o.rewards)) { delete o.media; return A.normalize(o); }
  throw new Error('Not an ASCEND backup');
};
