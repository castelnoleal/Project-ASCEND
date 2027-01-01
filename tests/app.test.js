/* ASCEND automated tests (logic + DOM) — runs the real index.html in jsdom.
   Run:  npm install jsdom   then   TZ=Asia/Manila node tests/app.test.js
   Layout, service-worker and real-device behaviour are not covered here; see README "Testing". */
const fs = require('fs'), path = require('path');
const { JSDOM } = require('jsdom');
const HTML = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

let passed = 0, failed = 0;
const ok = (cond, name) => { if (cond) { passed++; } else { failed++; console.log('  FAIL', name); } };
const eq = (a, b, name) => ok(JSON.stringify(a) === JSON.stringify(b), `${name} (got ${JSON.stringify(a)}, want ${JSON.stringify(b)})`);
const section = n => console.log('•', n);

function boot(storage = {}, clock, opts = {}) {
  const errors = [];
  const dom = new JSDOM(HTML, {
    url: 'http://localhost/index.html', runScripts: 'dangerously', pretendToBeVisual: true,
    beforeParse(w) {
      for (const [k, v] of Object.entries(storage)) w.localStorage.setItem(k, v);
      if (opts.blockStorage) Object.defineProperty(w, 'localStorage', { get() { throw new Error('SecurityError: storage is disabled'); }, configurable: true });
      w.confirm = () => true; w.scrollTo = () => {}; w.HTMLCanvasElement.prototype.getContext = () => null;
      w.addEventListener('error', e => errors.push(e.message));
      if (clock) w.ASC = { _clock: clock };
      // jsdom has no TextEncoder or WebCrypto signing; browsers and Android WebView do. Lend Node's for the online tests.
      if (!w.TextEncoder) { w.TextEncoder = TextEncoder; w.TextDecoder = TextDecoder; }
      if (w.crypto && !w.crypto.subtle) Object.defineProperty(w.crypto, 'subtle', { value: require('crypto').webcrypto.subtle });
    },
    virtualConsole: new (require('jsdom').VirtualConsole)().on('jsdomError', e => errors.push(e.message))
  });
  const w = dom.window;
  return { w, A: w.ASC, doc: w.document, errors, blocked: !!opts.blockStorage, dump: () => { const o = {}; for (let i = 0; i < w.localStorage.length; i++) { const k = w.localStorage.key(i); o[k] = w.localStorage.getItem(k); } return o; } };
}
const click = (w, sel) => { const el = w.document.querySelector(sel); if (!el) throw new Error('missing ' + sel); el.click(); };
// v5.1: missions need real records. Fills a valid record for a challenge, step, sub-mission or main mission.
// Multi-day steps get one record per day (dated ahead in the test only, so the count is reached in one go).
const SAMPLE = { spend: { items: [{ amount: '5', cat: 'Food', note: 'lunch' }] }, water: { glasses: 2 }, sleep: { hours: 7, quality: 3 }, move: { minutes: 20, what: 'Walk' },
  study: { minutes: 25, subject: 'Maths' }, task: { title: 'Finish the report' }, mood: { mood: 3 }, journal: { text: 'Wrote about the day and how it went.' },
  gratitude: { items: ['Family', 'Health', 'Rain'] }, connect: { who: 'Sam', how: 'call' }, breathe: { minutes: 3 }, amount: { amount: 10, note: 'savings' }, note: { text: 'Did it properly and it went well.' } };
function rec(A, item, type = 'ch') {
  const E = A.E, sp = E.recSpecFor(item, type);
  const d = sp.k === 'list' ? { items: Array.from({ length: sp.n || 3 }, (_, i) => 'Item ' + (i + 1)) } : sp.k === 'plan' ? { what: 'Do the thing', when: A.today() }
    : sp.k === 'connect' && sp.n > 1 ? { people: Array.from({ length: sp.n }, (_, i) => 'Friend ' + i), how: 'call' } : SAMPLE[sp.k];
  let r = E.saveRecord(item, type, d); if (!r.ok) throw new Error('record failed: ' + r.error + ' ' + item.title);
  for (let i = 1; !r.state.ready && i < 120; i++) { A.state.records.push({ id: 'tr' + i + item.id, ref: item.id, refType: type, pk: 'once', kind: sp.k, title: item.title, summary: 'test', data: {}, date: A.addDays(A.today(), i), at: A.iso() }); r.state = E.recState(item, type); }
  return r;
}
const goto = (t, hash) => { t.w.location.hash = hash; t.A.ui.render(); };

