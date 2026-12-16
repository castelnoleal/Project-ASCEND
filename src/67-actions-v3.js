/* ===== MODULE: actions v3 — record-to-complete missions, proof photos, gallery & sharing, rituals, paths, give-up taunts ===== */
const findCh = id => st().challenges.find(x => x.id === id);
let pending = null;   // { id, type, summary } between the input sheet, the proof sheet and the reward scene

/* ---------- completing a mission ---------- */
act.complete = id => {
  const c = findCh(id); if (!c) return;
  if (c.status !== 'active' || E.isDone(c)) return U.toast('Already complete.');
  pending = { id, type: c.input || null };
  if (c.input) return act.inputSheet(c.input, id);
  if (c.proof) return act.proofSheet(id);
  act.finishChallenge(id);
};
act.finishChallenge = id => {
  const c = findCh(id), p = pending && pending.id === id ? pending : {}; pending = null;
  const res = E.completeChallenge(id); A.save(); U.refresh();
  if (!c || !res.challenge) return U.reward(res, 'Challenge complete');
  U.reward(res, c.title, { force: true, kicker: c.trial ? 'Trial cleared' : c.source === 'sin' ? 'Attack repelled' : cadName[c.cad] + ' mission complete',
    stats: p.type ? E.stats(p.type) : null, summary: p.summary, benefit: (A.CATS[c.cat] || A.CATS.custom).benefit, quote: E.quote(c.id), note: res.reason ? E.reasonText(res.reason) : '' });
};

/* ---------- input sheets: record what you actually did ---------- */
const field = (id, label, input) => `<div class="field"><label for="${id}">${label}</label>${input}</div>`;
const num = (id, attrs = '') => `<input id="${id}" type="number" inputmode="decimal" ${attrs}>`;
act.inputSheet = (type, chId) => {
  const c = chId && findCh(chId), meta = A.INPUTS[type], s = st();
  const q = c ? `<p class="sc-quote small" style="margin:-6px 0 12px">“${esc(E.quote(c.id))}”</p>` : '';
  let body = '';
  switch (type) {
    case 'spend': body = `<div id="spLines">${act.spendLine()}</div><button type="button" class="link" onclick="ASC.act.addSpendLine()">${I('plus', 14)} Add another expense</button>
      ${s.finance.accounts.length > 1 ? field('spAcc', 'Paid from', `<select id="spAcc">${U.opts(s.finance.accounts.filter(a => !F.isInvestment(a)).map(a => [a.id, a.name]))}</select>`) : ''}
      <label class="row small" style="margin:10px 0 12px"><input type="checkbox" id="spNone" style="width:20px;min-height:20px"> I spent nothing today</label>
      <p class="small muted" id="spTotal" style="margin-bottom:10px"></p>`; break;
    case 'water': body = field('inV', 'Glasses of water so far today', num('inV', 'min="1" max="40" step="1" value="1"')); break;
    case 'sleep': body = `<div class="two">${field('inV', 'Hours slept', num('inV', 'min="0.5" max="24" step="0.5"'))}${field('inQ', 'How rested (1–5)', `<select id="inQ">${U.opts([['1', '1 · exhausted'], ['2', '2'], ['3', '3 · okay'], ['4', '4'], ['5', '5 · fully rested']], '3')}</select>`)}</div>`; break;
    case 'move': body = `<div class="two">${field('inV', 'Minutes', num('inV', 'min="1" max="600" step="1"'))}${field('inW', 'What you did', '<input id="inW" maxlength="40" placeholder="Walk, run, gym">')}</div>`; break;
    case 'study': body = `<div class="two">${field('inW', 'Subject', '<input id="inW" maxlength="40">')}${field('inV', 'Minutes', num('inV', 'min="1" max="600" step="1"'))}</div>`; break;
    case 'task': { const open = s.tasks.filter(x => !x.done);
      body = (open.length ? field('inT', 'Task you finished', `<select id="inT">${U.opts([['', 'Something else…'], ...open.map(x => [x.id, x.title])])}</select>`) : '') + field('inW', open.length ? 'Or write it' : 'What you finished', '<input id="inW" maxlength="80">'); break; }
    case 'mood': body = `<input type="hidden" id="inV"><div class="moods">${E.MOODS.map((m, i) => `<button type="button" onclick="ASC.ui.pickSeg(this);document.getElementById('inV').value=${i + 1}"><span class="mface m${i + 1}"></span>${m}</button>`).join('')}</div>
      ${field('inW', 'What is behind it? (optional)', '<input id="inW" maxlength="120">')}`; break;
    case 'journal': body = field('inW', 'Write freely. This stays on your device.', '<textarea id="inW" maxlength="4000" style="min-height:140px"></textarea>'); break;
    case 'gratitude': body = [1, 2, 3].map(n => field('inG' + n, n + '.', `<input id="inG${n}" maxlength="200">`)).join(''); break;
    case 'connect': body = `<div class="two">${field('inW', 'Who', '<input id="inW" maxlength="60" placeholder="Name">')}${field('inH', 'How', `<select id="inH">${U.opts([['message', 'Message'], ['call', 'Call'], ['in person', 'In person']])}</select>`)}</div>${field('inN', 'Note (optional)', '<input id="inN" maxlength="120">')}`; break;
    case 'breathe': body = field('inV', 'Minutes of calm', num('inV', 'min="1" max="120" step="1" value="3"')); break;
  }
  U.sheet(meta[0], `${c ? `<p class="small muted" style="margin:-8px 0 8px">${esc(c.title)}</p>` : ''}${q}${body}
    <div class="actions"><button type="button" class="btn ghost" onclick="ASC.ui.close()">Cancel</button><button type="button" class="btn primary" id="inSave" onclick="ASC.act.saveInput('${type}','${chId || ''}')">${c ? 'Record & complete' : 'Save'}</button></div>`);
  if (type === 'spend') act.spendTotal();
};
act.spendLine = () => `<div class="sp-line two" style="grid-template-columns:1fr 1fr"><input class="sp-amt" type="number" inputmode="decimal" min="0.01" step="0.01" placeholder="Amount" oninput="ASC.act.spendTotal()">
  <select class="sp-cat">${U.opts(A.TX_CATS.filter(x => !['Salary', 'Business', 'Gift'].includes(x)), 'Food')}</select><input class="sp-note" maxlength="60" placeholder="What for (optional)" style="grid-column:1/3"></div>`;
