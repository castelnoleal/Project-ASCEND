/* ===== MODULE: onboarding — the System Awakening (fully offline, optional steps skippable) ===== */
const OB = A.onboarding = { step: 0, d: null };
OB.STEPS = ['init', 'awaken', 'profile', 'classify', 'main', 'goal', 'secondary', 'generate', 'setup', 'activate'];
OB.start = () => { OB.step = 0; OB.d = { name: A.state.profile.name !== 'Player' ? A.state.profile.name : '', rates: {}, cat: null, goal: '', tags: [], difficulty: 'normal', secondary: [], gen: null, genSig: '', off: {} }; OB.render(); };
OB.go = n => { OB.step = A.clamp(n, 0, OB.STEPS.length - 1); OB.render(); window.scrollTo(0, 0); };
OB.next = () => { if (OB.validate()) OB.go(OB.step + 1); };
OB.back = () => OB.go(OB.step - 1);
OB.validate = () => {
  const k = OB.STEPS[OB.step], d = OB.d;
  if (k === 'profile') d.name = (U.val('obName') || '').slice(0, 28);
  if (k === 'goal') { d.goal = U.val('obGoal'); if (d.cat === 'custom' && !d.goal) { U.toast('Describe your custom goal to continue.', 'warn'); return false; } }
  if (k === 'main' && !d.cat) { U.toast('Choose your first main mission.', 'warn'); return false; }
  return true;
};
OB.skip = () => { const k = OB.STEPS[OB.step]; if (k === 'classify') OB.d.rates = {}; if (k === 'secondary') OB.d.secondary = []; if (k === 'goal') { OB.d.goal = ''; OB.d.tags = []; } OB.go(OB.step + 1); };
OB.set = (k, v) => { OB.d[k] = v; OB.render(); };
OB.rate = (attr, v) => { OB.d.rates[attr] = v; OB.render(); };
OB.toggle = (k, v) => { const a = OB.d[k]; OB.d[k] = a.includes(v) ? a.filter(x => x !== v) : [...a, v]; OB.render(); };
OB.toggleSub = id => { OB.d.off[id] = !OB.d.off[id]; OB.render(); };
OB.ensureGen = () => {
  const d = OB.d, sig = [d.cat, d.goal, d.tags.join(','), d.difficulty, d.secondary.join(',')].join('|');
  if (d.genSig === sig && d.gen) return d.gen;
  const g = E.generate({ cat: d.cat, goal: d.goal, tags: d.tags, difficulty: d.difficulty, primary: true });
  g.extra = d.secondary.map(c => { const t = A.TEMPLATES[c].ch.find(x => x[1] === 'daily'); return t ? E.makeChallenge(c, t, { difficulty: d.difficulty }) : null; }).filter(Boolean);
  d.gen = g; d.genSig = sig; d.off = {};
  return g;
};
OB.attrStart = k => { const r = OB.d.rates[k]; return r ? [6, 10, 14, 18, 22][r - 1] : 10; };

