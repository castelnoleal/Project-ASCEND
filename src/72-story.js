/* ===== MODULE: story — the System Awakening, a cinematic prologue that plays before registration =====
   v4: a ruined world in rain, fog and ash; distant figures watch; shadow creatures close in; the player falls;
   then the System interrupts, a light offers a chance, the player accepts, the System activates and the player
   is sent to registration and Main Mission selection. Fictional and dramatic: the shadows speak of giving up on
   goals, never of harm. Skippable at any moment, plays once on first launch, replayable from Settings. */
const ST = A.story = { run: 0, fast: false, root: null, pending: null, opts: {} };
ST.CANCEL = { cancelled: true };

// Metanoia (v6): the player at the edge of giving up on their life's goals. Heavy, grey, exhausted: despair and
// emptiness only. Nothing here names harm, a method or an act. Then the light answers in poems, not pep talk.
ST.NARR = 'Somewhere between the person you were and the one you stopped believing in…';
ST.MONO = [
  'Another morning. The weight is on my chest before I even open my eyes.',
  'I used to make plans. I can’t remember what wanting something felt like.',
  'Every list I wrote is still there. Unfinished. Like me.',
  'I tell them I’m fine. It’s easier than explaining the grey.',
  'The bills keep coming. The messages stay unanswered. The days melt into one long night.',
  'I’m not even sad anymore. I’m just… empty.',
  'I keep failing at the same small things. Maybe that is all I am.',
  'I am so tired of trying.',
  'Maybe I should just stop.'
];
ST.RUIN = ['This city was once full of plans.', 'Now only the rain remembers them.'];
ST.WATCH = 'The voices are here again.';
ST.HUNT = ['Every promise you broke gave them a voice.', 'Every day you stayed in bed, they grew a little louder.'];
ST.FALL = 'So I stopped reaching. And the grey came in.';
ST.INTERRUPT = ['[ A SIGNAL IN THE ASH ]', 'A heart still beating, faintly.', 'This is not the end of you.'];
ST.ACTIVATE = ['METANOIA · A SECOND CHANCE', 'Player found in the dark', 'Missions awakening', 'Registration required'];
ST.SHADOWS = [
  [0, 'Another fresh start? You have had a hundred of those.'],
  [3, 'Look at everything you left unfinished. It is all still waiting, and so are we.'],
  [1, 'Nobody is waiting for you to become anything.'],
  [4, 'Stop reaching. Wanting more only makes it heavier.'],
  [2, 'Lie down here with us. It is so much quieter when you give up on yourself.']
];
ST.CHORUS = 'Give up.';
ST.HOPE = [
  'Hush. Not every ending is the end.',
  'Even the longest night still owes the world a morning.',
  'A seed in the dark does not know it is growing. It only waits, and holds on.',
  'You are not breaking down. You are breaking open.',
  'The weight you carry was never proof that you are weak, only of how long you have held on.'
];
ST.WAIT = ['Then I will sit with you in the dark. Light can be patient.', 'No hurry. Dawn has never once been late.'];
ST.OFFER = [
  'Then rise with me. Not all at once. One small step, and then another.',
  'Here, the days you fight for are counted, and no small victory is forgotten.',
  'This is Metanoia: a turning of the heart. A second chance at your own life.',
  'The shadows will come back. This time, you will have a way to fight them.'
];
ST.CHARGE = ['Rise. Not because the pain is gone, but because you are still here.', 'Every ember remembers it was once a fire.',
  'The road back is walked one honest step at a time.', 'Your story did not end. It turned the page.', 'Rise, Player. The fight back begins now.'];