act.addSpendLine = () => { const box = $('spLines'); if (box) box.insertAdjacentHTML('beforeend', act.spendLine()); };
act.spendTotal = () => { const el = $('spTotal'); if (!el) return; const t = A.sumMoney([...document.querySelectorAll('.sp-amt')].map(x => Number(x.value) || 0)); el.textContent = t > 0 ? 'Total today: ' + A.money(t) : ''; };
act.readInput = type => {
  switch (type) {
    case 'spend': return { none: !!($('spNone') && $('spNone').checked), accountId: U.val('spAcc'), items: [...document.querySelectorAll('.sp-line')].map(l => ({ amount: l.querySelector('.sp-amt').value, cat: l.querySelector('.sp-cat').value, note: l.querySelector('.sp-note').value.trim() })) };
    case 'water': return { glasses: U.val('inV') };
    case 'sleep': return { hours: U.val('inV'), quality: U.val('inQ') };
    case 'move': return { minutes: U.val('inV'), what: U.val('inW') };
    case 'study': return { minutes: U.val('inV'), subject: U.val('inW') };
    case 'task': return { taskId: U.val('inT'), title: U.val('inW') };
    case 'mood': return { mood: U.val('inV'), note: U.val('inW') };
    case 'journal': return { text: U.val('inW') };
    case 'gratitude': return { items: [U.val('inG1'), U.val('inG2'), U.val('inG3')] };
    case 'connect': return { who: U.val('inW'), how: U.val('inH'), note: U.val('inN') };
    case 'breathe': return { minutes: U.val('inV') };
  }
  return {};
};
act.saveInput = (type, chId) => {
  const r = E.recordInput(type, act.readInput(type));
  if (!r.ok) return U.toast(r.error, 'warn');
  if (r.created) U.toast('Added a “Cash wallet” account for these expenses.');
  const c = chId && findCh(chId);
  if (!c) { // a free log outside a mission: small capped EXP for mind and relationship logs
    const kind = type === 'connect' ? 'social' : ['mood', 'journal', 'gratitude', 'breathe'].includes(type) ? 'mind' : null;
    const res = kind ? E.grant({ key: kind + ':' + A.uid(), src: kind, kind, exp: E.RULES.kinds[kind].exp, attr: kind === 'social' ? 'social' : 'resilience', attrGain: 0.5, label: A.INPUTS[type][0], cat: kind === 'social' ? 'relationships' : 'mental' }) : null;
    U.close(); A.save(); U.refresh(); if (res) U.reward(res, A.INPUTS[type][0]); else U.toast('Saved');
    U.events(E.checkAchievements()); return;
  }
  pending = { id: chId, type, summary: r.summary };
  if (c.proof) return U.close(() => act.proofSheet(chId));
  U.close(); act.finishChallenge(chId);
};
act.entry = type => act.inputSheet(type, null);
act.quickMood = (m) => { const r = E.recordInput('mood', { mood: m }); if (!r.ok) return;
  const res = E.grant({ key: 'mind:' + A.uid(), src: 'mind', kind: 'mind', exp: E.RULES.kinds.mind.exp, attr: 'resilience', attrGain: 0.5, label: 'Mood check-in', cat: 'emotional' });
  A.save(); U.refresh(); U.reward(res, 'Feeling ' + E.MOODS[m - 1].toLowerCase()); };

