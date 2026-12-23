/* ===== MODULE: actions — every user action goes through here, then save + re-render ===== */
const act = A.act = {};
const CAT_OPTS = () => Object.entries(A.CATS).map(([k, c]) => [k, c.name]);
const nowIso = () => A.iso();
const finishWith = (res, what) => { A.save(); U.refresh(); U.reward(res, what); };

/* ---------- quick add (centre button) ---------- */
U.quickAdd = () => U.sheet('Quick add', `<div class="menu-list">
  ${[['ASC.act.newTx()', 'wallet', 'Transaction'], ['ASC.act.newHealth()', 'heart', 'Health log'], ['ASC.act.newStudy()', 'book', 'Study session'], ['ASC.act.newTodo()', 'tasks', 'Task'],
     ["ASC.ui.close(()=>ASC.ui.go('habits'))", 'repeat', 'Habit check-in'], ['ASC.act.newChallenge()', 'flag', 'Custom challenge']].map(([fn, ic, l]) => `<button type="button" onclick="${fn}">${I(ic)} ${l}</button>`).join('')}
  </div>`);
// Opening a form from inside another sheet replaces its content (one history entry).

/* ---------- challenges ---------- */
act.chFilter = k => { chFilter = k; U.refresh(); };
act.complete = id => { const c = st().challenges.find(x => x.id === id); const res = E.completeChallenge(id); finishWith(res, c ? 'Challenge complete' : ''); };
act.challengeMenu = id => {
  const c = st().challenges.find(x => x.id === id); if (!c) return;
  const alt = c.source !== 'custom' ? E.alternatives(c) : [];
  U.sheet(c.title, `<p class="small muted" style="margin:-6px 0 12px">${cadName[c.cad]} · ${esc(catName(c.cat))} · ${esc(c.diff)} · +${E.challengeExp(c)} EXP${c.verify ? ' (+25% when verified)' : ''}</p><div class="menu-list">
    ${c.status === 'active' ? `<button type="button" onclick="ASC.act.chStatus('${id}','paused')">${I('pause')} Pause</button>` : c.status === 'paused' ? `<button type="button" onclick="ASC.act.chStatus('${id}','active')">${I('play')} Resume</button>` : ''}
    ${alt.length && c.status !== 'done' ? `<button type="button" onclick="ASC.act.chReplace('${id}')">${I('swap')} Replace with “${esc(alt[0][0])}”</button>` : ''}
    <button type="button" onclick="ASC.act.chRemove('${id}')">${I('trash')} Remove</button></div>`);
};
act.chStatus = (id, status) => { const c = st().challenges.find(x => x.id === id); if (!c) return; c.status = status; A.touch(c); U.close(); U.commit(); U.toast(status === 'paused' ? 'Challenge paused' : 'Challenge resumed'); };
act.chReplace = id => {
  const s = st(), c = s.challenges.find(x => x.id === id); if (!c) return; const alt = E.alternatives(c)[0]; if (!alt) return;
  const n = E.makeChallenge(c.cat, alt, { difficulty: (s.mains.find(m => m.id === c.mainId) || {}).difficulty || s.profile.difficulty, mainId: c.mainId });
  c.status = 'removed'; A.touch(c); s.challenges.push(n); U.close(); U.commit(); U.toast('Challenge replaced');
};
act.chRemove = id => { const s = st(), i = s.challenges.findIndex(x => x.id === id); if (i < 0) return; s.challenges.splice(i, 1); A.tomb('challenges', id); U.close(); U.commit(); U.toast('Challenge removed'); };
act.newChallenge = () => U.sheet('Custom challenge', `
  <div class="field"><label for="cTitle">Challenge</label><input id="cTitle" maxlength="70" placeholder="e.g. Read 10 pages"></div>
  <div class="two"><div class="field"><label for="cCat">Area</label><select id="cCat">${U.opts(CAT_OPTS(), st().profile.primary || 'personal')}</select></div>
  <div class="field"><label for="cCad">Repeats</label><select id="cCad" onchange="ASC.act.expPreview()">${U.opts(Object.entries(cadName), 'daily')}</select></div></div>
  <div class="field"><label for="cDiff">Difficulty</label><select id="cDiff" onchange="ASC.act.expPreview()">${U.opts([['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard'], ['elite', 'Elite']], 'normal')}</select></div>
  <p class="small muted" id="cExp" style="margin-bottom:12px"></p>
  <div class="actions"><button type="button" class="btn ghost" onclick="ASC.ui.close()">Cancel</button><button type="button" class="btn primary" onclick="ASC.act.saveChallenge()">Create</button></div>`) || act.expPreview();
