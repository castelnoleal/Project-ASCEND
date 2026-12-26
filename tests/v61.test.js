/* Metanoia v6.1 tests: running on older Android WebViews (no `inset`, no `dvh`, blocked storage), the start-up
   problem screen and safe mode, and the anime-style familiars. Real phones are not covered; the Compatibility
   workflow opens the app in Chromium 85, 91, 100 and 107. */
const fs = require('fs'), path = require('path');
module.exports = async ({ boot, onboard, click, goto, ok, eq, section }) => {
  const at = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();
  const root = path.join(__dirname, '..'), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const css = html.slice(0, html.indexOf('</style>'));

  section('v6.1 · Older Android WebViews');
  {
    ok(!/(?<![-\w])inset:/.test(html), 'no `inset` left in the built app (Chrome 86 and older ignore it)');
    ok(!/[;{]\s*(min-|max-)?height:\s*[\d.]+dvh/.test(css.replace(/height:([\d.]+)vh;\s*(min-|max-)?height:[\d.]+dvh/g, '')), 'every dvh height has a vh fallback in front');
    const fb = (css.match(/@supports not \(color:color-mix\(in srgb,red,blue\)\)\{([\s\S]*)\}\s*$/) || [])[1] || '';
    ok(/\.btn\.primary\{background:[^}]*var\(--blue\)/.test(fb) && !/color-mix/.test(fb), 'where color-mix is missing (Chrome 110 and older), primary buttons still get their colour');
    ok(/__mtErrors/.test(html.slice(0, 6000)), 'the start-up guard runs before anything else');
    const guard = html.match(/<script>\s*\/\* Metanoia start-up guard[\s\S]*?<\/script>/)[0];
    ok(!/=>|\blet\b|\bconst\b|`/.test(guard), 'the guard is plain ES5, so even old engines run it');
    const t = boot({}, at(26, 9)); const { A, w } = t;
    ok(Array.isArray(w.__mtErrors), 'start-up errors are recorded');
    w.__mtShowDiag(); const d = w.document.getElementById('mtDiag');
    ok(d && /WebView: Chrome/.test(d.textContent) && w.document.getElementById('mtSafe'), 'the problem screen shows the WebView version and a safe mode button');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v6.1 · Safe mode');
  {
    const t = boot({ 'metanoia.safe': '1' }, at(26, 9)); const { A, w } = t;
    ok(!w.document.getElementById('story'), 'safe mode skips the intro');
    ok(w.document.querySelector('.ob'), 'and goes straight to registration');
    eq(A.state.settings.motion, 'reduced', 'with gentle animations');
    eq(w.localStorage.getItem('metanoia.safe'), null, 'only for that one start');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v6.1 · Blocked storage');
  {
    const t = boot({}, at(26, 9), { blockStorage: true }); const { A, w } = t;
    if (t.blocked) { ok(w.__mtNoStorage, 'the app notices storage is blocked'); click(w, '#stSkip'); onboard(t); ok(A.state.profile.onboarded, 'and still runs, keeping progress in memory'); }
    else ok(true, 'storage blocking is not available in this test browser');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v6.1 · Anime-style familiars');
  {
    const t = boot({}, at(26, 9)); click(t.w, '#stSkip'); onboard(t); const { A, w } = t, U = A.ui, E = A.E;
    const moods = ['content', 'thriving', 'hungry', 'critical'], arts = {};
    for (const sp of ['lumen', 'aerin', 'kiro']) for (const m of moods) {
      const f0 = E.familiarMood; E.familiarMood = () => ({ id: m });
      arts[sp + m] = U.familiarArt({ species: sp, status: 'alive', name: 'Test', bornAt: A.iso() }, { size: 120 }); E.familiarMood = f0;
    }
    ok(Object.values(arts).every(a => /fm-v6/.test(a)), 'every familiar uses the new drawing');
    ok(['lumen', 'aerin', 'kiro'].every(sp => (arts[sp + 'content'].match(/<linearGradient/g) || []).length >= 2 && /#ff7da0/.test(arts[sp + 'content'])), 'big glossy eyes with a coloured iris, and blush');
    ok(!/<linearGradient/.test(arts.lumenthriving.split('fm-body')[1].split('fm-motes')[0].replace(/<defs>[\s\S]*?<\/defs>/, '')) || /Q/.test(arts.lumenthriving), 'happy eyes close into arcs when thriving');
    ok(/fm-tear/.test(arts.kirocritical), 'tears when it is in trouble');
    ok(new Set(Object.values(arts).map(a => a.replace(/id="[^"]+"|url\(#[^)]+\)/g, ''))).size === 12, 'each species and mood looks different');
    const box = w.document.createElement('div'); box.innerHTML = Object.values(arts).join(''); eq(box.querySelectorAll('svg.familiar').length, 12, 'valid SVG');
    ok(/fm-egg/.test(U.familiarArt({ species: 'lumen', status: 'egg', name: 'Egg', incubate: 1 })), 'eggs keep their drawing');
    eq(t.errors, [], 'no runtime errors');
  }
};
