# Metanoia: test build v6.2

*Every ending is a door.* Formerly ASCEND.

ASCEND turns real progress (money, health, study, work, habits) into an RPG: missions, EXP, levels, ranks, attributes and achievements. This build is the offline, guest-mode version that runs fully on the phone.

## Open it

- **Quickest:** open `index.html` in Chrome on Android or desktop. Everything works from the file, but the app can't be installed and won't cache itself for offline use this way.
- **As an installable offline app:** serve the folder over HTTPS (or `http://localhost`), for example with GitHub Pages or `python3 -m http.server`. Open it in Chrome, then use *Add to Home screen*. After the first visit it opens with no connection.
- First run plays the **System Awakening** cinematic (about ninety seconds, skippable), then registration (10 short steps). Returning players go straight to Home. Settings can replay it.
- Data from v3.1 and earlier upgrades automatically. Your EXP, missions and finance records are kept exactly as they were.
- Data from the first test build (`ascend.offline.v1`) is upgraded automatically on first open, and the old copy is kept untouched.

## The home screen

Home only shows what you need right now:

1. **Hero card:** the live clock, your name, title, level, rank, EXP bar and streak.
2. **One alert line,** only when something needs you (a fading familiar, a mission about to run out, a due ritual).
3. **Next up:** the single most useful thing to do next, with one button.
4. **Today:** up to three things left, and how many are done.
5. **Familiar and enemy:** two small tiles. Tap either to open it.
6. **Four shortcuts:** Finance (shows what you have available), Calendar, Rituals, Allies (a dot means a request or rally is waiting).

Everything else is one tap away: **Missions**, **Modules** and **Status** in the bottom bar, the centre **+** for quick logging, and the gear for **Settings**.

## What is in this build

| Area | Included |
| --- | --- |
| Onboarding | All 10 Awakening steps, skippable optional steps, runs once, works offline |
| Missions | 8 categories, one primary plus extra main missions, sub-missions with steps, pause / replace / complete, recommended sub-missions by goal, situation and pace |
| Challenges | Daily, weekly, monthly, epic and boss; custom challenges; some auto-verify from your logs |
| RPG | EXP ledger, levels, ranks, 7 attributes, 15 achievements, titles, streaks, system log |
| Rewards safety | Daily EXP cap, per-activity limits, cooldowns, duplicate detection, idempotent rewards, no user-typed EXP, no reward for weight or spending amounts |
| Finance | Accounts (cash, bank, e-wallet, credit, investment), income / expense / transfer, budgets, savings goals, debts, 6-month analytics, net worth |
| Other modules | Health log (steps, workout, water, sleep, weight), study sessions, to-dos, habits with 7-day view |
| Data | Local storage with a recovery copy, JSON backup and restore (v1 and v2 files), erase all, offline service worker |

## New in v6.2
- Anime-style familiars, drawn again with line art, cel shading and expressive eyes.
- A Journal screen (Modules, Mind & Heart, Home): search, filters, entries by day; read, edit or delete any entry. Saving an entry shows an Open button that goes to it.
- Calmer bars, cards and rows. Admin announcements can add a button that opens a screen in the app.
- `tests/v62.test.js` covers the journal flow, the familiar drawing and the admin screen button.

## New in v6.0: Metanoia

- **New name and logo.** ASCEND is now Metanoia, "a turning of the heart". The logo is a flame of feathers rising out of a broken ring toward a dawn star: rebirth and a second chance. App icons, title screen, top bar and the admin page all use it. Saves, keys and online play carry over unchanged.
- **A heavier opening.** The prologue starts inside the player's head on the morning they almost give up: grey, exhausted, empty. No harm, method or act is ever named. Then the light answers in short poems and offers Metanoia as the chance to fight back.
- **Verses everywhere.** A verse of the day on Home, a line under every reward, failure, level and Sin scene, on record sheets, in empty screens and in reminders. All written for Metanoia.
- **Art-matched look.** Buttons with an inked edge and soft light, presses that bloom like ink, rewards that rise as embers, screens that drift in.
- **Hands-on records.** You seal a record by pressing and holding, and can say whether you feel heavier, the same or lighter afterwards.
- **Reminders when closed.** Inside the Android app with the native bridge, reminders become real alarms. In a browser they still only arrive reliably while the app is open; Settings says which you have. Details: `docs/REMINDERS.md`.
- **Support.** A quiet line on the title screen and a Support page in Settings with the NCMH crisis line (1553), 911 and a helpline finder.
- **Layout.** More fixes so text stays inside buttons and boxes on small phones.

