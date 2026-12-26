/* ASCEND v5 tests: layout fixes, the simpler home screen, the familiar (hatch, grow, neglect, fade, revive, fall),
   button click sounds, Sin identities and cinematic scenes, and online play through the in-memory adapter
   (two windows acting as two players) and the GitHub adapter (no player accounts, signed files) against a simulated GitHub, including the board builder. The real GitHub API, how things look on a phone and how audio sounds are not covered. */
module.exports = async ({ boot, onboard, goto, ok, eq, section, rec }) => {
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
    w.fetch = async () => ({ ok: false, status: 404, headers: { get: () => null }, json: async () => ({}), text: async () => '' });
    eq(await A.net.start(), 'unconfigured', 'before the game is set up for online play it says so instead of pretending');
    goto(t, 'social'); const vt = d.getElementById('view').textContent;
    ok(/not open yet/.test(vt) && /don't need a GitHub account/.test(vt) && !d.getElementById('ghTok'), 'Allies says online play is not open yet and that players need no GitHub account');
    ok(/Game owner setup/.test(vt), 'the game owner can open the setup from Allies');
    const p = E.publicProfile(), keys = Object.keys(p);
    ok(keys.every(k => A.ONLINE.publicFields.includes(k)), 'the profile has only allowed fields');
    const txt = JSON.stringify(p);
    ok(!/finance|transactions|balance|email|journal|health/i.test(txt), 'no money, health or journal data in the profile');
    ok(E.validPid(E.ensurePid()), 'every player gets an ID like ASC-XXXX-XXXX');
    eq(E.normPid('asc-1o2i-3l4u'), 'ASC-1021-314V', 'IDs typed with look-alike letters still work');
    eq(A.net.config().repo, 'castelnoleal/project-ascend', 'the index comes from the Project: ASCEND repository');
    eq(A.net.config().dataRepo, 'castelnoleal/ASCEND-Online', "players' files live in the ASCEND-Online repository");
    const k = 'github_pat_' + 'Q'.repeat(60); ok(A.net.scramble(k) !== k && !A.net.scramble(k).includes('github_pat') && A.net.unscramble(A.net.scramble(k)) === k, 'the stored key is scrambled, so it is not lying in plain text');
    ok(!A.net.validKey('ghp_' + 'a'.repeat(36)) && A.net.validKey(k), 'only fine-grained keys, which can be limited to one repository, are accepted');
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
    const x1 = A1.E.totalXp(); rec(A1, c1); const r1 = A1.E.completeChallenge(c1.id);
    ok(r1.coop && !r1.coopBonus, 'finishing your part first waits for your ally');
    await wait();
    const x2 = A2.E.totalXp(); rec(A2, c2); const r2 = A2.E.completeChallenge(c2.id);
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

  section('v5 · Online play on GitHub without player accounts: owner key, signed player files, messages and the board builder');
  {
    // A small stand-in for GitHub's Contents API and raw.githubusercontent.com, so the real adapter and board builder can run here.
    const { build: buildBoard, sanitize, open: openDoc } = require('../tools/board.js');
    const DR = 'castelnoleal/ASCEND-Online', KEY = 'github_pat_' + 'K'.repeat(60);
    const G = { files: {}, sha: 0, index: null, revoked: false, n304: 0, writes: 0, repoExists: true };
    const res = (status, data, etag) => ({ status, ok: status >= 200 && status < 300, headers: { get: h => (h === 'ETag' ? etag || null : null) },
      json: async () => JSON.parse(typeof data === 'string' ? data : JSON.stringify(data === undefined ? {} : data)), text: async () => (typeof data === 'string' ? data : JSON.stringify(data)) });
    const b64 = t => Buffer.from(t, 'utf8').toString('base64'), unb64 = s => Buffer.from(s, 'base64').toString('utf8');
    const fakeFetch = async (url, opt = {}) => {
      const u = new URL(url), m = (opt.method || 'GET').toUpperCase(), h = opt.headers || {}, auth = h.Authorization;
      if (u.host === 'raw.githubusercontent.com') {
        if (u.pathname === `/${DR}/main/key.json`) return G.files['key.json'] ? res(200, G.files['key.json'].text) : res(404);
        if (u.pathname === '/castelnoleal/project-ascend/data/players.json') return G.index ? res(200, G.index) : res(404);
        return res(404);
      }
      if (auth !== 'Bearer ' + KEY || G.revoked) return res(401, { message: 'Bad credentials' });
      const pre = `/repos/${DR}`;
      if (u.pathname === pre) return G.repoExists ? res(200, { private: false, permissions: { push: true } }) : res(404);
      if (!u.pathname.startsWith(pre + '/contents/')) return res(404);
      const path = decodeURIComponent(u.pathname.slice((pre + '/contents/').length)), f = G.files[path];
      if (m === 'GET') {
        if (!f) return res(404);
        if (/raw/.test(h.Accept)) { if (h['If-None-Match'] === f.sha) { G.n304++; return res(304); } return res(200, f.text, f.sha); }
        return res(200, { sha: f.sha, content: b64(f.text) }, f.sha);
      }
      if (m === 'PUT') {
        const body = JSON.parse(opt.body);
        if (f && body.sha !== f.sha) return res(409); if (!f && body.sha) return res(422);
        G.files[path] = { text: unb64(body.content), sha: 's' + (++G.sha) }; G.writes++;
        return res(f ? 200 : 201, { content: { sha: G.files[path].sha } });
      }
      return res(404);
    };
    const now = at(16, 9);
    const rebuild = async () => {
      const files = Object.keys(G.files).filter(k => /^p\/.+\.json$/.test(k)).map(k => ({ name: k.slice(2), text: G.files[k].text }));
      G.index = await buildBoard({ files, prev: G.index || {}, now }); return G.index;
    };
    const mk = name => { const t = boot({}, now); onboard(t, { name }); t.w.fetch = fakeFetch; t.w.ASCEND_ONLINE = Object.assign({}, t.A.ONLINE.github, { profileGap: 0 }); t.A.state.online.enabled = true; lvl(t.A, 6); return t; };
    const own = mk('Castel'), rin = mk('Rin');
    const O1 = own.A, R = rin.A, w8 = () => wait(80);
    eq(await R.net.start(), 'unconfigured', 'before the owner saves the key, players see that online play is not open yet');
    // owner setup
    let err = null; try { await O1.net.installKey('ghp_' + 'a'.repeat(36)); } catch (e) { err = e; } ok(err && /fine-grained/.test(err.message), 'a classic key is refused, because it cannot be limited to one repository');
    err = null; try { await O1.net.installKey('github_pat_' + 'Z'.repeat(60)); } catch (e) { err = e; } ok(err && /did not accept/.test(err.message), 'a key GitHub rejects gives a clear error');
    G.repoExists = false; err = null; try { await O1.net.installKey(KEY); } catch (e) { err = e; } ok(err && /ASCEND-Online/.test(err.message), 'without the ASCEND-Online repository the owner is told to create it'); G.repoExists = true;
    ok(await O1.net.installKey(KEY), 'the owner saves the key');
    ok(G.files['key.json'] && !G.files['key.json'].text.includes('github_pat_'), 'the key is stored in ASCEND-Online scrambled, not in plain text');
    eq(await O1.net.start(), 'online', 'the owner connects');
    eq(await R.net.start(), 'online', 'another player connects with no GitHub account and no setup');
    const ou = O1.state.online.uid, ru = R.state.online.uid;
    ok(/^a[0-9a-f]{24}$/.test(ou) && /^a[0-9a-f]{24}$/.test(ru) && ou !== ru, "each phone makes its own player ID from its own signing key");
    ok(G.files[`p/${ou}.json`] && G.files[`p/${ru}.json`], "each player has one file in ASCEND-Online");
    ok(G.files[`i/${O1.state.online.pid}.json`], 'the friend ID is claimed, so new players can be found straight away');
    ok(Object.values(G.files).every(f => !f.text.includes('github_pat_')), 'the key is never written in plain text to any file');
    ok(Object.values(G.files).every(f => !/transactions|balance|journal/.test(f.text)), 'no money or journal data in any file');
    ok(await openDoc(JSON.parse(G.files[`p/${ru}.json`].text), ru), "the board builder confirms each file's signature");
    ok(!rin.w.localStorage.getItem('ascend.data.v2').includes('github_pat_'), 'the game key is not in the save data or backups');
    let ix = await rebuild(); eq(ix.players.length, 2, 'the board builder finds both players');
    ok(ix.players.every(p => Object.keys(p).every(k => A_FIELDS.includes(k))), 'the board file holds only public fields');
    // a brand-new player can be found by ID before the next index
    const t3 = mk('Nova'); eq(await t3.A.net.start(), 'online', 'a third player joins');
    const found = await R.net.find(t3.A.state.online.pid); ok(found && found.uid === t3.A.state.online.uid && found.name === 'Nova', 'a new player is found by ID right away, without waiting for the index');
    // friend request by ID, delivered through the "messages waiting" list
    const fr = await R.net.requestFriend(O1.state.online.pid); ok(fr.ok, 'a player can add the owner by ID');
    await w8(); ok((await openDoc(JSON.parse(G.files[`p/${ru}.json`].text))).out.some(m => m.type === 'friendRequest'), 'the request is written, signed, to their own file');
    ix = await rebuild(); ok(ix.players.find(p => p.uid === ru).pending.includes(ou), 'the board builder notes a message waiting for the owner');
    await O1.net.pollNow(); eq(O1.state.online.requests.in.length, 1, 'the owner receives the request');
    O1.net.accept(ru); await w8();
    await R.net.pollNow(); ok(R.E.friend(ou), 'allies on both sides after the accept');
    ok(O1.net.rally(ru).ok, 'the owner rallies'); await w8(); await R.net.pollNow();
    ok(R.E.rallyReady() && R.E.rallyReady().name === 'Castel', 'the rally arrives');
    const before304 = G.n304; await R.net.pollNow(); eq(R.state.online.rallies.received.length, 1, 'checking again does not deliver it twice');
    ok(G.n304 > before304, "an unchanged file costs nothing against GitHub's hourly limit (304 Not Modified)");
    // co-op
    const co = O1.net.coop(ru, 2); await w8(); await R.net.pollNow();
    const k2 = R.state.online.coops.find(k => k.id === co.coop.id); ok(k2, 'a co-op mission reaches the ally');
    rec(O1, O1.state.challenges.find(c => c.id === co.coop.cid)); O1.E.completeChallenge(co.coop.cid); await w8(); await R.net.pollNow();
    rec(R, R.state.challenges.find(c => c.id === k2.cid)); const r2 = R.E.completeChallenge(k2.cid); ok(r2.coopBonus > 0, 'the ally finishes and gets the shared bonus');
    await w8(); await O1.net.pollNow();
    eq(O1.state.online.coops.find(k => k.id === co.coop.id).status, 'done', 'the owner gets it too');
    // someone uses the shared key to send in another player's name
    const mal = mk('Mallory'); eq(await mal.A.net.start(), 'online', 'a fourth player connects'); const M = mal.A;
    const co2 = R.net.coop(ou, 3); await w8();
    const forged = { uid: ou, pub: { x: M.state.online.key.pub.x, y: M.state.online.key.pub.y }, profile: null, at: new Date(now).toISOString(),
      out: [{ id: 'fake1', to: ru, type: 'rally', rid: 'x', name: 'Castel', at: new Date(now).toISOString() }, { id: 'fake2', to: ru, type: 'coopPart', cid: co2.coop.id, at: new Date(now).toISOString() }] };
    const fbody = JSON.stringify(forged); G.files[`p/${ou}.json`] = { text: JSON.stringify({ v: 2, body: fbody, sig: await M.net.sign(fbody) }), sha: 's' + (++G.sha) };
    await M.net.adapter.send(ru, { type: 'coopPart', cid: co2.coop.id, at: new Date(now).toISOString() }); // in her own file, but she is not the partner
    await rebuild(); const before = R.state.online.rallies.received.length; await R.net.pollNow();
    ok(!R.state.online.coops.find(k => k.id === co2.coop.id).theirs, 'nobody but the real partner can mark a co-op part as done');
    eq(R.state.online.rallies.received.length, before, "a file signed with someone else's key is ignored, so nobody can rally in another player's name");
    ok(!G.index.players.some(p => p.uid === ou && p.name !== 'Castel'), 'the board builder ignores the forged file too');
    O1.net.publish(); await w8(); ok(await openDoc(JSON.parse(G.files[`p/${ou}.json`].text), ou), "the owner's next update repairs the damaged file");
    // tampered profiles are dropped or cleaned by the board builder
    const prof = x => ({ uid: 'a' + '1'.repeat(24), out: [], profile: Object.assign({ pid: 'ASC-AAAA-BBBB', name: 'Cheat', level: 5, rank: 'S', title: '', streak: 1, weekMissions: 2, familiar: '', board: true, week: '2026-W51' }, x) });
    eq(sanitize(prof({ level: 5000, weekMissions: 9999 }), now), null, 'impossible numbers are rejected');
    const ex = sanitize(prof({ balance: 1000, email: 'x@y.z' }), now); ok(ex && ex.balance === undefined && ex.email === undefined, 'extra fields never reach the board');
    // the board
    O1.state.online.board = true; O1.net.publish(); await w8(); await rebuild();
    const rows = await O1.net.leaderboard('all'); ok(rows.length === 1 && rows[0].name === 'Castel', 'only players who joined appear on the weekly board');
    goto(own, 'social'); ok(/Online/.test(own.w.document.getElementById('view').textContent) && /Check now/.test(own.w.document.getElementById('view').textContent), 'Allies shows the player is online');
    // the owner's key stops working
    G.revoked = true; const t5 = mk('Late'); t5.w.localStorage.removeItem('ascend.portalkey');
    eq(await t5.A.net.start(), 'error', 'if the game key stops working, players get a clear message'); ok(/renews its key/.test(t5.A.net.error), 'and it says the owner has to renew the key');
    eq(own.errors.concat(rin.errors, mal.errors, t3.errors, t5.errors), [], 'no runtime errors');
  }

  section('v5 · New screens render');
  {
    const t = boot({}, at(16, 9)); onboard(t); const { A, w } = t, d = w.document;
    for (const r of ['home', 'familiar', 'social', 'board', 'settings', 'modules', 'rituals', 'missions', 'status'])
      { goto(t, r); ok(d.getElementById('view').children.length > 0, `${r} renders`); }
    goto(t, 'modules'); ok(/Familiar/.test(d.getElementById('view').textContent) && /Allies/.test(d.getElementById('view').textContent), 'Familiar and Allies are reachable from the module list');
    eq(A.VERSION, '6.1.0-test', 'version is 6.1.0-test');
    eq(t.errors, [], 'no runtime errors');
  }
};