/* ---------- breathing guide ---------- */
act.breathe = () => {
  U.sheet('Breathe', `<div class="breath"><div class="breath-orb"><span id="brTxt">Breathe in</span></div></div><p class="small muted" style="text-align:center;margin:10px 0 14px">Follow the circle for one minute: in for 4, hold for 4, out for 6.</p>
    <div class="actions"><button type="button" class="btn ghost" onclick="ASC.act.breatheStop()">Stop</button><button type="button" class="btn primary" id="brDone" onclick="ASC.act.breatheDone()" disabled>Done · <span id="brLeft">60</span>s</button></div>`);
  let left = 60, k = 0; const words = ['Breathe in', 'Hold', 'Breathe out'], lens = [4, 4, 6]; let phase = 0, inPhase = 0;
  clearInterval(act._br); act._br = setInterval(() => { left--; inPhase++; if (inPhase >= lens[phase]) { phase = (phase + 1) % 3; inPhase = 0; const t = $('brTxt'); if (t) t.textContent = words[phase]; }
    const l = $('brLeft'), d = $('brDone'); if (!l) return clearInterval(act._br); l.textContent = Math.max(0, left); if (left <= 0) { clearInterval(act._br); d.disabled = false; d.textContent = 'Done'; } k++; }, 1000);
};
act.breatheStop = () => { clearInterval(act._br); U.close(); };
act.breatheDone = () => { clearInterval(act._br); E.recordInput('breathe', { minutes: 1 });
  const res = E.grant({ key: 'mind:' + A.uid(), src: 'mind', kind: 'mind', exp: E.RULES.kinds.mind.exp, attr: 'resilience', attrGain: 0.5, label: 'Breathing break', cat: 'mental' });
  U.close(); A.save(); U.refresh(); U.reward(res, 'Calm restored'); };

