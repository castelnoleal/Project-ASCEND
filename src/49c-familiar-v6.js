/* ===== MODULE: familiars v6.2 — anime chibi familiars =====
   Drawn like anime mascots: clean dark line art around every shape, flat colour with one cel-shadow tone and a
   rim of light, a big head with bangs, large layered eyes (lash line, gradient iris, pupil, two catch-lights,
   lower lash), blush with hatch marks, and a tiny mouth. Each mood changes the face. Eggs keep their v5 drawing.
   All SVG drawn for Metanoia. */
(() => {
let n = 0;
const uid = p => p + 'g' + (++n).toString(36);
const LN = '#2b1838', OL = `stroke="${LN}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"`;
// Darken (f < 0) or lighten (f > 0) a #rrggbb colour.
const tint = (hex, f) => { const c = parseInt(hex.slice(1), 16), ch = s => { const v = (c >> s) & 255; return Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f))); }; return '#' + [16, 8, 0].map(s => ('0' + ch(s).toString(16)).slice(-2)).join(''); };

/* ---------- the face ---------- */
const eye = (x, y, side, mood, iris, id, slit) => {
  if (mood === 'thriving') return `<g class="fe"><path d="M${x - 5} ${y + 1.5}Q${x} ${y - 5} ${x + 5} ${y + 1.5}" fill="none" stroke="${LN}" stroke-width="2.4" stroke-linecap="round"/><path d="M${x + side * 5} ${y + 1.5}l${side * 1.6} -1.2" stroke="${LN}" stroke-width="1.6" stroke-linecap="round"/></g>`;
  const low = mood === 'weak' || mood === 'hungry', h = low ? 10.5 : 13, w = 11, top = y - h / 2, s = side;
  const shape = `M${x - w / 2} ${y}C${x - w / 2} ${top - 0.6} ${x + w / 2} ${top - 0.6} ${x + w / 2} ${y}C${x + w / 2} ${y + h / 2 + 0.8} ${x - w / 2} ${y + h / 2 + 0.8} ${x - w / 2} ${y}z`;
  const lid = low ? `<path d="M${x - w / 2 - 1} ${y - 1.4}Q${x} ${y - 3.6} ${x + w / 2 + 1} ${y - 1.4}L${x + w / 2 + 1} ${top - 2}L${x - w / 2 - 1} ${top - 2}z" fill="var(--fm-skin)"/>` : '';
  const lidLine = low ? `M${x - w / 2 - 0.6} ${y - 1.2}Q${x} ${y - 3.4} ${x + w / 2 + 0.6} ${y - 1.2}` : `M${x - w / 2 - 0.8} ${y - 0.6}C${x - w / 2} ${top - 1.4} ${x + w / 2} ${top - 1.6} ${x + w / 2 + 0.8} ${y - 1}`;
  const tear = mood === 'critical' || mood === 'fading' ? `<path class="fm-tear" d="M${x + s * 3.4} ${y + 5.4}q2 3.2 0 4.8q-2-1.6 0-4.8z" fill="#cfeeff" stroke="#6fb8e8" stroke-width=".6"/>` : '';
  return `<g class="fe"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tint(iris, -0.55)}"/><stop offset=".55" stop-color="${iris}"/><stop offset="1" stop-color="${tint(iris, 0.55)}"/></linearGradient><clipPath id="${id}c"><path d="${shape}"/></clipPath></defs>
    <path d="${shape}" fill="#fff"/>
    <g clip-path="url(#${id}c)"><ellipse cx="${x + s * 0.3}" cy="${y + 0.8}" rx="4.6" ry="${h / 2}" fill="url(#${id})" stroke="${tint(iris, -0.6)}" stroke-width=".6"/>
      ${slit ? `<ellipse cx="${x + s * 0.3}" cy="${y + 0.6}" rx="1" ry="3.4" fill="${LN}"/>` : `<ellipse cx="${x + s * 0.3}" cy="${y + 0.8}" rx="2" ry="2.9" fill="${LN}"/>`}
      <path d="M${x - 3} ${y + 3.6}q3 1.6 6.4 0" fill="none" stroke="${tint(iris, 0.75)}" stroke-width=".9" stroke-linecap="round"/>
      <path d="M${x - 5} ${top + 1.6}Q${x} ${top - 0.4} ${x + 5} ${top + 1.6}L${x + 5} ${top + 3}Q${x} ${top + 1.4} ${x - 5} ${top + 3}z" fill="${LN}" opacity=".35"/></g>
    <ellipse cx="${x - s * 1.4}" cy="${y - 1.9}" rx="1.9" ry="2.4" fill="#fff" transform="rotate(${s * -20} ${x - s * 1.4} ${y - 1.9})"/><circle cx="${x + s * 1.6}" cy="${y + 2.4}" r="1" fill="#fff"/>
    <path d="${lidLine}" fill="none" stroke="${LN}" stroke-width="2.3" stroke-linecap="round"/>
    <path d="M${x + s * (w / 2 + 0.4)} ${y - 1.6}l${s * 1.9} -1.6M${x + s * (w / 2 + 0.2)} ${y + 0.4}l${s * 1.6} -0.2" stroke="${LN}" stroke-width="1.3" stroke-linecap="round"/>
    <path d="M${x - 2.4} ${y + h / 2 + 0.9}q2.4 0.8 4.8 0" fill="none" stroke="${LN}" stroke-width=".9" stroke-linecap="round" opacity=".7"/>${lid}${tear}</g>`;
};
const brows = (x, y, mood) => { const d = ['weak', 'hungry', 'critical', 'fading'].indexOf(mood) >= 0 ? 1.4 : -0.6;
  return `<path d="M${x - 14.2} ${y - d}q3 -1.6 5.6 ${d * 0.6}M${x + 14.2} ${y - d}q-3 -1.6 -5.6 ${d * 0.6}" fill="none" stroke="${LN}" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>`; };
