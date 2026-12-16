/* ===== MODULE: data — categories, attributes, mission templates, achievements ===== */
A.ATTRS = {
  finDiscipline: 'Financial Discipline', finAwareness: 'Financial Awareness', vitality: 'Vitality',
  intelligence: 'Intelligence', productivity: 'Productivity', consistency: 'Consistency', social: 'Social Development'
};

// Categories are data, so new ones can be added here without touching the engine.
A.CATS = {
  finance:   { name: 'Finance', icon: 'wallet', attr: 'finDiscipline', blurb: 'Budgeting, savings, debt and money habits' },
  health:    { name: 'Health & Fitness', icon: 'heart', attr: 'vitality', blurb: 'Activity, strength, nutrition and rest' },
  education: { name: 'Education & Studying', icon: 'book', attr: 'intelligence', blurb: 'Study habits, exams, courses and skills' },
  career:    { name: 'Productivity & Career', icon: 'briefcase', attr: 'productivity', blurb: 'Work output, time and career goals' },
  personal:  { name: 'Personal Development', icon: 'target', attr: 'consistency', blurb: 'Discipline, confidence and consistency' },
  lifestyle: { name: 'Lifestyle & Organization', icon: 'calendar', attr: 'productivity', blurb: 'Routines, chores and life admin' },
  social:    { name: 'Social Development', icon: 'users', attr: 'social', blurb: 'Communication, relationships, community' },
  custom:    { name: 'Custom Goal', icon: 'star', attr: 'consistency', blurb: 'Your own ambition, your own rules' }
};

// Situation chips shown during onboarding; a sub-mission with a matching tag is only activated when the chip is picked.
A.SITUATIONS = {
  finance: [['debt', 'I have debts to pay off'], ['income', 'I want an extra income source']],
  health: [['beginner', 'I am just starting out']],
  education: [['exam', 'I have an exam coming up'], ['course', 'I am taking a course']],
  career: [['jobsearch', 'I am looking for a new role']]
};

/* Template format
   main: default Main Mission title · hint: example ultimate goal
   subs: [title, [tasks], tag?]
   ch:   [title, cadence, difficulty, attr?, verifyRule?]  */