/* ---------- photo proof ---------- */
act.proofSheet = id => {
  const c = findCh(id); if (!c) return;
  U.sheet('Show your proof', `<p class="small muted" style="margin:-8px 0 12px">${esc(c.title)} asks for proof. Add a photo, and tell the story for your Hall of Proof. The photo stays on this device.</p>
    <label class="proof-drop" for="pfFile"><img id="pfPrev" alt="" class="hidden"><span id="pfHint">${I('camera', 26)}<br>Take or choose a photo</span></label>
    <input id="pfFile" type="file" accept="image/*" capture="environment" class="hidden" onchange="ASC.act.proofPick(event)">
    ${field('pfHonor', 'Honour', `<input id="pfHonor" maxlength="60" value="${esc(A.HONORS[c.trial ? 'trial' : c.source === 'custom' ? 'custom' : c.cad] || 'Victor')}">`)}
    ${field('pfHow', 'How you achieved it', '<textarea id="pfHow" maxlength="600" placeholder="What you did, step by step"></textarea>')}
    ${field('pfSac', 'What you sacrificed for it', '<textarea id="pfSac" maxlength="600" placeholder="Time, comfort, a habit you gave up…"></textarea>')}
    <div class="actions"><button type="button" class="btn ghost" onclick="ASC.ui.close()">Cancel</button><button type="button" class="btn gold" onclick="ASC.act.saveProof('${id}')">${I('trophy', 18)} Complete</button></div>`);
};
act._photo = null;
// Shrink big phone photos before storing them (only where the browser can decode images off-screen).
act.compress = async (file) => {
  const raw = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
  if (!window.createImageBitmap) return raw;
  try { const bmp = await createImageBitmap(file), k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height)), cv = document.createElement('canvas');
    cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k); cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height); return cv.toDataURL('image/jpeg', 0.82); }
  catch (e) { return raw; }
};
act.proofPick = async e => {
  const f = e.target.files && e.target.files[0]; if (!f) return;
  if (!/^image\//.test(f.type)) return U.toast('Choose a photo.', 'warn');
  if (f.size > 25e6) return U.toast('That photo is too large.', 'warn');
  act._photo = await act.compress(f);
  const p = $('pfPrev'), h = $('pfHint'); if (p) { p.src = act._photo; p.classList.remove('hidden'); } if (h) h.classList.add('hidden');
};
act.saveProof = async id => {
  const c = findCh(id); if (!c) return;
  if (!act._photo) return U.toast('Add a photo as proof first.', 'warn');
  const mediaId = 'm_' + A.uid(); await A.media.put(mediaId, act._photo); act._photo = null;
  E.addProof({ challenge: c, mediaId, honor: U.val('pfHonor'), how: U.val('pfHow'), sacrifice: U.val('pfSac') });
  U.close(); act.finishChallenge(id);
};
act.galleryView = id => {
  const e = st().gallery.find(x => x.id === id); if (!e) return;
  U.sheet(e.honor, `${e.mediaId ? `<img data-mid="${e.mediaId}" alt="Proof photo" class="proof-img">` : ''}
    <div class="eyebrow gold" style="margin:12px 0 4px">${esc(A.fmtDay(e.date))} · +${e.exp} EXP</div><div style="font-weight:600;margin-bottom:10px">${esc(e.title)}</div>
    ${e.how ? `<div class="small muted">How it was achieved</div><p style="margin:2px 0 10px">${esc(e.how)}</p>` : ''}
    ${e.sacrifice ? `<div class="small muted">What it cost</div><p style="margin:2px 0 10px">${esc(e.sacrifice)}</p>` : ''}
    <div class="actions"><button type="button" class="btn ghost" onclick="ASC.act.galleryDelete('${id}')">${I('trash', 16)}</button><button type="button" class="btn primary" onclick="ASC.act.share('${id}')">${I('share', 18)} Share</button></div>`);
  U.hydrate($('sheetRoot'));
};
act.shareText = e => `${e.honor} — ${e.title}${e.how ? '\nHow: ' + e.how : ''}${e.sacrifice ? '\nWhat it cost: ' + e.sacrifice : ''}\n#ASCEND`;
act.dataToFile = (dataUrl, name) => { const [h, b] = dataUrl.split(','), mime = (h.match(/data:([^;]+)/) || [])[1] || 'image/jpeg', bin = atob(b), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return new File([u8], name, { type: mime }); };
// Sharing goes through the phone's own share sheet; nothing is posted by ASCEND itself.
act.share = async id => {
  const e = st().gallery.find(x => x.id === id); if (!e) return;
  const text = act.shareText(e), src = e.mediaId ? await A.media.get(e.mediaId) : null;
  try {
    const file = src ? act.dataToFile(src, 'ascend-proof.jpg') : null;
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: e.honor, text }); return; }
    if (navigator.share) { await navigator.share({ title: e.honor, text }); return; }
  } catch (err) { if (err && err.name === 'AbortError') return; }
  if (src) { const a = document.createElement('a'); a.href = src; a.download = 'ascend-proof.jpg'; document.body.appendChild(a); a.click(); a.remove(); }
  try { await navigator.clipboard.writeText(text); U.toast('Photo saved and caption copied. Post it from your gallery.'); } catch (err) { U.toast('Photo saved. Sharing is not available in this browser.'); }
};
act.galleryDelete = id => { if (!U.confirm('Remove this proof from your Hall of Proof? The EXP you earned stays.')) return;
  const s = st(), e = s.gallery.find(x => x.id === id); if (e && e.mediaId) A.media.del(e.mediaId); s.gallery = s.gallery.filter(x => x.id !== id); U.close(); U.commit(); };

