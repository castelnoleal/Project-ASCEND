/* ===== MODULE: data v4 — enemy looks and arenas, boss phases, music moods, plans and cosmetics =====
   Every silhouette is an original SVG path drawn for ASCEND. Every piece of music is generated on the device
   from the mood settings below, so no third-party soundtrack is used. */

/* ---------- silhouettes (viewBox 0 0 100 120) ---------- */
A.SHAPES = {
  // underlings and elites
  imp: 'M50 30c-9 0-16 7-16 16 0 4 1 7 3 10l-9 8 11 1-4 34h30l-4-34 11-1-9-8c2-3 3-6 3-10 0-9-7-16-16-16zM36 30l-6-14 12 10M64 30l6-14-12 10',
  wisp: 'M50 18c-14 0-22 12-22 26 0 18 12 24 8 40-2 8 6 18 10 18-2-8 4-12 4-20 0 8 6 12 4 20 4 0 12-10 10-18-4-16 8-22 8-40 0-14-8-26-22-26z',
  golem: 'M34 24h32l8 14-4 16 10 14-6 34H64l-4-20h-20l-4 20H26l-6-34 10-14-4-16z',
  gremlin: 'M50 36c-12 0-20 8-20 18 0 6 3 11 8 14l-6 34h36l-6-34c5-3 8-8 8-14 0-10-8-18-20-18zM30 44l-16-10 12 18M70 44l16-10-12 18',
  shade: 'M50 12c-12 0-20 10-20 24 0 10 4 16 4 16l-14 56h60L66 52s4-6 4-16c0-14-8-24-20-24z',
  grazer: 'M18 70c0-14 12-24 30-24h18l10-12 6 4-4 12c8 6 10 14 10 22 0 6-4 10-10 10v16h-10V84H40v14H30V82c-8-2-12-6-12-12z',
  sprite: 'M50 34l8 10 14-6-6 14 12 8-14 4 2 16-12-8-4 16-4-16-12 8 2-16-14-4 12-8-6-14 14 6z',
  leech: 'M40 20c12 0 22 10 22 24 0 12-6 18-6 30 0 10 8 16 14 26H52c-8-8-14-18-14-30 0-12-8-18-8-30 0-12 4-20 10-20z',
  phantom: 'M50 16c-16 0-26 14-26 30v58l9-8 8 8 9-8 9 8 8-8 9 8V46c0-16-10-30-26-30z',
  hound: 'M14 62l12-14 10 4 10-14 14 2 10 10 14 0 4 10-10 8 2 32h-10l-4-22H40l-6 22H24l2-30z',
  ember: 'M50 14c6 14 22 20 22 42 0 18-10 30-22 30S28 74 28 56c0-10 6-16 8-24 4 8 8 10 10 10-2-10 0-20 4-28zM40 86l-6 20h32l-6-20',
  moth: 'M50 30c-4 0-6 6-6 14v40c0 6 2 10 6 10s6-4 6-10V44c0-8-2-14-6-14zM44 46C30 30 10 32 10 46c0 14 18 20 34 16M56 46c14-16 34-14 34 0 0 14-18 20-34 16M44 66c-14 4-26 14-20 24 6 8 16 2 20-10M56 66c14 4 26 14 20 24-6 8-16 2-20-10',
  siren: 'M50 14c-8 0-14 7-14 16 0 6 3 10 6 13l-12 21 10 2-8 40h36l-8-40 10-2-12-21c3-3 6-7 6-13 0-9-6-16-14-16zM36 30c-10 4-16 16-14 30M64 30c10 4 16 16 14 30',
  charm: 'M50 20a22 22 0 1 0 0.1 0zM50 64v14M40 92c0-8 4-14 10-14s10 6 10 14-4 14-10 14-10-6-10-14z',
  idol: 'M36 18h28l-4 10h10l-6 14 8 10-8 8 4 42H32l4-42-8-8 8-10-6-14h10z',
  mirror: 'M50 14c-16 0-26 14-26 32s10 32 26 32 26-14 26-32-10-32-26-32zM44 78l-4 28h20l-4-28',
  // companions
  lady: 'M50 12c-7 0-12 6-12 13 0 5 2 8 5 10l-7 14-12 4 10 4-12 61h56l-12-61 10-4-12-4-7-14c3-2 5-5 5-10 0-7-5-13-12-13z',
  baron: 'M50 10c-8 0-13 6-13 13 0 4 2 8 4 10-14 4-24 16-24 34 0 18 8 30 16 40h34c8-10 16-22 16-40 0-18-10-30-24-34 2-2 4-6 4-10 0-7-5-13-13-13z',
  count: 'M50 8c-7 0-12 6-12 13 0 4 2 7 4 9L20 44l8 6-10 60h64l-10-60 8-6-22-14c2-2 4-5 4-9 0-7-5-13-12-13z',
  lens: 'M50 22c-22 0-38 22-38 22s16 22 38 22 38-22 38-22-16-22-38-22zM40 64l-10 44h40l-10-44',
  general: 'M50 8l10 8v10l8 6 18-4-8 16 6 8-14 6 4 60H26l4-60-14-6 6-8-8-16 18 4 8-6V16z',
  duchess: 'M50 10c-7 0-11 5-11 11 0 4 2 7 4 9l-3 10c-10 2-16 8-16 16l10 2-14 50h60l-14-50 10-2c0-8-6-14-16-16l-3-10c2-2 4-5 4-9 0-6-4-11-11-11zM30 20l-6-10M70 20l6-10',
  ego: 'M28 14l8 8 14-12 14 12 8-8 4 24c4 8 4 18-2 26l6 46H20l6-46c-6-8-6-18-2-26z',
  // the Sins themselves
  sloth: 'M50 6c-14 0-24 10-24 24 0 6 2 12 6 16-18 6-30 20-30 38 0 10 4 18 10 24h76c6-6 10-14 10-24 0-18-12-32-30-38 4-4 6-10 6-16 0-14-10-24-24-24zM16 70c-8 4-12 12-10 20M84 70c8 4 12 12 10 20',
  gluttony: 'M50 4c-10 0-18 8-18 18l-14 6C6 34 2 50 6 66c4 18 16 30 22 42h44c6-12 18-24 22-42 4-16 0-32-12-38l-14-6c0-10-8-18-18-18zM30 62c8 10 32 10 40 0-4 14-36 14-40 0z',
  greed: 'M50 4l8 10h14l-6 12 12 10-10 6 8 18-16 4 4 44H28l4-44-16-4 8-18-10-6 12-10-6-12h14zM40 54h20v14H40z',
  envy: 'M50 6C32 6 20 20 20 38c0 12 6 20 6 20l-16 50h80L74 58s6-8 6-20C80 20 68 6 50 6zM8 30c10 4 14 16 12 28M92 30c-10 4-14 16-12 28',
  wrath: 'M50 4l6 14 14-8-2 16 16 2-10 12c8 6 12 16 10 28l-8 40H24l-8-40c-2-12 2-22 10-28L16 28l16-2-2-16 14 8z',
  lust: 'M50 6c-8 0-14 8-14 16 0 6 3 10 6 13L22 50c-6 4-8 12-6 20l12 4-6 34h56l-6-34 12-4c2-8 0-16-6-20L58 35c3-3 6-7 6-13 0-8-6-16-14-16zM16 40C4 34 2 22 8 14M84 40c12-6 14-18 8-26',
  pride: 'M30 4l8 12 12-14 12 14 8-12 4 22c8 6 14 16 14 30 0 10-4 18-10 24l6 28H16l6-28c-6-6-10-14-10-24 0-14 6-24 14-30z'
};
// Eyes per shape, as [cx, cy] pairs (drawn as glowing dots).
A.EYES = { imp: [[44, 46], [56, 46]], wisp: [[44, 38], [56, 38]], golem: [[42, 36], [58, 36]], gremlin: [[44, 50], [56, 50]], shade: [[44, 32], [56, 32]],
  grazer: [[74, 46]], sprite: [[46, 54], [54, 54]], leech: [[46, 34]], phantom: [[42, 40], [58, 40]], hound: [[58, 46]], ember: [[44, 58], [56, 58]],
  moth: [[47, 40], [53, 40]], siren: [[46, 28], [54, 28]], charm: [[50, 42]], idol: [[44, 34], [56, 34]], mirror: [[42, 44], [58, 44]], lady: [[46, 24], [54, 24]],
  baron: [[46, 22], [54, 22]], count: [[46, 20], [54, 20]], lens: [[50, 44]], general: [[46, 22], [54, 22]], duchess: [[46, 20], [54, 20]], ego: [[42, 40], [58, 40]],
  sloth: [[42, 28], [58, 28]], gluttony: [[42, 24], [58, 24]], greed: [[44, 30], [56, 30]], envy: [[40, 36], [60, 36]], wrath: [[42, 40], [58, 40]], lust: [[45, 22], [55, 22]], pride: [[40, 40], [60, 40]] };