ST.fig = (i, x, y, s) => `<div class="st-fig" data-i="${i}" style="--x:${x}%;--y:${y}%;--s:${s};--d:${(i * 0.7).toFixed(1)}s">
  <svg viewBox="0 0 100 170" aria-hidden="true"><defs><radialGradient id="stg${i}" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="#1a1026"/><stop offset=".7" stop-color="#07050c"/><stop offset="1" stop-color="#000"/></radialGradient></defs>
  <path fill="url(#stg${i})" d="M50 4C30 4 18 22 17 44c-1 15 4 26 4 26L4 170h92L79 70s5-11 4-26C82 22 70 4 50 4z"/>
  <ellipse cx="50" cy="50" rx="15" ry="20" fill="#000"/>
  <circle class="eye" cx="43.5" cy="46" r="2.4"/><circle class="eye" cx="56.5" cy="46" r="2.4"/>
  <ellipse class="mouth" cx="50" cy="60" rx="4.5" ry="1.4"/></svg></div>`;
ST.FIGS = [[0, 12, 62, 1], [1, 84, 58, 1.08], [2, 50, 70, 1.25], [3, 30, 52, 0.82], [4, 70, 50, 0.86]];

// The broken skyline, in three layers that drift at different speeds.
ST.RUINS = ['M0 120V70h18V52h10v18h12V40l8-6v86h10V60h16v60h8V48h6l4-10 4 10v82h12V66h20v54h10V30h4l6-8v98h14V58h18v62h8V44h10v76h12V64h16v56h10V36l10 4v80h16V70h14v50z',
  'M0 120V84h26V66h8v18h20V58h14v62h16V72h22v48h12V54l12-10v76h18V80h12v40h20V62h16v58h22V76h10v44h18V68h24v52z',
  'M0 120V96h40V86h20v10h30V80h26v40h34V90h24v30h40V84h30v36h36V94h20v26z'];
ST.ruins = () => ST.RUINS.map((d, i) => `<svg class="st-ruin r${i}" viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/>${i === 0 ? '<path class="st-crack" d="M60 40l6 18-4 10M150 30l-5 14 6 9M222 36l5 16-6 12"/>' : ''}</svg>`).join('');
// A small enemy silhouette from the shared enemy art.
ST.beast = (shape, i, cls) => `<svg class="${cls}" style="--k:${i}" viewBox="0 0 100 120" aria-hidden="true"><path d="${A.SHAPES[shape]}"/>${(A.EYES[shape] || []).map(([x, y]) => `<circle class="eye" cx="${x}" cy="${y}" r="2.6"/>`).join('')}</svg>`;
ST.markup = () => `<canvas class="st-rain" aria-hidden="true"></canvas><div class="st-sky"></div><div class="st-ruins">${ST.ruins()}</div>
  <div class="st-watch">${['shade', 'phantom', 'shade', 'wisp', 'shade'].map((x, i) => ST.beast(x, i, 'st-w')).join('')}</div>
  <div class="st-fog f1"></div><div class="st-fog f2"></div>
  <div class="st-smoke"></div><div class="st-vig"></div>
  <div class="st-hunt">${['hound', 'imp', 'wisp', 'gremlin', 'hound', 'phantom'].map((x, i) => ST.beast(x, i, 'st-h')).join('')}</div>
  <div class="st-warn" aria-hidden="true"><span>THREAT RISING</span></div>
  <div class="st-hud" aria-live="polite"></div>
  <div class="st-figs">${ST.FIGS.map(f => ST.fig(...f)).join('')}</div>
  <div class="st-echo" aria-hidden="true"></div>
  <div class="st-rays"></div><div class="st-orb"><i></i></div><div class="st-motes"></div>
  <div class="st-lines" aria-live="polite"></div>
  <div class="st-quote" aria-live="polite"></div>
  <div class="st-sys" id="stSys"></div>
  <div class="st-warp warp">${FX.warpLines(56)}</div>
  <div class="st-flash"></div>
  <div class="st-gate">${U.logo ? U.logo(96, 'st-emblem') : ''}<div class="st-logo">METANOIA</div><div class="st-sub">every ending is a door</div>
    <button type="button" class="st-begin" id="stBegin" onclick="ASC.story.begin()"><span>Tap to begin</span></button>
    <div class="st-hint">Best with sound on · about ninety seconds</div></div>
  <div class="st-ctl"><button type="button" id="stMute" onclick="ASC.story.mute()" aria-label="Sound">${I('bell', 16)}<span>Sound on</span></button>
    <button type="button" id="stSkip" onclick="ASC.story.skip()">Skip ${I('chev', 14)}</button></div>`;