A.TEMPLATES = {
  finance: { main: 'Financial Freedom', hint: 'e.g. Save 3 months of expenses and be debt-free',
    subs: [
      ['Create a personal budget', ['List your monthly income sources', 'List your fixed monthly bills', 'Set budgets for your top 3 spending categories']],
      ['Track daily expenses', ['Add the accounts you use', 'Record your spending for 7 days', 'Review your first week of spending']],
      ['Build an emergency fund', ['Create an emergency fund goal', 'Make your first contribution', 'Reach 25% of the target']],
      ['Reduce outstanding debt', ['List every debt with its balance', 'Choose a payoff order', 'Make one extra payment'], 'debt'],
      ['Establish consistent savings', ['Choose an amount your budget can carry', 'Save on payday for one month']],
      ['Develop an additional income source', ['Write down 3 skills you could earn from', 'Research one income idea', 'Take one small first step'], 'income']
    ],
    ch: [
      ["Record today's transactions", 'daily', 'easy', 'finDiscipline', 'tx_today'],
      ["Review today's spending", 'daily', 'easy', 'finAwareness'],
      ['Pause before a non-essential purchase', 'daily', 'normal', 'finDiscipline'],
      ['Check your budgets for the week', 'weekly', 'normal', 'finAwareness', 'budget_exists'],
      ['Monthly money review', 'monthly', 'normal', 'finAwareness'],
      ['Stay within every budget for a full month', 'epic', 'hard', 'finDiscipline'],
      ['Cover one month of essentials in your emergency fund', 'boss', 'hard', 'finDiscipline']
    ] },
  health: { main: 'Physical Development', hint: 'e.g. Run 5 km without stopping',
    subs: [
      ['Establish an exercise routine', ['Pick 3 workout days', 'Complete your first week', 'Complete four weeks in a row']],
      ['Improve strength and endurance', ['Record a baseline test', 'Train with it for 4 weeks', 'Retest and compare']],
      ['Maintain consistent physical activity', ['Move 20 minutes on 5 days', 'Add one active hobby']],
      ['Develop healthy nutrition habits', ['Drink water with every meal for a week', 'Add vegetables to one meal a day', 'Plan meals for 3 days']],
      ['Start gently and safely', ['Choose a low-impact activity', 'Do it twice this week'], 'beginner'],
      ['Monitor fitness milestones', ['Log your sleep for 7 days', 'Write down your next milestone']]
    ],
    ch: [
      ['Move for 20 minutes', 'daily', 'normal', 'vitality', 'move_today'],
      ['Drink enough water today', 'daily', 'easy', 'vitality', 'water_today'],
      ['Log last night’s sleep', 'daily', 'easy', 'vitality', 'sleep_today'],
      ['Complete 3 workouts this week', 'weekly', 'normal', 'vitality'],
      ['Retest your fitness baseline', 'monthly', 'normal', 'vitality'],
      ['Stay active for 30 days', 'epic', 'hard', 'consistency'],
      ['Beat your own fitness test', 'boss', 'hard', 'vitality']
    ] },
  education: { main: 'Academic Excellence', hint: 'e.g. Pass my board exam with a strong score',
    subs: [
      ['Establish a study schedule', ['Choose your study times for the week', 'Study at the planned time 5 times']],
      ['Complete assigned learning materials', ['List your current materials', 'Finish one chapter or module']],
      ['Improve understanding of a weak subject', ['Pick one weak topic', 'Practise 10 questions on it', 'Explain it in your own words']],
      ['Prepare for examinations', ['Write down your exam dates', 'Make a review plan', 'Take a practice test'], 'exam'],
      ['Complete a course or certification', ['Choose the course', 'Finish its first week'], 'course']
    ],
    ch: [
      ['Study for 25 focused minutes', 'daily', 'normal', 'intelligence', 'study_today'],
      ['Review your notes for 10 minutes', 'daily', 'easy', 'intelligence'],
      ['Follow your study plan all week', 'weekly', 'normal', 'consistency'],
      ['Take a practice test', 'monthly', 'normal', 'intelligence'],
      ['Finish a full course module', 'epic', 'hard', 'intelligence'],
      ['Pass your target exam', 'boss', 'elite', 'intelligence']
    ] },
  career: { main: 'Career Momentum', hint: 'e.g. Earn a promotion within a year',
    subs: [
      ['Plan your work week', ['Write your top 3 priorities every Monday', 'Review them every Friday']],
      ['Master your time', ['Use two focus blocks a day for a week', 'Remove one recurring time-waster']],
      ['Grow one career skill', ['Pick the skill that matters most', 'Practise it for 2 weeks', 'Show the result to someone']],
      ['Define your career objective', ['Write a one-year career goal', 'Update your CV or portfolio']],
      ['Land a new role', ['List 10 target companies', 'Send 5 applications', 'Prepare for interviews'], 'jobsearch']
    ],
    ch: [
      ['Finish your top priority task', 'daily', 'normal', 'productivity', 'task_today'],
      ['Plan tomorrow in 5 minutes', 'daily', 'easy', 'productivity'],
      ['Weekly work review', 'weekly', 'normal', 'productivity'],
      ['Update your CV or portfolio', 'monthly', 'normal', 'productivity'],
      ['Deliver a project milestone', 'epic', 'hard', 'productivity'],
      ['Reach your career objective', 'boss', 'elite', 'productivity']
    ] },
  personal: { main: 'Self Mastery', hint: 'e.g. Become someone who keeps promises to myself',
    subs: [
      ['Build discipline', ['Wake at a set time for 7 days', 'Keep a phone-free first hour for 5 days']],
      ['Build confidence', ['Write down one fear to face', 'Do one thing outside your comfort zone']],
      ['Strengthen consistency', ['Pick one keystone habit', 'Keep it for 21 days']],
      ['Emotional development', ['Journal for 7 days', 'Name one pattern you noticed']]
    ],
    ch: [
      ['Journal for 5 minutes', 'daily', 'easy', 'consistency'],
      ["Keep today's habits", 'daily', 'normal', 'consistency', 'habit_today'],
      ['Weekly reflection', 'weekly', 'normal', 'consistency'],
      ['Monthly growth review', 'monthly', 'normal', 'consistency'],
      ['Keep one habit for 21 days', 'epic', 'hard', 'consistency'],
      ['Keep one habit for 66 days', 'boss', 'elite', 'consistency']
    ] },
  lifestyle: { main: 'Organized Life', hint: 'e.g. A calm home and a routine that runs itself',
    subs: [
      ['Design a daily routine', ['Write your morning routine', 'Follow it for 5 days']],
      ['Handle responsibilities', ['List your recurring chores', 'Give each chore a day']],
      ['Organize your space', ['Declutter one drawer or shelf', 'Declutter one full room']],
      ['Sort your life admin', ['Gather important documents in one place', 'List upcoming renewals and due dates']]
    ],
    ch: [
      ['10-minute tidy', 'daily', 'easy', 'productivity'],
      ['Plan your day', 'daily', 'easy', 'productivity'],
      ['Weekly reset', 'weekly', 'normal', 'productivity'],
      ['Monthly life admin', 'monthly', 'normal', 'productivity'],
      ['Declutter your whole home', 'epic', 'hard', 'productivity'],
      ['Run your routine for 30 days', 'boss', 'hard', 'consistency']
    ] },
  social: { main: 'Social Growth', hint: 'e.g. Build closer friendships and feel at ease meeting people',
    subs: [
      ['Improve communication', ['Start one conversation a day for a week', 'Ask one good follow-up question each time']],
      ['Strengthen relationships', ['Reach out to 3 people you care about', 'Plan one meet-up']],
      ['Grow your network', ['Join one group or community', 'Attend one event']],
      ['Contribute to your community', ['Find a way to help or volunteer', 'Do it once']]
    ],
    ch: [
      ['Message someone you care about', 'daily', 'easy', 'social'],
      ['Spend quality time with family or friends', 'weekly', 'normal', 'social'],
      ['Join a community activity', 'monthly', 'normal', 'social'],
      ['Build one new friendship', 'epic', 'hard', 'social'],
      ['Host or lead a gathering', 'boss', 'hard', 'social']
    ] },
  custom: { main: 'Custom Mission', hint: 'Describe the goal in your own words',
    subs: [
      ['Define what success looks like', ['Write the finish line in one sentence', 'Decide how you will measure it']],
      ['Break it into milestones', ['Write 3 milestones', 'Give each one a target date']],
      ['Take the first step', ['Do the smallest possible first action']]
    ],
    ch: [
      ['Work on your goal for 15 minutes', 'daily', 'normal', 'consistency'],
      ['Weekly goal review', 'weekly', 'normal', 'consistency'],
      ['Reach your first milestone', 'epic', 'hard', 'consistency']
    ] }
};

