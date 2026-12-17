/* ===== MODULE: fx — reward and failure scenes, particles, ripples, haptics, screen transitions ===== */
const FX = A.fx = { queue: [], busy: false, timer: null };
FX.mode = () => (A.state && A.state.settings && A.state.settings.motion) || 'full';
FX.on = () => FX.mode() !== 'off';
FX.buzz = pattern => { try { if (A.state.settings.haptics !== false && navigator.vibrate) navigator.vibrate(pattern); } catch (e) {} };
FX.applyMode = () => { const m = FX.mode(); document.body.classList.toggle('m-reduced', m === 'reduced'); document.body.classList.toggle('m-off', m === 'off'); };

// Bursts of small glowing particles from a point (DOM spans, no canvas).
FX.burst = (x, y, color = 'var(--blue)', n = 18) => {
  if (FX.mode() !== 'full') return;
  const root = document.createElement('div'); root.className = 'burst'; root.style.left = x + 'px'; root.style.top = y + 'px';
  for (let i = 0; i < n; i++) { const p = document.createElement('i'), a = (Math.PI * 2 * i) / n + Math.random() * 0.4, d = 40 + Math.random() * 70;
    p.style.setProperty('--dx', Math.cos(a) * d + 'px'); p.style.setProperty('--dy', Math.sin(a) * d + 'px'); p.style.background = color; p.style.animationDelay = (Math.random() * 60) + 'ms'; root.appendChild(p); }
  document.body.appendChild(root); setTimeout(() => root.remove(), 1100);
};
FX.center = () => [window.innerWidth / 2 || 180, (window.innerHeight || 640) * 0.38];
// Number count-up inside an overlay.
FX.count = (el, to, ms = 700) => {
  if (!el) return; if (!FX.on() || to <= 0) { el.textContent = to; return; }
  const t0 = Date.now(), tick = () => { const k = Math.min(1, (Date.now() - t0) / ms); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) setTimeout(tick, 30); };
  tick();
};

