/* Takes Play Store screenshots of the real app in a phone-sized Chrome (360 x 640 at 3x = 1080 x 1920).
   Run by .github/workflows/screenshots.yml, which has Chrome; locally: CHROME_PATH=... node tools/screenshots.js
   A demo player is created by playing the real onboarding and saving real records, on a fixed clock. */
const http = require('http'), fs = require('fs'), path = require('path');
const puppeteer = require('puppeteer-core');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'shots', 'raw');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = http.createServer((q, s) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0].split('#')[0]).replace(/^\/+/, '') || 'index.html');
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); }
    s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s); }).listen(8765);
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox', '--font-render-hinting=none'] });
  const page = await browser.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.setViewport({ width: 360, height: 640, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument(() => { window.ASC = { _clock: new Date(2026, 11, 23, 9, 41).getTime() }; navigator.serviceWorker && (navigator.serviceWorker.register = async () => ({})); });
  const shot = async (name, ms = 1400) => { await wait(ms); await page.evaluate(() => { const t = document.getElementById('toasts'); if (t) t.innerHTML = ''; document.querySelectorAll('.sys-notice').forEach(n => n.remove()); }); await page.screenshot({ path: path.join(OUT, name + '.png') }); console.log('shot', name); };
  await page.goto('http://localhost:8765/index.html', { waitUntil: 'load' }); await wait(800);
  await shot('01-title', 2600);
  // The light answering in a poem
  await page.evaluate(() => { const ST = ASC.story; ['gate'].forEach(ST.unphase); ST.phase('spark'); ST.phase('glow'); ST.phase('hope'); ST.line(ST.HOPE[3], 'guide poem'); });
  await shot('02-poem', 3200);
  // The monologue
  await page.evaluate(() => { const ST = ASC.story; ['spark', 'glow', 'hope'].forEach(ST.unphase); ST.phase('ruin'); ST.phase('mono'); ST.line(ST.MONO[2], 'mono'); });
  await shot('03-monologue', 3200);
  // Play the real onboarding as a demo player
  await page.evaluate(() => {
    const d = document, c = s => d.querySelector(s).click(), A = ASC, OB = A.onboarding;
    c('#stSkip'); c('#obNext'); c('#obNext'); d.getElementById('obName').value = 'Ren'; c('#obNext');
    OB.rate('finDiscipline', 3); OB.rate('vitality', 4); c('#obNext');
    OB.set('cat', 'relationships'); c('#obNext'); d.getElementById('obGoal').value = 'Reconnect with the people who matter most to me'; c('#obNext');
    OB.toggle('secondary', 'health'); OB.toggle('secondary', 'finance'); c('#obNext'); c('#obNext'); c('#obNext'); c('#obNext');
    A.fx.clear();
  });
  await wait(600);
  // Real records: a few steps and challenges done today
  await page.evaluate(() => {
    const A = ASC, E = A.E, s = A.state;
    const SAMPLE = { spend: { items: [{ amount: '180', cat: 'Food', note: 'lunch' }] }, water: { glasses: 6 }, sleep: { hours: 7.5, quality: 4 }, move: { minutes: 25, what: 'Walk' },
      study: { minutes: 30, subject: 'Spanish' }, task: { title: 'Pay the electric bill' }, mood: { mood: 4 }, journal: { text: 'Called my sister for the first time in months. It felt lighter after.' },
      gratitude: { items: ['My sister', 'A slow morning', 'Rain'] }, connect: { who: 'Mia', how: 'call' }, breathe: { minutes: 5 }, amount: { amount: 500, note: 'emergency fund' }, note: { text: 'Did it properly today and it went well.' } };
    const data = (sp) => sp.k === 'list' ? { items: ['Mia', 'Dad', 'Jo', 'Theo', 'Ana'].slice(0, sp.n || 3) } : sp.k === 'plan' ? { what: 'Coffee with Mia', when: A.addDays(A.today(), 2) }
      : sp.k === 'connect' && sp.n > 1 ? { people: ['Mia', 'Dad', 'Jo', 'Theo'].slice(0, sp.n), how: 'call' } : SAMPLE[sp.k];
    const sub = s.subs.find(x => x.status !== 'suggested' && x.tasks.length);
    sub.tasks.slice(0, 1).forEach(t => { const sp = E.recSpecFor(t, 'step'); const r = E.saveRecord(t, 'step', data(sp)); if (r.ok && r.state.ready) { t.done = false; A.act.task(sub.id, t.id); } });
    s.challenges.filter(c => c.status === 'active').slice(0, 3).forEach(c => { const sp = E.recSpecFor(c, 'ch'); const r = E.saveRecord(c, 'ch', data(sp)); if (r.ok && r.state.ready) E.completeChallenge(c.id, { skipRecord: true }); });
    A.save(); A.fx.clear(); location.hash = 'home'; A.ui.render();
  });
  await wait(600);
  const go = async (hash, name, ms) => { await page.evaluate(h => { ASC.fx.clear(); location.hash = h; ASC.ui.render(); window.scrollTo(0, 0); }, hash); await shot(name, ms); };
  await go('home', '04-home');
  const mid = await page.evaluate(() => ASC.state.mains[0].id);
  await go('mission/' + mid, '05-mission');
  // A record sheet, half filled, with a feeling picked
  await page.evaluate(() => { const A = ASC, s = A.state, sub = s.subs.find(x => x.status !== 'suggested' && x.tasks.some(t => !t.done && A.E.recSpecFor(t, 'step').k === 'list'))
      || s.subs.find(x => x.status !== 'suggested' && x.tasks.some(t => !t.done)); const t = sub.tasks.find(t => !t.done);
    A.act.recSheet('step', t.id, sub.id); ['Mia', 'Dad', 'Jo'].forEach((n, i) => { ['rcL', 'rcP'].forEach(k => { const e = document.getElementById(k + i); if (e) e.value = n; }); });
    const tx = document.getElementById('rcText'); if (tx) tx.value = 'Called Mia after work. We laughed about the old flat.';
    const f = document.querySelectorAll('.feel-o')[2]; if (f) A.act.feel(f); });
  await shot('06-record', 1200);
  await page.evaluate(() => ASC.ui.close()); await wait(500);
  // A reward, from a real completed challenge
  await page.evaluate(() => { const A = ASC, E = A.E, c = A.state.challenges.find(x => x.status === 'active' && !E.isDone(x) && !x.proof) || A.state.challenges.find(x => x.status === 'active' && !E.isDone(x)); if (!c) return; c.proof = false;
    const sp = E.recSpecFor(c, 'ch'); const r = E.saveRecord(c, 'ch', sp.k === 'note' ? { text: 'Did it properly today and it went well.' } : sp.k === 'list' ? { items: ['Mia', 'Dad', 'Jo', 'Theo', 'Ana'].slice(0, sp.n || 3) } : { minutes: 25, what: 'Walk', glasses: 6, hours: 7, quality: 4, mood: 4, text: 'A good honest day of work and rest.', items: ['A', 'B', 'C'], who: 'Mia', how: 'call', subject: 'Spanish', title: 'Pay the bill' });
    A.act.complete(c.id); });
  await shot('07-reward', 2200);
  await page.evaluate(() => ASC.fx.clear());
  await go('status', '08-status');
  await go('missions/bosses', '09-sins');
  await go('modules', '10-modules');
  await page.evaluate(() => ASC.act.themePreset('crimson'));
  await go('theme', '11-theme');
  await page.evaluate(() => ASC.act.themePreset('system'));
  await go('support', '12-support');
  // The journal: write an entry, see where it went, open it, and the list
  await page.evaluate(() => { ASC.fx.clear(); location.hash = 'mind'; ASC.ui.render(); ASC.act.entry('journal');
    document.getElementById('inW').value = 'Called my sister tonight for the first time in months. We laughed about the old flat. It felt lighter after.';
    document.querySelector('#sheetRoot .btn.primary').click(); });
  await wait(900); await page.screenshot({ path: path.join(OUT, '13-journal-saved.png') }); console.log('shot 13-journal-saved');
  await page.evaluate(() => { const b = document.querySelector('.toast.act .toast-btn'); if (b) b.click(); });
  await shot('14-journal-entry', 1200);
  await page.evaluate(() => { ASC.ui.close(); ASC.E.recordInput('gratitude', { items: ['A slow morning', 'Rain on the roof', 'My sister'] }); ASC.E.recordInput('journal', { text: 'Walked to the sea after work and thought about nothing at all. Needed that.' }); ASC.save(); });
  await go('journal', '15-journal');
  // A grown familiar
  await page.evaluate(() => { const A = ASC, s = A.state; A.E.familiarUnlocked = () => true; s.familiar = { id: 'demo', species: 'lumen', name: 'Lumi', status: 'alive', eggAt: A.iso(), incubate: 3, hatchedAt: A.addDays(A.today(), -30), health: 95, affinity: 80, neglect: 0, lastDay: A.today(), fadingAt: null, revive: 0, petDay: null, base: null, log: [] }; A.save(); });
  await go('familiar', '16-familiar');
  fs.writeFileSync(path.join(OUT, 'errors.txt'), errors.join('\n') || 'none');
  console.log('errors:', errors.length ? errors : 'none');
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
