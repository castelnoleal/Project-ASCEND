/* ===== MODULE: data v3 — new paths, input missions, quotes, the Seven Sins, rituals, honours ===== */
A.ATTRS.resilience = 'Resilience';
A.ATTR_HINT = { resilience: 'Mental and emotional strength' };

/* New paths sit before "Custom Goal" so Custom stays last in every list. */
(() => {
  const add = {
    relationships: { name: 'Relationships', icon: 'users', attr: 'social', blurb: 'Family, partner, friends and the people who matter' },
    mental: { name: 'Mental Health', icon: 'brain', attr: 'resilience', blurb: 'Calm mind, stress control and rest' },
    emotional: { name: 'Emotional Health', icon: 'heart', attr: 'resilience', blurb: 'Understanding and handling your feelings' },
    purpose: { name: 'Purpose & Mindfulness', icon: 'compass', attr: 'consistency', blurb: 'Meaning, values, gratitude and quiet time' }
  };
  const out = {};
  for (const [k, v] of Object.entries(A.CATS)) { if (k === 'custom') Object.assign(out, add); out[k] = v; }
  A.CATS = out;
})();

// One line on why the area matters, shown on the reward screen.
const BENEFIT = {
  finance: 'Every peso you track makes the next decision easier.',
  health: 'Movement, water and sleep lift your mood, focus and energy.',
  education: 'Small study sessions add up faster than long ones you skip.',
  career: 'Finishing what matters most builds momentum at work.',
  personal: 'Keeping promises to yourself builds real confidence.',
  lifestyle: 'A calmer space and routine frees your mind for bigger things.',
  social: 'Strong connections are one of the best predictors of wellbeing.',
  relationships: 'Showing up for people deepens trust on both sides.',
  mental: 'A rested, calmer mind handles pressure better.',
  emotional: 'Naming a feeling takes away part of its power.',
  purpose: 'Knowing why you act makes hard days easier to carry.',
  custom: 'Progress on your own goal, on your own terms.'
};
for (const k in A.CATS) A.CATS[k].benefit = BENEFIT[k] || BENEFIT.custom;

/* Input missions: the player records real data instead of ticking a box.
   key: [label, icon, short hint] — forms, recording and stats live in the engine. */
A.INPUTS = {
  spend: ['Record spending', 'wallet', 'Enter what you spent today'],
  water: ['Log water', 'drop', 'How many glasses so far today'],
  sleep: ['Log sleep', 'moon', 'Hours slept and how rested you feel'],
  move: ['Log movement', 'heart', 'Minutes and what you did'],
  study: ['Log study', 'book', 'Subject and minutes'],
  task: ['Log focus work', 'tasks', 'What you finished'],
  mood: ['Check in with your mood', 'smile', 'How you feel right now'],
  journal: ['Write a journal entry', 'pen', 'A few honest lines'],
  gratitude: ['Write gratitude', 'spark', 'Three things you are grateful for'],
  connect: ['Log a connection', 'users', 'Who you reached out to'],
  breathe: ['Log a calm break', 'wind', 'Minutes of breathing or quiet']
};
// v2 challenges with an auto-verify rule now ask for the real entry.
A.VERIFY_INPUT = { tx_today: 'spend', water_today: 'water', sleep_today: 'sleep', move_today: 'move', study_today: 'study', task_today: 'task' };
A.TITLE_INPUT = { 'Journal for 5 minutes': 'journal', 'Message someone you care about': 'connect', "Review today's spending": 'spend' };

