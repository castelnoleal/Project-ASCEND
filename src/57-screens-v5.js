/* ===== MODULE: screens v5 — a simpler Home, the Familiar, Allies (online play) and the weekly board ===== */
(() => {
const S = () => A.state;
const initial = n => esc((String(n || 'P').trim()[0] || 'P').toUpperCase());
Object.assign(P, { alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/>' });
Object.assign(U.titles, { familiar: 'Familiar', social: 'Allies', board: 'People to learn from' });

/* ---------- HOME: who you are, the one thing to do next, today, your companions ---------- */
// The single most important line right now. A fading familiar comes first because it can be lost.
U.alertV5 = () => {
  const f = E.familiar();
  if (f && f.status === 'fading') return `<button class="sys alert" style="--sin:#ff7d8e" onclick="ASC.ui.go('familiar')"><span class="tag">${I('heart', 12)} FADING</span><span class="grow">${esc(f.name)} is fading. Finish ${Math.max(0, A.FAMILIAR.reviveMissions - f.revive)} mission${A.FAMILIAR.reviveMissions - f.revive === 1 ? '' : 's'} to bring it back.</span>${I('chev', 16)}</button>`;
  if (E.lockActive && E.lockActive()) return '';
  return U.alertLine();
};
U.nextUp = () => {
  const s = S(), prim = E.primaryMain();
  const special = s.challenges.filter(c => c.status === 'active' && c.once && !E.isDone(c) && c.deadline).sort((a, b) => E.timeLeft(a) - E.timeLeft(b));
  const { daily } = E.todayItems(), open = daily.filter(c => !E.isDone(c));
  if (prim && !prim.acceptedAt) return { kind: 'brief', prim };
  const c = special[0] || open[0];
  if (c) return { kind: 'challenge', c };
  const nx = E.nextTask(prim); if (nx) return { kind: 'task', nx, prim };
  return prim ? { kind: 'none' } : { kind: 'nomain' };
};
const nextCard = n => {
  if (n.kind === 'brief') return `<section class="card h5-next tap" onclick="ASC.ui.go('briefing/${n.prim.id}')"><div class="eyebrow blue">Next up · briefing ready</div><div class="row"><div class="ico-box">${I(A.CATS[n.prim.cat].icon)}</div><div class="grow"><div class="t" style="font-weight:600">${esc(n.prim.title)}</div><div class="s small muted">Read it and accept the mission to begin.</div></div>${I('chev', 18)}</div></section>`;
  if (n.kind === 'challenge') return `<section class="card h5-next"><div class="eyebrow blue">Next up</div><div class="list">${challengeRow(n.c)}</div></section>`;
  if (n.kind === 'task') return `<section class="card h5-next"><div class="eyebrow blue">Next up · ${esc(n.prim.title)}</div><div class="list"><div class="item"><button class="chk" aria-label="Complete step" onclick="ASC.act.task('${n.nx.sub.id}','${n.nx.task.id}')">${I('check', 16)}</button><div class="grow"><div class="t">${esc(n.nx.task.title)}</div><div class="s">${esc(n.nx.sub.title)}</div></div><span class="exp">+${E.RULES.kinds.subtask.exp}</span></div></div></section>`;
  if (n.kind === 'nomain') return `<button class="btn primary block" onclick="ASC.act.newMain()">${I('plus')} Choose a main mission</button>`;
  return `<section class="card h5-next"><div class="eyebrow green">All clear</div><p class="small muted" style="margin-top:4px">Everything for today is done. Rest counts too.</p></section>`;
};
const famMini = () => {
  const f = E.familiar();
  if (!E.familiarUnlocked()) return `<button class="card h5-mini lock" onclick="ASC.ui.go('familiar')"><span class="art">${I('lock', 22)}</span><span class="grow"><span class="t">Familiar</span><span class="s">Unlocks at LV ${A.FAMILIAR.unlockLevel}</span></span></button>`;
  if (!f || f.status === 'fallen') return `<button class="card h5-mini" onclick="ASC.ui.go('familiar')"><span class="art">${I('spark', 24)}</span><span class="grow"><span class="t">${f ? 'A new egg' : 'Familiar ready'}</span><span class="s">${f ? 'Waiting for you' : 'Choose your companion'}</span></span></button>`;
  const m = E.familiarMood(f), low = f.status === 'fading' || f.health < 30;
  return `<button class="card h5-mini" onclick="ASC.ui.go('familiar')"><span class="art">${U.familiarArt(f, { size: 46 })}</span><span class="grow"><span class="t">${esc(f.name)} ${low ? '<span class="h5-dot"></span>' : ''}</span><span class="s">${esc(m.label)}</span>${f.status === 'egg' ? U.bar(f.incubate / A.FAMILIAR.hatchDays * 100, 'thin') : U.bar(f.health, 'thin fam ' + (low ? 'low' : ''))}</span></button>`;
};
const foeMini = () => {
  const cur = E.currentFoe();
  if (!cur) { const nx = E.nextSin(); return `<button class="card h5-mini lock" onclick="ASC.ui.go('missions/bosses')"><span class="art">${I('crown', 22)}</span><span class="grow"><span class="t">The Sins</span><span class="s">${nx ? 'Next stirs at LV ' + nx.level : 'All seven defeated'}</span></span></button>`; }
  return `<button class="card h5-mini foe" style="--sin:${cur.sin.color}" onclick="ASC.ui.go('boss/${cur.sin.id}')"><span class="art">${U.foeArt(cur.foe, cur.sin, 'mini-h')}</span><span class="grow"><span class="t">${esc(cur.foe.name)}</span><span class="s">${cur.hp} / ${cur.max} HP</span>${U.bar(cur.hp / cur.max * 100, 'thin hp')}</span></button>`;
};
V.home = () => {
  const s = S(), L = E.levelInfo(), streak = E.streakNow(), n = U.nextUp();
  const { daily, done } = E.todayItems(), skip = n.kind === 'challenge' ? n.c.id : null;
  const rest = daily.filter(x => x.id !== skip && !E.isDone(x)).slice(0, 3);
  const money = s.finance.accounts.length ? `${A.moneyShort(A.F.liquid())} available` : null;
  return `<div class="h5">
  <section class="card h5-hero" aria-label="Player status">${U.clockLine('h5-clock')}
    <div class="h5-top"><span class="h5-av">${initial(s.profile.name)}</span><div style="min-width:0"><div class="h5-name">${esc(s.profile.name)}</div><div class="h5-sub">${esc(s.profile.title || (A.CATS[s.profile.primary] || A.CATS.custom).name + ' path')}</div></div>
      <div class="h5-lv"><b>LV ${L.level}</b><span>RANK ${E.rank(L.level)}</span></div></div>
    <div class="h5-exp" role="progressbar" aria-valuenow="${L.xp}" aria-valuemax="${L.need}" aria-label="Experience"><i style="width:${A.clamp(L.xp / L.need * 100, 0, 100).toFixed(1)}%"></i></div>
    <div class="h5-meta"><span class="mono">${L.xp} / ${L.need} EXP</span>${streak ? `<span class="h5-chip gold">${I('flame', 13)} ${streak}-day streak</span>` : ''}
</div>
  </section>
  ${U.alertV5()}
  ${U.aspectCard()}
  ${nextCard(n)}
  ${rest.length || daily.length ? `<section class="card"><div class="card-head"><h2>Today</h2><button class="link" onclick="ASC.ui.go('missions/challenges')">${done} / ${daily.length} done ${I('chev', 14)}</button></div>
    <div class="list">${rest.map(challengeRow).join('') || `<div class="empty" style="padding:8px">${done === daily.length ? 'All daily challenges done.' : 'Nothing else waiting.'}</div>`}</div></section>` : ''}
  <div class="h5-duo">${famMini()}${foeMini()}</div>
  <nav class="h5-dock" aria-label="Shortcuts">
    <button onclick="ASC.ui.go('finance')">${I('wallet', 20)}<span>${money ? esc(money) : 'Finance'}</span></button>
    <button onclick="ASC.ui.go('calendar')">${I('calendar', 20)}<span>Calendar</span></button>
    <button onclick="ASC.ui.go('rituals')">${I('drop', 20)}<span>Rituals</span></button>
    <button onclick="ASC.ui.go('social')">${I('users', 20)}<span>Allies${(s.online.requests.in.length || E.rallyReady()) ? ' <i class="h5-dot"></i>' : ''}</span></button>
  </nav></div>`;
};

/* ---------- FAMILIAR ---------- */
const STAT_NAME = { power: 'Power', ward: 'Ward', spirit: 'Spirit', focus: 'Focus' };
V.familiar = () => {
  const s = S(), f = E.familiar(), L = E.levelInfo(), FAM = A.FAMILIAR;
  if (!E.familiarUnlocked()) return `<div class="stack"><section class="card fam-hero"><div style="opacity:.5">${U.familiarArt({ species: 'lumen', status: 'egg', incubate: 0, name: 'Egg' }, { size: 120 })}</div>
    <div class="fam-name">A companion is waiting</div><p class="fam-mood">Reach LV ${FAM.unlockLevel} to receive an egg. You are LV ${L.level}.</p><div style="margin-top:12px">${U.bar(L.level / FAM.unlockLevel * 100)}</div></section>${howItWorks()}</div>`;
  if (E.canAdopt()) return adoptView(f);
  const m = E.familiarMood(f), sp = FAM.species[f.species], st = E.familiarStage(f), stats = E.familiarStats(f);
  return `<div class="stack">
  <section class="card fam-hero">${U.familiarArt(f, { size: 170 })}
    <div class="fam-name">${esc(f.name)}</div><div class="small" style="color:${sp.color}">${esc(sp.kind)}${st ? ' · ' + esc(st.name) : ''}${f.status === 'egg' ? ' · egg' : ''}</div>
    <p class="fam-mood">${esc(m.line)}</p>
    ${f.status === 'egg' ? `<div class="fam-bars"><div class="row between"><span>Hatching</span><span class="mono">${f.incubate} / ${FAM.hatchDays} days</span></div>${U.bar(f.incubate / FAM.hatchDays * 100, 'gold')}</div>`
      : `<div class="fam-bars"><div><div class="row between"><span>Health</span><span class="mono">${f.health} / 100</span></div>${U.bar(f.health, 'fam ' + (f.health < 30 ? 'low' : ''))}</div>
        <div><div class="row between"><span>Affinity</span><span class="mono">${f.affinity} / 100</span></div>${U.bar(f.affinity, 'aff')}</div>
        ${f.status === 'fading' ? `<div><div class="row between red"><span>Bring it back</span><span class="mono">${f.revive} / ${FAM.reviveMissions} missions</span></div>${U.bar(f.revive / FAM.reviveMissions * 100, 'red')}</div>` : ''}</div>`}
    <div class="two" style="margin-top:14px"><button class="btn" type="button" onclick="ASC.act.famRename()">${I('pen', 16)} Rename</button>
      <button class="btn ${f.status === 'alive' && f.petDay !== A.today() ? 'primary' : ''}" type="button" ${f.status === 'alive' && f.petDay !== A.today() ? '' : 'disabled'} onclick="ASC.act.famPet(this)">${I('heart', 16)} ${f.petDay === A.today() ? 'Bonded today' : 'Spend a moment'}</button></div>
  </section>
  ${stats ? `<section class="card"><div class="card-head"><h2>Stats</h2><span class="tiny dim">${E.familiarDmg() ? '+' + Math.round(E.familiarDmg() * 100) + '% damage vs Sins' : 'Grows with your attributes'}</span></div>
    <div class="fam-stats">${Object.entries(stats).map(([k, v]) => `<div><b>${v}</b><span>${STAT_NAME[k]}</span></div>`).join('')}</div>
    <p class="tiny dim" style="margin-top:10px">Stats come from the attributes you train after it hatches, its bond with you and its stage. It helps in battle, never with EXP or money records.</p></section>` : ''}
  ${f.log.length ? `<section class="card fam-log"><div class="card-head"><h2>Together</h2></div><div class="list">${f.log.slice(0, 8).map(l => `<div class="item"><span class="mono tiny dim" style="width:52px;flex:none">${esc(A.fmtDay(l.day))}</span><div class="grow"><div class="s" style="white-space:normal;color:var(--text)">${esc(l.text)}</div></div></div>`).join('')}</div></section>` : ''}
  ${howItWorks()}${memorial()}</div>`;
};
const adoptView = f => {
  const FAM = A.FAMILIAR, pick = U._famPick || 'lumen';
  return `<div class="stack">${f ? `<section class="card"><p class="small muted">${esc(f.name)} fell, and a new egg is waiting. Choose a companion when you are ready.</p></section>` : `<section class="card fam-hero"><div class="fam-name">Choose your familiar</div><p class="fam-mood">It hatches after ${FAM.hatchDays} days of real progress, then grows with you. Neglect hurts it.</p></section>`}
  <div class="fam-pick">${Object.entries(FAM.species).map(([k, sp]) => `<button type="button" class="${pick === k ? 'on' : ''}" onclick="ASC.act.famPick('${k}')">${U.familiarArt({ species: k, status: 'alive', name: sp.name, health: 80, affinity: 0, hatchedAt: A.today(), log: [] }, { size: 64 })}
    <span class="grow"><span class="t" style="font-weight:650">${esc(sp.name)} <span class="small" style="color:${sp.color}">${esc(sp.kind)}</span></span><span class="s small muted" style="white-space:normal">${esc(sp.blurb)}</span></span></button>`).join('')}</div>
  <section class="card"><div class="field"><label for="famName">Name</label><input id="famName" maxlength="18" placeholder="${esc(FAM.species[pick].name)}" autocomplete="off"></div>
    <button class="btn primary block" type="button" onclick="ASC.act.famAdopt()">${I('spark', 18)} Receive the egg</button></section>${memorial()}</div>`;
};

const howItWorks = () => `<section class="card"><div class="card-head"><h2>How it works</h2></div><div class="priv">
  <div>${I('check', 14)}<span>A day with ${A.FAMILIAR.activeExp}+ EXP feeds it and grows your bond.</span></div>
  <div>${I('alert', 14)}<span>Days with no progress and failed missions hurt it.</span></div>
  <div>${I('heart', 14)}<span>After ${A.FAMILIAR.fallAfter} days of neglect it starts to fade. Finish ${A.FAMILIAR.reviveMissions} missions within ${A.FAMILIAR.grace} days to bring it back, or it falls.</span></div>
  <div>${I('sword', 14)}<span>It grows through four stages and adds damage against the Sins.</span></div></div></section>`;
const memorial = () => { const m = S().memorial; return m.length ? `<section class="card"><div class="card-head"><h2>Remembered</h2></div><div class="list">${m.map(x => `<div class="item"><div class="grow"><div class="t">${esc(x.name)}</div><div class="s">${esc((A.FAMILIAR.species[x.species] || {}).kind || '')} · ${esc(x.stage)} · ${esc(A.fmtDay(x.from || x.to))} to ${esc(A.fmtDay(x.to))}</div></div></div>`).join('')}</div></section>` : ''; };

/* ---------- ALLIES: online play ---------- */
const NET_TEXT = { off: 'Online play is off', offline: 'No connection. Actions wait and send later.', unconfigured: 'GitHub account not linked yet', connecting: 'Connecting…', online: 'Online', error: 'Could not connect' };
V.social = () => {
  const s = S(), o = s.online, n = A.net, stt = n ? n.status : 'off';
  const privacy = `<div class="priv"><div>${I('check', 14)}<span>Shared: your ID, player name, level, rank, title, streak, missions this week and your familiar's kind.</span></div>
    <div>${I('lock', 14)}<span>Never shared: money, health, mind, journal, tasks, photos or anything else.</span></div><div>${I('users', 14)}<span>The weekly board only shows you if you join it.</span></div></div>`;
  if (!o.enabled) return `<div class="stack"><section class="card"><div class="eyebrow blue">Allies</div><h2 style="font-size:18px;margin:6px 0 4px">Play alongside friends</h2>
    <p class="small muted">Add friends by their ID, cheer each other on with rallies and take on co-op missions together. ASCEND keeps working offline either way.</p>${privacy}
    <button class="btn primary block" type="button" onclick="ASC.act.netOn()">${I('users', 18)} Turn on online play</button></section></div>`;
  const ready = E.rallyReady(), ins = o.requests.in, outs = o.requests.out, coops = o.coops.filter(k => k.status === 'open');
  return `<div class="stack">
  <section class="card"><div class="row between"><span class="row small"><i class="net-dot ${esc(stt)}"></i>${esc(NET_TEXT[stt] || stt)}</span><button class="btn sm ghost" type="button" onclick="ASC.act.netOff()">Turn off</button></div>
    ${o.login && stt !== 'unconfigured' ? `<div class="row between tiny dim" style="margin-top:6px"><span>GitHub: @${esc(o.login)}</span><span><button class="link" type="button" onclick="ASC.act.netCheck()">Check now</button> · <button class="link" type="button" onclick="ASC.act.ghUnlink()">Unlink</button></span></div>` : ''}
    ${stt === 'error' ? `<p class="tiny red" style="margin-top:6px">${esc(n.error)}</p><button class="btn sm" style="margin-top:8px" onclick="ASC.act.netRetry()">Try again</button>` : ''}
    ${stt === 'unconfigured' ? setupCard() : ''}
    <div style="margin-top:12px"><div class="eyebrow">Your ID</div><div class="row between" style="margin-top:4px"><span class="pid">${esc(o.pid || E.ensurePid())}</span><button class="btn sm" type="button" onclick="ASC.act.copyPid()">${I('share', 15)} Copy</button></div>
    <p class="tiny dim" style="margin-top:4px">Share it with friends so they can add you. New players show up within about 15 minutes; friends can also add you by your GitHub name.</p></div></section>
  ${ready ? `<div class="sys"><span class="tag">RALLY</span><span class="grow">${esc(ready.name)} cheered you on. Your next mission against a Sin deals ${Math.round(A.ONLINE.rallyDmg * 100)}% more damage.</span></div>` : ''}
  <section class="card"><div class="card-head"><h2>Add a friend</h2></div><div class="row"><input id="addPid" class="grow mono" maxlength="40" placeholder="ASC-XXXX-XXXX or @github-name" autocomplete="off" autocapitalize="characters"><button class="btn primary" type="button" onclick="ASC.act.addFriend()">Add</button></div></section>
  ${ins.length ? `<section class="card"><div class="card-head"><h2>Requests</h2><span class="pill gold">${ins.length}</span></div><div class="list">${ins.map(r => `<div class="item"><span class="ally-av">${initial(r.name)}</span><div class="grow"><div class="t">${esc(r.name)}</div><div class="s">LV ${esc(r.level || 1)} · ${esc(r.pid || '')}</div></div><button class="btn sm" onclick="ASC.act.declineFriend('${esc(r.uid)}')">Decline</button><button class="btn sm primary" onclick="ASC.act.acceptFriend('${esc(r.uid)}')">Accept</button></div>`).join('')}</div></section>` : ''}
  <section class="card"><div class="card-head"><h2>Friends</h2><span class="tiny dim">${o.friends.length}</span></div><div class="list">${o.friends.map(f => `<div class="item"><span class="ally-av">${initial(f.name)}</span><div class="grow" onclick="ASC.act.friendMenu('${esc(f.uid)}')"><div class="t">${esc(f.name)}</div><div class="s">LV ${esc(f.level || 1)} · ${esc(f.pid || '')}</div></div>
      <button class="btn sm" ${E.canRally(f.uid) ? '' : 'disabled'} onclick="ASC.act.rally('${esc(f.uid)}')">${E.canRally(f.uid) ? 'Rally' : 'Rallied'}</button><button class="btn sm primary" ${E.coopOpen().length < A.ONLINE.coopOpen ? '' : 'disabled'} onclick="ASC.act.coopPick('${esc(f.uid)}')">Co-op</button></div>`).join('')
      || U.empty(outs.length ? `Waiting for ${outs.length} friend request${outs.length === 1 ? '' : 's'} to be accepted.` : 'No friends yet. Add one with their ID.')}</div></section>
  ${coops.length ? `<section class="card"><div class="card-head"><h2>Co-op missions</h2><span class="tiny dim">${coops.length} / ${A.ONLINE.coopOpen}</span></div><div class="list">${coops.map(k => `<div class="item"><div class="ico-box">${I('users')}</div><div class="grow"><div class="t">${esc(k.title)}</div><div class="s">with ${esc(k.partner.name)} · ${k.mine ? 'you are done' : 'your part open'} · ${k.theirs ? 'they are done' : 'their part open'} · ${esc(E.fmtLeft(new Date(k.deadline) - A.now()))}</div></div><span class="exp">+${k.exp}</span></div>`).join('')}</div>
    <p class="tiny dim" style="margin-top:8px">Finish your part from Missions. The shared bonus arrives when you both finish.</p></section>` : ''}
  <section class="card"><label class="row small"><input type="checkbox" id="boardOn" style="width:20px;min-height:20px" ${o.board ? 'checked' : ''} onchange="ASC.act.boardToggle(this.checked)"> Show me on the weekly board</label>
    <button class="link" style="margin-top:6px" onclick="ASC.ui.go('board')">People to learn from this week ${I('chev', 14)}</button></section>
  <section class="card"><div class="card-head"><h2>What is shared</h2></div>${privacy}</section></div>`;
};
const setupCard = () => `<div style="margin-top:12px"><p class="small"><b>Link your GitHub account.</b> Online play runs on GitHub, so each player needs a free GitHub account.</p>
  <ol class="small muted" style="margin:8px 0 0 18px;padding:0;display:grid;gap:4px">
    <li>Sign in to GitHub, or create a free account.</li>
    <li><a href="https://github.com/settings/tokens/new?scopes=gist&amp;description=ASCEND%20online%20play" target="_blank" rel="noopener">Create a key</a> with only the <b>gist</b> box ticked. Pick an expiry date you like, then tap Generate.</li>
    <li>Copy the key (it starts with ghp_) and paste it here.</li></ol>
  <div class="field" style="margin-top:8px"><label for="ghTok">GitHub key</label><input id="ghTok" class="mono" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="ghp_…"></div>
  <button class="btn sm primary" type="button" onclick="ASC.act.ghLink()">Link and connect</button>
  <p class="tiny dim" style="margin-top:8px">The key can only edit your gists. It stays on this phone, is never shared and is not included in backups. Your public profile and the messages you send to allies are stored in a public gist on your GitHub account.</p></div>`;
/* ---------- the weekly board: people to learn from, not a race ---------- */
V.board = arg => {
  const n = A.net, scope = arg === 'friends' ? 'friends' : 'all', me = S().online.uid;
  const rows = n && n.boardScope === scope ? n.board : [];
  return `<p class="small muted" style="margin:0 2px 12px">Who kept showing up this week. A place for ideas and encouragement, not pressure.</p>
  <div class="tabs"><button class="${scope === 'all' ? 'on' : ''}" onclick="ASC.ui.go('board')">Everyone</button><button class="${scope === 'friends' ? 'on' : ''}" onclick="ASC.ui.go('board/friends')">Friends</button></div>
  <section class="card"><div class="list">${!n || !n.online() ? U.empty('Connect to see the board. Turn on online play in Allies.')
    : rows.length ? rows.map((r, i) => `<div class="item board-row ${r.uid === me ? 'me' : ''}"><span class="rk ${i < 3 ? 'top' : ''}">${i + 1}</span><span class="ally-av">${initial(r.name)}</span><div class="grow"><div class="t">${esc(r.name)}${r.uid === me ? ' <span class="pill blue">YOU</span>' : ''}</div><div class="s">LV ${esc(r.level)} · ${esc(r.title || 'Rank ' + r.rank)}${r.streak ? ' · ' + esc(r.streak) + '-day streak' : ''}</div></div><span class="exp">${esc(r.weekMissions)} done</span></div>`).join('')
    : `<div class="empty">${n.boardScope === scope ? 'Nobody on the board yet this week.' : 'Loading…'}</div>`}</div></section>
  <button class="btn block ghost" style="margin-top:10px" onclick="ASC.act.boardLoad('${scope}')">${I('repeat', 16)} Refresh</button>`;
};

/* ---------- Modules hub and Settings get the new parts ---------- */
const modulesV4 = V.modules;
V.modules = () => `<div class="section" style="margin-top:2px"><h2>Companions</h2></div>
  <div class="card"><div class="list">
    <div class="item tap" onclick="ASC.ui.go('familiar')"><div class="ico-box">${I('spark')}</div><div class="grow"><div class="t" style="font-weight:600">Familiar</div><div class="s">${esc(famSummary())}</div></div>${I('chev', 18)}</div>
    <div class="item tap" onclick="ASC.ui.go('social')"><div class="ico-box">${I('users')}</div><div class="grow"><div class="t" style="font-weight:600">Allies</div><div class="s">${esc(S().online.enabled ? S().online.friends.length + ' friend' + (S().online.friends.length === 1 ? '' : 's') + ' · ID ' + (S().online.pid || '') : 'Online play is off')}</div></div>${I('chev', 18)}</div>
  </div></div><div class="section"><h2>Your life</h2></div>${modulesV4()}`;
const famSummary = () => { const f = E.familiar(); if (!E.familiarUnlocked()) return `Unlocks at LV ${A.FAMILIAR.unlockLevel}`; if (!f || f.status === 'fallen') return 'Choose a companion'; return `${f.name} · ${E.familiarMood(f).label}`; };
const settingsV4 = V.settings;
V.settings = arg => settingsV4(arg).replace(/(id="setSound"[^>]*>[^<]*<\/label>)/, `$1
    <label class="row small" style="margin-bottom:12px"><input type="checkbox" id="setClick" style="width:20px;min-height:20px" ${S().settings.clickSound !== false ? 'checked' : ''}> Button click sounds</label>`);

/* ---------- router hooks: familiar days, online start, scenes ---------- */
const tickV4 = U.tick;
U.tick = quiet => {
  tickV4(quiet);
  const s = S(); if (!s || !s.profile.onboarded) return;
  const evs = E.familiarSync(); if (evs.length) { A.save(); U.famEvents(evs); }
};
U.famEvents = evs => {
  for (const ev of evs || []) if (ev.type === 'familiar') {
    if (ev.what === 'weak') U.toast(`${ev.name} is weak. One finished mission would help.`, 'warn', 'FAMILIAR');
    else FX.push('familiar', ev);
  }
};
const eventsV4 = U.events;
U.events = evs => { eventsV4(evs); U.famEvents((evs || []).filter(e => e.type === 'familiar' && e.what === 'revive')); };
const rewardV4 = U.reward;
U.reward = (res, what, scene) => {
  rewardV4(res, what, scene);
  if (res && res.rally) U.toast(`${res.rally}'s rally added damage`, 'gold', 'RALLY');
  if (res && res.coop && !res.coopBonus) U.toast(`Your part is done. The bonus arrives when ${res.coop.partner.name} finishes.`, '', 'CO-OP');
};
const renderV4 = U.render;
U.render = keepScroll => {
  renderV4(keepScroll);
  if (!U._netBoot && A.state && A.state.profile.onboarded) { U._netBoot = true; if (A.net && A.state.online.enabled) A.net.start(); }
  if (U.current.name === 'board' && A.net && A.net.online() && A.net.boardScope !== (U.current.arg === 'friends' ? 'friends' : 'all') && !A.net._loading) A.act.boardLoad(U.current.arg === 'friends' ? 'friends' : 'all');
};
})();
