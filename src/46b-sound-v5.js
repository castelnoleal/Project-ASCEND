/* ===== MODULE: sound v5 — a fuller score, cinematic effects and button clicks =====
   Still 100% generated on the device with the Web Audio API: no audio files, no third-party music.
   The score now has layers (pad, bass, plucked arpeggio, an occasional lead line and drums) that play through a
   generated reverb and an echo. Each Sin has its own instrument colour and rhythm. Buttons click. */
(() => {
const mtof = n => 440 * Math.pow(2, (n - 69) / 12);

/* ---------- shared space: a reverb made from decaying noise, and an echo ---------- */
SND.space = () => {
  const c = SND.ctx; if (!c) return null; if (SND._space !== undefined) return SND._space;
  try {
    const len = Math.floor(c.sampleRate * 2.6), ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    // music reverb
    const mConv = c.createConvolver(); mConv.buffer = ir; const mIn = c.createGain(), mOut = c.createGain(); mOut.gain.value = 0.9;
    mIn.connect(mConv); mConv.connect(mOut); mOut.connect(SND.bus.music);
    // effects reverb (quieter)
    const sConv = c.createConvolver(); sConv.buffer = ir; const sIn = c.createGain(), sOut = c.createGain(); sOut.gain.value = 0.35;
    sIn.connect(sConv); sConv.connect(sOut); sOut.connect(SND.bus.sfx);
    // a filtered echo for the music, which also feeds the reverb
    const dly = c.createDelay(1.5), fb = c.createGain(), dOut = c.createGain(), dFilt = c.createBiquadFilter();
    dly.delayTime.value = 0.42; dFilt.type = 'lowpass'; dFilt.frequency.value = 2400; fb.gain.value = 0.32; dOut.gain.value = 0.5;
    dly.connect(dFilt); dFilt.connect(fb); fb.connect(dly); dFilt.connect(dOut); dOut.connect(SND.bus.music); dOut.connect(mIn);
    SND._space = { mIn, sIn, dly };
  } catch (e) { SND._space = null; }
  return SND._space;
};

/* ---------- effects: richer versions plus new ones ---------- */
const tone = (f, dur, o = {}) => SND.tone(f, dur, o);
const nz = (dur, o = {}) => SND.noise(dur, o);
const wet = (f, dur, o = {}) => { const sp = SND.space(); SND.tone(f, dur, Object.assign({}, o, { bus: sp ? sp.sIn : undefined })); SND.tone(f, dur, o); };
const arp = (notes, step, o) => notes.forEach((nn, i) => SND.tone(nn, o.dur || 0.5, Object.assign({}, o, { at: (o.at || 0) + i * step })));
// A kick and a hit made from a falling sine and a burst of noise.
const thud = (at = 0, v = 0.16) => { tone(140, 0.45, { to: 38, vol: v, at, attack: 0.004 }); nz(0.12, { from: 2400, to: 300, vol: v * 0.5, attack: 0.003, at, type: 'lowpass' }); };
const SIG = {
  sloth: () => { tone(98, 3.2, { type: 'sine', to: 73, vol: 0.12, attack: 1 }); wet(392, 2.6, { vol: 0.03, to: 294, attack: 0.8 }); nz(3, { from: 800, to: 200, q: 0.5, vol: 0.05, attack: 1.5, type: 'lowpass' }); },
  gluttony: () => { [0, 0.18, 0.36].forEach(at => { thud(at, 0.12); tone(110, 0.2, { type: 'square', vol: 0.05, at, to: 70 }); }); wet(220, 1.4, { type: 'sawtooth', vol: 0.04, at: 0.5, to: 165 }); },
  greed: () => { [0, 0.1, 0.2, 0.34, 0.52].forEach((at, i) => { wet(2093 + i * 140, 0.6, { vol: 0.035, at }); tone(4186, 0.18, { vol: 0.012, at }); }); tone(65, 1.6, { type: 'triangle', vol: 0.1, at: 0.6 }); },
  envy: () => { [0, 0.07, 0.14].forEach((at, i) => nz(0.5, { from: 6000 - i * 900, to: 2500, q: 6, vol: 0.05, at, attack: 0.005 })); wet(622, 2, { type: 'triangle', vol: 0.04, at: 0.3, detune: 18 }); wet(659, 2, { type: 'triangle', vol: 0.035, at: 0.3 }); },
  wrath: () => { nz(1.2, { from: 200, to: 4000, vol: 0.12, attack: 0.6, q: 0.6 }); thud(0.6, 0.2); tone(55, 1.4, { type: 'sawtooth', vol: 0.12, at: 0.6, to: 41 }); nz(0.8, { from: 3000, to: 200, vol: 0.1, at: 0.62, attack: 0.005 }); },
  lust: () => { arp([659, 784, 988, 1175, 988], 0.16, { type: 'sine', vol: 0.05, dur: 1.2, attack: 0.08 }); wet(330, 2.6, { type: 'triangle', vol: 0.04, attack: 0.9 }); },
  pride: () => { [0, 0.5].forEach(at => thud(at, 0.16)); [[262, 330, 392], [294, 370, 440]].forEach((ch, j) => ch.forEach(f => wet(f, 1.4, { type: 'sawtooth', vol: 0.03, at: 0.9 + j * 0.6, attack: 0.08 }))); wet(1568, 2.4, { vol: 0.03, at: 1.6 }); }
};
Object.assign(SND.fx, {
  // button clicks: a tiny tick, a brighter one for main actions, a soft one for tabs and a low one for destructive actions
  click: () => { nz(0.03, { from: 4200, to: 2600, q: 2.5, vol: 0.05, attack: 0.002 }); tone(1650, 0.04, { type: 'triangle', vol: 0.025, to: 1200, attack: 0.002 }); },
  clickHi: () => { nz(0.03, { from: 5200, to: 3000, q: 3, vol: 0.05, attack: 0.002 }); tone(1319, 0.06, { type: 'triangle', vol: 0.035, attack: 0.002 }); tone(1976, 0.09, { type: 'sine', vol: 0.025, at: 0.035, attack: 0.002 }); },
  nav: () => { tone(880, 0.05, { type: 'sine', vol: 0.03, to: 1100, attack: 0.003 }); nz(0.025, { from: 3000, to: 1800, q: 2, vol: 0.025, attack: 0.002 }); },
  clickLo: () => { tone(330, 0.08, { type: 'triangle', vol: 0.05, to: 220, attack: 0.003 }); nz(0.04, { from: 1600, to: 600, q: 2, vol: 0.04, attack: 0.002 }); },
  toggle: () => { tone(1047, 0.04, { type: 'square', vol: 0.02, attack: 0.002 }); tone(1568, 0.05, { type: 'triangle', vol: 0.03, at: 0.03, attack: 0.002 }); },
  // richer rewards
  complete: () => { thud(0, 0.08); arp([523, 659, 784, 1047], 0.075, { type: 'triangle', vol: 0.1, dur: 0.5 }); wet(1568, 1.2, { vol: 0.05, at: 0.3 }); wet(2093, 1, { vol: 0.025, at: 0.38 }); nz(0.5, { from: 3000, to: 9000, vol: 0.025, at: 0.25, attack: 0.05, type: 'highpass' }); },
  exp: () => { arp([1319, 1568, 1976, 2637], 0.045, { type: 'triangle', vol: 0.045, dur: 0.3 }); },
  level: () => { nz(1, { from: 300, to: 7000, vol: 0.05, attack: 0.8 }); thud(0.85, 0.14); arp([392, 523, 659, 784, 1047, 1319], 0.07, { type: 'triangle', vol: 0.1, dur: 0.7, at: 0.35 }); [523, 659, 784, 1047].forEach(f => wet(f, 2.2, { type: 'sawtooth', vol: 0.018, at: 0.85, attack: 0.05 })); },
  // cinematic
  anomaly: () => { [0, 0.12, 0.3, 0.38].forEach(at => tone(1760 + Math.random() * 400, 0.05, { type: 'square', vol: 0.03, at, attack: 0.002 })); nz(1.8, { from: 100, to: 600, q: 0.4, vol: 0.05, attack: 1.2, type: 'lowpass', at: 0.4 }); tone(49, 2.2, { type: 'sawtooth', vol: 0.07, attack: 1.4, at: 0.4 }); },
  boss: () => { tone(41, 3, { type: 'sawtooth', vol: 0.12, attack: 0.4 }); tone(43.6, 3, { type: 'sawtooth', vol: 0.08, attack: 0.4 }); [0, 0.9, 1.8].forEach(at => thud(at, 0.18)); nz(2.4, { from: 120, to: 2000, vol: 0.06, attack: 1.6, type: 'lowpass' }); },
  encounter: () => { thud(0, 0.14); tone(98, 1, { type: 'sawtooth', vol: 0.08, to: 73 }); nz(0.7, { from: 2400, to: 300, vol: 0.06, attack: 0.01 }); },
  attack: () => { nz(0.22, { from: 7000, to: 500, vol: 0.13, attack: 0.004, q: 0.6 }); nz(0.22, { from: 6000, to: 400, vol: 0.09, attack: 0.004, q: 0.6, at: 0.09 }); thud(0.1, 0.16); },
  phase: () => { nz(1.4, { from: 150, to: 7000, vol: 0.07, attack: 1.1 }); tone(55, 1.6, { type: 'sawtooth', vol: 0.1, to: 110, attack: 0.9 }); thud(1.3, 0.22); nz(0.6, { from: 4000, to: 200, vol: 0.1, at: 1.3, attack: 0.004 }); },
  victory: () => { thud(0, 0.14); arp([523, 659, 784], 0.11, { type: 'square', vol: 0.05, dur: 0.3 }); arp([1047, 1047, 1175, 1319], 0.13, { type: 'triangle', vol: 0.08, dur: 0.55, at: 0.38 }); [523, 659, 784, 1047].forEach(f => wet(f, 2.8, { type: 'sawtooth', vol: 0.02, at: 0.95, attack: 0.1 })); },
  famUp: () => { arp([784, 988, 1175, 1568], 0.09, { type: 'sine', vol: 0.06, dur: 0.9, attack: 0.02 }); wet(2349, 1.6, { vol: 0.025, at: 0.4 }); },
  rally: () => { arp([587, 740, 880], 0.08, { type: 'triangle', vol: 0.07, dur: 0.5 }); wet(1175, 1, { vol: 0.04, at: 0.24 }); },
  coop: () => { [[523, 659], [587, 740], [659, 831]].forEach((p, i) => p.forEach(f => tone(f, 0.5, { type: 'triangle', vol: 0.05, at: i * 0.13 }))); wet(1319, 1.4, { vol: 0.04, at: 0.4 }); }
});
// The intro scene plays its own sounds (anomaly, then the Sin's unmasking); the familiar scene picks a happy or sad cue.
delete SND.ALIAS.intro;
Object.assign(SND.ROUTE_MOOD, { familiar: 'calm', social: 'menu', board: 'progress' });
const playV4 = SND.play;
SND.play = name => {
  const [k, arg] = String(name || '').split(':');
  if ((k === 'unmask' || k === 'stinger') && SIG[arg]) { if (!SND.sfxOn() || !SND.init()) return; try { if (k === 'unmask') { nz(0.6, { from: 8000, to: 300, vol: 0.1, attack: 0.004 }); thud(0, 0.2); } SIG[arg](); } catch (e) {} return; }
  playV4(name);
};

/* ---------- the score: layered loops for every mood and every Sin ---------- */
// Style for each mood: chord progression in scale steps, which layers play, and the drum pattern.
const STYLE = {
  opening: { prog: [0, 5, 3, 4], pad: 'sawtooth', bass: 'hold', arp: null, lead: false, drums: null, rev: 0.9 },
  menu: { prog: [0, 5, 3, 4], pad: 'triangle', bass: 'hold', arp: 'up', lead: true, drums: null, rev: 0.6 },
  calm: { prog: [0, 3, 5, 4], pad: 'sine', bass: 'hold', arp: 'slow', lead: true, drums: null, rev: 0.7 },
  progress: { prog: [0, 4, 5, 3], pad: 'triangle', bass: 'eighth', arp: 'up', lead: false, drums: 'light', rev: 0.45 },
  encounter: { prog: [0, 0, 5, 6], pad: 'sawtooth', bass: 'drive', arp: 'down', lead: false, drums: 'heavy', rev: 0.4 },
  victory: { prog: [0, 3, 4, 0], pad: 'sawtooth', bass: 'eighth', arp: 'up', lead: true, drums: 'march', rev: 0.6 },
  sloth: { prog: [0, 5, 0, 3], pad: 'sine', bass: 'hold', arp: 'slow', lead: false, drums: 'heart', rev: 1 },
  gluttony: { prog: [0, 3, 4, 3], pad: 'triangle', bass: 'bounce', arp: 'up', lead: false, drums: 'light', rev: 0.4, pluck: 'square' },
  greed: { prog: [0, 1, 5, 4], pad: 'triangle', bass: 'eighth', arp: 'bell', lead: true, drums: 'light', rev: 0.7 },
  envy: { prog: [0, 2, 0, 5], pad: 'triangle', bass: 'hold', arp: 'down', lead: true, drums: 'heart', rev: 0.8, detune: 16 },
  wrath: { prog: [0, 0, 1, 5], pad: 'sawtooth', bass: 'drive', arp: 'down', lead: false, drums: 'heavy', rev: 0.35 },
  lust: { prog: [0, 3, 1, 4], pad: 'sine', bass: 'bounce', arp: 'up', lead: true, drums: 'light', rev: 0.75, swing: 0.18 },
  pride: { prog: [0, 4, 5, 3], pad: 'sawtooth', bass: 'hold', arp: 'up', lead: true, drums: 'march', rev: 0.65 }
};
const DRUMS = { // 16 steps: k = kick, s = snare, h = hat
  light: { k: [0, 8], s: [], h: [4, 12] }, heavy: { k: [0, 3, 8, 10], s: [4, 12], h: [2, 6, 10, 14] }, march: { k: [0, 8], s: [4, 12, 14], h: [] }, heart: { k: [0, 2], s: [], h: [] }
};
SND.styleOf = name => name && name.startsWith('boss:') ? STYLE[name.slice(5)] || STYLE.encounter : STYLE[name] || STYLE.menu;
SND.music = name => {
  SND.mood = name || null;
  if (SND.song && SND.song.name === name) return SND.song;
  SND.stopMusic();
  const m = SND.moodOf(name), sty = SND.styleOf(name), c = SND.ctx; if (!m || !c || !SND.bus.music) return null;
  const sp = SND.space();
  let g; try {
    g = c.createGain(); g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(m.vol || 0.35, c.currentTime + 2.5); g.connect(SND.bus.music);
    if (sp) { const send = c.createGain(); send.gain.value = sty.rev || 0.5; g.connect(send); send.connect(sp.mIn); g._send = send; }
  } catch (e) { return null; }
  const beat = 60 / (m.bpm || 80), step = beat / 4, song = { name, m, sty, g, step: 0, next: c.currentTime + 0.1, voices: 0 };
  const deg = (i, oct = 0) => { const sc = m.scale, k = sc.length; return m.root + sc[((i % k) + k) % k] + 12 * (Math.floor(i / k) + oct); };
  const voice = (freq, at, dur, o) => { try {
    const osc = c.createOscillator(), vg = c.createGain(); osc.type = o.osc || 'sine'; osc.frequency.setValueAtTime(freq, at); if (o.detune) osc.detune.value = o.detune;
    if (o.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.2; lg.gain.value = freq * 0.006; l.connect(lg); lg.connect(osc.frequency); l.start(at); l.stop(at + dur + 0.05); }
    let node = osc; if (o.cut) { const f = c.createBiquadFilter(); f.type = o.band ? 'bandpass' : 'lowpass'; f.frequency.value = o.cut; if (o.q) f.Q.value = o.q; osc.connect(f); node = f; }
    vg.gain.setValueAtTime(0.0001, at); vg.gain.exponentialRampToValueAtTime(o.vol, at + (o.att || 0.01)); vg.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    node.connect(vg); vg.connect(o.out || g); osc.start(at); osc.stop(at + dur + 0.08); song.voices++;
  } catch (e) {} };
  const hit = (kind, at) => { try {
    if (kind === 'k') { const o = c.createOscillator(), vg = c.createGain(); o.frequency.setValueAtTime(150, at); o.frequency.exponentialRampToValueAtTime(42, at + 0.28); vg.gain.setValueAtTime(0.22, at); vg.gain.exponentialRampToValueAtTime(0.0001, at + 0.4); o.connect(vg); vg.connect(g); o.start(at); o.stop(at + 0.45); }
    else { const src = c.createBufferSource(), f = c.createBiquadFilter(), vg = c.createGain(); src.buffer = SND.noiseBuf(); f.type = kind === 'h' ? 'highpass' : 'bandpass'; f.frequency.value = kind === 'h' ? 7000 : 1800; f.Q.value = kind === 'h' ? 0.7 : 0.9;
      const d = kind === 'h' ? 0.05 : 0.18; vg.gain.setValueAtTime(kind === 'h' ? 0.05 : 0.11, at); vg.gain.exponentialRampToValueAtTime(0.0001, at + d); src.connect(f); f.connect(vg); vg.connect(g); src.start(at); src.stop(at + d + 0.02); }
    song.voices++;
  } catch (e) {} };
  // A short melody per mood, fixed so the theme is recognisable each time it returns.
  const seed = Array.from(String(name)).reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const motif = Array.from({ length: 8 }, (_, i) => [0, 2, 4, 1, 3, 5, 4, 2][(seed >> (i * 3)) % 8]);
  song.tick = () => {
    if (SND.song !== song) return;
    while (song.next < c.currentTime + 0.6) {
      const i = song.step, s16 = i % 16, bar = Math.floor(i / 16), root = sty.prog[bar % sty.prog.length];
      let at = song.next; if (sty.swing && s16 % 2) at += step * sty.swing;
      if (s16 === 0) {
        [0, 2, 4].forEach((t, j) => { voice(mtof(deg(root + t, 1)), at, beat * 4.4, { osc: sty.pad, vol: 0.032, att: beat * 1.4, cut: m.cut || 900, detune: (j - 1) * (sty.detune || 7) });
          voice(mtof(deg(root + t, 1)), at, beat * 4.4, { osc: sty.pad, vol: 0.022, att: beat * 1.6, cut: (m.cut || 900) * 0.8, detune: -(j - 1) * (sty.detune || 7) - 5 }); });
      }
      const B = sty.bass, bn = mtof(deg(root, -1));
      if ((B === 'hold' && s16 === 0) || (B === 'eighth' && s16 % 2 === 0) || (B === 'drive' && s16 % 2 === 0) || (B === 'bounce' && [0, 3, 6, 10].includes(s16))) {
        const len = B === 'hold' ? beat * 3.8 : beat * (B === 'bounce' ? 0.7 : 0.45);
        voice(bn, at, len, { osc: B === 'drive' ? 'sawtooth' : 'sine', vol: B === 'hold' ? 0.1 : 0.08, cut: B === 'drive' ? 520 : 0, att: 0.01 });
        if (B !== 'hold') voice(bn / 2, at, len, { osc: 'sine', vol: 0.06 });
      }
      if (sty.arp) {
        const every = sty.arp === 'slow' ? 4 : 2;
        if (s16 % every === 0) { const k = s16 / every, pat = sty.arp === 'down' ? [4, 2, 0, 2, 4, 5, 4, 2] : sty.arp === 'bell' ? [0, 4, 7, 4, 2, 6, 4, 9] : [0, 2, 4, 7, 4, 2, 5, 4];
          const f = mtof(deg(root + pat[k % pat.length], sty.arp === 'bell' ? 2 : 1)), out = sp ? sp.dly : null;
          voice(f, at, beat * (sty.arp === 'slow' ? 1.6 : 0.5), { osc: sty.pluck || (sty.arp === 'bell' ? 'sine' : 'triangle'), vol: 0.03, cut: 2600, att: 0.004 });
          if (out && k % 2 === 0) voice(f, at, beat * 0.4, { osc: 'triangle', vol: 0.012, out }); }
      }
      if (sty.lead && bar % 4 === 2 && s16 % 4 === 0) voice(mtof(deg(root + motif[(s16 / 4) + (bar % 8 === 2 ? 0 : 4)], 2)), at, beat * 0.9, { osc: 'sine', vol: 0.035, att: 0.04, vib: true });
      const D = DRUMS[sty.drums]; if (D) { if (D.k.includes(s16)) hit('k', at); if (D.s.includes(s16)) hit('s', at); if (D.h.includes(s16)) hit('h', at); }
      song.step++; song.next += step;
    }
  };
  SND.song = song; song.tick(); song.timer = setInterval(song.tick, 150);
  return song;
};

/* ---------- button clicks everywhere (can be switched off in Settings) ---------- */
SND.clickKind = el => {
  if (!el || el.disabled || el.dataset.nosfx != null) return null;
  if (el.closest('.nav')) return 'nav';
  if (el.classList.contains('danger') || el.classList.contains('red')) return 'clickLo';
  if (el.classList.contains('primary') || el.classList.contains('gold')) return 'clickHi';
  if (el.matches('input[type=checkbox],input[type=radio],.seg button')) return 'toggle';
  return 'click';
};
document.addEventListener('click', e => {
  const el = e.target && e.target.closest && e.target.closest('button,.btn,[role=button],.item.tap,.tap,input[type=checkbox],input[type=radio]');
  if (!el || !A.state || !A.state.settings || A.state.settings.clickSound === false) return;
  const k = SND.clickKind(el); if (k) SND.play(k);
}, true);
})();