## New in v5.1

- **No narrator.** Story lines show as text only. The voice settings are gone.
- **Missions need real records.** Tapping a step, challenge or mission opens the record it is about: names for a list, a plan and date, minutes walked each day, an amount, or a written note. Nothing completes, and no EXP is given, without it. Modules > Records keeps them all.
- **Look & theme.** Settings > Look & theme: six themes or your own accent, base, font, corners, panels, spacing and background.
- **Redrawn art.** Anime-style hooded shadows in the prologue, and the Seven Sins drawn as characters.
- **Text that fits.** Titles, steps and buttons wrap inside their panel; big titles shrink on narrow phones.
- **No AI.** The AI assistant screen and its setting are removed.
- **Admin.** The admin page has a Look tab with the same themes.

## New in v5.0

- **Layout fixes.** Buttons no longer get cut off on Rituals or any other list (the cause and fix are in `docs/AUDIT-v5.md`).
- **Cleaner look.** Rounded cards and buttons, calmer backgrounds, a simpler bottom bar, and a much shorter home screen.
- **Familiar** (Modules > Familiar). Unlocks at LV 5. Choose Lumen, Aerin or Kiro and name it. The egg hatches after 3 days of real progress. It grows through Hatchling, Juvenile, Adult and Ascended as affinity and age rise, gains stats from the attributes you train, and adds a little damage against Sins. Days with no progress hurt it, failed missions hurt it, and after a full week of neglect it starts fading. Finish 3 missions within 2 days to bring it back, or it falls and is remembered in a memorial. It never gives EXP and never touches finance records.
- **Sins with their own identity.** Each Sin first appears disguised as something ordinary (your warm bed, a limited-time sale banner, your own reflection), then unmasks with its own transition, sigil, eyes, way of moving and motto. Their servants share the look.
- **Cinematic scenes.** Letterbox bars, film grain, slow reveals, screen shake and flashes for unmasking, encounters, attacks, phases, defeats and familiar moments. A Skip button on the long ones. Reduced or Off motion settings still work.
- **Sound.** A click on every button (three kinds, plus toggles and the bottom bar; can be switched off in Settings), a reverb space, richer effects, a signature sound for each Sin, and a new music engine with pads, bass, arpeggios, a lead and drums for each mood and each Sin. Everything is generated in code, so nothing is downloaded and there are no licensing issues.
- **Online play on GitHub** (Modules > Allies). Off until you turn it on. Player IDs, allies, daily rallies, co-op missions, an opt-in weekly board, and an offline outbox. Players need no GitHub account: like MeiNote, the app uses the game owner's key for the ASCEND-Online repository, each player's file there is signed with a key made on their phone, and a GitHub Action builds the board every 15 minutes. No other service is used. Details and limits in `docs/ONLINE.md`.
- **ASCEND Admin** (`admin/`). A separate page for the game owner to send announcements, notices, events and maintenance notes to every player or to chosen ASC-IDs, and to take players off the weekly board. Everything is signed with an admin key locked by a passphrase; players' apps show it on Home and in Modules > News, with an optional phone notification while ASCEND is open or recently used. Every ASCEND update includes the admin page too. See `docs/ADMIN.md`.

## New in v4.0

- **System Awakening cinematic:** a ruined city in rain, fog and ash; distant watchers; shadow hunters closing in; an apparent defeat; then the System interrupts, offers a chance, activates and teleports you into registration. Original art and sound, generated on the phone.
- **Enemies with their own look:** every Sin, both underlings, a new **Elite** underling and the companion each have their own silhouette, name, class, threat rank (E to CALAMITY), attack and relation to their Sin. Each Sin fights in its own arena with weather, a theme and three phases with new lines and attacks. Later Sins scale with your level.
- **Scenes:** boss entrances, enemy encounters, attacks, phase changes, mission acceptance and defeats. Full, Reduced and Off animation modes all work.
- **Music and sound:** an original music engine with moods (opening, calm, progress, encounter, victory) and a theme per Sin, plus new effects. Separate **music, effects and voice** volumes, and a music switch.
- **Mission briefings:** a new main mission opens a briefing (objective, why it matters, difficulty, expected time, milestones, activities, completion, rewards) with an Accept button. Sub-missions have a short briefing too. Main missions can be paused, **abandoned** and resumed.
- **Mission Archive:** completed, failed, paused and abandoned missions in one place.
- **Time:** a live clock (12 or 24 hour, with your time zone) on Home and mission screens; a **calendar** with month, week and day views and coloured marks for each area (tap a day to see everything logged); a **growth timeline** (7, 30 or 90 days); **reports** for a day, week, month or year compared with the period before.
- **Lockdown (opt-in):** if you turn it on, failing or giving up on a challenge locks ASCEND for 5 minutes to 2 hours. Rewards and missions close; your finance ledger and an **Emergency exit** stay open. ASCEND can't lock your phone or other apps; `docs/NATIVE-LOCKDOWN.md` explains what a native add-on would take.
- **Plans & Premium:** a Plans screen with Free, Premium and Supporter, cosmetics, subscription status, restore, billing history and a link to cancel in Google Play. **No purchase can happen in this build:** the buttons stay disabled until Google Play Billing and a verification server exist (`docs/BILLING.md`). Pricing research and a proposal are in `docs/PRICING.md`.

