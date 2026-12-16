/* ===== MODULE: v5 late overrides — the opening's shadows use the creature art (smoke body, trailing eyes) ===== */
(() => {
if (!A.story || !U.creature) return;
A.story.beast = (shape, i, cls) => U.creature(shape, null, { cls, label: 'shadow' }).replace('style="', `style="--k:${i};`).replace('role="img"', 'aria-hidden="true"');
})();