act.expPreview = () => { const el = $('cExp'); if (el) el.textContent = `Reward set by the system: +${E.challengeExp({ cad: U.val('cCad'), diff: U.val('cDiff'), source: 'custom' })} EXP.`; };
act.saveChallenge = () => {
  const title = U.val('cTitle'); if (!title) return U.toast('Give the challenge a name.', 'warn');
  if (E.hasDuplicateChallenge(title)) return U.toast('You already have this challenge.', 'warn');
  const cat = U.val('cCat');
  st().challenges.push({ id: A.uid(), title, desc: '', cat, cad: U.val('cCad'), diff: U.val('cDiff'), attr: A.CATS[cat].attr, verify: null, source: 'custom', status: 'active', mainId: null, doneKeys: [], createdAt: nowIso() });
  chFilter = U.val('cCad');
  U.close(() => U.go('missions/challenges')); A.save(); U.toast('Challenge created');
};

/* ---------- main missions ---------- */
act.newMain = (preset) => {
  const active = new Set(st().mains.filter(m => m.status === 'active').map(m => m.cat));
  U.sheet('New main mission', `
  <div class="field"><label for="mCat">Area</label><select id="mCat" onchange="ASC.act.mainHint()">${U.opts(CAT_OPTS().map(([k, n]) => [k, n + (active.has(k) && k !== 'custom' ? ' (active)' : '')]), preset || 'finance')}</select></div>
  <div class="field"><label for="mGoal">Ultimate goal (optional)</label><input id="mGoal" maxlength="120"></div>
  <div class="field"><label for="mDiff">Difficulty</label><select id="mDiff">${U.opts([['easy', 'Easy · 2 sub-missions'], ['normal', 'Normal · 3 sub-missions'], ['hard', 'Hard · 5 sub-missions']], st().profile.difficulty)}</select></div>
  <div id="mTags"></div>
  <div class="actions"><button type="button" class="btn ghost" onclick="ASC.ui.close()">Cancel</button><button type="button" class="btn primary" onclick="ASC.act.saveMain()">Generate</button></div>`);
  act.mainHint();
};
act.mainHint = () => { const c = U.val('mCat'); $('mGoal').placeholder = A.TEMPLATES[c].hint; const sit = A.SITUATIONS[c] || [];
  $('mTags').innerHTML = sit.length ? `<div class="field"><label>Your situation (optional)</label>${sit.map(([k, l]) => `<label class="row small" style="padding:6px 0"><input type="checkbox" value="${k}" style="width:20px;min-height:20px" class="mTag"> ${esc(l)}</label>`).join('')}</div>` : ''; };
act.saveMain = () => {
  const cat = U.val('mCat'), goal = U.val('mGoal'), difficulty = U.val('mDiff'), tags = [...document.querySelectorAll('.mTag:checked')].map(x => x.value);
  if (cat === 'custom' && !goal) return U.toast('Describe your custom goal first.', 'warn');
  const first = !E.primaryMain();
  const gen = E.generate({ cat, goal, tags, difficulty, primary: first });
  const ev = E.addMain(gen); if (first) st().profile.primary = cat;
  U.close(() => U.go('mission/' + gen.main.id)); A.save();
  U.toast(`Main mission activated · ${gen.subs.filter(x => x.status === 'active').length} sub-missions`); U.reward({ granted: 0, events: ev });
};
act.mainMenu = id => {
  const m = st().mains.find(x => x.id === id); if (!m) return;
  U.sheet(m.title, `<div class="menu-list">
    <button type="button" onclick="ASC.act.editMain('${id}')">${I('target')} Edit title and goal</button>
    ${m.status === 'active' ? `<button type="button" onclick="ASC.act.mainStatus('${id}','paused')">${I('pause')} Pause mission</button>` : m.status === 'paused' ? `<button type="button" onclick="ASC.act.mainStatus('${id}','active')">${I('play')} Resume mission</button>` : ''}
    ${m.status === 'active' ? `<button type="button" onclick="ASC.act.finishMain('${id}')">${I('trophy')} Mark as completed</button>` : ''}
    <button type="button" onclick="ASC.act.deleteMain('${id}')">${I('trash')} Delete mission</button></div>`);
};
act.editMain = id => { const m = st().mains.find(x => x.id === id); U.sheet('Edit main mission', `<div class="field"><label for="eTitle">Title</label><input id="eTitle" maxlength="60" value="${esc(m.title)}"></div><div class="field"><label for="eGoal">Ultimate goal</label><input id="eGoal" maxlength="120" value="${esc(m.goal)}"></div><div class="actions"><button type="button" class="btn ghost" onclick="ASC.ui.close()">Cancel</button><button type="button" class="btn primary" onclick="ASC.act.saveEditMain('${id}')">Save</button></div>`); };
act.saveEditMain = id => { const m = st().mains.find(x => x.id === id), t = U.val('eTitle'); if (!t) return U.toast('Title is required.', 'warn'); m.title = t; m.goal = U.val('eGoal'); A.touch(m); U.close(); U.commit(); };
act.mainStatus = (id, status) => { const m = st().mains.find(x => x.id === id); m.status = status; if (status !== 'active' && m.primary) { m.primary = false; const nx = st().mains.find(x => x.status === 'active'); if (nx) E.setPrimary(nx.id); } A.touch(m); U.close(); U.commit(); };
act.primary = id => { E.setPrimary(id); U.commit(); U.toast('Primary main mission updated'); };
act.finishMain = id => { const m = st().mains.find(x => x.id === id), p = E.mainProgress(m);
  if (p.done < p.total && !U.confirm(`${p.total - p.done} sub-missions are still open. Mark “${m.title}” as completed anyway?`)) return;
  const res = E.completeMain(id); U.close(); finishWith(res, 'Main mission cleared'); };