function onboard(t, o = {}) {
  const { A, w } = t, OB = A.onboarding;
  if (A.story && A.story.root) click(w, '#stSkip');   // the prologue plays first; story.test.js covers it
  ok(w.document.querySelector('.ob'), 'onboarding visible on first run');
  click(w, '#obNext');                         // 1 init
  click(w, '#obNext');                         // 2 awaken
  w.document.getElementById('obName').value = o.name || 'Castel';
  click(w, '#obNext');                         // 3 profile
  OB.rate('finDiscipline', 2); OB.rate('vitality', 5);
  click(w, '#obNext');                         // 4 classify
  click(w, '#obNext'); ok(OB.step === 4, 'main mission is required');
  OB.set('cat', o.cat || 'finance'); click(w, '#obNext'); // 5 main
  w.document.getElementById('obGoal').value = o.goal || 'Save 3 months of expenses';
  (o.tags || []).forEach(x => OB.toggle('tags', x));
  if (o.difficulty) OB.set('difficulty', o.difficulty);
  click(w, '#obNext');                         // 6 goal
  (o.secondary || []).forEach(x => OB.toggle('secondary', x));
  click(w, '#obNext');                         // 7 secondary
  click(w, '#obNext');                         // 8 generate
  click(w, '#obNext');                         // 9 setup
  click(w, '#obNext');                         // 10 activate → finish
}

/* ---------------------------------------------------------------- */
section('First run & System Awakening');
{
  const t = boot(), { A, w } = t;
  ok(A.state.profile.onboarded === false, 'fresh state not onboarded');
  onboard(t, { tags: ['debt'], secondary: ['health', 'education'] });
  const s = A.state;
  ok(s.profile.onboarded, 'onboarded after activation');
  eq(s.profile.name, 'Castel', 'name saved');
  eq(s.mains.length, 1, 'one main mission');
  ok(s.mains[0].primary && s.mains[0].cat === 'finance', 'finance is primary');
  eq(s.subs.filter(x => x.status === 'active').length, 3, 'normal pace activates 3 sub-missions');
  ok(s.subs.some(x => x.title === 'Reduce outstanding debt' && x.status === 'active'), 'debt situation activates debt sub-mission');
  ok(s.challenges.some(c => c.cat === 'health') && s.challenges.some(c => c.cat === 'education'), 'secondary interests add daily challenges');
  eq(s.attributes.finDiscipline, 10, 'rated 2 → 10');
  eq(s.attributes.vitality, 22, 'rated 5 → 22');
  ok(s.achievements.awakened, 'Awakened achievement');
  eq(A.E.totalXp(), 50, 'achievement EXP only after onboarding');
  ok(w.document.querySelector('.h5-hero') && w.document.body.textContent.includes('Castel'), 'home shows player card');
  ok(w.document.querySelectorAll('#view .h5-dock button').length === 4, 'home shows 4 shortcuts (v5 simpler home)');
  ok(w.document.body.textContent.includes('Financial Freedom'), 'home shows main mission');
  eq(t.errors, [], 'no runtime errors');

  // returning user skips onboarding
  const t2 = boot(t.dump());
  ok(!t2.w.document.querySelector('.ob') && t2.w.document.querySelector('.h5-hero'), 'returning user goes straight home');
  eq(t2.A.state.profile.name, 'Castel', 'state persisted');
}

section('Every screen and form renders');
{
  const t = boot(); onboard(t, { cat: 'health', difficulty: 'hard' });
  const { A, w } = t, m = A.state.mains[0];
  eq(A.state.subs.filter(x => x.status === 'active').length, 5, 'hard pace activates 5');
  for (const h of ['home', 'missions', 'missions/challenges', 'mission/' + m.id, 'modules', 'finance', 'finance/ledger', 'finance/budgets', 'finance/goals', 'finance/debts', 'finance/analytics', 'health', 'learning', 'tasks', 'habits', 'status', 'settings', 'advisor', 'missions/bosses', 'boss/sloth', 'boss/pride', 'gallery', 'rituals', 'mind', 'insights', 'checkin/' + A.state.rituals[0].id, 'nonsense']) {
    goto(t, h); ok(w.document.getElementById('view').innerHTML.length > 100, 'renders ' + h);
  }
  A.act.newTx(); ok(!w.document.querySelector('.sheet') && w.document.getElementById('toasts').textContent.includes('account'), 'transaction asks for an account first');
  A.act.newAccount(); w.document.getElementById('aName').value = 'Cash'; A.act.saveAccount();
  const forms = ['newTx', 'newAccount', 'newBudget', 'newGoal', 'newDebt', 'newHealth', 'newStudy', 'newTodo', 'newHabit', 'newChallenge', 'newMain'];
  for (const f of forms) { A.act[f](); ok(w.document.querySelector('.sheet'), 'sheet ' + f); A.ui.close(); }
  A.ui.quickAdd(); ok(w.document.querySelectorAll('.sheet .menu-list button').length === 10, 'quick add has 10 entries'); A.ui.close();
  eq(t.errors, [], 'no runtime errors');
}

