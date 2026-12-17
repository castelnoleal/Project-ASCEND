/* ===== MODULE: story art v5.1 — the prologue's speaking shadows use the hand-drawn figures from art v5.1 ===== */
if (A.story && U.shadowFigure) {
  A.story.fig = (i, x, y, s) => `<div class="st-fig" data-i="${i}" style="--x:${x}%;--y:${y}%;--s:${s};--d:${(i * 0.7).toFixed(1)}s">${U.shadowFigure(i)}</div>`;
}