/* Template format adds: [title, cadence, difficulty, attr?, verifyRule?, input?, {hours?, proof?}] */
Object.assign(A.TEMPLATES, {
  relationships: { main: 'Stronger Bonds', hint: 'e.g. Be more present for my family and partner',
    subs: [
      ['Reconnect with people who matter', ['List 5 people you want to be closer to', 'Reach out to 3 of them', 'Plan time with one']],
      ['Be present', ['Have one phone-free meal a day for a week', 'Ask someone a question and really listen']],
      ['Repair or renew', ['Think of one relationship that needs care', 'Take one small step toward it']],
      ['Show appreciation', ['Thank someone specifically', 'Do one kind thing without being asked']]
    ],
    ch: [
      ['Reach out to someone you care about', 'daily', 'easy', 'social', null, 'connect'],
      ['Have a phone-free conversation', 'daily', 'normal', 'social'],
      ['Plan quality time this week', 'weekly', 'normal', 'social'],
      ['Write a thank-you message to someone important', 'monthly', 'normal', 'social', null, null, { proof: true }],
      ['Keep in touch with 5 people for a month', 'epic', 'hard', 'social']
    ] },
  mental: { main: 'Clear Mind', hint: 'e.g. Handle stress better and sleep well',
    subs: [
      ['Understand your stress', ['Write down your top 3 stress triggers', 'Notice one trigger this week and pause']],
      ['Build a calm routine', ['Try a 3-minute breathing break', 'Do it 5 days in a row']],
      ['Protect your rest', ['Set a screens-off time', 'Keep it for 5 nights']],
      ['Ask for support', ['Name one person you can talk to', 'Tell them how you are really doing']]
    ],
    ch: [
      ['Take a 3-minute breathing break', 'daily', 'easy', 'resilience', null, 'breathe'],
      ['Log how your mind feels today', 'daily', 'easy', 'resilience', null, 'mood'],
      ['Screens off 30 minutes before bed', 'daily', 'normal', 'resilience'],
      ['Weekly mind check', 'weekly', 'normal', 'resilience', null, 'journal'],
      ['Spend 30 minutes outside, unplugged', 'monthly', 'normal', 'resilience', null, null, { proof: true }],
      ['Two weeks of daily calm breaks', 'epic', 'hard', 'resilience']
    ] },
  emotional: { main: 'Emotional Mastery', hint: 'e.g. Understand my feelings and react calmly',
    subs: [
      ['Name your feelings', ['Check in with your mood for 7 days', 'Spot one pattern in your moods']],
      ['Handle anger and hurt', ['Write about one hard moment', 'Plan a calmer response for next time']],
      ['Practise self-kindness', ['Write down one thing you did well each day for a week']],
      ['Express yourself', ['Tell someone how you feel about something', 'Write a letter you may never send']]
    ],
    ch: [
      ['Check in with your mood', 'daily', 'easy', 'resilience', null, 'mood'],
      ['Write three things you are grateful for', 'daily', 'easy', 'resilience', null, 'gratitude'],
      ['Journal about one feeling', 'weekly', 'normal', 'resilience', null, 'journal'],
      ['Do one brave, honest conversation', 'monthly', 'hard', 'social'],
      ['A month of daily mood check-ins', 'epic', 'hard', 'consistency']
    ] },
  purpose: { main: 'Path of Purpose', hint: 'e.g. Live by my values every day',
    subs: [
      ['Find your values', ['Write your top 5 values', 'Pick the one that matters most']],
      ['Daily stillness', ['Sit quietly for 5 minutes', 'Do it 7 days in a row']],
      ['Live it out', ['Do one thing this week that matches your top value']],
      ['Give back', ['Find one way to help someone', 'Do it']]
    ],
    ch: [
      ['Five minutes of quiet', 'daily', 'easy', 'consistency', null, 'breathe'],
      ['Write three things you are grateful for', 'daily', 'easy', 'consistency', null, 'gratitude'],
      ['Weekly values reflection', 'weekly', 'normal', 'consistency', null, 'journal'],
      ['Do one act of service', 'monthly', 'normal', 'social', null, null, { proof: true }],
      ['Thirty days of stillness', 'epic', 'hard', 'consistency']
    ] }
});
for (const T of Object.values(A.TEMPLATES)) for (const c of T.ch) { if (c[5] === undefined && A.TITLE_INPUT[c[0]]) c[5] = A.TITLE_INPUT[c[0]]; }

/* Situations for the new paths */
Object.assign(A.SITUATIONS, { mental: [['stress', 'I feel stressed or burnt out']], relationships: [['distance', 'I have drifted from people I care about']] });

/* Motivational lines, written for Metanoia. */
A.QUOTES = [
  'The version of you that you want to become is built in moments like this.',
  'Small wins, stacked daily, become a life you are proud of.',
  'You do not need to feel ready. You need to start.',
  'Discipline is choosing what you want most over what you want now.',
  'Progress, not perfection. One more step counts.',
  'Every level you gain was once a level you doubted.',
  'Your future self is watching. Give them something to thank you for.',
  'Hard today, easier tomorrow. That is how strength works.',
  'The quest does not wait for motivation. Motivation follows action.',
  'You have survived every hard day so far. This one is no different.',
  'Consistency beats intensity when intensity quits.',
  'One honest entry is worth more than a perfect plan.',
  'Rest when you need to. Never quit because it is hard.',
  'Strength is quiet. It shows up again tomorrow.',
  'The System rewards action, not intention.',
  'You are not behind. You are on your own path.',
  'Ten minutes now beats an hour you never start.',
  'What you repeat, you become.',
  'Courage is doing it while the doubt is still talking.',
  'Level up the person, and everything else follows.'
];

