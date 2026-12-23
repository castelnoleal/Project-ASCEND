/* ===== MODULE: data v5 — familiars, the hidden identity of each Sin, co-op missions, online limits =====
   All art is drawn for Metanoia as SVG at runtime. No third-party images, fonts or audio. */

/* ---------- familiars: a companion that grows with you ---------- */
// It hatches from an egg after you reach LV 5. It thrives on days you make real progress and suffers on days you
// neglect yourself. After a long stretch of neglect it fades; if you do nothing in the grace period, it falls.
A.FAMILIAR = {
  unlockLevel: 5,
  hatchDays: 3,              // active days needed to hatch the egg
  activeExp: 25,             // EXP in a day that counts as caring for it
  grace: 2,                  // days a fading familiar can still be saved
  reviveMissions: 3,         // missions to complete in the grace period to bring it back
  fallAfter: 7,              // days of complete neglect (with health at zero) before it starts fading
  stages: [
    { id: 'hatchling', name: 'Hatchling', affinity: 0, age: 0, dmg: 0.04 },
    { id: 'juvenile', name: 'Juvenile', affinity: 25, age: 5, dmg: 0.07 },
    { id: 'adult', name: 'Adult', affinity: 60, age: 14, dmg: 0.1 },
    { id: 'ascended', name: 'Ascended', affinity: 90, age: 30, dmg: 0.14 }
  ],
  // Each species leans on different parts of your life. Its stats grow from the attributes you train.
  species: {
    lumen: { name: 'Lumen', kind: 'Star fox', color: '#7fd8ff', glow: '#4fc3ff', blurb: 'A fox of drifting starlight. Grows brighter when you keep your promises.',
      stats: { power: ['vitality', 'productivity'], ward: ['resilience', 'consistency'], spirit: ['social', 'resilience'], focus: ['intelligence', 'productivity'] }, leans: 'consistency' },
    aerin: { name: 'Aerin', kind: 'Storm drake', color: '#a8b4ff', glow: '#7f8cff', blurb: 'A small drake with wings like folded thunder. Feeds on effort and movement.',
      stats: { power: ['vitality', 'vitality'], ward: ['resilience', 'finDiscipline'], spirit: ['social', 'consistency'], focus: ['productivity', 'intelligence'] }, leans: 'vitality' },
    kiro: { name: 'Kiro', kind: 'Crystal cat', color: '#ffd98a', glow: '#f0c674', blurb: 'A cat of living quartz. Its facets sharpen as your money habits improve.',
      stats: { power: ['productivity', 'finDiscipline'], ward: ['finDiscipline', 'finAwareness'], spirit: ['resilience', 'social'], focus: ['finAwareness', 'intelligence'] }, leans: 'finDiscipline' }
  },
  moods: [
    { id: 'thriving', min: 80, label: 'Thriving', line: 'It glows with you. Whatever you are doing, keep doing it.' },
    { id: 'content', min: 55, label: 'Content', line: 'Calm and close by. It noticed your work today.' },
    { id: 'hungry', min: 30, label: 'Hungry', line: 'It is waiting for you to make some progress.' },
    { id: 'weak', min: 10, label: 'Weak', line: 'Its light is dim. One finished mission would help it a lot.' },
    { id: 'critical', min: 0, label: 'Critical', line: 'It can barely stand. It needs you to show up today.' }
  ]
};

