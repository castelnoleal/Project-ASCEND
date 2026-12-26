/* ===== MODULE: familiars v6 — anime-style faces =====
   Chibi proportions: a big round head on a small body, large glossy eyes set low with a coloured iris, two
   highlights and a lash line, soft blush and a small mouth. Each mood changes the eyes and mouth: happy arcs when
   thriving, heavy lids when hungry or weak, tears when it is fading. Eggs keep their v5 drawing. All SVG. */
(() => {
let n = 0;
const uid = p => p + 'f6' + (++n).toString(36);
const INK = '#1a1030';
// One anime eye. side -1 left, 1 right. col: iris colour.
const eye = (x, y, side, mood, col, id, cat) => {
  if (mood === 'thriving') return `<path class="fe" d="M${x - 4.4} ${y + 1.2}Q${x} ${y - 4.6} ${x + 4.4} ${y + 1.2}" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;
  const rx = 4.4, ry = mood === 'weak' || mood === 'hungry' ? 5.2 : 5.8;
  const grad = `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${INK}"/><stop offset=".45" stop-color="${col}"/><stop offset="1" stop-color="#fff" stop-opacity=".95"/></linearGradient>`;
  const pupil = cat ? `<ellipse cx="${x}" cy="${y + .4}" rx=".9" ry="3" fill="${INK}"/>` : `<ellipse cx="${x}" cy="${y + .6}" rx="1.8" ry="2.6" fill="${INK}"/>`;
  const lid = mood === 'weak' || mood === 'hungry' ? `<path d="M${x - rx - .6} ${y - 1.2}Q${x} ${y - 3.2} ${x + rx + .6} ${y - 1.2}L${x + rx + .6} ${y - ry - 1}L${x - rx - .6} ${y - ry - 1}z" fill="var(--fm-skin)"/><path d="M${x - rx - .4} ${y - 1.1}Q${x} ${y - 3} ${x + rx + .4} ${y - 1.1}" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>` : '';
  const tear = mood === 'critical' || mood === 'fading' ? `<path class="fm-tear" d="M${x + side * 3.2} ${y + 4.6}q1.6 2.6 0 3.8q-1.6-1.2 0-3.8z" fill="#bfe6ff" stroke="#7fc8f0" stroke-width=".4"/>` : '';
  return `<g class="fe"><defs>${grad}</defs><ellipse cx="${x}" cy="${y}" rx="${rx + .9}" ry="${ry + .8}" fill="${INK}"/>
    <ellipse cx="${x}" cy="${y + .4}" rx="${rx}" ry="${ry}" fill="url(#${id})"/>${pupil}
    <ellipse cx="${x - 1.6}" cy="${y - 2.2}" rx="1.7" ry="2" fill="#fff"/><circle cx="${x + 1.7}" cy="${y + 2.6}" r=".9" fill="#fff" opacity=".9"/>
    <path d="M${x - rx - 1.2} ${y - ry + 1.4}Q${x} ${y - ry - 2.6} ${x + rx + 1.2} ${y - ry + 1.2}l${side * 1.6} -1.4" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"/>${lid}${tear}</g>`;
};
const mouth = (x, y, mood, kind) => {
  if (mood === 'thriving') return `<path d="M${x - 3.2} ${y - .6}Q${x} ${y + 4.2} ${x + 3.2} ${y - .6}z" fill="#7a2140"/><path d="M${x - 1.6} ${y + 1.6}q1.6 1.4 3.2 0" fill="#ff8fa8"/>`;
  if (mood === 'weak' || mood === 'critical' || mood === 'fading') return `<path d="M${x - 2.4} ${y + 1}q1.2-1.6 2.4 0t2.4 0" fill="none" stroke="${INK}" stroke-width="1.1" stroke-linecap="round"/>`;
  if (mood === 'hungry') return `<ellipse cx="${x}" cy="${y + .6}" rx="1.4" ry="1.7" fill="#7a2140"/>`;
  return kind === 'drake' ? `<path d="M${x - 2.4} ${y}q2.4 2.2 4.8 0" fill="none" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>`
    : `<path d="M${x - 3} ${y - .2}q1.5 1.8 3 0q1.5 1.8 3 0" fill="none" stroke="${INK}" stroke-width="1.15" stroke-linecap="round"/>`;
};
const blush = (x, y) => `<ellipse cx="${x - 9.5}" cy="${y}" rx="3.4" ry="1.7" fill="#ff7da0" opacity=".45"/><ellipse cx="${x + 9.5}" cy="${y}" rx="3.4" ry="1.7" fill="#ff7da0" opacity=".45"/>`;
const face = (cx, cy, mood, col, kind) => `${eye(cx - 7.2, cy, -1, mood, col, uid('ei'), kind === 'cat')}${eye(cx + 7.2, cy, 1, mood, col, uid('ei'), kind === 'cat')}${blush(cx, cy + 6.2)}${mouth(cx, cy + 7.2, mood, kind)}`;

const BODY = {
  lumen: (s, col, glow, mood, iris) => {
    const tails = [1, 2, 3, 5][s];
    return `${Array.from({ length: tails }, (_, i) => `<g transform="rotate(${(i - (tails - 1) / 2) * 16} 70 88)"><path class="fm-tail" style="--k:${i}" d="M68 90C96 94 110 70 100 46C98 62 88 74 70 79Z" fill="url(#FG)"/><path d="M96 52c4 4 5 9 4 14" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2.4" stroke-linecap="round"/><path class="fm-star" style="--k:${i}" d="M100 44l1.4 3 3 1.4-3 1.4-1.4 3-1.4-3-3-1.4 3-1.4z" fill="#fff"/></g>`).join('')}
    <ellipse cx="60" cy="92" rx="17" ry="12" fill="url(#FG)"/><ellipse cx="60" cy="95" rx="9" ry="7" fill="#fff" fill-opacity=".8"/>
    <ellipse cx="51" cy="103" rx="5" ry="3.6" fill="${col}"/><ellipse cx="69" cy="103" rx="5" ry="3.6" fill="${col}"/>
    <path d="M38 48L30 18l20 16zM82 48l8-30-20 16z" fill="${col}"/><path d="M38 42l-4-16 11 10zM82 42l4-16-11 10z" fill="#ffc2d4"/>
    <circle cx="60" cy="58" r="24" fill="url(#FG)"/>
    <path d="M37 60l-6 3 5 2-4 4 7-1M83 60l6 3-5 2 4 4-7-1" fill="url(#FG)"/>
    <ellipse cx="60" cy="71" rx="12" ry="7.5" fill="#fff" fill-opacity=".5"/>
    <path d="M52 38q8-6 16 0q-4-2-8 3q-4-5-8-3z" fill="#fff" fill-opacity=".55"/>
    <path d="M60 42l1.2 2.8 2.8 1.2-2.8 1.2-1.2 2.8-1.2-2.8-2.8-1.2 2.8-1.2z" fill="#fff"/>
    ${face(60, 60, mood, iris, 'fox')}<ellipse cx="60" cy="65.4" rx="1.5" ry="1" fill="${INK}"/>`; },
  aerin: (s, col, glow, mood, iris) => {
    const span = [8, 16, 26, 34][s];
    return `<path class="fm-wing" d="M50 76C${40 - span} ${62 - span} ${26 - span} ${78 - span / 2} ${32 - span / 2} 92C40 88 46 86 52 86Z" fill="${col}" fill-opacity=".9"/><path class="fm-wing r" d="M70 76C${80 + span} ${62 - span} ${94 + span} ${78 - span / 2} ${88 + span / 2} 92C80 88 74 86 68 86Z" fill="${col}" fill-opacity=".9"/>
    <path d="M${36 - span / 2} 90l-4 5M${84 + span / 2} 90l4 5" stroke="#e8ecff" stroke-width="1.4" stroke-linecap="round"/>
    <path class="fm-tail" d="M72 98C88 104 98 98 104 88l-3 8 6 1-9 4" fill="none" stroke="${col}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="60" cy="92" rx="16" ry="13" fill="url(#FG)"/><ellipse cx="60" cy="95" rx="9" ry="8" fill="#fff" fill-opacity=".45"/>
    <ellipse cx="51" cy="104" rx="5" ry="3.4" fill="${col}"/><ellipse cx="69" cy="104" rx="5" ry="3.4" fill="${col}"/>
    <path d="M42 42c-6-5-8-12-5-18 2 6 6 9 11 11zM78 42c6-5 8-12 5-18-2 6-6 9-11 11z" fill="#eef0ff" stroke="${glow}" stroke-width=".6"/>
    <circle cx="60" cy="58" r="23" fill="url(#FG)"/>
    <path d="M50 37c2-7 7-11 10-11-1 4 0 7 3 9 1-4 4-6 7-6-2 3-2 6-1 9" fill="${col}" stroke="${glow}" stroke-width=".6"/>
    <path d="M38 52l-5-2 4 4M82 52l5-2-4 4" stroke="${glow}" stroke-width="1.4" stroke-linecap="round" fill="none"/>
    ${face(60, 60, mood, iris, 'drake')}<circle cx="57.6" cy="66" r=".7" fill="${INK}"/><circle cx="62.4" cy="66" r=".7" fill="${INK}"/>`; },
  kiro: (s, col, glow, mood, iris) => {
    const shards = [1, 2, 4, 6][s];
    return `<path class="fm-tail" d="M76 98C100 96 98 68 88 62" fill="none" stroke="${col}" stroke-width="6" stroke-linecap="round"/><path d="M88 62l-5-10 10 4z" fill="#fff8e0" stroke="${glow}" stroke-width=".6"/>
    ${Array.from({ length: shards }, (_, i) => `<path class="fm-shard" style="--k:${i}" d="M${24 + i * 13} ${30 + (i % 2) * 8}l3 -7 3 7 -3 5z" fill="#fff8e0" fill-opacity=".85" stroke="${glow}" stroke-width=".6"/>`).join('')}
    <ellipse cx="60" cy="92" rx="17" ry="12" fill="url(#FG)"/><ellipse cx="60" cy="95" rx="9" ry="7" fill="#fff" fill-opacity=".6"/>
    <ellipse cx="51" cy="103" rx="5" ry="3.6" fill="${col}"/><ellipse cx="69" cy="103" rx="5" ry="3.6" fill="${col}"/>
    <path d="M39 46l-4-22 17 14zM81 46l4-22-17 14z" fill="${col}"/><path d="M40 40l-2-11 8 7zM80 40l2-11-8 7z" fill="#ffc2d4"/>
    <path d="M35 24l2-6 2 6-2 3zM85 24l-2-6-2 6 2 3z" fill="#fff8e0" stroke="${glow}" stroke-width=".5"/>
    <circle cx="60" cy="58" r="23" fill="url(#FG)"/>
    <path d="M60 37l3.4 4.4-3.4 4.6-3.4-4.6z" fill="#fff" stroke="${glow}" stroke-width=".7"/><path d="M60 37v9" stroke="${glow}" stroke-width=".4"/>
    <path d="M42 68h-9M42 70.5l-8 3M78 68h9M78 70.5l8 3" stroke="${INK}" stroke-opacity=".45" stroke-width=".8" stroke-linecap="round"/>
    ${face(60, 60, mood, iris, 'cat')}<path d="M58.6 65.4h2.8l-1.4 1.4z" fill="#d46a8a"/>`; }
};
const IRIS = { lumen: '#3aa8ff', aerin: '#7a6cff', kiro: '#e8a23a' };
const old = U.familiarArt;
U.familiarArt = (f, o = {}) => {
  if (!f || f.status === 'egg' || !BODY[f.species]) return old(f, o);
  const sp = A.FAMILIAR.species[f.species], m = (E.familiarMood(f) || {}).id || 'content';
  const st = Math.max(0, A.FAMILIAR.stages.indexOf(E.familiarStage(Object.assign({}, f, { status: 'alive' })) || A.FAMILIAR.stages[0]));
  const dead = f.status === 'fallen', fading = f.status === 'fading', mood = dead || fading ? 'fading' : m;
  const col = dead ? '#4a5566' : sp.color, glow = dead ? '#2a3240' : sp.glow, scale = [0.78, 0.9, 1, 1.04][st], gid = uid('fg'), size = o.size || 140;
  const body = BODY[f.species](st, col, glow, dead ? 'fading' : mood, dead ? '#6a7488' : IRIS[f.species]).replace(/url\(#FG\)/g, `url(#${gid})`);
  return `<svg class="familiar fm-v6 fm-${f.species} fm-${m} ${dead ? 'fm-dead' : ''} ${fading ? 'fm-fading' : ''} ${o.cls || ''}" viewBox="0 0 120 120" width="${size}" height="${size}" role="img" aria-label="${esc(f.name)}" style="--fm-skin:${col}">
    <defs><radialGradient id="${gid}" cx="40%" cy="28%" r="80%"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".38" stop-color="${col}"/><stop offset="1" stop-color="${glow}"/></radialGradient></defs>
    ${st === 3 && !dead ? `<g class="fm-crown" fill="none" stroke="${glow}"><circle cx="60" cy="62" r="54" stroke-dasharray="1 6"/><circle cx="60" cy="62" r="46" stroke-opacity=".3"/></g>` : ''}
    <ellipse cx="60" cy="110" rx="${22 * scale + 4}" ry="4" fill="#000" opacity=".45"/>
    <g class="fm-body" transform="translate(60 108) scale(${scale}) translate(-60 -108)">${body}</g>
    ${fading ? `<g class="fm-motes">${[0, 1, 2, 3, 4].map(i => `<circle style="--k:${i}" cx="${40 + i * 10}" cy="${70 - (i % 2) * 10}" r="1.6" fill="${sp.color}"/>`).join('')}</g>` : ''}</svg>`;
};
})();
