/* ===== MODULE: actions v5 — familiar, online play, co-op, the board, click sounds ===== */
(() => {
const act = A.act, S = () => A.state;
const net = () => A.net;

/* ---------- settings ---------- */
const saveSettingsV4 = act.saveSettings;
act.saveSettings = () => { if ($('setClick')) S().settings.clickSound = $('setClick').checked; saveSettingsV4(); };

/* ---------- familiar ---------- */
act.famPick = k => { if (!A.FAMILIAR.species[k]) return; U._famPick = k; U.refresh(); };
act.famAdopt = () => {
  const k = U._famPick || 'lumen', name = U.val('famName') || A.FAMILIAR.species[k].name;
  const f = E.adoptFamiliar(k, name); if (!f) return U.toast('A familiar can be adopted from LV ' + A.FAMILIAR.unlockLevel + '.', 'warn');
  U._famPick = null; U.commit(); if (A.sound) A.sound.play('famUp');
  U.toast(`${f.name}'s egg is yours. It hatches after ${A.FAMILIAR.hatchDays} days of real progress.`, 'gold', 'FAMILIAR');
};
act.famRename = () => {
  const f = E.familiar(); if (!f) return;
  U.sheet('Rename your familiar', `<div class="field"><label for="famNew">Name</label><input id="famNew" maxlength="18" value="${esc(f.name)}" autocomplete="off"></div>
    <div class="actions"><button class="btn" type="button" onclick="ASC.ui.close()">Cancel</button><button class="btn primary" type="button" onclick="ASC.act.famRenameSave()">Save</button></div>`);
};
act.famRenameSave = () => { if (!E.renameFamiliar(U.val('famNew'))) return U.toast('Enter a name.', 'warn'); A.save(); U.close(() => U.refresh()); };
act.famPet = btn => {
  if (!E.petFamiliar()) return; A.save();
  if (btn && FX.burst) { const r = btn.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top, '#ff9db4', 14); }
  if (A.sound) A.sound.play('famUp'); FX.buzz(15); U.refresh();
};

/* ---------- online play ---------- */
const WHY = { notfound: 'No player found with that ID. Check it and try again.', self: 'That is your own ID.', already: 'You are already friends.', invalid: 'Enter an ID like ASC-XXXX-XXXX.', offline: 'You are offline. Try again when connected.' };
act.netOn = () => {
  const o = S().online; o.enabled = true; E.ensurePid(); A.save(); U.refresh();
  if (net()) net().start().then(() => U.refresh());
};
act.netOff = () => {
  if (!U.confirm('Turn off online play? Your friends stay saved on this phone, and nothing more is sent until you turn it back on.')) return;
  const o = S().online; o.enabled = false; if (net()) net().stop(); A.save(); U.refresh();
};
act.netRetry = () => { if (net()) net().start().then(() => U.refresh()); };
// Game owner only: saves the game's key for the ASCEND-Online repository. Anyone else's key cannot write there, so the screen is harmless to others.
act.ownerSetup = () => {
  const c = net() ? net().config() : A.ONLINE.github, name = c.dataRepo.split('/')[1];
  U.sheet('Game owner setup', `<ol class="small muted" style="margin:0 0 0 18px;padding:0;display:grid;gap:6px">
    <li>On GitHub, create a <b>public</b> repository named <b>${esc(name)}</b>, with a README.</li>
    <li><a href="https://github.com/settings/personal-access-tokens/new?name=Metanoia%20online%20play&amp;description=Metanoia%20online%20play&amp;contents=write" target="_blank" rel="noopener">Create a fine-grained key</a>. Under Repository access pick <b>Only select repositories</b> and choose only ${esc(name)}. Under Permissions give <b>Contents: Read and write</b> and nothing else.</li>
    <li>Paste the key here. It starts with github_pat_.</li></ol>
    <div class="field" style="margin-top:10px"><label for="ownKey">Key for ${esc(name)}</label><input id="ownKey" class="mono" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…"></div>
    <button class="btn primary block" type="button" onclick="ASC.act.ownerSave()">Save and open online play</button>
    <p class="tiny dim" style="margin-top:8px">The key is stored scrambled in ${esc(name)}, and every player's app uses it. Anyone who digs into the app could recover it, so it must only reach ${esc(name)}, never your other repositories.</p>`);
};
act.ownerSave = async () => {
  if (!net()) return; const v = U.val('ownKey');
  try { U.toast('Checking the key…'); await net().installKey(v); U.close(); U.toast('Online play is open', 'gold', 'ONLINE'); await net().start(); U.refresh(); }
  catch (e) { U.toast(String((e && e.message) || e), 'warn'); }
};
act.netCheck = () => { if (!net()) return; U.toast('Checking…'); net().pollNow().then(() => U.refresh(), () => U.refresh()); };
act.copyPid = () => {
  const p = S().online.pid || E.ensurePid();
  const done = () => U.toast('ID copied: ' + p);
  try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(p).then(done, () => U.toast('Your ID is ' + p)); } catch (e) {}
  U.toast('Your ID is ' + p);
};
act.addFriend = async () => {
  const v = U.val('addPid'); if (!v) return U.toast('Enter a friend\'s ID.', 'warn');
  if (!E.validPid(E.normPid(v))) return U.toast(WHY.invalid, 'warn');
  try {
    const r = await net().requestFriend(v); A.save();
    if (!r.ok) return U.toast(WHY[r.why] || 'Could not add that player.', 'warn');
    U.toast(r.profile ? `Request sent to ${r.profile.name}` : 'You are now friends', 'gold', 'ALLIES'); if (A.sound) A.sound.play('rally'); U.refresh();
  } catch (e) { U.toast(WHY[e && e.message] || 'Could not reach the online service.', 'warn'); }
};
act.acceptFriend = uid => { const r = net().accept(uid); A.save(); if (r.ok) { U.toast('Friend added', 'gold', 'ALLIES'); if (A.sound) A.sound.play('coop'); } U.refresh(); };
act.declineFriend = uid => { net().decline(uid); U.refresh(); };
act.friendMenu = uid => {
  const f = E.friend(uid); if (!f) return;
  U.sheet(f.name, `<p class="small muted" style="margin-bottom:12px">LV ${esc(f.level || 1)} · ${esc(f.pid || '')} · friends since ${esc(A.fmtDay(String(f.since).slice(0, 10)))}</p>
    <div class="menu-list"><button type="button" onclick="ASC.act.unfriend('${esc(uid)}')">${I('trash', 18)} Remove friend</button></div>`);
};
act.unfriend = uid => { if (!U.confirm('Remove this friend? Open co-op missions with them stay until they expire.')) return; net().unfriend(uid); A.save(); U.close(() => U.refresh()); };
act.rally = uid => {
  const r = net().rally(uid); A.save();
  if (!r.ok) return U.toast('You already rallied them today.', 'warn');
  if (A.sound) A.sound.play('rally'); U.toast('Rally sent. Their next mission against a Sin hits harder.', 'gold', 'RALLY'); U.refresh();
};
act.coopPick = uid => {
  const f = E.friend(uid); if (!f) return;
  U.sheet('Co-op with ' + f.name, `<p class="small muted" style="margin-bottom:10px">You both get the mission. When you both finish within ${A.ONLINE.coopHours} hours, you each earn the bonus.</p>
    <div class="menu-list">${A.COOP.map((c, i) => `<button type="button" onclick="ASC.act.coopStart('${esc(uid)}',${i})"><span class="grow">${esc(c[0])}</span><span class="exp">+${c[3]}</span></button>`).join('')}</div>`);
};
act.coopStart = (uid, i) => {
  const r = net().coop(uid, i); A.save();
  if (!r.ok) return U.toast(`You can have ${A.ONLINE.coopOpen} co-op missions open at once.`, 'warn');
  if (A.sound) A.sound.play('coop'); U.close(() => U.refresh()); U.toast('Co-op mission started. It is in your missions now.', 'gold', 'CO-OP');
};
act.boardToggle = on => { S().online.board = !!on; A.save(); if (net()) net().publish(); U.toast(on ? 'You will appear on the weekly board.' : 'You are off the weekly board.'); };
act.boardLoad = async scope => {
  const n = net(); if (!n || !n.online()) return U.refresh();
  n._loading = true;
  try { await n.leaderboard(scope); n.boardScope = scope; } catch (e) { U.toast('Could not load the board.', 'warn'); }
  n._loading = false; if (U.current.name === 'board') U.refresh();
};
})();
