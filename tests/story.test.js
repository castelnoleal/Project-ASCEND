/* ASCEND v3.1 tests: the prologue (story intro), its choices, skip and replay, sound and voice settings,
   in-game teleport and ambient light. Real audio, speech and animation feel need a phone; see README. */
module.exports = async ({ boot, onboard, goto, ok, eq, section }) => {
  const at = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();
  const wait = async (cond, ms = 3000) => { const t0 = Date.now(); while (!cond()) { if (Date.now() - t0 > ms) return false; await new Promise(r => setTimeout(r, 5)); } return true; };

  section('v3.1 · Prologue plays first on a new game');
  {
    const t = boot({}, at(15, 21)); const { A, w } = t, d = w.document, ST = A.story;
    ok(d.getElementById('story'), 'first launch opens the prologue');
    ok(!d.querySelector('.ob'), 'registration waits until the story ends');
    ok(d.getElementById('stBegin') && d.getElementById('stSkip') && d.getElementById('stMute'), 'title screen has Begin, Skip and a sound switch');
    ok(d.getElementById('nav').classList.contains('hidden'), 'game menus are hidden during the story');
    eq(d.querySelectorAll('.st-fig').length, 5, 'five shadow figures');
    eq(d.querySelectorAll('.st-warp i').length, 56, 'teleport streaks are ready');
    ST.fast = true; A.state.settings.voice = false;
    const seen = [], p0 = ST.phase; ST.phase = x => { seen.push(x); p0(x); };
    d.getElementById('stBegin').click();
    ok(await wait(() => d.getElementById('stYes')), 'the System asks whether to continue');
    ok(d.getElementById('story').classList.contains('ph-black'), 'the screen went to black before the light');
    ok(d.getElementById('story').classList.contains('ph-hope'), 'the light and the gentle voice came after it');
    ok(d.querySelector('.st-dlg-q').textContent.includes('continue'), 'first prompt: continue?');
    d.getElementById('stNo').click();
    ok(await wait(() => d.getElementById('stYes')), 'saying no lets the light wait, then asks again');
    ok(d.querySelector('.st-dlg-q').textContent.includes('continue'), 'it asks the same question again');
    d.getElementById('stYes').click();
    ok(await wait(() => d.getElementById('stYes') && d.querySelector('.st-dlg-q').textContent.includes('accept')), 'second prompt: accept this chance?');
    d.getElementById('stYes').click();
    ok(await wait(() => !d.getElementById('story')), 'accepting plays the infusion and teleport, then the story closes');
    ok(d.querySelector('.ob'), 'registration starts right after');
    ok(A.state.meta.prologueSeen && A.state.meta.prologueDone, 'the story is marked as seen and finished');
    eq(seen, ['ruin', 'watch', 'whisper', 'hunt', 'close', 'fall', 'black', 'interrupt', 'spark', 'glow', 'hope', 'dim', 'near', 'infuse', 'activate', 'warp', 'flash'], 'scenes in order: broken world, watchers, despair, hunters, apparent defeat, System interrupts, light, hope, choices, activation, teleport');
    ok(d.querySelector('.ob.ob-init'), 'registration opens on the System boot screen');
    onboard(t, { name: 'Castel' });
    ok(A.state.profile.onboarded, 'onboarding still finishes after the story');
    ok(d.querySelector('.tele') || A.state.settings.motion !== 'full', 'entering the game plays the teleport');
    eq(t.errors, [], 'no runtime errors during the story');
  }

  section('v3.1 · Skip, reload and returning players');
  {
    const t = boot({}, at(15, 21)); const { A, w } = t, d = w.document;
    d.getElementById('stSkip').click();
    ok(!d.getElementById('story') && d.querySelector('.ob'), 'Skip goes straight to registration');
    ok(A.state.meta.prologueSeen && !A.state.meta.prologueDone, 'skipped is remembered as seen, not finished');
    const t2 = boot(t.dump(), at(15, 21));
    ok(!t2.w.document.getElementById('story') && t2.w.document.querySelector('.ob'), 'after a reload it does not play again');
    onboard(t2);
    const t3 = boot(t2.dump(), at(15, 22));
    ok(!t3.w.document.getElementById('story'), 'returning players go straight to the game');
    // skip in the middle of the story
    const t4 = boot({}, at(15, 21)); t4.A.story.fast = true; t4.A.state.settings.voice = false;
    t4.w.document.getElementById('stBegin').click(); await wait(() => t4.w.document.getElementById('stYes'));
    t4.w.document.getElementById('stSkip').click();
    ok(!t4.w.document.getElementById('story') && t4.w.document.querySelector('.ob'), 'Skip works in the middle of a choice too');
    await new Promise(r => setTimeout(r, 30));
    ok(!t4.w.document.getElementById('story'), 'the cancelled story does not come back');
    eq([t.errors, t2.errors, t3.errors, t4.errors].flat(), [], 'no runtime errors');
  }

  section('v3.1 · Replay from Settings, sound and voice settings');
  {
    const t = boot({}, at(15, 21)); const { A, w } = t, d = w.document; d.getElementById('stSkip').click(); onboard(t);
    goto(t, 'settings');
    ok(d.getElementById('replayIntro'), 'Settings has “Replay the prologue”');
    ok(d.getElementById('setSound').checked && d.getElementById('setVoice').checked, 'sound and voice start on');
    d.getElementById('setSound').checked = false; d.getElementById('setVoice').checked = false; A.act.saveSettings();
    eq([A.state.settings.sound, A.state.settings.voice], [false, false], 'sound and voice can be switched off');
    ok(!A.sound.sfxOn() && !A.sound.voiceOn(), 'switched off means silent');
    A.act.replayIntro(); ok(d.getElementById('story'), 'replay opens the story');
    A.story.fast = true; d.getElementById('stBegin').click();
    await wait(() => d.getElementById('stYes')); d.getElementById('stYes').click();
    await wait(() => d.getElementById('stYes') && d.querySelector('.st-dlg-q').textContent.includes('accept')); d.getElementById('stYes').click();
    ok(await wait(() => !d.getElementById('story')), 'replay finishes');
    ok(A.state.profile.onboarded && d.getElementById('setMotion'), 'a replay returns to Settings, not to registration');
    ok(!d.getElementById('top').classList.contains('hidden') && !d.getElementById('nav').classList.contains('hidden'), 'menus come back');
    // motion off: story still works, without particles
    A.state.settings.motion = 'off'; A.fx.applyMode(); A.act.replayIntro(); d.getElementById('stBegin').click();
    await wait(() => d.getElementById('stYes'));
    eq(d.querySelectorAll('.st-motes i').length, 0, 'no particles when animations are off');
    d.getElementById('stSkip').click(); ok(!d.getElementById('story'), 'and it can still be skipped');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v3.1 · Story content and offline sound');
  {
    const t = boot({}, at(15, 21)); const { A } = t, ST = A.story;
    const all = [ST.NARR, ...ST.SHADOWS.map(x => x[1]), ST.CHORUS, ...ST.HOPE, ...ST.WAIT, ...ST.OFFER, ...ST.CHARGE, ST.RUIN, ST.WATCH, ST.HUNT, ST.FALL, ...[].concat(ST.INTERRUPT, ST.ACTIVATE)].flat().join(' ');
    ok(!/suicid|kill|die\b|dying|death|dead|drown|harm|hurt yourself|end it|blood|cut/i.test(all), 'the shadows speak of giving up, never of harm');
    ok(ST.SHADOWS.length >= 4 && ST.CHARGE.length >= 4, 'enough lines for both moods');
    ok(!/https?:|\.mp3|\.wav|\.ogg/.test(t.w.document.documentElement.innerHTML.replace(/https?:\/\/www\.w3\.org[^"']*/g, '').replace(/https:\/\/play\.google\.com\/(billing|store\/account\/subscriptions)/g, '').replace(/https:\\\/\\\//g, '').replace(/https:\/\/(api\.github\.com|raw\.githubusercontent\.com|github\.com\/settings\/personal-access-tokens)[^\s\"'`]*/g, '')), 'no downloaded audio: sounds are generated on the device');
    // Speech: uses the phone's own text-to-speech when present, falls back to reading time.
    const spoken = []; const w = t.w;
    w.SpeechSynthesisUtterance = function (x) { this.text = x; };
    w.speechSynthesis = { getVoices: () => [{ lang: 'en-US', localService: true, name: 'Local' }], speak: u => { spoken.push([u.text, u.pitch]); setTimeout(() => u.onend && u.onend(), 1); }, cancel: () => {} };
    await A.sound.say('You can do this.', 'hero');
    eq(spoken.map(x => x[0]), ['You can do this.'], 'lines are spoken with the on-device voice');
    await A.sound.say('Give up.', 'shadow'); ok(spoken[1][1] < 0.5, 'the shadows use a low, slow voice');
    A.state.settings.voice = false; await A.sound.say('quiet', 'guide', true); eq(spoken.length, 2, 'voice off: nothing is spoken');
    // Sound effects never throw, even where Web Audio is missing.
    let threw = false; try { Object.keys(A.sound.fx).forEach(k => A.sound.play(k)); A.sound.drone('x', [55]); A.sound.stop('x'); A.sound.stopAll(); } catch (e) { threw = true; }
    ok(!threw, 'every sound effect is safe without audio hardware');
    // with a fake Web Audio implementation, effects schedule real nodes
    let nodes = 0; const node = () => ({ connect() {}, start() {}, stop() {}, frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {}, value: 0 }, detune: { value: 0 }, gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {}, value: 0.1 }, Q: { value: 1 } });
    w.AudioContext = function () { this.currentTime = 0; this.state = 'running'; this.sampleRate = 8000; this.destination = {};
      this.createGain = () => (nodes++, node()); this.createOscillator = () => (nodes++, node()); this.createBiquadFilter = () => (nodes++, node());
      this.createBufferSource = () => (nodes++, node()); this.createBuffer = (c, n) => ({ getChannelData: () => new Float32Array(n) }); };
    A.sound.ctx = null; A.state.settings.sound = true; A.sound.play('complete'); A.sound.play('warp');
    ok(nodes > 6, 'with sound on, effects are synthesized live');
    const n0 = nodes; A.state.settings.sound = false; A.sound.play('complete'); eq(nodes, n0, 'with sound off, nothing plays');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v3.1 · In-game animation');
  {
    const t = boot({}, at(15, 21)); const { A, w } = t, d = w.document; d.getElementById('stSkip').click(); onboard(t);
    eq(d.querySelectorAll('#amb i').length, 16, 'drifting motes of light behind every screen');
    ok(/#amb/.test(d.querySelector('style').textContent) && /m-reduced #amb/.test(d.querySelector('style').textContent), 'motes are hidden on Reduced and Off');
    ok(/\.btn\.primary:after/.test(d.querySelector('style').textContent), 'primary buttons shine');
    A.fx.teleport(); ok(d.querySelector('.tele .warp i'), 'teleport effect can be played anywhere');
    A.state.settings.motion = 'off'; const n = d.querySelectorAll('.tele').length; A.fx.teleport(); eq(d.querySelectorAll('.tele').length, n, 'no teleport when animations are off');
    eq(t.errors, [], 'no runtime errors');
  }
};