## New in v3.1: the Prologue

The first launch now opens with a short animated story before registration:

1. A title screen (tap to begin; sound and voice need that first tap).
2. Shadow figures close in and whisper doubt and despair: that you always quit, that nobody is waiting for you to grow, that it is quieter if you give up. Their lines are about giving up on goals, never about harm.
3. The screen fades to black for a few moments.
4. A low sound swells and a small light glows in the centre, growing a little. A gentle voice says it is not too late and that there is still hope.
5. A System prompt asks whether you want to continue. Choosing "Stay in the dark" makes the light wait with you, then it asks again.
6. The voice offers you a chance in life, and the System asks whether you accept it.
7. On Accept, the light floods outward, rays spin, particles stream toward you and five motivating lines are shown and spoken.
8. Streaks of light teleport you into registration, which now animates step by step and ends with another teleport into the game.

- **Skip** is on screen the whole time, and a **Sound** switch mutes it. It plays once; returning players never see it automatically. **Settings › Replay the prologue** plays it again.
- **Sound:** every effect is generated on the phone with Web Audio, so there are no audio files and it works offline. In-game scenes (mission complete, failed, achievement, level up, enemy defeated, Sin awakens) now have sounds too. Settings › Sound effects turns them off.
- **Lines:** shown on screen as text (the spoken voice was removed in v5.1).
- **More in-game animation:** slow motes of light drift behind every screen, primary buttons shine, and finishing registration teleports you into the game. All of it follows Settings › Animations (Full, Reduced, Off).
- The faint grid and glow behind screens in v3 were hidden by the page background; they now show.

## New in v3

- **Animations everywhere:** screen transitions, a HUD-style look (cut-corner panels, scanning player card, segmented EXP bar, sliding nav light), press ripples, and full-screen scenes for completed missions, failed missions, achievements, level-ups and defeated enemies. Settings › Animations: Full, Reduced or Off. Phones vibrate on rewards (can be switched off).
- **Record-to-complete missions:** missions like "Record today's transactions" open a form. Spending is saved as real expenses and the reward scene shows average spend per day, expected spend this week and money saved or left in budgets. Water, sleep, movement, study, focus work, mood, journal, gratitude, connections and calm breaks work the same way, and the numbers grow as you keep recording. All of it is on the **Insights** screen.
- **Rituals:** small repeating missions. Drink water every 2 hours (+0.2 Vitality) is on by default; stretch, rest your eyes and breathe can be switched on, and you can add your own.
- **Notifications:** rituals, timed missions (1 hour and 10 minutes left), Sin attacks and a daily reminder. See the limits below.
- **New paths:** Relationships, Mental Health, Emotional Health and Purpose. One new area is introduced every few days; try it for 3 days and it can grow into a main mission. **Mind & Heart** has mood check-ins, journal, gratitude, connections and a guided 1-minute breathing exercise.
- **The Seven Sins:** Sloth, Gluttony, Greed, Envy, Wrath, Lust (framed as instant gratification) and Pride. Each sends three underlings and a companion before fighting you, with a 72-hour Trial that needs photo proof. Every mission deals damage; missions in the Sin's own areas hit 1.5× harder. Underlings attack once a day with a timed mission; failing it heals them.
- **Motivational quotes** on missions, and **villain taunts** when you try to give up a hard or high-EXP mission, when a timed mission is mostly gone, and when one fails.
- **Timed missions:** Sin attacks, Trials and any custom challenge with a time limit. When time runs out the mission is marked failed.
- **Photo proof and the Hall of Proof:** epic, boss and Trial missions (and custom ones you choose) need a photo. Each lands in the Hall of Proof with its honour, how you did it and what you sacrificed. Photos stay on the phone (IndexedDB), are included in backups, and **Share** uses your phone's own share sheet.

### Notification limits (please read)