A.TX_CATS = ['Food', 'Transport', 'Bills', 'Shopping', 'Health', 'Education', 'Entertainment', 'Housing', 'Debt payment', 'Savings', 'Salary', 'Business', 'Gift', 'Other'];
A.HEALTH_TYPES = { workout: ['Workout', 'min'], steps: ['Steps', 'steps'], sleep: ['Sleep', 'hrs'], water: ['Water', 'glasses'], weight: ['Weight', 'kg'] };

// Achievements unlock once, each worth a fixed milestone reward. "title" makes a selectable player title.
A.ACH = [
  { id: 'awakened', name: 'Awakened', desc: 'Complete the System Awakening', icon: 'spark', title: 'The Awakened', test: s => s.profile.onboarded },
  { id: 'quest_starter', name: 'Quest Starter', desc: 'Complete your first challenge', icon: 'flag', test: s => s.rewards.some(r => r.src === 'challenge') },
  { id: 'first_steps', name: 'First Steps', desc: 'Record your first transaction', icon: 'wallet', test: s => s.finance.transactions.length > 0 },
  { id: 'account_keeper', name: 'Account Keeper', desc: 'Track three accounts', icon: 'wallet', title: 'Ledger Keeper', test: s => s.finance.accounts.length >= 3 },
  { id: 'sub_clear', name: 'Milestone', desc: 'Complete a sub-mission', icon: 'check', test: s => s.subs.some(x => x.status === 'done') },
  { id: 'main_clear', name: 'Pathfinder', desc: 'Complete a main mission', icon: 'star', title: 'Pathfinder', test: s => s.mains.some(m => m.status === 'done') },
  { id: 'streak_3', name: 'Warming Up', desc: 'Reach a 3-day streak', icon: 'repeat', test: s => s.streak.best >= 3 },
  { id: 'streak_7', name: 'Unbroken', desc: 'Reach a 7-day streak', icon: 'repeat', title: 'Unbroken', test: s => s.streak.best >= 7 },
  { id: 'streak_30', name: 'Iron Will', desc: 'Reach a 30-day streak', icon: 'repeat', title: 'Iron Will', test: s => s.streak.best >= 30 },
  { id: 'level_5', name: 'Rising', desc: 'Reach level 5', icon: 'up', test: s => A.E.levelInfo().level >= 5 },
  { id: 'level_10', name: 'Ascendant', desc: 'Reach level 10', icon: 'up', title: 'Ascendant', test: s => A.E.levelInfo().level >= 10 },
  { id: 'multi_path', name: 'Many Paths', desc: 'Run 3 main missions at once', icon: 'grid', test: s => s.mains.filter(m => m.status === 'active').length >= 3 },
  { id: 'boss', name: 'Boss Slayer', desc: 'Defeat a boss challenge', icon: 'trophy', title: 'Boss Slayer', test: s => s.rewards.some(r => r.src === 'challenge' && r.cad === 'boss') },
  { id: 'saver', name: 'Saver', desc: 'Reach a savings goal', icon: 'wallet', test: s => s.finance.goals.some(g => g.target > 0 && g.current >= g.target) },
  { id: 'balanced', name: 'Balanced', desc: 'Reach 20 in every attribute', icon: 'target', title: 'Balanced One', test: s => A.ATTR_KEYS.every(k => s.attributes[k] >= 20) }
];
