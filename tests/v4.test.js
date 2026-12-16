/* ASCEND v4 tests: migration, live clock, calendar, reports, growth timeline, briefings and the Mission Archive,
   enemy forces and Sin phases, Lockdown, subscription state and purchase safety, AI consent, sound settings.
   Real animation smoothness, audio, Google Play Billing and sign-in need a phone and a server; see README. */
module.exports = async ({ boot, onboard, goto, ok, eq, section }) => {
  const at = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();

  section('v4 · Upgrade from a v3.1 save keeps everything');
  {
    const t = boot({}, at(16, 9)); onboard(t); const { A } = t, E = A.E;
    E.grant({ key: 'old1', src: 'challenge', exp: 40, cat: 'health', capped: false }); A.save();
    const raw = JSON.parse(t.w.localStorage.getItem('ascend.data.v2'));
    delete raw.account; delete raw.lockdown; delete raw.ai; delete raw.settings.lockdown; delete raw.settings.vol; delete raw.settings.clock24; delete raw.meta.v4;
    raw.mains.forEach(m => delete m.acceptedAt); raw.rewards.forEach(r => delete r.cat);
    const xp = E.totalXp(), tx = raw.finance.transactions.length;
    const t2 = boot({ 'ascend.data.v2': JSON.stringify(raw) }, at(16, 10)); const A2 = t2.A, s = A2.state;
    eq(A2.E.totalXp(), xp, 'EXP and level are unchanged after the upgrade');
    eq(s.finance.transactions.length, tx, 'finance records are untouched');
    ok(s.account && s.account.plan === 'free' && s.account.sub === null, 'everyone starts on the free plan');
    eq(s.settings.lockdown.on, false, 'Lockdown is off unless you turn it on');
    ok(s.settings.vol && s.settings.vol.music > 0, 'volume settings are filled in');
    ok(s.mains.every(m => m.acceptedAt), 'existing missions count as already accepted');
    eq(t2.errors, [], 'no runtime errors');
  }

  section('v4 · Live clock and time zone');
  {
    const t = boot({}, at(16, 14, 5)); onboard(t); const { A, w } = t, E = A.E, d = w.document;
    goto(t, 'home'); const c = d.querySelector('.hud-clock');
    ok(c && c.textContent.includes('2:05 PM') && c.textContent.includes('Wednesday'), 'home shows time, weekday and date');
    ok(c.textContent.includes(E.tz()), 'the time zone is shown');
    A.state.settings.clock24 = true; goto(t, 'home'); ok(d.querySelector('[data-clock="time"]').textContent === '14:05', '24-hour clock option');
    A._clock = at(16, 14, 6); A.ui.clockTick(); eq(d.querySelector('[data-clock="time"]').textContent, '14:06', 'the clock ticks without a re-render');
    goto(t, 'settings'); d.getElementById('setClock').value = '12'; A.act.saveSettings(); eq(A.state.settings.clock24, false, '12/24-hour choice saved from Settings');
    eq(E.fmtTime(new Date(2026, 0, 1, 0, 7), false), '12:07 AM', 'midnight shows as 12 AM'); eq(E.fmtTime(new Date(2026, 0, 1, 12, 0), false), '12:00 PM', 'noon shows as 12 PM');
    const st0 = A.state.mains[0]; goto(t, 'mission/' + st0.id); ok(d.querySelector('.hud-clock'), 'mission screens show the clock too');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v4 · Calendar, day history and growth timeline');
  {
    const t = boot({}, at(16, 9)); onboard(t); const { A, w } = t, E = A.E, d = w.document;
    A.state.finance.transactions.push({ id: 'c1', type: 'expense', amount: 120, accountId: 'a1', date: '2026-12-10', description: 'Groceries' });
    A.state.health.logs.push({ id: 'h1', type: 'workout', value: 30, date: '2026-12-10', at: new Date(at(10, 7)).toISOString() });
    E.grant({ key: 'cal1', src: 'challenge', exp: 20, label: 'Morning run', cat: 'health', capped: false });
    const log = E.dayLog('2026-12-10'); ok(log.some(x => x.type === 'finance' && x.title.includes('Groceries')), 'a past day shows its transactions');
    ok(log.some(x => x.type === 'health'), 'and its health logs');
    ok(E.dayLog(A.today()).some(x => x.type === 'mission' && x.title === 'Morning run'), 'today shows completed missions');
    const g = E.monthGrid(2026, 11); ok(g.every(w2 => w2.length === 7), 'month grid has full weeks');
    ok(g.flat().find(c => c.day === '2026-12-10').marks.includes('finance'), 'days carry category marks');
    eq(E.weekOf('2026-12-16')[0], '2026-12-13', 'weeks start on Sunday');
    goto(t, 'calendar'); ok(d.querySelectorAll('.cal-day').length >= 35, 'month view'); ok(d.querySelector('.cal-day.today'), 'today is highlighted');
    goto(t, 'calendar/day/2026-12-10'); ok(d.body.textContent.includes('Groceries'), 'tapping a date opens its history');
    goto(t, 'calendar/week/2026-12-16'); ok(d.querySelectorAll('.cal-wd').length === 7, 'week view');
    goto(t, 'calendar/day/2026-12-25'); ok(d.body.textContent.includes('Nothing scheduled'), 'empty future day is explained');
    const gr = E.growth(30); eq(gr.length, 30, 'timeline covers 30 days'); ok(gr[29].exp >= 20, 'today’s EXP is on the timeline');
    goto(t, 'timeline/7'); ok(d.querySelector('svg.chart'), 'growth timeline chart'); goto(t, 'timeline/90'); ok(d.querySelector('svg.chart rect'), '90-day view');
    goto(t, 'modules'); ok(d.body.textContent.includes('Calendar') && d.body.textContent.includes('Mission Archive'), 'time tools are listed under Modules');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v4 · Reports compare with the previous period');
  {
    const t = boot({}, at(16, 9)); onboard(t); const { A, w } = t, E = A.E, d = w.document, fin = A.state.finance.transactions;
    fin.push({ id: 'r1', type: 'income', amount: 1000, accountId: 'a1', date: '2026-12-15' }, { id: 'r2', type: 'expense', amount: 300, accountId: 'a1', date: '2026-12-14' },
      { id: 'r3', type: 'expense', amount: 500, accountId: 'a1', date: '2026-12-08' });
    const { cur, prev, delta } = E.compare('week', 0);
    eq([cur.income, cur.expense, prev.expense], [1000, 300, 500], 'week totals come straight from the ledger');
    eq(delta.expense, -200, 'spending change against last week');
    const before = JSON.stringify(A.state.finance);
    for (let i = 0; i < 5; i++) E.grant({ key: 'fx' + i, src: 'challenge', exp: 50, cat: 'finance', capped: false });
    eq(JSON.stringify(A.state.finance), before, 'EXP rewards never change financial records');
    eq(E.report('month', 0).period.from, '2026-12-01', 'month report covers the calendar month');
    goto(t, 'reports/week/0'); ok(d.querySelector('.rep-row'), 'weekly report screen'); goto(t, 'reports/month/-1'); ok(d.body.textContent.includes('November'), 'previous month');
    goto(t, 'reports/year/0'); ok(d.querySelector('.premium-lock'), 'yearly reports are part of Premium');
    goto(t, 'reports/day/0'); ok(!d.querySelector('.premium-lock'), 'daily, weekly and monthly reports stay free');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v4 · Mission briefing, acceptance and the Mission Archive');
  {
    const t = boot({}, at(16, 9)); onboard(t); const { A, w } = t, E = A.E, d = w.document;
    const gen = E.generate({ cat: 'education', goal: 'Learn Japanese basics', tags: [], difficulty: 'normal', primary: false }); E.addMain(gen); const m = gen.main;
    ok(!m.acceptedAt, 'a new main mission starts with a briefing to accept');
    E.setPrimary(m.id); goto(t, 'home'); ok(d.body.textContent.includes('Briefing ready'), 'home points to the briefing');
    goto(t, 'briefing/' + m.id); const b = E.briefing(m);
    ok(b.objective && b.significance && b.difficulty && b.duration && b.milestones.length && b.completion, 'briefing covers objective, why, difficulty, duration, milestones and completion');
    ok(b.rewards.main === E.RULES.main && b.rewards.perSub > 0, 'rewards are stated');
    ok(d.getElementById('acceptMain'), 'Accept button'); A.act.acceptMain(m.id);
    ok(m.acceptedAt, 'accepting records the time'); ok(A.fx.queue.some(q => q.kind === 'accept') || d.querySelector('#fx .accept'), 'acceptance scene plays');
    A.act.subBrief(A.state.subs.find(x => x.mainId === m.id).id); ok(d.body.textContent.includes('Sub-mission briefing'), 'sub-missions have a briefing too'); A.ui.close();
    const subs = A.state.subs.filter(x => x.mainId === m.id && x.status === 'active').length;
    A.act.setMain(m.id, 'abandoned'); eq(m.status, 'abandoned', 'a mission can be abandoned');
    eq(A.state.subs.filter(x => x.mainId === m.id && x.status === 'active').length, 0, 'its sub-missions pause with it');
    ok(E.archive('abandoned').some(x => x.id === m.id), 'it appears in the Mission Archive');
    goto(t, 'archive/abandoned'); ok(d.body.textContent.includes('Learn Japanese') || d.body.textContent.includes(m.title), 'archive screen lists it');
    A.act.restoreMain(m.id); eq(A.state.subs.filter(x => x.mainId === m.id && x.status === 'active').length, subs, 'resuming brings its sub-missions back');
    const c = A.state.challenges.find(x => x.deadline == null && x.status === 'active'); if (c) { c.status = 'failed'; c.failedAt = A.iso(); ok(E.archive('failed').some(x => x.id === c.id), 'failed missions are archived'); }
    eq(t.errors, [], 'no runtime errors');
  }

  section('v4 · Enemy forces, elites and Sin phases');
  {
    const t = boot({}, at(16, 7)); onboard(t); const { A, w } = t, E = A.E, d = w.document;
    const names = new Set(), shapes = new Set();
    A.SINS.forEach(x => { const f = E.foes(x); eq(f.map(y => y.kind), ['Underling', 'Underling', 'Elite', 'Companion', 'Sin'], x.name + ': underlings, elite, companion, Sin');
      f.forEach(y => { names.add(y.name); ok(y.shape && A.SHAPES[y.shape] && y.attack && y.cls && y.threat && y.rel, `${y.name} has a look, attack, class, threat and relation`); }); f.slice(0, 4).forEach(y => shapes.add(y.shape)); ok(A.ARENAS[x.id] && A.ARENAS[x.id].music, x.name + ' has its own arena and theme'); });
    eq(names.size, 35, 'every enemy has its own name'); ok(shapes.size >= 18, 'and mostly its own silhouette');
    ok(E.foes(A.SIN.sloth)[2].hp > E.foes(A.SIN.sloth)[1].hp * 1.4, 'the elite is tougher');
    ok(A.THREAT.indexOf(E.foes(A.SIN.pride)[4].threat) > A.THREAT.indexOf(E.foes(A.SIN.sloth)[4].threat), 'later Sins have a higher threat class');
    for (let i = 0; i < 4; i++) E.damage(9999, 'health');
    const cur = E.currentFoe(); eq(cur.foe.kind, 'Sin', 'Sloth itself'); eq(E.phaseOf(cur), 1, 'phase 1 at full health');
    const g = E.grant({ key: 'ph', src: 'challenge', exp: Math.ceil(cur.max * 0.36 / 1.5), cat: 'health', capped: false });
    ok(g.events.some(e => e.type === 'phase' && e.phase === 2 && e.line), 'crossing two thirds starts phase 2 with a line');
    A.ui.events(g.events); ok(A.fx.queue.some(q => q.kind === 'phase') || d.querySelector('#fx .phase'), 'phase scene plays');
    goto(t, 'boss/sloth'); ok(d.querySelector('.arena .foe-art') && d.querySelector('.arena canvas.arena-wx'), 'boss screen shows the arena, art and weather');
    ok(d.querySelector('.arena').textContent.includes('phase 2'), 'and the current phase');
    A.fx.push('intro', { sin: A.SIN.gluttony }); ok(A.fx.queue.some(q => q.kind === 'intro') || d.querySelector('.boss-intro'), 'boss intro scene can play');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v4 · Lockdown penalty (opt-in, in-app only)');
  {
    const t = boot({}, at(16, 9)); onboard(t); const { A, w } = t, E = A.E, d = w.document;
    const mk = title => { A.act.newChallenge(); d.getElementById('cTitle').value = title; d.getElementById('cTime').value = '1'; A.act.saveChallenge(); return A.state.challenges.find(x => x.title === title); };
    const c1 = mk('Read 10 pages'); E.giveUp(c1.id); ok(!E.lockActive(), 'with Lockdown off, giving up never locks');
    goto(t, 'settings'); ok(d.getElementById('lockCard'), 'Lockdown card in Settings');
    d.getElementById('lkOn').checked = true; d.getElementById('lkMin').value = '30'; d.getElementById('lkDay').value = '2'; A.act.saveLock();
    eq([A.state.settings.lockdown.on, A.state.settings.lockdown.minutes], [true, 30], 'Lockdown turned on for 30 minutes');
    const c2 = mk('Tidy the desk'); E.giveUp(c2.id); A.ui.render();
    ok(E.lockActive(), 'giving up starts Lockdown'); ok(Math.abs(E.lockLeft() - 30 * 60000) < 2000, 'for the chosen time');
    ok(d.querySelector('#lock.lock-full') && d.querySelector('#lock').textContent.includes('Emergency exit'), 'lock screen with an emergency exit');
    const g = E.grant({ key: 'during', src: 'challenge', exp: 20, cat: 'health', capped: false }); eq([g.granted, g.reason], [0, 'locked'], 'no rewards during Lockdown');
    goto(t, 'finance'); ok(d.querySelector('#lock.lock-bar') && !d.body.classList.contains('locked'), 'the finance ledger stays open');
    A._clock = at(16, 9, 31); A.ui.tick(); ok(!E.lockActive() && !d.querySelector('#lock'), 'Lockdown ends on time');
    const c3 = mk('Stretch'); E.giveUp(c3.id); A.ui.render(); ok(E.lockActive(), 'second Lockdown today');
    const hp0 = E.currentFoe().hp; A.act.lockExit(); ok(!E.lockActive(), 'emergency exit always works');
    ok(A.state.lockdown.log.slice(-1)[0].early && E.currentFoe().hp >= hp0, 'leaving early is recorded and the enemy recovers a little');
    const c4 = mk('Walk'); E.giveUp(c4.id); ok(!E.lockActive(), 'never more than the daily limit');
    A.state.settings.lockdown.perDay = 3; A.state.settings.lockdown.minutes = 9999; ok(E.startLock('test', 9999) && E.lockLeft() <= 120 * 60000 + 1000, 'never longer than two hours'); E.endLock(true);
    goto(t, 'settings'); ok(/cannot lock your phone/.test(t.w.document.getElementById('lockCard').textContent), 'the limit of a web app is explained');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v4 · Plans, subscription state and purchase safety');
  {
    const t = boot({}, at(16, 9)); onboard(t); const { A, w } = t, E = A.E, d = w.document, day = n => new Date(at(16, 9) + n * 864e5).toISOString();
    eq(E.subState(null), 'none', 'no subscription'); eq(E.subState({ expiresAt: day(30) }), 'none', 'an unverified record grants nothing');
    eq(E.subState({ verified: true, trialEndsAt: day(5), expiresAt: day(5) }), 'trial', 'trial');
    eq(E.subState({ verified: true, trialEndsAt: day(5), expiresAt: day(5), autoRenew: false }), 'trial_ending', 'trial with renewal off');
    eq(E.subState({ verified: true, expiresAt: day(10) }), 'active', 'active'); eq(E.subState({ verified: true, expiresAt: day(10), autoRenew: false }), 'cancelled', 'cancelled but still active');
    eq(E.subState({ verified: true, expiresAt: day(-1), graceUntil: day(2) }), 'grace', 'grace period'); eq(E.subState({ verified: true, expiresAt: day(-5), onHold: true }), 'on_hold', 'on hold');
    eq(E.subState({ verified: true, expiresAt: day(-1) }), 'expired', 'expired'); eq(E.subState({ verified: true, expiresAt: day(10), revoked: true }), 'expired', 'refunded or revoked');
    ok(!E.isPremium() && !E.has('yearly') && E.has('calendar'), 'free plan: core features open, Premium extras closed');
    eq(A.billing.apply({ kind: 'subscription', sku: 'x', expiresAt: day(30) }), null, 'only server-verified purchases are applied');
    eq(A.state.account.sub, null, 'so nothing changed');
    const st = A.billing.status(); ok(!st.ok, 'purchases are closed in this build'); ok(/Google Play/.test(st.text), 'and it says why');
    goto(t, 'plans'); const buys = [...d.querySelectorAll('.card.premium .two button')]; ok(buys.length === 2 && buys.every(b => b.disabled), 'buy buttons are disabled, not faked');
    await A.act.buy('ascend_premium_monthly'); eq(A.state.account.sub, null, 'calling buy anyway does not grant Premium');
    ok(!/card number|cvv|cvc/i.test(d.body.textContent), 'no card fields anywhere');
    ok(/never sells EXP/.test(d.body.textContent), 'Premium never sells EXP or levels');
    A.billing.apply({ verified: true, kind: 'subscription', sku: 'ascend_premium_annual', period: 'year', startedAt: day(0), expiresAt: day(365), orderId: 'GPA.test' });
    ok(E.isPremium() && E.has('yearly'), 'a verified entitlement turns Premium on'); goto(t, 'reports/year/0'); ok(!d.querySelector('.premium-lock'), 'yearly report opens');
    goto(t, 'plans'); ok(d.body.textContent.includes('GPA.test'), 'billing history'); ok(d.querySelector('a[href*="play.google.com/store/account/subscriptions"]'), 'cancel and manage through Google Play');
    const xp = E.totalXp(); A.billing.apply({ verified: true, kind: 'cosmetic', id: A.COSMETICS[0].id, sku: A.COSMETICS[0].sku }); eq(E.totalXp(), xp, 'purchases never add EXP');
    A.act.equip(A.COSMETICS[0].id); eq(A.state.account.equipped.theme, A.COSMETICS[0].id, 'owned cosmetics can be used');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v4 · ASCEND AI needs consent for each kind of data');
  {
    const t = boot({}, at(16, 9)); onboard(t); const { A, w } = t, d = w.document;
    A.state.mind.entries = [{ id: 'j1', date: A.today(), text: 'private journal words', at: A.iso() }];
    eq(Object.keys(A.ai.payload()).filter(k => k !== 'asked'), [], 'nothing is shared without consent');
    A.act.aiConsent('finance', true); const p = A.ai.payload(); ok(p.finance && !p.health && !p.mind && !p.progress, 'only the allowed kind is included');
    ok(!JSON.stringify(p).includes('private journal'), 'journal text is never included');
    ok(!A.ai.status().ok, 'no provider is connected in this build');
    goto(t, 'ai'); ok(d.querySelector('.ai-pre'), 'you can preview exactly what would be sent'); ok(d.body.textContent.includes('NOT CONNECTED'), 'status is honest');
    A.act.aiConsent('finance', false); ok(!A.ai.payload().finance, 'consent can be taken back');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v4 · Sound: music, effects and voice volumes');
  {
    const t = boot({}, at(16, 9)); onboard(t); const { A, w } = t, d = w.document, S = A.sound;
    goto(t, 'settings'); ok(d.getElementById('vol_music') && d.getElementById('vol_sfx') && d.getElementById('vol_voice'), 'three volume sliders');
    A.act.vol('music', 20); A.act.vol('sfx', 60); A.act.vol('voice', 0);
    eq([A.state.settings.vol.music, A.state.settings.vol.sfx, A.state.settings.vol.voice], [0.2, 0.6, 0], 'volumes saved separately');
    A.act.vol('music', 'loud'); eq(A.state.settings.vol.music, 0.2, 'bad input ignored');
    d.getElementById('setMusic').checked = false; A.act.saveSettings(); eq(A.state.settings.music, false, 'music can be switched off'); ok(!S.musicOn(), 'and stays off');
    A.SINS.forEach(x => ok(S.moodOf('boss:' + x.id), x.name + ' has a theme'));
    ['opening', 'calm', 'progress', 'encounter', 'victory'].forEach(k => ok(S.moodOf(k), k + ' mood'));
    ['accept', 'exp', 'encounter', 'boss', 'attack', 'phase', 'victory', 'calendar', 'reminder', 'lock', 'notice'].forEach(k => ok(typeof S.fx[k] === 'function', 'sound for ' + k));
    eq(t.errors, [], 'no runtime errors');
  }

  section('v4 · Every new screen renders');
  {
    const t = boot({}, at(16, 9)); onboard(t); const { A, w } = t;
    ['calendar', 'calendar/week', 'calendar/day', 'timeline', 'reports', 'reports/month/0', 'archive', 'archive/done', 'plans', 'ai', 'boss/sloth', 'settings', 'modules', 'home', 'missions'].forEach(r => {
      goto(t, r); ok(w.document.getElementById('view').innerHTML.length > 100, 'screen ' + r); });
    A.state.settings.motion = 'off'; goto(t, 'boss/sloth'); ok(w.document.querySelector('.arena'), 'arena works with animations off');
    eq(t.errors, [], 'no runtime errors');
  }
};
