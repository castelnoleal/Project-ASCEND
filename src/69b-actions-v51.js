/* ===== MODULE: actions v5.1 — record sheets. Nothing completes by a tap alone. =====
   Challenges, steps, sub-missions without steps and main missions without sub-missions each open a record sheet
   that asks for the data the mission is about. The record is checked, saved where it belongs, and only then
   does the mission complete. Steps that span days show how many days are recorded so far. */
Object.assign(P, { list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>' });

const recFind = (type, id, subId) => type === 'ch' ? st().challenges.find(x => x.id === id)
  : type === 'step' ? ((st().subs.find(x => x.id === subId) || { tasks: [] }).tasks.find(t => t.id === id))
  : type === 'sub' ? st().subs.find(x => x.id === id) : st().mains.find(x => x.id === id);
U.recLine = (item, type) => {
  const r = E.recState(item, type); if (!r.spec) return '';
  const k = E.REC_KINDS[r.spec.k] || E.REC_KINDS.note, last = (st().records || []).filter(x => x.ref === item.id).slice(-1)[0];
  if (item.done && last) return `<div class="rec-note">${I(k[1], 12)}<span>${esc(last.summary)}</span></div>`;
  if (item.done) return '';
  return `<div class="rec-need ${r.have ? 'part' : ''}">${I(k[1], 12)}<span>${r.unit === 'record' ? esc(k[0]) + (r.spec.n > 1 ? ' · ' + r.spec.n : '') : esc(E.recLabel(r))}</span></div>`;
};

/* ---------- the record sheet ---------- */
const rf = (id, label, input) => `<div class="field"><label for="${id}">${label}</label>${input}</div>`;
act.recSheet = (type, id, subId = '') => {
  const item = recFind(type, id, subId); if (!item) return;
  const sp = E.recSpecFor(item, type), r = E.recState(item, type), k = E.REC_KINDS[sp.k] || E.REC_KINDS.note, s = st();
  let body = '';
  if (sp.k === 'connect' && (sp.n || 1) > 1) body = Array.from({ length: sp.n }, (_, i) => rf('rcP' + i, 'Person ' + (i + 1), `<input id="rcP${i}" maxlength="60" placeholder="Name">`)).join('')
    + rf('inH', 'How you reached them', `<select id="inH">${U.opts([['message', 'Message'], ['call', 'Call'], ['in person', 'In person']])}</select>`) + rf('inN', 'Note (optional)', '<input id="inN" maxlength="120">');
  else if (A.INPUTS[sp.k]) body = act.inputBody(sp.k);
  else if (sp.k === 'list') body = Array.from({ length: sp.n || 3 }, (_, i) => rf('rcL' + i, (sp.n || 3) > 1 ? String(i + 1) + '.' : 'Your answer', `<input id="rcL${i}" maxlength="160">`)).join('');
  else if (sp.k === 'plan') body = rf('rcWhat', 'What you will do', '<input id="rcWhat" maxlength="120">') + rf('rcWhen', 'When', `<input id="rcWhen" type="date" min="${A.today()}" value="${A.addDays(A.today(), 1)}">`)
    + '<p class="small muted">It goes into your Tasks with this date.</p>';
  else if (sp.k === 'amount') body = `<div class="two">${rf('rcAmt', 'Amount', '<input id="rcAmt" type="number" inputmode="decimal" min="0.01" step="0.01">')}${s.finance.goals.length ? rf('rcGoal', 'Add to goal', `<select id="rcGoal">${U.opts([['', 'No goal'], ...s.finance.goals.map(g => [g.id, g.name])])}</select>`) : ''}</div>` + rf('rcNote', 'Note', '<input id="rcNote" maxlength="120" placeholder="Where it went">');
  else body = rf('rcText', 'What you did, and how it went', '<textarea id="rcText" maxlength="2000" style="min-height:120px"></textarea>');
  const prog = r.unit !== 'record' ? `<div class="rec-prog"><b>${r.have}</b> of ${r.need} ${r.unit}s recorded${r.recordedToday && r.unit === 'day' ? ' · today is done' : ''}</div>` : '';
  const final = r.have + 1 >= r.need;
  U.sheet(k[0], `<p class="rec-for">${esc(item.title)}</p>${prog}<p class="small muted" style="margin:0 0 10px">${esc(k[2])}. This mission completes only with this record.</p>${body}
    <div class="actions"><button type="button" class="btn ghost" onclick="ASC.ui.close()">Cancel</button><button type="button" class="btn primary" id="rcSave" onclick="ASC.act.recSave('${type}','${id}','${subId}')">${final ? 'Record & complete' : 'Record'}</button></div>`);
  if (sp.k === 'spend') act.spendTotal();
};
act.recRead = sp => {
  if (sp.k === 'connect' && (sp.n || 1) > 1) return { people: Array.from({ length: sp.n }, (_, i) => U.val('rcP' + i)), how: U.val('inH'), note: U.val('inN') };
  if (A.INPUTS[sp.k]) return act.readInput(sp.k);
  if (sp.k === 'list') return { items: Array.from({ length: sp.n || 3 }, (_, i) => U.val('rcL' + i)) };
  if (sp.k === 'plan') return { what: U.val('rcWhat'), when: U.val('rcWhen') };
  if (sp.k === 'amount') return { amount: U.val('rcAmt'), goalId: U.val('rcGoal'), note: U.val('rcNote') };
  return { text: U.val('rcText') };
};
act.recSave = (type, id, subId = '') => {
  const item = recFind(type, id, subId); if (!item) return U.close();
  if (type === 'ch' && (item.status !== 'active' || E.isDone(item))) { U.close(); return U.toast('Already complete.'); }
  const sp = E.recSpecFor(item, type), r = E.saveRecord(item, type, act.recRead(sp));
  if (!r.ok) return U.toast(r.error, 'warn');
  if (r.state.ready) {
    if (type === 'ch') { pending = { id, type: A.INPUTS[sp.k] ? sp.k : null, summary: r.summary }; if (item.proof) return act.proofSheet(id); U.close(); return act.finishChallenge(id); }
    U.close();
    if (type === 'step') return act.task(subId, id);
    if (type === 'sub') { const res = E.completeSub(id); return finishWith(res, 'Sub-mission cleared'); }
    const res = E.completeMain(id); return finishWith(res, 'Main mission cleared');
  }
  U.close(); A.save(); U.refresh(); SND.play && SND.play('tap');
  U.toast(`Recorded. ${E.recLabel(r.state)}. Come back ${r.state.unit === 'day' ? 'tomorrow' : 'when you do the next one'}.`);
};

/* ---------- entry points now ask for the record ---------- */
act.complete = id => {
  const c = findCh(id); if (!c) return;
  if (c.status !== 'active' || E.isDone(c)) return U.toast('Already complete.');
  const r = E.recState(c, 'ch');
  if (!r.ready) return act.recSheet('ch', id);
  pending = { id, type: null, summary: 'Already in your records' };
  if (c.proof) return act.proofSheet(id);
  act.finishChallenge(id);
};
act.task = (subId, taskId) => {
  const x = st().subs.find(y => y.id === subId), t = x && x.tasks.find(k => k.id === taskId); if (!t) return;
  if (!t.done && !E.recState(t, 'step').ready) return act.recSheet('step', taskId, subId);
  const res = E.toggleTask(subId, taskId); if (!res || res.reason === 'record') return;
  A.save(); U.refresh(); if (res.sub) U.reward(res.sub, 'Sub-mission cleared'); else if (res.granted) U.reward(res, 'Step done'); else U.reward(res);
};
act.subDone = id => {
  const x = st().subs.find(y => y.id === id); if (!x) return;
  const open = x.tasks.filter(t => !t.done).length;
  if (open) { U.close(); return U.toast(`${open} step${open > 1 ? 's' : ''} still need${open > 1 ? '' : 's'} a record. Each step clears when you record it.`, 'warn'); }
  if (!x.tasks.length && !E.recState(x, 'sub').ready) return act.recSheet('sub', id);
  const res = E.completeSub(id); U.close(); finishWith(res, 'Sub-mission cleared');
};
act.finishMain = id => {
  const m = st().mains.find(x => x.id === id); if (!m) return;
  const subs = st().subs.filter(x => x.mainId === id && x.status !== 'suggested' && x.status !== 'removed'), open = subs.filter(x => x.status !== 'done').length;
  if (open) { U.close(); return U.toast(`${open} sub-mission${open > 1 ? 's are' : ' is'} still open. Clear ${open > 1 ? 'them' : 'it'} first.`, 'warn'); }
  if (!subs.length && !E.recState(m, 'main').ready) return act.recSheet('main', id);
  const res = E.completeMain(id); U.close(); finishWith(res, 'Main mission cleared');
};
const subMenuR = act.subMenu;
act.subMenu = id => { subMenuR(id); const b = document.querySelector('.sheet .menu-list button'); if (b && /Mark as cleared/.test(b.textContent)) b.lastChild.textContent = ' Clear sub-mission'; };
// New steps written by the player get their record kind from their wording, like the built-in ones.
const saveTaskR = act.saveTask;
act.saveTask = subId => { saveTaskR(subId); const x = st().subs.find(y => y.id === subId); if (x) x.tasks.forEach(t => { if (!t.createdAt) t.createdAt = A.iso(); E.specOf(t, 'step'); }); A.save(); };

/* ---------- Records log ---------- */
U.titles.records = 'Records';
V.records = () => {
  const recs = (st().records || []).slice().reverse(), byDay = {};
  recs.forEach(r => { (byDay[r.date] = byDay[r.date] || []).push(r); });
  const days = Object.keys(byDay).slice(0, 60);
  return `<div class="page">
    <p class="small muted" style="margin:2px 2px 12px">Everything you recorded to complete a mission. Spending, health, study, tasks and contacts also live in their own modules.</p>
    ${days.map(d => `<div class="section"><h2>${esc(A.fmtDay(d))}</h2></div><div class="card"><div class="list">${byDay[d].map(r => { const k = E.REC_KINDS[r.kind] || E.REC_KINDS.note;
      return `<div class="item rec-row"><div class="ico-box">${I(k[1], 18)}</div><div class="grow"><div class="t">${esc(r.title)}</div><div class="s">${esc(r.summary)}</div></div></div>`; }).join('')}</div></div>`).join('') || U.empty('Nothing recorded yet. Records appear here as you complete missions.')}
  </div>`;
};
const modulesR = V.modules;
V.modules = () => modulesR().replace('<div class="section"><h2>Your life</h2></div>', `<div class="card" style="margin-top:12px"><div class="list"><div class="item tap" onclick="ASC.ui.go('records')"><div class="ico-box">${I('list')}</div><div class="grow"><div class="t" style="font-weight:600">Records</div><div class="s">${(st().records || []).length} entries from your missions</div></div>${I('chev', 18)}</div></div></div><div class="section"><h2>Your life</h2></div>`);