/* ---------- menus, giving up and taunts ---------- */
act.challengeMenu = id => {
  const c = findCh(id); if (!c) return;
  const alt = c.source === 'system' ? E.alternatives(c) : [], sin = c.sin && A.SIN[c.sin];
  U.sheet(c.title, `<p class="small muted" style="margin:-6px 0 8px">${cadName[c.cad]} · ${esc(catName(c.cat))} · ${esc(c.diff)} · +${E.challengeExp(c)} EXP${c.verify ? ' (+25% when verified)' : ''}${c.deadline ? ' · ' + esc(E.fmtLeft(E.timeLeft(c))) : ''}</p>
    ${c.desc ? `<p class="small" style="margin-bottom:8px">${esc(c.desc)}</p>` : ''}
    ${E.stalling(c) ? `<div class="sc-taunt" style="--sin:${E.sinFor(c).color}"><span class="eyebrow" style="color:${E.sinFor(c).color}">${esc(E.sinFor(c).name)}</span><p>“${esc(E.taunt(c).line)}”</p></div>` : `<p class="sc-quote small">“${esc(E.quote(c.id))}”</p>`}
    <div class="menu-list">
    ${c.status === 'active' && !E.isDone(c) ? `<button type="button" onclick="ASC.ui.close(()=>ASC.act.complete('${id}'))">${I(c.input ? 'pen' : c.proof ? 'camera' : 'check')} ${c.input ? 'Record & complete' : c.proof ? 'Complete with proof' : 'Complete'}</button>` : ''}
    ${c.status === 'active' && !c.deadline ? `<button type="button" onclick="ASC.act.chStatus('${id}','paused')">${I('pause')} Pause</button>` : c.status === 'paused' ? `<button type="button" onclick="ASC.act.chStatus('${id}','active')">${I('play')} Resume</button>` : ''}
    ${alt.length && c.status !== 'done' ? `<button type="button" onclick="ASC.act.chReplace('${id}')">${I('swap')} Replace with “${esc(alt[0][0])}”</button>` : ''}
    <button type="button" onclick="ASC.act.chRemove('${id}')">${I(c.deadline || sin ? 'x' : 'trash')} ${c.deadline || sin ? 'Give up' : 'Remove'}</button></div>`);
};
const baseRemove = act.chRemove;
act.chRemove = (id, sure) => {
  const c = findCh(id); if (!c) return;
  if (!sure && c.status === 'active' && !E.isDone(c) && E.isHard(c)) {
    const t = E.taunt(c);
    return U.sheet('Giving up?', `<div class="sc-taunt big" style="--sin:${t.sin.color}"><span class="eyebrow" style="color:${t.sin.color}">${esc(c.minion || t.sin.name)}</span><p>“${esc(t.line)}”</p></div>
      <p class="small muted" style="margin:10px 0 14px">“${esc(E.quote(c.id + 'stay'))}” ${c.deadline || c.sin ? 'Giving up counts as a failed mission and heals the enemy.' : ''}</p>
      <div class="actions"><button type="button" class="btn ghost" onclick="ASC.act.chRemove('${id}',1)">Give up anyway</button><button type="button" class="btn primary" onclick="ASC.ui.close()">Keep fighting</button></div>`);
  }
  if (c.deadline || c.sin) { E.giveUp(id); U.close(); A.save(); U.tick(); U.refresh(); return; }
  baseRemove(id);
};