OB.views = {
  init: () => ({ body: `<div class="ob-body" style="justify-content:center"><div class="boot">
      ${['> METANOIA core ............ OK', '> Local storage ............ OK', '> Offline mode ............. READY', '> Progression engine ....... OK', '> Scanning for player ...... FOUND'].map((l, i) => `<div style="animation-delay:${i * 0.35}s">${l}</div>`).join('')}
      <div style="animation-delay:2s;color:var(--gold);margin-top:10px">> SYSTEM INITIALIZED</div></div></div>`, primary: 'Continue', noBack: true }),
  awaken: () => ({ body: `<div class="awaken"><div><div class="ring lit">${I('spark', 40)}</div><div class="eyebrow blue">System message</div>
      <h1>The light chose you.<br>You are now a <span class="blue">Player</span>.</h1><p class="lead">Your real life becomes the game. Your decisions become experience. Your accomplishments decide your level.</p></div></div>`, primary: 'Accept' }),
  profile: () => ({ body: `<div class="eyebrow blue">Player registration</div><h1>What should the system call you?</h1><p class="lead">Stored only on this device. No account needed.</p>
      <div class="field"><label for="obName">Player name</label><input id="obName" maxlength="28" value="${esc(OB.d.name)}" placeholder="Player" autocomplete="nickname"></div>`, primary: 'Continue', skip: true }),
  classify: () => ({ body: `<div class="eyebrow blue">Attribute classification</div><h1>Where are you today?</h1><p class="lead">Rate each area from 1 (just starting) to 5 (strong). This sets your starting attributes. There are no wrong answers.</p>
      ${A.ATTR_KEYS.map(k => `<div class="rate"><span class="small">${A.ATTRS[k]}</span><div class="seg">${[1, 2, 3, 4, 5].map(v => `<button type="button" class="${OB.d.rates[k] === v ? 'on' : ''}" onclick="ASC.onboarding.rate('${k}',${v})">${v}</button>`).join('')}</div></div>`).join('')}`, primary: 'Continue', skip: true }),
  main: () => ({ body: `<div class="eyebrow blue">Main mission</div><h1>What do you want to work on first?</h1><p class="lead">This sets your starting path. You can add more main missions any time.</p>
      <div class="choice">${Object.entries(A.CATS).map(([k, c]) => `<button type="button" class="${OB.d.cat === k ? 'on' : ''}" onclick="ASC.onboarding.set('cat','${k}')"><span class="ico-box">${I(c.icon)}</span><span><b>${c.name}</b><div class="d">${c.blurb}</div></span></button>`).join('')}</div>`, primary: 'Continue' }),
  goal: () => { const d = OB.d, sit = A.SITUATIONS[d.cat] || [];
    return { body: `<div class="eyebrow blue">Ultimate goal · ${esc(A.CATS[d.cat].name)}</div><h1>Where does this path lead?</h1><p class="lead">One sentence is enough.${d.cat === 'custom' ? '' : ' You can skip this.'}</p>
      <div class="field"><label for="obGoal">Ultimate goal</label><input id="obGoal" maxlength="120" value="${esc(d.goal)}" placeholder="${esc(A.TEMPLATES[d.cat].hint)}" oninput="ASC.onboarding.d.goal=this.value"></div>
      ${sit.length ? `<div class="field"><label>Your situation (optional)</label><div class="seg">${sit.map(([k, l]) => `<button type="button" class="${d.tags.includes(k) ? 'on' : ''}" onclick="ASC.onboarding.toggle('tags','${k}')">${esc(l)}</button>`).join('')}</div></div>` : ''}
      <div class="field"><label>Pace</label><div class="seg">${[['easy', 'Easy · 2 sub-missions'], ['normal', 'Normal · 3'], ['hard', 'Hard · 5']].map(([k, l]) => `<button type="button" class="${d.difficulty === k ? 'on' : ''}" onclick="ASC.onboarding.set('difficulty','${k}')">${l}</button>`).join('')}</div></div>`, primary: 'Continue', skip: d.cat !== 'custom' }; },
  secondary: () => ({ body: `<div class="eyebrow blue">Secondary interests</div><h1>Anything else you care about?</h1><p class="lead">Each pick adds one small daily challenge. You stay focused on your main mission.</p>
      <div class="choice">${Object.entries(A.CATS).filter(([k]) => k !== OB.d.cat && k !== 'custom').map(([k, c]) => `<button type="button" class="${OB.d.secondary.includes(k) ? 'on' : ''}" onclick="ASC.onboarding.toggle('secondary','${k}')"><span class="ico-box">${I(c.icon)}</span><span><b>${c.name}</b></span></button>`).join('')}</div>`, primary: 'Continue', skip: true }),
  generate: () => { const g = OB.ensureGen(), act2 = g.subs.filter(x => x.status === 'active');
    return { body: `<div class="eyebrow blue">Sub-mission generation</div><h1>${esc(g.main.title)}</h1><p class="lead">The system built these sub-missions for your goal. Untick any you don't want; the rest stay as recommendations.</p>
      <div class="card"><div class="list">${act2.map(x => `<div class="item"><button type="button" class="chk ${OB.d.off[x.id] ? '' : 'on'}" onclick="ASC.onboarding.toggleSub('${x.id}')">${I('check', 16)}</button><div class="grow"><div class="t" style="white-space:normal">${esc(x.title)}</div><div class="s">${x.tasks.length} steps · first: ${esc(x.tasks[0] ? x.tasks[0].title : '')}</div></div></div>`).join('')}</div></div>
      <p class="tiny dim" style="margin-top:10px">${g.subs.length - act2.length} more recommended sub-missions will be waiting in the mission screen.</p>`, primary: 'Continue' }; },
  setup: () => { const g = OB.ensureGen(), daily = [...g.challenges, ...g.extra].filter(c => c.cad === 'daily');
    return { body: `<div class="eyebrow blue">Recommended progression</div><h1>Your starting setup</h1>
      <div class="card" style="margin:12px 0"><div class="row between"><span class="small muted">Start</span><span class="mono">LV 1 · RANK E</span></div></div>
      <div class="card"><div class="card-head"><h2>Daily challenges</h2></div><div class="list">${daily.map(c => `<div class="item"><div class="grow"><div class="t">${esc(c.title)}</div><div class="s">${esc(catName(c.cat))}</div></div><span class="exp">+${E.challengeExp(c)}</span></div>`).join('')}</div>
      <p class="tiny dim" style="margin-top:8px">Plus ${g.challenges.filter(c => c.cad !== 'daily').length} weekly, monthly, epic and boss challenges.</p></div>
      <div class="card" style="margin-top:12px"><div class="card-head"><h2>Starting attributes</h2></div>${A.ATTR_KEYS.map(k => `<div class="attr-row"><span class="small">${A.ATTRS[k]}</span><b>${OB.attrStart(k)}</b>${U.bar(OB.attrStart(k))}</div>`).join('')}</div>`, primary: 'Activate Metanoia' }; },
  activate: () => ({ body: `<div class="awaken"><div><div class="ring" style="border-color:#f0c67499;box-shadow:0 0 50px #f0c67433">${I('check', 44)}</div><div class="eyebrow" style="color:var(--gold)">System</div>
      <h1>Metanoia system activated.</h1><p class="lead">Welcome, ${esc(OB.d.name || 'Player')}. Your first missions are ready.</p></div></div>`, primary: 'Enter', noBack: true, finish: true })
};