/* ---------- each Sin's forces: underlings, the elite, the companion ---------- */
// Order matches A.SINS[x].minions: two underlings, then the elite. The companion follows.
A.FORCES = {
  sloth: { foes: [
      { shape: 'imp', cls: 'Lesser Imp', attack: 'Heavy Eyelids', move: 'Drifts close and makes every task look longer than it is.', sound: 'low' },
      { shape: 'wisp', cls: 'Drifting Wisp', attack: 'Five More Minutes', move: 'Hides in your alarm and whispers the snooze button.', sound: 'airy' },
      { shape: 'golem', cls: 'Stone Elite', attack: 'Couch Anchor', move: 'Sits on your plans until they turn to stone.', sound: 'heavy' }],
    companion: { shape: 'lady', cls: 'Herald of Delay', attack: 'Tomorrow’s Promise', move: 'Turns every deadline into a someday.', sound: 'sly' },
    rel: ['Spawned from your unmade bed.', 'Born from snoozed alarms.', 'Carved by Vel’Drowse from abandoned plans.', 'Vel’Drowse’s right hand, who keeps the throne warm.'] },
  gluttony: { foes: [
      { shape: 'gremlin', cls: 'Lesser Gremlin', attack: 'Just One More', move: 'Shows up whenever you open the fridge.', sound: 'squeak' },
      { shape: 'shade', cls: 'Sweet Shade', attack: 'Sugar Fog', move: 'Clouds your judgement right after a sugary snack.', sound: 'airy' },
      { shape: 'grazer', cls: 'Night Elite', attack: 'Midnight Raid', move: 'Hunts the kitchen after midnight.', sound: 'heavy' }],
    companion: { shape: 'baron', cls: 'Lord of Excess', attack: 'Second Helping', move: 'Makes enough never feel like enough.', sound: 'low' },
    rel: ['A crumb of Gorvak’s endless hunger.', 'Rises from forgotten wrappers.', 'Gorvak’s night hunter.', 'Gorvak’s steward, who sets the endless table.'] },
  greed: { foes: [
      { shape: 'sprite', cls: 'Lesser Sprite', attack: 'Coin Flicker', move: 'Makes small purchases feel like nothing.', sound: 'chime' },
      { shape: 'charm', cls: 'Impulse Charm', attack: 'Add to Cart', move: 'Glows on every sale banner.', sound: 'chime' },
      { shape: 'leech', cls: 'Debt Elite', attack: 'Interest Bite', move: 'Clings to balances and grows while you look away.', sound: 'wet' }],
    companion: { shape: 'count', cls: 'Treasurer of Ruin', attack: 'Swipe Now, Pay Later', move: 'Signs your name on promises your future must keep.', sound: 'sly' },
    rel: ['Minted from a careless purchase.', 'Born on a midnight sale.', 'Mammora’s debt collector.', 'Mammora’s treasurer, who keeps the gilded books.'] },
  envy: { foes: [
      { shape: 'phantom', cls: 'Lesser Phantom', attack: 'Endless Scroll', move: 'Keeps your thumb moving and your goals still.', sound: 'airy' },
      { shape: 'mirror', cls: 'Mirror Wisp', attack: 'Compare and Despair', move: 'Shows you everyone else’s best day.', sound: 'glass' },
      { shape: 'siren', cls: 'Highlight Elite', attack: 'Filtered Glow', move: 'Turns other people’s highlights into your shortcomings.', sound: 'glass' }],
    companion: { shape: 'lens', cls: 'Eye of Comparison', attack: 'Green Gaze', move: 'Watches everyone so you never watch yourself.', sound: 'sly' },
    rel: ['Spilled from an endless feed.', 'Cast from a cracked mirror.', 'Viridia’s favourite reflection.', 'Viridia’s lens, through which she sees all.'] },
  wrath: { foes: [
      { shape: 'ember', cls: 'Lesser Fiend', attack: 'Short Fuse', move: 'Lights up at the smallest slight.', sound: 'crackle' },
      { shape: 'ember', cls: 'Grudge Ember', attack: 'Replay the Argument', move: 'Keeps old fights burning long after they end.', sound: 'crackle' },
      { shape: 'hound', cls: 'Snap Elite', attack: 'Bite Back', move: 'Answers before you have finished listening.', sound: 'growl' }],
    companion: { shape: 'general', cls: 'Warlord of Fury', attack: 'Scorched Words', move: 'Marches your temper ahead of your judgement.', sound: 'heavy' },
    rel: ['A spark thrown off by Ignar’s crown.', 'An ember that never cooled.', 'Ignar’s hound, kept on a short chain.', 'Ignar’s general, who commands the burning ranks.'] },
  lust: { foes: [
      { shape: 'moth', cls: 'Lesser Moth', attack: 'Bright Distraction', move: 'Flutters toward every notification.', sound: 'airy' },
      { shape: 'siren', cls: 'Feed Siren', attack: 'Autoplay Song', move: 'Sings the next video before this one ends.', sound: 'glass' },
      { shape: 'charm', cls: 'Shortcut Elite', attack: 'Easy Way Out', move: 'Offers a shortcut that always costs more.', sound: 'chime' }],
    companion: { shape: 'duchess', cls: 'Mistress of Now', attack: 'Instant Reward', move: 'Trades your purpose for a quick thrill.', sound: 'sly' },
    rel: ['Drawn to the glow of your screen.', 'Born in an endless playlist.', 'Luxar’s sweetest lie.', 'Luxar’s duchess, who hosts the velvet court.'] },
  pride: { foes: [
      { shape: 'shade', cls: 'Lesser Shade', attack: 'Polished Mask', move: 'Hides your mistakes from you.', sound: 'glass' },
      { shape: 'wisp', cls: 'Know-It-All Wisp', attack: 'Already Knew That', move: 'Stops you from asking questions.', sound: 'airy' },
      { shape: 'idol', cls: 'Idol Elite', attack: 'Never Wrong', move: 'Refuses to move an inch, even when it should.', sound: 'heavy' }],
    companion: { shape: 'ego', cls: 'Gilded Herald', attack: 'Applause Echo', move: 'Fills the room with praise so no one says the truth.', sound: 'sly' },
    rel: ['A shine on Superbia’s crown.', 'An echo of Superbia’s voice.', 'Superbia’s statue, raised in her own honour.', 'Superbia’s herald, who announces her arrival.'] }
};

