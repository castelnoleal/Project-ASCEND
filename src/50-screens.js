/* ===== MODULE: screens — Home, Missions, Main Mission, Modules, Status, Settings, Advisor ===== */
const V = U.screens;
const st = () => A.state;
const catName = c => (A.CATS[c] || A.CATS.custom).name;
const cadName = { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly', epic: 'Epic', boss: 'Boss' };

/* ---------- HOME: only what matters today ---------- */
// One line of what needs attention right now: a timed mission running out, a due ritual, or the system's advice.
U.alertLine = () => {
  const s = st(), timed = s.challenges.filter(c => c.status === 'active' && c.deadline && !E.isDone(c)).sort((a, b) => E.timeLeft(a) - E.timeLeft(b))[0];
  if (timed && E.timeLeft(timed) < 6 * 3600e3) { const sin = E.sinFor(timed);
    return `<button class="sys alert" style="--sin:${sin.color}" onclick="ASC.act.complete('${timed.id}')"><span class="tag">${I('clock', 12)} ${esc(E.fmtLeft(E.timeLeft(timed)).toUpperCase())}</span><span class="grow">${esc(timed.title)}</span>${I('chev', 16)}</button>`; }
  const r = E.ritualsDue()[0];
  if (r) return `<div class="sys ritual"><span class="ico-box sm">${I(r.icon || 'drop', 16)}</span><span class="grow">${esc(r.title)}<span class="s">+${r.gain} ${esc(A.ATTRS[r.attr])}</span></span><button class="btn sm primary" onclick="ASC.act.ritualCheck('${r.id}',this)">Done</button></div>`;
  const rec = E.recommend()[0];
  return rec ? `<button class="sys" onclick="ASC.ui.go('${rec.go}')"><span class="tag">SYSTEM</span><span class="grow">${esc(rec.text)}</span>${I('chev', 16)}</button>` : '';
};
U.foeRow = () => {
  const cur = E.currentFoe(); if (!cur) { const nx = E.nextSin(); return nx ? `<div class="foe-row tap" onclick="ASC.ui.go('missions/bosses')"><span class="dim small">Next Sin awakens at LV ${nx.level}</span></div>` : ''; }
  return `<div class="foe-row tap" style="--sin:${cur.sin.color}" onclick="ASC.ui.go('boss/${cur.sin.id}')"><span class="foe-ico">${I(cur.foe.kind === 'Sin' ? 'crown' : 'sword', 14)}</span>
    <div class="grow"><div class="row between small"><span><b>${esc(cur.foe.name)}</b> <span class="dim">· ${esc(cur.foe.kind)} of ${esc(cur.sin.id)}</span></span><span class="mono dim">${cur.hp}/${cur.max}</span></div>${U.bar(cur.hp / cur.max * 100, 'hp')}</div></div>`;
};
U.aspectCard = () => {
  const s = st(), pend = Object.entries(s.aspects).find(([, a]) => a.stage === 'new'), ready = E.aspectsReady()[0];
  if (ready) { const c = A.CATS[ready]; return `<section class="card aspect"><div class="eyebrow gold">Path ready to grow</div><div class="row" style="margin-top:8px">${`<div class="ico-box">${I(c.icon)}</div>`}<div class="grow"><div class="t" style="font-weight:600">${esc(c.name)}</div><div class="s small muted">You kept it up ${E.ASPECT_GROW} days. Make it a main mission?</div></div></div>
    <div class="two" style="margin-top:10px"><button class="btn sm" onclick="ASC.act.aspectLater('${ready}',1)">Not yet</button><button class="btn sm gold" onclick="ASC.act.aspectPromote('${ready}')">Grow it</button></div></section>`; }
  if (!pend) return '';
  const k = pend[0], c = A.CATS[k];
  return `<section class="card aspect"><div class="eyebrow blue">A new path appears</div><div class="row" style="margin-top:8px"><div class="ico-box">${I(c.icon)}</div><div class="grow"><div class="t" style="font-weight:600">${esc(c.name)}</div><div class="s small muted" style="white-space:normal">${esc(c.benefit || '')}</div></div></div>
    <div class="two" style="margin-top:10px"><button class="btn sm" onclick="ASC.act.aspectLater('${k}')">Not now</button><button class="btn sm primary" onclick="ASC.act.aspectAccept('${k}')">Try it</button></div></section>`;
};
U.LAUNCH = [['finance', 'wallet', 'Finance'], ['health', 'heart', 'Health'], ['mind', 'brain', 'Mind'], ['learning', 'book', 'Learning'], ['tasks', 'tasks', 'Tasks'], ['habits', 'repeat', 'Habits']];
V.home = () => {
  const s = st(), L = E.levelInfo(), streak = E.streakNow();
  const { daily, done } = E.todayItems(), prim = E.primaryMain(), nx = E.nextTask(prim);
  const special = s.challenges.filter(c => c.status === 'active' && c.once && !E.isDone(c) && c.deadline).sort((a, b) => E.timeLeft(a) - E.timeLeft(b)).slice(0, 2);
  const shown = [...special, ...daily].slice(0, 4);
  return `<div class="stack">
  <section class="card player hud" aria-label="Player status">
    ${U.clockLine()}
    <div class="row between" style="align-items:flex-start">
      <div class="grow"><div class="p-name">${esc(s.profile.name)}</div><div class="p-title">${esc(s.profile.title || catName(s.profile.primary || 'custom') + ' path')}</div></div>
      <div class="lv"><b>LV ${L.level}</b><span>RANK ${E.rank(L.level)}</span></div>
    </div>
    <div style="margin:14px 0 6px">${U.bar(L.xp / L.need * 100, 'gold seg-bar')}</div>
    <div class="row between small muted"><span class="mono">${L.xp} / ${L.need} EXP</span><span>${streak ? `<span class="gold">${I('flame', 13)} ${streak}-day streak</span>` : 'Start a streak today'}</span></div>
    ${U.foeRow()}
  </section>
  ${U.alertLine()}
  ${U.aspectCard()}
  <section class="card">
    <div class="card-head"><h2>Today</h2><span class="mono small muted">${done} / ${daily.length} done</span></div>
    <div class="list">${shown.map(challengeRow).join('') || U.empty('No daily challenges yet.')}
      ${nx ? `<div class="item"><button class="chk" aria-label="Complete task" onclick="ASC.act.task('${nx.sub.id}','${nx.task.id}')">${I('check', 16)}</button><div class="grow"><div class="t">${esc(nx.task.title)}</div><div class="s">Next step · ${esc(nx.sub.title)}</div></div><span class="exp">+${E.RULES.kinds.subtask.exp}</span></div>` : ''}
    </div>
    ${daily.length + special.length > shown.length ? `<button class="link" onclick="ASC.ui.go('missions/challenges')">All challenges ${I('chev', 14)}</button>` : ''}
  </section>
  ${prim ? (() => { const p = E.mainProgress(prim), brief = !prim.acceptedAt; return `<section class="card item tap ${brief ? 'brief-ready' : ''}" style="padding:14px;border-bottom:1px solid var(--line)" onclick="ASC.ui.go('${brief ? 'briefing' : 'mission'}/${prim.id}')">
    <div class="ico-box">${I(A.CATS[prim.cat].icon)}</div>
    <div class="grow"><div class="eyebrow blue">${brief ? 'Briefing ready · tap to accept' : 'Main mission'}</div><div class="t" style="font-weight:600;margin:4px 0 7px">${esc(prim.title)}</div>${U.bar(p.pct)}<div class="s" style="margin-top:6px">${p.done} of ${p.total} sub-missions</div></div>${I('chev', 18)}</section>`; })()
    : `<button class="btn primary block" onclick="ASC.act.newMain()">${I('plus')} Choose a main mission</button>`}
  <nav class="launch" aria-label="Modules">
    ${U.LAUNCH.map(([r, ic, l]) => `<button onclick="ASC.ui.go('${r}')">${I(ic, 22)}${l}</button>`).join('')}
  </nav>
  </div>`;
};
function challengeRow(c) {
  const d = E.isDone(c), paused = c.status === 'paused', over = c.status === 'done', sin = c.sin && A.SIN[c.sin], left = E.timeLeft(c);
  const badges = [c.input ? `<span class="bdg">${I('pen', 11)} log</span>` : '', c.proof ? `<span class="bdg">${I('camera', 11)} proof</span>` : '', c.deadline && !d && !over ? `<span class="bdg ${left < 3600e3 ? 'hot' : ''}">${I('clock', 11)} ${esc(E.fmtLeft(left))}</span>` : ''].join('');
  return `<div class="item ch ${d || over ? 'done' : ''} ${sin ? 'sin' : ''}" ${sin ? `style="--sin:${sin.color}"` : ''}>
    <button class="chk ${d || over ? 'on' : ''}" aria-label="Complete challenge" ${d || paused || over ? 'disabled' : ''} onclick="ASC.act.complete('${c.id}')">${I(c.input && !d ? 'pen' : 'check', 16)}</button>
    <div class="grow" onclick="ASC.act.challengeMenu('${c.id}')"><div class="t">${esc(c.title)}</div><div class="s">${sin ? esc(c.minion || sin.name) + ' · ' : ''}${cadName[c.cad]} · ${esc(catName(c.cat))}${c.verify ? ' · auto-verify' : ''}${paused ? ' · paused' : ''}</div>${badges ? `<div class="bdgs">${badges}</div>` : ''}</div>
    <span class="exp">+${E.challengeExp(c)}</span></div>`;
}

/* ---------- MISSIONS ---------- */
let chFilter = 'daily';
V.missions = arg => {
  const tab = ['challenges', 'bosses'].includes(arg) ? arg : 'main', s = st();
  const head = `<div class="tabs"><button class="${tab === 'main' ? 'on' : ''}" onclick="ASC.ui.go('missions')">Main</button><button class="${tab === 'challenges' ? 'on' : ''}" onclick="ASC.ui.go('missions/challenges')">Challenges</button><button class="${tab === 'bosses' ? 'on' : ''}" onclick="ASC.ui.go('missions/bosses')">Sins</button></div>`;
  if (tab === 'bosses') return head + V.sinList();
  if (tab === 'main') {
    const groups = [['active', 'Active'], ['paused', 'Paused'], ['done', 'Completed']];
    return head + groups.map(([k, l]) => { const list = s.mains.filter(m => m.status === k); if (!list.length && k !== 'active') return '';
      return `<div class="section"><h2>${l}</h2>${k === 'active' ? `<button class="link" onclick="ASC.act.newMain()">${I('plus', 14)} Add</button>` : ''}</div>
      <div class="stack">${list.map(m => { const p = E.mainProgress(m); return `<div class="card item tap" style="border-bottom:1px solid var(--line)" onclick="ASC.ui.go('mission/${m.id}')">
        <div class="ico-box">${I(A.CATS[m.cat].icon)}</div><div class="grow"><div class="row between"><div class="t" style="font-weight:600">${esc(m.title)}</div>${m.primary ? '<span class="pill gold">PRIMARY</span>' : ''}</div>
        <div class="s" style="margin:3px 0 8px">${esc(catName(m.cat))}${m.goal ? ' · ' + esc(m.goal) : ''}</div>${U.bar(p.pct, m.status === 'done' ? 'gold' : '')}</div></div>`; }).join('') || U.empty('No active main mission.')}</div>`; }).join('');
  }
  const list = s.challenges.filter(c => c.cad === chFilter && c.status !== 'removed' && c.status !== 'failed').sort((a, b) => (a.status === 'done') - (b.status === 'done') || E.isDone(a) - E.isDone(b));
  return head + `<div class="seg" style="margin-bottom:12px">${Object.entries(cadName).map(([k, l]) => `<button class="${k === chFilter ? 'on' : ''}" onclick="ASC.act.chFilter('${k}')">${l}</button>`).join('')}</div>
    <div class="card"><div class="list">${list.map(challengeRow).join('') || U.empty('No ' + cadName[chFilter].toLowerCase() + ' challenges.')}</div></div>
    <button class="btn block" style="margin-top:12px" onclick="ASC.act.newChallenge()">${I('plus')} Custom challenge</button>
    <p class="tiny dim" style="margin-top:10px">Tap a challenge to pause, replace or remove it. Missions marked log ask you to record what you did; proof missions ask for a photo; timed missions fail when the clock runs out. Rewards follow system rules: difficulty × cadence, +25% when your records verify it, daily cap ${E.RULES.dailyCap} EXP.</p>`;
};

/* ---------- MAIN MISSION DETAIL ---------- */
V.mission = id => {
  const s = st(), m = s.mains.find(x => x.id === id);
  if (!m) return U.empty('Mission not found.');
  const subs = s.subs.filter(x => x.mainId === m.id), p = E.mainProgress(m);
  const active = subs.filter(x => x.status !== 'suggested' && x.status !== 'removed'), sugg = subs.filter(x => x.status === 'suggested');
  const chs = s.challenges.filter(c => c.mainId === m.id && c.status !== 'removed');
  return `<div class="stack">
  ${U.clockLine('slim')}
  <section class="card">
    <div class="row between"><span class="eyebrow blue">${esc(catName(m.cat))}</span><span class="pill ${m.status === 'done' ? 'gold' : m.status === 'paused' || m.status === 'abandoned' ? '' : 'blue'}">${m.status.toUpperCase()}</span></div>
    <div style="margin:10px 0 4px;font-size:13px" class="muted">Ultimate goal</div>
    <div style="font-size:15px;margin-bottom:12px">${m.goal ? esc(m.goal) : '<span class="dim">Not set yet</span>'}</div>
    ${U.bar(p.pct, m.status === 'done' ? 'gold' : '')}
    <div class="row between small muted" style="margin-top:7px"><span>${p.done} of ${p.total} sub-missions</span><span class="exp">Clear: +${E.RULES.main}</span></div>
    <div class="row" style="margin-top:12px;flex-wrap:wrap;gap:8px">
      <button class="btn sm" onclick="ASC.act.mainMenu('${m.id}')">${I('dots', 16)} Manage</button>
      <button class="btn sm" onclick="ASC.ui.go('briefing/${m.id}')">${I('flag', 16)} Briefing</button>
      ${m.status === 'active' && !m.primary ? `<button class="btn sm" onclick="ASC.act.primary('${m.id}')">Set as primary</button>` : ''}
      ${m.status === 'active' && p.total && p.done === p.total ? `<button class="btn sm gold" onclick="ASC.act.finishMain('${m.id}')">Complete mission</button>` : ''}
    </div>
  </section>
  <div class="section"><h2>Sub-missions</h2><button class="link" onclick="ASC.act.newSub('${m.id}')">${I('plus', 14)} Add</button></div>
  ${active.map(subCard).join('') || U.empty('No sub-missions yet.')}
  ${sugg.length ? `<div class="section"><h2>Recommended</h2></div><div class="card"><div class="list">${sugg.map(x => `<div class="item"><div class="grow"><div class="t">${esc(x.title)}</div><div class="s">${x.tasks.length} steps</div></div><button class="btn sm" onclick="ASC.act.activateSub('${x.id}')">Add</button></div>`).join('')}</div></div>` : ''}
  ${chs.length ? `<div class="section"><h2>Linked challenges</h2></div><div class="card"><div class="list">${chs.map(challengeRow).join('')}</div></div>` : ''}
  </div>`;
};
function subCard(x) {
  const p = E.subProgress(x), done = x.status === 'done', paused = x.status === 'paused';
  return `<section class="card" style="margin-bottom:10px">
    <div class="row between"><div class="grow"><div style="font-weight:600;${done ? 'color:var(--gold)' : ''}">${esc(x.title)}</div><div class="s small muted">${p.done}/${p.total} steps${paused ? ' · paused' : ''}${done ? ' · cleared' : ''}</div></div>
    <button class="icon-btn" aria-label="Sub-mission briefing" onclick="ASC.act.subBrief('${x.id}')">${I('flag', 18)}</button><button class="icon-btn" aria-label="Sub-mission options" onclick="ASC.act.subMenu('${x.id}')">${I('dots')}</button></div>
    <div style="margin:10px 0 4px">${U.bar(p.pct, done ? 'gold' : '')}</div>
    ${paused ? '' : `<div class="list">${x.tasks.map(t => `<div class="item ${t.done ? 'done' : ''}"><button class="chk ${t.done ? 'on' : ''}" aria-label="Toggle step" onclick="ASC.act.task('${x.id}','${t.id}')">${I('check', 16)}</button><div class="grow"><div class="t" style="white-space:normal">${esc(t.title)}</div></div></div>`).join('')}
      <button class="link" onclick="ASC.act.newTask('${x.id}')">${I('plus', 14)} Add step</button></div>`}
  </section>`;
}

/* ---------- MODULES HUB ---------- */
V.modules = () => {
  const rows = [['finance', 'wallet', 'Finance'], ['health', 'heart', 'Health & Fitness'], ['mind', 'brain', 'Mind & Heart'], ['learning', 'book', 'Learning'], ['tasks', 'tasks', 'Tasks'], ['habits', 'repeat', 'Habits'], ['rituals', 'drop', 'Rituals'], ['insights', 'chart', 'Insights']];
  return `<div class="card"><div class="list">${rows.map(([r, ic, l]) => `<div class="item tap" onclick="ASC.ui.go('${r}')"><div class="ico-box">${I(ic)}</div><div class="grow"><div class="t" style="font-weight:600">${l}</div><div class="s">${esc(E.summary[r]())}</div></div>${I('chev', 18)}</div>`).join('')}</div></div>
  <div class="section"><h2>Time & progress</h2></div>
  <div class="card"><div class="list">
    ${[['calendar', 'calendar', 'Calendar', E.summary.calendar()], ['timeline', 'chart', 'Growth timeline', 'Your EXP, levels and milestones over time'], ['reports', 'tasks', 'Reports', 'Daily, weekly, monthly and yearly'], ['archive', 'flag', 'Mission Archive', E.summary.archive()]]
      .map(([r, ic, l, d]) => `<div class="item tap" onclick="ASC.ui.go('${r}')"><div class="ico-box">${I(ic)}</div><div class="grow"><div class="t" style="font-weight:600">${l}</div><div class="s">${esc(d)}</div></div>${I('chev', 18)}</div>`).join('')}
  </div></div>
  <div class="section"><h2>Glory</h2></div>
  <div class="card"><div class="list">
    <div class="item tap" onclick="ASC.ui.go('missions/bosses')"><div class="ico-box">${I('crown')}</div><div class="grow"><div class="t" style="font-weight:600">The Seven Sins</div><div class="s">${esc(E.summary.sins())}</div></div>${I('chev', 18)}</div>
    <div class="item tap" onclick="ASC.ui.go('gallery')"><div class="ico-box">${I('image')}</div><div class="grow"><div class="t" style="font-weight:600">Hall of Proof</div><div class="s">${esc(E.summary.gallery())}</div></div>${I('chev', 18)}</div>
  </div></div>
  <div class="section"><h2>System</h2></div>
  <div class="card"><div class="list">
    <div class="item tap" onclick="ASC.ui.go('advisor')"><div class="ico-box">${I('spark')}</div><div class="grow"><div class="t" style="font-weight:600">System Administrator</div><div class="s">Recommendations and balance report</div></div>${I('chev', 18)}</div>
    <div class="item tap" onclick="ASC.ui.go('plans')"><div class="ico-box">${I('star')}</div><div class="grow"><div class="t" style="font-weight:600">Plans & Premium</div><div class="s">${esc(E.SUB_TEXT[E.subState(st().account.sub)])}</div></div>${I('chev', 18)}</div>
    <div class="item tap" onclick="ASC.ui.go('settings')"><div class="ico-box">${I('gear')}</div><div class="grow"><div class="t" style="font-weight:600">Settings & backup</div><div class="s">Profile, sound, Lockdown, data</div></div>${I('chev', 18)}</div>
  </div></div>`;
};

/* ---------- STATUS WINDOW ---------- */
V.status = () => {
  const s = st(), L = E.levelInfo(), titles = E.titles();
  const recent = s.rewards.slice(-8).reverse();
  return `<div class="stack">
  <section class="card player">
    <div class="eyebrow blue">Player status window</div>
    <div class="row between" style="margin-top:10px;align-items:flex-start"><div><div class="p-name">${esc(s.profile.name)}</div><div class="p-title">${esc(s.profile.title || 'No title equipped')}</div></div><div class="lv"><b>LV ${L.level}</b><span>RANK ${E.rank(L.level)}</span></div></div>
    <div style="margin:14px 0 6px">${U.bar(L.xp / L.need * 100, 'gold')}</div>
    <div class="row between small muted"><span class="mono">${L.xp} / ${L.need} EXP</span><span class="mono">TOTAL ${L.total}</span></div>
    <div class="stat2" style="margin-top:12px"><div class="card flat"><div class="eyebrow">Streak</div><div class="big-n">${E.streakNow()} <span class="small muted">best ${s.streak.best}</span></div></div><div class="card flat"><div class="eyebrow">Today's EXP</div><div class="big-n">${E.cappedUsedToday()} <span class="small muted">/ ${E.RULES.dailyCap}</span></div></div></div>
  </section>
  <section class="card"><div class="card-head"><h2>Attributes</h2><span class="tiny dim mono">0–100</span></div>
    ${A.ATTR_KEYS.map(k => `<div class="attr-row"><span class="small">${A.ATTRS[k]}</span><b>${E.fmtAttr(s.attributes[k])}</b>${U.bar(s.attributes[k])}</div>`).join('')}</section>
  <div class="two"><button class="btn" onclick="ASC.ui.go('gallery')">${I('image', 18)} Hall of Proof · ${s.gallery.length}</button><button class="btn" onclick="ASC.ui.go('missions/bosses')">${I('crown', 18)} Sins · ${A.SINS.filter(x => s.bosses[x.id] && s.bosses[x.id].defeatedAt).length}/7</button></div>
  <section class="card"><div class="card-head"><h2>Achievements</h2><span class="tiny dim mono">${Object.keys(s.achievements).length}/${A.ACH.length}</span></div>
    <div class="ach">${A.ACH.map(a => `<div class="${s.achievements[a.id] ? 'on' : ''}" title="${esc(a.desc)}">${I(a.icon, 22)}<div style="font-weight:600">${esc(a.name)}</div><div class="dim" style="font-size:10px;margin-top:2px">${esc(a.desc)}</div></div>`).join('')}</div>
    ${titles.length ? `<div class="field" style="margin:14px 0 0"><label>Equipped title</label><select onchange="ASC.act.title(this.value)">${U.opts([['', 'None'], ...titles.map(t => [t, t])], s.profile.title || '')}</select></div>` : ''}
  </section>
  <section class="card"><div class="card-head"><h2>System log</h2></div><div class="list">${recent.map(r => `<div class="item"><div class="grow"><div class="t">${esc(r.label || r.src)}</div><div class="s">${esc(A.fmtDay(r.day))} · ${esc(r.src)}</div></div><span class="exp">+${r.exp}</span></div>`).join('') || U.empty('Rewards you earn appear here.')}</div></section>
  </div>`;
};

/* ---------- ADVISOR (offline, rule-based) ---------- */
V.advisor = () => {
  const recs = E.recommend(), s = st();
  const last7 = A.lastDays(7), byCat = {};
  s.rewards.filter(r => last7.includes(r.day) && r.attr).forEach(r => { byCat[r.attr] = (byCat[r.attr] || 0) + r.exp; });
  const max = Math.max(1, ...Object.values(byCat));
  return `<div class="stack">
  <section class="card"><div class="card-head"><h2>Recommendations</h2><span class="pill green">OFFLINE</span></div>
    <div class="list">${recs.map(r => `<div class="item tap" onclick="ASC.ui.go('${r.go}')"><div class="grow"><div class="t" style="white-space:normal">${esc(r.text)}</div></div>${I('chev', 16)}</div>`).join('') || U.empty('All clear. Keep going.')}</div></section>
  <section class="card"><div class="card-head"><h2>Last 7 days by attribute</h2></div>
    ${A.ATTR_KEYS.map(k => `<div class="attr-row"><span class="small">${A.ATTRS[k]}</span><b class="mono small">${byCat[k] || 0}</b>${U.bar((byCat[k] || 0) / max * 100)}</div>`).join('')}</section>
  <section class="card tap" onclick="ASC.ui.go('ai')"><div class="card-head"><h2>ASCEND AI</h2><span class="pill">NOT CONNECTED</span></div>
    <p class="small muted">These recommendations run on your device with fixed rules. The AI administrator only ever sees what you allow, one kind of data at a time. Tap to choose and to preview exactly what it would see.</p></section>
  </div>`;
};

/* ---------- SETTINGS ---------- */
V.settings = () => {
  const s = st(), lb = s.meta.lastBackup;
  let bytes = 0; try { bytes = (localStorage.getItem(A.KEY) || '').length; } catch (e) {}
  return `<div class="stack">
  <section class="card"><div class="card-head"><h2>Profile</h2></div>
    <div class="field"><label for="setName">Player name</label><input id="setName" maxlength="28" value="${esc(s.profile.name)}"></div>
    <div class="field"><label for="setDiff">Default difficulty for new missions</label><select id="setDiff">${U.opts([['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']], s.profile.difficulty)}</select></div>
    <div class="field"><label for="setCur">Currency</label><select id="setCur">${U.opts([['PHP', 'PHP · Philippine peso'], ['USD', 'USD · US dollar'], ['EUR', 'EUR · Euro'], ['JPY', 'JPY · Japanese yen'], ['SGD', 'SGD · Singapore dollar']], s.settings.currency)}</select></div>
    <div class="field"><label for="setMotion">Animations</label><select id="setMotion">${U.opts([['full', 'Full · scenes, particles and transitions'], ['reduced', 'Reduced · gentle fades only'], ['off', 'Off']], s.settings.motion)}</select></div>
    <label class="row small" style="margin-bottom:12px"><input type="checkbox" id="setHap" style="width:20px;min-height:20px" ${s.settings.haptics !== false ? 'checked' : ''}> Vibrate on rewards and failures</label>
    <label class="row small" style="margin-bottom:12px"><input type="checkbox" id="setSound" style="width:20px;min-height:20px" ${s.settings.sound !== false ? 'checked' : ''}> Sound effects</label>
    <label class="row small" style="margin-bottom:12px"><input type="checkbox" id="setVoice" style="width:20px;min-height:20px" ${s.settings.voice !== false ? 'checked' : ''}> Story voice (uses your phone's own voice)</label>
    <label class="row small" style="margin-bottom:12px"><input type="checkbox" id="setMusic" style="width:20px;min-height:20px" ${s.settings.music !== false ? 'checked' : ''}> Music</label>
    ${U.volRow('music', 'Music volume')}${U.volRow('sfx', 'Effects volume')}${U.volRow('voice', 'Voice volume')}
    <div class="field"><label for="setClock">Clock</label><select id="setClock">${U.opts([['12', '12-hour · 3:05 PM'], ['24', '24-hour · 15:05']], s.settings.clock24 ? '24' : '12')}</select></div>
    <button class="btn primary block" onclick="ASC.act.saveSettings()">Save</button></section>
  ${U.lockCard()}
  <section class="card"><div class="card-head"><h2>Prologue</h2></div>
    <p class="small muted" style="margin-bottom:12px">The story that plays before registration. About one minute, and you can skip it at any moment.</p>
    <button class="btn block" id="replayIntro" onclick="ASC.act.replayIntro()">${I('play')} Replay the prologue</button></section>
  ${V.notifyCard()}
  <section class="card"><div class="card-head"><h2>Account</h2><span class="pill blue">GUEST</span></div>
    <p class="small muted" style="margin-bottom:12px">${esc(A.sync.status().text)} Google or email sign-in with cloud sync is planned; when it arrives your guest data moves into the account, and export stays available either way.</p>
    <button class="btn block" disabled>${I('cloud')} Sign in · not in this build</button>
    <button class="btn block" style="margin-top:8px" onclick="ASC.ui.go('plans')">${I('star')} Plans & Premium</button></section>
  <section class="card"><div class="card-head"><h2>Backup & restore</h2></div>
    <p class="small muted" style="margin-bottom:12px">Last backup: ${lb ? esc(A.fmtDay(lb.slice(0, 10))) : 'never'} · ${(bytes / 1024).toFixed(1)} KB stored on this device.</p>
    <div class="two"><button class="btn" onclick="ASC.act.exportData()">${I('download', 18)} Export</button><button class="btn" onclick="document.getElementById('importFile').click()">${I('upload', 18)} Import</button></div>
    <input id="importFile" type="file" accept="application/json,.json" hidden onchange="ASC.act.importData(event)">
  </section>
  <section class="card"><div class="card-head"><h2>Privacy</h2></div><p class="small muted">No data leaves this device in this build. There are no analytics, no cloud calls and no AI calls. When AI and sync arrive, each needs your permission first.</p></section>
  <section class="card"><div class="card-head"><h2>Reset</h2></div><p class="small muted" style="margin-bottom:12px">Erase all ASCEND data on this device and start the System Awakening again.</p><button class="btn danger block" onclick="ASC.act.resetAll()">${I('trash', 18)} Erase all data</button></section>
  <p class="tiny dim mono" style="text-align:center">ASCEND ${A.VERSION} · DATA v${A.SCHEMA}${s.meta.migratedFrom ? ' · MIGRATED FROM ' + esc(s.meta.migratedFrom.toUpperCase()) : ''}</p>
  </div>`;
};