ST.$ = sel => ST.root && ST.root.querySelector(sel);
ST.sleep = ms => new Promise(r => setTimeout(r, ST.fast ? 0 : ms));
ST.guard = id => { if (id !== ST.run || !ST.root) throw ST.CANCEL; };
ST.phase = p => { if (!ST.root) return; ST.root.dataset.phase = p; ST.root.classList.add('ph-' + p); };
ST.unphase = p => ST.root && ST.root.classList.remove('ph-' + p);
// Lines appear word by word.
ST.line = (text, kind = 'narr') => {
  const box = ST.$('.st-lines'); if (!box) return;
  box.innerHTML = text ? `<p class="st-l ${kind}">${esc(text).split(' ').map((w, i) => `<span style="--k:${i}">${w}</span>`).join(' ')}</p>` : '';
};
ST.talk = i => ST.root && ST.root.querySelectorAll('.st-fig').forEach(f => f.classList.toggle('talk', String(f.dataset.i) === String(i)));
ST.speak = async (id, text, kind, min) => { ST.line(text, kind); await Promise.all([SND.say(text, kind, ST.fast), ST.sleep(min)]); ST.guard(id); };
// Particles of light flying out toward the player.
ST.motes = (n = 24, cls = '') => {
  const box = ST.$('.st-motes'); if (!box || FX.mode() !== 'full') return;
  for (let i = 0; i < n; i++) {
    const m = document.createElement('i'), a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 60;
    m.className = cls; m.style.setProperty('--dx', (Math.cos(a) * d).toFixed(1) + 'vmax'); m.style.setProperty('--dy', (Math.sin(a) * d).toFixed(1) + 'vmax');
    m.style.animationDelay = (Math.random() * 0.5).toFixed(2) + 's'; box.appendChild(m); setTimeout(() => m.remove(), 2600);
  }
};
ST.echo = () => {
  const box = ST.$('.st-echo'); if (!box) return;
  box.innerHTML = Array.from({ length: 9 }, (_, i) => `<span style="--x:${(8 + (i * 41) % 84)}%;--y:${(12 + (i * 29) % 70)}%;--k:${i}">${ST.CHORUS}</span>`).join('');
};
// System text on the heads-up display, one line at a time.
ST.hud = (lines, cls = '') => { const box = ST.$('.st-hud'); if (!box) return; box.className = 'st-hud ' + cls; box.innerHTML = (lines || []).map((l, i) => `<div style="--k:${i}">${esc(l)}</div>`).join(''); };
ST.weather = on => { if (ST.stopRain) { ST.stopRain(); ST.stopRain = null; } if (on && ST.root) ST.stopRain = FX.weather(ST.$('.st-rain'), { kind: 'storm', color: '#9fb4d8' }); };
// The System asks; resolves with true (yes) or false (no).
ST.ask = (title, q, yes, no) => new Promise(res => {
  const box = ST.$('#stSys'); if (!box) return res(true);
  ST.pending = res;
  box.innerHTML = `<div class="st-dlg" role="dialog" aria-label="System"><div class="st-dlg-k">${I('spark', 14)} SYSTEM</div>
    <div class="st-dlg-t">${esc(title)}</div><div class="st-dlg-q">${esc(q)}</div>
    <div class="st-dlg-b"><button type="button" class="st-no" id="stNo" onclick="ASC.story.pick(false)">${esc(no)}</button>
    <button type="button" class="st-yes" id="stYes" onclick="ASC.story.pick(true)">${esc(yes)}</button></div></div>`;
  box.classList.add('on'); SND.play('choice'); FX.buzz(20);
  SND.say(q, 'system', ST.fast);
});
ST.pick = v => { const r = ST.pending; ST.pending = null; SND.hush(); const box = ST.$('#stSys'); if (box) { box.classList.remove('on'); box.innerHTML = ''; } SND.play(v ? 'pulse' : 'dim'); if (r) r(!!v); };