act.deleteMain = id => { const s = st(), m = s.mains.find(x => x.id === id); if (!U.confirm(`Delete “${m.title}” and its sub-missions? Earned EXP is kept.`)) return;
  s.mains = s.mains.filter(x => x.id !== id); s.subs = s.subs.filter(x => x.mainId !== id); s.challenges.forEach(c => { if (c.mainId === id) c.mainId = null; });
  A.tomb('mains', id); if (m.primary && !E.primaryMain() && s.mains.some(x => x.status === 'active')) E.setPrimary(s.mains.find(x => x.status === 'active').id);
  U.close(() => U.go('missions')); A.save(); };

/* ---------- sub-missions & steps ---------- */
act.task = (subId, taskId) => { const res = E.toggleTask(subId, taskId); if (!res) return; A.save(); U.refresh(); if (res.sub) U.reward(res.sub, 'Sub-mission cleared'); else if (res.granted) U.reward(res, 'Step done'); else U.reward(res); };
act.newSub = mainId => U.sheet('Add sub-mission', `<div class="field"><label for="sTitle">Sub-mission</label><input id="sTitle" maxlength="70"></div><div class="field"><label for="sTasks">Steps (one per line, optional)</label><textarea id="sTasks" placeholder="First step\nSecond step"></textarea></div><div class="actions"><button type="button" class="btn ghost" onclick="ASC.ui.close()">Cancel</button><button type="button" class="btn primary" onclick="ASC.act.saveSub('${mainId}')">Add</button></div>`);
act.saveSub = mainId => {
  const title = U.val('sTitle'); if (!title) return U.toast('Name the sub-mission.', 'warn');
  if (st().subs.some(x => x.mainId === mainId && x.status !== 'removed' && A.norm(x.title) === A.norm(title))) return U.toast('This sub-mission already exists.', 'warn');
  const steps = [...new Set($('sTasks').value.split('\n').map(x => x.trim()).filter(Boolean))].slice(0, 20);
  st().subs.push({ id: A.uid(), mainId, title, status: 'active', tasks: steps.map(t => ({ id: A.uid(), title: t, done: false })), createdAt: nowIso(), updatedAt: nowIso() });
  U.close(); U.commit();
};
act.activateSub = id => { const x = st().subs.find(y => y.id === id); x.status = 'active'; A.touch(x); U.commit(); };
act.subMenu = id => { const x = st().subs.find(y => y.id === id); if (!x) return; const hasAlt = st().subs.some(y => y.mainId === x.mainId && y.status === 'suggested');
  U.sheet(x.title, `<div class="menu-list">
    ${x.status !== 'done' ? `<button type="button" onclick="ASC.act.subDone('${id}')">${I('check')} Mark as cleared</button>` : ''}
    ${x.status === 'active' ? `<button type="button" onclick="ASC.act.subStatus('${id}','paused')">${I('pause')} Pause</button>` : x.status === 'paused' ? `<button type="button" onclick="ASC.act.subStatus('${id}','active')">${I('play')} Resume</button>` : ''}
    ${hasAlt && x.status !== 'done' ? `<button type="button" onclick="ASC.act.subReplace('${id}')">${I('swap')} Replace with a recommended one</button>` : ''}
    <button type="button" onclick="ASC.act.subDelete('${id}')">${I('trash')} Delete</button></div>`); };
act.subDone = id => { const x = st().subs.find(y => y.id === id); if (x.tasks.some(t => !t.done) && !U.confirm('Some steps are not ticked. Mark this sub-mission as cleared?')) return; const res = E.completeSub(id); U.close(); finishWith(res, 'Sub-mission cleared'); };
act.subStatus = (id, s2) => { const x = st().subs.find(y => y.id === id); x.status = s2; A.touch(x); U.close(); U.commit(); };
act.subReplace = id => { const alt = E.replaceSub(id); U.close(); U.commit(); if (alt) U.toast('Replaced with “' + alt.title + '”'); };
act.subDelete = id => { if (!U.confirm('Delete this sub-mission?')) return; st().subs = st().subs.filter(y => y.id !== id); A.tomb('subs', id); U.close(); U.commit(); };
act.newTask = subId => U.sheet('Add step', `<div class="field"><label for="tTitle">Step</label><input id="tTitle" maxlength="90"></div><div class="actions"><button type="button" class="btn ghost" onclick="ASC.ui.close()">Cancel</button><button type="button" class="btn primary" onclick="ASC.act.saveTask('${subId}')">Add</button></div>`);
act.saveTask = subId => { const x = st().subs.find(y => y.id === subId), t = U.val('tTitle'); if (!t) return U.toast('Write the step first.', 'warn');
  if (x.tasks.some(k => A.norm(k.title) === A.norm(t))) return U.toast('That step already exists.', 'warn');
  x.tasks.push({ id: A.uid(), title: t, done: false }); if (x.status === 'done') x.status = 'active'; A.touch(x); U.close(); U.commit(); };

