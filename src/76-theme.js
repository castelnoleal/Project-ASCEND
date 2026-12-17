/* ===== MODULE: Look & theme (v5.1) =====
   The player picks a theme or builds their own: accent colour, base tint, font, corners, panels, spacing and background.
   The theme engine recolours the whole stylesheet by colour family (accent, panels, text) so every screen follows,
   not only the parts that use variables. Everything stays on the device. */
(() => {
const st = () => A.state;
const TH = A.theme = {};
TH.PRESETS = {
  system: { name: 'System', note: 'Ink navy, cyan light. The original.', accent: '#4fc3ff', base: 'navy', font: 'sans', corners: 'soft', panel: 'frame', density: 'normal', bg: 'glow' },
  monarch: { name: 'Monarch', note: 'Black glass, violet edge.', accent: '#a98bff', base: 'black', font: 'cond', corners: 'cut', panel: 'frame', density: 'normal', bg: 'plain' },
  ember: { name: 'Ember', note: 'Warm charcoal, hot orange.', accent: '#ff8a3d', base: 'charcoal', font: 'sans', corners: 'sharp', panel: 'solid', density: 'normal', bg: 'scan' },
  jade: { name: 'Jade Hunter', note: 'Deep forest, jade light.', accent: '#3ee0a6', base: 'forest', font: 'mono', corners: 'cut', panel: 'outline', density: 'compact', bg: 'grid' },
  crimson: { name: 'Crimson Gate', note: 'Dark wine, red signal.', accent: '#ff4f6d', base: 'wine', font: 'serif', corners: 'sharp', panel: 'frame', density: 'normal', bg: 'glow' },
  steel: { name: 'Steel', note: 'Graphite and white. No colour.', accent: '#e8edf2', base: 'graphite', font: 'cond', corners: 'sharp', panel: 'outline', density: 'normal', bg: 'plain' }
};
// Base tints: the hue and strength of the dark panels and the background.
TH.BASES = { navy: ['Navy', 216, 1], black: ['Black', 250, 0.25], charcoal: ['Charcoal', 25, 0.28], forest: ['Forest', 160, 0.6], wine: ['Wine', 345, 0.55], graphite: ['Graphite', 215, 0.12], plum: ['Plum', 280, 0.6] };
TH.FONTS = { sans: ['Clean', 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif', ''],
  cond: ['Condensed', '"Roboto Condensed","Arial Narrow",sans-serif-condensed,system-ui,sans-serif', ''],
  mono: ['Terminal', 'ui-monospace,"SF Mono","Roboto Mono",monospace', ''],
  serif: ['Classic', 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif', 'Georgia,"Noto Serif","Times New Roman",serif'] };
TH.CORNERS = { sharp: 'Sharp', cut: 'Cut', soft: 'Soft', round: 'Round' };
TH.PANELS = { frame: 'Framed', solid: 'Solid', outline: 'Outline', glass: 'Glass' };
TH.DENSITY = { compact: 'Compact', normal: 'Normal', roomy: 'Roomy' };
TH.BGS = { glow: 'Glow', grid: 'Grid', scan: 'Scanlines', plain: 'Plain' };
TH.ACCENTS = ['#4fc3ff', '#a98bff', '#ff8a3d', '#3ee0a6', '#ff4f6d', '#f0c674', '#e8edf2', '#5b8cff', '#ff6fb5'];

TH.def = () => Object.assign({ preset: 'system' }, TH.PRESETS.system);
TH.clean = t => {
  const d = TH.def(), o = Object.assign({}, d, t && typeof t === 'object' ? t : {});
  if (!/^#[0-9a-f]{6}$/i.test(o.accent)) o.accent = d.accent;
  ['base', 'font', 'corners', 'panel', 'density', 'bg'].forEach(k => { const set = { base: TH.BASES, font: TH.FONTS, corners: TH.CORNERS, panel: TH.PANELS, density: TH.DENSITY, bg: TH.BGS }[k]; if (!set[o[k]]) o[k] = d[k]; });
  if (o.preset !== 'custom' && !TH.PRESETS[o.preset]) o.preset = 'custom';
  return { preset: o.preset, accent: o.accent.toLowerCase(), base: o.base, font: o.font, corners: o.corners, panel: o.panel, density: o.density, bg: o.bg };
};

/* ---------- colour maths ---------- */
const hex2 = h => { h = h.replace('#', ''); if (h.length <= 4) h = h.split('').map(c => c + c).join(''); return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: h.length === 8 ? h.slice(6, 8) : '' }; };
const toHsl = ({ r, g, b }) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
  if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return { h, s, l }; };
const toHex = (h, s, l) => { s = A.clamp(s, 0, 1); l = A.clamp(l, 0, 1); const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return '#' + [f(0), f(8), f(4)].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join(''); };
TH.hsl = h => toHsl(hex2(h));
TH.lum = h => { const { r, g, b } = hex2(h), c = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b); };
// Map one colour of the original stylesheet into the theme. Gold, red, green and Sin colours keep their meaning.
TH.mapColor = (hx, t) => {
  const c = hex2(hx), { h, s, l } = toHsl(c), acc = TH.hsl(t.accent), base = TH.BASES[t.base];
  const blue = h >= 188 && h <= 228;
  if (!blue || (s < 0.12 && l > 0.2 && l < 0.97)) return null;
  let out;
  if (l < 0.3) out = toHex(base[1], Math.min(1, s * base[2]), l);                         // panels and background
  else if (l > 0.78) out = toHex(acc.s < 0.15 ? base[1] : acc.h, Math.min(s, acc.s < 0.15 ? 0.08 : 0.55), l); // pale text
  else if (s < 0.4) out = toHex(base[1], Math.min(1, s * Math.max(base[2], 0.35)), l);    // muted greys
  else out = toHex(acc.h, acc.s < 0.15 ? acc.s : Math.min(1, s * (acc.s / 0.85 || 1)), A.clamp(l + (acc.l - 0.62) * 0.8, 0.12, 0.96)); // accent family
  return out + c.a;
};
TH.recolor = (css, t) => css.replace(/#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/g, (m) => TH.mapColor(m, t) || m);

/* ---------- applying ---------- */
TH.current = () => TH.clean(st() && st().settings && st().settings.theme);
TH.apply = (t = TH.current()) => {
  const style = document.querySelector('style'); if (!style) return;
  if (TH._css0 == null) TH._css0 = style.textContent;
  const sys = t.accent === TH.PRESETS.system.accent && t.base === 'navy';
  style.textContent = sys ? TH._css0 : TH.recolor(TH._css0, t);
  const html = document.documentElement, f = TH.FONTS[t.font];
  html.className = html.className.split(/\s+/).filter(c => c && !/^(pn|cn|d|bg|f)-/.test(c)).concat(['pn-' + t.panel, 'cn-' + t.corners, 'd-' + t.density, 'bg-' + t.bg, 'f-' + t.font]).join(' ');
  html.style.setProperty('--font', f[1]); html.style.setProperty('--font-head', f[2] || f[1]);
  if (t.font === 'mono') html.style.setProperty('--font-mono', f[1]); else html.style.removeProperty('--font-mono');
  html.style.setProperty('--on-accent', TH.lum(t.accent) > 0.36 ? '#05080d' : '#ffffff');
  const meta = document.querySelector('meta[name=theme-color]'); if (meta) { const b = TH.BASES[t.base]; meta.setAttribute('content', toHex(b[1], 0.45 * b[2], 0.05)); }
};
TH.set = patch => {
  if (patch && 'accent' in patch && !/^#[0-9a-f]{6}$/i.test(String(patch.accent))) return; // keep the current colour
  const s = st(); s.settings.theme = TH.clean(Object.assign({}, TH.current(), patch));
  TH.apply(s.settings.theme); A.save(); U.refresh();
};

/* ---------- save field ---------- */
const freshT = A.fresh;
A.fresh = () => { const s = freshT(); s.settings.theme = TH.def(); return s; };
const normT = A.normalize;
A.normalize = s => { normT(s); s.settings = s.settings || {}; s.settings.theme = TH.clean(s.settings.theme); return s; };

/* ---------- Look & theme screen ---------- */
U.titles.theme = 'Look & theme';
const opt = (key, set, cur) => `<div class="th-row">${Object.entries(set).map(([k, v]) => `<button type="button" class="th-opt ${cur === k ? 'on' : ''}" onclick="ASC.act.theme('${key}','${k}')">${esc(Array.isArray(v) ? v[0] : v)}</button>`).join('')}</div>`;
V.theme = () => {
  const t = TH.current();
  return `<div class="stack">
  <section class="card"><div class="card-head"><h2>Themes</h2></div>
    <div class="th-grid">${Object.entries(TH.PRESETS).map(([k, p]) => { const b = TH.BASES[p.base];
      return `<button type="button" class="th-card ${t.preset === k ? 'on' : ''}" onclick="ASC.act.themePreset('${k}')"><div class="th-sw"><i style="background:${toHex(b[1], 0.5 * b[2], 0.07)}"></i><i style="background:${toHex(b[1], 0.45 * b[2], 0.14)}"></i><i style="background:${p.accent}"></i></div><b>${esc(p.name)}</b><span>${esc(p.note)}</span></button>`; }).join('')}</div></section>
  <section class="card"><div class="card-head"><h2>Accent colour</h2><span class="pill">${t.preset === 'custom' ? 'CUSTOM' : esc(TH.PRESETS[t.preset].name.toUpperCase())}</span></div>
    <div class="th-row" style="align-items:center">${TH.ACCENTS.map(c => `<button type="button" class="th-dot ${t.accent === c ? 'on' : ''}" style="background:${c}" aria-label="Accent ${c}" onclick="ASC.act.theme('accent','${c}')"></button>`).join('')}
      <input type="color" id="thAccent" value="${t.accent}" aria-label="Any colour" onchange="ASC.act.theme('accent',this.value)"></div></section>
  <section class="card"><div class="card-head"><h2>Base</h2></div>${opt('base', TH.BASES, t.base)}</section>
  <section class="card"><div class="card-head"><h2>Font</h2></div>${opt('font', TH.FONTS, t.font)}</section>
  <section class="card"><div class="card-head"><h2>Corners</h2></div>${opt('corners', TH.CORNERS, t.corners)}</section>
  <section class="card"><div class="card-head"><h2>Panels</h2></div>${opt('panel', TH.PANELS, t.panel)}</section>
  <section class="card"><div class="card-head"><h2>Spacing</h2></div>${opt('density', TH.DENSITY, t.density)}</section>
  <section class="card"><div class="card-head"><h2>Background</h2></div>${opt('bg', TH.BGS, t.bg)}</section>
  <section class="card th-preview"><div class="eyebrow blue">Preview</div><div class="list"><div class="item"><button class="chk" aria-label="Example">${I('pen', 16)}</button><div class="grow"><div class="t">Record your spending for 7 days</div><div class="rec-need part">${I('wallet', 12)}<span>3 of 7 days recorded</span></div></div><span class="exp">+40</span></div></div>
    <div class="actions" style="display:flex;gap:8px;margin-top:10px"><button class="btn ghost" style="flex:1" onclick="ASC.act.themeReset()">Reset</button><button class="btn primary" style="flex:1" onclick="ASC.ui.go('settings')">Done</button></div></section>
  </div>`;
};
A.act.theme = (k, v) => TH.set({ [k]: v, preset: 'custom' });
A.act.themePreset = k => { if (TH.PRESETS[k]) TH.set(Object.assign({ preset: k }, TH.PRESETS[k])); };
A.act.themeReset = () => TH.set(TH.def());
// Settings gets an entry at the top.
const settingsT = V.settings;
V.settings = () => settingsT().replace(/^(\s*<div class="stack">)/, `$1<section class="card tap" onclick="ASC.ui.go('theme')"><div class="row" style="flex-wrap:nowrap;gap:12px"><div class="ico-box">${I('eye')}</div><div class="grow"><div style="font-weight:650">Look & theme</div><div class="small muted">${esc(TH.current().preset === 'custom' ? 'Custom' : TH.PRESETS[TH.current().preset].name)} · colours, font, corners, panels</div></div>${I('chev', 18)}</div></section>`);
// Owned cosmetic themes now set the accent through the theme engine instead of overriding one colour.
U.applyCosmetic = () => document.documentElement.style.removeProperty('--blue');
const equipT = A.act.equip;
A.act.equip = id => { equipT(id); const c = A.COSMETICS.find(x => x.id === id); if (c && c.kind === 'theme' && E.owns(id)) TH.set({ accent: c.accent, preset: 'custom' }); };
// Apply on every render (cheap after the first) and as soon as the save is loaded.
const renderT = U.render;
let applied = '';
U.render = k => { const key = JSON.stringify(TH.current()); if (key !== applied) { applied = key; TH.apply(); } return renderT(k); };
})();
