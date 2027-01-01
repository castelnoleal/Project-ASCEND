/* ===== MODULE: journal (Metanoia v6.2) =====
   Journal and gratitude entries used to vanish into the Mind screen's short "Recent" list. Now they have a home:
   a Journal screen (Modules, Mind, Home and the + menu all lead to it) with search, filters and entries grouped
   by day; a page for each entry to read, edit or delete it; and after saving any entry, from anywhere, a notice
   with an Open button that goes straight to it. */
(() => {
const st = () => A.state;
U.titles.journal = 'Journal';
const entries = () => (st().mind.entries || []).map((e, i) => [e, i]).filter(([e]) => e.kind === 'journal' || e.kind === 'gratitude').sort((a, b) => String(b[0].at || b[0].date).localeCompare(String(a[0].at || a[0].date)) || b[1] - a[1]).map(x => x[0]);
const textOf = e => e.kind === 'gratitude' ? (e.items || []).join(' · ') : (e.text || '');
const dayName = d => { const t = A.today(); if (d === t) return 'Today'; if (d === A.addDays(t, -1)) return 'Yesterday';
  try { return new Date(d + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: d.slice(0, 4) === t.slice(0, 4) ? undefined : 'numeric' }); } catch (e) { return d; } };
const timeOf = e => { try { return new Date(e.at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }); } catch (x) { return ''; } };
const moodOn = d => { const m = (st().mind.moods || []).filter(x => x.date === d).pop(); return m ? E.MOODS[m.mood - 1] : ''; };
const J = A.journal = { q: '', kind: 'all', open: '' };
J.list = () => entries();

