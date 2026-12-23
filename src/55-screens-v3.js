/* ===== MODULE: screens v3 — Seven Sins, Hall of Proof, Rituals, Mind & Heart, Insights, ritual check-in ===== */
Object.assign(E.summary, {
  mind: () => { const m = S().mind.moods.filter(x => E.weekDays().includes(x.date)); return m.length ? `Mood this week ${(m.reduce((a, x) => a + x.mood, 0) / m.length).toFixed(1)} / 5 · ${S().mind.entries.length} entries` : 'Check in with how you feel'; },
  rituals: () => { const on = S().rituals.filter(r => r.enabled), due = E.ritualsDue().length; return on.length ? `${on.length} active${due ? ` · ${due} due now` : ''}` : 'No rituals switched on'; },
  insights: () => { const st2 = E.stats('spend'); return 'Average spend ' + st2[1][1] + ' per day'; },
  sins: () => { const cur = E.currentFoe(), n = A.SINS.filter(x => S().bosses[x.id] && S().bosses[x.id].defeatedAt).length; return cur ? `${n}/7 defeated · fighting ${cur.foe.name}` : `${n}/7 defeated`; },
  gallery: () => { const n = S().gallery.length; return n ? `${n} proven victor${n === 1 ? 'y' : 'ies'}` : 'Proof photos from hard missions'; }
});
// Load proof photos into <img data-mid> after a screen renders (they live in IndexedDB, not in the main save).
U.hydrate = root => { (root || document).querySelectorAll('img[data-mid]').forEach(img => { A.media.get(img.dataset.mid).then(src => { if (src) { img.src = src; img.classList.add('ld'); } }); }); };

/* ---------- the Seven Sins ---------- */
V.sinList = () => {
  const s = st(), L = E.levelInfo().level, act2 = E.activeSin();
  return `<p class="small muted" style="margin:0 2px 12px">Seven Sins stand between you and who you want to become. Each sends underlings and a companion before it fights you itself. Every mission you complete deals damage.</p>
  <div class="stack">${A.SINS.map((x, i) => { const b = s.bosses[x.id], dead = b && b.defeatedAt, locked = !dead && (L < x.level || (act2 && act2.id !== x.id && !b));
    const foes = E.foes(x), stage = b ? Math.min(b.stage, 4) : 0;
    return `<div class="card sin-card tap ${dead ? 'dead' : locked ? 'locked' : 'live'}" style="--sin:${x.color}" onclick="ASC.ui.go('boss/${x.id}')">
      <div class="row"><div class="sin-sig">${locked ? I('shield', 18) : U.foeArt(foes[4], x, 'mini' + (dead ? ' dead' : ''))}</div><div class="grow"><div class="t" style="font-weight:700">${locked ? '???' : esc(x.name)}</div>
      <div class="s small muted">${esc(x.title)} · ${dead ? 'Defeated ' + esc(A.fmtDay(b.defeatedAt.slice(0, 10))) : locked ? 'Awakens at LV ' + x.level : esc(foes[stage].name) + ' · ' + b.hp + '/' + foes[stage].hp + ' HP'}</div></div>
      <span class="mono tiny dim">${i + 1}/7</span></div>
      ${!locked && !dead ? `<div class="pips">${foes.map((f, j) => `<i class="${j < stage ? 'x' : j === stage ? 'cur' : ''}"></i>`).join('')}</div>` : ''}</div>`; }).join('')}</div>`;
};
V.boss = id => {
  const x = A.SIN[id]; if (!x) return U.empty('Unknown enemy.');
  const s = st(), b = s.bosses[id], L = E.levelInfo().level, act2 = E.activeSin();
  if (!b && (!act2 || act2.id !== id)) return `<section class="card sin-hero locked" style="--sin:${x.color}"><div class="eyebrow">Sealed</div><h2 class="sin-name">???</h2><p class="small muted">${esc(x.title)}. It awakens at level ${x.level}${L >= x.level ? ' once the Sin before it falls' : ''}.</p></section>`;
  const foes = E.foes(x), bb = E.boss(id), stage = Math.min(bb.stage, 4), missions = s.challenges.filter(c => c.sin === id && c.status === 'active');
  return `<div class="stack">
  <section class="card sin-hero ${bb.defeatedAt ? 'dead' : ''}" style="--sin:${x.color}">
    <div class="eyebrow" style="color:${x.color}">${esc(x.title)}</div><h2 class="sin-name">${esc(x.name)}</h2>
    <p class="sc-quote">“${esc(bb.defeatedAt ? x.defeat : x.intro)}”</p>
    <p class="small muted">Hits hardest: ${esc(x.cats.map(c => A.CATS[c].name).join(', '))} missions (×1.5 damage).</p>
  </section>
  <section class="card"><div class="card-head"><h2>Its forces</h2><span class="mono tiny dim">${bb.dealt} damage dealt</span></div>
    <div class="list">${foes.map((f, j) => `<div class="item foe ${j < bb.stage ? 'done' : ''}"><div class="foe-ico" style="--sin:${x.color}">${I(j < bb.stage ? 'check' : f.kind === 'Sin' ? 'crown' : 'sword', 14)}</div>
      <div class="grow"><div class="t">${esc(f.name)}</div><div class="s">${esc(f.kind)}${j === stage && !bb.defeatedAt ? ' · ' + bb.hp + '/' + f.hp + ' HP' : j < bb.stage ? ' · defeated' : ' · ' + f.hp + ' HP'}</div>
      ${j === stage && !bb.defeatedAt ? U.bar(bb.hp / f.hp * 100, 'hp') : ''}</div></div>`).join('')}</div></section>
  ${missions.length ? `<section class="card"><div class="card-head"><h2>Its attacks on you</h2></div><div class="list">${missions.map(challengeRow).join('')}</div></section>` : ''}
  </div>`;
};

