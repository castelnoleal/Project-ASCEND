/* ===== MODULE: actions v4 — settings, Lockdown, briefings, archive, plans, AI, cosmetics ===== */
const saveSettingsV3 = act.saveSettings;
act.saveSettings = () => {
  const s = st();
  if ($('setClock')) s.settings.clock24 = U.val('setClock') === '24';
  if ($('setMusic')) { s.settings.music = $('setMusic').checked; if (A.sound) { if (s.settings.music) A.sound.forRoute(U.current.name, U.current.arg); else A.sound.stopMusic(); } }
  saveSettingsV3();
};
// Volume sliders save as they move, so the change is heard at once.
act.vol = (k, v) => {
  const s = st(), n = A.clamp(Number(v) / 100, 0, 1); if (!['music', 'sfx', 'voice'].includes(k) || isNaN(n)) return;
  s.settings.vol[k] = n; A.save(); const lab = $('volv_' + k); if (lab) lab.textContent = Math.round(n * 100) + '%';
  if (A.sound) { A.sound.applyVolumes(); clearTimeout(act.vol.t); act.vol.t = setTimeout(() => { if (k === 'sfx') A.sound.play('tap'); }, 180); }
};

/* ---------- Lockdown ---------- */
act.saveLock = () => {
  const c = st().settings.lockdown, was = c.on;
  c.on = $('lkOn').checked; c.minutes = A.clamp(parseInt(U.val('lkMin'), 10) || 15, A.LOCK.minMinutes, A.LOCK.maxMinutes);
  c.onFail = $('lkFail').checked; c.onGiveUp = $('lkGive').checked; c.perDay = A.clamp(parseInt(U.val('lkDay'), 10) || 2, 1, A.LOCK.maxPerDay);
  U.commit(); U.toast(c.on ? (was ? 'Lockdown settings saved' : 'Lockdown is on. A failed challenge locks ASCEND for ' + c.minutes + ' minutes.') : 'Lockdown is off');
};
act.lockExit = () => {
  if (!E.lockActive()) { U.lockOverlay(); return; }
  if (!U.confirm('End Lockdown now? This is recorded, and the enemy you are fighting recovers 10% of its health.')) return;
  const r = E.endLock(true); A.save(); U.lockOverlay(); U.refresh();
  U.toast(r.healed ? `Lockdown ended early · the enemy recovered ${r.healed} HP` : 'Lockdown ended early');
};

/* ---------- Main Mission briefing, acceptance and archive ---------- */
act.acceptMain = id => {
  if (!E.acceptMain(id)) return U.go('mission/' + id);
  A.save(); const m = st().mains.find(x => x.id === id);
  const b = E.briefing(m); FX.push('accept', { title: m.title, cat: m.cat, lines: [b.objective, `${b.rewards.subs} sub-missions · ${b.duration}`, `+${b.rewards.main} EXP on completion`] }); if (A.sound) A.sound.play('accept');
  U.go('mission/' + id);
};
act.mainMenu = id => {
  const m = st().mains.find(x => x.id === id); if (!m) return;
  U.sheet(m.title, `<div class="menu-list">
    <button type="button" onclick="ASC.ui.close(()=>ASC.ui.go('briefing/${id}'))">${I('spark')} Mission briefing</button>
    <button type="button" onclick="ASC.act.editMain('${id}')">${I('target')} Edit title and goal</button>
    ${m.status === 'active' ? `<button type="button" onclick="ASC.act.setMain('${id}','paused')">${I('pause')} Pause mission</button>` : (m.status === 'paused' || m.status === 'abandoned') ? `<button type="button" onclick="ASC.act.setMain('${id}','active')">${I('play')} Resume mission</button>` : ''}
    ${m.status === 'active' ? `<button type="button" onclick="ASC.act.finishMain('${id}')">${I('trophy')} Mark as completed</button>` : ''}
    ${m.status === 'active' || m.status === 'paused' ? `<button type="button" onclick="ASC.act.setMain('${id}','abandoned')">${I('flag')} Abandon mission</button>` : ''}
    <button type="button" onclick="ASC.act.deleteMain('${id}')">${I('trash')} Delete mission</button></div>`);
};
act.setMain = (id, status) => {
  const m = st().mains.find(x => x.id === id); if (!m) return;
  if (status === 'abandoned' && !U.confirm(`Abandon “${m.title}”? Its sub-missions pause and it moves to the Mission Archive. Earned EXP is kept, and you can resume it later.`)) return;
  E.setMainStatus(id, status); U.close(); U.commit();
  U.toast(status === 'abandoned' ? 'Moved to the Mission Archive' : status === 'paused' ? 'Mission paused' : 'Mission resumed');
};
act.mainStatus = act.setMain;
act.restoreMain = id => { E.setMainStatus(id, 'active'); U.commit(); U.toast('Mission resumed'); };
act.subBrief = id => {
  const x = st().subs.find(s => s.id === id); if (!x) return; const m = st().mains.find(y => y.id === x.mainId), p = E.subProgress ? E.subProgress(x) : null;
  U.sheet('Sub-mission briefing', `<div class="eyebrow blue">${esc(m ? m.title : 'Sub-mission')}</div><h3 style="margin:6px 0 10px">${esc(x.title)}</h3>
    ${x.why ? `<p class="small muted" style="margin-bottom:10px">${esc(x.why)}</p>` : ''}
    <div class="list">${(x.tasks || []).map((t, i) => `<div class="item"><span class="mono tiny dim">${String(i + 1).padStart(2, '0')}</span><div class="grow"><div class="t" style="white-space:normal">${esc(t.title)}</div></div>${t.done ? I('check', 16) : ''}</div>`).join('') || U.empty('Complete it in one step.')}</div>
    ${p ? `<div style="margin-top:10px">${U.bar(p.pct)}</div>` : ''}
    <p class="small" style="margin-top:12px"><span class="exp">+${E.RULES.sub} EXP</span> when it is cleared, plus a step bonus for each step.</p>
    <div class="actions"><button type="button" class="btn primary" onclick="ASC.ui.close()">Got it</button></div>`);
};

