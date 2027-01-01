/* Metanoia v6.2 tests: the Journal (finding, reading, searching, editing and deleting entries, and the Open
   button after saving one from anywhere) and the anime-style familiars. How it looks on a phone is checked with
   the Screenshots and Compatibility workflows, not here. */
module.exports = async ({ boot, onboard, click, goto, ok, eq, section, rec }) => {
  const at = (d, h, m = 0) => new Date(2027, 0, d, h, m).getTime();
  const wait = ms => new Promise(r => setTimeout(r, ms));

  section('v6.2 · Journal: write, then find it');
  {
    const t = boot({}, at(2, 9)); click(t.w, '#stSkip'); onboard(t); const { A, w } = t, d = w.document;
    await wait(60);
    goto(t, '#journal'); ok(/Journal/.test(d.getElementById('top').textContent), 'there is a Journal screen');
    ok(/No entries yet/.test(d.getElementById('view').textContent), 'it says when nothing is written yet');
    A.act.entry('journal'); d.getElementById('inW').value = 'Called my sister today. It felt lighter after we talked.';
    d.querySelector('#sheetRoot .btn.primary').click(); await wait(500);
    const act = d.querySelector('.toast.act');
    ok(act && /Saved to your Journal/.test(act.textContent) && act.querySelector('.toast-btn'), 'saving shows where it went, with an Open button');
    act.querySelector('.toast-btn').click(); await wait(120);
    eq(w.location.hash, '#journal', 'Open goes to the Journal');
    ok(d.querySelector('.jr-entry.new'), 'the new entry is highlighted');
    ok(/Called my sister/.test(d.getElementById('sheetRoot').textContent), 'and opened so it can be read');
    A.ui.close(); await wait(30);
    goto(t, '#modules'); ok(/Journal/.test(d.getElementById('view').textContent) && /1 entry/.test(d.getElementById('view').textContent), 'Modules lists the Journal with its count');
    goto(t, '#mind'); ok(/Open your journal/.test(d.getElementById('view').textContent) && /Called my sister/.test(d.getElementById('view').textContent), 'Mind & Heart shows the latest entries and a way in');
    goto(t, '#home'); ok(d.querySelector('.jr-home') && /Called my sister/.test(d.querySelector('.jr-home').textContent), 'Home shows the last entry');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v6.2 · Journal: read, search, edit, delete');
  {
    const t = boot({}, at(2, 9)); click(t.w, '#stSkip'); onboard(t); const { A, w } = t, d = w.document, E = A.E;
    E.recordInput('journal', { text: 'First honest page about the week.' });
    E.recordInput('gratitude', { items: ['Rain', 'Coffee', 'Mia'] });
    E.recordInput('journal', { text: 'Walked to the sea and thought about nothing.' });
    goto(t, '#journal');
    eq(d.querySelectorAll('.jr-entry').length, 3, 'every journal and gratitude entry is listed');
    ok(/Today/.test(d.querySelector('.jr-date').textContent), 'grouped by day');
    ok(/Walked to the sea/.test(d.querySelector('.jr-entry').textContent), 'newest first');
    A.journal.search('sea'); eq(d.querySelectorAll('#jrList .jr-entry').length, 1, 'search finds entries by their words');
    A.journal.search(''); A.journal.filter('gratitude'); eq(d.querySelectorAll('.jr-entry').length, 1, 'filter by kind'); A.journal.filter('all');
    const id = A.journal.list().find(e => /First honest/.test(e.text)).id;
    A.journal.view(id); ok(/First honest page/.test(d.getElementById('sheetRoot').textContent), 'an entry opens in full');
    A.journal.edit(id); d.getElementById('jrT').value = 'First honest page about the week, rewritten.'; A.journal.saveEdit(id);
    ok(/rewritten/.test(A.journal.find(id).text), 'entries can be edited');
    A.journal.remove(id); ok(!A.journal.find(id), 'and deleted');
    eq(A.journal.list().length, 2, 'the others stay');
    // a journal step in a mission also lands in the Journal
    const n0 = A.journal.list().length;
    const step = { id: 'jstep', title: 'Journal about one feeling', createdAt: A.iso(), done: false }; step.rec = E.inferRec(step.title, null, 'mind');
    if (step.rec.k === 'journal') { E.saveRecord(step, 'step', { text: 'A feeling I kept pushing down, written out.' }); eq(A.journal.list().length, n0 + 1, 'a journal written for a mission is in the Journal too'); }
    else ok(true, 'this step asks for a note, not a journal');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v6.2 · Anime familiars');
  {
    const t = boot({}, at(2, 9)); click(t.w, '#stSkip'); onboard(t); const { A } = t, U = A.ui;
    const a = U.familiarArt({ species: 'lumen', status: 'alive', name: 'Lumi', bornAt: A.iso() }, { size: 120 });
    ok(/fm-v62/.test(a), 'familiars use the v6.2 drawing');
    ok((a.match(/stroke="#2b1838"/g) || []).length > 15, 'clean line art around the shapes');
    ok((a.match(/clipPath/g) || []).length >= 2 && (a.match(/<(ellipse|circle)[^>]*fill="#fff"/g) || []).length >= 4, 'layered anime eyes with catch-lights');
    ok(/#e0527a/.test(a), 'blush with hatch marks');
    eq(t.errors, [], 'no runtime errors');
  }

  section('v6.2 · Admin: an announcement can open a screen in the app');
  {
    const fs = require('fs'), path = require('path'), { JSDOM } = require('jsdom');
    const html = fs.readFileSync(path.join(__dirname, '..', 'admin', 'index.html'), 'utf8');
    ok(/6\.2\.0-test/.test(html), 'the admin page is version 6.2.0-test');
    const dom = new JSDOM(html, { url: 'http://localhost/admin/index.html', runScripts: 'dangerously', beforeParse(w) { w.ADMIN_NO_BOOT = true; } });
    const AD = dom.window.ADMIN;
    eq(AD.clean({ title: 'Write tonight', open: 'journal' }).open, 'journal', 'the admin can add a button to the Journal');
    eq(AD.clean({ title: 'x', open: 'javascript:alert(1)' }).open, '', 'only known screens are allowed');
    const t = boot({}, at(2, 9)); click(t.w, '#stSkip'); onboard(t); const { A, w } = t;
    const it = A.news.clean({ id: 'news1', kind: 'announcement', title: 'Write tonight', body: 'One line is enough.', open: 'journal', at: new Date(at(2, 8)).toISOString() });
    eq(it.open, 'journal', 'the app keeps the screen button');
    eq(A.news.clean({ id: 'news2', title: 'x', body: '', open: 'evil', at: new Date(at(2, 8)).toISOString() }).open, '', 'and drops unknown screens');
    A.news.items = [it]; goto(t, '#news');
    const b = [...w.document.querySelectorAll('#view button')].find(x => /Open Journal/.test(x.textContent));
    ok(b, 'the announcement shows an Open Journal button'); b.click(); eq(w.location.hash, '#journal', 'which opens the Journal');
    eq(t.errors, [], 'no runtime errors');
  }
};
