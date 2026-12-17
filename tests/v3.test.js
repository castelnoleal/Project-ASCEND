/* ASCEND v3 tests: record-to-complete missions & stats, rituals, Seven Sins, timed missions, give-up taunts,
   paths introduced over time, photo proof & gallery, scenes, motion setting, notification planner. */
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
module.exports = async ({ boot, onboard, goto, ok, eq, section, rec }) => {
  const at = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();

  section('v3 · Record-to-complete missions and growing stats');
  {
    const t = boot({}, at(14, 9)); onboard(t); const { A, w } = t, E = A.E, $ = id => w.document.getElementById(id);
    const c = A.state.challenges.find(x => x.title === "Record today's transactions");
    eq(c && c.input, 'spend', 'spending mission asks for real entries');
    A.act.complete(c.id); ok($('spLines'), 'complete opens the spending form instead of a yes/no tick');
    A.act.saveInput('spend', c.id); ok(!E.isDone(c), 'empty form does not complete the mission');
    ok(w.document.getElementById('toasts').textContent.includes('Enter at least one amount'), 'explains what is missing');
    w.document.querySelector('.sp-amt').value = '60'; A.act.addSpendLine();
    const lines = w.document.querySelectorAll('.sp-line'); lines[1].querySelector('.sp-amt').value = '40'; lines[1].querySelector('.sp-cat').value = 'Transport';
    A.fx.clear(); A.act.saveInput('spend', c.id);
    ok(E.isDone(c), 'recording completes the mission');
    eq(A.state.finance.transactions.filter(x => x.type === 'expense').map(x => x.amount), [60, 40], 'each expense recorded');
    ok(A.state.finance.accounts.some(a => a.name === 'Cash wallet'), 'a cash wallet is created when there is no account');
    const scene = w.document.querySelector('#fx .scene-complete');
    ok(scene && scene.textContent.includes('Average per day') && scene.textContent.includes('Expected this week'), 'completion scene shows spending stats');
    ok(scene && scene.textContent.includes('Financial') || scene.textContent.length > 200, 'scene shows the benefit and the reward');
    let st = E.stats('spend'); ok(st[1][1].includes('100'), 'average per day after day 1 is 100'); ok(st[2][1].includes('700'), 'expected week is 7 × average');
    A._clock = at(15, 9); A.ui.render();
    A.act.complete(c.id); w.document.querySelector('.sp-amt').value = '50'; A.act.saveInput('spend', c.id);
    st = E.stats('spend'); ok(st[1][1].includes('75'), 'average updates as the player keeps recording (75)');
    A._clock = at(16, 9); A.ui.render(); A.act.complete(c.id); w.document.getElementById('spNone').checked = true; A.act.saveInput('spend', c.id);
    ok(E.isDone(c) && A.state.finance.noSpend.includes('2026-12-16'), '“I spent nothing” counts as a recorded day');
    st = E.stats('spend'); ok(st[1][1].includes('50'), 'no-spend day lowers the average (150 / 3)');
    // other entry types
    eq(E.recordInput('water', { glasses: 0 }).ok, false, 'water needs at least one glass');
    ok(E.recordInput('water', { glasses: 6 }).ok && E.stats('water')[0][1] === '6 glasses', 'water stats');
    ok(E.recordInput('sleep', { hours: 7.5, quality: 4 }).ok && E.stats('sleep')[0][1] === '7.5 h', 'sleep stats');
    ok(E.recordInput('mood', { mood: 4 }).ok && E.stats('mood')[0][1] === 'Good', 'mood stats');
    eq(E.recordInput('gratitude', { items: ['a', 'b'] }).ok, false, 'gratitude needs three things');
    ok(E.recordInput('connect', { who: 'Mama' }).ok && E.stats('connect')[0][1] === '1', 'connection stats');
    ok(E.recordInput('task', { title: 'Send report' }).ok && A.state.tasks.some(x => x.title === 'Send report' && x.done), 'task entry marks work done');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v3 · Rituals (hydration every 2 hours)');
  {
    const t = boot({}, at(14, 9)); onboard(t); const { A, w } = t, E = A.E;
    const r = A.state.rituals.find(x => x.kind === 'hydrate');
    ok(r && r.enabled && r.every === 2, 'hydration ritual is on by default, every 2 hours');
    eq(A.state.rituals.filter(x => x.enabled).length, 1, 'other rituals start switched off');
    ok(E.ritualState(r).due, 'first check-in is due from 8:00');
    const v0 = A.state.attributes.vitality, x0 = E.totalXp();
    const res = E.ritualCheck(r.id); ok(res.ok, 'check-in accepted');
    eq(Math.round((A.state.attributes.vitality - v0) * 10) / 10, 0.2, 'vitality +0.2');
    eq(E.totalXp() - x0, 2, '+2 EXP');
    ok(A.state.health.logs.some(l => l.type === 'water' && l.note === 'Ritual'), 'a glass of water is logged');
    eq(E.ritualCheck(r.id).ok, false, 'cannot check in again straight away');
    A._clock = at(14, 10, 45); ok(E.ritualCheck(r.id).ok, 'check-in opens 20 minutes early');
    A._clock = at(14, 23); ok(E.ritualNext(r).getDate() === 15 && E.ritualNext(r).getHours() === 8, 'after the window, the next one is tomorrow 8:00');
    goto(t, 'rituals'); ok(w.document.getElementById('view').textContent.includes('Drink a glass of water'), 'rituals screen lists it');
    A._clock = at(15, 9); goto(t, 'home'); ok(w.document.querySelector('.sys.ritual'), 'home shows a due ritual as one line');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v3 · The Seven Sins');
  {
    const t = boot({}, at(14, 7)); onboard(t); const { A, w } = t, E = A.E;
    eq(A.SINS.length, 7, 'seven Sins'); eq(A.SINS.map(x => x.id), ['sloth', 'gluttony', 'greed', 'envy', 'wrath', 'lust', 'pride'], 'one per deadly sin');
    eq(E.activeSin().id, 'sloth', 'Sloth is the first opponent');
    ok(w.document.querySelector('#fx .scene-intro'), 'the first Sin is introduced with a scene');
    const cur = E.currentFoe(); eq(cur.foe.kind, 'Underling', 'it sends underlings first');
    const g = E.grant({ key: 'test1', src: 'challenge', exp: 20, attr: 'vitality', cat: 'health', capped: false });
    eq(g.damage.dealt, 30, 'missions in its areas deal ×1.5 damage');
    const g2 = E.grant({ key: 'test2', src: 'challenge', exp: 20, attr: 'finDiscipline', cat: 'finance', capped: false });
    eq(g2.damage.dealt, 15, 'other missions deal ×0.75 damage');
    const ach = E.grant({ key: 'ach:x', src: 'achievement', exp: 50, capped: false }); ok(!ach.damage, 'achievement EXP deals no damage');
    // drive through the stages
    let d; for (let i = 0; i < 3; i++) d = E.damage(9999, 'health');
    eq(E.boss('sloth').stage, 3, 'three underlings defeated'); eq(E.currentFoe().foe.kind, 'Companion', 'then its companion');
    ok(A.state.achievements.first_blood || E.checkAchievements().some(e => e.name === 'First Blood'), 'First Blood achievement');
    d = E.damage(9999, 'health'); ok(d.trial, 'reaching the Sin spawns its Trial');
    const trial = A.state.challenges.find(c => c.trial && c.sin === 'sloth');
    ok(trial.proof && trial.deadline && trial.cad === 'epic', 'the Trial is timed and needs photo proof');
    const before = E.totalXp(); const g3 = E.grant({ key: 'big', src: 'challenge', exp: 9999, cat: 'health', capped: false });
    ok(g3.damage.bossDefeated && A.state.bosses.sloth.defeatedAt, 'the Sin can be defeated');
    ok(A.state.achievements.sin_sloth, '“Bane of Sloth” achievement');
    ok(E.totalXp() - before >= 9999 + 200, 'defeating a Sin grants 200 bonus EXP');
    ok(g3.events.some(e => e.type === 'foe' && e.bossDefeated), 'defeat event for the scene');
    A.ui.events(g3.events); ok(w.document.getElementById('fx').innerHTML.length > 0, 'scenes queued');
    eq(E.activeSin() && E.activeSin().id, E.levelInfo().level >= 3 ? 'gluttony' : undefined, 'next Sin waits for its level');
    goto(t, 'missions/bosses'); ok(w.document.querySelectorAll('.sin-card').length === 7, 'Sins tab lists all seven');
    goto(t, 'boss/sloth'); ok(w.document.body.textContent.includes('Vel’Drowse'), 'boss screen');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v3 · Sin attacks, timed missions, failure and taunts');
  {
    const t = boot({}, at(14, 9)); onboard(t); const { A, w } = t, E = A.E;
    A.ui.render();
    const atk = A.state.challenges.filter(c => c.source === 'sin' && c.cad === 'daily');
    eq(atk.length, 1, 'an underling attacks with a timed mission once a day');
    ok(atk[0].deadline && atk[0].once && atk[0].minion, 'attack has a time limit and a named underling');
    A.ui.render(); eq(A.state.challenges.filter(c => c.source === 'sin' && c.cad === 'daily').length, 1, 'no second attack the same day');
    // custom timed mission
    A.act.newChallenge(); w.document.getElementById('cTitle').value = 'Clean the room'; w.document.getElementById('cTime').value = '1'; w.document.getElementById('cProof').checked = true; A.act.saveChallenge();
    const c = A.state.challenges.find(x => x.title === 'Clean the room'); ok(c.deadline && c.proof && c.once, 'custom challenge can have a timer and proof');
    goto(t, 'home'); ok(w.document.body.textContent.includes('left'), 'home shows the countdown');
    const hp0 = E.boss(atk[0].sin).hp; E.damage(30, 'health');
    A._clock = at(14, 10, 5); A.ui.tick();
    eq(c.status, 'failed', 'a timed mission not done in time is marked failed');
    ok(A.state.failures.some(f => f.cid === c.id), 'failure recorded');
    ok(w.document.querySelector('#fx .scene-fail') || A.fx.queue.some(q => q.kind === 'fail'), 'failure scene with a taunt');
    eq(A.act.complete(c.id), undefined, 'a failed mission cannot be completed');
    // the Sin's own attack failing heals it
    A._clock = at(15, 9); const b = E.boss(atk[0].sin), hpBefore = b.hp; E.failChallenge(atk[0]);
    ok(b.hp > hpBefore || b.hp === E.foes(A.SIN[atk[0].sin])[b.stage].hp, 'failing a Sin’s attack heals its fighter');
    // give-up taunt on hard missions
    const hard = A.state.challenges.find(x => x.status === 'active' && E.isHard(x) && !x.deadline) || (() => { const x = { id: 'h1', title: 'Hard thing', cat: 'health', cad: 'weekly', diff: 'hard', attr: 'vitality', source: 'custom', status: 'active', doneKeys: [], createdAt: A.iso() }; A.state.challenges.push(x); return x; })();
    A.act.chRemove(hard.id);
    const sheet = w.document.querySelector('.sheet'); ok(sheet && sheet.textContent.includes('Giving up?') && sheet.textContent.includes('Keep fighting'), 'giving up a hard mission meets a villain’s taunt');
    ok(A.state.challenges.includes(hard), 'nothing removed until the player insists');
    A.act.chRemove(hard.id, 1); ok(!A.state.challenges.includes(hard), '“Give up anyway” removes it');
    ok(A.QUOTES.length >= 20 && typeof E.quote('x') === 'string', 'motivational quotes');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v3 · New paths introduced over time');
  {
    const t = boot({}, at(14, 9)); onboard(t); const { A, w } = t, E = A.E;
    eq(E.aspectTick(), null, 'nothing new on day one');
    A._clock = at(15, 9); A.ui.render();
    ok(A.state.aspects.emotional && A.state.aspects.emotional.stage === 'new', 'emotional health is introduced the next day');
    ok(w.document.querySelector('.aspect'), 'home shows the new path card');
    A.act.aspectAccept('emotional'); const a = A.state.aspects.emotional, ch = A.state.challenges.find(x => x.id === a.trialId);
    ok(ch && ch.cat === 'emotional', 'accepting adds a small daily mission for it');
    A._clock = at(16, 9); eq(E.aspectTick(), null, 'next path waits 3 days');
    for (const d of [15, 16, 17]) { A._clock = at(d, 12); ch.doneKeys.push(A.today()); }
    eq(E.aspectsReady(), ['emotional'], 'after 3 days it is ready to grow');
    const n = A.state.mains.length; A.act.aspectPromote('emotional');
    eq(A.state.mains.length, n + 1, 'it grows into a main mission'); eq(A.state.mains[n].cat, 'emotional', 'emotional main mission');
    A._clock = at(18, 9); ok(E.aspectTick() === 'mental', 'mental health follows');
    A.act.aspectLater('mental'); eq(A.state.aspects.mental.stage, 'later', '“Not now” postpones it');
    ['relationships', 'mental', 'emotional', 'purpose'].forEach(k => ok(A.CATS[k] && A.TEMPLATES[k], 'path exists: ' + k));
    eq(t.errors, [], 'no runtime errors');
  }

  section('v3 · Photo proof and the Hall of Proof');
  {
    const t = boot({}, at(14, 9)); onboard(t); const { A, w } = t, E = A.E;
    const c = { id: 'ep1', title: 'Run 10 km', desc: '', cat: 'health', cad: 'epic', diff: 'hard', attr: 'vitality', proof: true, source: 'system', status: 'active', doneKeys: [], createdAt: A.iso() };
    A.state.challenges.push(c);
    A.act.complete('ep1'); ok(w.document.getElementById('rcSave'), 'it asks for the record first');
    w.document.getElementById('rcText').value = 'Ran the full 10 km at an easy pace.'; A.act.recSave('ch', 'ep1');
    ok(w.document.getElementById('pfFile'), 'proof mission asks for a photo');
    ok(w.document.getElementById('pfHonor').value === 'Epic Vanguard', 'honour prefilled');
    await A.act.saveProof('ep1'); ok(!E.isDone(c), 'cannot complete without a photo');
    A.act._photo = PNG; w.document.getElementById('pfHow').value = 'Trained 6 weeks'; w.document.getElementById('pfSac').value = 'Late nights out';
    await A.act.saveProof('ep1');
    ok(E.isDone(c), 'proof completes the mission');
    const e = A.state.gallery[0]; ok(e && e.how === 'Trained 6 weeks' && e.sacrifice === 'Late nights out' && e.honor === 'Epic Vanguard', 'gallery entry has honour, how and sacrifice');
    eq(await A.media.get(e.mediaId), PNG, 'photo stored on the device, outside the main save');
    ok(!JSON.stringify(A.state).includes('base64'), 'main save does not carry the photo');
    ok(A.state.achievements.proof_1, '“Witnessed” achievement');
    goto(t, 'gallery'); ok(w.document.querySelector('.gal-item img[data-mid]'), 'Hall of Proof shows it');
    A.act.galleryView(e.id); ok(w.document.querySelector('.sheet').textContent.includes('Share'), 'detail with Share');
    ok(A.act.shareText(e).includes('Run 10 km') && A.act.shareText(e).includes('Late nights out'), 'share caption');
    let shared = null; w.navigator.share = o => { shared = o; return Promise.resolve(); }; w.navigator.canShare = () => false;
    await A.act.share(e.id); ok(shared && shared.text.includes('Epic Vanguard'), 'sharing uses the phone’s share sheet');
    A.ui.close();
    const backup = Object.assign(JSON.parse(JSON.stringify(A.state)), { media: { [e.mediaId]: PNG } });
    const parsed = A.parseBackup(JSON.stringify(backup)); ok(!parsed.media && parsed.gallery.length === 1, 'backup with photos imports; photos restored separately');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v3 · Scenes, animation setting, mind logs, notifications');
  {
    const t = boot({}, at(14, 9)); onboard(t); const { A, w } = t, E = A.E;
    A.fx.clear();
    const c = A.state.challenges.find(x => x.status === 'active' && !x.input && !x.proof && x.cad === 'weekly');
    rec(A, c); A.act.complete(c.id); const sc = w.document.querySelector('#fx .scene-complete');
    ok(sc && sc.querySelector('.sc-quote') && sc.querySelector('.sc-benefit') && sc.querySelector('.btn'), 'completion scene: reward, benefit, quote, Continue');
    A.fx.next(); A.fx.clear(); ok(!w.document.querySelector('#fx .scene-complete'), 'Continue closes it');
    goto(t, 'settings'); w.document.getElementById('setMotion').value = 'off'; A.act.saveSettings();
    ok(w.document.body.classList.contains('m-off'), 'animations can be switched off'); eq(A.state.settings.motion, 'off', 'saved');
    w.document.getElementById('setMotion').value = 'full'; A.act.saveSettings(); ok(!w.document.body.classList.contains('m-off'), 'and back on');
    const old = JSON.parse(t.dump()['ascend.data.v2']); delete old.settings.motion; old.settings.reduceMotion = true;
    const t2 = boot({ 'ascend.data.v2': JSON.stringify(old) }, at(14, 9)); eq(t2.A.state.settings.motion, 'reduced', 'old “reduce motion” becomes Reduced');
    // mind logs
    const x0 = E.totalXp(); for (let i = 0; i < 6; i++) { A._clock = at(14, 10, i * 2); A.act.quickMood(3); } eq(E.totalXp() - x0, 16, 'mood check-ins earn small EXP, 4 per day max');
    eq(A.state.mind.moods.length, 6, 'every mood is still recorded');
    goto(t, 'mind'); ok(w.document.querySelectorAll('.moods button').length === 5, 'Mind & Heart screen');
    // notifications: planner + firing with a fake browser API
    const plan = A.notify.upcoming(); ok(plan.some(n => n.url.startsWith('#checkin/')), 'planner includes ritual reminders');
    ok(plan.some(n => n.title.includes('attacks') || n.key.startsWith('warn:')), 'planner includes Sin attacks / timed warnings');
    const shown = []; w.Notification = function (title) { shown.push(title); }; w.Notification.permission = 'granted';
    A.state.settings.notify.on = true; const f1 = A.notify.tick(); const f2 = A.notify.tick();
    ok(f1.length > 0 && f2.length === 0, 'due notifications fire once');
    eq(t.errors, [], 'no runtime errors');
  }
};