/* ---------- profile & data ---------- */
act.title = v => { st().profile.title = v || null; U.commit(); };
act.saveSettings = () => { const s = st(), n = U.val('setName'); if (!n) return U.toast('Enter a player name.', 'warn');
  s.profile.name = n.slice(0, 28); s.profile.difficulty = U.val('setDiff'); s.settings.currency = U.val('setCur'); s.settings.reduceMotion = $('setRm').checked; U.commit(); U.toast('Settings saved'); };
act.exportData = () => {
  const s = st(); s.meta.lastBackup = nowIso(); A.save();
  const blob = new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' }), url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = 'metanoia-backup-' + A.today() + '.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  U.refresh(); U.toast('Backup exported. Keep the file somewhere safe.');
};
act.importData = e => {
  const file = e.target.files && e.target.files[0]; if (!file) return;
  const r = new FileReader();
  r.onload = () => { try { const s = A.parseBackup(r.result); if (!U.confirm('Replace all Metanoia data on this device with this backup?')) return; A.state = s; A.save(); U.go('home'); U.render(); U.toast('Backup restored'); }
    catch (err) { U.toast('That file is not a valid Metanoia backup.', 'warn'); } finally { e.target.value = ''; } };
  r.readAsText(file);
};
act.resetAll = () => { if (!U.confirm('Erase all Metanoia data on this device? Export a backup first if you might need it.')) return; if (!U.confirm('This cannot be undone. Erase everything?')) return;
  try { localStorage.removeItem(A.KEY); localStorage.removeItem(A.KEY_PREV); localStorage.removeItem(A.KEY_V1); localStorage.removeItem('ascend.portalkey'); localStorage.removeItem('ascend.ghtoken'); localStorage.removeItem('ascend.netconfig'); } catch (e) {}
  A.state = A.normalize(A.fresh()); location.hash = ''; A.onboarding.start(); };

/* ---------- finance ---------- */
act.txFilter = k => { txFilter = k; U.refresh(); };
const accOpts = (cur) => U.opts(st().finance.accounts.map(a => [a.id, a.name]), cur);
act.newTx = (id) => {
  const s = st(); if (!s.finance.accounts.length) { U.close(() => U.go('finance')); return U.toast('Add an account first.', 'warn'); }
  const t = id ? s.finance.transactions.find(x => x.id === id) : null, type = t ? t.type : 'expense';
  U.sheet(t ? 'Edit transaction' : 'Record transaction', `
  ${U.seg('txType', [['expense', 'Expense'], ['income', 'Income'], ['transfer', 'Transfer']], type, 'ASC.act.txType')}<input type="hidden" id="txType" value="${type}">
  <div class="field" style="margin-top:12px"><label for="txAmt">Amount</label><input id="txAmt" type="number" inputmode="decimal" min="0.01" step="0.01" placeholder="0.00" value="${t ? t.amount : ''}"></div>
  <div class="two"><div class="field"><label for="txAcc" id="txAccL">${type === 'transfer' ? 'From' : 'Account'}</label><select id="txAcc">${accOpts(t && t.accountId)}</select></div>
  <div class="field ${type === 'transfer' ? '' : 'hidden'}" id="txToW"><label for="txTo">To</label><select id="txTo">${accOpts(t && t.toAccountId || (s.finance.accounts[1] || {}).id)}</select></div>
  <div class="field ${type === 'transfer' ? 'hidden' : ''}" id="txCatW"><label for="txCat">Category</label><select id="txCat">${U.opts(A.TX_CATS, t ? t.category : 'Food')}</select></div></div>
  <div class="field"><label for="txDesc">Note (optional)</label><input id="txDesc" maxlength="80" value="${esc(t ? t.description : '')}"></div>
  <div class="field"><label for="txDate">Date</label><input id="txDate" type="date" value="${t ? t.date : A.today()}"></div>
  <div class="actions">${t ? `<button type="button" class="btn danger" onclick="ASC.act.delTx('${t.id}')">Delete</button>` : '<button type="button" class="btn ghost" onclick="ASC.ui.close()">Cancel</button>'}<button type="button" class="btn primary" onclick="ASC.act.saveTx(${t ? `'${t.id}'` : ''})">Save</button></div>`);
};
act.txMenu = id => act.newTx(id);
act.txType = (v, el) => { U.pickSeg(el); $('txType').value = v; $('txToW').classList.toggle('hidden', v !== 'transfer'); $('txCatW').classList.toggle('hidden', v === 'transfer'); $('txAccL').textContent = v === 'transfer' ? 'From' : 'Account'; };
act.saveTx = id => {
  const s = st(), type = $('txType').value, amount = A.round2(U.num('txAmt')), accountId = U.val('txAcc'), toAccountId = type === 'transfer' ? U.val('txTo') : null, date = U.val('txDate');
  if (!Number.isFinite(amount) || amount <= 0) return U.toast('Enter an amount above zero.', 'warn');
  if (amount > 1e11) return U.toast('That amount is too large.', 'warn');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return U.toast('Choose a date.', 'warn');
  if (type === 'transfer' && (!toAccountId || toAccountId === accountId)) return U.toast('Pick two different accounts.', 'warn');
  const category = type === 'transfer' ? 'Transfer' : U.val('txCat'), description = U.val('txDesc');
  if (id) { const t = s.finance.transactions.find(x => x.id === id); Object.assign(t, { type, amount, accountId, toAccountId, category, description, date }); A.touch(t); U.close(); U.commit(); return U.toast('Transaction updated'); }
  const t = { id: A.uid(), type, amount, accountId, toAccountId, category, description, date, updatedAt: nowIso() };
  // near-duplicate guard: same type, amount, account and date within the last 2 minutes
  const dup = s.finance.transactions.find(x => x.type === type && x.amount === amount && x.accountId === accountId && x.date === date && x.updatedAt && A.now() - new Date(x.updatedAt) < 120000);
  if (dup && !U.confirm('An identical transaction was just saved. Save another one?')) return;
  s.finance.transactions.push(t);
  const res = E.grant({ key: 'tx:' + t.id, src: 'finance', kind: 'tx', ref: t.id, exp: E.RULES.kinds.tx.exp, attr: 'finDiscipline', label: 'Recorded a transaction' });
  U.close(); finishWith(res, 'Transaction saved');
};
act.delTx = id => { if (!U.confirm('Delete this transaction? Balances will be recalculated.')) return; const s = st(); s.finance.transactions = s.finance.transactions.filter(x => x.id !== id); A.tomb('transactions', id); U.close(); U.commit(); U.toast('Transaction deleted'); };
act.newAccount = () => U.sheet('Add account', `<div class="field"><label for="aName">Name</label><input id="aName" maxlength="40" placeholder="e.g. GCash"></div>
  <div class="two"><div class="field"><label for="aType">Type</label><select id="aType">${U.opts(['Cash', 'Bank', 'E-wallet', 'Savings', 'Credit', 'Investment', 'Other'])}</select></div><div class="field"><label for="aOpen">Current balance</label><input id="aOpen" type="number" inputmode="decimal" step="0.01" value="0"></div></div>
  <p class="tiny dim" style="margin-bottom:12px">For a credit card, enter what you owe as a negative number.</p>
  <div class="actions"><button type="button" class="btn ghost" onclick="ASC.ui.close()">Cancel</button><button type="button" class="btn primary" onclick="ASC.act.saveAccount()">Add</button></div>`);
