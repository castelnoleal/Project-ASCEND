/* Plays Metanoia in one Chrome build: title screen, onboarding, main screens. Saves a screenshot of each screen and
   every page error. Used by .github/workflows/compat.yml with older Chromium builds. node tools/compat-run.js <chrome> <name> */
const puppeteer = require(process.env.PPT || 'puppeteer-core'), fs = require('fs'), path = require('path');
const [bin, name] = process.argv.slice(2), OUT = process.env.OUT || '/tmp/out', wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const log = [], browser = await puppeteer.launch({ executablePath: bin, args: ['--no-sandbox', '--disable-gpu'], headless: true });
  const page = await browser.newPage();
  page.on('pageerror', e => log.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') log.push(m.type() + ': ' + m.text()); });
  await page.setViewport({ width: 360, height: 640, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
  const shot = async s => { await wait(1300); await page.screenshot({ path: path.join(OUT, `${name}-${s}.png`) }); };
  const step = async (label, fn) => { try { await page.evaluate(fn); } catch (e) { log.push(label + ' failed: ' + e.message); } };
  await page.goto('http://localhost:8000/index.html', { waitUntil: 'load' });
  log.push('version: ' + await browser.version());
  await shot('1-title');
  await step('onboarding', () => { const d = document, c = s => d.querySelector(s).click(), OB = ASC.onboarding;
    c('#stSkip'); c('#obNext'); c('#obNext'); d.getElementById('obName').value = 'Ren'; c('#obNext'); OB.rate('vitality', 4); c('#obNext');
    OB.set('cat', 'health'); c('#obNext'); d.getElementById('obGoal').value = 'Walk every day'; c('#obNext'); c('#obNext'); c('#obNext'); c('#obNext'); c('#obNext'); ASC.fx.clear(); });
  for (const r of ['home', 'missions', 'status', 'modules', 'settings', 'theme']) { await step(r, new Function(`ASC.fx.clear(); location.hash='${r}'; ASC.ui.render();`)); await shot('2-' + r); }
  await step('record', () => { const A = ASC, sub = A.state.subs.find(x => x.status !== 'suggested' && x.tasks.length); A.act.recSheet('step', sub.tasks[0].id, sub.id); });
  await shot('3-record');
  const st = await page.evaluate(() => ({ view: (document.getElementById('view') || {}).children ? document.getElementById('view').children.length : -1, errs: window.__mtErrors || [] }));
  log.push('view children: ' + st.view); st.errs.forEach(e => log.push('captured: ' + e));
  fs.writeFileSync(path.join(OUT, `${name}-run.txt`), log.join('\n')); await browser.close();
})().catch(e => { fs.writeFileSync(path.join(OUT, `${name}-run.txt`), 'crashed: ' + e.stack); process.exit(0); });