/* ---------- Hall of Proof ---------- */
V.gallery = () => {
  const g = st().gallery;
  if (!g.length) return `<div class="card"><div class="empty">${I('camera', 28)}<p style="margin-top:8px">No proof yet. Epic, boss and trial missions ask for a photo when you complete them. Each one lands here with its honour, how you did it and what it cost you.</p></div></div>`;
  return `<p class="small muted" style="margin:0 2px 12px">Photos stay on this device. Share one only when you choose to.</p>
  <div class="gal">${g.map(e => `<button class="gal-item" onclick="ASC.act.galleryView('${e.id}')">${e.mediaId ? `<img data-mid="${e.mediaId}" alt="">` : `<div class="noimg">${I('trophy', 26)}</div>`}<span class="gal-cap"><b>${esc(e.honor)}</b>${esc(e.title)}</span></button>`).join('')}</div>`;
};

/* ---------- Rituals ---------- */
V.rituals = () => {
  const s = st();
  return `<p class="small muted" style="margin:0 2px 12px">Small missions that repeat through the day. Each check-in gives a little EXP and a small attribute boost. With notifications on, Metanoia reminds you when one is due.</p>
  <div class="card"><div class="list">${s.rituals.map(r => { const stt = E.ritualState(r);
    return `<div class="item"><div class="ico-box">${I(r.icon || 'drop')}</div><div class="grow" onclick="ASC.act.ritualEdit('${r.id}')"><div class="t">${esc(r.title)}</div>
      <div class="s">Every ${r.every}h, ${r.from}:00–${r.to}:00 · +${r.gain} ${esc(A.ATTRS[r.attr])}${r.enabled ? ' · ' + (stt.due ? '<span class="gold">due now</span>' : 'next ' + U.time(stt.next)) : ' · off'}</div></div>
      ${r.enabled ? `<button class="btn sm ${stt.open ? 'primary' : ''}" onclick="ASC.act.ritualCheck('${r.id}',this)">Done</button>` : `<button class="btn sm" onclick="ASC.act.ritualToggle('${r.id}')">Turn on</button>`}</div>`; }).join('')}</div></div>
  <button class="btn block" style="margin-top:12px" onclick="ASC.act.ritualEdit()">${I('plus')} New ritual</button>
  ${s.settings.notify.on ? '' : `<button class="btn block ghost" style="margin-top:8px" onclick="ASC.ui.go('settings')">${I('bell', 18)} Turn on reminders</button>`}`;
};
U.time = d => { const h = d.getHours(), m = d.getMinutes(), day = A.dayKey(d) === A.today() ? '' : (A.dayKey(d) === A.addDays(A.today(), 1) ? 'tomorrow ' : A.fmtDay(A.dayKey(d)) + ' ');
  return day + ((h % 12) || 12) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' AM' : ' PM'); };
V.checkin = id => {
  const r = st().rituals.find(x => x.id === id); if (!r) return U.empty('This ritual no longer exists.');
  const stt = E.ritualState(r);
  return `<section class="card checkin"><div class="ring">${I(r.icon || 'drop', 40)}</div><h2 style="font-size:20px">${esc(r.title)}</h2><p class="small muted" style="margin:6px 0 16px">+${r.gain} ${esc(A.ATTRS[r.attr])} · +${E.RULES.kinds.ritual.exp} EXP</p>
    <button class="btn primary block" onclick="ASC.act.ritualCheck('${r.id}',this)" ${stt.open ? '' : 'disabled'}>${stt.open ? 'I did it' : 'Next at ' + U.time(stt.next)}</button></section>`;
};