/* ---------- the hidden identity of each Sin ---------- */
// The player does not know the Sins are enemies at first. Each one hides inside something ordinary (the disguise)
// and only shows its real form when it strikes. Each has its own sigil, colours, motion and eyes.
A.SIN_ID = {
  sloth: { disguise: 'Your warm bed', tell: 'The blanket breathes when you do not.', hue: ['#7f8cff', '#2a2f6b', '#c9ceff'], motif: 'sand', eyes: 'lids', motion: 'drowse', wipe: 'sink',
    sigil: '<path d="M30 14h40l-14 22 14 22H30l14-22z"/><path d="M50 36v4"/><path d="M22 70c8 10 48 10 56 0"/><circle cx="50" cy="80" r="3"/>', motto: 'You never noticed how long you stayed.' },
  gluttony: { disguise: 'The fridge light at midnight', tell: 'The hum gets louder when you are tired.', hue: ['#ff9f43', '#5a2a08', '#ffd1a1'], motif: 'teeth', eyes: 'wide', motion: 'chew', wipe: 'maw',
    sigil: '<circle cx="50" cy="44" r="28"/><path d="M28 44l6 8 6-8 6 8 6-8 6 8 6-8 6 8"/><path d="M50 72v14M40 86h20"/>', motto: 'You called it a treat. I called it a feast.' },
  greed: { disguise: 'A limited-time sale banner', tell: 'The countdown never actually ends.', hue: ['#f0c674', '#4a3a10', '#fff0c4'], motif: 'coins', eyes: 'coin', motion: 'count', wipe: 'shine',
    sigil: '<circle cx="50" cy="46" r="26"/><circle cx="50" cy="46" r="14"/><path d="M50 32v28M43 40h14"/><path d="M50 72v16l8-4"/>', motto: 'Every coin you forgot to count is mine.' },
  envy: { disguise: 'Your feed', tell: 'It always shows someone a little ahead of you.', hue: ['#4fd6a0', '#0c3a28', '#c4ffe6'], motif: 'scales', eyes: 'many', motion: 'coil', wipe: 'shatter',
    sigil: '<path d="M50 12l30 34-30 34-30-34z"/><path d="M32 46c10-12 26-12 36 0-10 12-26 12-36 0z"/><circle cx="50" cy="46" r="4"/><path d="M50 80l-6 8M50 80l6 8"/>', motto: 'You watched them. I watched you.' },
  wrath: { disguise: 'An old argument you replay', tell: 'It gets hotter every time you remember it.', hue: ['#ff5a6e', '#4a0a12', '#ffc0b0'], motif: 'cracks', eyes: 'burn', motion: 'flare', wipe: 'burn',
    sigil: '<path d="M50 10l34 60H16z"/><path d="M50 30l-6 14h10l-8 16"/><path d="M30 80h40"/>', motto: 'I was the voice that answered before you thought.' },
  lust: { disguise: 'One more notification', tell: 'It arrives exactly when you sit down to work.', hue: ['#d17bff', '#3a0c4a', '#f3d2ff'], motif: 'ribbons', eyes: 'veil', motion: 'sway', wipe: 'curtain',
    sigil: '<path d="M50 18c12-12 30 0 20 16L50 56 30 34c-10-16 8-28 20-16z"/><path d="M50 56v26M40 70c6-4 14-4 20 0"/><path d="M42 84l8-4 8 4"/>', motto: 'I only ever asked for one more minute.' },
  pride: { disguise: 'Your own reflection', tell: 'It smiles a moment before you do.', hue: ['#4fc3ff', '#0b2a44', '#d6f2ff'], motif: 'facets', eyes: 'crescent', motion: 'reign', wipe: 'eclipse',
    sigil: '<path d="M22 36l10-18 10 12 8-16 8 16 10-12 10 18"/><circle cx="50" cy="58" r="18"/><path d="M40 58a10 10 0 0 0 20 0"/><path d="M50 76v12"/>', motto: 'You were sure you needed no one. That was me.' }
};
// The shadows of the opening scene belong to no Sin yet; they are the System's first warning.
A.SHADOW_ID = { hue: ['#ff3d6e', '#05030a', '#ff9db4'], motif: 'smoke', eyes: 'trail', motion: 'stalk' };

/* ---------- co-op missions you can do with a friend ---------- */
// [title, area, attribute, EXP each when both finish]
A.COOP = [
  ['Walk 30 minutes, each of you', 'health', 'vitality', 30],
  ['Have a no-spend day together', 'finance', 'finDiscipline', 30],
  ['Study for 25 minutes with no phone', 'education', 'intelligence', 30],
  ['Read 10 pages of a book', 'education', 'intelligence', 25],
  ['Drink 8 glasses of water', 'health', 'vitality', 20],
  ['Finish the task you have been avoiding', 'career', 'productivity', 30],
  ['Write down three things you are grateful for', 'personal', 'resilience', 20],
  ['Sleep before midnight', 'health', 'consistency', 25]
];

/* ---------- online play limits (anti-farming and privacy) ---------- */
A.ONLINE = {
  idPrefix: 'ASC',
  rallyPerDay: 3,           // cheers you can receive and use each day
  rallyDmg: 0.25,           // a rally adds 25% damage to your next mission against a Sin (no EXP)
  coopOpen: 3,              // co-op missions open at once
  coopHours: 48,            // time to finish a co-op mission
  boardSize: 20,
  // The only fields that ever leave the phone. Finance, health, mind and journal data never do.
  publicFields: ['pid', 'name', 'level', 'rank', 'title', 'streak', 'weekMissions', 'familiar', 'board', 'updatedAt'],
  // Online play runs entirely on GitHub, with no GitHub account needed by players (the MeiNote way):
  // the game owner's key for the ASCEND-Online data repository is stored there, scrambled, in key.json; every player's app
  // uses it to keep one signed file per player in that repository. A GitHub Action in the game's repository checks the
  // files and publishes the player index and weekly board on the "data" branch.
  github: { repo: 'castelnoleal/project-ascend', branch: 'data', dataRepo: 'castelnoleal/ASCEND-Online', dataBranch: 'main',
    keyFile: 'key.json', scramble: 'f1AiKTiCqpLrvDmOIXqVoGX1HVLVD1F3', poll: 60, keepDays: 7, profileGap: 300 }
};