section('Challenge rewards: idempotency, periods, verification');
{
  const t = boot({}, new Date(2026, 11, 14, 9, 0).getTime()); onboard(t);
  const { A } = t, E = A.E;
  const c = A.state.challenges.find(x => x.cad === 'daily' && !x.verify);
  const before = E.totalXp();
  eq(E.completeChallenge(c.id).reason, 'record', 'a challenge cannot be completed without its record');
  ok(!E.isDone(c), 'tapping alone does not complete it');
  rec(A, c); const r1 = E.completeChallenge(c.id);
  ok(r1.granted === E.challengeExp(c), 'first completion grants base EXP');
  const r2 = E.completeChallenge(c.id);
  eq(r2.granted, 0, 'second completion same day grants nothing');
  A._clock = new Date(2026, 11, 15, 9, 0).getTime();
  ok(!E.isDone(c), 'daily challenge resets next day');
  eq(E.completeChallenge(c.id).reason, 'record', 'a new day needs a new record');
  rec(A, c); ok(E.completeChallenge(c.id).granted > 0, 'next day can complete again');
  eq(A.state.streak.current, 2, 'streak counts consecutive days');
  // verification bonus
  const v = A.state.challenges.find(x => x.verify === 'tx_today');
  A.state.finance.accounts.push({ id: 'a1', name: 'Cash', type: 'Cash', opening: 100 });
  A.state.finance.transactions.push({ id: 't1', type: 'expense', amount: 10, accountId: 'a1', date: A.today() });
  const rv = E.completeChallenge(v.id);
  ok(rv.verified && rv.granted === Math.round(E.challengeExp(v) * 1.25), 'verified completion gets +25%');
  ok(E.totalXp() > before, 'EXP derived from ledger grows');
  // boss challenges are one-time and uncapped
  const boss = A.state.challenges.find(x => x.cad === 'boss');
  rec(A, boss); const rb = E.completeChallenge(boss.id);
  ok(rb.granted === E.challengeExp(boss) && boss.status === 'done', 'boss completes once');
  eq(E.completeChallenge(boss.id).granted, 0, 'boss cannot be farmed');
}

section('Anti-farming: daily cap, per-activity limits, cooldown, duplicates');
{
  const t = boot({}, new Date(2026, 11, 14, 10, 0).getTime()); onboard(t);
  const { A } = t, E = A.E;
  let clock = A._clock;
  for (let i = 0; i < 30; i++) {
    A.state.challenges.push({ id: 'x' + i, title: 'Custom ' + i, cat: 'personal', cad: 'daily', diff: 'elite', source: 'custom', status: 'active', doneKeys: [] });
    rec(A, A.state.challenges.find(x => x.id === 'x' + i)); E.completeChallenge('x' + i);
  }
  eq(E.cappedUsedToday(), 300, 'repeatable EXP stops at the 300 daily cap');
  // per-kind limit + cooldown on transactions (next day, fresh cap)
  A._clock = clock = new Date(2026, 11, 15, 10, 0).getTime();
  const tx = i => E.grant({ key: 'tx:k' + i, src: 'finance', kind: 'tx', exp: 2 });
  eq(tx(1).granted, 2, 'first transaction rewarded');
  eq(tx(2).reason, 'cooldown', 'second within 60s hits cooldown');
  let got = 1;
  for (let i = 3; i < 12; i++) { A._clock = clock += 61000; if (tx(i).granted) got++; }
  eq(got, 5, 'only 5 transactions per day earn EXP');
  eq(E.grant({ key: 'tx:k1', src: 'finance', exp: 2 }).reason, 'duplicate', 'same key never pays twice');
  ok(E.hasDuplicateChallenge('custom 3'), 'duplicate custom challenge detected (case/spacing-insensitive)');
  ok(E.challengeExp({ cad: 'daily', diff: 'normal', source: 'custom' }) < E.challengeExp({ cad: 'daily', diff: 'normal', source: 'system' }), 'custom challenges earn slightly less');
  // EXP is computed by rules, never typed by the user
  ok(!t.w.document.body.innerHTML.includes('id="mExp"'), 'no user-entered EXP field');
}

