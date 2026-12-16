/* ===== MODULE: sound — synthesized music, sound effects and on-device voice (no audio files, fully offline) =====
   v4: three volume buses (music, effects, voice) under one master, and a music engine that composes original
   loops on the device for each mood: the opening, menus, calm planning, progress, encounters, each Sin, victory.
   Every sound is generated with the Web Audio API, so nothing is downloaded. The voice uses the phone's
   own text-to-speech (speechSynthesis); on Android it works offline when the phone's English voice is installed. */
const SND = A.sound = { ctx: null, master: null, bus: {}, loops: {}, muted: false, mood: null, song: null };
SND.sfxOn = () => !SND.muted && !(A.state && A.state.settings && A.state.settings.sound === false);
SND.voiceOn = () => !SND.muted && !(A.state && A.state.settings && A.state.settings.voice === false);
SND.vol = k => { const v = A.state && A.state.settings && A.state.settings.vol; const n = v && v[k] != null ? Number(v[k]) : { music: 0.45, sfx: 0.8, voice: 1 }[k]; return A.clamp(Number.isFinite(n) ? n : 0, 0, 1); };
SND.musicOn = () => !SND.muted && !(A.state && A.state.settings && A.state.settings.music === false) && SND.vol('music') > 0;
// Apply the volume settings to the buses (called on start and whenever settings change).
SND.applyVolumes = () => { if (!SND.ctx) return; try { const t = SND.ctx.currentTime; SND.bus.sfx.gain.setTargetAtTime(SND.vol('sfx'), t, 0.05); SND.bus.music.gain.setTargetAtTime(SND.musicOn() ? SND.vol('music') : 0, t, 0.2); } catch (e) {} };
SND.init = () => {
  if (SND.ctx) return SND.ctx;
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
  try {
    SND.ctx = new C(); SND.master = SND.ctx.createGain(); SND.master.gain.value = 0.9; SND.master.connect(SND.ctx.destination);
    ['sfx', 'music'].forEach(k => { const g = SND.ctx.createGain(); g.gain.value = 0; g.connect(SND.master); SND.bus[k] = g; });
    SND.bus.sfx.gain.value = SND.vol('sfx'); SND.bus.music.gain.value = SND.musicOn() ? SND.vol('music') : 0;
  } catch (e) { SND.ctx = null; }
  return SND.ctx;
};
// Browsers only allow sound after a tap; call this from a tap handler.
SND.unlock = () => { const c = SND.init(); try { if (c && c.state === 'suspended') c.resume(); } catch (e) {} if (c && SND.mood && !SND.song) SND.music(SND.mood); };
const live = () => SND.sfxOn() && SND.init();