/* ---------- the scene queue: one overlay at a time ---------- */
FX.push = (kind, data) => { FX.queue.push({ kind, data }); if (!FX.busy) FX.next(); };
FX.next = () => {
  clearTimeout(FX.timer); const box = $('fx'); if (!box) return;
  const it = FX.queue.shift();
  if (!it) { box.innerHTML = ''; FX.busy = false; return; }
  FX.busy = true; const sc = FX.scenes[it.kind]; if (!sc) return FX.next();
  box.innerHTML = `<div class="scene scene-${it.kind}" role="dialog" aria-live="assertive" onclick="if(event.target===this&&this.dataset.tap)ASC.fx.next()">${sc.html(it.data)}</div>`;
  const el = box.firstChild; if (sc.tapToClose) el.dataset.tap = '1';
  if (sc.after) sc.after(it.data, el);
  if (A.sound) A.sound.play(it.kind);
  if (sc.auto) FX.timer = setTimeout(FX.next, FX.on() ? sc.auto : Math.min(sc.auto, 1600));
};
FX.clear = () => { FX.queue = []; FX.next(); };
const statGrid = stats => stats && stats.length ? `<div class="sc-stats">${stats.map(([l, v, n]) => `<div><span>${esc(l)}</span><b>${esc(v)}</b>${n ? `<i>${esc(n)}</i>` : ''}</div>`).join('')}</div>` : '';
FX.scenes = {
  complete: {
    html: d => `<div class="sc-card win">
      <div class="sc-stamp">${I('check', 34)}</div>
      <div class="eyebrow gold">${esc(d.kicker || 'Mission complete')}</div>
      <h2 class="sc-title">${esc(d.title)}</h2>
      ${d.granted > 0 ? `<div class="sc-exp">+<b data-count="${d.granted}">0</b> EXP${d.verified ? '<span class="pill green">VERIFIED</span>' : ''}</div>` : `<div class="sc-exp dim small">${esc(d.note || 'No EXP this time')}</div>`}
      <div class="sc-gains">
        ${d.attr ? `<div class="gain">${esc(A.ATTRS[d.attr] || d.attr)} <b>+${E.fmtAttr(d.attrGain || 0)}</b><span class="mono dim">→ ${E.fmtAttr(d.attrNow || 0)}</span></div>` : ''}
        ${d.streak ? `<div class="gain">Streak <b>${d.streak} day${d.streak === 1 ? '' : 's'}</b></div>` : ''}
        ${d.damage ? `<div class="gain red">${esc(d.damage.foe)} <b>−${d.damage.dealt} HP</b></div>` : ''}
      </div>
      ${d.summary ? `<div class="small muted" style="margin-top:6px">${esc(d.summary)}</div>` : ''}
      ${statGrid(d.stats)}
      ${d.benefit ? `<div class="sc-benefit">${I('spark', 16)}<span>${esc(d.benefit)}</span></div>` : ''}
      ${d.quote ? `<blockquote class="sc-quote">“${esc(d.quote)}”</blockquote>` : ''}
      <button class="btn primary block" type="button" onclick="ASC.fx.next()">${esc(d.cta || 'Continue')}</button></div>`,
    after: (d, el) => { FX.count(el.querySelector('[data-count]'), d.granted || 0); FX.burst(...FX.center(), 'var(--gold)', 26); FX.buzz([18, 40, 30]); }
  },
  fail: {
    html: d => `<div class="sc-card lose"><div class="sc-glitch" data-t="MISSION FAILED">MISSION FAILED</div>
      <h2 class="sc-title">${esc(d.title)}</h2><div class="small muted">${d.why === 'gave up' ? 'You let this one go.' : 'The time ran out.'}</div>
      ${d.sin ? `<div class="sc-taunt"><span class="eyebrow" style="color:${d.sin.color}">${esc(d.sin.name)}</span><p>“${esc(d.line)}”</p></div>` : ''}
      ${d.healed ? `<div class="gain red">${esc(d.foe || 'The enemy')} recovers <b>+${d.healed} HP</b></div>` : ''}
      <p class="small muted">A failure only counts if you stop. The next mission is already waiting.</p>
      <button class="btn block" type="button" onclick="ASC.fx.next()">Rise again</button></div>`,
    after: () => FX.buzz([80, 60, 80])
  },
  ach: { auto: 2600, tapToClose: true,
    html: d => `<div class="sc-card medal"><div class="sc-medal">${I(d.icon || 'trophy', 34)}</div><div class="eyebrow gold">Achievement unlocked</div><h2 class="sc-title">${esc(d.name)}</h2>${d.title ? `<div class="small gold">Title earned: “${esc(d.title)}”</div>` : ''}</div>`,
    after: () => { FX.burst(...FX.center(), 'var(--gold)', 22); FX.buzz(30); } },
  level: { auto: 2600, tapToClose: true,
    html: d => `<div class="levelup-x"><div class="eyebrow gold">System · level up</div><div class="big">LV ${d.level}</div><div class="muted small">Rank ${E.rank(d.level)} · keep going, Player.</div></div>`,
    after: () => { FX.burst(...FX.center(), 'var(--gold)', 34); FX.buzz([20, 30, 20, 30, 60]); } },
  foe: { auto: 3000, tapToClose: true,
    html: d => { const sin = A.SIN[d.sin]; return `<div class="sc-card foe" style="--sin:${sin.color}"><div class="sc-slash"></div><div class="eyebrow" style="color:${sin.color}">${d.bossDefeated ? 'Sin defeated' : esc(d.kind) + ' defeated'}</div>
      <h2 class="sc-title">${esc(d.foe)}</h2><p class="small muted">${esc(d.bossDefeated ? sin.defeat : d.next ? 'Next: ' + d.next : '')}</p>${d.bossDefeated ? '<div class="sc-exp">+<b>200</b> EXP</div>' : ''}</div>`; },
    after: d => { FX.burst(...FX.center(), A.SIN[d.sin].color, 30); FX.buzz([40, 30, 90]); } },
  intro: { tapToClose: false,
    html: d => `<div class="sc-card foe" style="--sin:${d.sin.color}"><div class="eyebrow" style="color:${d.sin.color}">A Sin awakens</div><h2 class="sc-title">${esc(d.sin.name)}</h2><div class="small" style="color:${d.sin.color}">${esc(d.sin.title)}</div>
      <p class="sc-quote">“${esc(d.sin.intro)}”</p><p class="small muted">Every mission you complete strikes its servants. Missions in ${esc(d.sin.cats.map(c => A.CATS[c].name).join(', '))} hit hardest.</p>
      <button class="btn primary block" type="button" onclick="ASC.fx.next()">Face it</button></div>` }
};