act.saveAccount = () => { const name = U.val('aName'), opening = A.round2(U.num('aOpen')); if (!name || !Number.isFinite(opening)) return U.toast('Enter a name and a valid balance.', 'warn');
  st().finance.accounts.push({ id: A.uid(), name, type: U.val('aType'), opening, updatedAt: nowIso() }); const ev = E.checkAchievements(); U.close(); U.commit(); U.toast('Account added'); U.reward({ granted: 0, events: ev }); };
act.editAccount = id => { const a = st().finance.accounts.find(x => x.id === id); U.sheet('Edit account', `<div class="field"><label for="eaName">Name</label><input id="eaName" maxlength="40" value="${esc(a.name)}"></div>
  <div class="field"><label for="eaOpen">Opening balance</label><input id="eaOpen" type="number" inputmode="decimal" step="0.01" value="${a.opening}"></div>
  <p class="tiny dim" style="margin-bottom:12px">Current balance ${A.money(F2.balance(id))} = opening balance + recorded transactions.</p>
  <div class="actions"><button type="button" class="btn danger" onclick="ASC.act.delAccount('${id}')">Delete</button><button type="button" class="btn primary" onclick="ASC.act.saveAccountEdit('${id}')">Save</button></div>`); };
act.saveAccountEdit = id => { const a = st().finance.accounts.find(x => x.id === id), n = U.val('eaName'), o = A.round2(U.num('eaOpen')); if (!n || !Number.isFinite(o)) return U.toast('Check the account details.', 'warn'); a.name = n; a.opening = o; A.touch(a); U.close(); U.commit(); };
act.delAccount = id => { const s = st(); if (s.finance.transactions.some(t => t.accountId === id || t.toAccountId === id)) return U.toast('This account has transactions. Delete or move them first.', 'warn');
  if (!U.confirm('Delete this account?')) return; s.finance.accounts = s.finance.accounts.filter(a => a.id !== id); A.tomb('accounts', id); U.close(); U.commit(); };
act.newBudget = () => U.sheet('New budget', `<div class="two"><div class="field"><label for="bCat">Category</label><select id="bCat">${U.opts(A.TX_CATS.filter(c => !['Salary', 'Business', 'Gift'].includes(c)))}</select></div><div class="field"><label for="bAmt">Monthly limit</label><input id="bAmt" type="number" inputmode="decimal" min="0.01" step="0.01"></div></div>
  <div class="actions"><button type="button" class="btn ghost" onclick="ASC.ui.close()">Cancel</button><button type="button" class="btn primary" onclick="ASC.act.saveBudget()">Save</button></div>`);