SND.tone = (f, dur, o = {}) => {
  const c = live(); if (!c) return;
  try {
    const t = c.currentTime + (o.at || 0), osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    if (o.detune) osc.detune.value = o.detune;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.vol || 0.15, t + (o.attack || 0.012));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(o.bus || SND.bus.sfx); osc.start(t); osc.stop(t + dur + 0.05);
  } catch (e) {}
};
SND.noiseBuf = () => {
  if (SND._nb) return SND._nb; const c = SND.ctx, len = c.sampleRate * 2, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; return (SND._nb = b);
};
// Filtered noise: whooshes, breath, wind. from/to are filter frequencies.
SND.noise = (dur, o = {}) => {
  const c = live(); if (!c) return;
  try {
    const t = c.currentTime + (o.at || 0), src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = SND.noiseBuf(); src.loop = true; f.type = o.type || 'bandpass'; f.Q.value = o.q || 1.2;
    f.frequency.setValueAtTime(o.from || 400, t); f.frequency.exponentialRampToValueAtTime(o.to || 2400, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.vol || 0.12, t + (o.attack || dur * 0.6));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(o.bus || SND.bus.sfx); src.start(t); src.stop(t + dur + 0.1);
  } catch (e) {}
};
// Looping drones (the dark, the light). Fade in, fade out on stop.
SND.drone = (name, notes, o = {}) => {
  const c = live(); if (!c || SND.loops[name]) return;
  try {
    const g = c.createGain(), f = c.createBiquadFilter(), lfo = c.createOscillator(), lg = c.createGain(), t = c.currentTime;
    f.type = 'lowpass'; f.frequency.value = o.cut || 420; lfo.frequency.value = o.lfo || 0.12; lg.gain.value = (o.cut || 420) * 0.45;
    lfo.connect(lg); lg.connect(f.frequency); lfo.start();
    const oscs = notes.map((n, i) => { const x = c.createOscillator(); x.type = o.type || 'sawtooth'; x.frequency.value = n; x.detune.value = (i % 2 ? 7 : -7); x.connect(f); x.start(); return x; });
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.vol || 0.09, t + (o.fade || 2.5));
    f.connect(g); g.connect(SND.bus.sfx);
    SND.loops[name] = { g, stop: () => { oscs.concat(lfo).forEach(x => { try { x.stop(); } catch (e) {} }); } };
  } catch (e) {}
};
SND.stop = (name, fade = 1) => {
  const l = SND.loops[name]; if (!l) return; delete SND.loops[name];
  try { const t = SND.ctx.currentTime; l.g.gain.cancelScheduledValues(t); l.g.gain.setValueAtTime(Math.max(l.g.gain.value, 0.0001), t); l.g.gain.exponentialRampToValueAtTime(0.0001, t + fade); } catch (e) {}
  setTimeout(l.stop, fade * 1000 + 100);
};
SND.stopAll = () => { Object.keys(SND.loops).forEach(k => SND.stop(k, 0.3)); };
const arp = (notes, step, o) => notes.forEach((n, i) => SND.tone(n, o.dur || 0.5, Object.assign({}, o, { at: (o.at || 0) + i * step })));