/* ---------- ripple on every press ---------- */
document.addEventListener('pointerdown', e => {
  if (FX.mode() === 'off') return;
  const b = e.target && e.target.closest && e.target.closest('button,.tap'); if (!b || b.disabled) return;
  const r = b.getBoundingClientRect(), s = document.createElement('span'), size = Math.max(r.width, r.height) * 1.4;
  s.className = 'rip'; s.style.width = s.style.height = size + 'px'; s.style.left = (e.clientX - r.left - size / 2) + 'px'; s.style.top = (e.clientY - r.top - size / 2) + 'px';
  if (getComputedStyle(b).position === 'static') b.style.position = 'relative';
  b.classList.add('has-rip'); b.appendChild(s); setTimeout(() => s.remove(), 600);
}, { passive: true });

/* ---------- screen transitions ---------- */
FX.ORDER = ['home', 'missions', 'modules', 'status'];
FX.enter = (view, from, to) => {
  if (!view) return; view.classList.remove('enter-fwd', 'enter-back', 'enter-up');
  if (!FX.on()) return;
  const a = FX.ORDER.indexOf(from), b = FX.ORDER.indexOf(to);
  const cls = a >= 0 && b >= 0 ? (b >= a ? 'enter-fwd' : 'enter-back') : b < 0 ? 'enter-fwd' : 'enter-back';
  void view.offsetWidth; view.classList.add(from === to ? 'enter-up' : cls);
};

/* ---------- teleport: streaks of light, a flash, then the new screen fades in ---------- */
FX.warpLines = n => Array.from({ length: n }, (_, i) => `<i style="--a:${(i * 360 / n + (i * 37) % 9).toFixed(1)}deg;--l:${35 + (i * 53) % 60}vmax;--t:${(0.5 + (i * 17 % 10) / 14).toFixed(2)}s;--w:${1 + i % 3}px;--dl:${((i * 13) % 10 / 20).toFixed(2)}s"></i>`).join('');
FX.teleport = () => {
  if (!FX.on()) return; if (A.sound) A.sound.play('warp');
  const d = document.createElement('div'); d.className = 'tele'; d.innerHTML = `<div class="warp">${FX.warpLines(40)}</div><div class="tele-flash"></div>`;
  document.body.appendChild(d); FX.buzz([15, 20, 15, 20, 70]); setTimeout(() => d.remove(), 1500);
};
FX.arrive = () => {
  if (!FX.on()) return; const d = document.createElement('div'); d.className = 'arrive'; d.innerHTML = '<i></i>';
  document.body.appendChild(d); setTimeout(() => d.remove(), 1600);
};
// Slow motes of light drifting behind every screen (Full animations only).
FX.ambient = () => {
  return; // v5.1: the drifting dots read as stray marks over the panels, so they are gone.
  if (document.getElementById('amb')) return; const d = document.createElement('div'); d.id = 'amb'; d.setAttribute('aria-hidden', 'true');
  d.innerHTML = Array.from({ length: 16 }, (_, i) => `<i style="--x:${(i * 61) % 100}%;--t:${14 + (i * 7) % 12}s;--dl:-${(i * 3.7).toFixed(1)}s;--z:${(0.5 + (i % 4) * 0.35).toFixed(2)}"></i>`).join('');
  document.body.insertBefore(d, document.body.firstChild);
};