/* ---------- custom challenges: time limit, proof, what to record ---------- */
act.newChallenge = () => { U.sheet('Custom challenge', `
  <div class="field"><label for="cTitle">Challenge</label><input id="cTitle" maxlength="70" placeholder="e.g. Read 10 pages"></div>
  <div class="two"><div class="field"><label for="cCat">Area</label><select id="cCat">${U.opts(CAT_OPTS(), st().profile.primary || 'personal')}</select></div>
  <div class="field"><label for="cCad">Repeats</label><select id="cCad" onchange="ASC.act.expPreview()">${U.opts(Object.entries(cadName), 'daily')}</select></div></div>
  <div class="two"><div class="field"><label for="cDiff">Difficulty</label><select id="cDiff" onchange="ASC.act.expPreview()">${U.opts([['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard'], ['elite', 'Elite']], 'normal')}</select></div>
  <div class="field"><label for="cTime">Time limit</label><select id="cTime">${U.opts([['', 'None'], ['1', '1 hour'], ['3', '3 hours'], ['6', '6 hours'], ['12', '12 hours'], ['24', '24 hours'], ['72', '3 days'], ['168', '7 days']], '')}</select></div></div>
  <div class="field"><label for="cInput">To complete it, record</label><select id="cInput">${U.opts([['', 'Nothing, just tick it'], ...Object.entries(A.INPUTS).map(([k, v]) => [k, v[0]])], '')}</select></div>
  <label class="row small" style="margin-bottom:12px"><input type="checkbox" id="cProof" style="width:20px;min-height:20px"> Require photo proof</label>
  <p class="small muted" id="cExp" style="margin-bottom:12px"></p>
  <div class="actions"><button type="button" class="btn ghost" onclick="ASC.ui.close()">Cancel</button><button type="button" class="btn primary" onclick="ASC.act.saveChallenge()">Create</button></div>`); act.expPreview(); };
act.saveChallenge = () => {
  const title = U.val('cTitle'); if (!title) return U.toast('Give the challenge a name.', 'warn');
  if (E.hasDuplicateChallenge(title)) return U.toast('You already have this challenge.', 'warn');
  const cat = U.val('cCat'), hours = Number(U.val('cTime')) || 0, c = { id: A.uid(), title, desc: '', cat, cad: U.val('cCad'), diff: U.val('cDiff'), attr: A.CATS[cat].attr, verify: null,
    input: U.val('cInput') || null, proof: !!($('cProof') && $('cProof').checked), source: 'custom', status: 'active', mainId: null, doneKeys: [], createdAt: A.iso() };
  if (hours) { c.once = true; c.deadline = new Date(A.now().getTime() + hours * 3600e3).toISOString(); }
  st().challenges.push(c); chFilter = c.cad;
  U.close(() => U.go('missions/challenges')); A.save(); U.toast(hours ? 'Challenge created · the clock is running' : 'Challenge created');
};

/* ---------- quick add ---------- */
U.quickAdd = () => U.sheet('Quick add', `<div class="menu-list">
  ${[['ASC.act.newTx()', 'wallet', 'Transaction'], ["ASC.act.entry('water')", 'drop', 'Water'], ['ASC.act.newHealth()', 'heart', 'Health log'], ["ASC.act.entry('mood')", 'smile', 'Mood check-in'],
     ["ASC.act.entry('journal')", 'pen', 'Journal entry'], ["ASC.act.entry('connect')", 'users', 'Connection'], ['ASC.act.newStudy()', 'book', 'Study session'], ['ASC.act.newTodo()', 'tasks', 'Task'],
     ["ASC.ui.close(()=>ASC.ui.go('habits'))", 'repeat', 'Habit check-in'], ['ASC.act.newChallenge()', 'flag', 'Custom challenge']].map(([fn, ic, l]) => `<button type="button" onclick="${fn}">${I(ic)} ${l}</button>`).join('')}
  </div>`);