// Named effects, used by the prologue and by every in-game scene.
SND.fx = {
  tap: () => SND.tone(880, 0.06, { type: 'triangle', vol: 0.03 }),
  choice: () => { SND.tone(660, 0.12, { type: 'square', vol: 0.04 }); SND.tone(990, 0.16, { type: 'square', vol: 0.04, at: 0.08 }); },
  complete: () => { arp([523, 659, 784, 1047], 0.08, { type: 'triangle', vol: 0.12, dur: 0.45 }); SND.tone(1568, 0.9, { vol: 0.05, at: 0.32 }); },
  fail: () => { SND.tone(220, 0.7, { type: 'sawtooth', vol: 0.08, to: 92 }); SND.tone(233, 0.7, { type: 'sawtooth', vol: 0.06, to: 98, at: 0.05 }); SND.noise(0.6, { from: 900, to: 120, vol: 0.06, type: 'lowpass' }); },
  ach: () => arp([1047, 1319, 1568, 2093], 0.07, { vol: 0.07, dur: 0.9 }),
  level: () => { SND.noise(0.8, { from: 300, to: 5000, vol: 0.05 }); arp([392, 523, 659, 784, 1047, 1319], 0.07, { type: 'triangle', vol: 0.11, dur: 0.6, at: 0.3 }); SND.tone(2093, 1.4, { vol: 0.05, at: 0.75 }); },
  foe: () => { SND.tone(110, 0.5, { type: 'square', vol: 0.12, to: 40 }); SND.noise(0.35, { from: 3000, to: 200, vol: 0.12, attack: 0.01 }); SND.tone(784, 0.6, { type: 'triangle', vol: 0.07, at: 0.25 }); },
  intro: () => { SND.tone(73, 1.6, { type: 'sawtooth', vol: 0.09 }); SND.noise(1.4, { from: 200, to: 900, vol: 0.05 }); },
  whisper: () => SND.noise(1.6, { from: 1800, to: 900, q: 3, vol: 0.035 }),
  swell: () => { SND.tone(110, 4.2, { vol: 0.06, to: 330, attack: 3.6 }); SND.noise(4.2, { from: 120, to: 1400, vol: 0.025, attack: 3.8, type: 'lowpass' }); },
  spark: () => { SND.tone(1760, 2.4, { vol: 0.05 }); SND.tone(2637, 2, { vol: 0.025, at: 0.15 }); },
  dim: () => SND.tone(440, 1.2, { vol: 0.04, to: 330 }),
  infuse: () => { arp([262, 330, 392, 523, 659, 784], 0.18, { type: 'triangle', vol: 0.07, dur: 2.6, attack: 0.4 }); SND.noise(3.5, { from: 200, to: 6000, vol: 0.05, attack: 3 }); },
  pulse: () => SND.tone(523, 0.9, { type: 'triangle', vol: 0.06, to: 1047 }),
  warp: () => { SND.noise(1.8, { from: 150, to: 9000, vol: 0.1, attack: 1.5, q: 0.7 }); SND.tone(80, 1.8, { type: 'sawtooth', vol: 0.06, to: 1600, attack: 1.4 }); },
  flash: () => { SND.tone(2093, 1.6, { vol: 0.07 }); SND.tone(3136, 1.4, { vol: 0.04, at: 0.05 }); SND.noise(0.5, { from: 8000, to: 2000, vol: 0.05, attack: 0.02 }); },
  // v4 effects
  accept: () => { SND.tone(392, 0.25, { type: 'square', vol: 0.05 }); SND.tone(587, 0.3, { type: 'square', vol: 0.05, at: 0.1 }); SND.tone(784, 0.7, { type: 'triangle', vol: 0.08, at: 0.22 }); SND.noise(0.5, { from: 400, to: 4000, vol: 0.04, at: 0.1 }); },
  exp: () => arp([1319, 1568, 1976], 0.05, { type: 'triangle', vol: 0.05, dur: 0.25 }),
  encounter: () => { SND.tone(98, 0.9, { type: 'sawtooth', vol: 0.09, to: 73 }); SND.tone(104, 0.9, { type: 'sawtooth', vol: 0.06, to: 78, at: 0.03 }); SND.noise(0.6, { from: 2000, to: 300, vol: 0.06, attack: 0.02 }); },
  boss: () => { SND.tone(55, 2.4, { type: 'sawtooth', vol: 0.12, attack: 0.3 }); SND.tone(58.3, 2.4, { type: 'sawtooth', vol: 0.08, attack: 0.3 }); SND.noise(2, { from: 120, to: 1600, vol: 0.06, attack: 1.4, type: 'lowpass' });
    [0, 0.9, 1.8].forEach(at => { SND.tone(65, 0.5, { type: 'square', vol: 0.12, to: 30, at }); SND.noise(0.3, { from: 1200, to: 80, vol: 0.1, attack: 0.005, at }); }); },
  attack: () => { SND.noise(0.25, { from: 6000, to: 400, vol: 0.12, attack: 0.005, q: 0.6 }); SND.tone(180, 0.35, { type: 'sawtooth', vol: 0.09, to: 60, at: 0.05 }); },
  phase: () => { SND.tone(73, 1.4, { type: 'sawtooth', vol: 0.1, to: 146, attack: 0.6 }); SND.noise(1.2, { from: 200, to: 6000, vol: 0.06, attack: 0.9 }); SND.tone(110, 0.6, { type: 'square', vol: 0.1, to: 40, at: 1.2 }); },
  victory: () => { arp([523, 659, 784], 0.12, { type: 'square', vol: 0.06, dur: 0.3 }); arp([1047, 1047, 1175, 1319], 0.14, { type: 'triangle', vol: 0.09, dur: 0.5, at: 0.4 }); SND.tone(1568, 1.6, { type: 'triangle', vol: 0.07, at: 1 }); },
  defeat: () => { arp([392, 370, 349, 330], 0.22, { type: 'sawtooth', vol: 0.06, dur: 0.6 }); SND.tone(98, 1.6, { type: 'sawtooth', vol: 0.06, at: 0.8, to: 65 }); },
  calendar: () => { SND.tone(1047, 0.12, { type: 'triangle', vol: 0.04 }); SND.tone(1319, 0.18, { type: 'triangle', vol: 0.04, at: 0.06 }); },
  reminder: () => { SND.tone(880, 0.3, { vol: 0.07 }); SND.tone(1175, 0.5, { vol: 0.07, at: 0.18 }); },
  lock: () => { SND.tone(220, 0.2, { type: 'square', vol: 0.07 }); SND.tone(147, 0.6, { type: 'square', vol: 0.07, at: 0.15 }); SND.noise(0.4, { from: 3000, to: 200, vol: 0.05, at: 0.15 }); },
  notice: () => { SND.tone(1568, 0.08, { type: 'square', vol: 0.03 }); SND.tone(2093, 0.12, { type: 'square', vol: 0.03, at: 0.07 }); },
  rain: () => SND.noise(6, { from: 2500, to: 1800, q: 0.4, vol: 0.05, attack: 2, type: 'highpass' })
};
// Scene kinds that share a sound
SND.ALIAS = { intro: 'boss', complete: 'complete', fail: 'defeat', bossdown: 'victory' };
SND.play = name => { const k = SND.fx[name] ? name : SND.ALIAS[name]; if (k && SND.fx[k]) try { SND.fx[k](); } catch (e) {} };