ASCEND is a web app (PWA), so: reminders show while ASCEND is open or was used recently. When it is installed to the home screen, Chrome on Android can wake it now and then to show due reminders, but Android decides when, so they can be late or skipped while the app is fully closed. Exact alarms while closed need the packaged Android build (instApped with native alarms) or a push server; neither is in this build.

### Why v2 may have shown no animations

v2 switched every animation off when the phone's own "Remove animations" (reduce motion) setting was on. v3 no longer does that: it follows the Animations setting inside ASCEND, which starts on Full.

## Not in this build yet

- Real purchases. Google Play Billing needs the app installed from Google Play and a purchase-verification server (`docs/BILLING.md`).
- Registered accounts (Google or email sign-in) and cloud sync. Settings shows *Guest*. The plan, without Supabase, is in `docs/ACCOUNTS.md`.
- Locking the phone or other apps. That needs a native Android add-on (`docs/NATIVE-LOCKDOWN.md`).
- Packaging with instApped.
- A first real run of online play. It goes live when the game owner creates ASCEND-Online and saves its key from Allies (`docs/ONLINE.md`).
- Linking an account to your player ID, blocking and reporting players, and a cheat-proof board.

## Testing

```
npm install jsdom
TZ=Asia/Manila node tests/app.test.js
```

1,080 automated checks run the real `index.html` in jsdom and pass in Asia/Manila, UTC and America/Los_Angeles time:

- `tests/app.test.js`: onboarding, every screen and form, reward rules and anti-farming, finance maths in cents, migration, backup import, storage recovery, local dates.
- `tests/v3.test.js`: record-to-complete missions, rituals, the Seven Sins, Sin attacks and timed failure, new paths, photo proof, scenes, notification planner.
- `tests/story.test.js`: the opening plays first, scenes in order, choices, skip, replay, sound and voice settings, safe story wording.
- `tests/v4.test.js`: upgrade from a v3.1 save, live clock and 12/24 hour, calendar views and day history, growth timeline, reports and period comparison, EXP never changing finance records, briefings and acceptance, abandon and resume, Mission Archive, enemy forces and Sin phases, Lockdown (off by default, limits, emergency exit, ledger stays open), subscription states, purchase safety (unverified purchases ignored, buttons disabled, no card fields), volume settings, every new screen with animations off.
- `tests/v5.test.js`: layout rules, the simpler home, the familiar's whole life, click sounds, Sin identities, cinematic scenes, the privacy whitelist, and two simulated players going through allies, rallies, co-op, the board and the offline outbox, and the GitHub version against a simulated GitHub (owner key setup, signed player files, finding new players by ID, messages, the board builder, forged files, tampered profiles, an expired key).
- `tests/v51.test.js`: no spoken lines, records each kind of mission needs (refused when empty or too short), the Records screen, every theme setting and its save, the redrawn shadows and Sins, text wrapping rules, and the admin Look tab.
- `tests/v62.test.js`: the Journal, the anime familiars and admin screen buttons.
- `tests/v6.test.js`: the rename and icons, the safe heavy monologue and the poems, verses, sealing records by press and hold, a week of reminders handed to a native bridge or Capacitor, the Support page and the admin rename.
- `tests/admin.test.js`: the admin page (admin key and passphrase, backup and restore, saving the game key, naming the admin), announcements reaching players (signature checks, Home line, News screen, one notification, targeted and retracted items, expiry, news off) and hiding players from the board, including forged news and forged hide lists.

Not covered by these tests, so not claimed as working: how animations, the cinematic and the music look and sound on a phone, smoothness on a mid-range Android phone, real Google Play purchases, the real GitHub API, sign-in, cloud sync, notifications on a device, installing as an app and deployment. See `docs/ARCHITECTURE.md`, "Manual checks".

## Folder

```
index.html            the app (generated from src/, do not edit by hand)
sw.js                 offline cache
manifest.webmanifest  install settings
icons/                app icons
admin/                the admin page (index.html is generated from admin.src.html by tools/build_admin.py)
src/                  the app split into modules
tools/build.py        python3 tools/build.py src index.html
tests/                app.test.js runs all suites (v3, story, v4, v5, admin, v5.1, v6)
docs/                 ARCHITECTURE, AUDIT-v4, AUDIT-v5, ONLINE, PRICING, BILLING, ACCOUNTS, NATIVE-LOCKDOWN
tools/board.js        builds the online board (run by GitHub Actions)
.github/workflows/    tests, GitHub Pages publishing, the online board
CHANGELOG.md          what changed from the first test build
```