/* ---------- Plans, purchases and cosmetics ---------- */
// Buttons are disabled until Google Play Billing and the verification server are both present, so nothing here can fake a purchase.
act.buy = async sku => {
  try { const ent = await A.billing.buy(sku); U.commit(); U.toast(ent && ent.kind === 'subscription' ? 'Premium is active. Thank you!' : 'Purchase complete. Thank you!'); }
  catch (e) { U.toast(e && e.message ? e.message : 'The purchase did not go through. You were not charged by ASCEND.', 'warn'); }
};
act.restorePurchases = async () => {
  try { const out = await A.billing.restore(); U.commit(); U.toast(out.length ? `Restored ${out.length} purchase${out.length > 1 ? 's' : ''}` : 'No purchases found for this Google account'); }
  catch (e) { U.toast(e && e.message ? e.message : 'Could not reach Google Play.', 'warn'); }
};
act.preview = id => {
  const c = A.COSMETICS.find(x => x.id === id); if (!c) return;
  document.documentElement.style.setProperty('--blue', c.accent); clearTimeout(act.preview.t);
  U.toast(`Previewing ${c.name} for 8 seconds`);
  act.preview.t = setTimeout(() => U.applyCosmetic(), 8000);
};
act.equip = id => { const s = st(); if (!E.owns(id)) return U.toast('That item is not owned on this device.', 'warn'); s.account.equipped.theme = id; U.commit(); U.applyCosmetic(); U.toast('Theme applied'); };
U.applyCosmetic = () => { const s = A.state, id = s && s.account && s.account.equipped.theme, c = id && E.owns(id) && A.COSMETICS.find(x => x.id === id);
  if (c) document.documentElement.style.setProperty('--blue', c.accent); else document.documentElement.style.removeProperty('--blue'); };

/* ---------- ASCEND AI consent ---------- */
act.aiConsent = (scope, on) => {
  const s = st(); if (!A.AI_SCOPES[scope]) return;
  s.ai.consent[scope] = !!on; s.ai.consentAt = A.iso(); A.save(); U.refresh();
  U.toast(on ? `The AI may now see your ${scope} summary` : `The AI can no longer see your ${scope} summary`);
};
act.aiAsk = async () => {
  const q = U.val('aiQ'); if (!q) return U.toast('Type a question first.', 'warn');
  try { const t = await A.ai.ask(q); U.sheet('ASCEND AI', `<p class="small" style="white-space:pre-wrap">${esc(t)}</p><div class="actions"><button type="button" class="btn primary" onclick="ASC.ui.close()">Close</button></div>`); U.refresh(); }
  catch (e) { U.toast(e && e.message ? e.message : 'The AI could not answer right now.', 'warn'); }
};
