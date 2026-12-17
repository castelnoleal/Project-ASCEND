/* ASCEND v5.1 tests: no narrator voice, records that missions need, the Look & theme settings, the redrawn speaking
   shadows and Sins, text that wraps instead of being cut, no AI marks, and the admin page's Look tab.
   Layout on a real phone, colours on screen and the look of the art are not covered by these tests. */
const fs = require('fs'), path = require('path');
const { JSDOM } = require('jsdom');
module.exports = async ({ boot, onboard, click, goto, ok, eq, section, rec }) => {
  const at = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();
  const fresh = () => { const t = boot({}, at(17, 10)); onboard(t); return t; };

  section('v5.1 · The narrator is gone');
  {
    const t = boot({}, at(17, 10)); const { A, w } = t;
    let spoken = 0; w.speechSynthesis = { speak: () => spoken++, cancel() {}, getVoices: () => [] };
    eq(A.sound.canSpeak ? A.sound.canSpeak() : false, false, 'the app never speaks');
    await A.sound.say('Nobody is waiting', 'shadow', true); eq(spoken, 0, 'story lines are shown, not spoken');
    ok(w.document.querySelector('.st-lines'), 'the prologue still shows its lines as text');
    click(w, '#stSkip'); onboard(t); goto(t, '#settings');
    ok(!/voice/i.test(w.document.getElementById('view').textContent), 'no voice settings');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v5.1 · Missions need a real record');
  {
    const t = fresh(); const { A, w } = t, E = A.E, s = A.state;
    const sub = s.subs.find(x => x.status !== 'suggested' && x.tasks.length), step = sub.tasks[0];
    A.act.task(sub.id, step.id);
    ok(!step.done, 'tapping a step does not finish it');
    ok(w.document.getElementById('rcSave'), 'it opens the record sheet instead');
    ok(/completes only with this record/.test(w.document.getElementById('sheetRoot').textContent), 'the sheet says why');
    w.document.getElementById('rcSave').click();
    ok(!step.done, 'an empty record is refused');
    rec(A, step, 'step'); A.act.task(sub.id, step.id); ok(step.done, 'with its record, the step completes');
    ok(s.records.some(r => r.ref === step.id), 'the record is kept in Records');
    const ch = s.challenges.find(c => c.status === 'active');
    if (ch) {
      const r0 = E.completeChallenge(ch.id); eq(r0.reason, 'record', 'a challenge refuses to complete without its record');
      eq(r0.granted, 0, 'and gives no EXP');
    }
    const m = s.mains[0]; eq(E.completeMain(m.id).reason !== undefined, true, 'a main mission cannot be cleared by a tap');
    goto(t, '#records'); ok(/Records/.test(w.document.getElementById('top').textContent), 'the Records screen opens');
    goto(t, '#mission/' + sub.mainId); ok(w.document.querySelector('.rec-need') || w.document.querySelector('.item.done'), 'steps show what record they need');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v5.1 · Each kind of record checks its entry');
  {
    const t = fresh(); const { A } = t, E = A.E;
    const mk = (title, cat = 'mind') => { const it = { id: 'x' + Math.random().toString(36).slice(2), title, createdAt: A.iso(), done: false }; it.rec = E.inferRec(title, null, cat); return it; };
    const list = mk('List 5 people you want to be closer to'); eq(list.rec.k, 'list', 'a list step asks for a list'); eq(list.rec.n, 5, 'with the number in its title');
    ok(!E.saveRecord(list, 'step', { items: ['A', 'B'] }).ok, 'two names do not count as five');
    ok(!E.saveRecord(list, 'step', { items: ['A', 'A', 'A', 'A', 'A'] }).ok, 'the same name five times does not count');
    ok(E.saveRecord(list, 'step', { items: ['A', 'B', 'C', 'D', 'E'] }).ok, 'five different names do');
    const plan = mk('Plan time with one'); eq(plan.rec.k, 'plan', 'a plan step asks for a plan with a date');
    ok(!E.saveRecord(plan, 'step', { what: 'Coffee', when: A.addDays(A.today(), -2) }).ok, 'a date in the past is refused');
    const n0 = A.state.tasks.length; ok(E.saveRecord(plan, 'step', { what: 'Coffee with Sam', when: A.addDays(A.today(), 2) }).ok, 'a date ahead is accepted');
    eq(A.state.tasks.length, n0 + 1, 'and the plan goes into Tasks');
    const note = mk('Visit a place you have never been'); ok(!E.saveRecord(note, 'step', { text: 'done' }).ok, 'a one-word note is refused');
    const wk = mk('Walk 20 minutes a day for a week', 'fitness'); eq(wk.rec.days, 7, 'a week of days needs 7 days of records');
    E.saveRecord(wk, 'step', { minutes: 20, what: 'Walk' }); ok(!E.recState(wk, 'step').ready, 'one day of seven is not enough');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v5.1 · Look & theme');
  {
    const t = fresh(); const { A, w } = t, d = w.document, html = d.documentElement;
    goto(t, '#settings'); ok(/Look & theme/.test(d.getElementById('view').textContent), 'Settings opens with Look & theme');
    goto(t, '#theme'); ok(d.querySelectorAll('.th-card').length >= 6, 'six ready themes to pick from');
    ok(d.getElementById('thAccent'), 'a colour picker for your own accent');
    A.act.themePreset('ember'); eq(A.state.settings.theme.preset, 'ember', 'picking a theme saves it');
    ok(html.classList.contains('pn-solid') && html.classList.contains('cn-sharp'), 'its panels and corners apply');
    { const css = d.querySelector('style').textContent; ok(!/--blue:#4fc3ff/i.test(css) && /--blue:#ff[89a]/i.test(css), 'the accent colour reaches the whole stylesheet'); }
    A.act.theme('accent', '#12ab34'); eq(A.state.settings.theme.preset, 'custom', 'changing one part makes it your own theme');
    eq(A.state.settings.theme.accent, '#12ab34', 'with your accent');
    A.act.theme('accent', 'javascript:alert(1)'); eq(A.state.settings.theme.accent, '#12ab34', 'a bad colour is ignored');
    ['font', 'corners', 'panel', 'density', 'bg'].forEach(k => { const v = { font: 'mono', corners: 'round', panel: 'glass', density: 'compact', bg: 'grid' }[k]; A.act.theme(k, v); eq(A.state.settings.theme[k], v, 'you can set ' + k); });
    ok(html.classList.contains('d-compact') && html.classList.contains('bg-grid') && html.classList.contains('f-mono'), 'density, background and font apply');
    const saved = t.dump()['ascend.data.v2']; ok(/"accent":"#12ab34"/.test(saved), 'the theme is saved on the device');
    const t2 = boot({ 'ascend.data.v2': saved }, at(17, 11)); ok(t2.w.document.documentElement.classList.contains('pn-glass'), 'it comes back after a restart');
    A.act.themeReset(); eq(A.state.settings.theme.preset, 'system', 'Reset goes back to System');
    eq(t.errors.concat(t2.errors), [], 'no runtime errors');
  }

  section('v5.1 · The speaking shadows and the Sins are redrawn');
  {
    const t = boot({}, at(17, 10)); const { A, w } = t, d = w.document, U = A.ui;
    const figs = d.querySelectorAll('.st-fig');
    eq(figs.length, 5, 'five speaking shadows in the prologue');
    ok([...figs].every(f => f.querySelectorAll('.eye').length === 2 && f.querySelector('.mouth')), 'each has two eyes and a mouth that move when it talks');
    ok([...figs].every(f => f.querySelector('.sh-smoke') && f.querySelector('clipPath')), 'each has a smoky hem and drawn anime eyes');
    const shapes = new Set([...figs].map(f => f.querySelector('svg').innerHTML.replace(/id="[^"]+"|url\(#[^)]+\)/g, '')));
    eq(shapes.size, 5, 'no two shadows are the same drawing');
    const SINS = ['sloth', 'gluttony', 'greed', 'envy', 'wrath', 'lust', 'pride'];
    const arts = SINS.map(k => U.sinPortrait(k, {}));
    ok(arts.every(a => /sin-portrait/.test(a) && /clipPath/.test(a)), 'every Sin is a drawn character with anime eyes');
    eq(new Set(arts.map(a => a.replace(/id="[^"]+"|url\(#[^)]+\)/g, ''))).size, 7, 'each Sin looks different');
    const box = d.createElement('div'); box.innerHTML = arts.join(''); eq(box.querySelectorAll('svg').length, 7, 'the drawings are valid SVG');
    ok(/sin-portrait/.test(U.creature('crown', 'pride', { boss: true })), 'Sin bosses use the new portraits');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v5.1 · Text wraps inside its panel');
  {
    const t = fresh(); const { A, w } = t, css = w.document.querySelector('style').textContent;
    const last = css.slice(css.indexOf('v5.1 · one design system'));
    ok(/\.item \.t,[^{]*\{white-space:normal;overflow:visible/.test(last), 'list titles wrap instead of being cut');
    ok(/\.btn\{white-space:normal/.test(last), 'button labels wrap');
    ok(/\.top-title\{white-space:normal/.test(last), 'long screen titles get a second line');
    ok(/\.sin-name\{font-size:clamp/.test(last) && /\.st-quote\{font-size:clamp/.test(last), 'big titles shrink on narrow phones');
    ok(/\.st-lines:before/.test(last), 'prologue lines sit on a dark band so they can be read over the figures');
    eq(w.document.querySelectorAll('#amb i').length, 0, 'no drifting dots over the panels');
    const long = 'Reconnect with the people who matter most to me this month and every month after that';
    const sub = A.state.subs.find(x => x.status !== 'suggested'); sub.title = long; A.save();
    goto(t, '#mission/' + sub.mainId); ok(w.document.getElementById('view').textContent.includes(long), 'a long title is shown whole');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v5.1 · Admin page has the same Look');
  {
    const html = fs.readFileSync(path.join(__dirname, '..', 'admin', 'index.html'), 'utf8');
    const game = JSON.stringify({ settings: { theme: { preset: 'jade', accent: '#3ee0a6', base: 'forest', font: 'mono', corners: 'cut', panel: 'outline' } } });
    const errors = [];
    const dom = new JSDOM(html, { url: 'http://localhost/admin/index.html', runScripts: 'dangerously', pretendToBeVisual: true,
      beforeParse(w) { w.localStorage.setItem('ascend.data.v2', game); w.ADMIN_NO_BOOT = true; w.fetch = async () => ({ ok: false, status: 404, json: async () => ({}), text: async () => '' }); w.addEventListener('error', e => errors.push(e.message)); },
      virtualConsole: new (require('jsdom').VirtualConsole)().on('jsdomError', e => errors.push(e.message)) });
    const w = dom.window, AD = w.ADMIN, r = w.document.documentElement;
    AD.render();
    eq(r.style.getPropertyValue('--blue'), '#3ee0a6', "the admin page starts from the game's theme on this device");
    ok(r.classList.contains('pn-outline') && r.classList.contains('cn-cut'), 'with the same panels and corners');
    AD.ui.tab('look'); AD.state.lookOpen = 1; AD.render();
    ok(/Look/.test(w.document.getElementById('app').textContent) && w.document.getElementById('thAccent'), 'a Look section with your own accent');
    AD.theme.preset('crimson'); eq(r.style.getPropertyValue('--blue'), '#ff4f6d', 'picking a theme applies it');
    ok(/crimson/.test(w.localStorage.getItem('ascend.admin.theme')), 'and it is saved for the admin page');
    AD.theme.set({ accent: 'red;}' }); eq(AD.state.theme.accent, '#ff4f6d', 'a bad colour is ignored');
    ok(!/\bAI\b/.test(w.document.getElementById('app').textContent), 'no AI wording on the admin page');
    eq(errors, [], 'no runtime errors');
  }
};