const blush = (x, y) => [x - 14, x + 14].map(bx => `<ellipse cx="${bx}" cy="${y}" rx="3.8" ry="1.9" fill="#ff8aa8" opacity=".55"/><path d="M${bx - 2.4} ${y + 0.8}l1.2-1.8M${bx - 0.4} ${y + 0.8}l1.2-1.8M${bx + 1.6} ${y + 0.8}l1.2-1.8" stroke="#e0527a" stroke-width=".6" stroke-linecap="round" opacity=".8"/>`).join('');
const mouth = (x, y, mood, kind) => {
  if (mood === 'thriving') return `<path d="M${x - 3.6} ${y - 0.6}Q${x} ${y + 5} ${x + 3.6} ${y - 0.6}z" fill="#8a2446" stroke="${LN}" stroke-width="1" stroke-linejoin="round"/><path d="M${x - 1.8} ${y + 2}q1.8 1.6 3.6 0" fill="#ff8fa8"/>${kind === 'drake' ? `<path d="M${x + 1.2} ${y - 0.4}l.9 1.8.9-1.8z" fill="#fff"/>` : ''}`;
  if (mood === 'weak' || mood === 'critical' || mood === 'fading') return `<path d="M${x - 2.8} ${y + 1.2}q1.4-1.8 2.8 0t2.8 0" fill="none" stroke="${LN}" stroke-width="1.2" stroke-linecap="round"/>`;
  if (mood === 'hungry') return `<ellipse cx="${x}" cy="${y + 0.8}" rx="1.6" ry="2" fill="#8a2446" stroke="${LN}" stroke-width=".8"/>`;
  if (kind === 'drake') return `<path d="M${x - 2.6} ${y}q2.6 2.4 5.2 0" fill="none" stroke="${LN}" stroke-width="1.2" stroke-linecap="round"/><path d="M${x + 1.2} ${y + 0.6}l.9 1.7.9-1.7z" fill="#fff" stroke="${LN}" stroke-width=".4"/>`;
  return `<path d="M${x - 3.2} ${y - 0.4}q1.6 2 3.2 0q1.6 2 3.2 0" fill="none" stroke="${LN}" stroke-width="1.2" stroke-linecap="round"/>`;
};
const face = (cx, cy, mood, iris, kind) => `${brows(cx, cy - 8.6, mood)}${eye(cx - 10, cy, -1, mood, iris, uid('ei'), kind === 'cat')}${eye(cx + 10, cy, 1, mood, iris, uid('ei'), kind === 'cat')}${blush(cx, cy + 7.6)}
  <path d="M${cx - 1.1} ${cy + 6}h2.2l-1.1 1.2z" fill="${LN}"/>${mouth(cx, cy + 8.4, mood, kind)}`;

