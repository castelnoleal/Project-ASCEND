/* ===== MODULE: life modules — Finance, Health, Learning, Tasks, Habits ===== */
const F2 = A.F;

/* ---------- FINANCE ---------- */
let txFilter = 'all';
V.finance = arg => {
  const tab = ['ledger', 'budgets', 'goals', 'debts', 'analytics'].includes(arg) ? arg : 'overview';
  const tabs = [['overview', 'Overview'], ['ledger', 'Ledger'], ['budgets', 'Budgets'], ['goals', 'Savings'], ['debts', 'Debts'], ['analytics', 'Analytics']];
  return `<div class="tabs">${tabs.map(([k, l]) => `<button class="${k === tab ? 'on' : ''}" onclick="ASC.ui.go('finance${k === 'overview' ? '' : '/' + k}')">${l}</button>`).join('')}</div>` + FIN[tab]();
};
const txRow = t => {
  const s = st(), a = s.finance.accounts.find(x => x.id === t.accountId), b = s.finance.accounts.find(x => x.id === t.toAccountId);
  const sign = t.type === 'income' ? '+' : t.type === 'expense' ? '−' : '';
  return `<div class="item tap" onclick="ASC.act.txMenu('${t.id}')"><div class="ico-box" style="color:${t.type === 'income' ? 'var(--green)' : t.type === 'expense' ? 'var(--red)' : 'var(--blue)'}">${I(t.type === 'transfer' ? 'swap' : t.type === 'income' ? 'download' : 'upload', 18)}</div>
  <div class="grow"><div class="t">${esc(t.description || t.category)}</div><div class="s">${esc(A.fmtDay(t.date))} · ${esc(a ? a.name : 'Deleted account')}${t.type === 'transfer' ? ' → ' + esc(b ? b.name : 'Deleted account') : ' · ' + esc(t.category)}</div></div>
  <span class="amt ${t.type === 'income' ? 'green' : t.type === 'expense' ? 'red' : 'blue'}">${sign}${A.money(t.amount)}</span></div>`;
};
const sortedTx = () => [...st().finance.transactions].sort((a, b) => b.date.localeCompare(a.date) || String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
const FIN = {
  overview: () => {
    const s = st(), m = F2.month();
    return `<section class="card"><div class="eyebrow">Available balance</div><div class="big-n" style="font-size:26px">${A.money(F2.liquid())}</div>
      <div class="row small muted" style="margin-top:4px;gap:14px"><span>Net worth ${A.money(F2.netWorth())}</span></div>
      <div class="stat2" style="margin-top:12px"><div class="card flat"><div class="eyebrow">In · this month</div><div class="big-n green" style="font-size:16px">${A.money(m.income)}</div></div><div class="card flat"><div class="eyebrow">Out · this month</div><div class="big-n red" style="font-size:16px">${A.money(m.expense)}</div></div></div>
      <button class="btn primary block" style="margin-top:12px" onclick="ASC.act.newTx()">${I('plus')} Record transaction</button></section>
      <div class="section"><h2>Accounts</h2><button class="link" onclick="ASC.act.newAccount()">${I('plus', 14)} Add</button></div>
      <div class="card"><div class="list">${s.finance.accounts.map(a => { const b = F2.balance(a.id), owed = F2.isLiability(a) && b < 0;
        return `<div class="item tap" onclick="ASC.act.editAccount('${a.id}')"><div class="grow"><div class="t">${esc(a.name)}</div><div class="s">${esc(a.type)}</div></div><span class="amt ${owed ? 'red' : ''}">${owed ? 'Owed ' + A.money(-b) : A.money(b)}</span></div>`; }).join('') || U.empty('Add the accounts you use: cash, bank, e-wallet.')}</div></div>
      <div class="section"><h2>Recent</h2><button class="link" onclick="ASC.ui.go('finance/ledger')">All ${I('chev', 14)}</button></div>
      <div class="card"><div class="list">${sortedTx().slice(0, 5).map(txRow).join('') || U.empty('No transactions yet.')}</div></div>`;
  },
  ledger: () => {
    const list = sortedTx().filter(t => txFilter === 'all' || t.type === txFilter);
    return `<div class="seg" style="margin-bottom:12px">${[['all', 'All'], ['expense', 'Expenses'], ['income', 'Income'], ['transfer', 'Transfers']].map(([k, l]) => `<button class="${k === txFilter ? 'on' : ''}" onclick="ASC.act.txFilter('${k}')">${l}</button>`).join('')}</div>
      <div class="card"><div class="list">${list.slice(0, 200).map(txRow).join('') || U.empty('No transactions found.')}</div></div>
      ${list.length > 200 ? `<p class="tiny dim" style="margin-top:8px">Showing the latest 200 of ${list.length}.</p>` : ''}
      <button class="btn primary block" style="margin-top:12px" onclick="ASC.act.newTx()">${I('plus')} Record transaction</button>`;
  },
  budgets: () => `<div class="card"><div class="list">${st().finance.budgets.map(b => { const used = F2.budgetUsed(b), pct = b.amount ? used / b.amount * 100 : 0;
      return `<div class="item tap" style="display:block" onclick="ASC.act.budgetMenu('${b.id}')"><div class="row between"><span class="t">${esc(b.name)}</span><span class="small ${pct >= 100 ? 'red' : 'muted'}">${A.money(used)} / ${A.money(b.amount)}</span></div><div style="margin-top:8px">${U.bar(pct, pct >= 100 ? 'red' : '')}</div></div>`; }).join('') || U.empty('Set a monthly limit for a spending category.')}</div></div>
    <button class="btn block" style="margin-top:12px" onclick="ASC.act.newBudget()">${I('plus')} New budget</button>`,
  goals: () => `<div class="card"><div class="list">${st().finance.goals.map(g => { const pct = g.target ? g.current / g.target * 100 : 0;
      return `<div class="item" style="display:block"><div class="row between"><span class="t">${esc(g.name)}</span><span class="small muted">${A.money(g.current)} / ${A.money(g.target)}</span></div><div style="margin:8px 0">${U.bar(pct, 'gold')}</div>
      <div class="row between"><span class="tiny dim">${Math.floor(pct)}%${g.date ? ' · by ' + esc(g.date) : ''}</span><span class="row" style="gap:6px"><button class="btn sm" onclick="ASC.act.contribute('${g.id}')">Add</button><button class="icon-btn" aria-label="Delete goal" onclick="ASC.act.delGoal('${g.id}')">${I('trash', 16)}</button></span></div></div>`; }).join('') || U.empty('Create a savings goal such as an emergency fund.')}</div></div>
    <button class="btn block" style="margin-top:12px" onclick="ASC.act.newGoal()">${I('plus')} New savings goal</button>`,
  debts: () => `<section class="card"><div class="eyebrow">Total debt</div><div class="big-n red">${A.money(F2.totalDebt())}</div></section>
    <div class="card" style="margin-top:12px"><div class="list">${st().finance.debts.map(d => `<div class="item"><div class="grow"><div class="t">${esc(d.name)}</div><div class="s">${d.rate ? esc(d.rate) + '% · ' : ''}min ${A.money(d.min || 0)}</div></div><span class="amt">${A.money(d.balance)}</span><button class="btn sm" onclick="ASC.act.payDebt('${d.id}')">Pay</button><button class="icon-btn" aria-label="Delete debt" onclick="ASC.act.delDebt('${d.id}')">${I('trash', 16)}</button></div>`).join('') || U.empty('No debts recorded.')}</div></div>
    <button class="btn block" style="margin-top:12px" onclick="ASC.act.newDebt()">${I('plus')} Add debt</button>`,
  analytics: () => {
    const m = F2.month(), days = A.now().getDate(), cats = F2.byCategory(), ser = F2.series(6);
    const max = Math.max(1, ...ser.map(x => Math.max(x.income, x.expense)));
    const bw = 300 / ser.length;
    const chart = `<svg class="chart" viewBox="0 0 300 120" role="img" aria-label="Income and expenses, last 6 months">${ser.map((x, i) => {
      const hi = x.income / max * 92, he = x.expense / max * 92, cx = i * bw + bw / 2;
      return `<rect x="${cx - 13}" y="${100 - hi}" width="12" height="${hi}" rx="2" fill="#4fd6a0"/><rect x="${cx + 1}" y="${100 - he}" width="12" height="${he}" rx="2" fill="#ff7d8e"/><text x="${cx}" y="116" text-anchor="middle" fill="#8aa0b8" font-size="9">${esc(x.label)}</text>`; }).join('')}</svg>`;
    return `<div class="stat2"><div class="card"><div class="eyebrow">Savings rate</div><div class="big-n blue">${m.income ? Math.round(m.net / m.income * 100) + '%' : '—'}</div></div><div class="card"><div class="eyebrow">Avg daily spend</div><div class="big-n">${A.moneyShort(m.expense / days)}</div></div></div>
      <section class="card" style="margin-top:12px"><div class="card-head"><h2>Last 6 months</h2><span class="tiny"><span class="green">■</span> in <span class="red">■</span> out</span></div>${chart}</section>
      <section class="card" style="margin-top:12px"><div class="card-head"><h2>Spending by category</h2></div>${cats.map(([k, v]) => `<div style="margin:10px 0"><div class="row between small"><span>${esc(k)}</span><span class="muted">${A.money(v)}</span></div><div style="margin-top:6px">${U.bar(m.expense ? v / m.expense * 100 : 0)}</div></div>`).join('') || U.empty('Record expenses to see where money goes.')}</section>`;
  }
};

/* ---------- HEALTH ---------- */
V.health = () => {
  const s = st(), w = A.lastDays(7), logs = s.health.logs.filter(l => w.includes(l.date));
  const wk = logs.filter(l => l.type === 'workout'), sl = logs.filter(l => l.type === 'sleep');
  const avgSleep = sl.length ? (A.sumMoney(sl.map(x => x.value)) / sl.length).toFixed(1) : '—';
  const recent = [...s.health.logs].sort((a, b) => b.date.localeCompare(a.date) || String(b.at).localeCompare(String(a.at))).slice(0, 15);
  return `<div class="stat2"><div class="card"><div class="eyebrow">Workouts · 7 days</div><div class="big-n">${wk.length}<span class="small muted"> · ${A.sumMoney(wk.map(x => x.value))} min</span></div></div><div class="card"><div class="eyebrow">Avg sleep</div><div class="big-n">${avgSleep}<span class="small muted"> hrs</span></div></div></div>
  <button class="btn primary block" style="margin-top:12px" onclick="ASC.act.newHealth()">${I('plus')} Log activity</button>
  <div class="section"><h2>Recent</h2></div>
  <div class="card"><div class="list">${recent.map(l => `<div class="item"><div class="grow"><div class="t">${esc(A.HEALTH_TYPES[l.type][0])} · ${esc(l.value)} ${esc(A.HEALTH_TYPES[l.type][1])}</div><div class="s">${esc(A.fmtDay(l.date))}${l.note ? ' · ' + esc(l.note) : ''}</div></div><button class="icon-btn" aria-label="Delete entry" onclick="ASC.act.del('health','${l.id}')">${I('trash', 16)}</button></div>`).join('') || U.empty('Log a workout, steps, sleep, water or weight.')}</div></div>
  <p class="tiny dim" style="margin-top:10px">EXP rewards showing up, not volume: one reward per entry, up to 3 a day. Longer or harder sessions do not earn more.</p>`;
};

/* ---------- LEARNING ---------- */
V.learning = () => {
  const s = st(), w = A.lastDays(7), ses = s.learning.sessions.filter(x => w.includes(x.date)), by = {};
  ses.forEach(x => { by[x.subject] = (by[x.subject] || 0) + Number(x.minutes || 0); });
  const tot = Object.values(by).reduce((a, b) => a + b, 0), max = Math.max(1, ...Object.values(by));
  const recent = [...s.learning.sessions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 15);
  return `<section class="card"><div class="eyebrow">Studied · last 7 days</div><div class="big-n">${tot} <span class="small muted">min</span></div>
    ${Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div style="margin:10px 0 0"><div class="row between small"><span>${esc(k)}</span><span class="muted">${v} min</span></div><div style="margin-top:6px">${U.bar(v / max * 100)}</div></div>`).join('')}</section>
  <button class="btn primary block" style="margin-top:12px" onclick="ASC.act.newStudy()">${I('plus')} Log study session</button>
  <div class="section"><h2>Sessions</h2></div>
  <div class="card"><div class="list">${recent.map(x => `<div class="item"><div class="grow"><div class="t">${esc(x.subject)} · ${esc(x.minutes)} min</div><div class="s">${esc(A.fmtDay(x.date))}${x.note ? ' · ' + esc(x.note) : ''}</div></div><button class="icon-btn" aria-label="Delete session" onclick="ASC.act.del('study','${x.id}')">${I('trash', 16)}</button></div>`).join('') || U.empty('No study sessions yet.')}</div></div>`;
};

/* ---------- TASKS ---------- */
V.tasks = () => {
  const s = st(), open = s.tasks.filter(x => !x.done).sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999') || (b.pri === 'high') - (a.pri === 'high'));
  const done = s.tasks.filter(x => x.done).sort((a, b) => String(b.doneDay).localeCompare(String(a.doneDay))).slice(0, 10);
  const row = x => `<div class="item ${x.done ? 'done' : ''}"><button class="chk ${x.done ? 'on' : ''}" aria-label="Toggle task" onclick="ASC.act.toggleTodo('${x.id}')">${I('check', 16)}</button><div class="grow"><div class="t">${esc(x.title)}</div><div class="s">${x.due ? (x.due < A.today() && !x.done ? '<span class="red">Overdue · </span>' : '') + esc(A.fmtDay(x.due)) : 'No date'}${x.pri === 'high' ? ' · high priority' : ''} · ${esc(catName(x.cat))}</div></div><button class="icon-btn" aria-label="Delete task" onclick="ASC.act.del('todo','${x.id}')">${I('trash', 16)}</button></div>`;
  return `<button class="btn primary block" onclick="ASC.act.newTodo()">${I('plus')} New task</button>
  <div class="section"><h2>Open · ${open.length}</h2></div><div class="card"><div class="list">${open.map(row).join('') || U.empty('Nothing open. Nice.')}</div></div>
  ${done.length ? `<div class="section"><h2>Recently done</h2></div><div class="card"><div class="list">${done.map(row).join('')}</div></div>` : ''}`;
};

/* ---------- HABITS ---------- */
V.habits = () => {
  const s = st(), hs = s.habits.filter(h => !h.archived), days = A.lastDays(7);
  return `<div class="card"><div class="list">${hs.map(h => { const on = h.checks.includes(A.today());
    return `<div class="item"><button class="chk ${on ? 'on' : ''}" aria-label="Check in" onclick="ASC.act.habit('${h.id}')">${I('check', 16)}</button><div class="grow"><div class="t">${esc(h.title)}</div><div class="s">${E.habitStreak(h)}-day streak · ${esc(catName(h.cat))}</div>
      <div class="row" style="gap:3px;margin-top:6px">${days.map(d => `<i style="width:14px;height:5px;border-radius:3px;background:${h.checks.includes(d) ? 'var(--blue)' : '#1b2d45'}"></i>`).join('')}</div></div>
      <button class="icon-btn" aria-label="Delete habit" onclick="ASC.act.del('habit','${h.id}')">${I('trash', 16)}</button></div>`; }).join('') || U.empty('Habits are small things you repeat. Add one for any area of life.')}</div></div>
  <button class="btn primary block" style="margin-top:12px" onclick="ASC.act.newHabit()">${I('plus')} New habit</button>`;
};