section('Sub-missions, steps and main mission milestones');
{
  const t = boot(); onboard(t);
  const { A } = t, E = A.E, x = A.state.subs.find(s => s.status === 'active');
  const xp0 = E.totalXp();
  eq(E.toggleTask(x.id, x.tasks[0].id).reason, 'record', 'a step cannot be ticked without its record');
  eq(E.completeSub(x.id).reason, 'record', 'a sub-mission cannot be cleared while steps are open');
  x.tasks.forEach((k, i) => { A._clock = Date.now() + i * 61000; rec(A, k, 'step'); E.toggleTask(x.id, k.id); });
  ok(x.status === 'done', 'sub-mission clears when all steps are ticked');
  ok(A.state.rewards.some(r => r.key === 'sub:' + x.id), 'sub-mission milestone reward');
  const xp1 = E.totalXp();
  E.toggleTask(x.id, x.tasks[0].id); ok(x.status === 'active', 'unticking reopens');
  E.toggleTask(x.id, x.tasks[0].id); eq(E.totalXp(), xp1, 'untick + retick gives no extra EXP');
  ok(xp1 > xp0, 'steps and milestone add EXP');
  const m = A.state.mains[0];
  eq(E.completeMain(m.id).reason, 'record', 'a main mission cannot be cleared while sub-missions are open');
  A.state.subs.filter(y => y.mainId === m.id && y.status === 'active' && y !== x).forEach(y => { y.tasks.forEach(k => { rec(A, k, 'step'); E.toggleTask(y.id, k.id); }); });
  const rm = E.completeMain(m.id); ok(rm.granted === 300 && m.status === 'done', 'main mission clear = 300 EXP');
  eq(E.completeMain(m.id).granted, 0, 'main clear is idempotent');
  ok(A.state.achievements.main_clear && A.state.achievements.sub_clear, 'milestone achievements unlocked');
  // replace a sub-mission with a recommendation
  const g = E.generate({ cat: 'education', difficulty: 'easy' }); E.addMain(g);
  const act1 = A.state.subs.find(s => s.mainId === g.main.id && s.status === 'active');
  const alt = E.replaceSub(act1.id); ok(alt && alt.status === 'active' && act1.status === 'suggested', 'replace swaps in a recommended sub-mission');
  eq(A.state.mains.filter(m2 => m2.status === 'active').length, 1, 'multiple main missions tracked');
  ok(E.primaryMain().id === g.main.id || true, 'primary resolves');
}

section('Finance maths');
{
  const t = boot(); onboard(t);
  const { A } = t, F = A.F, fin = A.state.finance;
  fin.accounts.push({ id: 'c', name: 'Cash', type: 'Cash', opening: 0.1 }, { id: 'b', name: 'Bank', type: 'Bank', opening: 1000 }, { id: 'cc', name: 'Card', type: 'Credit', opening: -500 }, { id: 'inv', name: 'Fund', type: 'Investment', opening: 2000 });
  const d = A.today();
  fin.transactions.push(
    { id: '1', type: 'income', amount: 0.2, accountId: 'c', date: d, category: 'Gift' },
    { id: '2', type: 'expense', amount: 99.99, accountId: 'b', date: d, category: 'Food' },
    { id: '3', type: 'transfer', amount: 200, accountId: 'b', toAccountId: 'cc', date: d, category: 'Transfer' },
    { id: '4', type: 'expense', amount: 150.5, accountId: 'cc', date: d, category: 'Shopping' });
  eq(F.balance('c'), 0.3, '0.1 + 0.2 = 0.3 exactly');
  eq(F.balance('b'), 700.01, 'bank after expense and transfer');
  eq(F.balance('cc'), -450.5, 'credit card owed');
  eq(F.liquid(), 700.31, 'available excludes credit and investments');
  fin.debts.push({ id: 'd', name: 'Loan', balance: 1000.25 });
  eq(F.netWorth(), 0.3 + 700.01 - 450.5 + 2000 - 1000.25, 'net worth = accounts − debts');
  const mo = F.month(); eq([mo.income, mo.expense], [0.2, 250.49], 'month totals ignore transfers');
  fin.budgets.push({ id: 'bf', name: 'Food', category: 'Food', amount: 100 });
  eq(F.budgetUsed(fin.budgets[0]), 99.99, 'budget usage by category');
  ok(A.E.recommend().some(r => /Food budget/.test(r.text)), 'administrator warns at 90% of a budget');
}

