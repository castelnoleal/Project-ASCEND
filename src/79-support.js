/* ===== MODULE: support (Metanoia v6) =====
   The opening story is heavy on purpose. If it sounds like a player's own life, help is one tap away, quietly:
   a line on the title screen, a Support entry in Settings and on the last onboarding step. Numbers checked Dec 2026. */
(() => {
U.titles.support = 'Support';
V.support = () => `<div class="stack"><section class="card"><h2 class="sup-h">You don’t have to carry it alone</h2>
  <p>Metanoia is a game, and its story is about the weight some of us carry. If that weight is real for you right now, please talk to someone. Reaching out is not weakness. It is the first move of the fight back.</p></section>
  <section class="card"><div class="eyebrow">Philippines · NCMH Crisis Hotline · free, 24/7</div>
  <div class="list"><a class="item tap sup-call" href="tel:1553"><div class="grow"><div class="t">1553</div><div class="s">From a landline or mobile</div></div>${I('chev', 18)}</a>
  <a class="item tap sup-call" href="tel:09190571553"><div class="grow"><div class="t">0919 057 1553</div><div class="s">Smart / TNT</div></div>${I('chev', 18)}</a>
  <a class="item tap sup-call" href="tel:09178998727"><div class="grow"><div class="t">0917 899 8727</div><div class="s">Globe / TM</div></div>${I('chev', 18)}</a></div>
  <p class="small muted">In immediate danger, call <a href="tel:911">911</a>.</p></section>
  <section class="card"><div class="eyebrow">Anywhere else</div><p class="small">Find a free helpline in your country at <a href="https://findahelpline.com" target="_blank" rel="noopener">findahelpline.com</a>.</p></section>
  ${U.verseHtml ? U.verseHtml('Asking for help is how the light gets in.') : ''}</div>`;
const settings0 = V.settings;
V.settings = (...a) => settings0(...a).replace(/<\/div>\s*$/, `<section class="card sup-entry"><div class="list"><div class="item tap" onclick="ASC.ui.go('support')"><div class="ico-box">${I('heart')}</div><div class="grow"><div class="t">Support</div><div class="s">If the heaviness feels real, talk to someone</div></div>${I('chev', 18)}</div></div></section></div>`);
if (A.story) { const mk = A.story.markup; A.story.markup = (...a) => mk(...a).replace('<div class="st-sub">every ending is a door</div>', '<div class="st-sub">every ending is a door</div><div class="st-care">This story touches on despair. Support is in Settings.</div>'); }
})();