/* ---------- Mind & Heart ---------- */
V.mind = () => {
  const s = st(), t = A.today(), mood = s.mind.moods.filter(x => x.date === t).pop(), recent = [...s.mind.entries.slice(-5), ...s.social.logs.slice(-5)].sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 6);
  return `<div class="stack">
  <section class="card"><div class="card-head"><h2>How do you feel right now?</h2>${mood ? `<span class="pill blue">${E.MOODS[mood.mood - 1].toUpperCase()}</span>` : ''}</div>
    <div class="moods">${E.MOODS.map((m, i) => `<button class="${mood && mood.mood === i + 1 ? 'on' : ''}" onclick="ASC.act.quickMood(${i + 1},this)"><span class="mface m${i + 1}"></span>${m}</button>`).join('')}</div></section>
  <div class="two">
    <button class="btn" onclick="ASC.act.entry('journal')">${I('pen', 18)} Journal</button><button class="btn" onclick="ASC.act.entry('gratitude')">${I('star', 18)} Gratitude</button>
    <button class="btn" onclick="ASC.act.entry('connect')">${I('users', 18)} Connection</button><button class="btn" onclick="ASC.act.breathe()">${I('wind', 18)} Breathe 1 min</button></div>
  <section class="card"><div class="card-head"><h2>Your mind this week</h2></div>${statGrid(E.stats('mood'))}${statGrid(E.stats('connect'))}</section>
  <section class="card"><div class="card-head"><h2>Recent</h2></div><div class="list">${recent.map(e => `<div class="item"><div class="grow"><div class="t">${e.who ? 'Reached out to ' + esc(e.who) : e.kind === 'gratitude' ? 'Grateful for ' + esc(e.items.join(', ')) : esc(e.text)}</div><div class="s">${esc(A.fmtDay(e.date))} · ${e.who ? 'connection' : esc(e.kind)}</div></div></div>`).join('') || U.empty('Your journal, gratitude and connections appear here. They stay on this device.')}</div></section>
  <p class="tiny dim">Metanoia is not a substitute for professional help. If you are struggling, please talk to someone you trust or a local support line.</p>
  </div>`;
};

/* ---------- Insights: what your records say ---------- */
V.insights = () => {
  const groups = [['spend', 'Spending'], ['water', 'Hydration'], ['sleep', 'Sleep'], ['move', 'Movement'], ['study', 'Learning'], ['mood', 'Mood'], ['connect', 'Relationships']];
  return `<p class="small muted" style="margin:0 2px 12px">These grow as you keep recording in missions. All numbers are worked out on this device.</p>
  <div class="stack">${groups.map(([k, l]) => `<section class="card"><div class="card-head"><h2>${l}</h2>${I(A.INPUTS[k][1], 18)}</div>${statGrid(E.stats(k))}</section>`).join('')}</div>`;
};

/* ---------- notifications card (in Settings) ---------- */
V.notifyCard = () => {
  const c = st().settings.notify, perm = A.notify.permission(), on = c.on && perm === 'granted';
  return `<section class="card"><div class="card-head"><h2>Notifications</h2><span class="pill ${on ? 'green' : ''}">${on ? 'ON' : perm === 'denied' ? 'BLOCKED' : perm === 'unsupported' ? 'UNSUPPORTED' : 'OFF'}</span></div>
    ${on ? `${[['nRit', 'rituals', 'Rituals (water and other small missions)'], ['nTim', 'timed', 'Timed missions (1 hour and 10 minutes left)'], ['nBoss', 'boss', 'Sin attacks']].map(([id, k, l]) => `<label class="row small" style="margin-bottom:10px"><input type="checkbox" id="${id}" style="width:20px;min-height:20px" ${c[k] ? 'checked' : ''}> ${l}</label>`).join('')}
      <div class="field"><label for="nDaily">Daily mission reminder</label><input id="nDaily" type="time" value="${esc(c.daily || '')}"></div>
      <div class="two"><button class="btn" onclick="ASC.act.saveNotify()">Save</button><button class="btn ghost" onclick="ASC.act.notifyOff()">Turn off</button></div>`
      : `<button class="btn primary block" onclick="ASC.act.notifyOn()" ${perm === 'unsupported' ? 'disabled' : ''}>${I('bell', 18)} Turn on notifications</button>`}
    <p class="tiny dim" style="margin-top:10px">Reminders work while Metanoia is open or recently used. On Android, installing Metanoia to your home screen lets Chrome wake it now and then, but the phone may delay or skip alerts while it is fully closed. Exact alarms when closed need the Android app build.</p></section>`;
};
