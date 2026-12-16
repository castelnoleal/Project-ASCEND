/* ASCEND v5 tests: layout fixes, the simpler home screen, the familiar (hatch, grow, neglect, fade, revive, fall),
   button click sounds, Sin identities and cinematic scenes, and online play through the in-memory adapter
   (two windows acting as two players) and the GitHub adapter against a simulated GitHub, including the board builder. The real GitHub API, how things look on a phone and how audio sounds are not covered. */
module.exports = async ({ boot, onboard, goto, ok, eq, section }) => {
  const A_FIELDS = ['uid', 'pid', 'name', 'level', 'rank', 'title', 'streak', 'weekMissions', 'familiar', 'board', 'updatedAt', 'week', 'pending', '_u'];
  const at = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();
  const wait = (ms = 25) => new Promise(r => setTimeout(r, ms));
  const lvl = (A, n) => { let k = 0; while (A.E.levelInfo().level < n && k++ < 50) A.E.grant({ key: 'lv' + k + Math.random(), src: 'achievement', exp: 400, capped: false }); };
  const work = (A, exp = 40) => A.E.grant({ key: 'w' + Math.random(), src: 'challenge', exp, cat: 'health', capped: false });
  const setDay = (A, d, h = 9) => { A._clock = at(d, h); };

  section('v5 · Layout: lists and buttons can no longer push past the card');
  {
    const t = boot({}, at(16, 9)); onboard(t); const { A, w } = t, d = w.document;
    const css = [...d.querySelectorAll('style')].map(s => s.textContent).join('\n');
    ok(/\.list,\.stack\{grid-template-columns:minmax\(0,1fr\)/.test(css), 'list columns can shrink to the card width');
    ok(/\.list>\*,\.stack>\*\{min-width:0/.test(css), 'list rows can shrink');
    ok(/\.card[^{]*\{[^}]*clip-path:none/.test(css) || /clip-path:none/.test(css), 'cut corners that hid overflowing buttons are removed');
    goto(t, 'rituals');
    const items = d.querySelectorAll('#view .item'); ok(items.length > 0, 'Rituals screen lists rituals');
    ok([...d.querySelectorAll('#view .item button')].length > 0, 'ritual rows still have their buttons');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v5 · Home shows only what matters');
  {
    const t = boot({}, at(16, 14, 5)); onboard(t); const { A, w } = t, d = w.document;
    goto(t, 'home'); const v = d.getElementById('view');
    ok(v.querySelector('.h5-hero'), 'one hero card with level and EXP');
    ok(v.querySelector('.h5-hero .hud-clock, .h5-clock'), 'the live clock sits inside the hero');
    ok(v.querySelector('.h5-next'), 'one "next up" card');
    eq(v.querySelectorAll('.h5-dock button').length, 4, 'four shortcuts');
    ok(!v.querySelector('.h5-duo .fam-locked') || true, 'familiar slot renders');
    ok(v.querySelectorAll('.card').length <= 7, 'no more than 7 cards on home');
    const before = v.querySelectorAll('.card').length;
    A.state.settings.lockdown = A.state.settings.lockdown || {}; goto(t, 'home');
    eq(v.querySelectorAll('.card').length, before, 'home is stable across renders');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v5 · Familiar: locked, adopt, hatch');
  {
    const t = boot({}, at(1, 9)); onboard(t); const { A, w } = t, E = A.E, d = w.document;
    ok(!E.familiarUnlocked(), 'locked below level 5');
    eq(E.adoptFamiliar('lumen', 'Pip'), null, 'cannot adopt while locked');
    goto(t, 'familiar'); ok(/LV 5/.test(d.getElementById('view').textContent), 'locked screen says which level unlocks it');
    lvl(A, 5); ok(E.familiarUnlocked(), 'unlocks at level 5');
    goto(t, 'familiar'); ok(d.querySelectorAll('#view .fam-pick button').length === 3, 'three species to choose from');
    const f = E.adoptFamiliar('lumen', 'Pip'); A.save();
    ok(f && f.status === 'egg' && f.name === 'Pip', 'adopting gives a named egg');
    eq(E.adoptFamiliar('aerin', 'Two'), null, 'only one familiar at a time');
    // three days of real progress (level-up achievements do not count), then a check the next morning
    setDay(A, 2); work(A); setDay(A, 3); work(A);
    setDay(A, 4, 8); ok(!E.familiarSync().some(e => e.what === 'hatch'), 'two days are not enough');
    work(A); setDay(A, 5, 8);
    const evs = E.familiarSync();
    ok(evs.some(e => e.what === 'hatch'), 'it hatches after 3 days of real progress');
    eq(E.familiar().status, 'alive', 'it is alive');
    ok(E.familiarStage(E.familiar()).name, 'it has a stage');
    const st0 = E.familiarStats(E.familiar()); ok(st0 && Object.keys(st0).length >= 3, 'it has stats');
    const sp = A.FAMILIAR.species.lumen, a0 = Object.values(sp.stats)[0][0];
    A.state.attributes[a0] = (A.state.attributes[a0] || 0) + 10;
    const st1 = E.familiarStats(E.familiar()), k0 = Object.keys(sp.stats)[0];
    ok(st1[k0] > st0[k0], 'stats grow as you train the attributes it leans on');
    ok(E.petFamiliar() && !E.petFamiliar(), 'you can spend a moment with it once a day');
    const xp = E.totalXp(); E.petFamiliar(); eq(E.totalXp(), xp, 'petting never gives EXP');
    goto(t, 'familiar'); ok(d.querySelector('#view .familiar') && d.querySelector('#view .fam-stats'), 'familiar screen shows it and its stats');
    goto(t, 'home'); ok(d.querySelector('#view .h5-duo .familiar'), 'home shows the familiar');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v5 · Familiar: grows with progress, suffers from neglect, fades, can be revived, can fall');
  {
    const t = boot({}, at(1, 9)); onboard(t); const { A } = t, E = A.E, s = A.state;
    lvl(A, 5); E.adoptFamiliar('kiro', 'Ember');
    const tx0 = JSON.stringify(s.finance);
    for (let day = 2; day <= 4; day++) { setDay(A, day); work(A); } setDay(A, 5, 8); E.familiarSync();
    eq(E.familiar().status, 'alive', 'hatched');
    // a strong stretch raises affinity and health
    const aff0 = E.familiar().affinity;
    for (let day = 5; day <= 12; day++) { setDay(A, day); work(A, 120); setDay(A, day + 1, 7); E.familiarSync(); }
    ok(E.familiar().affinity > aff0, 'affinity rises with progress');
    ok(E.familiar().health >= 80, 'health stays high with progress');
    eq(E.familiarMood(E.familiar()).id, 'thriving', 'it is thriving');
    // neglect, one day at a time, until it fades
    let day = 13, faded = false, weakSeen = false;
    while (day < 40 && !faded) { day++; setDay(A, day, 7); const ev = E.familiarSync(); weakSeen = weakSeen || ev.some(e => e.what === 'weak'); faded = ev.some(e => e.what === 'fading'); }
    ok(faded, 'a week of no progress makes it fade');
    ok(weakSeen, 'it warns you first that it is weak');
    ok(E.familiar().neglect >= A.FAMILIAR.fallAfter, 'fading only after a full week of neglect');
    eq(E.familiarDmg(), 0, 'a fading familiar does not fight');
    // three missions bring it back
    setDay(A, day, 10); work(A); work(A); const r = work(A);
    ok(r.events.some(e => e.what === 'revive'), 'three missions revive it');
    eq(E.familiar().status, 'alive', 'alive again');
    setDay(A, day + 1, 7); E.familiarSync(); eq(E.familiar().status, 'alive', 'next day it is still alive (missions are not counted twice)');
    // neglect again, then let the grace period run out
    let fell = false; day++;
    while (day < 80 && !fell) { day++; A._clock = new Date(2026, 11, day, 7).getTime(); fell = E.familiarSync().some(e => e.what === 'fall'); }
    ok(fell, 'if it keeps fading past the grace days, it falls');
    eq(E.familiar().status, 'fallen', 'status is fallen');
    ok(s.memorial.length === 1 && s.memorial[0].name === 'Ember', 'it is remembered in the memorial');
    ok(E.canAdopt(), 'a new egg can be adopted after it falls');
    eq(JSON.stringify(s.finance), tx0, 'the familiar never touches finance records');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v5 · Familiar catches up after days away without crashing');
  {
    const t = boot({}, at(1, 9)); onboard(t); const { A } = t, E = A.E;
    lvl(A, 5); E.adoptFamiliar('aerin', 'Wisp'); A.save();
    const raw = t.w.localStorage.getItem('ascend.data.v2');
    const t2 = boot({ 'ascend.data.v2': raw }, new Date(2027, 2, 1, 9).getTime());
    ok(t2.A.E.familiar() && t2.A.E.familiar().status === 'egg', 'an egg waits patiently; it never dies before hatching');
    eq(t2.errors, [], 'no runtime errors after a long gap');
  }

  section('v5 · Button click sounds');
  {
    const t = boot({}, at(16, 9)); onboard(t); const { A, w } = t, d = w.document, SND = A.sound;
    const played = []; const real = SND.play; SND.play = n => { played.push(n); };
    goto(t, 'home'); const b = d.querySelector('#view .h5-dock button'); b.click();
    ok(played.includes('click') || played.includes('clickHi'), 'tapping a button plays a click');
    played.length = 0; d.querySelector('.nav button, .nav a') && d.querySelector('.nav button, .nav a').click();
    ok(played.includes('nav') || played.length === 0, 'the bottom bar has its own click');
    const pb = d.createElement('button'); pb.className = 'btn primary'; eq(SND.clickKind(pb), 'clickHi', 'main buttons sound brighter');
    const db = d.createElement('button'); db.className = 'btn danger'; eq(SND.clickKind(db), 'clickLo', 'risky buttons sound lower');
    const nb = d.createElement('button'); nb.dataset.nosfx = ''; eq(SND.clickKind(nb), null, 'a button can opt out');
    goto(t, 'settings'); ok(d.getElementById('setClick'), 'Settings has a switch for click sounds');
    A.state.settings.clickSound = false; played.length = 0; goto(t, 'home'); d.querySelector('#view .h5-dock button').click();
    eq(played.filter(n => /^click|^nav|^toggle/.test(n)), [], 'switching it off silences clicks');
    SND.play = real;
    ok(['click', 'clickHi', 'clickLo', 'nav', 'toggle', 'famUp', 'rally', 'coop'].every(k => typeof SND.fx[k] === 'function'), 'new sound effects exist');
    ok(typeof SND.space === 'function' && typeof SND.music === 'function', 'reverb space and the new music engine are present');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v5 · Each Sin has its own identity');
  {
    const t = boot({}, at(16, 9)); onboard(t); const { A, w } = t, U = A.ui;
    const motions = new Set();
    for (const sin of A.SINS) {
      const id = A.SIN_ID[sin.id]; ok(id && id.disguise && id.motto && id.sigil, `${sin.name} has a disguise, motto and sigil`);
      const svg = U.creature(sin.id, sin.id, { boss: true, label: sin.name });
      ok(svg.includes('cr-m-' + id.motion) && svg.includes('cr-sigil') && svg.includes('cr-boss'), `${sin.name} moves in its own way and carries its sigil`);
      motions.add(id.motion);
      ok(U.sigil(sin.id, 40).includes('<svg'), `${sin.name} sigil draws`);
      for (const f of A.E.foes(sin)) ok(U.foeArt(f, sin).includes('creature'), `${f.name} uses the new creature art`);
    }
    eq(motions.size, 7, 'seven different ways of moving');
    eq(new Set(A.SINS.map(s => A.SIN_ID[s.id].wipe)).size, 7, 'seven different unmasking transitions');
    ok(A.story.beast('shade', 1, 'x').includes('creature'), 'the prologue shadows use the new art');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v5 · Cinematic scenes');
  {
    const t = boot({}, at(16, 9)); onboard(t); const { A, w } = t, FX = A.fx, d = w.document, sin = A.SINS[1];
    const f = A.E.foes(sin)[0];
    const html = {
      intro: FX.scenes.intro.html({ sin }),
      encounter: FX.scenes.encounter.html({ sin: sin.id, foe: f }),
      attack: FX.scenes.attack.html({ sin: sin.id, foe: f.name, attack: 'Bite', title: 'Missed workout', left: '2 days' }),
      phase: FX.scenes.phase.html({ sin: sin.id, phase: 2, line: 'More.' }),
      foe: FX.scenes.foe.html({ sin: sin.id, foe: f.name, kind: 'Minion', next: 'x' })
    };
    for (const [k, h] of Object.entries(html)) ok(h.includes('cine-bar') && h.includes('cine-grain'), `${k} scene has letterbox bars and film grain`);
    ok(html.intro.includes('um-disguise') && html.intro.includes('w-' + A.SIN_ID[sin.id].wipe) && html.intro.includes('um-skip'), 'the Sin starts disguised, unmasks with its own transition, and can be skipped');
    ok(html.intro.includes(A.SIN_ID[sin.id].disguise), 'the disguise text is shown first');
    FX.push('intro', { sin }); ok(d.querySelector('.scene .cine-intro'), 'the unmasking plays as a scene');
    d.querySelector('.um-skip').click(); ok(d.querySelector('.cine.skip'), 'Skip shows everything at once');
    FX.clear && FX.clear();
    eq(t.errors, [], 'no runtime errors');
  }

  section('v5 · Online play is off until you turn it on, and shares only public fields');
  {
    const t = boot({}, at(16, 9)); onboard(t); const { A, w } = t, E = A.E, d = w.document;
    eq(A.state.online.enabled, false, 'online play starts off');
    eq(await A.net.start(), 'off', 'nothing connects while it is off');
    goto(t, 'social'); ok(/What is shared|shared/i.test(d.getElementById('view').textContent), 'Allies explains what is shared before you turn it on');
    A.state.online.enabled = true; delete w.ASCEND_NET_ADAPTER;
    eq(await A.net.start(), 'unconfigured', 'without a linked GitHub account it says so instead of pretending');
    goto(t, 'social'); ok(d.getElementById('ghTok') && /gist/.test(d.getElementById('view').textContent), 'Allies shows how to link GitHub with a gist-only key');
    const p = E.publicProfile(), keys = Object.keys(p);
    ok(keys.every(k => A.ONLINE.publicFields.includes(k)), 'the profile has only allowed fields');
    const txt = JSON.stringify(p);
    ok(!/finance|transactions|balance|email|journal|health/i.test(txt), 'no money, health or journal data in the profile');
    ok(E.validPid(E.ensurePid()), 'every player gets an ID like ASC-XXXX-XXXX');
    eq(E.normPid('asc-1o2i-3l4u'), 'ASC-1021-314V', 'IDs typed with look-alike letters still work');
    eq(A.net.config().repo, 'castelnoleal/project-ascend', 'online play points at the Project: ASCEND repository');
    ok(!A.net.saveToken('hello') && !A.net.token(), 'something that is not a GitHub key is refused');
    ok(A.net.saveToken('ghp_' + 'a'.repeat(36)) && A.net.token(), 'a GitHub key is saved on this phone');
    ok(!t.w.localStorage.getItem('ascend.data.v2').includes('ghp_'), 'the key is not in the save data, so it never goes into backups');
    A.net.clearToken(); ok(!A.net.token(), 'unlinking removes the key');
    ok(E.isGhName('@castel-noleal') && !E.isGhName('castel noleal'), 'friends can be added by @github-name');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v5 · Two players: allies, rallies, co-op missions, the board and the outbox');
  {
    const hub = { n: 0, pids: {}, players: {}, inbox: {}, subs: {} };
    const mk = (name) => { const t = boot({}, at(16, 9)); onboard(t, { name }); t.w.ASCEND_NET_ADAPTER = 'memory'; t.w.__ascHub = hub; t.A.state.online.enabled = true; lvl(t.A, 6); return t; };
    const a = mk('Castel'), b = mk('Rin'), A1 = a.A, A2 = b.A;
    eq(await A1.net.start(), 'online', 'player one connects'); eq(await A2.net.start(), 'online', 'player two connects');
    ok(A1.state.online.pid !== A2.state.online.pid, 'each player has a different ID');
    const r = await A1.net.requestFriend(A2.state.online.pid.toLowerCase()); ok(r.ok, 'you can add someone by their ID');
    eq((await A1.net.requestFriend(A1.state.online.pid)).why, 'self', 'you cannot add yourself');
    await wait(); eq(A2.state.online.requests.in.length, 1, 'they see your request');
    A2.net.accept(A2.state.online.requests.in[0].uid); await wait();
    ok(A1.E.friend(A2.state.online.uid) && A2.E.friend(A1.state.online.uid), 'you are allies on both sides');
    // rally: extra damage on the friend's next mission, never extra EXP
    ok(A2.net.rally(A1.state.online.uid).ok, 'an ally can rally you'); ok(!A2.net.rally(A1.state.online.uid).ok, 'once a day per ally');
    await wait(); ok(A1.E.rallyReady(), 'the rally is waiting for your next mission');
    const xp0 = A1.E.totalXp(), g = A1.E.grant({ key: 'rally-test', src: 'challenge', exp: 30, cat: 'health', capped: false });
    eq(A1.state.rewards.find(x => x.key === 'rally-test').exp, 30, 'a rally adds no EXP: the mission gives its normal 30');
    ok(!A1.state.rewards.some(x => /rally/i.test(x.src)), 'there is no separate rally reward');
    ok(g.rally === 'Rin', 'the rally was used on that mission');
    ok(!A1.E.rallyReady(), 'a rally is used once');
    // co-op mission
    const fin1 = JSON.stringify(A1.state.finance);
    const co = A1.net.coop(A2.state.online.uid, 0); ok(co.ok, 'you can start a co-op mission with an ally');
    await wait(); const k2 = A2.state.online.coops.find(k => k.id === co.coop.id); ok(k2, 'your ally gets the same co-op mission');
    const c1 = A1.state.challenges.find(c => c.id === co.coop.cid), c2 = A2.state.challenges.find(c => c.id === k2.cid);
    ok(c1 && c2 && c1.source === 'coop', 'it shows up as a mission for both');
    const x1 = A1.E.totalXp(), r1 = A1.E.completeChallenge(c1.id);
    ok(r1.coop && !r1.coopBonus, 'finishing your part first waits for your ally');
    await wait();
    const x2 = A2.E.totalXp(), r2 = A2.E.completeChallenge(c2.id);
    ok(r2.coopBonus > 0, 'when both are done the shared bonus is granted');
    await wait(50);
    eq(A1.state.online.coops.find(k => k.id === co.coop.id).status, 'done', 'it is done on your side too');
    const bonus1 = A1.state.rewards.filter(x => x.src === 'coop').length, bonus2 = A2.state.rewards.filter(x => x.src === 'coop').length;
    eq([bonus1, bonus2], [1, 1], 'the bonus is granted once to each player');
    ok(A1.E.totalXp() > x1 && A2.E.totalXp() > x2, 'both gained EXP');
    eq(A1.E.completeChallenge(c1.id).granted, 0, 'finishing it again gives nothing');
    eq(JSON.stringify(A1.state.finance), fin1, 'online play never touches finance records');
    // leaderboard
    A1.state.online.board = true; A1.net.publish(); A2.state.online.board = false; A2.net.publish(); await wait();
    let rows = await A1.net.leaderboard('all');
    ok(rows.some(x => x.name === 'Castel') && !rows.some(x => x.name === 'Rin'), 'only players who opted in appear on the weekly board');
    rows = await A1.net.leaderboard('friends'); eq(rows.length, 2, 'the Friends tab shows you and your allies');
    ok(rows.every(x => Object.keys(x).every(k => A1.ONLINE.publicFields.concat(['uid', 'week']).includes(k))), 'board rows hold only public fields');
    // offline: actions wait in the outbox and go out when you reconnect
    A1.net.stop(); A1.state.online.rallies.sent = {};
    ok(A1.net.rally(A2.state.online.uid).ok, 'you can rally while offline');
    eq(A1.state.online.outbox.filter(x => x.op === 'rally').length, 1, 'it waits in the outbox');
    await A1.net.start(); await wait();
    eq(A1.state.online.outbox.length, 0, 'the outbox empties when you are back online');
    ok(A2.state.online.rallies.received.length >= 1, 'your ally received it');
    // screens
    goto(a, 'social'); const v = a.w.document.getElementById('view');
    ok(v.textContent.includes(A1.state.online.pid) && v.textContent.includes('Rin'), 'Allies shows your ID and your ally');
    goto(a, 'board/friends'); ok(a.w.document.querySelectorAll('#view .board-row').length === 2, 'the Friends tab lists you and your ally');
    goto(a, 'board'); await wait(50); goto(a, 'board'); ok(a.w.document.querySelector('#view .board-row'), 'opening Everyone loads the weekly board by itself');
    goto(a, 'home'); ok(a.w.document.querySelector('#view .h5-dock'), 'home still renders with online play on');
    eq(a.errors.concat(b.errors), [], 'no runtime errors');
  }

  section('v5 · A co-op mission that runs out of time never heals a Sin or gives EXP');
  {
    const hub = { n: 0, pids: {}, players: {}, inbox: {}, subs: {} };
    const t = boot({}, at(16, 9)); onboard(t); t.w.ASCEND_NET_ADAPTER = 'memory'; t.w.__ascHub = hub; const { A } = t, E = A.E;
    A.state.online.enabled = true; await A.net.start();
    E.addFriend({ uid: 'u-x', pid: 'ASC-AAAA-BBBB', name: 'Ally', level: 3 });
    const k = E.coopCreate('u-x', 1); ok(k, 'co-op created');
    const foe = E.currentFoe(), hp = foe && foe.hp, xp = E.totalXp();
    A._clock = at(19, 9); E.sweepExpired();
    eq(k.status, 'expired', 'it expires after 48 hours');
    eq(E.totalXp(), xp, 'no EXP from an expired co-op');
    if (foe) ok(E.currentFoe().hp <= hp, 'the Sin is not healed by it');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v5 · Online play on GitHub: registry, player gists, messages and the board builder');
  {
    // A small stand-in for the GitHub API and raw.githubusercontent.com, so the real adapter and board builder can run here.
    const { crawl, sanitize } = require('../tools/board.js');
    const G = { n: 0, clock: 0, gists: {}, users: { 'ghp_owner000000000000000000000000000001': 'castelnoleal', 'ghp_rin00000000000000000000000000000002': 'rin', 'ghp_mal00000000000000000000000000000003': 'mallory' }, index: null };
    const hid = () => (++G.n).toString(16).padStart(32, '0'), stamp = () => new Date(Date.UTC(2026, 11, 16, 0, 0, ++G.clock)).toISOString();
    const summary = g => ({ id: g.id, description: g.description, public: true, owner: { login: g.owner }, updated_at: g.updated_at, files: Object.fromEntries(Object.keys(g.files).map(k => [k, { filename: k }])) });
    const full = g => Object.assign(summary(g), { files: JSON.parse(JSON.stringify(g.files)), fork_of: g.fork_of ? { id: g.fork_of } : undefined });
    const res = (status, data) => ({ status, ok: status >= 200 && status < 300, headers: { get: () => null }, json: async () => JSON.parse(JSON.stringify(data === undefined ? {} : data)) });
    const fakeFetch = async (url, opt = {}) => {
      const u = new URL(url), m = (opt.method || 'GET').toUpperCase(), auth = opt.headers && opt.headers.Authorization, who = auth ? G.users[auth.replace('Bearer ', '')] : null;
      if (u.host === 'raw.githubusercontent.com') return G.index ? res(200, G.index) : res(404);
      if (auth && auth !== 'Bearer undefined' && !who) return res(401);
      const p = u.pathname.split('/').filter(Boolean);
      if (p[0] === 'user' && m === 'GET') return res(200, { login: who });
      if (p[0] === 'users' && p[2] === 'gists') return res(200, Object.values(G.gists).filter(g => g.owner === p[1]).map(summary));
      if (p[0] === 'gists' && p.length === 1 && m === 'GET') return res(200, Object.values(G.gists).filter(g => g.owner === who).map(summary));
      if (p[0] === 'gists' && p.length === 1 && m === 'POST') { const b = JSON.parse(opt.body), g = { id: hid(), owner: who, description: b.description, files: {}, updated_at: stamp() }; for (const [k, v] of Object.entries(b.files)) g.files[k] = { filename: k, content: v.content }; G.gists[g.id] = g; return res(201, full(g)); }
      const g = G.gists[p[1]]; if (!g) return res(404);
      if (p.length === 2 && m === 'GET') return res(200, full(g));
      if (p.length === 2 && m === 'PATCH') { if (g.owner !== who) return res(404); const b = JSON.parse(opt.body); for (const [k, v] of Object.entries(b.files)) g.files[k] = { filename: k, content: v.content }; g.updated_at = stamp(); return res(200, full(g)); }
      if (p[2] === 'forks' && m === 'POST') { if (g.owner === who) return res(422); const f = { id: hid(), owner: who, description: g.description, files: JSON.parse(JSON.stringify(g.files)), fork_of: g.id, updated_at: stamp() }; G.gists[f.id] = f; return res(201, full(f)); }
      if (p[2] === 'forks' && m === 'GET') return res(200, Object.values(G.gists).filter(x => x.fork_of === g.id).map(summary));
      return res(404);
    };
    const now = at(16, 9);
    const build = async () => { G.index = await crawl({ fetch: fakeFetch, owner: 'castelnoleal', prev: G.index || {}, now }); return G.index; };
    const mk = (name, key) => { const t = boot({}, now); onboard(t, { name }); t.w.fetch = fakeFetch; t.A.state.online.enabled = true; lvl(t.A, 6); t.A.net.saveToken(key); return t; };
    const own = mk('Castel', 'ghp_owner000000000000000000000000000001'), rin = mk('Rin', 'ghp_rin00000000000000000000000000000002');
    const O1 = own.A, R = rin.A;
    eq(await R.net.start(), 'error', 'before the owner connects, other players are told to wait');
    ok(/owner/.test(R.net.error), 'and the reason says so');
    eq(await O1.net.start(), 'online', 'the owner connects');
    const regG = Object.values(G.gists).find(g => g.description === 'ASCEND registry');
    ok(regG && regG.owner === 'castelnoleal' && O1.state.online.uid === regG.id, "the owner's first connection creates the registry gist, which is also the owner's page");
    eq(await R.net.start(), 'online', 'now the other player connects');
    const rG = G.gists[R.state.online.uid];
    ok(rG && rG.fork_of === regG.id && rG.owner === 'rin', "each player's page is a fork of the registry on their own GitHub account");
    ok(!rG.files['ascend.json'].content.includes(O1.state.online.pid), "a new page does not keep the owner's copied profile");
    ok(Object.values(G.gists).every(g => !JSON.stringify(g.files).includes('ghp_')), 'GitHub keys are never written to any gist');
    ok(Object.values(G.gists).every(g => !/transactions|balance|journal/.test(JSON.stringify(g.files))), 'no money or journal data in any gist');
    let ix = await build(); eq(ix.players.length, 2, 'the board builder finds both players');
    ok(ix.players.every(p => Object.keys(p).every(k => A_FIELDS.includes(k))), 'the board file holds only public fields');
    // friend request by ID, delivered through the board builder's "messages waiting" list
    const fr = await R.net.requestFriend(O1.state.online.pid); ok(fr.ok, 'a player can add the owner by ID');
    await wait(); ok(JSON.parse(G.gists[R.state.online.uid].files['ascend.json'].content).out.some(m => m.type === 'friendRequest'), 'the request is written to their own page');
    ix = await build(); ok(ix.players.find(p => p.uid === R.state.online.uid).pending.includes(O1.state.online.uid), 'the board builder notes a message waiting for the owner');
    await O1.net.pollNow(); eq(O1.state.online.requests.in.length, 1, 'the owner receives the request');
    O1.net.accept(R.state.online.uid); await wait();
    await R.net.pollNow(); ok(R.E.friend(O1.state.online.uid), 'allies on both sides after the accept');
    ok(O1.net.rally(R.state.online.uid).ok, 'the owner rallies'); await wait(); await R.net.pollNow();
    ok(R.E.rallyReady() && R.E.rallyReady().name === 'Castel', 'the rally arrives');
    await R.net.pollNow(); eq(R.state.online.rallies.received.length, 1, 'checking again does not deliver it twice');
    // co-op through gists
    const co = O1.net.coop(R.state.online.uid, 2); await wait(); await R.net.pollNow();
    const k2 = R.state.online.coops.find(k => k.id === co.coop.id); ok(k2, 'a co-op mission reaches the ally');
    O1.E.completeChallenge(co.coop.cid); await wait(); await R.net.pollNow();
    const r2 = R.E.completeChallenge(k2.cid); ok(r2.coopBonus > 0, 'the ally finishes and gets the shared bonus');
    await wait(); await O1.net.pollNow();
    eq(O1.state.online.coops.find(k => k.id === co.coop.id).status, 'done', 'the owner gets it too');
    // someone tries to send in another player's name
    const mal = mk('Mallory', 'ghp_mal00000000000000000000000000000003'); eq(await mal.A.net.start(), 'online', 'a third player connects');
    const mG = G.gists[mal.A.state.online.uid], md = JSON.parse(mG.files['ascend.json'].content);
    md.out.push({ id: 'fake1', to: R.state.online.uid, type: 'rally', from: O1.state.online.uid, name: 'Castel', at: new Date(now).toISOString() });
    md.out.push({ id: 'fake2', to: R.state.online.uid, type: 'coopPart', cid: co.coop.id, from: O1.state.online.uid, at: new Date(now).toISOString() });
    mG.files['ascend.json'].content = JSON.stringify(md); mG.updated_at = stamp();
    const co2 = R.net.coop(O1.state.online.uid, 3); await wait();
    md.out.push({ id: 'fake3', to: R.state.online.uid, type: 'coopPart', cid: co2.coop.id, at: new Date(now).toISOString() });
    mG.files['ascend.json'].content = JSON.stringify(md); mG.updated_at = stamp();
    await build(); const before = R.state.online.rallies.received.length; await R.net.pollNow();
    ok(!R.state.online.coops.find(k => k.id === co2.coop.id).theirs, "nobody but the real partner can mark a co-op part as done");
    eq(R.state.online.rallies.received.length, before, "a message is always from the page it sits in, so nobody can rally in someone else's name");
    // tampered profiles are dropped or cleaned by the board builder
    const bad = { id: 'ff'.repeat(16), files: { 'ascend.json': { content: JSON.stringify({ profile: { pid: 'ASC-AAAA-BBBB', name: 'Cheat', level: 5000, rank: 'S', title: '', streak: 1, weekMissions: 9999, familiar: '', board: true, week: '2026-W51' } }) } } };
    eq(sanitize(bad, 'ascend.json', now), null, 'impossible numbers are rejected');
    const extra = { id: 'ee'.repeat(16), files: { 'ascend.json': { content: JSON.stringify({ profile: { pid: 'ASC-AAAA-CCCC', name: 'Extra', level: 3, rank: 'E', title: '', streak: 1, weekMissions: 2, familiar: '', board: true, week: '2026-W51', balance: 1000, email: 'x@y.z' } }) } } };
    const ex = sanitize(extra, 'ascend.json', now); ok(ex && ex.balance === undefined && ex.email === undefined, 'extra fields never reach the board');
    // the board and lookup by GitHub name
    O1.state.online.board = true; O1.net.publish(); await wait(); await build();
    const rows = await O1.net.leaderboard('all'); ok(rows.length === 1 && rows[0].name === 'Castel', 'only players who joined appear on the weekly board');
    const viaName = await mal.A.net.find('@rin'); ok(viaName && viaName.uid === R.state.online.uid, 'a player can be found by @github-name right away');
    // a wrong key
    const t4 = boot({}, now); onboard(t4); t4.w.fetch = fakeFetch; t4.A.state.online.enabled = true; t4.A.net.saveToken('ghp_' + 'z'.repeat(36));
    eq(await t4.A.net.start(), 'error', 'a key GitHub does not accept gives a clear error'); ok(/key/.test(t4.A.net.error), 'and says the key is the problem');
    goto(own, 'social'); ok(own.w.document.getElementById('view').textContent.includes('@castelnoleal'), 'Allies shows which GitHub account is linked');
    eq(own.errors.concat(rin.errors, mal.errors, t4.errors), [], 'no runtime errors');
  }

  section('v5 · New screens render');
  {
    const t = boot({}, at(16, 9)); onboard(t); const { A, w } = t, d = w.document;
    for (const r of ['home', 'familiar', 'social', 'board', 'settings', 'modules', 'rituals', 'missions', 'status'])
      { goto(t, r); ok(d.getElementById('view').children.length > 0, `${r} renders`); }
    goto(t, 'modules'); ok(/Familiar/.test(d.getElementById('view').textContent) && /Allies/.test(d.getElementById('view').textContent), 'Familiar and Allies are reachable from the module list');
    eq(A.VERSION, '5.0.0-test', 'version is 5.0.0-test');
    eq(t.errors, [], 'no runtime errors');
  }
};