/* The Seven Sins: each is a boss with underlings and one companion.
   Taunts are in-world villain lines meant to push the Player on, never put-downs about the person. */
A.SINS = [
  { id: 'sloth', name: 'Vel’Drowse', title: 'Sovereign of Sloth', color: '#7f8cff', level: 1, cats: ['health', 'career', 'lifestyle', 'personal'],
    minions: ['Drowse Imp', 'Snooze Wisp', 'Couch Golem'], companion: 'Lady Procrastia',
    intro: 'Why rise, Player? The bed is warm and tomorrow is endless.',
    taunts: ['Rest a little longer. Tomorrow is always free... isn’t it?', 'You started strong. Starting is enough, surely.', 'Close the app. I will keep your place warm.'],
    fail: ['See? Comfort always wins.', 'Another day surrendered to me. Delightful.'],
    defeat: 'No... you moved when I said stay.',
    interfere: [['Move for 10 minutes before the imp lulls you', 'move', 6], ['Finish one task you have been putting off', 'task', 8], ['Get up and tidy one surface', null, 4]] },
  { id: 'gluttony', name: 'Gorvak', title: 'The Endless Maw', color: '#ff9f43', level: 3, cats: ['health', 'mental'],
    minions: ['Snack Gremlin', 'Sugar Shade', 'Midnight Grazer'], companion: 'Baron Excess',
    intro: 'More, Player. Always more. Why stop at enough?',
    taunts: ['One more won’t matter. It never does.', 'Water is boring. Feed me instead.', 'You can start eating better on Monday.'],
    fail: ['Full, but never satisfied. Just like me.', 'Another feast for the Maw.'],
    defeat: 'Enough... you learned the word I feared.',
    interfere: [['Drink 3 glasses of water before the gremlin returns', 'water', 6], ['Log last night’s sleep', 'sleep', 6], ['Take a 3-minute calm break instead of a snack', 'breathe', 5]] },
  { id: 'greed', name: 'Mammora', title: 'The Gilded Hoard', color: '#f0c674', level: 5, cats: ['finance'],
    minions: ['Coin Gremlin', 'Impulse Sprite', 'Debt Leech'], companion: 'Count Overspend',
    intro: 'Spend it, Player. Money is for now, not for later.',
    taunts: ['Why track it? Numbers only make you sad.', 'You deserve it. Buy it. Then buy another.', 'Saving is for people with more money than you.'],
    fail: ['Your coins slip into my hoard.', 'Untracked pesos taste the sweetest.'],
    defeat: 'My hoard... you counted every coin.',
    interfere: [['Record every peso you spend today', 'spend', 12], ['Go 24 hours with no impulse purchase', null, 24], ['Review your budgets before tonight', null, 10]] },
  { id: 'envy', name: 'Viridia', title: 'The Mirror Wraith', color: '#4fd6a0', level: 8, cats: ['social', 'relationships', 'emotional'],
    minions: ['Scroll Shade', 'Comparison Wisp', 'Highlight Phantom'], companion: 'The Green Lens',
    intro: 'Look at them, Player. Everyone is ahead of you.',
    taunts: ['They are winning. Why even try?', 'Scroll a little more. See what you are missing.', 'Your progress looks so small next to theirs.'],
    fail: ['Back to watching others live.', 'The mirror wins again.'],
    defeat: 'You stopped looking at them... and looked at yourself.',
    interfere: [['Write three things you are grateful for', 'gratitude', 8], ['Message someone and congratulate them', 'connect', 10], ['30 minutes with no social media', null, 3]] },
  { id: 'wrath', name: 'Ignar', title: 'The Ember Tyrant', color: '#ff7d8e', level: 12, cats: ['emotional', 'mental', 'relationships'],
    minions: ['Spark Fiend', 'Grudge Ember', 'Snap Hound'], companion: 'General Fury',
    intro: 'Burn it all, Player. Anger is easier than understanding.',
    taunts: ['They deserve your fury. Hold on to it.', 'Calm is weakness. Let it out.', 'Walk away from this. Prove me right.'],
    fail: ['The fire spreads.', 'Ash and embers. My favourite.'],
    defeat: 'The flame... you held it, and it went out.',
    interfere: [['Take a 3-minute breathing break before you react', 'breathe', 4], ['Name what you feel right now', 'mood', 6], ['Journal about what made you angry', 'journal', 12]] },
  { id: 'lust', name: 'Luxar', title: 'The Velvet Snare', color: '#d17bff', level: 16, cats: ['purpose', 'mental', 'career', 'education'],
    minions: ['Dopamine Moth', 'Feed Siren', 'Shortcut Charm'], companion: 'Duchess Instant',
    intro: 'Why wait, Player? Pleasure now, purpose never.',
    taunts: ['Just one more video. Then you will start.', 'Quick rewards feel so much better than slow ones.', 'Your goal can wait. I cannot.'],
    fail: ['Distracted, again. You are mine.', 'The snare tightens.'],
    defeat: 'You chose the long road... and I have no hold there.',
    interfere: [['Study for 25 minutes with no phone', 'study', 6], ['Five minutes of quiet instead of scrolling', 'breathe', 4], ['Finish your top task before any entertainment', 'task', 8]] },
  { id: 'pride', name: 'Superbia', title: 'The Crowned Eclipse', color: '#4fc3ff', level: 20, cats: ['education', 'personal', 'purpose', 'social'],
    minions: ['Vanity Shade', 'Know-It-All Wisp', 'Stubborn Idol'], companion: 'The Gilded Ego',
    intro: 'You need no one, Player. You already know everything.',
    taunts: ['Asking for help? How beneath you.', 'You are already good enough. Why grow?', 'Mistakes are for lesser people. Hide yours.'],
    fail: ['Pride holds, and growth waits.', 'Crowned in stubbornness.'],
    defeat: 'Humbled... and stronger than I ever was.',
    interfere: [['Learn one thing you got wrong this week', 'study', 12], ['Ask someone for advice or feedback', 'connect', 24], ['Journal one mistake and what it taught you', 'journal', 12]] }
];
A.SIN = Object.fromEntries(A.SINS.map(s => [s.id, s]));