act.saveBudget = () => { const s = st(), cat = U.val('bCat'), amount = A.round2(U.num('bAmt')); if (!(amount > 0)) return U.toast('Enter a limit above zero.', 'warn');
  if (s.finance.budgets.some(b => b.category === cat)) return U.toast('A budget for ' + cat + ' already exists.', 'warn');
  s.finance.budgets.push({ id: A.uid(), name: cat, category: cat, amount, period: 'monthly', updatedAt: nowIso() }); U.close(); U.commit(); };
act.budgetMenu = id => { const b = st().finance.budgets.find(x => x.id === id); U.sheet(b.name + ' budget', `<div class="field"><label for="ebAmt">Monthly limit</label><input id="ebAmt" type="number" inputmode="decimal" step="0.01" value="${b.amount}"></div>
  <div class="actions"><button type="button" class="btn danger" onclick="ASC.act.del('budget','${id}')">Delete</button><button type="button" class="btn primary" onclick="ASC.act.saveBudgetEdit('${id}')">Save</button></div>`); };
act.saveBudgetEdit = id => { const b = st().finance.budgets.find(x => x.id === id), v = A.round2(U.num('ebAmt')); if (!(v > 0)) return U.toast('Enter a limit above zero.', 'warn'); b.amount = v; A.touch(b); U.close(); U.commit(); };
act.newGoal = () => U.sheet('New savings goal', `<div class="field"><label for="gName">Goal</label><input id="gName" maxlength="40" placeholder="Emergency fund"></div>
  <div class="two"><div class="field"><label for="gT">Target</label><input id="gT" type="number" inputmode="decimal" min="0.01" step="0.01"></div><div class="field"><label for="gC">Saved so far</label><input id="gC" type="number" inputmode="decimal" min="0" step="0.01" value="0"></div></div>
  <div class="field"><label for="gD">Target date (optional)</label><input id="gD" type="date"></div>
  <div class="actions"><button type="button" class="btn ghost" onclick="ASC.ui.close()">Cancel</button><button type="button" class="btn primary" onclick="ASC.act.saveGoal()">Save</button></div>`);
act.saveGoal = () => { const name = U.val('gName'), target = A.round2(U.num('gT')), current = A.round2(U.num('gC') || 0); if (!name || !(target > 0) || current < 0) return U.toast('Check the goal details.', 'warn');
  st().finance.goals.push({ id: A.uid(), name, target, current: Math.min(current, target), date: U.val('gD'), updatedAt: nowIso() }); U.close(); U.commit(); };
act.contribute = id => { const g = st().finance.goals.find(x => x.id === id); U.sheet('Add to ' + g.name, `<div class="field"><label for="gAdd">Amount</label><input id="gAdd" type="number" inputmode="decimal" min="0.01" step="0.01"></div>
  <p class="tiny dim" style="margin-bottom:12px">This updates the goal only. If money moved between accounts, record it as a transfer too.</p>
  <div class="actions"><button type="button" class="btn ghost" onclick="ASC.ui.close()">Cancel</button><button type="button" class="btn primary" onclick="ASC.act.saveContribution('${id}')">Add</button></div>`); };
act.saveContribution = id => { const g = st().finance.goals.find(x => x.id === id), n = A.round2(U.num('gAdd')); if (!(n > 0)) return U.toast('Enter an amount above zero.', 'warn');
  g.current = Math.min(g.target, A.round2(g.current + n)); A.touch(g); const ev = E.checkAchievements(); U.close(); U.commit(); U.toast('Goal updated'); U.reward({ granted: 0, events: ev }); };
act.delGoal = id => { if (U.confirm('Delete this goal?')) act.del('goal', id); };
act.newDebt = () => U.sheet('Add debt', `<div class="field"><label for="dName">Name</label><input id="dName" maxlength="40" placeholder="e.g. Credit card, loan"></div>
  <div class="two"><div class="field"><label for="dBal">Balance owed</label><input id="dBal" type="number" inputmode="decimal" min="0.01" step="0.01"></div><div class="field"><label for="dMin">Minimum payment</label><input id="dMin" type="number" inputmode="decimal" min="0" step="0.01"></div></div>
  <div class="field"><label for="dRate">Interest rate % (optional)</label><input id="dRate" type="number" inputmode="decimal" min="0" step="0.01"></div>
  <div class="actions"><button type="button" class="btn ghost" onclick="ASC.ui.close()">Cancel</button><button type="button" class="btn primary" onclick="ASC.act.saveDebt()">Save</button></div>`);
act.saveDebt = () => { const name = U.val('dName'), balance = A.round2(U.num('dBal')); if (!name || !(balance > 0)) return U.toast('Enter a name and the balance owed.', 'warn');
  st().finance.debts.push({ id: A.uid(), name, balance, min: A.round2(U.num('dMin') || 0), rate: U.val('dRate'), updatedAt: nowIso() }); U.close(); U.commit(); };