/* ---------- rituals ---------- */
act.ritualCheck = (id, btn) => {
  const r = E.ritualCheck(id);
  if (!r.ok) return U.toast(r.next ? 'Not yet. Next one at ' + U.time(r.next) + '.' : 'Ritual not found.');
  if (btn && btn.getBoundingClientRect) { const b = btn.getBoundingClientRect(); FX.burst(b.left + b.width / 2, b.top + b.height / 2, 'var(--blue)', 14); }
  FX.buzz(20); A.save(); U.refresh();
  const res = r.res; U.toast(`${r.ritual.title} · ${res.granted > 0 ? '+' + res.granted + ' EXP · ' : ''}+${r.ritual.gain} ${A.ATTRS[r.ritual.attr]}`, 'gold', 'RITUAL'); U.events(res.events);
};
act.ritualToggle = id => { const r = st().rituals.find(x => x.id === id); if (!r) return; r.enabled = !r.enabled; if (r.enabled) r.last = null; U.close(); U.commit(); };
act.ritualEdit = id => {
  const r = id ? st().rituals.find(x => x.id === id) : { title: '', every: 2, from: 8, to: 21, attr: 'vitality', enabled: true }, hrs = [...Array(24).keys()].map(h => [String(h), h + ':00']);
  U.sheet(id ? 'Edit ritual' : 'New ritual', `${field('rTitle', 'Ritual', `<input id="rTitle" maxlength="50" value="${esc(r.title)}" placeholder="e.g. Drink a glass of water">`)}
    <div class="two">${field('rEvery', 'Every', `<select id="rEvery">${U.opts([['1', '1 hour'], ['2', '2 hours'], ['3', '3 hours'], ['4', '4 hours'], ['6', '6 hours'], ['12', '12 hours'], ['24', 'Once a day']], String(r.every))}</select>`)}
    ${field('rAttr', 'Boosts', `<select id="rAttr">${U.opts(A.ATTR_KEYS.map(k => [k, A.ATTRS[k]]), r.attr)}</select>`)}</div>
    <div class="two">${field('rFrom', 'From', `<select id="rFrom">${U.opts(hrs, String(r.from))}</select>`)}${field('rTo', 'Until', `<select id="rTo">${U.opts(hrs, String(r.to))}</select>`)}</div>
    ${id ? `<label class="row small" style="margin-bottom:12px"><input type="checkbox" id="rOn" style="width:20px;min-height:20px" ${r.enabled ? 'checked' : ''}> Active</label>` : ''}
    <div class="actions">${id && !A.RITUAL_DEFAULTS.some(d => d.kind === r.kind) ? `<button type="button" class="btn ghost" onclick="ASC.act.ritualDelete('${id}')">${I('trash', 16)}</button>` : `<button type="button" class="btn ghost" onclick="ASC.ui.close()">Cancel</button>`}<button type="button" class="btn primary" onclick="ASC.act.saveRitual('${id || ''}')">Save</button></div>`);
};
act.saveRitual = id => {
  const title = U.val('rTitle'), from = Number(U.val('rFrom')), to = Number(U.val('rTo'));
  if (!title) return U.toast('Name the ritual.', 'warn'); if (to <= from) return U.toast('“Until” must be later than “From”.', 'warn');
  const s = st(), data = { title, every: Number(U.val('rEvery')), attr: U.val('rAttr'), from, to };
  if (id) { const r = s.rituals.find(x => x.id === id); Object.assign(r, data); if ($('rOn')) r.enabled = $('rOn').checked; }
  else s.rituals.push(Object.assign({ id: A.uid(), kind: 'custom', icon: 'spark', gain: 0.2, enabled: true, last: null }, data));
  U.close(); U.commit(); U.toast('Ritual saved');
};
act.ritualDelete = id => { if (!U.confirm('Delete this ritual?')) return; st().rituals = st().rituals.filter(x => x.id !== id); U.close(); U.commit(); };