ST.play = (opts = {}) => {
  ST.end(true, true);
  ST.opts = opts; ST.run++;
  const r = ST.root = document.createElement('div');
  r.className = 'story'; r.id = 'story'; r.setAttribute('role', 'dialog'); r.setAttribute('aria-label', 'Metanoia prologue');
  r.innerHTML = ST.markup(); r.dataset.phase = 'gate'; r.classList.add('ph-gate');
  document.body.appendChild(r); document.body.classList.add('in-story');
  const top = $('top'), nav = $('nav'); if (top) top.classList.add('hidden'); if (nav) nav.classList.add('hidden');
  ST.mute(SND.muted);
};
ST.mute = force => {
  SND.muted = typeof force === 'boolean' ? force : !SND.muted;
  const b = ST.$('#stMute'); if (b) b.querySelector('span').textContent = SND.muted ? 'Sound off' : 'Sound on';
  if (SND.muted) { SND.hush(); SND.stopAll(); } else if (ST.root && ST.root.classList.contains('ph-ruin') && !ST.root.classList.contains('ph-black')) SND.drone('dark', [43.7, 46.2, 65.4], { vol: 0.07 });
};
ST.begin = () => {
  if (!ST.root || ST.root.dataset.phase !== 'gate') return;
  SND.unlock(); FX.buzz(15); const id = ST.run;
  ST.seq(id).catch(e => { if (e !== ST.CANCEL) { console.error(e); ST.end(true); } });
};