act.payDebt = id => { const d = st().finance.debts.find(x => x.id === id); U.sheet('Pay ' + d.name, `<div class="field"><label for="pAmt">Payment</label><input id="pAmt" type="number" inputmode="decimal" min="0.01" step="0.01" value="${d.min || ''}"></div>
  <div class="field"><label for="pAcc">Paid from</label><select id="pAcc">${U.opts([['', 'Do not record a transaction'], ...st().finance.accounts.map(a => [a.id, a.name])], (st().finance.accounts[0] || {}).id)}</select></div>
  <div class="actions"><button type="button" class="btn ghost" onclick="ASC.ui.close()">Cancel</button><button type="button" class="btn primary" onclick="ASC.act.savePayment('${id}')">Record</button></div>`); };
act.savePayment = id => { const s = st(), d = s.finance.debts.find(x => x.id === id), n = A.round2(U.num('pAmt')), acc = U.val('pAcc'); if (!(n > 0)) return U.toast('Enter a payment above zero.', 'warn');
  const paid = Math.min(n, d.balance); d.balance = A.round2(d.balance - paid); A.touch(d);
  let res = null;
  if (acc) { const t = { id: A.uid(), type: 'expense', amount: paid, accountId: acc, toAccountId: null, category: 'Debt payment', description: 'Payment · ' + d.name, date: A.today(), updatedAt: nowIso() }; s.finance.transactions.push(t);
    res = E.grant({ key: 'tx:' + t.id, src: 'finance', kind: 'tx', ref: t.id, exp: E.RULES.kinds.tx.exp, attr: 'finDiscipline', label: 'Debt payment' }); }
  U.close(); finishWith(res || { granted: 0, events: [] }, d.balance === 0 ? 'Debt cleared' : 'Payment recorded'); };

/* ---------- health, learning, tasks, habits ---------- */
act.newHealth = () => U.sheet('Log health activity', `<div class="two"><div class="field"><label for="hType">Type</label><select id="hType" onchange="ASC.act.healthUnit()">${U.opts(Object.entries(A.HEALTH_TYPES).map(([k, v]) => [k, v[0]]), 'workout')}</select></div>
  <div class="field"><label for="hVal" id="hValL">Minutes</label><input id="hVal" type="number" inputmode="decimal" min="0" step="any"></div></div>
  <div class="field"><label for="hNote">Note (optional)</label><input id="hNote" maxlength="60" placeholder="e.g. Jog, push-ups"></div>
  <div class="field"><label for="hDate">Date</label><input id="hDate" type="date" value="${A.today()}"></div>
  <div class="actions"><button type="button" class="btn ghost" onclick="ASC.ui.close()">Cancel</button><button type="button" class="btn primary" onclick="ASC.act.saveHealth()">Save</button></div>`);
act.healthUnit = () => { const u = A.HEALTH_TYPES[U.val('hType')][1]; $('hValL').textContent = { min: 'Minutes', steps: 'Steps', hrs: 'Hours', glasses: 'Glasses', kg: 'Kilograms' }[u]; };
act.saveHealth = () => { const type = U.val('hType'), v = U.num('hVal'), date = U.val('hDate');
  const lim = { workout: 600, steps: 100000, sleep: 24, water: 40, weight: 500 }[type];
  if (!(v > 0) || v > lim) return U.toast(`Enter a value between 0 and ${lim}.`, 'warn'); if (!date) return U.toast('Choose a date.', 'warn');
  const l = { id: A.uid(), type, value: A.round2(v), note: U.val('hNote'), date, at: nowIso() }; st().health.logs.push(l);
  // weight is tracked but never rewarded, so EXP cannot push anyone toward a number on the scale
  const res = type === 'weight' ? { granted: 0, events: [] } : E.grant({ key: 'hl:' + l.id, src: 'health', kind: 'health', ref: l.id, exp: E.RULES.kinds.health.exp, attr: 'vitality', label: A.HEALTH_TYPES[type][0] + ' logged' });
  U.close(); finishWith(res, 'Logged'); };
act.newStudy = () => { const subs = [...new Set(st().learning.sessions.map(x => x.subject))].slice(-8);
  U.sheet('Log study session', `<div class="field"><label for="lSub">Subject</label><input id="lSub" maxlength="40" list="lSubs" placeholder="e.g. Accounting"><datalist id="lSubs">${subs.map(x => `<option value="${esc(x)}">`).join('')}</datalist></div>
  <div class="two"><div class="field"><label for="lMin">Minutes</label><input id="lMin" type="number" inputmode="numeric" min="1" max="600" step="1" value="25"></div><div class="field"><label for="lDate">Date</label><input id="lDate" type="date" value="${A.today()}"></div></div>
  <div class="field"><label for="lNote">What did you cover? (optional)</label><input id="lNote" maxlength="80"></div>
  <div class="actions"><button type="button" class="btn ghost" onclick="ASC.ui.close()">Cancel</button><button type="button" class="btn primary" onclick="ASC.act.saveStudy()">Save</button></div>`); };
