/* ===== MODULE: fx v4 — weather, enemy art, boss intros, encounters, attacks, phases, mission acceptance,
   System notices. Electric blue is the System, crimson the enemy, gold the reward. =====
   Weather runs on a canvas only with Full animations; Reduced and Off show still scenes. */

/* ---------- weather on a canvas: storm (rain and ash), mist, embers, coins, shards, petals, stars ---------- */
FX.weather = (cv, o = {}) => {
  if (!cv || FX.mode() !== 'full') return () => {};
  let ctx = null; try { ctx = cv.getContext && cv.getContext('2d'); } catch (e) {} if (!ctx) return () => {};
  const dpr = Math.min(1.5, window.devicePixelRatio || 1), kind = o.kind || 'storm', color = o.color || '#9fb4d8';
  let W = 0, H = 0, raf = 0, stopped = false;
  const size = () => { W = cv.clientWidth || window.innerWidth || 360; H = cv.clientHeight || window.innerHeight || 640; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  size();
  const R = Math.random, N = { storm: 110, mist: 14, embers: 46, coins: 30, shards: 34, petals: 30, stars: 60 }[kind] || 60;
  const mk = () => ({ x: R() * W, y: R() * H, v: 0.4 + R(), s: 0.5 + R() * 1.5, a: R() * Math.PI * 2, o: 0.2 + R() * 0.6 });
  const ps = Array.from({ length: N }, mk), ash = kind === 'storm' ? Array.from({ length: 26 }, mk) : [];
  const draw = () => {
    if (stopped || !cv.isConnected) return;
    if (!document.hidden) {
      ctx.clearRect(0, 0, W, H);
      for (const p of ps) {
        if (kind === 'storm') { ctx.strokeStyle = `rgba(170,190,225,${p.o * 0.55})`; ctx.lineWidth = p.s * 0.7; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 3, p.y + 14 + p.v * 8); ctx.stroke(); p.y += 9 + p.v * 7; p.x -= 1.6; }
        else if (kind === 'mist') { const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 90 * p.s); g.addColorStop(0, `rgba(160,170,220,${0.06 * p.o})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(p.x - 140, p.y - 140, 280, 280); p.x += 0.15 * p.v; }
        else if (kind === 'embers') { ctx.fillStyle = `rgba(255,${120 + (p.a * 20 | 0)},60,${p.o})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 7); ctx.fill(); p.y -= 0.6 + p.v; p.x += Math.sin((p.a += 0.03)) * 0.6; }
        else if (kind === 'coins') { ctx.fillStyle = `rgba(246,198,91,${p.o})`; ctx.save(); ctx.translate(p.x, p.y); ctx.scale(Math.abs(Math.sin((p.a += 0.06))), 1); ctx.beginPath(); ctx.arc(0, 0, 2 + p.s, 0, 7); ctx.fill(); ctx.restore(); p.y += 0.8 + p.v; }
        else if (kind === 'shards') { ctx.strokeStyle = `rgba(110,240,180,${p.o})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 3, p.y + 7); ctx.stroke(); p.y += 0.7 + p.v; p.x += Math.sin((p.a += 0.02)) * 0.4; }
        else if (kind === 'petals') { ctx.fillStyle = `rgba(214,130,255,${p.o})`; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate((p.a += 0.02)); ctx.fillRect(-3, -1.5, 6, 3); ctx.restore(); p.y += 0.5 + p.v * 0.6; p.x += Math.sin(p.a) * 0.8; }
        else { const tw = 0.5 + 0.5 * Math.sin((p.a += 0.04)); ctx.fillStyle = `rgba(150,220,255,${p.o * tw})`; ctx.fillRect(p.x, p.y, p.s, p.s); }
        if (p.y > H + 20) { p.y = -20; p.x = R() * W * 1.2; } if (p.y < -30) { p.y = H + 20; p.x = R() * W; } if (p.x < -160) p.x = W + 140; if (p.x > W + 160) p.x = -140;
      }
      for (const a of ash) { ctx.fillStyle = `rgba(200,200,210,${a.o * 0.5})`; ctx.fillRect(a.x, a.y, a.s * 1.4, a.s * 1.4); a.y += 0.3 + a.v * 0.3; a.x += Math.sin((a.a += 0.01)) * 0.5 + 0.2; if (a.y > H) { a.y = -5; a.x = R() * W; } }
    }
    raf = (window.requestAnimationFrame || (f => setTimeout(f, 33)))(draw);
  };
  draw();
  return () => { stopped = true; try { (window.cancelAnimationFrame || clearTimeout)(raf); } catch (e) {} };
};

/* ---------- enemy art: silhouette with glowing eyes, tinted by its Sin ---------- */
U.foeArt = (foe, sin, cls = '') => {
  const shape = (foe && foe.shape) || 'shade', eyes = A.EYES[shape] || [];
  return `<svg class="foe-art ${cls}" style="--sin:${sin.color}" viewBox="0 0 100 120" role="img" aria-label="${esc(foe.name)}"><defs><radialGradient id="fa-${esc(shape)}" cx="50%" cy="30%" r="80%"><stop offset="0" stop-color="${sin.color}" stop-opacity=".45"/><stop offset=".55" stop-color="#0b0710"/><stop offset="1" stop-color="#000"/></radialGradient></defs>
    <path class="fa-body" d="${A.SHAPES[shape]}" fill="url(#fa-${esc(shape)})"/>${eyes.map(([x, y]) => `<circle class="fa-eye" cx="${x}" cy="${y}" r="2.8"/>`).join('')}</svg>`;
};
U.threatBadge = t => `<span class="threat t-${esc(String(t).toLowerCase())}">THREAT ${esc(t)}</span>`;
const arenaBg = sin => { const a = A.ARENAS[sin.id]; return `background:radial-gradient(120% 80% at 50% 0%,${a.sky[0]},${a.sky[1]} 70%)`; };

/* ---------- System notice: a holographic banner from the top ---------- */
FX.notice = (text, kind = 'sys') => {
  const n = document.createElement('div'); n.className = 'sys-notice n-' + kind; n.setAttribute('role', 'status');
  n.innerHTML = `<span class="sn-k">${kind === 'enemy' ? 'WARNING' : kind === 'gold' ? 'REWARD' : 'SYSTEM'}</span><span>${esc(text)}</span>`;
  document.body.appendChild(n); if (A.sound) A.sound.play('notice'); setTimeout(() => n.classList.add('out'), 3200); setTimeout(() => n.remove(), 3700);
};
FX.shake = () => { if (FX.mode() !== 'full') return; const v = $('view'); if (!v) return; v.classList.remove('shake'); void v.offsetWidth; v.classList.add('shake'); };

/* ---------- scenes ---------- */
const startWeather = (el, sin) => { const cv = el.querySelector('canvas.sc-weather'); if (cv) FX.weather(cv, { kind: A.ARENAS[sin.id].weather === 'mist' ? 'mist' : A.ARENAS[sin.id].weather }); };
Object.assign(FX.scenes, {
  // A Sin's entrance: arena, silhouette, name and title, threat class, health bar, dialogue, attacks.
  intro: { tapToClose: false,
    html: d => { const sin = d.sin, a = A.ARENAS[sin.id], foes = E.foes(sin), boss = foes[4];
      return `<div class="boss-intro" style="--sin:${sin.color};${arenaBg(sin)}"><canvas class="sc-weather" aria-hidden="true"></canvas>
      <div class="bi-arena eyebrow">${esc(a.arena)}</div>
      <div class="bi-art">${U.foeArt(boss, sin, 'big')}</div>
      <div class="bi-name"><div class="eyebrow" style="color:${sin.color}">A Sin awakens</div><h2 class="sc-title">${esc(sin.name)}</h2><div class="bi-title" style="color:${sin.color}">${esc(sin.title)}</div>${U.threatBadge(boss.threat)}</div>
      <div class="bi-hp"><span>${esc(foes[0].name)} leads the attack</span>${U.bar(100, 'hp')}</div>
      <p class="sc-quote bi-line">“${esc(sin.intro)}”</p>
      <div class="bi-atk">${a.attacks.map(x => `<span>${esc(x)}</span>`).join('')}</div>
      <p class="small muted">Its servants come first. Missions in ${esc(sin.cats.map(c => (A.CATS[c] || { name: c }).name).join(', '))} hit hardest.</p>
      <button class="btn primary block" type="button" onclick="ASC.fx.next()">Face it</button></div>`; },
    after: (d, el) => { startWeather(el, d.sin); FX.buzz([60, 40, 120]); if (A.sound) A.sound.play('boss'); } },
  // The next enemy steps forward: underling, elite or companion.
  encounter: { tapToClose: true, auto: 4200,
    html: d => { const sin = A.SIN[d.sin], f = d.foe;
      return `<div class="sc-card encounter" style="--sin:${sin.color}"><div class="enc-art">${U.foeArt(f, sin)}</div>
      <div class="eyebrow" style="color:${sin.color}">${esc(f.kind === 'Companion' ? 'Companion appears' : f.kind === 'Elite' ? 'Elite underling appears' : f.kind === 'Sin' ? 'The Sin itself' : 'Underling appears')}</div>
      <h2 class="sc-title">${esc(f.name)}</h2><div class="small" style="color:${sin.color}">${esc(f.cls)} · ${U.threatBadge(f.threat)}</div>
      <p class="small muted" style="margin:8px 0 4px">${esc(f.rel)}</p>
      <div class="enc-atk"><b>${esc(f.attack)}</b><span>${esc(f.move)}</span></div>
      <div class="small mono dim">${f.hp} HP</div></div>`; },
    after: () => FX.buzz([30, 30, 60]) },
  // An enemy attacks: a new timed mission arrives.
  attack: { tapToClose: true, auto: 3600,
    html: d => { const sin = A.SIN[d.sin]; return `<div class="sc-card attack" style="--sin:${sin.color}"><div class="atk-slash"></div><div class="eyebrow red">Enemy attack</div>
      <h2 class="sc-title">${esc(d.foe)}</h2><div class="small" style="color:${sin.color}">uses ${esc(d.attack)}</div>
      <p class="small" style="margin-top:10px">${esc(d.title)}</p><div class="small mono red">${esc(d.left)}</div></div>`; },
    after: () => { FX.shake(); FX.buzz([50, 30, 50]); } },
  // A Sin enters a new phase at two thirds and one third of its health.
  phase: { tapToClose: true, auto: 3400,
    html: d => { const sin = A.SIN[d.sin]; return `<div class="sc-card phase" style="--sin:${sin.color}"><div class="eyebrow" style="color:${sin.color}">Phase ${d.phase} of 3</div>
      <h2 class="sc-title">${esc(sin.name)} grows stronger</h2><p class="sc-quote">“${esc(d.line)}”</p><div class="small muted">New attack: ${esc(A.ARENAS[sin.id].attacks[d.phase - 1])}</div></div>`; },
    after: () => { FX.shake(); FX.buzz([80, 40, 80]); } },
  // Mission accepted: a stamp and the objective revealed line by line.
  accept: { tapToClose: true, auto: 3600,
    html: d => `<div class="sc-card accept"><div class="acc-stamp">MISSION ACCEPTED</div><h2 class="sc-title">${esc(d.title)}</h2>
      <div class="acc-lines">${(d.lines || []).map((l, i) => `<div style="--k:${i}">${esc(l)}</div>`).join('')}</div></div>`,
    after: (d, el) => { FX.burst(...FX.center(), 'var(--blue)', 24); FX.buzz([20, 30, 40]); } }
});
// Defeat scenes show the enemy breaking apart; a Sin's fall plays the victory sequence.
const foeSceneV3 = FX.scenes.foe;
FX.scenes.foe = Object.assign({}, foeSceneV3, {
  html: d => { const sin = A.SIN[d.sin], f = (E.foes(sin).find(x => x.name === d.foe)) || { name: d.foe, shape: 'shade' };
    return `<div class="sc-card foe ${d.bossDefeated ? 'victory' : ''}" style="--sin:${sin.color}"><div class="sc-slash"></div><div class="foe-break">${U.foeArt(f, sin)}</div>
      <div class="eyebrow" style="color:${d.bossDefeated ? 'var(--gold)' : sin.color}">${d.bossDefeated ? 'Victory · Sin defeated' : esc(d.kind) + ' defeated'}</div>
      <h2 class="sc-title">${esc(d.foe)}</h2><p class="small muted">${esc(d.bossDefeated ? sin.defeat : d.next ? 'Next: ' + d.next : '')}</p>${d.bossDefeated ? '<div class="sc-exp">+<b>200</b> EXP</div>' : ''}</div>`; },
  after: d => { FX.burst(...FX.center(), d.bossDefeated ? 'var(--gold)' : A.SIN[d.sin].color, d.bossDefeated ? 44 : 30); FX.buzz([40, 30, 90]); if (d.bossDefeated && A.sound) A.sound.play('victory'); }
});