OB.render = () => {
  if (!OB.d) return OB.start();
  $('top').innerHTML = ''; $('top').classList.add('hidden'); $('nav').classList.add('hidden');
  const k = OB.STEPS[OB.step], v = OB.views[k]();
  FX.applyMode();
  $('view').innerHTML = `<div class="ob ob-${k}"><div class="ob-top"><span class="mono tiny dim">${String(OB.step + 1).padStart(2, '0')} / ${OB.STEPS.length}</span><div class="dots">${OB.STEPS.map((_, i) => `<i class="${i <= OB.step ? 'on' : ''}"></i>`).join('')}</div></div>
    ${v.body}
    <div class="ob-foot">${OB.step > 0 && !v.noBack ? `<button type="button" class="btn ghost" style="flex:0 0 auto" onclick="ASC.onboarding.back()" aria-label="Back">${I('back')}</button>` : ''}
    ${v.skip ? `<button type="button" class="btn ghost" onclick="ASC.onboarding.skip()">Skip</button>` : ''}
    <button type="button" class="btn primary" id="obNext" onclick="${v.finish ? 'ASC.onboarding.finish()' : 'ASC.onboarding.next()'}">${v.primary}</button></div></div>`;
  if (k === 'awaken' || k === 'activate') setTimeout(() => { if (OB.STEPS[OB.step] === k) { FX.burst(...FX.center(), k === 'activate' ? 'var(--gold)' : 'var(--blue)', 30); if (A.sound) A.sound.play(k === 'activate' ? 'level' : 'spark'); } }, 300);
  if (k === 'init') { clearTimeout(OB._t); OB._t = setTimeout(() => { if (OB.step === 0 && !A.state.profile.onboarded) OB.go(1); }, 3200); }
};

OB.finish = () => {
  const s = A.state, d = OB.d, g = OB.ensureGen();
  s.profile.name = d.name || 'Player';
  s.profile.primary = d.cat; s.profile.secondary = d.secondary.slice(); s.profile.difficulty = d.difficulty;
  s.profile.classification = Object.keys(d.rates).length ? Object.assign({}, d.rates) : null;
  if (Object.keys(d.rates).length) A.ATTR_KEYS.forEach(k => { s.attributes[k] = Math.max(s.attributes[k], OB.attrStart(k)); });
  g.subs.forEach(x => { if (d.off[x.id]) x.status = 'suggested'; });
  s.mains.forEach(m => { m.primary = false; });
  E.addMain(g); s.challenges.push(...g.extra);
  s.profile.onboarded = true; s.profile.onboardedAt = A.iso();
  const ev = E.checkAchievements();
  s.profile.title = s.profile.title || 'The Awakened';
  A.save();
  $('top').classList.remove('hidden');
  OB.d = null;
  FX.teleport();
  location.hash = 'home'; U.render();
  U.reward({ granted: 0, events: ev });
};