/* Rituals: small timed missions that repeat through the day. */
A.RITUAL_DEFAULTS = [
  { kind: 'hydrate', title: 'Drink a glass of water', icon: 'drop', attr: 'vitality', every: 2, from: 8, to: 22, gain: 0.2, enabled: true },
  { kind: 'stretch', title: 'Stand up and stretch', icon: 'heart', attr: 'vitality', every: 3, from: 9, to: 21, gain: 0.2, enabled: false },
  { kind: 'eyes', title: 'Rest your eyes for 20 seconds', icon: 'eye', attr: 'productivity', every: 1, from: 9, to: 18, gain: 0.1, enabled: false },
  { kind: 'breathe', title: 'Take three slow breaths', icon: 'wind', attr: 'resilience', every: 4, from: 9, to: 21, gain: 0.2, enabled: false }
];

/* Honours given when a proof mission enters the gallery. */
A.HONORS = { daily: 'Daily Victor', weekly: 'Week Conqueror', monthly: 'Month Champion', epic: 'Epic Vanguard', boss: 'Boss Breaker', trial: 'Sin Breaker', custom: 'Self-Made Champion' };

/* New achievements */
A.ACH.push(
  { id: 'proof_1', name: 'Witnessed', desc: 'Add your first proof to the gallery', icon: 'camera', test: s => s.gallery.length > 0 },
  { id: 'ritual_10', name: 'Well Kept', desc: 'Complete 10 ritual check-ins', icon: 'drop', test: s => s.rewards.filter(r => r.src === 'ritual').length >= 10 },
  { id: 'first_blood', name: 'First Blood', desc: 'Defeat a Sin’s underling', icon: 'sword', test: s => Object.values(s.bosses).some(b => b.stage > 0) },
  { id: 'new_path', name: 'New Horizons', desc: 'Accept a newly discovered path', icon: 'compass', test: s => Object.values(s.aspects).some(a => a.stage !== 'new' && a.stage !== 'later') },
  { id: 'insight_7', name: 'Insightful', desc: 'Record spending on 7 different days', icon: 'chart', title: 'The Analyst', test: s => new Set(s.finance.transactions.filter(t => t.type === 'expense').map(t => t.date).concat(s.finance.noSpend || [])).size >= 7 },
  ...A.SINS.map(x => ({ id: 'sin_' + x.id, name: 'Bane of ' + x.id[0].toUpperCase() + x.id.slice(1), desc: 'Defeat ' + x.name + ', ' + x.title, icon: 'crown', title: 'Bane of ' + x.id[0].toUpperCase() + x.id.slice(1), test: s => !!(s.bosses[x.id] && s.bosses[x.id].defeatedAt) })),
  { id: 'unbound', name: 'Unbound', desc: 'Defeat all Seven Sins', icon: 'crown', title: 'The Unbound', test: s => A.SINS.every(x => s.bosses[x.id] && s.bosses[x.id].defeatedAt) }
);