/* ---------- each Sin's arena, personality, phases and attacks ---------- */
A.ARENAS = {
  sloth: { arena: 'The Sunken Bedchamber', sky: ['#141a3a', '#05060f'], weather: 'mist', personality: 'Patient, drowsy and smug. Wins by waiting.', attacks: ['Lullaby of Later', 'Weighted Blanket', 'Endless Tomorrow'],
    phase: ['You still move? Then I will make every step heavier.', 'Fine. I will stop pretending to be gentle. Lie down.'], music: { root: 49, scale: [0, 3, 5, 7, 10], bpm: 62, osc: 'sine' } },
  gluttony: { arena: 'The Endless Banquet', sky: ['#3a1e08', '#0c0603'], weather: 'embers', personality: 'Loud, generous and never satisfied.', attacks: ['Feast of Cravings', 'Sugar Tide', 'Bottomless Plate'],
    phase: ['Hungry, Player? I can always make you hungrier.', 'Then I will swallow your discipline whole.'], music: { root: 55, scale: [0, 2, 3, 7, 8], bpm: 84, osc: 'square' } },
  greed: { arena: 'The Gilded Vault', sky: ['#3a3008', '#0b0902'], weather: 'coins', personality: 'Charming, calculating and always selling.', attacks: ['Golden Chains', 'Limited Offer', 'Compound Curse'],
    phase: ['You saved a little. How adorable. Let me show you a sale.', 'Every peso you keep, I will take back twice.'], music: { root: 52, scale: [0, 1, 4, 5, 7, 8, 11], bpm: 76, osc: 'triangle' } },
  envy: { arena: 'The Hall of Mirrors', sky: ['#08321f', '#020a06'], weather: 'shards', personality: 'Soft-spoken, watchful and cruel by comparison.', attacks: ['Mirror Maze', 'Borrowed Crown', 'Green Rain'],
    phase: ['Look how far they are. Why bother catching up?', 'Then I will show you every mirror at once.'], music: { root: 58, scale: [0, 2, 3, 6, 7, 9, 10], bpm: 70, osc: 'triangle' } },
  wrath: { arena: 'The Burning Keep', sky: ['#3a0a0e', '#0c0203'], weather: 'embers', personality: 'Explosive, proud of its fire, quick to strike.', attacks: ['Ember Storm', 'Burning Grudge', 'Scorched Earth'],
    phase: ['Calm? You dare stay calm in my keep?', 'Then burn with me, Player!'], music: { root: 46, scale: [0, 1, 3, 5, 6, 8, 10], bpm: 104, osc: 'sawtooth' } },
  lust: { arena: 'The Velvet Garden', sky: ['#2c0a3a', '#08020c'], weather: 'petals', personality: 'Sweet, endlessly distracting, never serious.', attacks: ['Siren Bloom', 'Infinite Scroll', 'Velvet Snare'],
    phase: ['Why work, Player, when the next thrill is one tap away?', 'Stay. Just one more. Forever one more.'], music: { root: 54, scale: [0, 2, 4, 7, 9], bpm: 88, osc: 'sine' } },
  pride: { arena: 'The Eclipse Throne', sky: ['#0a2c3a', '#02080c'], weather: 'stars', personality: 'Regal, certain, unable to admit a flaw.', attacks: ['Eclipse Crown', 'Mirror of Praise', 'Fall From Grace'],
    phase: ['You struck me? A lucky blow from a lesser player.', 'Kneel. No one surpasses me. No one.'], music: { root: 50, scale: [0, 2, 4, 6, 7, 9, 11], bpm: 72, osc: 'sawtooth' } }
};
A.THREAT = ['E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'CALAMITY'];

/* ---------- music moods (all generated on the device) ---------- */
A.MOODS = {
  opening: { root: 41, scale: [0, 1, 3, 5, 7, 8, 10], bpm: 50, pad: [0, 7, 12], osc: 'sawtooth', pulse: false, cut: 380, vol: 0.5 },
  menu: { root: 50, scale: [0, 2, 4, 7, 9], bpm: 60, pad: [0, 7, 16], osc: 'sine', pulse: false, cut: 900, vol: 0.32 },
  calm: { root: 53, scale: [0, 2, 4, 7, 9], bpm: 56, pad: [0, 4, 7, 11], osc: 'sine', pulse: false, cut: 1100, vol: 0.3 },
  progress: { root: 50, scale: [0, 2, 4, 5, 7, 9, 11], bpm: 96, pad: [0, 7, 16], osc: 'triangle', pulse: true, cut: 1800, vol: 0.34 },
  encounter: { root: 45, scale: [0, 1, 3, 6, 7, 8], bpm: 112, pad: [0, 6, 12], osc: 'sawtooth', pulse: true, cut: 700, vol: 0.4 },
  victory: { root: 55, scale: [0, 4, 7, 12, 16, 19], bpm: 120, pad: [0, 4, 7, 12], osc: 'triangle', pulse: true, cut: 2600, vol: 0.4 }
};

/* ---------- plans, Premium and cosmetics ---------- */
// Prices are proposals in docs/PRICING.md. Nothing here can be bought until Google Play Billing and a
// verification server are connected; see docs/BILLING.md.
A.PLANS = {
  free: { name: 'Free', blurb: 'Everything you need to grow and track your money.',
    has: ['All 15 modules, missions, rituals and the Seven Sins', 'Full finance ledger, budgets, goals, debts and analytics', 'Calendar, growth timeline, daily, weekly and monthly reports', 'Offline use, backup and restore, the Lockdown penalty'] },
  premium: { name: 'ASCEND Premium', blurb: 'For players who want more insight and the AI administrator.',
    has: ['ASCEND AI administrator, with your consent for each kind of data', 'Yearly reports', 'Cloud sync across devices, once accounts launch', 'Monthly Premium cosmetic and early access to new paths'],
    skus: { monthly: 'ascend_premium_monthly', annual: 'ascend_premium_annual' }, trialDays: 7 },
  supporter: { name: 'Supporter', blurb: 'A one-time thank-you that keeps ASCEND growing. Gives no gameplay advantage.', skus: { tier1: 'ascend_supporter_1', tier2: 'ascend_supporter_2', tier3: 'ascend_supporter_3' } }
};
A.PREMIUM_FEATURES = { ai: 'ASCEND AI administrator', yearly: 'Yearly reports', sync: 'Cloud sync' };
A.COSMETICS = [
  { id: 'theme_aurora', kind: 'theme', name: 'Aurora theme', accent: '#7cf2d0', sku: 'ascend_theme_aurora' },
  { id: 'theme_crimson', kind: 'theme', name: 'Crimson Gate theme', accent: '#ff5c7a', sku: 'ascend_theme_crimson' },
  { id: 'theme_royal', kind: 'theme', name: 'Royal Gold theme', accent: '#f6c65b', sku: 'ascend_theme_royal' },
  { id: 'frame_monarch', kind: 'frame', name: 'Monarch status frame', accent: '#b48cff', sku: 'ascend_frame_monarch' },
  { id: 'aura_storm', kind: 'aura', name: 'Storm aura for level-ups', accent: '#4fc3ff', sku: 'ascend_aura_storm' }
];

/* ---------- AI data scopes the player can allow one by one ---------- */
A.AI_SCOPES = { progress: 'Level, EXP, streak and mission titles', finance: 'Monthly totals by category (no account names or notes)',
  health: 'Workout, sleep and water totals', mind: 'Mood scores (never journal text)' };

/* ---------- Lockdown defaults ---------- */
A.LOCK = { minMinutes: 5, maxMinutes: 120, maxPerDay: 3 };
