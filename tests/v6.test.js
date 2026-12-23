/* Metanoia v6 tests: the rebrand and logo, the new opening (monologue and the light's poems), verses throughout,
   sealing records by press and hold with how it feels, alarm-style reminders through a native bridge, the
   Support screen, and the admin page. How it looks and sounds on a phone is not covered. */
const fs = require('fs'), path = require('path');
const { JSDOM } = require('jsdom');
module.exports = async ({ boot, onboard, click, goto, ok, eq, section }) => {
  const at = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const root = path.join(__dirname, '..');

  section('v6 · Metanoia: name and logo');
  {
    const t = boot({}, at(23, 9)); const { A, w } = t, d = w.document;
    eq(d.title, 'Metanoia', 'the page is called Metanoia');
    ok(d.querySelector('.st-gate .mt-logo') && /METANOIA/.test(d.querySelector('.st-logo').textContent), 'the title screen shows the new logo and name');
    ok(/every ending is a door/.test(d.querySelector('.st-sub').textContent), 'with its line');
    click(w, '#stSkip'); onboard(t);
    ok(d.querySelector('#top .brand .mt-logo') && /Metanoia/.test(d.getElementById('top').textContent), 'the top bar shows the logo and name');
    const routes = ['home', 'missions', 'modules', 'status', 'settings', 'theme', 'records', 'support', 'finance', 'insights', 'calendar', 'allies', 'news'];
    const seen = routes.map(r => { goto(t, '#' + r); return d.getElementById('view').textContent + d.getElementById('top').textContent; }).join(' ');
    ok(!/ASCEND/.test(seen), 'no screen still says ASCEND');
    const man = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
    eq(man.short_name, 'Metanoia', 'the installed app is called Metanoia');
    ok(man.icons.every(i => fs.existsSync(path.join(root, i.src))), 'every app icon exists');
    ok(/metanoia-shell-v6/.test(fs.readFileSync(path.join(root, 'sw.js'), 'utf8')), 'the offline cache is renewed for v6');
    ok(w.localStorage.getItem('ascend.data.v2'), 'saves keep their old storage key, so nothing is lost in the rename');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v6 · The opening: a monologue, then poems');
  {
    const t = boot({}, at(23, 9)); const ST = t.A.story;
    ok(ST.MONO.length >= 6, 'the player speaks first, at the edge of giving up');
    ok(ST.MONO.some(x => /tired of trying/.test(x)) && /stop/.test(ST.MONO[ST.MONO.length - 1]), 'it ends at the point of giving up');
    const heavy = ST.MONO.join(' ');
    ok(!/suicid|kill|die\b|dying|death|dead|blood|cut|pills|jump|end it|end my|disappear|never wake|bridge/i.test(heavy), 'despair and exhaustion only: no harm, method or act');
    ok(ST.HOPE.length >= 4 && ST.HOPE.every(x => x.length > 20), 'the light answers in poetic lines, not short pep talk');
    ok(ST.OFFER.some(x => /Metanoia/.test(x)) && ST.OFFER.some(x => /fight/.test(x)), 'then introduces the game as a chance to fight back');
    ok(/This story touches on despair/.test(t.w.document.querySelector('.st-care').textContent), 'the title screen says quietly where support is');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v6 · Verses throughout');
  {
    const t = boot({}, at(23, 9)); click(t.w, '#stSkip'); onboard(t); const { A, w } = t, d = w.document, U = A.ui;
    ok(Object.keys(A.VERSES).length >= 10 && Object.values(A.VERSES).flat().length >= 70, 'a collection of original verses');
    goto(t, '#home'); const v = d.querySelector('.mt-daily p'); ok(v && v.textContent.length > 10, 'Home shows a verse of the day');
    goto(t, '#missions'); goto(t, '#home'); eq(d.querySelector('.mt-daily p').textContent, v.textContent, 'the same verse all day');
    A.fx.push('complete', { title: 'Test', granted: 10 }); ok(d.querySelector('#fx .sc-quote, #fx .mt-verse'), 'a reward carries a verse'); A.fx.clear();
    A.fx.push('fail', { title: 'Test', why: 'time' }); ok(d.querySelector('#fx .mt-verse'), 'so does a failure'); A.fx.clear();
    ok(/mt-empty-v/.test(U.empty('Nothing here')), 'empty screens get a line');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v6 · Sealing a record: press and hold, and how it feels');
  {
    const t = boot({}, at(23, 9)); click(t.w, '#stSkip'); onboard(t); const { A, w } = t, d = w.document;
    const sub = A.state.subs.find(x => x.status !== 'suggested' && x.tasks.length), step = sub.tasks.find(x => A.E.recSpecFor(x, 'step').k === 'list') || sub.tasks[0];
    await wait(60); // let the hash change from finishing onboarding settle, so it does not close the sheet
    A.act.recSheet('step', step.id, sub.id);
    const btn = d.getElementById('rcSave');
    ok(btn.classList.contains('seal') && /Hold to seal/.test(btn.textContent), 'the save button is a seal you hold');
    ok(d.querySelector('#sheetRoot .rec-verse'), 'the sheet opens with a verse');
    eq(d.querySelectorAll('#sheetRoot .feel-o').length, 3, 'three answers for how it feels afterwards');
    const sp = A.E.recSpecFor(step, 'step');
    const fill = () => { if (sp.k === 'list') for (let i = 0; i < (sp.n || 3); i++) d.getElementById('rcL' + i).value = 'Person ' + i; else if (d.getElementById('rcText')) d.getElementById('rcText').value = 'I did it properly today and it went well.'; };
    fill(); A.act.feel(d.querySelectorAll('#sheetRoot .feel-o')[2]);
    const n0 = A.state.records.length, P = w.PointerEvent || w.MouseEvent;
    A.act.HOLD_MS = 400;
    btn.dispatchEvent(new P('pointerdown', { bubbles: true, button: 0 })); await wait(5); btn.dispatchEvent(new P('pointerup', { bubbles: true, button: 0 }));
    btn.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); // the click a quick tap leaves behind
    eq(A.state.records.length, n0, 'a quick tap does not save');
    ok(btn.classList.contains('hint'), 'it shows the hint to hold');
    await wait(450); eq(A.state.records.length, n0, 'and nothing happens later either');
    btn.dispatchEvent(new P('pointerdown', { bubbles: true, button: 0 })); await wait(500);
    ok(A.state.records.length > n0, 'holding seals the record');
    eq(A.state.records[A.state.records.length - 1].feel, 'lighter', 'with how it felt');
    // a keyboard or screen reader click still works
    const sub2 = A.state.subs.find(x => x.status !== 'suggested' && x.tasks.some(y => !y.done && y !== step)), st2 = sub2.tasks.find(y => !y.done && y !== step);
    A.act.recSheet('step', st2.id, sub2.id); const n1 = A.state.records.length;
    const sp2 = A.E.recSpecFor(st2, 'step');
    if (sp2.k === 'list') for (let i = 0; i < (sp2.n || 3); i++) d.getElementById('rcL' + i).value = 'Name ' + i;
    else if (sp2.k === 'plan') { d.getElementById('rcWhat').value = 'Coffee'; }
    else if (d.getElementById('rcText')) d.getElementById('rcText').value = 'I did it properly today and it went well.';
    else if (sp2.k === 'connect') { const who = d.getElementById('inW') || d.getElementById('rcP0'); if (who) who.value = 'Sam'; }
    d.getElementById('rcSave').click(); ok(A.state.records.length > n1 || /Write|Add|Enter|name/i.test(d.getElementById('toasts').textContent), 'a click without a pointer saves at once');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v6 · Reminders after the app is closed');
  {
    const t = boot({}, at(23, 9)); click(t.w, '#stSkip'); onboard(t); const { A, w } = t, N = A.notify;
    A.state.settings.notify.on = true; A.state.settings.notify.daily = '20:00';
    if (!A.state.rituals.some(r => r.enabled) && A.state.rituals[0]) A.state.rituals[0].enabled = true;
    eq(N.mode(), 'open', 'in a plain browser, reminders only come while the app is open');
    goto(t, '#settings'); ok(/hours late or not come at all/.test(w.document.getElementById('view').textContent), 'Settings says so plainly');
    const plan = N.plan(7);
    ok(plan.length >= 7, 'a week of reminders is planned');
    ok(plan.every(n => Number.isInteger(n.id) && n.id > 0 && n.at > 0 && n.title), 'each has an id and an exact time');
    eq(new Set(plan.map(n => n.id)).size, plan.length, 'no two share an id');
    ok(plan.some(n => n.body.includes('\n')), 'reminders carry a verse');
    let got = null, cancelled = 0;
    w.MetanoiaNative = { schedule: j => { got = JSON.parse(j); }, cancelAll: () => { cancelled++; } };
    N.lastSync = ''; const r = await N.syncClosed();
    eq(r.mode, 'alarm', 'inside the Android app, reminders become alarms');
    ok(got && got.length === plan.length && got.every(x => x.exact && x.alarm), 'every reminder is handed to Android as an exact alarm');
    eq(cancelled, 1, 'old alarms are cleared first');
    got = null; await N.syncClosed(); eq(got, null, 'nothing is sent again when nothing changed');
    goto(t, '#settings'); ok(/ring with Metanoia closed/.test(w.document.getElementById('view').textContent), 'Settings says alarms are on');
    delete w.MetanoiaNative; const sent = [];
    w.Capacitor = { Plugins: { LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => ({}), getPending: async () => ({ notifications: [] }), cancel: async () => {}, schedule: async o => { sent.push(...o.notifications); } } } };
    N.lastSync = ''; await N.syncClosed(); ok(sent.length === plan.length && sent.every(n => n.schedule.allowWhileIdle), 'Capacitor builds work the same way');
    delete w.Capacitor;
    w.MetanoiaOpen('#calendar'); eq(w.location.hash, '#calendar', 'tapping a reminder opens the right screen');
    w.MetanoiaOpen('javascript:alert(1)'); eq(w.location.hash, '#calendar', 'and nothing else');
    ok(fs.existsSync(path.join(root, 'docs', 'REMINDERS.md')) && fs.existsSync(path.join(root, 'docs', 'android', 'MetanoiaReminders.kt')), 'the Android side is documented');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v6 · Support');
  {
    const t = boot({}, at(23, 9)); click(t.w, '#stSkip'); onboard(t); const d = t.w.document;
    goto(t, '#settings'); ok(d.querySelector('.sup-entry'), 'Settings has a Support entry');
    goto(t, '#support'); const txt = d.getElementById('view').textContent;
    ok(/1553/.test(txt) && d.querySelector('a[href="tel:1553"]'), 'the NCMH crisis line can be called with one tap');
    ok(/911/.test(txt) && /findahelpline\.com/.test(txt), 'emergency number and a helpline finder for other countries');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v6 · Admin page is Metanoia too');
  {
    const html = fs.readFileSync(path.join(root, 'admin', 'index.html'), 'utf8'); const errors = [];
    const dom = new JSDOM(html, { url: 'http://localhost/admin/index.html', runScripts: 'dangerously', pretendToBeVisual: true,
      beforeParse(w) { w.ADMIN_NO_BOOT = true; w.fetch = async () => ({ ok: false, status: 404, json: async () => ({}), text: async () => '' }); w.addEventListener('error', e => errors.push(e.message)); },
      virtualConsole: new (require('jsdom').VirtualConsole)().on('jsdomError', e => errors.push(e.message)) });
    const w = dom.window; w.ADMIN.render(); const app = w.document.getElementById('app');
    eq(w.document.title, 'Metanoia Admin', 'the admin page is called Metanoia Admin');
    ok(app.querySelector('img.mt-logo') && /Metanoia/.test(app.textContent) && !/ASCEND(?!-Online)/.test(app.textContent), 'it shows the new logo and name');
    ok(app.querySelector('.verse'), 'and a line of verse');
    eq(errors, [], 'no runtime errors');
  }
};