/* ---------- bodies ---------- */
// Shared sitting body: pear shape with chest fluff and two front paws.
const body = (c, sh, fluff) => `<path d="M46 86C42 96 44 106 50 107H70C76 106 78 96 74 86C70 80 50 80 46 86z" fill="${c}" ${OL}/>
  <path d="M68 84C73 90 74 100 70 106H66C70 98 69 90 64 84z" fill="${sh}"/>
  ${fluff ? `<path d="M52 85q2.4 4 5 1.6q2.6 4 6 0q2.6 2.4 5-1.6C67 94 53 94 52 85z" fill="#fff" ${OL}/>` : ''}
  <ellipse cx="53" cy="106" rx="5.4" ry="3.6" fill="${c}" ${OL}/><ellipse cx="67" cy="106" rx="5.4" ry="3.6" fill="${c}" ${OL}/>
  <path d="M51.4 106.6v-1.6M54.6 106.6v-1.6M65.4 106.6v-1.6M68.6 106.6v-1.6" stroke="${LN}" stroke-width=".8" stroke-linecap="round"/>`;
// Big round head with cheek fluff, one outlined shape, a shadow under the jaw and a rim of light on top.
const head = (c, sh, cheeks) => `<path d="M60 32C44 32 35 43 35 57${cheeks ? 'L31 60L36 62L32 67L38 67' : ''}C40 76 50 81 60 81C70 81 80 76 82 67${cheeks ? 'L88 67L84 62L89 60L85 57' : ''}C85 43 76 32 60 32z" fill="${c}" ${OL}/>
  <path d="M38 66C43 76 52 80 60 80C68 80 77 76 82 66C76 73 68 76 60 76C52 76 44 73 38 66z" fill="${sh}"/>
  <path d="M44 40C48 36 53 34 58 34" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".55"/>`;
// Anime bangs: three soft locks falling from the crown over the forehead, with a shine on top.
const bangs = (c, sh, hl) => `<path d="M46 40C48 35 53 32.5 58 32.5C56 38 54 44 48 50C50 45 49 42 46 40z" fill="${c}" ${OL}/>
  <path d="M55 33C61 31.5 67 33 70 36C68 42 64 47 58 53C60 46 60 39 55 33z" fill="${c}" ${OL}/>
  <path d="M68 35C73 37 76 41 77 46C74 44 71 44 69 49C70 44 70 39 68 35z" fill="${c}" ${OL}/>
  <path d="M58 53C61 48 64 44 66 39" fill="none" stroke="${sh}" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>
  <path d="M52 36Q56 34 61 34.5" fill="none" stroke="${hl}" stroke-width="1.5" stroke-linecap="round" opacity=".85"/>`;

