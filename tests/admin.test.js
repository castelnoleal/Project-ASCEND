/* ASCEND Admin tests: the admin app (admin/index.html) makes and locks its key, saves the game key, publishes its
   admin ID, sends, targets and retracts announcements and hides players from the board, all against a simulated
   GitHub. The player app then reads the news, checks the admin's signature, shows it on Home and on the News screen,
   and raises a phone notification once. Forged news and forged board changes are ignored. The real GitHub API,
   phones and push notifications in the background are not covered. */
const fs = require('fs'), path = require('path');
const { JSDOM } = require('jsdom');
module.exports = async ({ boot, onboard, goto, ok, eq, section, rec }) => {
  const ADMIN_HTML = fs.readFileSync(path.join(__dirname, '..', 'admin', 'index.html'), 'utf8');
  const { build: buildBoard } = require('../tools/board.js');
  const at = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();
  const wait = (ms = 30) => new Promise(r => setTimeout(r, ms));
  const DR = 'castelnoleal/ASCEND-Online', KEY = 'github_pat_' + 'Q'.repeat(60);
  const G = { files: {}, sha: 0, index: null };
  const res = (status, data) => ({ status, ok: status >= 200 && status < 300, headers: { get: () => null },
    json: async () => JSON.parse(typeof data === 'string' ? data : JSON.stringify(data === undefined ? {} : data)), text: async () => (typeof data === 'string' ? data : JSON.stringify(data)) });
  const b64 = t => Buffer.from(t, 'utf8').toString('base64'), unb64 = s => Buffer.from(s, 'base64').toString('utf8');
  const calls = { raw: 0 };
  const fakeFetch = async (url, opt = {}) => {
    const u = new URL(url), m = (opt.method || 'GET').toUpperCase(), h = opt.headers || {};
    if (u.host === 'raw.githubusercontent.com') {
      calls.raw++;
      if (u.pathname === '/castelnoleal/project-ascend/data/players.json') return G.index ? res(200, G.index) : res(404);
      const pre = `/${DR}/main/`; if (!u.pathname.startsWith(pre)) return res(404);
      const f = G.files[decodeURIComponent(u.pathname.slice(pre.length))]; return f ? res(200, f.text) : res(404);
    }
    if (h.Authorization !== 'Bearer ' + KEY) return res(401, { message: 'Bad credentials' });
    const pre = `/repos/${DR}`;
    if (u.pathname === pre) return res(200, { private: false });
    if (!u.pathname.startsWith(pre + '/contents/')) return res(404);
    const p = decodeURIComponent(u.pathname.slice((pre + '/contents/').length)), f = G.files[p];
    if (m === 'GET') return f ? res(200, { sha: f.sha, content: b64(f.text) }) : res(404);
    if (m === 'PUT') {
      const body = JSON.parse(opt.body); if (f && body.sha !== f.sha) return res(409); if (!f && body.sha) return res(422);
      G.files[p] = { text: unb64(body.content), sha: 's' + (++G.sha) }; return res(f ? 200 : 201, {});
    }
    return res(404);
  };
  const adminBoot = (storage = {}) => {
    const errors = [];
    const dom = new JSDOM(ADMIN_HTML, { url: 'http://localhost/admin/index.html', runScripts: 'dangerously', pretendToBeVisual: true,
      beforeParse(w) {
        for (const [k, v] of Object.entries(storage)) w.localStorage.setItem(k, v);
        w.ADMIN_NO_BOOT = true; w.fetch = fakeFetch; w.confirm = () => true;
        if (!w.TextEncoder) { w.TextEncoder = TextEncoder; w.TextDecoder = TextDecoder; }
        if (w.crypto && !w.crypto.subtle) Object.defineProperty(w.crypto, 'subtle', { value: require('crypto').webcrypto.subtle });
        w.addEventListener('error', e => errors.push(e.message));
      }, virtualConsole: new (require('jsdom').VirtualConsole)().on('jsdomError', e => errors.push(e.message)) });
    return { w: dom.window, AD: dom.window.ADMIN, d: dom.window.document, errors };
  };
  const rebuild = async (extra = {}) => {
    const files = Object.keys(G.files).filter(k => /^p\/.+\.json$/.test(k)).map(k => ({ name: k.slice(2), text: G.files[k].text }));
    G.index = await buildBoard(Object.assign({ files, prev: G.index || {}, now: at(16, 9), adminDoc: G.files['admin/admin.json'] && G.files['admin/admin.json'].text, modDoc: G.files['admin/mod.json'] && G.files['admin/mod.json'].text }, extra));
    return G.index;
  };
  const errOf = async fn => { try { await fn(); return null; } catch (e) { return e; } };
  const player = name => { const t = boot({}, at(16, 9)); onboard(t, { name }); t.w.fetch = fakeFetch; return t; };

  section('Admin · admin key, game key and admin ID');
  const a = adminBoot(), AD = a.AD;
  {
    const cfgApp = boot({}, at(16, 9)).A.ONLINE.github;
    eq([AD.config().repo, AD.config().dataRepo, AD.config().scramble], [cfgApp.repo, cfgApp.dataRepo, cfgApp.scramble], 'the admin app uses the same repositories and key scramble as the game');
    AD.render(); ok(/Create your admin key/.test(a.d.body.textContent), 'a new admin is asked to create an admin key first');
    let e = await errOf(() => AD.create('short')); ok(e && /10 characters/.test(e.message), 'a short passphrase is refused');
    const uid = await AD.create('correct horse battery'); ok(AD.UID.test(uid), 'the admin key is made, with its admin ID');
    const box = JSON.parse(a.w.localStorage.getItem(AD.STORE)); ok(box.ct && box.salt && box.iv && !('d' in box) && !/"d"/.test(a.w.localStorage.getItem(AD.STORE)), 'the private key is stored only encrypted with the passphrase');
    AD.lock(); e = await errOf(() => AD.unlock('wrong passphrase here')); ok(e && /passphrase/.test(e.message), 'a wrong passphrase does not open it');
    eq(await AD.unlock('correct horse battery'), uid, 'the right passphrase unlocks it');
    const bk = AD.backup(); ok(!/"d"/.test(bk) && /ascend-admin-key/.test(bk), 'the backup is encrypted too');
    const a2 = adminBoot(); eq(await a2.AD.restore(bk, 'correct horse battery'), uid, 'a backup restores the same admin on another browser');
    e = await errOf(() => adminBoot().AD.restore(bk, 'nope nope nope')); ok(e, 'a backup needs its passphrase');
    e = await errOf(() => AD.publishId()); ok(e && /game key/.test(e.message), 'nothing is written before the game key is saved');
    e = await errOf(() => AD.saveGameKey('ghp_' + 'x'.repeat(36))); ok(e && /fine-grained/.test(e.message), 'a classic key is refused');
    ok(await AD.saveGameKey(KEY), 'the game key can be saved from the admin app');
    ok(G.files['key.json'] && !G.files['key.json'].text.includes('github_pat_'), 'it is stored scrambled, the same way as from the game');
    const a3 = adminBoot(); ok(await a3.AD.loadGameKey() && a3.AD.state.gameKey === KEY, 'another admin browser reads the game key back');
    await AD.publishId(); ok(G.files['admin/admin.json'], 'the admin ID is published');
    let ix = await rebuild(); eq(ix.admin, uid, 'the board names the first admin it sees');
    await AD.refresh(); eq(AD.trust(), 'trusted', 'the admin app shows that players trust this key');
    AD.render(); ok(/New announcement/.test(a.d.body.textContent) && /Sent/.test(a.d.body.textContent), 'after unlocking, the admin can write an announcement');
    // someone with the game key tries to take over as admin
    const bad = adminBoot(); bad.AD.state.gameKey = KEY; const badUid = await bad.AD.create('mallory passphrase'); await bad.AD.publishId();
    ix = await rebuild(); eq(ix.admin, uid, 'once named, the admin stays, even if someone else overwrites admin.json');
    ix = await buildBoard({ files: [], prev: ix, adminId: badUid, now: at(16, 9) }); eq(ix.admin, badUid, "the owner's ASCEND_ADMIN_ID setting always decides");
    ix = await buildBoard({ files: [], prev: {}, adminId: 'not-an-id', adminDoc: G.files['admin/admin.json'].text, now: at(16, 9) }); eq(ix.admin, badUid, 'an invalid setting is ignored');
    G.index.admin = uid; await AD.publishId();
    const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8'); ok(/pathname\.includes\('\/admin\/'\)\) return/.test(sw), 'the offline cache never serves the game in place of the admin page');
    const pages = fs.readFileSync(path.join(__dirname, '..', '.github', 'workflows', 'pages.yml'), 'utf8'); ok(/cp -r [^\n]*admin site\//.test(pages), 'the admin page is published with the game');
    eq(a.errors, [], 'no errors in the admin app');
  }

  section('Admin · announcements reach players, signed and checked');
  {
    const p1 = player('Rin'), P = p1.A, p2 = player('Kai'), K = p2.A; await wait();
    G.index = { v: 2, admin: AD.state.unlocked.uid, players: [] };
    eq((await P.news.refresh(true)).length, 0, 'with nothing sent, there is no news');
    let e = await errOf(() => AD.send({ title: '', body: 'x' })); ok(e && /title/.test(e.message), 'an announcement needs a title');
    e = await errOf(() => AD.send({ title: 'Hi', body: 'x', link: 'javascript:alert(1)' })); ok(e && /https/.test(e.message), 'only https links are allowed');
    e = await errOf(() => AD.send({ title: 'Hi', until: '2020-01-01' })); ok(e && /passed/.test(e.message), 'an end date in the past is refused');
    const it = await AD.send({ kind: 'event', title: 'Double EXP weekend', body: 'Rituals give double EXP this weekend.', priority: 'high', notify: true, audience: 'all' });
    ok(G.files['admin/news.json'] && !G.files['admin/news.json'].text.includes('github_pat_'), 'the announcement is written as a signed file');
    // notifications: the phone allowed them
    P.state.settings.notify.on = true; P.notify.permission = () => 'granted'; const shown = []; P.notify.show = n => { shown.push(n); };
    const items = await P.news.refresh(true);
    eq(items.map(x => x.title), ['Double EXP weekend'], 'the player app reads and verifies the announcement');
    eq(shown.map(n => n.title), ['Double EXP weekend'], 'it raises one phone notification');
    await P.news.refresh(true); eq(shown.length, 1, 'checking again does not notify twice');
    goto(p1, 'home'); const line = p1.w.document.querySelector('#view .sys.news');
    ok(line && /Double EXP weekend/.test(line.textContent) && /EVENT/.test(line.textContent), 'Home shows one line for the new announcement');
    goto(p1, 'modules'); ok(/News/.test(p1.w.document.getElementById('view').textContent), 'News is listed in Modules');
    goto(p1, 'news'); ok(/Rituals give double EXP this weekend/.test(p1.w.document.getElementById('view').textContent), 'the News screen shows the full message');
    await wait(); eq(P.news.unread().length, 0, 'opening News marks it read');
    goto(p1, 'home'); ok(!p1.w.document.querySelector('#view .sys.news'), 'read news leaves Home');
    ok(!/news|Double EXP/.test(JSON.stringify(P.state.online.outbox || [])), 'reading news sends nothing about the player');
    // forged news with the shared game key but another signing key
    const bad = adminBoot(); bad.AD.state.gameKey = KEY; await bad.AD.create('forger passphrase 1');
    await bad.AD.replaceNews(); await bad.AD.send({ title: 'Free gems, enter your bank PIN', body: 'x', audience: 'all' });
    const after = await P.news.refresh(true);
    ok(!after.some(x => /Free gems/.test(x.title)) && /signature/.test(P.news.error), 'news signed by anyone else is ignored');
    e = await errOf(() => AD.send({ title: 'Back', audience: 'all' })); ok(e && e.code === 'foreign', 'the admin is told when the news file was replaced by another key');
    await AD.replaceNews(); await AD.send({ title: 'Maintenance tonight', body: 'Online play pauses at 10 PM.', kind: 'maintenance', audience: 'all', notify: false });
    eq((await K.news.refresh(true)).map(x => x.title), ['Maintenance tonight'], 'the admin restores the news with their own key');
    // targeted news
    await K.net.ensureKey(); K.E.ensurePid(); const kpid = K.state.online.pid, kuid = K.state.online.uid;
    G.index.players = [{ uid: kuid, pid: kpid, name: 'Kai', level: 3, rank: 'E', board: true, updatedAt: '' }];
    e = await errOf(() => AD.send({ title: 'For you', audience: 'some', pids: 'ASC-0000-0000' })); ok(e && /Not found/.test(e.message), 'an unknown ASC-ID is reported, and nothing is sent');
    await AD.send({ title: 'Thanks for testing, Kai', body: 'A small gift.', audience: 'some', pids: kpid.toLowerCase() });
    ok((await K.news.refresh(true)).some(x => x.personal && /Kai/.test(x.title)), 'a targeted announcement reaches that player');
    ok(!(await P.news.refresh(true)).some(x => /Kai/.test(x.title)), 'and no one else');
    goto(p2, 'news'); ok(/For you/.test(p2.w.document.getElementById('view').textContent), 'it is marked as for them');
    // retract and expiry
    await AD.refresh(); const tgt = AD.state.news.find(x => /Kai/.test(x.title)); await AD.retract(tgt.id);
    ok(!(await K.news.refresh(true)).some(x => /Kai/.test(x.title)), 'a retracted announcement disappears');
    eq(P.news.clean({ id: 'abcd1', title: 'Old', body: '', at: '2026-12-01T00:00:00Z', until: '2026-12-02T00:00:00Z' }), null, 'expired news is not shown');
    eq(P.news.clean({ id: 'abcd2', title: 'x'.repeat(81), body: '', at: '2026-12-01T00:00:00Z' }), null, 'oversized news is not shown');
    ok(P.news.clean({ id: 'abcd3', title: 'Ok', body: '', at: '2026-12-01T00:00:00Z', link: 'http://plain.example' }).link === '', 'a non-https link is dropped');
    // turning news off
    P.act.newsOn(false); const n0 = calls.raw; await P.news.refresh(true); eq(calls.raw, n0, 'with news off, the app does not check');
    P.act.newsOn(true); await wait();
    // no admin named yet: nothing is trusted
    const keep = G.index.admin; G.index.admin = null; const p3 = player('Nova'); await wait(); eq((await p3.A.news.refresh(true)).length, 0, 'until the board names an admin, no news is trusted'); G.index.admin = keep;
    eq(p1.errors.concat(p2.errors, p3.errors), [], 'no runtime errors in the player app');
  }

  section('Admin · hiding players from the board');
  {
    const t = player('Ryo'), R = t.A; t.w.ASCEND_ONLINE = Object.assign({}, R.ONLINE.github, { profileGap: 0 }); R.state.online.enabled = true;
    let k = 0; while (R.E.levelInfo().level < 6 && k++ < 50) R.E.grant({ key: 'lv' + k, src: 'achievement', exp: 400, capped: false });
    eq(await R.net.start(), 'online', 'a player joins online play'); const ruid = R.state.online.uid;
    R.state.online.board = true; await R.net.adapter.putProfile(ruid, R.E.publicProfile()); await wait(80);
    let ix = await rebuild(); const row = ix.players.find(p => p.uid === ruid); ok(row, 'they appear in the index');
    await AD.hide(ruid, true); ok(G.files['admin/mod.json'], 'the admin hides them');
    ix = await rebuild(); ok(ix.players.find(p => p.uid === ruid).board === false, 'the board stops listing them');
    await AD.hide(ruid, false); ix = await rebuild(); ok(!ix.players.find(p => p.uid === ruid).hidden, 'and can show them again');
    const bad = adminBoot(); bad.AD.state.gameKey = KEY; await bad.AD.create('forger passphrase 2'); await bad.AD.hide(ruid, true);
    ix = await rebuild(); ok(!ix.players.find(p => p.uid === ruid).hidden, 'a hide list signed by anyone else is ignored');
    await AD.refresh(); AD.state.tab = 'players'; AD.render(); ok(/Ryo/.test(a.d.body.textContent), 'the admin sees players with public fields only');
    ok(!/transactions|balance|journal/.test((a.d.getElementById('app') || a.d.body).innerHTML), 'no money or journal data reaches the admin');
    eq(t.errors.concat(a.errors), [], 'no runtime errors');
  }
};
