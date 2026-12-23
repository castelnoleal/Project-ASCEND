/* ===== MODULE: art v5 — creatures with an identity, familiars, cinematic scenes =====
   Every Sin's forces share its colours, its sigil, its texture, its eyes and its way of moving, so an imp of Sloth
   and an imp of Wrath no longer look alike. The opening's shadows have a smoke body and trailing eyes.
   Everything is SVG and CSS drawn for Metanoia. Full animations move; Reduced keeps slow breathing; Off is still. */
(() => {
let n = 0;
const uid = p => p + (++n).toString(36);
const ID = sinId => A.SIN_ID[sinId] || A.SHADOW_ID;

/* ---------- textures painted inside a body ---------- */
const MOTIF = {
  sand: (h, id) => `<pattern id="${id}" width="18" height="10" patternUnits="userSpaceOnUse"><path d="M0 6q4.5-4 9 0t9 0" fill="none" stroke="${h[2]}" stroke-opacity=".22" stroke-width="1"/></pattern>`,
  teeth: (h, id) => `<pattern id="${id}" width="10" height="12" patternUnits="userSpaceOnUse"><path d="M0 0l5 7 5-7" fill="none" stroke="${h[2]}" stroke-opacity=".3" stroke-width="1"/></pattern>`,
  coins: (h, id) => `<pattern id="${id}" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r="4" fill="none" stroke="${h[0]}" stroke-opacity=".35"/><path d="M7 4.6v4.8" stroke="${h[0]}" stroke-opacity=".3"/></pattern>`,
  scales: (h, id) => `<pattern id="${id}" width="12" height="9" patternUnits="userSpaceOnUse"><path d="M0 9a6 6 0 0 1 12 0M-6 4.5a6 6 0 0 1 12 0M6 4.5a6 6 0 0 1 12 0" fill="none" stroke="${h[0]}" stroke-opacity=".28"/></pattern>`,
  cracks: (h, id) => `<pattern id="${id}" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M2 4l8 7-3 9 9 6M20 0l-2 9 9 5M14 20l9-3" fill="none" stroke="${h[0]}" stroke-opacity=".7" stroke-width="1.2"/></pattern>`,
  ribbons: (h, id) => `<pattern id="${id}" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M-2 18C6 4 18 28 26 8" fill="none" stroke="${h[2]}" stroke-opacity=".25" stroke-width="1.4"/></pattern>`,
  facets: (h, id) => `<pattern id="${id}" width="16" height="14" patternUnits="userSpaceOnUse"><path d="M0 14L8 0l8 14M0 0h16" fill="none" stroke="${h[2]}" stroke-opacity=".22"/></pattern>`,
  smoke: (h, id) => `<pattern id="${id}" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="6" cy="8" r="5" fill="${h[0]}" fill-opacity=".05"/><circle cx="16" cy="17" r="4" fill="${h[0]}" fill-opacity=".04"/></pattern>`
};

/* ---------- eyes: each Sin looks at you differently ---------- */
const EYES = {
  lids: (pts, h) => pts.map(([x, y], i) => `<g class="ey ey-lid" style="--k:${i}"><ellipse cx="${x}" cy="${y}" rx="3.6" ry="2.4" fill="${h[2]}"/><rect class="lid" x="${x - 4.2}" y="${y - 3.2}" width="8.4" height="3.4" fill="${h[1]}"/></g>`).join(''),
  wide: (pts, h) => pts.map(([x, y], i) => `<g class="ey ey-wide" style="--k:${i}"><circle cx="${x}" cy="${y}" r="3.6" fill="${h[2]}"/><circle cx="${x}" cy="${y}" r="1" fill="#120600"/></g>`).join('') +
    (pts.length ? (() => { const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts[0][1] + 9; return `<path class="maw" d="M${cx - 9} ${cy}q9 8 18 0" fill="#0d0402" stroke="${h[0]}" stroke-width=".8"/><path d="M${cx - 7} ${cy + 1}l2 3 2-3 2 3 2-3 2 3 2-3" fill="none" stroke="${h[2]}" stroke-width=".7"/>`; })() : ''),
  coin: (pts, h) => pts.map(([x, y], i) => `<g class="ey ey-coin" style="--k:${i}"><circle cx="${x}" cy="${y}" r="3.4" fill="none" stroke="${h[0]}" stroke-width="1.4"/><rect x="${x - 0.6}" y="${y - 2.4}" width="1.2" height="4.8" fill="${h[2]}"/></g>`).join(''),
  many: (pts, h) => [...pts, [36, 70], [62, 64], [48, 84], [58, 92], [42, 56]].map(([x, y], i) => `<g class="ey ey-many" style="--k:${i}"><ellipse cx="${x}" cy="${y}" rx="${i < pts.length ? 3.2 : 2}" ry="${i < pts.length ? 1.8 : 1.2}" fill="${h[2]}"/><circle cx="${x}" cy="${y}" r=".8" fill="#011a10"/></g>`).join(''),
  burn: (pts, h) => pts.map(([x, y], i) => `<path class="ey ey-burn" style="--k:${i}" d="M${x - 4} ${y - (i ? -1.5 : 1.5)}L${x + 4} ${y + (i ? -1.5 : 1.5)}" stroke="${h[2]}" stroke-width="2.4" stroke-linecap="round"/>`).join(''),
  veil: (pts, h) => { if (!pts.length) return ''; const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts[0][1];
    return `<path class="veil" d="M${cx - 13} ${cy - 8}q13-6 26 0l-3 22q-10 5-20 0z" fill="${h[1]}" fill-opacity=".85" stroke="${h[0]}" stroke-opacity=".6" stroke-width=".7"/><circle class="ey ey-veil" cx="${cx}" cy="${cy + 6}" r="1.6" fill="${h[2]}"/>`; },
  crescent: (pts, h) => { if (!pts.length) return ''; const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts[0][1];
    return `<path class="ey ey-cres" d="M${cx - 5} ${cy}a5 5 0 0 0 10 0a5 3.4 0 0 1-10 0z" fill="${h[2]}"/>`; },
  trail: (pts, h) => pts.map(([x, y], i) => `<g class="ey ey-trail" style="--k:${i}"><circle cx="${x + 5}" cy="${y + 1}" r="1.6" fill="${h[0]}" opacity=".25"/><circle cx="${x + 2.5}" cy="${y + .5}" r="2" fill="${h[0]}" opacity=".45"/><circle cx="${x}" cy="${y}" r="2.6" fill="${h[2]}"/></g>`).join('')
};

/* ---------- particles that belong to each Sin ---------- */
const DUST = { sand: 'cr-p-sand', teeth: 'cr-p-crumb', coins: 'cr-p-coin', scales: 'cr-p-shard', cracks: 'cr-p-ember', ribbons: 'cr-p-petal', facets: 'cr-p-mote', smoke: 'cr-p-smoke' };
const dust = (motif, h, k = 7) => Array.from({ length: k }, (_, i) => {
  const x = 14 + ((i * 37) % 72), y = 30 + ((i * 53) % 80);
  return motif === 'coins' ? `<circle class="cr-p ${DUST[motif]}" style="--k:${i}" cx="${x}" cy="${y}" r="2" fill="none" stroke="${h[0]}"/>`
    : motif === 'ribbons' ? `<path class="cr-p ${DUST[motif]}" style="--k:${i}" d="M${x} ${y}q2-3 4 0q-2 3-4 0z" fill="${h[2]}"/>`
    : motif === 'scales' || motif === 'facets' ? `<path class="cr-p ${DUST[motif]}" style="--k:${i}" d="M${x} ${y}l2 4-2 2-2-2z" fill="${h[2]}"/>`
    : `<circle class="cr-p ${DUST[motif]}" style="--k:${i}" cx="${x}" cy="${y}" r="${motif === 'smoke' ? 3.5 : 1.2}" fill="${motif === 'smoke' ? h[1] : h[2]}"/>`;
}).join('');

/* ---------- a creature: aura, smoke wisps, textured body, rim light, sigil, eyes, particles ---------- */
U.creature = (shape, sinId, o = {}) => {
  const d = ID(sinId), h = d.hue, path = A.SHAPES[shape] || A.SHAPES.shade, pts = A.EYES[shape] || [], boss = !!o.boss;
  const g = uid('g'), m = uid('m'), c = uid('c'), b = uid('b'), w = uid('w');
  const sig = A.SIN_ID[sinId] ? A.SIN_ID[sinId].sigil : '';
  const wisps = [0, 1, 2, 3].map(i => `<path class="cr-wisp" style="--k:${i}" d="M${34 + i * 10} 104q${i % 2 ? 6 : -6} 10 ${i % 2 ? -2 : 3} 20" fill="none" stroke="${h[0]}" stroke-width="${3 - i * 0.4}" stroke-linecap="round" opacity=".35"/>`).join('');
  return `<svg class="creature cr-m-${d.motion} ${boss ? 'cr-boss' : ''} ${o.cls || ''}" style="--h0:${h[0]};--h1:${h[1]};--h2:${h[2]}" viewBox="-10 -14 120 150" role="img" aria-label="${esc(o.label || shape)}">
  <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${h[0]}" stop-opacity=".55"/><stop offset=".35" stop-color="${h[1]}"/><stop offset="1" stop-color="#020205"/></linearGradient>
    ${MOTIF[d.motif](h, m)}<clipPath id="${c}"><path d="${path}"/></clipPath>
    <filter id="${b}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="${boss ? 5 : 3.5}"/></filter>
    ${d.motif === 'smoke' || boss ? `<filter id="${w}" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="${n % 9}"/><feDisplacementMap in="SourceGraphic" scale="${boss ? 5 : 7}"/></filter>` : ''}</defs>
  ${boss ? `<g class="cr-halo" stroke="${h[0]}" fill="none" opacity=".55"><circle cx="50" cy="56" r="58" stroke-dasharray="2 7"/><circle cx="50" cy="56" r="50" stroke-opacity=".4"/>${sig ? `<g transform="translate(26 -12) scale(.48)" stroke-width="3">${sig}</g>` : ''}</g>` : ''}
  <path class="cr-aura" d="${path}" fill="${h[0]}" opacity="${boss ? .55 : .4}" filter="url(#${b})"/>
  <g class="cr-wisps">${wisps}</g>
  <g class="cr-body">
    <path d="${path}" fill="url(#${g})" ${d.motif === 'smoke' || boss ? `filter="url(#${w})"` : ''}/>
    <rect x="-10" y="-14" width="120" height="150" fill="url(#${m})" clip-path="url(#${c})"/>
    <path class="cr-rim" d="${path}" fill="none" stroke="${h[2]}" stroke-width=".9" stroke-opacity=".75"/>
    ${sig ? `<g class="cr-sigil" transform="translate(41 ${boss ? 54 : 60}) scale(.18)" fill="none" stroke="${h[0]}" stroke-width="5" stroke-linecap="round">${sig}</g>` : ''}
    ${EYES[d.eyes](pts, h)}
  </g>
  <g class="cr-dust">${dust(d.motif, h, boss ? 10 : 6)}</g></svg>`;
};
// Enemy art in fights, lists and scenes now carries the Sin's identity.
U.foeArt = (foe, sin, cls = '') => U.creature((foe && foe.shape) || 'shade', sin.id, { cls: 'foe-art ' + cls, label: foe && foe.name, boss: !!(foe && foe.kind === 'Sin') });
U.sigil = (sinId, size = 40, cls = '') => { const d = A.SIN_ID[sinId]; return d ? `<svg class="sigil ${cls}" viewBox="0 0 100 100" width="${size}" height="${size}" fill="none" stroke="${d.hue[0]}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d.sigil}</svg>` : ''; };

/* ---------- familiars ---------- */
const FAM_EYES = (x, y, mood, sp) => {
  const cat = sp === 'kiro';
  if (mood === 'thriving') return `<path d="M${x - 3} ${y + 1}q3-4 6 0" fill="none" stroke="#06121c" stroke-width="1.8" stroke-linecap="round"/>`;
  if (mood === 'critical' || mood === 'fading') return `<path d="M${x - 2.6} ${y - 2}l5.2 4M${x + 2.6} ${y - 2}l-5.2 4" stroke="#06121c" stroke-width="1.5" stroke-linecap="round"/>`;
  if (mood === 'hungry' || mood === 'weak') return `<g class="fe"><ellipse cx="${x}" cy="${y + .6}" rx="2.8" ry="${mood === 'weak' ? 1.4 : 2}" fill="#06121c"/><path d="M${x - 3.4} ${y - 1.6}h6.8" stroke="#06121c" stroke-width="1.3"/></g>`;
  return `<g class="fe"><ellipse cx="${x}" cy="${y}" rx="${cat ? 2.2 : 2.9}" ry="3.2" fill="#06121c"/>${cat ? `<rect x="${x - .5}" y="${y - 2.6}" width="1" height="5.2" fill="#ffe8b0"/>` : `<circle cx="${x + 1}" cy="${y - 1.2}" r=".9" fill="#fff"/>`}</g>`;
};
const famBody = {
  lumen: (s, col, glow, mood) => {
    const tails = [1, 2, 3, 5][s];
    return `${Array.from({ length: tails }, (_, i) => `<path class="fm-tail" style="--k:${i}" transform="rotate(${(i - (tails - 1) / 2) * 14} 70 84)" d="M68 86C94 88 106 66 98 44C96 60 86 70 70 75Z" fill="url(#FG)"/><path class="fm-star" style="--k:${i}" transform="rotate(${(i - (tails - 1) / 2) * 14} 70 84)" d="M98 42l1.4 3 3 1.4-3 1.4-1.4 3-1.4-3-3-1.4 3-1.4z" fill="#fff"/>`).join('')}
    <ellipse cx="56" cy="84" rx="22" ry="15" fill="url(#FG)"/><rect x="40" y="92" width="7" height="12" rx="3.5" fill="${col}"/><rect x="62" y="92" width="7" height="12" rx="3.5" fill="${col}"/>
    <path d="M37 50L33 26l14 15zM58 41l9-15 0 24z" fill="${col}"/><path d="M38 46l-2-12 7 7zM60 40l5-8v11z" fill="#fff" fill-opacity=".6"/>
    <circle cx="50" cy="58" r="17" fill="url(#FG)"/><ellipse cx="45" cy="65" rx="8" ry="5.5" fill="#fff" fill-opacity=".75"/><circle cx="39.5" cy="63.5" r="1.6" fill="#06121c"/>
    <path d="M51 44l1.2 2.8 2.8 1.2-2.8 1.2-1.2 2.8-1.2-2.8-2.8-1.2 2.8-1.2z" fill="#fff"/>${FAM_EYES(45, 56, mood, 'lumen')}${FAM_EYES(56, 56, mood, 'lumen')}`; },
  aerin: (s, col, glow, mood) => {
    const span = [10, 18, 28, 36][s];
    return `<path class="fm-wing" d="M54 70C${44 - span} ${60 - span} ${30 - span} ${74 - span / 2} ${36 - span / 2} 86C44 82 48 80 54 80Z" fill="${col}" fill-opacity=".85"/><path class="fm-wing r" d="M66 70C${76 + span} ${60 - span} ${90 + span} ${74 - span / 2} ${84 + span / 2} 86C76 82 72 80 66 80Z" fill="${col}" fill-opacity=".85"/>
    <path class="fm-tail" d="M74 92C90 98 98 92 104 84l-2 8 6 1-8 4" fill="none" stroke="${col}" stroke-width="6" stroke-linecap="round"/>
    <ellipse cx="60" cy="84" rx="20" ry="17" fill="url(#FG)"/><ellipse cx="60" cy="88" rx="11" ry="10" fill="#fff" fill-opacity=".35"/>
    <rect x="47" y="94" width="7" height="11" rx="3.5" fill="${col}"/><rect x="66" y="94" width="7" height="11" rx="3.5" fill="${col}"/>
    <path d="M50 42c-4-6-3-12 1-15 0 6 2 9 5 11zM70 42c4-6 3-12-1-15 0 6-2 9-5 11z" fill="#e8ecff"/>
    <circle cx="60" cy="54" r="16" fill="url(#FG)"/><ellipse cx="60" cy="62" rx="8" ry="5" fill="#fff" fill-opacity=".5"/><circle cx="57" cy="62" r=".9" fill="#06121c"/><circle cx="63" cy="62" r=".9" fill="#06121c"/>
    ${FAM_EYES(54, 52, mood, 'aerin')}${FAM_EYES(66, 52, mood, 'aerin')}`; },
  kiro: (s, col, glow, mood) => {
    const shards = [1, 2, 4, 6][s];
    return `<path class="fm-tail" d="M78 90C98 88 96 64 88 58" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round"/><path d="M88 58l-4-9 9 3z" fill="#fff8e0"/>
    ${Array.from({ length: shards }, (_, i) => `<path class="fm-shard" style="--k:${i}" d="M${50 + i * 4.5} 74l${3 + (i % 2)} -${10 + (i % 3) * 4} ${3 + (i % 2)} ${10 + (i % 3) * 4}z" fill="#fff8e0" fill-opacity=".8" stroke="${glow}" stroke-width=".6"/>`).join('')}
    <ellipse cx="60" cy="86" rx="22" ry="14" fill="url(#FG)"/><rect x="44" y="93" width="7" height="12" rx="3.5" fill="${col}"/><rect x="68" y="93" width="7" height="12" rx="3.5" fill="${col}"/>
    <path d="M46 50l-3-17 12 10zM74 50l3-17-12 10z" fill="${col}"/><path d="M47 46l-1-8 5 5zM73 46l1-8-5 5z" fill="#fff" fill-opacity=".6"/>
    <circle cx="60" cy="60" r="16" fill="url(#FG)"/><path d="M57 66h6l-3 2.5z" fill="#c4865a"/><path d="M46 66h-9M46 68l-8 3M74 66h9M74 68l8 3" stroke="#fff" stroke-opacity=".55" stroke-width=".8"/>
    ${FAM_EYES(54, 59, mood, 'kiro')}${FAM_EYES(66, 59, mood, 'kiro')}`; }
};
U.familiarArt = (f, o = {}) => {
  if (!f) return '';
  const sp = A.FAMILIAR.species[f.species] || A.FAMILIAR.species.lumen, mood = (E.familiarMood(f) || {}).id || 'content';
  const gid = uid('fg'), size = o.size || 140;
  if (f.status === 'egg') {
    const cr = Math.min(A.FAMILIAR.hatchDays, f.incubate || 0);
    return `<svg class="familiar fm-egg ${o.cls || ''}" viewBox="0 0 120 120" width="${size}" height="${size}" role="img" aria-label="${esc(sp.name)} egg"><defs><radialGradient id="${gid}" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="${sp.color}"/><stop offset="1" stop-color="${sp.glow}" stop-opacity=".7"/></radialGradient></defs>
      <ellipse cx="60" cy="108" rx="24" ry="4" fill="#000" opacity=".45"/><g class="fm-wob"><path d="M60 20C80 20 92 56 92 76c0 20-14 30-32 30S28 96 28 76C28 56 40 20 60 20z" fill="url(#${gid})"/>
      <path d="M40 60q10-6 20 0t20 0M36 80q12-6 24 0t24 0" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.5"/>
      ${cr >= 1 ? '<path d="M52 34l5 7-4 5 6 6" fill="none" stroke="#06121c" stroke-width="1.6"/>' : ''}${cr >= 2 ? '<path d="M74 58l-6 5 4 6-5 5" fill="none" stroke="#06121c" stroke-width="1.6"/>' : ''}</g></svg>`;
  }
  const st = Math.max(0, A.FAMILIAR.stages.indexOf(E.familiarStage(Object.assign({}, f, { status: 'alive' })) || A.FAMILIAR.stages[0]));
  const dead = f.status === 'fallen', fading = f.status === 'fading';
  const col = dead ? '#4a5566' : sp.color, glow = dead ? '#2a3240' : sp.glow, scale = [0.74, 0.87, 1, 1.04][st];
  const body = famBody[f.species] ? famBody[f.species](st, col, glow, dead ? 'fading' : fading ? 'fading' : mood) : '';
  return `<svg class="familiar fm-${f.species} fm-${mood} ${dead ? 'fm-dead' : ''} ${fading ? 'fm-fading' : ''} ${o.cls || ''}" viewBox="0 0 120 120" width="${size}" height="${size}" role="img" aria-label="${esc(f.name)}">
    <defs><radialGradient id="${gid}" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".35" stop-color="${col}"/><stop offset="1" stop-color="${glow}"/></radialGradient></defs>
    ${st === 3 && !dead ? `<g class="fm-crown" fill="none" stroke="${glow}"><circle cx="60" cy="62" r="54" stroke-dasharray="1 6"/><circle cx="60" cy="62" r="46" stroke-opacity=".3"/></g>` : ''}
    <ellipse cx="60" cy="108" rx="${22 * scale + 4}" ry="4" fill="#000" opacity=".45"/>
    <g class="fm-body" transform="translate(60 106) scale(${scale}) translate(-60 -106)">${body.replace(/url\(#FG\)/g, `url(#${gid})`)}</g>
    ${fading ? `<g class="fm-motes">${[0, 1, 2, 3, 4].map(i => `<circle style="--k:${i}" cx="${40 + i * 10}" cy="${70 - (i % 2) * 10}" r="1.6" fill="${sp.color}"/>`).join('')}</g>` : ''}
    ${mood === 'weak' || mood === 'critical' ? `<path class="fm-drop" d="M78 46q3 5 0 7q-3-2 0-7z" fill="#9fd8ff"/>` : ''}</svg>`;
};

/* ---------- cinematic frame: letterbox bars, film grain, vignette, flash ---------- */
const cine = (inner, cls = '', style = '') => `<div class="cine ${cls}" style="${style}"><i class="cine-bar t"></i><i class="cine-bar b"></i><i class="cine-grain"></i><i class="cine-vig"></i><i class="cine-flash"></i>${inner}</div>`;
const arenaBg = sin => { const a = A.ARENAS[sin.id]; return `background:radial-gradient(120% 80% at 50% 0%,${a.sky[0]},${a.sky[1]} 70%)`; };
const weather = (el, sin) => { const cv = el.querySelector('canvas.sc-weather'); if (cv && FX.weather) FX.weather(cv, { kind: A.ARENAS[sin.id].weather }); };
const letters = t => esc(t).split('').map((ch, i) => `<span style="--k:${i}">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('');

Object.assign(FX.scenes, {
  // A Sin was hiding in something ordinary. It unmasks with its own transition, then names itself.
  intro: { tapToClose: false,
    html: d => { const sin = d.sin, id = A.SIN_ID[sin.id], a = A.ARENAS[sin.id], foes = E.foes(sin), boss = foes[4];
      return cine(`<div class="unmask" style="--sin:${sin.color};${arenaBg(sin)}">
        <div class="um-disguise"><div class="eyebrow">Something ordinary</div><div class="um-d">${esc(id.disguise)}</div><p class="um-tell">${esc(id.tell)}</p><div class="um-anom">ANOMALY DETECTED</div></div>
        <div class="um-reveal w-${id.wipe}"><canvas class="sc-weather" aria-hidden="true"></canvas>
          <div class="um-sig">${U.sigil(sin.id, 260, 'big')}</div>
          <div class="um-art">${U.creature(sin.id, sin.id, { boss: true, label: sin.name, cls: 'big' })}</div>
          <div class="um-name"><div class="eyebrow" style="color:${sin.color}">${esc(a.arena)}</div><h2 class="um-title">${letters(sin.name)}</h2><div class="bi-title" style="color:${sin.color}">${esc(sin.title)}</div>${U.threatBadge(boss.threat)}</div>
          <p class="um-motto">“${esc(id.motto)}”</p>
          <p class="sc-quote um-line">“${esc(sin.intro)}”</p>
          <p class="small muted um-hint">${esc(foes[0].name)} strikes first. Missions in ${esc(sin.cats.map(c => (A.CATS[c] || { name: c }).name).join(', '))} hit hardest.</p>
          <button class="btn primary block um-go" type="button" onclick="ASC.fx.next()">Face it</button></div>
        <button class="um-skip" type="button" onclick="this.closest('.cine').classList.add('skip')">Skip</button></div>`, 'cine-intro s-' + sin.id); },
    after: (d, el) => { weather(el, d.sin); FX.buzz([20, 60, 20, 200]); if (A.sound) { A.sound.play('anomaly'); setTimeout(() => A.sound.play('unmask:' + d.sin.id), FX.mode() === 'full' ? 2400 : 200); } } },
  // The next enemy steps out of the dark.
  encounter: { tapToClose: true, auto: 4600,
    html: d => { const sin = A.SIN[d.sin], f = d.foe;
      return cine(`<div class="enc2" style="--sin:${sin.color}"><div class="enc2-art">${U.foeArt(f, sin)}</div>
        <div class="enc2-card"><div class="eyebrow" style="color:${sin.color}">${esc(f.kind === 'Companion' ? 'Companion of ' + sin.name : f.kind === 'Elite' ? 'Elite of ' + sin.name : 'Servant of ' + sin.name)}</div>
        <h2 class="um-title sm">${letters(f.name)}</h2><div class="small" style="color:${sin.color}">${esc(f.cls)} · ${U.threatBadge(f.threat)}</div>
        <div class="enc-atk"><b>${esc(f.attack)}</b><span>${esc(f.move)}</span></div><div class="small mono dim">${f.hp} HP · ${esc(f.rel)}</div></div></div>`, 'cine-enc'); },
    after: d => { FX.buzz([30, 30, 60]); if (A.sound) A.sound.play('stinger:' + d.sin); } },
  // An enemy strikes: a slash across the screen in the Sin's colour.
  attack: { tapToClose: true, auto: 3800,
    html: d => { const sin = A.SIN[d.sin], f = (E.foes(sin).find(x => x.name === d.foe)) || { shape: 'shade', name: d.foe };
      return cine(`<div class="atk2" style="--sin:${sin.color}"><i class="atk2-slash"></i><i class="atk2-slash s2"></i><div class="atk2-art">${U.foeArt(f, sin)}</div>
        <div class="atk2-card"><div class="eyebrow red">Enemy attack</div><h2 class="sc-title">${esc(d.foe)}</h2><div class="small" style="color:${sin.color}">uses ${esc(d.attack)}</div>
        <p class="small" style="margin-top:10px">${esc(d.title)}</p><div class="small mono red">${esc(d.left)}</div></div></div>`, 'cine-atk'); },
    after: () => { FX.shake(); FX.buzz([50, 30, 50]); } },
  // A Sin enters a new phase: its sigil cracks and it grows.
  phase: { tapToClose: true, auto: 3800,
    html: d => { const sin = A.SIN[d.sin];
      return cine(`<div class="ph2" style="--sin:${sin.color}"><div class="ph2-sig">${U.sigil(sin.id, 200)}</div><div class="ph2-art">${U.creature(sin.id, sin.id, { boss: true, label: sin.name })}</div>
        <div class="eyebrow" style="color:${sin.color}">Phase ${d.phase} of 3</div><h2 class="um-title sm">${letters(sin.name)}</h2><p class="sc-quote">“${esc(d.line)}”</p>
        <div class="small muted">New attack: ${esc(A.ARENAS[sin.id].attacks[d.phase - 1])}</div></div>`, 'cine-phase'); },
    after: () => { FX.shake(); FX.buzz([80, 40, 80]); } }
});
// Defeat: the enemy breaks apart in slow motion; a Sin's fall is a victory sequence.
const foeV4 = FX.scenes.foe;
FX.scenes.foe = Object.assign({}, foeV4, {
  html: d => { const sin = A.SIN[d.sin], f = (E.foes(sin).find(x => x.name === d.foe)) || { name: d.foe, shape: 'shade' };
    return cine(`<div class="def2 ${d.bossDefeated ? 'victory' : ''}" style="--sin:${sin.color}"><div class="def2-art">${U.foeArt(f, sin)}<i class="def2-crack"></i></div>
      <div class="eyebrow" style="color:${d.bossDefeated ? 'var(--gold)' : sin.color}">${d.bossDefeated ? 'Victory · Sin defeated' : esc(d.kind) + ' defeated'}</div>
      <h2 class="um-title sm">${letters(d.foe)}</h2><p class="small muted">${esc(d.bossDefeated ? sin.defeat : d.next ? 'Next: ' + d.next : '')}</p>${d.bossDefeated ? '<div class="sc-exp">+<b>200</b> EXP</div>' : ''}</div>`, 'cine-def'); }
});
// The familiar's big moments.
FX.scenes.familiar = { tapToClose: true, auto: 5200,
  html: d => { const f = E.familiar(); if (!f) return '';
    const t = { hatch: ['A new companion', `${f.name} hatched`, 'It will grow with every honest day you put in.'], grow: ['Your familiar grew', `${f.name} is now a ${d.stage}`, 'Your bond made it stronger.'],
      revive: ['It came back', `${f.name} returned`, 'You showed up when it mattered.'], fading: ['Your familiar is fading', `${f.name} needs you`, E.familiarMood(f).line],
      fall: ['Your familiar fell', `Farewell, ${f.name}`, 'It stayed with you as long as it could. A new egg will be waiting when you are ready.'] }[d.what] || ['', f.name, ''];
    return cine(`<div class="fam-sc fs-${esc(d.what)}"><div class="fam-sc-art">${U.familiarArt(f, { size: 180 })}</div><div class="eyebrow ${d.what === 'fall' || d.what === 'fading' ? 'red' : 'gold'}">${esc(t[0])}</div>
      <h2 class="um-title sm">${letters(t[1])}</h2><p class="small muted" style="max-width:300px;margin:8px auto 0">${esc(t[2])}</p></div>`, 'cine-fam'); },
  after: d => { if (A.sound) A.sound.play(d.what === 'fall' || d.what === 'fading' ? 'defeat' : 'famUp'); if (d.what !== 'fall' && d.what !== 'fading') FX.burst(...FX.center(), 'var(--gold)', 30); } };
})();
