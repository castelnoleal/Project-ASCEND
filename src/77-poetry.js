/* ===== MODULE: poetry (Metanoia v6) =====
   Short original verses that run through the game: a verse of the day on Home, a line under every reward, failure,
   level and Sin scene, a line on each record sheet and in empty screens. Every line was written for Metanoia.
   Also: records are sealed by pressing and holding (a tap with a keyboard still works), and each record can carry
   how the player feels afterwards. */
(() => {
const st = () => A.state;
A.VERSES = {
  dawn: [
    'Every ending is a door.', 'The night is long, but it is not forever.', 'You do not have to be fearless. You only have to begin.',
    'Small steps still leave footprints.', 'A heart that turns around is not lost. It is finding its way.',
    'Some days, rising is the whole victory.', 'The sky does not apologise for the storm. It simply clears.',
    'What you water, grows. Even you.', 'Begin again. Begin as many times as it takes.', 'The light you are looking for has your name on it.',
    'Not all at once. Just today.', 'You are allowed to be a work in progress and a masterpiece at the same time.',
    'Ash is only the soil a phoenix grows in.', 'Hold on. Mornings were made for people like you.', 'Every time you got back up is a quiet medal.',
    'You survived every day you thought you could not. Count them.', 'Slow is still forward.'
  ],
  finance: ['Every coin you keep is a promise to your future self.', 'Small savings are quiet seeds; one day they are shade.',
    'Know where the money goes, and it stops leading you.', 'Debt is a heavy cloak. Take it off one thread at a time.', 'Wealth begins as attention.'],
  health: ['Your body has carried you through every bad day. Carry it well today.', 'Water, rest, a short walk: small rituals, big mercy.',
    'Strength is built in the quiet hours nobody sees.', 'Breathe in what you need. Breathe out what you do not.', 'Move a little, and the heaviness moves too.'],
  mind: ['Feelings are weather, not the whole sky.', 'Write it down. A named weight is lighter.', 'Be gentle with the person in the mirror. They are trying.',
    'Gratitude is a lamp you can carry into any room.', 'The storm inside you is real. So is the calm after it.'],
  learning: ['Every page is a step out of the dark.', 'Confusion is the door. Keep knocking.', 'A mind that grows cannot stay small for long.',
    'Ten quiet minutes a day can move a mountain in a year.', 'You were not born knowing. You were born able to learn.'],
  social: ['Reach out. Somebody has been hoping you would.', 'A single message can pull two people out of the cold.',
    'You are someone\u2019s reason to smile. Let them see you.', 'Love is a verb. Do one small thing with it today.'],
  productivity: ['Finish one small thing, and the rest gets lighter.', 'Discipline is remembering what you want most.',
    'The task you fear most is often the door you need.', 'Done is a quiet kind of brave.'],
  victory: ['Another shadow falls. Another piece of you returns.', 'This is what fighting back looks like.', 'Proof, written in your own hand.',
    'The person you were would be proud of you today.', 'One more ember, and the fire grows.', 'You kept a promise to yourself.',
    'Look at you, rising.', 'The voices were wrong about you.'],
  fail: ['Falling is not the end of the story. Staying down would be, and you will not.', 'Even the moon has nights it cannot be seen.',
    'A missed day is a comma, not a full stop.', 'Rest if you must, but do not let the grey keep you.', 'The fire went low. It did not go out.'],
  level: ['You are not who you were yesterday.', 'Higher now. The view changes when you climb.', 'Growth is quiet, until it is not.'],
  sin: ['Name the shadow, and it loses half its voice.', 'What you feed grows. Starve the Sin.', 'Every mission is a blade in the dark.'],
  empty: ['Blank pages are only waiting for you.', 'Nothing here yet. Everything is still possible.', 'Quiet, for now. Begin when you are ready.'],
  record: ['Write it down. Let it be real.', 'A record is a footprint. Leave one.', 'What you measure, you can change.', 'Honest words are the first step back.']
};
const CAT_MAP = { finance: 'finance', health: 'health', fitness: 'health', mind: 'mind', relationships: 'social', social: 'social', learning: 'learning', career: 'productivity', productivity: 'productivity' };
// Picks a verse. With a seed the same verse comes back (for the day's verse); without one it rotates.
let rot = 0;
U.verse = (cat = 'dawn', seed) => { const list = A.VERSES[CAT_MAP[cat] || cat] || A.VERSES.dawn; const i = seed == null ? (rot++ + Math.floor(Math.random() * list.length)) : Math.abs(seed); return list[i % list.length]; };
U.verseOfDay = () => { const d = A.today(); let h = 0; for (const c of d) h = (h * 31 + c.charCodeAt(0)) | 0; return U.verse('dawn', h); };
U.verseHtml = (text, cls = '') => `<blockquote class="mt-verse ${cls}"><span>${esc(text)}</span></blockquote>`;

/* ---------- scenes carry a verse ---------- */
const VERSE_FOR = { complete: 'victory', fail: 'fail', level: 'level', ach: 'victory', foe: 'sin' };
const push0 = FX.push;
FX.push = (kind, data) => { if (VERSE_FOR[kind] && data && typeof data === 'object' && !data.quote) data = Object.assign({}, data, { quote: U.verse(VERSE_FOR[kind]) }); return push0(kind, data); };
['fail', 'level', 'ach', 'foe'].forEach(k => { const sc = FX.scenes[k]; if (!sc) return; const h = sc.html;
  sc.html = d => { const out = h(d); if (!d || !d.quote || /mt-verse/.test(out)) return out; const v = `<blockquote class="mt-verse sc-verse"><span>${esc(d.quote)}</span></blockquote>`;
    const at = out.lastIndexOf('<button'); return at > 0 ? out.slice(0, at) + v + out.slice(at) : out.replace(/<\/div>\s*$/, v + '</div>'); }; });

/* ---------- Home: the verse of the day ---------- */
const home0 = V.home;
V.home = (...a) => { const out = home0(...a); const v = `<section class="mt-daily" aria-label="Verse of the day">${U.logo ? U.logo(26, 'mt-daily-ico') : ''}<div><span class="mt-daily-k">Today</span><p>${esc(U.verseOfDay())}</p></div></section>`;
  const at = out.indexOf('</section>'); return at > 0 ? out.slice(0, at + 10) + v + out.slice(at + 10) : v + out; };
/* ---------- empty screens get a line too ---------- */
const empty0 = U.empty;
U.empty = text => empty0(text).replace(/<\/div>$/, `<span class="mt-empty-v">${esc(U.verse('empty'))}</span></div>`);

/* ---------- record sheets: a verse, how it feels, and press-and-hold to seal ---------- */
const recSheet0 = A.act.recSheet;
A.act.recSheet = (type, id, subId = '') => {
  recSheet0(type, id, subId);
  const root = $('sheetRoot'), btn = root && root.querySelector('#rcSave'); if (!btn) return;
  const head = root.querySelector('.rec-for'); if (head && !root.querySelector('.mt-verse')) head.insertAdjacentHTML('afterend', U.verseHtml(U.verse('record'), 'rec-verse'));
  const actions = btn.closest('.actions');
  if (actions && !root.querySelector('.feel')) actions.insertAdjacentHTML('beforebegin', `<div class="field"><label>How does it feel now? (optional)</label><div class="feel" role="radiogroup">${[['heavier', 'Heavier'], ['same', 'The same'], ['lighter', 'Lighter']].map(([v, l]) => `<button type="button" class="feel-o" role="radio" aria-checked="false" data-v="${v}" onclick="ASC.act.feel(this)">${l}</button>`).join('')}</div></div>`);
  btn.classList.add('seal'); btn.innerHTML = `<span class="seal-fill"></span><span class="seal-t">${esc(btn.textContent)}</span><span class="seal-h">Hold to seal</span>`;
  btn.setAttribute('aria-label', btn.textContent.replace('Hold to seal', '').trim() + '. Press and hold to seal.');
  A.act.holdify(btn);
};
A.act.feel = b => { b.parentNode.querySelectorAll('.feel-o').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b ? 'true' : 'false'); }); SND.play && SND.play('tap'); };
// Press and hold to confirm. A pointer tap that lets go early only hints; a click with no pointer (keyboard, assistive tech) still works.
A.act.HOLD_MS = 650;
A.act.holdify = btn => {
  const fn = btn.onclick; btn.onclick = null; let timer = null, down = false, ptr = false, done = false;
  const fire = () => { if (done) return; done = true; if (fn) fn.call(btn, new Event('click')); setTimeout(() => { done = false; }, 400); };
  const stop = hint => { clearTimeout(timer); timer = null; down = false; btn.classList.remove('holding'); if (hint) { btn.classList.add('hint'); setTimeout(() => btn.classList.remove('hint'), 900); } };
  btn.addEventListener('pointerdown', e => { if (e.button > 0) return; ptr = true; down = true; btn.classList.add('holding'); FX.buzz(8);
    timer = setTimeout(() => { timer = null; down = false; btn.classList.remove('holding'); btn.classList.add('sealed'); FX.buzz([12, 30, 24]); fire(); }, A.act.HOLD_MS); });
  btn.addEventListener('pointerup', () => { if (down) stop(true); });
  ['pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, () => { if (down) stop(false); }));
  btn.addEventListener('keydown', () => { ptr = false; });
  btn.addEventListener('contextmenu', e => e.preventDefault());
  // A click that follows a pointer press is handled by the hold above; any other click (keyboard, screen reader, scripts) saves at once.
  btn.addEventListener('click', e => { if (ptr) { ptr = false; return; } fire(); });
};
const recSave0 = A.act.recSave;
A.act.recSave = (type, id, subId = '') => {
  const root = $('sheetRoot'), f = root && root.querySelector('.feel-o.on'), feel = f ? f.dataset.v : '';
  const before = (st().records || []).length; const out = recSave0(type, id, subId);
  const rs = st().records || []; if (feel && rs.length > before) { rs[rs.length - 1].feel = feel; A.save(); }
  return out;
};
})();