const SP = {
  lumen: { iris: '#3a9bff', kind: 'fox',
    draw: (s, c, sh, mood, iris) => { const tails = [1, 2, 3, 5][s];
      return `${Array.from({ length: tails }, (_, i) => `<g transform="rotate(${(i - (tails - 1) / 2) * 18} 66 96)"><path class="fm-tail" style="--k:${i}" d="M68 98C88 100 104 86 102 62C100 52 94 46 90 44C92 58 88 70 80 78C76 82 70 86 66 90z" fill="${c}" ${OL}/><path d="M90 44C96 48 101 56 102 64C96 60 92 52 90 44z" fill="#fff" ${OL}/><path d="M80 78C86 72 90 64 91 56" fill="none" stroke="${sh}" stroke-width="3" stroke-linecap="round" opacity=".7"/><path class="fm-star" style="--k:${i}" d="M96 40l1.2 2.6 2.6 1.2-2.6 1.2-1.2 2.6-1.2-2.6-2.6-1.2 2.6-1.2z" fill="#fff"/></g>`).join('')}
      ${body(c, sh, true)}
      <path d="M41 50L34 20L54 38z" fill="${c}" ${OL}/><path d="M41 45L37 26L50 38z" fill="#ffc6d6"/><path d="M79 50L86 20L66 38z" fill="${c}" ${OL}/><path d="M79 45L83 26L70 38z" fill="#ffc6d6"/>
      ${head(c, sh, true)}${bangs(c, sh, '#fff')}<path d="M60 39l1 2.3 2.3 1-2.3 1-1 2.3-1-2.3-2.3-1 2.3-1z" fill="#fff" stroke="${LN}" stroke-width=".5"/>
      ${s >= 2 ? `<path d="M50 80Q60 86 70 80" fill="none" stroke="#f0c674" stroke-width="2" stroke-linecap="round"/><path d="M60 84l2 3-2 3-2-3z" fill="#fff4cc" ${OL}/>` : ''}
      ${face(60, 63, mood, iris, 'fox')}`; } },
  aerin: { iris: '#8a6cff', kind: 'drake',
    draw: (s, c, sh, mood, iris) => { const sp = [6, 14, 22, 30][s];
      const wing = d => `<path class="fm-wing${d > 0 ? ' r' : ''}" d="M${60 + d * 10} 86C${60 + d * (20 + sp)} ${70 - sp * 0.6} ${60 + d * (30 + sp)} ${74 - sp * 0.4} ${60 + d * (30 + sp * 0.9)} 88C${60 + d * (26 + sp * 0.6)} 84 ${60 + d * (22 + sp * 0.4)} 92 ${60 + d * 16} 90z" fill="${sh}" ${OL}/><path d="M${60 + d * 12} 86L${60 + d * (26 + sp * 0.8)} ${76 - sp * 0.4}M${60 + d * 14} 88L${60 + d * (28 + sp * 0.8)} 86" stroke="${LN}" stroke-width="1" stroke-linecap="round" opacity=".6"/>`;
      return `${wing(-1)}${wing(1)}
      <path class="fm-tail" d="M72 100C86 104 96 100 100 90" fill="none" stroke="${LN}" stroke-width="7.4" stroke-linecap="round"/><path class="fm-tail" d="M72 100C86 104 96 100 100 90" fill="none" stroke="${c}" stroke-width="4.6" stroke-linecap="round"/><path d="M100 90l-3-7 9 1z" fill="#eef0ff" ${OL}/>
      ${body(c, sh, false)}<path d="M54 88h12M53 93h14M54 98h12" stroke="${tint(c, 0.5)}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M44 44C38 38 36 30 39 24C41 31 46 36 51 38z" fill="#fff4dc" ${OL}/><path d="M76 44C82 38 84 30 81 24C79 31 74 36 69 38z" fill="#fff4dc" ${OL}/>
      ${head(c, sh, false)}
      <path d="M48 36L52 24L56 33L60 20L64 33L68 24L72 36z" fill="${tint(c, -0.15)}" ${OL}/>${bangs(tint(c, -0.15), sh, '#eef0ff')}
      <path d="M34 60l-4-2 4 5M86 60l4-2-4 5" fill="${c}" ${OL}/>
      ${face(60, 63, mood, iris, 'drake')}`; } },
  kiro: { iris: '#e0931f', kind: 'cat',
    draw: (s, c, sh, mood, iris) => { const shards = [1, 2, 4, 6][s];
      return `<path class="fm-tail" d="M74 100C98 100 100 74 90 66" fill="none" stroke="${LN}" stroke-width="8.4" stroke-linecap="round"/><path class="fm-tail" d="M74 100C98 100 100 74 90 66" fill="none" stroke="${c}" stroke-width="5.6" stroke-linecap="round"/><path d="M90 66l-5-9 10 3 0 7z" fill="#fff8e0" ${OL}/>
      ${Array.from({ length: shards }, (_, i) => `<path class="fm-shard" style="--k:${i}" d="M${22 + i * 14} ${28 + (i % 2) * 9}l3.4-7.4 3.4 7.4-3.4 5.2z" fill="#fff8e0" stroke="${LN}" stroke-width="1.1" stroke-linejoin="round"/>`).join('')}
      ${body(c, sh, true)}
      <path d="M40 50L36 22L56 38z" fill="${c}" ${OL}/><path d="M41 45L39 28L51 38z" fill="#ffc6d6"/><path d="M80 50L84 22L64 38z" fill="${c}" ${OL}/><path d="M79 45L81 28L69 38z" fill="#ffc6d6"/>
      <path d="M36 22l1.6-6 3 4.4z" fill="#fff8e0" stroke="${LN}" stroke-width="1.1" stroke-linejoin="round"/><path d="M84 22l-1.6-6-3 4.4z" fill="#fff8e0" stroke="${LN}" stroke-width="1.1" stroke-linejoin="round"/>
      ${head(c, sh, true)}${bangs(c, sh, '#fff')}
      <path d="M60 38l3.8 4.2-3.8 4.6-3.8-4.6z" fill="#fff" stroke="${LN}" stroke-width="1.1" stroke-linejoin="round"/><path d="M60 38v8.8M56.2 42.2h7.6" stroke="${c}" stroke-width=".5"/>
      <path d="M40 70h-9M40 72.4l-8 3M80 70h9M80 72.4l8 3" stroke="${LN}" stroke-width="1" stroke-linecap="round" opacity=".7"/>
      ${s >= 2 ? `<path d="M50 80Q60 86 70 80" fill="none" stroke="#ff7da0" stroke-width="2.4" stroke-linecap="round"/><circle cx="60" cy="85" r="2.2" fill="#ffe08a" stroke="${LN}" stroke-width="1"/>` : ''}
      ${face(60, 63, mood, iris, 'cat')}`; } }
};