ST.seq = async id => {
  const g = () => ST.guard(id);
  // A broken world
  ST.unphase('gate'); ST.phase('ruin'); ST.weather(true); SND.drone('dark', [43.7, 46.2, 65.4], { vol: 0.07 }); SND.play('rain'); SND.play('intro');
  await ST.sleep(1600); g();
  // A monologue at the edge of giving up
  ST.phase('mono');
  for (const text of ST.MONO) await ST.speak(id, text, 'mono', 2400 + text.length * 22);
  ST.unphase('mono'); ST.line(''); await ST.sleep(900); g();
  for (const text of ST.RUIN) await ST.speak(id, text, 'narr', 2600);
  // Watchers in the distance
  ST.phase('watch'); await ST.speak(id, ST.WATCH, 'narr', 2400);
  // The shadows speak, and come closer
  ST.phase('whisper'); ST.line(''); await ST.sleep(1100); g();
  for (const [fi, text] of ST.SHADOWS) {
    ST.talk(fi); SND.play('whisper'); FX.buzz(8);
    await ST.speak(id, text, 'shadow', 2200);
    ST.talk(-1); await ST.sleep(220); g();
  }
  // The threat grows
  ST.phase('hunt'); SND.play('encounter'); FX.buzz([30, 60, 30]);
  for (const text of ST.HUNT) await ST.speak(id, text, 'narr', 2200);
  ST.phase('close'); ST.echo(); ST.line(ST.CHORUS, 'shadow chorus'); SND.play('whisper');
  await Promise.all([SND.say(ST.CHORUS + ' ' + ST.CHORUS, 'shadow', ST.fast), ST.sleep(2200)]); g();
  // Apparent defeat
  ST.phase('fall'); ST.line(ST.FALL, 'narr fade'); SND.play('defeat'); FX.buzz([90, 50, 140]);
  await Promise.all([SND.say(ST.FALL, 'narr', ST.fast), ST.sleep(2600)]); g();
  // Blackout
  ['ruin', 'watch', 'whisper', 'hunt', 'close', 'fall'].forEach(ST.unphase); ST.phase('black'); ST.line(''); ST.weather(false); SND.stop('dark', 1.6); SND.hush(); FX.buzz([60]);
  await ST.sleep(2800); g();
  // The System interrupts
  ST.phase('interrupt'); SND.play('notice'); SND.play('phase'); ST.hud(ST.INTERRUPT, 'glitch'); FX.buzz([15, 30, 15]);
  await Promise.all([SND.say(ST.INTERRUPT.slice(1).join(' '), 'system', ST.fast), ST.sleep(3400)]); g();
  ST.hud([]); ST.unphase('interrupt');
  // A small light
  ST.phase('spark'); SND.play('swell'); await ST.sleep(2600); g();
  ST.phase('glow'); SND.play('spark'); SND.drone('light', [220, 277.2, 329.6], { type: 'sine', vol: 0.03, cut: 1400, lfo: 0.2, fade: 3 });
  await ST.sleep(1500); g();
  ST.phase('hope');
  for (const text of ST.HOPE) await ST.speak(id, text, 'guide poem', 2600 + text.length * 18);
  // First choice: continue?
  for (let n = 0; ; n++) {
    ST.line('');
    const yes = await ST.ask('A small light is waiting for you.', 'Will you keep going?', 'Keep going', 'Stay in the dark'); g();
    if (yes) break;
    ST.phase('dim'); await ST.speak(id, ST.WAIT[n % 2], 'guide', 2200); ST.unphase('dim');
  }
  ST.phase('near');
  for (const text of ST.OFFER) await ST.speak(id, text, 'guide poem', 2600 + text.length * 18);
  // Second choice: accept the chance?
  for (let n = 0; ; n++) {
    ST.line('');
    const yes = await ST.ask('A second chance at your life.', 'Will you take it?', 'I will', 'Not yet'); g();
    if (yes) break;
    ST.phase('dim'); await ST.speak(id, ST.WAIT[(n + 1) % 2], 'guide', 2200); ST.unphase('dim');
  }
  ST.line('SECOND CHANCE ACCEPTED', 'sys'); SND.play('choice'); await ST.sleep(1300); g();
  // Infusion of light
  ST.phase('infuse'); ST.line(''); SND.stop('light', 1); SND.play('infuse'); FX.buzz([30, 40, 30, 40, 80]); ST.motes(40);
  const q = ST.$('.st-quote');
  for (let i = 0; i < ST.CHARGE.length; i++) {
    if (q) { q.innerHTML = `<span style="--k:${i}">${esc(ST.CHARGE[i])}</span>`; q.classList.remove('pop'); void q.offsetWidth; q.classList.add('pop'); }
    ST.motes(18); if (i % 2) SND.play('pulse'); FX.buzz(25);
    await Promise.all([SND.say(ST.CHARGE[i], 'hero', ST.fast), ST.sleep(2200 + ST.CHARGE[i].length * 16)]); g();
  }
  if (q) q.innerHTML = '';
  // The System activates
  ST.phase('activate'); ST.hud(ST.ACTIVATE, 'boot'); SND.play('accept'); FX.buzz([20, 40, 20]);
  await Promise.all([SND.say('Metanoia system activated. Registration required.', 'system', ST.fast), ST.sleep(3000)]); g();
  ST.hud([]);
  // Teleport
  ST.phase('warp'); SND.play('warp'); FX.buzz([20, 20, 20, 20, 120]); await ST.sleep(1700); g();
  ST.phase('flash'); SND.play('flash'); await ST.sleep(650); g();
  ST.end(false);
};

ST.skip = () => { if (ST.root) { SND.play('tap'); ST.end(true); } };
// Close the prologue and go on: onboarding on first launch, home on a replay.
ST.end = (skipped, quiet) => {
  ST.run++; if (ST.pending) { const r = ST.pending; ST.pending = null; r(false); }
  SND.hush(); SND.stopAll(); if (ST.stopRain) { ST.stopRain(); ST.stopRain = null; }
  const had = !!ST.root; if (ST.root) ST.root.remove(); ST.root = null; document.body.classList.remove('in-story');
  if (!had || quiet) return;
  const s = A.state; s.meta.prologueSeen = true; s.meta.prologueAt = A.iso(); if (!skipped) s.meta.prologueDone = true; A.save();
  if (!skipped) FX.arrive();
  if (s.profile.onboarded) { $('top').classList.remove('hidden'); location.hash = ST.opts.back || 'home'; U.render(); }
  else A.onboarding.start();
};
ST.shouldPlay = () => { const s = A.state; return !s.profile.onboarded && !s.meta.prologueSeen && s.settings.intro !== false; };