/* ---------- new paths ---------- */
act.aspectAccept = cat => { const r = E.acceptAspect(cat); A.save(); U.refresh(); U.toast(A.CATS[cat].name + ' path started · “' + r.challenge.title + '” added to today'); U.events(r.events); };
act.aspectLater = (cat, keepTrial) => { const a = st().aspects[cat]; if (keepTrial && a) { a.stage = 'trial'; a.snoozedReady = A.today(); } else E.snoozeAspect(cat); U.commit(); };
act.aspectPromote = cat => { const r = E.promoteAspect(cat); A.save(); U.refresh(); FX.push('complete', { kicker: 'Path grown', title: r.main.title, granted: 0, force: true, note: 'Now a main mission with its own sub-missions.', benefit: A.CATS[cat].benefit, quote: E.quote(cat) }); U.events(r.events); };

/* ---------- settings & data ---------- */
act.saveSettings = () => { const s = st(), n = U.val('setName'); if (!n) return U.toast('Enter a player name.', 'warn');
  s.profile.name = n.slice(0, 28); s.profile.difficulty = U.val('setDiff'); s.settings.currency = U.val('setCur');
  if ($('setSound')) s.settings.sound = $('setSound').checked;
  if ($('setVoice')) s.settings.voice = $('setVoice').checked;
  if ($('setMotion')) { s.settings.motion = U.val('setMotion'); s.settings.reduceMotion = s.settings.motion !== 'full'; }
  if ($('setHap')) s.settings.haptics = $('setHap').checked;
  U.commit(); U.toast('Settings saved'); };
act.notifyOn = async () => { if (await A.notify.enable()) { U.refresh(); U.toast('Notifications on'); A.notify.show({ title: 'ASCEND reminders are on', body: 'You will be reminded about rituals, timed missions and Sin attacks.', tag: 'hello', url: '#home' }); } else U.refresh(); };
act.notifyOff = () => { st().settings.notify.on = false; U.commit(); U.toast('Notifications off'); };
act.saveNotify = () => { const c = st().settings.notify; c.rituals = $('nRit').checked; c.timed = $('nTim').checked; c.boss = $('nBoss').checked; c.daily = U.val('nDaily'); U.commit(); U.toast('Notification settings saved'); };
// Backups carry proof photos too, so a restore on a new phone brings the Hall of Proof back.
act.exportData = async () => {
  const s = st(); s.meta.lastBackup = A.iso(); A.save();
  const media = {}; for (const e of s.gallery) if (e.mediaId) { const v = await A.media.get(e.mediaId); if (v) media[e.mediaId] = v; }
  const blob = new Blob([JSON.stringify(Object.assign({}, s, { media }), null, 2)], { type: 'application/json' }), url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = 'ASCEND-backup-' + A.today() + '.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  U.refresh(); U.toast('Backup exported. Keep the file somewhere safe.');
};
act.importData = e => {
  const file = e.target.files && e.target.files[0]; if (!file) return;
  const r = new FileReader();
  r.onload = async () => { try { let media = {}; try { const raw = JSON.parse(r.result); if (raw && raw.media && typeof raw.media === 'object') media = raw.media; } catch (x) {}
      const s = A.parseBackup(r.result); if (!U.confirm('Replace all ASCEND data on this device with this backup?')) return;
      for (const [k, v] of Object.entries(media)) if (/^m_[\w-]+$/.test(k) && typeof v === 'string' && /^data:image\//.test(v)) await A.media.put(k, v);
      A.state = s; A.save(); U.go('home'); U.render(); U.toast('Backup restored'); }
    catch (err) { U.toast('That file is not a valid ASCEND backup.', 'warn'); } finally { e.target.value = ''; } };
  r.readAsText(file);
};
act.replayIntro = () => { if (A.sound) A.sound.unlock(); A.story.play({ back: 'settings' }); };