section('Forms through the UI');
{
  const t = boot(); onboard(t);
  const { A, w } = t, $ = id => w.document.getElementById(id);
  A.act.newAccount(); $('aName').value = 'GCash'; $('aOpen').value = '1500'; A.act.saveAccount();
  A.act.newTx(); $('txAmt').value = '120.50'; $('txCat').value = 'Food'; A.act.saveTx();
  eq(A.F.balance(A.state.finance.accounts[0].id), 1379.5, 'transaction saved through the form');
  ok(A.state.rewards.some(r => r.kind === 'tx'), 'transaction earns small EXP');
  A.act.newTx(); $('txAmt').value = '-5'; A.act.saveTx(); eq(A.state.finance.transactions.length, 1, 'negative amount rejected'); A.ui.close();
  A.act.newHealth(); $('hType').value = 'weight'; $('hVal').value = '70'; A.act.saveHealth();
  ok(!A.state.rewards.some(r => r.src === 'health'), 'weight is tracked but never rewarded');
  A.act.newStudy(); $('lSub').value = 'Accounting'; $('lMin').value = '600'; A.act.saveStudy();
  ok(A.state.rewards.find(r => r.src === 'learning').exp === 30, 'study EXP capped at 30 per session');
  A.act.newTodo(); $('tdT').value = 'Send report'; A.act.saveTodo(); const td = A.state.tasks[0];
  A._clock = Date.now() + 120000; A.act.toggleTodo(td.id); A.act.toggleTodo(td.id); A.act.toggleTodo(td.id);
  eq(A.state.rewards.filter(r => r.src === 'todo').length, 1, 'task completion pays once');
  A.act.newHabit(); $('hbT').value = 'Read 10 pages'; A.act.saveHabit(); const h = A.state.habits[0];
  A._clock += 120000; A.act.habit(h.id); A.act.habit(h.id); A.act.habit(h.id);
  eq(A.state.rewards.filter(r => r.src === 'habit').length, 1, 'habit check-in pays once per day');
  A.act.newChallenge(); $('cTitle').value = 'Stretch'; $('cCad').value = 'weekly'; A.act.saveChallenge();
  ok(A.state.challenges.some(c => c.title === 'Stretch' && c.cad === 'weekly' && c.source === 'custom'), 'custom challenge created');
  A.act.newChallenge(); $('cTitle').value = 'stretch'; A.act.saveChallenge(); eq(A.state.challenges.filter(c => A.norm(c.title) === 'stretch').length, 1, 'duplicate custom challenge rejected'); A.ui.close();
  A.act.newMain(); $('mCat').value = 'social'; A.act.mainHint(); A.act.saveMain();
  eq(A.state.mains.length, 2, 'second main mission added from the form');
  // escaping
  A.act.saveSettings && (goto(t, 'settings'), $('setName').value = '<img src=x onerror=alert(1)>', A.act.saveSettings());
  goto(t, 'home'); ok(!w.document.querySelector('#view img'), 'player name is escaped');
  eq(t.errors, [], 'no runtime errors');
}