const old = U.familiarArt;
U.familiarArt = (f, o = {}) => {
  if (!f || f.status === 'egg' || !SP[f.species]) return old(f, o);
  const sp = A.FAMILIAR.species[f.species], kit = SP[f.species], m = (E.familiarMood(f) || {}).id || 'content';
  const st = Math.max(0, A.FAMILIAR.stages.indexOf(E.familiarStage(Object.assign({}, f, { status: 'alive' })) || A.FAMILIAR.stages[0]));
  const dead = f.status === 'fallen', fading = f.status === 'fading', mood = dead || fading ? 'fading' : m;
  const c = dead ? '#8a94a8' : sp.color, sh = tint(c, -0.28), iris = dead ? '#6a7488' : kit.iris, scale = [0.8, 0.9, 1, 1.04][st], size = o.size || 140;
  return `<svg class="familiar fm-v6 fm-v62 fm-${f.species} fm-${m} ${dead ? 'fm-dead' : ''} ${fading ? 'fm-fading' : ''} ${o.cls || ''}" viewBox="0 0 120 120" width="${size}" height="${size}" role="img" aria-label="${esc(f.name)}" style="--fm-skin:${c}">
    ${st === 3 && !dead ? `<g class="fm-crown" fill="none" stroke="${sp.glow}"><circle cx="60" cy="64" r="54" stroke-dasharray="1 6"/><circle cx="60" cy="64" r="46" stroke-opacity=".3"/></g>` : ''}
    <ellipse cx="60" cy="112" rx="${24 * scale + 4}" ry="4" fill="#000" opacity=".4"/>
    <g class="fm-body" transform="translate(60 110) scale(${scale}) translate(-60 -110)">${kit.draw(st, c, sh, mood, iris)}</g>
    ${fading ? `<g class="fm-motes">${[0, 1, 2, 3, 4].map(i => `<circle style="--k:${i}" cx="${40 + i * 10}" cy="${70 - (i % 2) * 10}" r="1.6" fill="${sp.color}"/>`).join('')}</g>` : ''}</svg>`;
};
})();