/* ---------- music: original loops composed on the device from a mood ---------- */
const mtof = n => 440 * Math.pow(2, (n - 69) / 12);
SND.moodOf = name => { if (!name) return null; if (name.startsWith('boss:')) { const a = A.ARENAS[name.slice(5)]; return a ? Object.assign({ pad: [0, 7, 12], pulse: true, cut: 1200, vol: 0.4, perc: true }, a.music) : null; } return A.MOODS[name] || null; };
// Bar-by-bar chord movement in scale degrees; the same for every mood so each loop feels like one piece.
SND.PROG = [0, 5, 3, 4];
SND.music = name => {
  SND.mood = name || null;
  if (SND.song && SND.song.name === name) return SND.song;
  SND.stopMusic();
  const m = SND.moodOf(name), c = SND.ctx; if (!m || !c || !SND.bus.music) return null;
  let g; try { g = c.createGain(); g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(m.vol || 0.35, c.currentTime + 2.5); g.connect(SND.bus.music); } catch (e) { return null; }
  const beat = 60 / (m.bpm || 80), song = { name, m, g, step: 0, next: c.currentTime + 0.1, beat };
  const deg = (i, oct = 0) => { const sc = m.scale, n = sc.length; return m.root + sc[((i % n) + n) % n] + 12 * (Math.floor(i / n) + oct); };
  const voice = (freq, at, dur, o) => { try {
    const osc = c.createOscillator(), vg = c.createGain(); osc.type = o.osc || m.osc || 'sine'; osc.frequency.setValueAtTime(freq, at);
    let node = osc; if (o.cut) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.cut; osc.connect(f); node = f; }
    vg.gain.setValueAtTime(0.0001, at); vg.gain.exponentialRampToValueAtTime(o.vol, at + (o.att || 0.02)); vg.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    node.connect(vg); vg.connect(g); osc.start(at); osc.stop(at + dur + 0.05); song.voices = (song.voices || 0) + 1;
  } catch (e) {} };
  // Look-ahead scheduler: schedules half a second ahead every 120 ms.
  song.tick = () => {
    if (SND.song !== song) return;
    while (song.next < c.currentTime + 0.5) {
      const at = song.next, i = song.step, bar = Math.floor(i / 8), half = i % 8, root = SND.PROG[bar % 4];
      if (half === 0) { (m.pad || [0, 7]).forEach(p => voice(mtof(deg(root) + 12 + p), at, beat * 4.2, { vol: 0.05, att: beat * 1.2, cut: m.cut || 900, osc: m.osc === 'square' ? 'triangle' : m.osc }));
        voice(mtof(deg(root) - 12), at, beat * 3.8, { vol: 0.09, att: 0.05, cut: 400, osc: 'triangle' }); }
      if (m.pulse) { const pat = [0, 2, 4, 2, 1, 4, 3, 2], n = deg(root + pat[half], 1); voice(mtof(n), at, beat * 0.45, { vol: 0.035, cut: (m.cut || 1200) * 1.5 }); }
      if (m.perc && (half === 0 || half === 4)) { voice(70, at, 0.35, { vol: 0.12, osc: 'sine' }); }
      if (!m.pulse && half === 6 && bar % 2) voice(mtof(deg(root + 4, 1)), at, beat * 2, { vol: 0.03, att: 0.3, cut: m.cut });
      song.step++; song.next += beat / 2;
    }
  };
  SND.song = song; song.tick(); song.timer = setInterval(song.tick, 120);
  return song;
};
SND.stopMusic = (fade = 1.2) => {
  const s0 = SND.song; if (!s0) return; SND.song = null; clearInterval(s0.timer);
  try { const t = SND.ctx.currentTime; s0.g.gain.cancelScheduledValues(t); s0.g.gain.setValueAtTime(Math.max(s0.g.gain.value, 0.0001), t); s0.g.gain.exponentialRampToValueAtTime(0.0001, t + fade); setTimeout(() => { try { s0.g.disconnect(); } catch (e) {} }, fade * 1000 + 200); } catch (e) {}
};
// Which music plays on which screen.
SND.ROUTE_MOOD = { home: 'menu', modules: 'menu', status: 'progress', missions: 'progress', mission: 'progress', briefing: 'progress', archive: 'menu',
  finance: 'calm', calendar: 'calm', reports: 'calm', timeline: 'calm', settings: 'calm', plans: 'calm', habits: 'calm', rituals: 'calm', mind: 'calm', tasks: 'menu',
  learning: 'progress', health: 'progress', gallery: 'menu', insights: 'calm', advisor: 'calm', checkin: 'calm' };