V.journal = () => {
  const all = entries(), q = J.q.trim().toLowerCase();
  const shown = all.filter(e => (J.kind === 'all' || e.kind === J.kind) && (!q || textOf(e).toLowerCase().indexOf(q) >= 0));
  const days = []; shown.forEach(e => { const last = days[days.length - 1]; if (last && last.d === e.date) last.list.push(e); else days.push({ d: e.date, list: [e] }); });
  let streak = null; try { streak = (E.stats('journal') || []).find(x => /streak/i.test(x[0])) || null; } catch (e) {}
  return `<div class="stack jr">
  <section class="card jr-head"><div class="jr-top"><div><div class="eyebrow">Your journal</div><div class="jr-count"><b>${all.length}</b> ${all.length === 1 ? 'entry' : 'entries'}${streak ? ` · ${esc(streak[1])} ${esc(streak[0].toLowerCase())}` : ''}</div></div>
    <button class="btn primary sm" type="button" onclick="ASC.act.entry('journal')">${I('pen', 16)} Write</button></div>
    <input class="jr-search" id="jrQ" type="search" placeholder="Search your entries" value="${esc(J.q)}" oninput="ASC.journal.search(this.value)" aria-label="Search your journal">
    <div class="jr-chips" role="tablist">${[['all', 'All'], ['journal', 'Journal'], ['gratitude', 'Gratitude']].map(([k, l]) => `<button type="button" role="tab" aria-selected="${J.kind === k}" class="${J.kind === k ? 'on' : ''}" onclick="ASC.journal.filter('${k}')">${l}</button>`).join('')}</div></section>
  ${U.verseHtml ? U.verseHtml('Write it down. A named weight is lighter.') : ''}
  <div id="jrList">${days.length ? days.map(g => `<div class="jr-day"><div class="jr-date">${esc(dayName(g.d))}${moodOn(g.d) ? `<span>felt ${esc(moodOn(g.d).toLowerCase())}</span>` : ''}</div>
    ${g.list.map(e => `<button type="button" class="jr-entry ${J.open === e.id ? 'new' : ''}" id="je-${e.id}" onclick="ASC.journal.view('${e.id}')">
      <span class="jr-kind">${I(e.kind === 'gratitude' ? 'star' : 'pen', 14)}${e.kind === 'gratitude' ? 'Gratitude' : 'Journal'} · ${esc(timeOf(e))}</span>
      <span class="jr-text">${esc(textOf(e))}</span></button>`).join('')}</div>`).join('')
    : U.empty(all.length ? 'No entries match your search.' : 'No entries yet. Tap Write to begin.')}</div></div>`;
};
J.search = v => { J.q = v; const box = $('jrList'); if (!box) return; const html = V.journal(), m = html.match(/<div id="jrList">([\s\S]*)<\/div><\/div>$/); if (m) box.innerHTML = m[1]; };
J.filter = k => { J.kind = k; U.refresh(); };
J.find = id => (st().mind.entries || []).find(e => e.id === id);
J.view = id => {
  const e = J.find(id); if (!e) return U.toast('That entry is no longer here.', 'warn');
  const body = e.kind === 'gratitude' ? `<ol class="jr-grat">${(e.items || []).map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : `<div class="jr-full">${esc(e.text).replace(/\n/g, '<br>')}</div>`;
  U.sheet(e.kind === 'gratitude' ? 'Gratitude' : 'Journal entry', `<p class="jr-when">${esc(dayName(e.date))} · ${esc(timeOf(e))}${moodOn(e.date) ? ` · felt ${esc(moodOn(e.date).toLowerCase())}` : ''}</p>${body}
    <div class="actions"><button type="button" class="btn ghost" onclick="ASC.journal.remove('${e.id}')">${I('trash', 16)} Delete</button>${e.kind === 'journal' ? `<button type="button" class="btn" onclick="ASC.journal.edit('${e.id}')">${I('pen', 16)} Edit</button>` : ''}<button type="button" class="btn primary" onclick="ASC.ui.close()">Done</button></div>`);
};
J.edit = id => { const e = J.find(id); if (!e) return;
  U.sheet('Edit entry', `<p class="jr-when">${esc(dayName(e.date))} · ${esc(timeOf(e))}</p><div class="field"><label for="jrT">Your entry</label><textarea id="jrT" maxlength="4000" style="min-height:180px">${esc(e.text)}</textarea></div>
    <div class="actions"><button type="button" class="btn ghost" onclick="ASC.journal.view('${e.id}')">Cancel</button><button type="button" class="btn primary" onclick="ASC.journal.saveEdit('${e.id}')">Save</button></div>`); };
J.saveEdit = id => { const e = J.find(id), v = U.val('jrT'); if (!e) return; if (v.length < 3) return U.toast('Write at least a few words.', 'warn');
  e.text = v.slice(0, 4000); e.editedAt = A.iso(); A.save(); J.view(id); U.refresh(); U.toast('Entry updated', '', 'JOURNAL'); };
J.remove = id => { if (!confirm('Delete this entry? This cannot be undone.')) return; const s = st(); s.mind.entries = s.mind.entries.filter(e => e.id !== id); A.save(); U.close(); U.refresh(); U.toast('Entry deleted', '', 'JOURNAL'); };
// Go to the journal and open an entry, with it highlighted in the list.
J.open = '';
J.show = id => { J.open = id || ''; J.q = ''; J.kind = 'all'; if (document.querySelector('.sheet')) { $('sheetRoot').innerHTML = ''; } U.go('journal'); setTimeout(() => { const el = document.getElementById('je-' + id); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center' }); if (id) J.view(id); }, 60); setTimeout(() => { J.open = ''; }, 4000); };

/* ---------- after saving an entry, say where it went ---------- */
// A notice with a button. Stays a little longer than a plain one.
U.toastAction = (msg, label, fn, tag = 'JOURNAL') => {
  const el = document.createElement('div'); el.className = 'toast act';
  el.innerHTML = `<span class="k">${esc(tag)}</span><span class="grow">${esc(msg)}</span><button type="button" class="toast-btn">${esc(label)}</button>`;
  el.querySelector('button').onclick = () => { el.remove(); fn(); };
  const root = $('toasts'); if (!root) return; root.appendChild(el); while (root.children.length > 3) root.firstChild.remove(); setTimeout(() => el.remove(), 6000);
};
const rec0 = E.recordInput;
E.recordInput = (type, d) => { const r = rec0(type, d); if (r && r.ok && (type === 'journal' || type === 'gratitude')) { const l = st().mind.entries; J.lastSaved = l[l.length - 1] && l[l.length - 1].id; } return r; };
const announce = () => { const id = J.lastSaved; if (!id) return; J.lastSaved = ''; const e = J.find(id);
  setTimeout(() => U.toastAction(`Saved to your Journal${e && e.kind === 'gratitude' ? ' (gratitude)' : ''}.`, 'Open', () => J.show(id)), 350); };
['saveInput', 'recSave', 'finishChallenge'].forEach(k => { const f = A.act[k]; if (typeof f !== 'function') return; A.act[k] = function () { const out = f.apply(this, arguments); announce(); return out; }; });

/* ---------- ways in ---------- */
const lastLine = () => { const e = entries()[0]; return e ? `${dayName(e.date)}: ${textOf(e).slice(0, 60)}${textOf(e).length > 60 ? '…' : ''}` : 'Nothing written yet'; };
const row = () => `<div class="item tap" onclick="ASC.ui.go('journal')"><div class="ico-box">${I('pen')}</div><div class="grow"><div class="t" style="font-weight:600">Journal</div><div class="s">${entries().length} ${entries().length === 1 ? 'entry' : 'entries'} · ${esc(lastLine())}</div></div>${I('chev', 18)}</div>`;
const mods0 = V.modules;
V.modules = (...a) => { const out = mods0(...a), at = out.indexOf('<div class="list">'); return at < 0 ? out : out.slice(0, at + 18) + row() + out.slice(at + 18); };
const mind0 = V.mind;
V.mind = (...a) => mind0(...a).replace(/<section class="card"><div class="card-head"><h2>Recent<\/h2><\/div>[\s\S]*?<\/section>/, () => {
  const l = entries().slice(0, 3);
  return `<section class="card"><div class="card-head"><h2>Journal</h2><button class="link" type="button" onclick="ASC.ui.go('journal')">See all ${entries().length}</button></div>
    ${l.length ? `<div class="list">${l.map(e => `<div class="item tap" onclick="ASC.journal.show('${e.id}')"><div class="ico-box sm">${I(e.kind === 'gratitude' ? 'star' : 'pen', 16)}</div><div class="grow"><div class="t">${esc(textOf(e))}</div><div class="s">${esc(dayName(e.date))} · ${esc(timeOf(e))}</div></div></div>`).join('')}</div>` : U.empty('Your entries will appear here.')}
    <button class="btn block" type="button" onclick="ASC.ui.go('journal')">${I('book', 16)} Open your journal</button></section>`; });
const home0 = V.home;
V.home = (...a) => { const out = home0(...a), e = entries()[0]; if (!e) return out;
  const card = `<button type="button" class="jr-home" onclick="ASC.journal.show('${e.id}')">${I('pen', 16)}<span class="grow"><b>Last journal entry · ${esc(dayName(e.date))}</b><span>${esc(textOf(e))}</span></span>${I('chev', 16)}</button>`;
  const at = out.indexOf('</section>', out.indexOf('mt-daily')); return at > 0 ? out.slice(0, at + 10) + card + out.slice(at + 10) : out + card; };
})();
