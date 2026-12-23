/* ===== MODULE: art v5.1 — hand-drawn, anime-leaning characters =====
   The speaking shadows of the prologue are hooded figures with a face lost in shadow, sharp lit eyes, loose hair,
   folded cloth and a hem that frays into smoke. The Seven Sins are characters, not blobs: each has a face,
   hair, eyes, clothing and an object that tells you who they are, in that Sin's colours.
   Every line is SVG drawn for Metanoia. No generated images, no downloads. */
(() => {
let n = 0;
const uid = p => p + 'v' + (++n).toString(36);

/* ---------- shared drawing parts ---------- */
// An almond anime eye. side -1 = left, 1 = right. tilt > 0 lifts the outer corner (sharper look).
const eye = (cx, cy, side, o = {}) => {
  const w = o.w || 9, h = o.h || 4.6, t = o.tilt == null ? 1.2 : o.tilt, s = side;
  const ox = cx + s * w / 2, ix = cx - s * w / 2;               // outer and inner corners
  const shape = `M${ix} ${cy + 0.4}Q${cx - s * 0.5} ${cy - h} ${ox} ${cy - t}Q${cx + s * 0.6} ${cy + h * 0.62} ${ix} ${cy + 0.4}z`;
  const iris = o.iris || '#fff', pupil = o.pupil || '#08040c';
  const lid = o.lid ? `<path d="M${ix - s * 0.6} ${cy - 0.2}Q${cx} ${cy - h * 0.2} ${ox + s * 0.8} ${cy - t + 0.6}L${ox + s} ${cy - t - 1.6}Q${cx} ${cy - h - 1.4} ${ix - s * 0.6} ${cy - 1.8}z" fill="${o.skin || '#1a1020'}"/>` : '';
  const pupilShape = o.slit ? `<ellipse cx="${cx + s * 0.4}" cy="${cy - 0.3}" rx=".55" ry="2.1" fill="${pupil}"/>` : `<circle cx="${cx + s * 0.4}" cy="${cy - 0.3}" r="${o.small ? 0.6 : 1}" fill="${pupil}"/>`;
  return `<g class="fa-eye-g"><path d="${shape}" fill="${o.white || '#f4eef8'}" opacity="${o.glow ? 0.15 : 1}"/>
    <clipPath id="${o.id}"><path d="${shape}"/></clipPath>
    <g clip-path="url(#${o.id})"><circle class="fa-eye" cx="${cx + s * 0.4}" cy="${cy - 0.3}" r="${o.r || 2.5}" fill="${iris}"/>${pupilShape}
      <circle cx="${cx + s * 0.4 - 0.9}" cy="${cy - 1.4}" r=".75" fill="#fff"/><circle cx="${cx + s * 0.4 + 0.8}" cy="${cy + 0.6}" r=".35" fill="#fff" opacity=".8"/></g>
    <path d="M${ix - s * 0.4} ${cy - 0.1}Q${cx - s * 0.5} ${cy - h - 0.3} ${ox + s * 1.6} ${cy - t - 1.1}" fill="none" stroke="${o.line || '#07030a'}" stroke-width="${o.lash || 1.25}" stroke-linecap="round"/>
    ${lid}</g>`;
};
const brow = (cx, cy, side, angle, col, wgt = 1.1) => `<path d="M${cx - side * 4.2} ${cy + angle * 0.4}Q${cx} ${cy - 1.2} ${cx + side * 4.6} ${cy - angle}" fill="none" stroke="${col}" stroke-width="${wgt}" stroke-linecap="round"/>`;
const FACE = 'M50 19c-11.4 0-18.8 8.6-18.8 21 0 8.8 3.5 16.3 9.3 21.8L50 69.6l9.5-7.8c5.8-5.5 9.3-13 9.3-21.8 0-12.4-7.4-21-18.8-21z';

/* ---------- a speaking shadow from the prologue ---------- */
// Five figures, each with its own hood, height, hair and hand. Classes eye and mouth keep the talking animation.
const SHADOW_KIT = [
  { t: 3, peak: 6, wide: 27, hem: 158, hair: [[38, 33, -4, 30], [42, 31, -2, 22], [61, 33, 4, 26]], hand: null, horns: false },
  { t: 6, peak: 2, wide: 28, hem: 166, hair: [[37, 36, -6, 36], [40, 34, -3, 28], [63, 35, 5, 34], [59, 33, 2, 20]], hand: 'right', horns: false },
  { t: 1, peak: 9, wide: 26, hem: 162, hair: [[39, 32, -3, 24], [61, 32, 3, 24]], hand: null, horns: true },
  { t: 8, peak: 1, wide: 25, hem: 154, hair: [[38, 35, -5, 40], [41, 34, -1, 34], [62, 35, 5, 38]], hand: 'left', horns: false },
  { t: 4, peak: 5, wide: 26.5, hem: 160, hair: [[37, 34, -4, 28], [60, 33, 3, 30], [56, 32, 1, 16]], hand: null, horns: false }
];
// A torn hem from left to right.
const hemPath = (y, seed) => { let d = ''; const steps = 14; for (let j = 1; j <= steps; j++) { const x = 14 + j * (72 / steps), dy = (((j * 7 + seed * 3) % 5) * 2.2) + (j % 2 ? 7 : -2); d += `L${x.toFixed(1)} ${(y + dy).toFixed(1)}`; } return d; };
U.shadowFigure = (i) => {
  const k = SHADOW_KIT[i % SHADOW_KIT.length], g = uid('sg'), r = uid('sr'), bl = uid('sb'), e1 = uid('se'), e2 = uid('se');
  const t = k.t, w = k.wide, L = 50 - w, R = 50 + w;
  const hood = `M50 ${t}C${50 - 9 + k.peak} ${t + 3} ${L + 1} ${t + 18} ${L} ${t + 38}C${L - 1} ${t + 48} ${L + 2} ${t + 56} ${L + 3} ${t + 62}C${L + 12} ${t + 66} ${50 - 6} ${t + 74} 50 ${t + 76}C${50 + 6} ${t + 74} ${R - 12} ${t + 66} ${R - 3} ${t + 62}C${R - 2} ${t + 56} ${R + 1} ${t + 48} ${R} ${t + 38}C${R - 1} ${t + 18} ${50 + 9 - k.peak} ${t + 3} 50 ${t}z`;
  const cloak = `M${L + 2} ${t + 52}C${L - 8} ${t + 62} 16 ${t + 70} 15 96C13 118 13 140 14 ${k.hem}${hemPath(k.hem, i)}C87 140 87 118 85 96C84 ${t + 70} ${R + 8} ${t + 62} ${R - 2} ${t + 52}z`;
  // Side locks: tapered, filled strands with a thin rim of light, the way anime hair reads.
  const lock = (x, y, dx, len, w2) => `M${x - w2} ${y}Q${x + dx * 0.4 - w2} ${y + len * 0.55} ${x + dx} ${y + len}Q${x + dx * 0.45 + w2 * 0.6} ${y + len * 0.5} ${x + w2} ${y}z`;
  const hair = k.hair.map(([x, y, dx, len], j) => `<path d="${lock(x, y + t - 3, dx, len, 1.9 - j * 0.2)}" fill="#1d0f23"/><path d="M${x + 0.4} ${y + t - 3}Q${x + dx * 0.4} ${y + t - 3 + len * 0.55} ${x + dx} ${y + t - 3 + len}" fill="none" stroke="#ff9db4" stroke-opacity=".22" stroke-width=".5"/>`).join('');
  // Spiky bangs falling over the hidden face.
  const bangs = (() => { const tips = [[34, 15], [38.5, 21], [43, 17], [47.5, 24], [52, 18], [56.5, 23], [61, 16], [65, 13]]; let d = `M31 ${t + 22}`;
    tips.forEach(([x, len], j) => { const ln = len - ((j + i) % 3) * 2; d += `Q${x - 1.6} ${t + 18 + ln * 0.5} ${x} ${t + 14 + ln}Q${x + 0.8} ${t + 18 + ln * 0.4} ${x + 2.2} ${t + 18}`; });
    d += `L69 ${t + 22}C66 ${t + 12} 59 ${t + 8} 50 ${t + 8}S34 ${t + 12} 31 ${t + 22}z`;
    return `<path d="${d}" fill="#1a0d20"/><path d="${d}" fill="none" stroke="#ff9db4" stroke-opacity=".16" stroke-width=".45"/>`; })();
  const horns = k.horns ? `<path d="M36 ${t + 16}c-6-6-8-13-5-19 1 6 5 10 10 13z" fill="#0a050c" stroke="#ff3d6e" stroke-opacity=".35" stroke-width=".6"/><path d="M64 ${t + 16}c6-6 8-13 5-19-1 6-5 10-10 13z" fill="#0a050c" stroke="#ff3d6e" stroke-opacity=".35" stroke-width=".6"/>` : '';
  const hand = k.hand ? (() => { const s = k.hand === 'right' ? 1 : -1, bx = 50 + s * 22;
    return `<path d="M${bx} 98c${s * 6}-6 ${s * 10}-14 ${s * 12}-22" fill="none" stroke="#140a17" stroke-width="7" stroke-linecap="round"/>
      <g fill="none" stroke="#1e1022" stroke-width="2" stroke-linecap="round"><path d="M${bx + s * 12} 76l${s * 2}-9"/><path d="M${bx + s * 13} 77l${s * 5}-7"/><path d="M${bx + s * 12} 78l${s * 7}-3"/><path d="M${bx + s * 10} 76l${-s * 1}-8"/></g>
      <g fill="none" stroke="#ff3d6e" stroke-opacity=".35" stroke-width=".5"><path d="M${bx + s * 12} 76l${s * 2}-9"/><path d="M${bx + s * 13} 77l${s * 5}-7"/></g>`; })() : '';
  const folds = [[34, t + 72, -6, k.hem - t - 74], [44, t + 70, -2, k.hem - t - 64], [58, t + 70, 3, k.hem - t - 66], [67, t + 74, 7, k.hem - t - 80]].map(([x, y, dx, len]) => `<path d="M${x} ${y}q${dx} ${len * 0.5} ${dx * 1.6} ${len}" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="1.4"/><path d="M${x + 1.4} ${y}q${dx} ${len * 0.5} ${dx * 1.6} ${len}" fill="none" stroke="#ff5c88" stroke-opacity=".07" stroke-width="1"/>`).join('');
  const smoke = [0, 1, 2, 3, 4].map(j => `<ellipse class="sh-smoke" style="--k:${j}" cx="${20 + j * 15}" cy="${k.hem + 6 + (j % 2) * 3}" rx="${10 - (j % 3)}" ry="4.5" fill="#1a0d1d" opacity=".6"/>`).join('');
  const ey = (x, s, id) => eye(x, t + 43, s, { id, iris: '#ff3d6e', white: '#ff3d6e', glow: true, tilt: 2.8, w: 10.5, h: 4.2, r: 2.7, slit: true, line: '#ff6b8e', lash: 0.8 }).replace('class="fa-eye"', 'class="eye"');
  return `<svg viewBox="0 -2 100 176" aria-hidden="true"><defs>
    <linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="170"><stop offset="0" stop-color="#261729"/><stop offset=".35" stop-color="#120a16"/><stop offset="1" stop-color="#030205"/></linearGradient>
    <radialGradient id="${r}" cx="50%" cy="30%" r="40%"><stop offset="0" stop-color="#ff3d6e" stop-opacity=".2"/><stop offset="1" stop-color="#ff3d6e" stop-opacity="0"/></radialGradient>
    <filter id="${bl}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.4"/></filter></defs>
    <ellipse cx="50" cy="50" rx="44" ry="50" fill="url(#${r})"/>
    <g filter="url(#${bl})">${smoke}</g>
    ${horns}
    <path d="${cloak}" fill="url(#${g})"/><path d="${cloak}" fill="none" stroke="#ff3d6e" stroke-opacity=".22" stroke-width=".7"/>
    ${folds}
    <path d="${hood}" fill="url(#${g})"/><path d="${hood}" fill="none" stroke="#ff3d6e" stroke-opacity=".3" stroke-width=".8"/>
    <path d="M50 ${t + 9}c-12 1-19 12-19 24 0 9 3 16 8 21 3 3 7 4 11 4s8-1 11-4c5-5 8-12 8-21 0-12-7-23-19-24z" fill="#020103"/>
    <path d="M33 ${t + 30}c4-9 10-13 17-13s13 4 17 13c-4-4-9-6-17-6s-13 2-17 6z" fill="#190d1c"/>
    ${ey(42.5, -1, e1)}${ey(57.5, 1, e2)}
    ${bangs}${hair}
    <path d="M36 ${t + 47}q6 2 11 0M53 ${t + 47}q5 2 11 0" fill="none" stroke="#ff3d6e" stroke-opacity=".35" stroke-width=".5"/>
    <ellipse class="mouth" cx="50" cy="${t + 56}" rx="4" ry="1.1"/>
    ${hand}
    <path d="M${L + 4} ${t + 62}c-6 24-9 56-9 ${k.hem - t - 66}" fill="none" stroke="#ff9db4" stroke-opacity=".1" stroke-width="1.6"/></svg>`;
};
/* ---------- the Seven Sins ---------- */
// Each entry draws back hair, body and clothing, front hair and the details. Coordinates sit in the creature frame.
const SIN_KIT = {
  sloth: { // Vel'Drowse: wrapped in a heavy blanket cloak, hair over one eye, eyes half closed, a sand-glass on a cord.
    eyes: { tilt: 0.2, lid: true, h: 4.2 }, brow: 0.4,
    back: (h) => `<path d="M30 34c-6 18-6 38 0 58l10-6c-4-18-4-34 2-50z" fill="${h[1]}"/><path d="M70 34c6 18 6 38 0 58l-10-6c4-18 4-34-2-50z" fill="${h[1]}"/>`,
    body: (h, sh) => `<path d="M8 136c0-30 8-52 26-60 8-3 24-3 32 0 18 8 26 30 26 60z" fill="${sh}"/>
      <path d="M8 136c2-26 10-46 24-56l18 22 18-22c14 10 22 30 24 56z" fill="${h[1]}"/>
      <path d="M22 84c6 8 18 14 28 14s22-6 28-14c-2 10-12 22-28 22S24 94 22 84z" fill="${h[0]}" opacity=".35"/>
      <path d="M26 96c4 14 4 26 2 40M40 104c2 10 2 22 1 32M60 104c-2 10-2 22-1 32M74 96c-4 14-4 26-2 40" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="1.4"/>
      <path d="M50 76v22" stroke="${h[2]}" stroke-width=".8"/><path d="M45 98h10l-4 6 4 6H45l4-6z" fill="none" stroke="${h[2]}" stroke-width="1.1"/><path d="M48 108h4" stroke="${h[0]}" stroke-width="1.6"/>`,
    front: (h) => `<path d="M31 40c0-15 8-24 19-24 12 0 20 8 20 22-4-6-9-9-14-10 2 4 2 9 0 13-3-6-8-10-14-11-2 8-6 14-11 18z" fill="${h[1]}"/>
      <path d="M50 16c-6 4-10 12-10 22 4-3 7-8 8-14 1 6 4 10 8 12-1-8-3-14-6-20z" fill="${h[0]}" opacity=".45"/>
      <path d="M56 24c4 8 4 20-2 30" fill="none" stroke="${h[2]}" stroke-opacity=".3" stroke-width=".8"/>`,
    extra: (h) => `<path d="M38 62c4 2 8 3 12 3" fill="none" stroke="${h[2]}" stroke-opacity=".5" stroke-width=".8"/><text x="66" y="22" font-size="7" fill="${h[2]}" opacity=".7" font-family="Georgia,serif" font-style="italic">z</text><text x="72" y="14" font-size="5" fill="${h[2]}" opacity=".5" font-family="Georgia,serif" font-style="italic">z</text>`
  },
  gluttony: { // Gorvak: a broad brute, short spiked hair, a wide grin full of teeth, chains and a bib of armour.
    eyes: { tilt: 0.4, h: 4.8, w: 8, small: true, r: 2.2 }, brow: 2.4, face: 'M50 20c-13 0-21 9-21 21 0 9 2 15 6 20l15 10 15-10c4-5 6-11 6-20 0-12-8-21-21-21z',
    back: () => '',
    body: (h, sh) => `<path d="M-4 136c0-34 10-56 30-64 14-5 34-5 48 0 20 8 30 30 30 64z" fill="${sh}"/>
      <path d="M20 80c8-6 18-8 30-8s22 2 30 8l4 56H16z" fill="${h[1]}"/>
      <path d="M30 84h40l-4 30H34z" fill="${h[0]}" opacity=".5"/><path d="M34 92h32M35 100h30M36 108h28" stroke="#000" stroke-opacity=".4"/>
      <g fill="none" stroke="${h[2]}" stroke-opacity=".6" stroke-width="1.6"><ellipse cx="18" cy="96" rx="3" ry="4.5"/><ellipse cx="22" cy="104" rx="3" ry="4.5"/><ellipse cx="26" cy="112" rx="3" ry="4.5"/><ellipse cx="82" cy="96" rx="3" ry="4.5"/><ellipse cx="78" cy="104" rx="3" ry="4.5"/></g>
      <path d="M6 82c4-6 10-10 16-10l-2 12c-6 0-10 2-14 4z" fill="${h[0]}"/><path d="M94 82c-4-6-10-10-16-10l2 12c6 0 10 2 14 4z" fill="${h[0]}"/>`,
    front: (h) => `<path d="M29 38l3-14 5 8 4-14 5 10 4-14 4 13 5-11 4 13 5-8 3 15c-6-5-13-7-21-7s-15 2-21 9z" fill="${h[1]}"/>
      <path d="M41 18l5 10 4-14" fill="none" stroke="${h[0]}" stroke-opacity=".6" stroke-width="1"/>`,
    extra: (h) => `<path d="M37 56c8 7 18 7 26 0-1 7-6 11-13 11s-12-4-13-11z" fill="#120404"/>
      <path d="M38 56.5l2.2 3.6 2.2-3.2 2.4 3.6 2.4-3.4 2.6 3.8 2.6-3.6 2.4 3.4 2.4-3.6 2.2 3.2 2.2-3.6" fill="#fff4e6" stroke="#fff4e6" stroke-width=".4" stroke-linejoin="round"/>
      <path d="M42 64l2-2.6 2 2.4 2-2.6 2 2.6 2-2.6 2 2.4 2-2.6 2 2.6" fill="none" stroke="#fff4e6" stroke-width=".8"/>
      <path d="M33 50l4 2M67 50l-4 2" stroke="${h[0]}" stroke-opacity=".5"/>`
  },
  greed: { // Mammora: slick hair with gold pins, a coin monocle, a high collar and a coat lined with coins.
    eyes: { tilt: 1.8, h: 4.2 }, brow: 1.6, monocle: true,
    back: (h) => `<path d="M31 38c-3 12-2 22 2 30l6-4c-3-8-3-16-1-24z" fill="${h[1]}"/><path d="M69 38c3 12 2 22-2 30l-6-4c3-8 3-16 1-24z" fill="${h[1]}"/>`,
    body: (h, sh) => `<path d="M6 136c2-30 12-50 28-58 10-4 22-4 32 0 16 8 26 28 28 58z" fill="${sh}"/>
      <path d="M34 66c-6 6-10 14-10 22l14 8 12-18 12 18 14-8c0-8-4-16-10-22l-16 12z" fill="${h[0]}"/>
      <path d="M38 96l12-18 12 18-6 40H44z" fill="#f6efe0" opacity=".9"/><path d="M50 80v56" stroke="${h[1]}" stroke-width="1.4"/>
      <g fill="${h[0]}"><circle cx="50" cy="104" r="1.6"/><circle cx="50" cy="114" r="1.6"/><circle cx="50" cy="124" r="1.6"/></g>
      <path d="M14 112c6-2 12-2 18 0M68 112c6-2 12-2 18 0" stroke="${h[0]}" stroke-opacity=".7" stroke-width="1.2"/>
      <g fill="none" stroke="${h[0]}" stroke-width="1.1"><circle cx="20" cy="124" r="4"/><circle cx="80" cy="124" r="4"/></g>`,
    front: (h) => `<path d="M31 38c1-14 9-21 19-21s19 7 19 20c-6-6-14-9-22-8-6 1-11 4-16 9z" fill="${h[1]}"/>
      <path d="M36 28c6-6 14-8 24-6" fill="none" stroke="${h[2]}" stroke-opacity=".5" stroke-width="1.2"/>
      <path d="M60 22l6-4 2 2-6 5z" fill="${h[0]}"/><circle cx="66" cy="18" r="2.2" fill="${h[0]}"/>`,
    extra: (h) => `<circle cx="58" cy="43.6" r="6" fill="none" stroke="${h[0]}" stroke-width="1.4"/><path d="M64 45c4 6 6 14 4 22" fill="none" stroke="${h[0]}" stroke-width=".7"/>
      <path d="M44 60c4 2 9 2 13-1" fill="none" stroke="#07030a" stroke-width="1"/><circle cx="31" cy="52" r="2" fill="${h[0]}"/><circle cx="69" cy="52" r="2" fill="${h[0]}"/>`
  },
  envy: { // Viridia: a long braid that turns into a serpent, slit pupils, a mask over the mouth, scale shoulders.
    eyes: { tilt: 2.4, slit: true, h: 4 }, brow: 2,
    back: (h) => `<path d="M64 30c12 10 16 30 10 52-4 16 2 28 12 34-12 2-20-8-20-22 0-14 6-30-2-48z" fill="${h[1]}"/>
      <path d="M68 52c4 4 6 8 6 12M70 70c3 3 4 7 3 11M70 88c3 3 5 6 6 10" fill="none" stroke="${h[0]}" stroke-opacity=".5" stroke-width="1.4"/>
      <path d="M86 116c4-2 8 0 10 4-3 2-6 2-9 0z" fill="${h[0]}"/><circle cx="92" cy="117" r=".8" fill="#fff"/>`,
    body: (h, sh) => `<path d="M8 136c0-30 10-50 26-58 10-4 22-4 32 0 16 8 26 28 26 58z" fill="${sh}"/>
      <path d="M8 96c2-12 10-20 22-22l4 16c-10 0-18 4-26 6zM92 96c-2-12-10-20-22-22l-4 16c10 0 18 4 26 6z" fill="${h[0]}"/>
      <path d="M12 90c4-2 8-3 12-3M14 84c4-2 7-3 11-3M88 90c-4-2-8-3-12-3M86 84c-4-2-7-3-11-3" stroke="${h[1]}" stroke-width="1"/>
      <path d="M36 80l14 56 14-56c-4-2-9-3-14-3s-10 1-14 3z" fill="${h[1]}"/><path d="M50 80v56" stroke="${h[0]}" stroke-opacity=".6"/>`,
    front: (h) => `<path d="M31 42c-1-16 8-26 20-26 11 0 19 8 19 22l-6-7c-2 5-6 8-11 9 1-4 0-8-2-11-3 6-9 10-16 11-1 1-3 1-4 2z" fill="${h[1]}"/>
      <path d="M38 22c6-4 14-4 20 0" fill="none" stroke="${h[2]}" stroke-opacity=".35" stroke-width="1"/>`,
    extra: (h) => `<path d="M37 52c6 1 9 3 13 3s7-2 13-3c0 8-5 15-13 15s-13-7-13-15z" fill="${h[1]}" stroke="${h[0]}" stroke-width=".8"/>
      <path d="M40 56c3 2 7 3 10 3s7-1 10-3M42 61c3 1 5 2 8 2s5-1 8-2" fill="none" stroke="${h[0]}" stroke-opacity=".6" stroke-width=".6"/>`
  },
  wrath: { // Ignar: flame-shaped hair, short horns, a scar over one eye, burning eyes and a cracked armoured collar.
    eyes: { tilt: 2.6, h: 3.8, w: 8.6 }, brow: 3.2, browW: 1.6,
    back: (h) => `<path d="M30 40c-6-8-6-20 0-28 0 8 4 12 8 14-2-10 2-20 10-24-2 8 0 14 4 16 2-8 8-14 16-14-4 6-4 12-2 16 4-4 10-4 14 0-4 2-6 6-6 10 4 0 8 2 8 6-6 0-10 2-12 6z" fill="${h[1]}"/>`,
    body: (h, sh) => `<path d="M4 136c0-32 12-54 30-62 10-4 22-4 32 0 18 8 30 30 30 62z" fill="${sh}"/>
      <path d="M22 76l12-6 16 10 16-10 12 6 8 18-14 6-6-10-16 10-16-10-6 10-14-6z" fill="${h[1]}" stroke="${h[0]}" stroke-width=".9"/>
      <path d="M30 80l6 10 4-6M70 80l-6 10-4-6M48 84l2 10 2-10" fill="none" stroke="${h[0]}" stroke-width="1"/>
      <path d="M38 100l12 36 12-36" fill="none" stroke="${h[0]}" stroke-opacity=".5" stroke-width="1.2"/>`,
    front: (h) => `<path d="M30 40c2-14 10-24 20-24 12 0 20 10 20 24l-5-6-1 7-5-9-3 7-4-10-4 9-3-8-3 8-4-7-2 8z" fill="${h[1]}"/>
      <path d="M34 22l-6-12 10 6M66 22l6-12-10 6" fill="${h[1]}" stroke="${h[0]}" stroke-width=".8"/>
      <path d="M38 30c-2 6-4 10-8 12M62 30c2 6 4 10 8 12" fill="none" stroke="${h[0]}" stroke-opacity=".55" stroke-width="1"/>`,
    extra: (h) => `<path d="M60 34l-4 18" stroke="${h[2]}" stroke-width="1" stroke-opacity=".8"/><path d="M42 61c5-2 11-2 16 0" fill="none" stroke="#07030a" stroke-width="1.3"/>
      <path d="M44 61l1.2 1.8 1.2-1.6M53.6 61l1.2 1.8 1.2-1.6" fill="#fff" />`
  },
  lust: { // Luxar: a masquerade mask, long wavy hair, a high-collared coat with ribbons and a rose. Elegant, never revealing.
    eyes: { tilt: 1.4, h: 4.4 }, brow: 1, mask: true,
    back: (h) => `<path d="M30 36c-8 16-10 36-6 52 2 10 6 18 4 28 8-6 10-16 8-26-2-12-2-30 4-44z" fill="${h[1]}"/><path d="M70 36c8 16 10 36 6 52-2 10-6 18-4 28-8-6-10-16-8-26 2-12 2-30-4-44z" fill="${h[1]}"/>
      <path d="M28 52c-3 12-2 24 2 36M72 52c3 12 2 24-2 36" fill="none" stroke="${h[0]}" stroke-opacity=".35" stroke-width="1"/>`,
    body: (h, sh) => `<path d="M10 136c0-28 10-48 26-56 10-4 18-4 28 0 16 8 26 28 26 56z" fill="${sh}"/>
      <path d="M38 64c-4 6-6 12-6 18l18 10 18-10c0-6-2-12-6-18l-12 12z" fill="${h[0]}"/>
      <path d="M32 82l18 10 18-10v54H32z" fill="${h[1]}"/><path d="M50 92v44" stroke="${h[0]}" stroke-opacity=".6"/>
      <path d="M50 92c-6-4-12-2-14 2 4 2 10 2 14-2zM50 92c6-4 12-2 14 2-4 2-10 2-14-2z" fill="${h[0]}"/><path d="M48 94l-6 16M52 94l6 16" stroke="${h[0]}" stroke-width="1.4" stroke-linecap="round"/>
      <circle cx="26" cy="104" r="4" fill="${h[0]}"/><path d="M24 102c2 1 4 1 4 3M26 108v10" fill="none" stroke="${h[1]}" stroke-width="1"/>`,
    front: (h) => `<path d="M31 40c0-15 8-24 19-24 12 0 20 9 19 24-3-7-8-12-14-13-1 4-4 7-8 9 0-3 0-6-2-8-4 6-9 10-14 12z" fill="${h[1]}"/>
      <path d="M44 20c-6 4-9 10-10 18M58 20c4 4 7 10 8 18" fill="none" stroke="${h[2]}" stroke-opacity=".3" stroke-width="1"/>`,
    extra: (h) => `<path d="M33 42c4-4 9-5 13-3 2 1 3 2 4 2s2-1 4-2c4-2 9-1 13 3-2 5-6 8-11 8-3 0-5-2-6-3-1 1-3 3-6 3-5 0-9-3-11-8z" fill="${h[1]}" stroke="${h[0]}" stroke-width=".9"/>
      <path d="M33 42l-5-4M67 42l5-4" stroke="${h[0]}" stroke-width=".9"/><path d="M45 60c3 1.5 7 1.5 10 0" fill="none" stroke="#07030a" stroke-width=".9"/>`
  },
  pride: { // Superbia: a crown of light, long straight hair, one eye closed in contempt, a regal high collar and light wings.
    eyes: { tilt: 1.2, h: 4.6 }, brow: 0.8, closedRight: true,
    back: (h) => `<g opacity=".55" fill="none" stroke="${h[0]}" stroke-width="1"><path d="M30 70C10 60 -2 40 -4 20c10 12 20 20 32 24"/><path d="M28 78C6 74 -6 60 -10 44c12 10 24 16 36 18"/><path d="M70 70c20-10 32-30 34-50-10 12-20 20-32 24"/><path d="M72 78c22-4 34-18 38-34-12 10-24 16-36 18"/></g>
      <path d="M30 36c-6 24-8 52-4 100h12c-4-40-4-70 0-96zM70 36c6 24 8 52 4 100H62c4-40 4-70 0-96z" fill="${h[1]}"/>`,
    body: (h, sh) => `<path d="M10 136c0-28 10-48 26-56 10-4 18-4 28 0 16 8 26 28 26 56z" fill="${sh}"/>
      <path d="M34 60l-6 16 22 12 22-12-6-16-16 14z" fill="${h[0]}" opacity=".9"/><path d="M28 76l22 12 22-12" fill="none" stroke="${h[2]}" stroke-width=".8"/>
      <path d="M36 86l14 50 14-50-14 8z" fill="#eaf6ff" opacity=".85"/><circle cx="50" cy="98" r="3" fill="${h[0]}"/>`,
    front: (h) => `<path d="M31 42c0-16 8-25 19-25 12 0 19 9 19 25-3-8-8-13-14-15-3 3-8 5-14 5-4 2-7 6-10 10z" fill="${h[1]}"/>
      <path d="M50 17c-4 6-5 12-4 18M57 19c2 6 2 12 0 18" fill="none" stroke="${h[2]}" stroke-opacity=".35" stroke-width=".9"/>
      <path class="cr-crown" d="M35 16l4-10 5 7 6-11 6 11 5-7 4 10c-5-2-10-3-15-3s-10 1-15 3z" fill="${h[2]}" stroke="${h[0]}" stroke-width=".8"/>`,
    extra: (h) => `<path d="M44 61c4 1 8 0 11-2" fill="none" stroke="#07030a" stroke-width=".9"/>`
  }
};
U.sinPortrait = (sinId, o = {}) => {
  const d = A.SIN_ID[sinId]; if (!d || !SIN_KIT[sinId]) return null;
  const k = SIN_KIT[sinId], h = d.hue, sk = uid('sk'), sh = uid('cl'), au = uid('au'), bl = uid('bl'), e1 = uid('e'), e2 = uid('e');
  const skinTop = '#2a2230', skinBot = '#120d16', shade = `url(#${sh})`;
  const eo = Object.assign({ iris: h[2], white: '#f6f0fb', skin: skinTop }, k.eyes || {});
  const leftEye = eye(42, 44, -1, Object.assign({ id: e1 }, eo));
  const rightEye = k.closedRight ? `<path d="M53.5 44.6q4.5 2.2 9-1.4" fill="none" stroke="#07030a" stroke-width="1.3" stroke-linecap="round"/><path d="M62 43.4l1.8-1.2" stroke="#07030a" stroke-width="1"/>` : eye(58, 44, 1, Object.assign({ id: e2 }, eo));
  const sig = d.sigil;
  return `<svg class="creature sin-portrait cr-m-${d.motion} ${o.boss !== false ? 'cr-boss' : ''} ${o.cls || ''}" style="--h0:${h[0]};--h1:${h[1]};--h2:${h[2]}" viewBox="-10 -14 120 150" role="img" aria-label="${esc(o.label || (A.SIN[sinId] && A.SIN[sinId].name) || sinId)}">
  <defs>
    <linearGradient id="${sk}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${skinTop}"/><stop offset="1" stop-color="${skinBot}"/></linearGradient>
    <linearGradient id="${sh}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${h[1]}"/><stop offset="1" stop-color="#030205"/></linearGradient>
    <radialGradient id="${au}" cx="50%" cy="40%" r="55%"><stop offset="0" stop-color="${h[0]}" stop-opacity=".5"/><stop offset="1" stop-color="${h[0]}" stop-opacity="0"/></radialGradient>
    <filter id="${bl}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter></defs>
  <g class="cr-halo" stroke="${h[0]}" fill="none" opacity=".45"><circle cx="50" cy="52" r="56" stroke-dasharray="1.5 6"/>${sig ? `<g transform="translate(26 -12) scale(.48)" stroke-width="3">${sig}</g>` : ''}</g>
  <ellipse class="cr-aura" cx="50" cy="60" rx="56" ry="64" fill="url(#${au})"/>
  <g class="cr-body">
    ${k.back(h)}
    ${k.body(h, shade)}
    <path d="M44 62v14c2 2 4 3 6 3s4-1 6-3V62z" fill="${skinBot}"/><path d="M44 70c4 3 8 3 12 0" fill="none" stroke="#000" stroke-opacity=".5"/>
    <path d="${k.face || FACE}" fill="url(#${sk})"/>
    <path d="${k.face || FACE}" fill="none" stroke="${h[0]}" stroke-opacity=".55" stroke-width=".8"/>
    <path d="M36 52c3 8 8 13 14 15" fill="none" stroke="${h[0]}" stroke-opacity=".25" stroke-width="1.2"/>
    ${brow(42, 37.5, -1, k.brow, '#07030a', k.browW)}${brow(58, 37.5, 1, k.brow, '#07030a', k.browW)}
    ${k.mask ? '' : leftEye + rightEye}
    <path d="M50 46v6l-1.2 1" fill="none" stroke="#000" stroke-opacity=".45" stroke-width=".7"/>
    ${k.front(h)}
    ${k.extra(h)}
    ${k.mask ? leftEye.replace(/<path d="M[^"]*" fill="#f6f0fb" opacity="1"\/>/, '') + rightEye.replace(/<path d="M[^"]*" fill="#f6f0fb" opacity="1"\/>/, '') : ''}
    <g class="cr-sigil" transform="translate(44 112) scale(.12)" fill="none" stroke="${h[0]}" stroke-width="6" stroke-linecap="round">${sig}</g>
  </g></svg>`;
};
// Sin bosses use their portrait everywhere a boss is drawn; their minions keep the creature bodies.
const creatureB = U.creature;
U.creature = (shape, sinId, o = {}) => (o.boss && sinId && SIN_KIT[sinId] && U.sinPortrait(sinId, o)) || creatureB(shape, sinId, o);
})();
