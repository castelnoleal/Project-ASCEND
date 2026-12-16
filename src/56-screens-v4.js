/* ===== MODULE: screens v4 — live clock, calendar, growth timeline, reports, Mission Archive, briefings,
   boss arenas, Plans & Premium, ASCEND AI, Lockdown ===== */
Object.assign(P, {
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>'
});
Object.assign(U.titles, { calendar: 'Calendar', timeline: 'Growth timeline', reports: 'Reports', archive: 'Mission Archive', briefing: 'Mission briefing', plans: 'Plans & Premium', ai: 'ASCEND AI' });
E.summary.calendar = () => { const n = E.dayLog(A.today()).length; return n ? `${n} entr${n === 1 ? 'y' : 'ies'} today` : 'Nothing logged today yet'; };
E.summary.archive = () => { const a = E.archive(); const d = a.filter(x => x.status === 'done').length, f = a.filter(x => x.status === 'failed').length; return `${d} completed · ${f} failed`; };

/* ---------- live clock ---------- */
U.clockLine = (cls = '') => { const c = E.clock(); return `<button class="hud-clock ${cls}" type="button" onclick="ASC.ui.go('calendar')" aria-label="Open calendar"><b data-clock="time">${esc(c.time)}</b><span data-clock="date">${esc(c.weekday)}, ${esc(c.date)}</span><span class="tz">${esc(c.tz)}</span></button>`; };
U.clockTick = () => {
  const c = E.clock();
  document.querySelectorAll('[data-clock="time"]').forEach(el => { if (el.textContent !== c.time) el.textContent = c.time; });
  document.querySelectorAll('[data-lock]').forEach(el => { el.textContent = U.mmss(E.lockLeft()); });
  const s = A.state; if (s && s.lockdown && s.lockdown.until && !E.lockActive() && s.profile.onboarded) { E.endLock(false); A.save(); FX.notice('Lockdown is over. Welcome back, Player.'); U.render(true); }
};
U.mmss = ms => { const t = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(t / 60), x = t % 60; return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`; };
setInterval(() => { try { U.clockTick(); } catch (e) {} }, 1000);

/* ---------- settings pieces ---------- */
U.volRow = (k, label) => { const v = Math.round(SND.vol(k) * 100); return `<div class="field vol"><label for="vol_${k}">${esc(label)} <span class="mono dim" id="volv_${k}">${v}%</span></label><input type="range" id="vol_${k}" min="0" max="100" step="5" value="${v}" oninput="ASC.act.vol('${k}',this.value)"></div>`; };
U.lockCard = () => {
  const c = st().settings.lockdown, n = E.locksToday();
  return `<section class="card" id="lockCard"><div class="card-head"><h2>Lockdown</h2><span class="pill ${c.on ? 'red' : ''}">${c.on ? 'ON' : 'OFF'}</span></div>
    <p class="small muted" style="margin-bottom:12px">When you fail or give up on a challenge, ASCEND locks itself for a while. Missions and rewards close; your finance ledger stays open. You can always end it early, which is recorded and lets the enemy recover a little.</p>
    <label class="row small" style="margin-bottom:12px"><input type="checkbox" id="lkOn" style="width:20px;min-height:20px" ${c.on ? 'checked' : ''}> Use Lockdown</label>
    <div class="field"><label for="lkMin">Lock for</label><select id="lkMin">${U.opts([5, 10, 15, 30, 60, 120].map(m => [String(m), m < 60 ? m + ' minutes' : m / 60 + ' hour' + (m > 60 ? 's' : '')]), String(c.minutes))}</select></div>
    <label class="row small" style="margin-bottom:8px"><input type="checkbox" id="lkFail" style="width:20px;min-height:20px" ${c.onFail ? 'checked' : ''}> When time runs out on a challenge</label>
    <label class="row small" style="margin-bottom:12px"><input type="checkbox" id="lkGive" style="width:20px;min-height:20px" ${c.onGiveUp ? 'checked' : ''}> When I give up on a challenge</label>
    <div class="field"><label for="lkDay">At most per day</label><select id="lkDay">${U.opts([['1', 'Once'], ['2', 'Twice'], ['3', 'Three times']], String(c.perDay))}</select></div>
    <p class="tiny dim" style="margin-bottom:12px">Used today: ${n}. ASCEND cannot lock your phone or other apps; that needs a separate Android add-on, described in the build notes.</p>
    <button class="btn block" onclick="ASC.act.saveLock()">${I('lock', 18)} Save Lockdown</button></section>`;
};

/* ---------- Lockdown screen ---------- */
U.lockOverlay = () => {
  const on = A.state && A.state.profile.onboarded && E.lockActive() && !(A.story && A.story.root);
  let el = document.getElementById('lock');
  if (!on) { if (el) el.remove(); document.body.classList.remove('locked'); return; }
  const fin = U.current.name === 'finance', L = A.state.lockdown;
  if (!el) { el = document.createElement('div'); el.id = 'lock'; document.body.appendChild(el); if (A.sound) A.sound.play('lock'); }
  document.body.classList.toggle('locked', !fin);
  el.className = fin ? 'lock-bar' : 'lock-full';
  el.innerHTML = fin ? `<span>${I('lock', 14)} Lockdown · <b data-lock>${U.mmss(E.lockLeft())}</b> left</span>`
    : `<div class="lock-card" role="dialog" aria-label="Lockdown"><div class="lock-ico">${I('lock', 34)}</div><div class="eyebrow red">System · Lockdown</div>
      <div class="lock-time mono" data-lock>${U.mmss(E.lockLeft())}</div><p class="small" style="margin:6px 0 4px">${esc(L.reason)}</p>
      <p class="small muted">Missions and rewards are closed until the timer ends. Use the time to breathe, rest or plan your next move.</p>
      <button class="btn block" onclick="ASC.ui.go('finance')">${I('wallet', 18)} Open finance ledger</button>
      <button class="btn danger block" style="margin-top:8px" onclick="ASC.act.lockExit()">Emergency exit</button></div>`;
};

/* ---------- calendar: month, week and day ---------- */
const calArg = arg => { const [v, d] = String(arg || '').split('/'); const view = ['month', 'week', 'day'].includes(v) ? v : 'month'; const day = /^\d{4}-\d{2}(-\d{2})?$/.test(d || '') ? (d.length === 7 ? d + '-01' : d) : A.today(); return { view, day }; };
const dots = marks => marks.slice(0, 5).map(t => `<i style="background:${E.CAL[t][2]}"></i>`).join('');
V.calendar = arg => {
  const { view, day } = calArg(arg), dt = A.parseDay(day), today = A.today();
  const label = view === 'month' ? `${A.MONTHS[dt.getMonth()]} ${dt.getFullYear()}` : view === 'week' ? (w => `${A.fmtDay(w[0])} – ${A.fmtDay(w[6])}`)(E.weekOf(day)) : `${A.DOW[dt.getDay()]}, ${A.MONTHS[dt.getMonth()]} ${dt.getDate()}`;
  const step = view === 'month' ? null : view === 'week' ? 7 : 1;
  const prev = view === 'month' ? A.dayKey(new Date(dt.getFullYear(), dt.getMonth() - 1, 1)) : A.addDays(day, -step), next = view === 'month' ? A.dayKey(new Date(dt.getFullYear(), dt.getMonth() + 1, 1)) : A.addDays(day, step);
  let body = '';
  if (view === 'month') {
    const g = E.monthGrid(dt.getFullYear(), dt.getMonth());
    body = `<div class="cal-grid" role="grid"><div class="cal-dow">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(x => `<span>${x}</span>`).join('')}</div>
      ${g.map(w => `<div class="cal-row">${w.map(c => `<button type="button" class="cal-day ${c.inMonth ? '' : 'out'} ${c.day === today ? 'today' : ''} ${c.day > today ? 'future' : ''}" ${c.inMonth ? `onclick="ASC.ui.go('calendar/day/${c.day}')"` : 'disabled'} aria-label="${esc(c.day)}${c.marks.length ? ', ' + c.marks.length + ' kinds of entry' : ''}"><span>${A.parseDay(c.day).getDate()}</span><em>${dots(c.marks)}</em></button>`).join('')}</div>`).join('')}</div>`;
  } else if (view === 'week') {
    body = `<div class="card"><div class="list">${E.weekOf(day).map(d => { const log = E.dayLog(d), by = {}; log.forEach(x => { by[x.type] = (by[x.type] || 0) + 1; });
      return `<div class="item tap ${d === today ? 'today' : ''}" onclick="ASC.ui.go('calendar/day/${d}')"><div class="cal-wd"><b>${A.parseDay(d).getDate()}</b><span>${A.DOW[A.parseDay(d).getDay()].slice(0, 3)}</span></div>
        <div class="grow"><div class="cal-chips">${Object.entries(by).map(([t, n]) => `<span style="--c:${E.CAL[t][2]}">${I(E.CAL[t][1], 11)} ${n}</span>`).join('') || '<span class="dim small">Nothing logged</span>'}</div>
        ${log.slice(0, 2).map(x => `<div class="s">${esc(x.title)}</div>`).join('')}</div>${I('chev', 16)}</div>`; }).join('')}</div></div>`;
  } else {
    const log = E.dayLog(day);
    body = `<div class="card"><div class="list">${log.map(x => `<div class="item ${x.upcoming ? 'up' : ''} ${x.fail ? 'fail' : ''}"><div class="ico-box sm" style="color:${E.CAL[x.type][2]}">${I(E.CAL[x.type][1], 16)}</div>
      <div class="grow"><div class="t" style="white-space:normal">${esc(x.title)}</div><div class="s">${esc(E.CAL[x.type][0])}${x.at ? ' · ' + esc(E.fmtTime(new Date(x.at), st().settings.clock24)) : ''}${x.upcoming ? ' · upcoming' : ''}</div></div>${x.exp ? `<span class="exp">+${x.exp}</span>` : ''}</div>`).join('') || U.empty(day > today ? 'Nothing scheduled for this day.' : 'Nothing was logged on this day.')}</div></div>`;
  }
  return `<div class="stack">${U.clockLine('slim')}
    <div class="seg cal-seg">${[['month', 'Month'], ['week', 'Week'], ['day', 'Day']].map(([k, l]) => `<button type="button" class="${k === view ? 'on' : ''}" onclick="ASC.ui.go('calendar/${k}/${day}')">${l}</button>`).join('')}</div>
    <div class="row between cal-nav"><button class="icon-btn" aria-label="Previous" onclick="ASC.ui.go('calendar/${view}/${prev}')">${I('left')}</button><b>${esc(label)}</b>
      <span class="row" style="gap:4px"><button class="btn sm" onclick="ASC.ui.go('calendar/${view}/${today}')">Today</button><button class="icon-btn" aria-label="Next" onclick="ASC.ui.go('calendar/${view}/${next}')">${I('right')}</button></span></div>
    ${body}
    <div class="cal-legend">${Object.entries(E.CAL).map(([k, [l, , c]]) => `<span><i style="background:${c}"></i>${esc(l)}</span>`).join('')}</div></div>`;
};

/* ---------- growth timeline ---------- */
V.timeline = arg => {
  const n = [7, 30, 90].includes(Number(arg)) ? Number(arg) : 30, g = E.growth(n), max = Math.max(10, ...g.map(x => x.exp)), bw = 300 / n;
  const chart = `<svg class="chart" viewBox="0 0 300 130" role="img" aria-label="Daily EXP over the last ${n} days">${g.map((x, i) => { const h = x.exp / max * 100;
    return `<rect x="${(i * bw + bw * 0.15).toFixed(1)}" y="${(110 - h).toFixed(1)}" width="${(bw * 0.7).toFixed(1)}" height="${h.toFixed(1)}" rx="1.5" fill="${x.levelUp ? '#f6c65b' : '#4fc3ff'}"/>${x.levelUp && n <= 30 ? `<text x="${(i * bw + bw / 2).toFixed(1)}" y="${(104 - h).toFixed(1)}" text-anchor="middle" font-size="7" fill="#f6c65b">LV${x.level}</text>` : ''}`; }).join('')}
    <text x="0" y="126" font-size="8" fill="#7b8aa3">${esc(A.fmtDay(g[0].day))}</text><text x="300" y="126" font-size="8" fill="#7b8aa3" text-anchor="end">Today</text></svg>`;
  const tot = g.reduce((a, x) => a + x.exp, 0), act = g.filter(x => x.exp > 0).length, ms = g.filter(x => x.milestones.length || x.levelUp).reverse();
  return `<div class="stack"><div class="seg">${[7, 30, 90].map(k => `<button type="button" class="${k === n ? 'on' : ''}" onclick="ASC.ui.go('timeline/${k}')">${k} days</button>`).join('')}</div>
    <section class="card"><div class="card-head"><h2>Daily EXP</h2><span class="tiny"><span class="blue">■</span> EXP <span class="gold">■</span> level up</span></div>${chart}
      <div class="stat2" style="margin-top:10px"><div class="card flat"><div class="eyebrow">EXP earned</div><div class="big-n">${tot}</div></div><div class="card flat"><div class="eyebrow">Active days</div><div class="big-n">${act}<span class="small muted"> / ${n}</span></div></div></div></section>
    <section class="card"><div class="card-head"><h2>Milestones</h2></div><div class="list">${ms.map(x => `<div class="item"><div class="cal-wd"><b>${A.parseDay(x.day).getDate()}</b><span>${A.MONTHS[A.parseDay(x.day).getMonth()].slice(0, 3)}</span></div><div class="grow">${x.levelUp ? `<div class="t gold">Reached level ${x.level}</div>` : ''}${x.milestones.map(t => `<div class="s" style="white-space:normal">${esc(t)}</div>`).join('')}</div></div>`).join('') || U.empty('Milestones you reach will appear here.')}</div></section></div>`;
};

/* ---------- reports with comparison to the previous period ---------- */
V.reports = arg => {
  const [k0, o0] = String(arg || '').split('/'), kind = ['day', 'week', 'month', 'year'].includes(k0) ? k0 : 'week', off = Math.min(0, parseInt(o0, 10) || 0);
  const seg = `<div class="seg">${[['day', 'Day'], ['week', 'Week'], ['month', 'Month'], ['year', 'Year']].map(([k, l]) => `<button type="button" class="${k === kind ? 'on' : ''}" onclick="ASC.ui.go('reports/${k}/0')">${l}</button>`).join('')}</div>`;
  if (kind === 'year' && !E.has('yearly')) return `<div class="stack">${seg}<section class="card premium-lock"><div class="eyebrow gold">ASCEND Premium</div><h2 style="margin:6px 0">Yearly reports</h2><p class="small muted">Daily, weekly and monthly reports stay free. Yearly reports are part of Premium.</p><button class="btn gold block" onclick="ASC.ui.go('plans')">See plans</button></section></div>`;
  const { cur, prev, delta } = E.compare(kind, off), money = k => k === 'income' || k === 'expense' || k === 'net';
  const rows = [['exp', 'EXP earned', 1], ['missions', 'Missions completed', 1], ['activeDays', 'Active days', 1], ['fails', 'Missions failed', -1], ['income', 'Income', 1], ['expense', 'Spending', -1], ['net', 'Net', 1], ['workouts', 'Workouts', 1], ['studyMin', 'Study minutes', 1], ['habitChecks', 'Habit check-ins', 1]];
  const fmt = (k, v) => money(k) ? A.money(v) : String(v), maxCat = Math.max(1, ...Object.values(cur.byCat));
  return `<div class="stack">${seg}
    <div class="row between cal-nav"><button class="icon-btn" aria-label="Previous period" onclick="ASC.ui.go('reports/${kind}/${off - 1}')">${I('left')}</button><b>${esc(cur.period.label)}</b><button class="icon-btn" aria-label="Next period" ${off >= 0 ? 'disabled' : ''} onclick="ASC.ui.go('reports/${kind}/${off + 1}')">${I('right')}</button></div>
    <section class="card"><div class="card-head"><h2>Compared with ${esc(prev.period.label)}</h2></div><div class="rep">${rows.map(([k, l, good]) => { const d = delta[k], cls = d === 0 ? 'dim' : (d > 0) === (good > 0) ? 'green' : 'red';
      return `<div class="rep-row"><span class="small">${l}</span><b class="mono">${esc(fmt(k, cur[k]))}</b><span class="mono tiny ${cls}">${d === 0 ? '±0' : (d > 0 ? '+' : '−') + esc(fmt(k, Math.abs(d)))}</span></div>`; }).join('')}</div></section>
    <section class="card"><div class="card-head"><h2>EXP by area</h2></div>${Object.entries(cur.byCat).sort((a, b) => b[1] - a[1]).map(([c, v]) => `<div style="margin:8px 0"><div class="row between small"><span>${esc((A.CATS[c] || { name: c === 'other' ? 'Other' : c }).name)}</span><span class="mono muted">${v}</span></div>${U.bar(v / maxCat * 100)}</div>`).join('') || U.empty('No EXP in this period.')}</section>
    <p class="tiny dim">Finance figures come straight from your ledger. EXP and game rewards never change your financial records.</p></div>`;
};

/* ---------- Mission Archive ---------- */
V.archive = arg => {
  const f = ['done', 'failed', 'paused', 'abandoned'].includes(arg) ? arg : 'all', list = E.archive(f);
  return `<div class="stack"><div class="seg">${[['all', 'All'], ['done', 'Completed'], ['failed', 'Failed'], ['paused', 'Paused'], ['abandoned', 'Abandoned']].map(([k, l]) => `<button type="button" class="${k === f ? 'on' : ''}" onclick="ASC.ui.go('archive/${k}')">${l}</button>`).join('')}</div>
    <div class="card"><div class="list">${list.slice(0, 150).map(x => `<div class="item ${x.kind === 'Main' ? 'tap' : ''}" ${x.kind === 'Main' ? `onclick="ASC.ui.go('mission/${x.id}')"` : x.ref ? `onclick="ASC.ui.go('mission/${x.ref}')"` : ''}>
      <div class="grow"><div class="t" style="white-space:normal">${esc(x.title)}</div><div class="s">${esc(x.kind)} · ${esc(catName(x.cat))}${x.at ? ' · ' + esc(A.fmtDay(String(x.at).slice(0, 10))) : ''}</div></div>
      <span class="pill arc-${x.status}">${esc(E.ARCHIVE_STATUS[x.status] || x.status)}</span>
      ${x.kind === 'Main' && (x.status === 'abandoned' || x.status === 'paused') ? `<button class="btn sm" onclick="event.stopPropagation();ASC.act.restoreMain('${x.id}')">Resume</button>` : ''}</div>`).join('') || U.empty('Nothing here yet.')}</div></div></div>`;
};

/* ---------- Main Mission briefing ---------- */
V.briefing = id => {
  const m = st().mains.find(x => x.id === id); if (!m) return U.empty('Mission not found.');
  const b = E.briefing(m), cat = A.CATS[m.cat] || A.CATS.custom, sec = (k, t, body) => `<div class="br-sec" style="--k:${k}"><div class="eyebrow blue">${t}</div>${body}</div>`;
  return `<div class="stack"><section class="card briefing">
    <div class="br-head"><span class="br-k">${I('spark', 14)} MISSION BRIEFING</span><span class="mono tiny dim">${esc(catName(m.cat))}</span></div>
    <div class="br-title"><div class="ico-box">${I(cat.icon)}</div><h2>${esc(m.title)}</h2></div>
    ${sec(0, 'Objective', `<p>${esc(b.objective)}</p>`)}
    ${sec(1, 'Why it matters', `<p class="small">${esc(b.significance)}</p>`)}
    ${sec(2, 'Mission profile', `<div class="stat2"><div class="card flat"><div class="eyebrow">Difficulty</div><b>${esc(b.difficulty)}</b></div><div class="card flat"><div class="eyebrow">Expected</div><b class="small">${esc(b.duration)}</b></div></div>`)}
    ${sec(3, 'Milestones', `<div class="list">${b.milestones.map((x, i) => `<div class="item"><span class="mono tiny dim">${String(i + 1).padStart(2, '0')}</span><div class="grow"><div class="t" style="white-space:normal">${esc(x.title)}</div>${U.bar(x.prog.pct, x.status === 'done' ? 'gold' : '')}</div></div>`).join('') || U.empty('No sub-missions yet.')}</div>${b.reserve ? `<p class="tiny dim">${b.reserve} more in reserve if you want to swap one.</p>` : ''}`)}
    ${b.activities.length ? sec(4, 'Recommended activities', `<ul class="br-list">${b.activities.map(a => `<li>${esc(a)}</li>`).join('')}</ul>`) : ''}
    ${sec(5, 'Completion', `<p class="small">${esc(b.completion)}</p>`)}
    ${sec(6, 'Rewards', `<p class="small"><span class="exp">+${b.rewards.main} EXP</span> on completion, <span class="exp">+${b.rewards.perSub} EXP</span> for each of ${b.rewards.subs} sub-missions, and growth in ${esc(b.rewards.attr)}. Rewards are set by the System and cannot be bought.</p>`)}
    ${m.acceptedAt ? `<button class="btn block" onclick="ASC.ui.go('mission/${m.id}')">Open mission ${I('chev', 16)}</button>` : `<button class="btn primary block br-accept" id="acceptMain" onclick="ASC.act.acceptMain('${m.id}')">${I('check')} Accept mission</button>`}
  </section></div>`;
};

/* ---------- the Sin's arena ---------- */
const bossV3 = V.boss;
V.boss = id => {
  const x = A.SIN[id], s = st(); if (!x || (!s.bosses[id] && (!E.activeSin() || E.activeSin().id !== id))) return bossV3(id);
  const bb = E.boss(id), foes = E.foes(x), stage = Math.min(bb.stage, 4), f = foes[stage], a = A.ARENAS[id], cur = E.currentFoe(), ph = cur && cur.sin.id === id ? E.phaseOf(cur) : 0;
  const hero = `<section class="arena" style="--sin:${x.color};background:radial-gradient(120% 90% at 50% 0%,${a.sky[0]},${a.sky[1]} 75%)"><canvas class="arena-wx" data-wx="${esc(a.weather)}" aria-hidden="true"></canvas>
    <div class="arena-top"><span class="eyebrow">${esc(a.arena)}</span>${bb.defeatedAt ? '<span class="pill gold">CLEARED</span>' : U.threatBadge(f.threat)}</div>
    <div class="arena-art">${U.foeArt(bb.defeatedAt ? foes[4] : f, x, bb.defeatedAt ? 'dead' : 'idle')}</div>
    <div class="arena-name"><b>${esc(bb.defeatedAt ? x.name : f.name)}</b><span>${esc(bb.defeatedAt ? 'Defeated' : f.kind + ' · ' + f.cls)}</span></div>
    ${bb.defeatedAt ? '' : `<div class="arena-hp">${U.bar(bb.hp / f.hp * 100, 'hp')}<span class="mono tiny">${bb.hp} / ${f.hp} HP${ph ? ' · phase ' + ph + ' of 3' : ''}</span></div>
    <div class="arena-atk"><b>${esc(ph ? a.attacks[ph - 1] : f.attack)}</b><span>${esc(f.move)}</span></div>`}</section>
    <section class="card"><div class="small muted">${esc(a.personality)}</div></section>`;
  return hero + bossV3(id);
};
U.hydrateV4 = root => { root.querySelectorAll('canvas.arena-wx').forEach(cv => FX.weather(cv, { kind: cv.dataset.wx })); };

/* ---------- Plans & Premium ---------- */
V.plans = () => {
  const s = st(), sub = s.account.sub, state = E.subState(sub), bill = A.billing.status(), P2 = A.PLANS;
  const buy = (sku, label) => `<button class="btn ${label.includes('Annual') ? 'gold' : ''} block" ${bill.ok ? `onclick="ASC.act.buy('${sku}')"` : 'disabled'}>${esc(label)}</button>`;
  return `<div class="stack">
  <section class="card"><div class="card-head"><h2>Your plan</h2><span class="pill ${E.isPremium() ? 'gold' : 'blue'}">${E.isPremium() ? 'PREMIUM' : 'FREE'}</span></div>
    <p class="small">${esc(E.SUB_TEXT[state])}${sub && sub.expiresAt && state !== 'expired' ? ' · renews or ends on ' + esc(A.fmtDay(sub.expiresAt.slice(0, 10))) : ''}</p>
    ${sub ? `<a class="btn block" style="margin-top:10px" href="https://play.google.com/store/account/subscriptions" target="_blank" rel="noopener">Manage or cancel in Google Play</a>` : ''}</section>
  <section class="card"><div class="eyebrow blue">${esc(P2.free.name)}</div><p class="small muted" style="margin:4px 0 8px">${esc(P2.free.blurb)}</p><ul class="br-list">${P2.free.has.map(h => `<li>${esc(h)}</li>`).join('')}</ul></section>
  <section class="card premium"><div class="eyebrow gold">${esc(P2.premium.name)}</div><p class="small muted" style="margin:4px 0 8px">${esc(P2.premium.blurb)}</p><ul class="br-list">${P2.premium.has.map(h => `<li>${esc(h)}</li>`).join('')}</ul>
    <p class="tiny dim" style="margin:8px 0">${P2.premium.trialDays}-day free trial for new subscribers. Prices are shown by Google Play in your currency before you confirm. Premium never sells EXP, levels or combat advantages.</p>
    <div class="two">${buy(P2.premium.skus.monthly, 'Monthly')}${buy(P2.premium.skus.annual, 'Annual · save more')}</div>
    <div class="notice-line">${I('shield', 14)} ${esc(bill.text)}</div>
    <button class="btn block" style="margin-top:8px" ${bill.ok ? 'onclick="ASC.act.restorePurchases()"' : 'disabled'}>Restore purchases</button></section>
  <section class="card"><div class="card-head"><h2>Cosmetics</h2><span class="tiny dim">one-time</span></div><div class="list">${A.COSMETICS.map(c => `<div class="item"><span class="swatch" style="background:${c.accent}"></span><div class="grow"><div class="t">${esc(c.name)}</div><div class="s">${E.owns(c.id) ? 'Owned' : 'Looks only, no gameplay effect'}</div></div>
    <button class="btn sm" onclick="ASC.act.preview('${c.id}')">Preview</button>${E.owns(c.id) ? `<button class="btn sm primary" onclick="ASC.act.equip('${c.id}')">Use</button>` : `<button class="btn sm" ${bill.ok ? `onclick="ASC.act.buy('${c.sku}')"` : 'disabled'}>Buy</button>`}</div>`).join('')}</div></section>
  <section class="card"><div class="eyebrow">${esc(P2.supporter.name)}</div><p class="small muted" style="margin:4px 0 10px">${esc(P2.supporter.blurb)}</p><button class="btn block" ${bill.ok ? `onclick="ASC.act.buy('${P2.supporter.skus.tier1}')"` : 'disabled'}>Support ASCEND</button>${s.account.supporter ? '<p class="small gold" style="margin-top:8px">Thank you for supporting ASCEND.</p>' : ''}</section>
  <section class="card"><div class="card-head"><h2>Billing history</h2></div><div class="list">${s.account.history.map(h => `<div class="item"><div class="grow"><div class="t">${esc(h.sku)}</div><div class="s">${esc(A.fmtDay(String(h.at).slice(0, 10)))}${h.orderId ? ' · ' + esc(h.orderId) : ''}</div></div><span class="small">${esc(h.amount)}</span></div>`).join('') || U.empty('No purchases. ASCEND never stores card details; Google Play handles payment.')}</div></section>
  </div>`;
};

/* ---------- ASCEND AI ---------- */
V.ai = () => {
  const s = st(), stt = A.ai.status(), u = A.ai.usage();
  return `<div class="stack">
  <section class="card"><div class="card-head"><h2>ASCEND AI administrator</h2><span class="pill">${stt.ok ? 'READY' : 'NOT CONNECTED'}</span></div>
    <p class="small muted">${esc(stt.text)} The rule-based System Administrator keeps working offline either way.</p></section>
  <section class="card"><div class="card-head"><h2>What the AI may see</h2></div>
    <p class="small muted" style="margin-bottom:10px">Nothing is shared unless you switch it on here. Journal text, account names and notes are never shared.</p>
    ${Object.entries(A.AI_SCOPES).map(([k, l]) => `<label class="row small" style="margin-bottom:10px;align-items:flex-start"><input type="checkbox" style="width:20px;min-height:20px" ${s.ai.consent[k] ? 'checked' : ''} onchange="ASC.act.aiConsent('${k}',this.checked)"> <span><b>${esc(k[0].toUpperCase() + k.slice(1))}</b><br><span class="muted">${esc(l)}</span></span></label>`).join('')}
    ${s.ai.consentAt ? `<p class="tiny dim">Last changed ${esc(A.fmtDay(s.ai.consentAt.slice(0, 10)))}.</p>` : ''}</section>
  <section class="card"><div class="card-head"><h2>Preview</h2><span class="tiny dim">exactly what would be sent</span></div><pre class="ai-pre">${esc(JSON.stringify(A.ai.payload(), null, 2))}</pre></section>
  <section class="card"><div class="card-head"><h2>Usage this month</h2></div><p class="small">${u.calls} of ${u.limit} questions · ${u.tokens} tokens · cost ${u.cost ? '$' + u.cost.toFixed(2) : '$0.00'}</p>
    <div class="field" style="margin-top:10px"><label for="aiQ">Ask the administrator</label><input id="aiQ" maxlength="300" placeholder="How can I save more this month?" ${stt.ok ? '' : 'disabled'}></div>
    <button class="btn primary block" ${stt.ok ? 'onclick="ASC.act.aiAsk()"' : 'disabled'}>Ask</button>${stt.ok ? '' : `<p class="tiny dim" style="margin-top:8px">${esc(stt.why === 'premium' ? 'Part of ASCEND Premium.' : 'Waiting for a provider to be connected.')}</p>`}</section>
  </div>`;
};

/* ---------- router hooks: lock screen, music by screen, arenas, enemy attacks, phases ---------- */
const renderV3 = U.render;
U.render = keepScroll => {
  renderV3(keepScroll);
  if (!A.state.profile.onboarded) return;
  U.hydrateV4($('view')); U.lockOverlay();
  if (A.sound && !(A.story && A.story.root)) A.sound.forRoute(U.current.name, U.current.arg);
};
const eventsV3 = U.events;
U.events = evs => {
  eventsV3(evs);
  for (const ev of evs || []) {
    if (ev.type === 'foe' && !ev.bossDefeated) { const cur = E.currentFoe(); if (cur && cur.sin.id === ev.sin) FX.push('encounter', { sin: ev.sin, foe: cur.foe }); }
    if (ev.type === 'phase') FX.push('phase', ev);
  }
};
const tickV3 = U.tick;
U.tick = quiet => {
  const s = A.state, ids = s && s.profile.onboarded ? new Set(s.challenges.map(c => c.id)) : null;
  tickV3(quiet); if (!ids) return;
  s.challenges.filter(c => !ids.has(c.id) && c.source === 'sin' && !c.trial && c.status === 'active').forEach(c => {
    const F4 = A.FORCES[c.sin], i = Math.max(0, A.SIN[c.sin].minions.indexOf(c.minion));
    FX.push('attack', { sin: c.sin, foe: c.minion || A.SIN[c.sin].name, attack: F4 ? F4.foes[Math.min(i, 2)].attack : 'an attack', title: c.title, left: E.fmtLeft(E.timeLeft(c)) });
  });
  if (s.lockdown && s.lockdown.until && !E.lockActive()) { E.endLock(false); A.save(); FX.notice('Lockdown is over. Welcome back, Player.'); }
  U.lockOverlay();
};