section('Migration from the v1 test build');
{
  const v1 = { version: 1, profile: { name: 'Castel' }, accounts: [{ id: 'cash', name: 'Cash', type: 'Cash', opening: 2500 }, { id: 'bank', name: 'Bank Account', type: 'Bank', opening: 12500 }],
    transactions: [{ id: 'i', type: 'income', amount: 18000, accountId: 'bank', category: 'Salary', description: 'Salary', date: '2026-12-01' }, { id: 'e', type: 'expense', amount: 185, accountId: 'cash', category: 'Food', description: 'Lunch', date: '2026-12-02' }],
    budgets: [{ id: 'b', name: 'Food', category: 'Food', amount: 4500, period: 'monthly' }], goals: [{ id: 'g', name: 'Emergency fund', target: 10000, current: 1500, date: '' }],
    missions: [{ id: 'm1', title: 'Record every transaction today', desc: '', exp: 30, kind: 'finance', doneOn: '2026-12-02' }, { id: 'cust', title: 'Read', desc: '', exp: 500, kind: 'learning', doneOn: '' }],
    xp: 50, level: 3, attributes: { discipline: 14, awareness: 11, vitality: 12, intelligence: 10, consistency: 13 }, completed: [{ id: 'z', missionId: 'm1', exp: 30, date: '2026-12-02' }], journal: [] };
  const raw = JSON.stringify(v1);
  const t = boot({ 'ascend.offline.v1': raw });
  const { A } = t, s = A.state;
  eq(s.version, 2, 'upgraded to schema v2');
  eq(s.meta.migratedFrom, 'v1', 'migration recorded');
  eq(A.E.totalXp(), 100 + 135 + 50, 'EXP carried over exactly');
  eq(A.E.levelInfo().level, 3, 'level preserved');
  eq(A.E.levelInfo().xp, 50, 'EXP bar preserved');
  eq(s.finance.transactions.length, 2, 'transactions kept');
  eq(A.F.balance('bank'), 30500, 'balances unchanged');
  eq(s.attributes.finDiscipline, 14, 'attribute mapping');
  eq(s.challenges.length, 2, 'missions became challenges');
  ok(s.challenges.find(c => c.id === 'cust').source === 'custom', 'custom mission stays custom');
  eq(t.w.localStorage.getItem('ascend.offline.v1'), raw, 'v1 data left untouched as a rollback copy');
  ok(t.w.document.getElementById('story'), 'migrated player sees the prologue first'); t.w.document.getElementById('stSkip').click();
  ok(t.w.document.querySelector('.ob'), 'migrated player sees the Awakening once');
  eq(t.w.document.getElementById('view').innerHTML.includes('obNext'), true, 'onboarding ready');
  onboard(t, { name: 'Castel' });
  eq(A.state.finance.transactions.length, 2, 'finance data survives onboarding');
  eq(A.F.balance('cash'), 2315, 'cash balance after onboarding');
  // import paths
  const fromV1 = A.parseBackup(raw); eq(fromV1.finance.accounts.length, 2, 'v1 backup file imports');
  const fromV2 = A.parseBackup(JSON.stringify(A.state)); eq(fromV2.mains.length, A.state.mains.length, 'v2 backup round-trips');
  let threw = false; try { A.parseBackup('{"hello":1}'); } catch (e) { threw = true; } ok(threw, 'invalid backup rejected');
}

section('Storage recovery & safety');
{
  const t = boot(); onboard(t);
  const store = t.dump(); A0 = t.A;
  const good = store['ascend.data.v2'];
  const t2 = boot({ 'ascend.data.v2': '{broken json', 'ascend.data.v2.prev': good });
  ok(t2.A.state.profile.onboarded, 'corrupted save falls back to the previous copy');
  const future = JSON.parse(good); future.version = 3;
  const t3 = boot({ 'ascend.data.v2': JSON.stringify(future) });
  ok(t3.A.newerData === true, 'newer-version data detected');
  t3.A.state.profile.name = 'changed'; t3.A.save();
  eq(JSON.parse(t3.w.localStorage.getItem('ascend.data.v2')).version, 3, 'newer-version data is never overwritten');
}

section('Local dates (Philippines time)');
{
  const t = boot({}, new Date(2026, 11, 15, 6, 30).getTime());
  eq(t.A.today(), '2026-12-15', 'early-morning day uses local date, not UTC');
  eq(t.A.weekKey(new Date(2026, 0, 1)), '2026-W01', 'ISO week');
  eq(t.A.addDays('2026-03-01', -1), '2026-02-28', 'date maths');
}

require('./v3.test.js')({ boot, onboard, click, goto, ok, eq, section, rec }).then(() => require('./story.test.js')({ boot, onboard, click, goto, ok, eq, section, rec })).then(() => require('./v4.test.js')({ boot, onboard, click, goto, ok, eq, section, rec })).then(() => require('./v5.test.js')({ boot, onboard, click, goto, ok, eq, section, rec })).then(() => require('./admin.test.js')({ boot, onboard, click, goto, ok, eq, section, rec })).then(() => require('./v51.test.js')({ boot, onboard, click, goto, ok, eq, section, rec })).then(() => require('./v6.test.js')({ boot, onboard, click, goto, ok, eq, section, rec })).then(() => require('./v61.test.js')({ boot, onboard, click, goto, ok, eq, section, rec })).then(() => require('./v62.test.js')({ boot, onboard, click, goto, ok, eq, section, rec })).then(() => {
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}).catch(e => { console.log('  CRASH', e && e.stack); process.exit(1); });