SND.forRoute = (name, arg) => SND.music(name === 'boss' && A.ARENAS[arg] ? 'boss:' + arg : SND.ROUTE_MOOD[name] || 'menu');
// The first tap anywhere unlocks audio (a browser rule) and starts the current music.
document.addEventListener('pointerdown', () => { if (!SND.ctx || SND.ctx.state === 'suspended') SND.unlock(); }, { passive: true });

/* ---------- voice (on-device text-to-speech) ---------- */
SND.VOICES = { shadow: { pitch: 0.2, rate: 0.72, volume: 0.9 }, guide: { pitch: 1.15, rate: 0.86, volume: 1 },
  system: { pitch: 0.85, rate: 1.02, volume: 0.9 }, hero: { pitch: 1.05, rate: 0.96, volume: 1 }, narr: { pitch: 0.9, rate: 0.88, volume: 0.95 } };
SND.voice = () => {
  const ss = window.speechSynthesis; if (!ss || !ss.getVoices) return null;
  const vs = ss.getVoices().filter(v => /^en/i.test(v.lang)); if (!vs.length) return null;
  return vs.find(v => v.localService && /en[-_]US/i.test(v.lang)) || vs.find(v => v.localService) || vs[0];
};
SND.canSpeak = () => !!(window.speechSynthesis && window.SpeechSynthesisUtterance);
// Resolves when the line has been spoken, or after a reading-time fallback when speech is off or unavailable.
SND.say = (text, kind = 'guide', fast = false) => new Promise(res => {
  const est = fast ? 0 : 700 + text.length * 55;
  if (!SND.voiceOn() || !SND.canSpeak()) return setTimeout(res, est);
  let doneT; const done = () => { clearTimeout(doneT); res(); };
  doneT = setTimeout(done, fast ? 0 : est * 2 + 2500);
  try {
    const u = new window.SpeechSynthesisUtterance(text), v = SND.voice(), p = SND.VOICES[kind] || SND.VOICES.guide;
    if (v) u.voice = v; u.lang = (v && v.lang) || 'en-US'; u.pitch = p.pitch; u.rate = p.rate; u.volume = A.clamp(p.volume * SND.vol('voice'), 0, 1);
    u.onend = done; u.onerror = done; window.speechSynthesis.speak(u);
  } catch (e) { done(); }
});
SND.hush = () => { try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {} };