act.saveStudy = () => { const subject = U.val('lSub'), minutes = Math.round(U.num('lMin')), date = U.val('lDate'); if (!subject) return U.toast('Enter a subject.', 'warn'); if (!(minutes >= 1 && minutes <= 600)) return U.toast('Minutes must be between 1 and 600.', 'warn');
  const x = { id: A.uid(), subject, minutes, note: U.val('lNote'), date, at: nowIso() }; st().learning.sessions.push(x);
  const res = E.grant({ key: 'ss:' + x.id, src: 'learning', kind: 'study', ref: x.id, exp: Math.min(30, Math.floor(minutes / 5)), attr: 'intelligence', label: 'Studied ' + subject });
  U.close(); finishWith(res, 'Session logged'); };
act.newTodo = () => U.sheet('New task', `<div class="field"><label for="tdT">Task</label><input id="tdT" maxlength="90"></div>
  <div class="two"><div class="field"><label for="tdDue">Due (optional)</label><input id="tdDue" type="date"></div><div class="field"><label for="tdPri">Priority</label><select id="tdPri">${U.opts([['normal', 'Normal'], ['high', 'High']], 'normal')}</select></div></div>
  <div class="field"><label for="tdCat">Area</label><select id="tdCat">${U.opts(CAT_OPTS(), 'career')}</select></div>
  <div class="actions"><button type="button" class="btn ghost" onclick="ASC.ui.close()">Cancel</button><button type="button" class="btn primary" onclick="ASC.act.saveTodo()">Add</button></div>`);
act.saveTodo = () => { const title = U.val('tdT'); if (!title) return U.toast('Write the task first.', 'warn');
  if (st().tasks.some(x => !x.done && A.norm(x.title) === A.norm(title))) return U.toast('That task is already on your list.', 'warn');
  st().tasks.push({ id: A.uid(), title, due: U.val('tdDue'), pri: U.val('tdPri'), cat: U.val('tdCat'), done: false, doneDay: null, createdAt: nowIso(), updatedAt: nowIso() });
  U.close(); U.commit(); U.toast('Task added'); };
act.toggleTodo = id => { const x = st().tasks.find(y => y.id === id); x.done = !x.done; x.doneDay = x.done ? A.today() : null; A.touch(x);
  const res = x.done ? E.grant({ key: 'todo:' + x.id, src: 'todo', kind: 'task', ref: x.id, exp: E.RULES.kinds.task.exp, attr: (A.CATS[x.cat] || A.CATS.career).attr, label: x.title }) : null;
  A.save(); U.refresh(); if (res) U.reward(res, 'Task done'); };
act.newHabit = () => U.sheet('New habit', `<div class="field"><label for="hbT">Habit</label><input id="hbT" maxlength="60" placeholder="e.g. Read 10 pages"></div>
  <div class="field"><label for="hbCat">Area</label><select id="hbCat">${U.opts(CAT_OPTS(), st().profile.primary || 'personal')}</select></div>
  <div class="actions"><button type="button" class="btn ghost" onclick="ASC.ui.close()">Cancel</button><button type="button" class="btn primary" onclick="ASC.act.saveHabit()">Add</button></div>`);
act.saveHabit = () => { const title = U.val('hbT'); if (!title) return U.toast('Name the habit.', 'warn');
  if (st().habits.some(h => !h.archived && A.norm(h.title) === A.norm(title))) return U.toast('You already track this habit.', 'warn');
  st().habits.push({ id: A.uid(), title, cat: U.val('hbCat'), checks: [], createdAt: nowIso(), updatedAt: nowIso() }); U.close(); U.commit(); };
act.habit = id => { const h = st().habits.find(x => x.id === id), t = A.today(), on = h.checks.includes(t);
  h.checks = on ? h.checks.filter(d => d !== t) : [...h.checks, t].slice(-400); A.touch(h);
  const res = on ? null : E.grant({ key: 'hb:' + h.id + ':' + t, src: 'habit', kind: 'habit', ref: h.id, exp: E.RULES.kinds.habit.exp, attr: (A.CATS[h.cat] || A.CATS.personal).attr, label: h.title });
  A.save(); U.refresh(); if (res) U.reward(res, 'Habit checked'); };

/* ---------- generic delete (records a tombstone for future sync) ---------- */
act.del = (kind, id) => {
  const s = st(), map = { health: [s.health, 'logs'], study: [s.learning, 'sessions'], todo: [s, 'tasks'], habit: [s, 'habits'], budget: [s.finance, 'budgets'], goal: [s.finance, 'goals'], debt: [s.finance, 'debts'] };
  const [obj, key] = map[kind]; if (kind !== 'goal' && kind !== 'budget' && !U.confirm('Delete this entry?')) return;
  obj[key] = obj[key].filter(x => x.id !== id); A.tomb(key, id);
  if ($('sheetRoot').innerHTML) U.close(); U.commit();
};
act.delDebt = id => { if (U.confirm('Delete this debt?')) { const s = st(); s.finance.debts = s.finance.debts.filter(x => x.id !== id); A.tomb('debts', id); U.commit(); } };
