# Changelog

## v6.2 test build (2027-01-02)

Anime-style familiars drawn again from scratch, a Journal you can always find, and calmer, clearer screens. The admin page can now add a button that opens a screen in the app.

### Familiars
- Redrawn as chibi anime characters: clean dark line art, cel shading with a rim light, soft fur bangs with a shine, a fluffy chest, and big layered eyes (gradient iris, pupil, two catch-lights, lashes).
- Faces change with mood: closed happy eyes when thriving, heavy lids when hungry, a tear when fading, a small fang on the dragon.
- Each species grows visibly: the star fox gains tails and a star pendant, the dragon's wings and horns grow, the crystal cat gains shards, a forehead gem and a collar.

### Journal
- New Journal screen: every journal and gratitude entry, newest first, grouped by day with that day's mood, a search box and All, Journal and Gratitude filters.
- Tap an entry to read it in full, edit it or delete it.
- After saving an entry from anywhere (the + menu, Mind & Heart or a mission step), a notice says "Saved to your Journal" with an Open button that goes straight to the entry and highlights it.
- Ways in: Modules (with the entry count and the latest line), Mind & Heart (latest three entries and "Open your journal"), and Home (your last entry).

### Look
- Softer top bar and bottom bar, a highlighted pill for the current tab, calmer card borders and shadows, tappable rows that light up, clearer icon tiles and empty states.

### Admin
- Announcements can carry a button that opens a screen in the app: Journal, Mind & Heart, Missions, Familiar, Records, Support or Status. Only these screens are accepted.

### Checked
- 1,150 automated checks in three time zones.
- Compatibility workflow: loads and plays on Chromium 85, 91, 100 and 107 and today's Chrome with no page errors.
- Screenshots workflow: journal flow and a grown familiar captured.

### Not checked
A real phone. The Realme 9 Pro has still not been tried directly.

## v6.1 test build (2026-12-26)

Runs on older Android WebViews, and the familiars are redrawn in an anime style. The admin page is unchanged apart from the version.

### Why it did not work on some phones
Opened in older Chrome engines (the engine Android WebView uses) by the new Compatibility workflow:
- **Chrome 110 and older (no `color-mix`)**: primary buttons, the ones that move you forward, were dark on dark and nearly invisible. A declaration that mixes `var()` with `color-mix()` becomes empty in those engines instead of falling back. The build now adds a fallback rule for every such declaration.
- **Chrome 86 and older (no `inset`)**: the full-screen intro had no size, so the title screen was blank. The build now spells `inset` out, and adds `vh` fallbacks for `dvh`.
- If storage is blocked by the WebView, the app now keeps running with progress in memory instead of failing.

### New
- A start-up guard (plain ES5) records start-up errors. If nothing shows after a few seconds it shows a screen with the reason, the WebView version, **Start in safe mode** (no intro, gentle animations) and **Try again**. Add `?diag=1` to see it on demand.
- Familiars: chibi proportions, big glossy eyes with a coloured iris and highlights, blush, and faces that change with mood (happy arcs, heavy lids, tears).
- `.github/workflows/compat.yml` and `tools/compat-run.js`: open and play the app in Chromium 85, 91, 100 and 107 and today's Chrome, saving screenshots and errors on the compat-results branch.

### Not checked
A real Realme 9 Pro. Its WebView version is not known; the problem screen shows it if it still fails.

## v6.0 test build: Metanoia (2026-12-23)

ASCEND is renamed Metanoia, with a new logo, a heavier opening story, verses throughout, an art-matched look, press-and-hold records, alarm reminders through the Android app and a Support page. The admin page is renamed and restyled too. Saves, keys, storage and the ASCEND-Online repository keep their names, so nothing is lost.

### New files
`src/41-logo.js`, `src/77-poetry.js`, `src/78-reminders.js`, `src/79-support.js`, `icons/icon-maskable-512.png`, `docs/REMINDERS.md`, `docs/android/MetanoiaReminders.kt`, `tests/v6.test.js`.

### Changed
`src/00-head.html` (v6 styles, layout guards), `src/72-story.js` (monologue, poems, new prompts), every screen's visible name, `icons/*`, `manifest.webmanifest`, `sw.js` (cache metanoia-shell-v6-0), `src/10-core.js` (6.0.0-test), `admin/admin.src.html`, tests, README and docs.

### Not checked
How it looks and moves on a phone, and the Android alarm code (written as a starting point, not built). Layout was checked with a print renderer at 360 px, which is close to a phone but not the same.

## v5.1 test build (2026-12-17)

No narrator, redrawn shadows and Sins, text that fits, missions that need real records, and your own themes. The admin page gets the same look. Older saves upgrade automatically.

### Removed

- The spoken narrator. Story lines are shown as text only, and the voice settings are gone.
- The AI assistant screen, its consent switch and its data. Old saves drop the setting. The sparkle icon is now a plain diamond.
- The drifting dots behind every screen, which read as stray marks on the panels, and the glitch shimmer on prologue lines.

### Missions need real records

Every step, challenge, sub-mission without steps and main mission without sub-missions now asks for the record it is about. A step like "List 5 people" needs five different names. "Plan time with one" needs a plan and a date, which goes into Tasks. "Walk 20 minutes a day for a week" needs seven days of walks. Money steps need an amount, notes need a real sentence. Tapping the box opens the record sheet; nothing completes without it and no EXP is given. Records are kept on the new Records screen (Modules).

### Look & theme

Settings > Look & theme: six themes (System, Monarch, Ember, Jade Hunter, Crimson Gate, Steel), or build your own from accent colour (any colour), base tint, font, corners, panels, spacing and background. The whole stylesheet follows the theme. Saved on the device.

### Art

The five speaking shadows of the prologue are hooded figures with anime eyes, bangs, side locks, folds and a hem that frays into smoke. The Seven Sins are drawn as characters with faces, hair, clothes and their own objects. All drawn in SVG for ASCEND.

### Text that fits

List titles, step names, buttons, screen titles and badges wrap inside their panel instead of being cut. Big titles shrink on narrow phones. Prologue lines sit on a dark band so they stay readable over the figures.

### Admin

The admin page has a Look tab with the same themes, and starts from the game's theme on the same device.

### Files

New: `src/38-engine-v51.js`, `src/49b-art-v51.js`, `src/69b-actions-v51.js`, `src/72b-story-art.js`, `src/76-theme.js`, `tests/v51.test.js`. Changed: `src/00-head.html`, `src/10-core.js` (5.1.0-test), `src/23-data-v4.js`, `src/36-engine-v4.js`, `src/40-ui.js`, `src/45-fx.js`, `src/46-sound.js`, `src/50-screens.js`, `src/56-screens-v4.js`, `src/67-actions-v3.js`, `src/68-actions-v4.js`, `sw.js` (cache v5-2), `admin/admin.src.html`, tests.

### Not checked

How it looks on a phone. The tests check the code, not the screen, so the art and the layout still need a look on your device.

## v5.0 test build (2026-12-16)

Fixes, a simpler home, the familiar, Sin identities, cinematic scenes, new sound and music, and online play. Older saves upgrade automatically.

### New files

`src/24-data-v5.js`, `src/37-engine-v5.js`, `src/39-net-v5.js`, `src/46b-sound-v5.js`, `src/49-art-v5.js`, `src/57-screens-v5.js`, `src/69-actions-v5.js`, `src/74-v5-late.js`, `tests/v5.test.js`, `tools/board.js`, `docs/ONLINE.md`, `docs/AUDIT-v5.md`, `.github/workflows/pages.yml`, `.github/workflows/board.yml`, `.gitignore`.

### Changed files

`src/00-head.html` (v5 styles, layout fix), `src/10-core.js` (version 5.0.0-test), `sw.js` (cache v5-0), `tests/app.test.js` (new home checks, v5 suite), `tests/story.test.js` (allows the GitHub addresses), `src/65-actions.js` (Erase all also removes the GitHub key), `README.md`, `docs/ARCHITECTURE.md`.

### Fixed

Cut-off buttons in lists; overflowing two-column grids; block elements inside buttons; doubled scene sounds; a familiar revival counted twice.

### Online play runs on GitHub only

Online play runs only on GitHub and players need no GitHub account, the way MeiNote works. The game owner saves one fine-grained key, limited to the ASCEND-Online repository, from Allies; it is stored there scrambled and every app uses it. Each player's profile and messages are one file in ASCEND-Online, signed with a key made on the phone, so nobody can post in another player's name. A GitHub Action checks the signatures and builds the index and board. Firebase and the gist version were dropped. Known limits are in `docs/ONLINE.md`.

### ASCEND Admin

New `admin/` page (`admin/admin.src.html`, built by `tools/build_admin.py`) for announcements, notices and hiding players from the board, signed with an admin key locked by a passphrase. New `src/75-news.js` shows news in the game (Home line, Modules > News, phone notifications while open). `tools/board.js` and the board workflow name the admin (from `ASCEND_ADMIN_ID`, or the first signed admin file) and apply the admin's hide list. `sw.js` (cache v5-1) never serves the game in place of the admin page. Tests: `tests/admin.test.js`. Docs: `docs/ADMIN.md`.

### Not done

A push server for notifications while ASCEND is closed, a first run against the real GitHub API, blocking and reporting, a cheat-proof board, visual and audio checks on a phone.

## v4.0 offline test build (2026-12-16)

Experience, gameplay, finance and monetization overhaul, built on v3.1 without a restart. Older saves upgrade automatically.

### New files

`src/23-data-v4.js`, `src/36-engine-v4.js`, `src/48-fx-v4.js`, `src/56-screens-v4.js`, `src/68-actions-v4.js`, `tests/v4.test.js`, `docs/AUDIT-v4.md`, `docs/PRICING.md`, `docs/BILLING.md`, `docs/ACCOUNTS.md`, `docs/NATIVE-LOCKDOWN.md`.

### Changed files

`src/00-head.html` (v4 styles), `src/10-core.js` (version), `src/46-sound.js` (music engine, volume buses, new effects), `src/72-story.js` (System Awakening), `src/50-screens.js` (clock, briefings, settings, modules), `src/55-screens-v3.js` (enemy art in the Sins list), `sw.js` (cache v4-0), `tests/app.test.js` and `tests/story.test.js` (canvas stub, new scene order, v4 suite), `README.md`, `docs/ARCHITECTURE.md`.

### Added

System Awakening cinematic; enemy silhouettes, Elite underlings, threat ranks, arenas, Sin phases and level scaling; boss intro, encounter, attack, phase and acceptance scenes; music moods and per-Sin themes with separate volumes; mission briefings, abandon and resume, Mission Archive; live clock, calendar, growth timeline, reports with comparison; opt-in Lockdown; Plans & Premium, subscription state, Google Play Billing structure (disabled until a server exists); ASCEND AI consent screen; cosmetics.

### Not done

Real purchases, sign-in, cloud sync, an AI provider and a phone-level lock (see README).

## v3.1 offline test build (2026-12-15)

The Prologue: an animated story before registration, plus sound and more animation in the game.

### Changed files

- `index.html`: rebuilt from `src/`.
- `sw.js`: cache `ascend-shell-v3-1` so phones pick up the update.
- `src/00-head.html`: Prologue, teleport, ambient light and onboarding animation styles; the page background moved to `html` so the v3 grid and glow show.
- `src/10-core.js`: version 3.1.0-test; `sound`, `voice` and `intro` settings.
- `src/45-fx.js`: scene sounds, `FX.teleport`, `FX.arrive`, ambient motes.
- `src/50-screens.js`, `src/67-actions-v3.js`: Sound effects and Story voice switches, Replay the prologue.
- `src/70-onboarding.js`: animated steps, light burst and sound on the Awakening and Activation steps, teleport into the game.
- `src/80-boot.js`: the Prologue plays before the Awakening on a new game.
- `tests/app.test.js`: skips the Prologue before onboarding; runs `tests/story.test.js`.

### New files

`src/46-sound.js`, `src/72-story.js`, `tests/story.test.js`.

## v3 offline test build (2026-12-15)

Built on v2 with the same clean Home. Everything below runs offline on the phone.

### Changed files

- `index.html`: rebuilt from `src/`.
- `sw.js`: cache `ascend-shell-v3`; opens the right screen when a notification is tapped; shows due reminders when Chrome wakes an installed app (periodic sync).
- `src/00-head.html`: HUD styling and all v3 animations; removed the rule that turned every animation off when the phone's reduce-motion setting was on.
- `src/10-core.js`, `src/30-engine.js`, `src/40-ui.js`, `src/50-screens.js`, `src/65-actions.js`, `src/80-boot.js`: v3 fields, Resilience attribute, decimal attribute gains, one-time missions, reward routing to scenes, game tick, new Home lines, Sins tab, settings.
- `tests/app.test.js`: Home now has 6 shortcuts and Quick add 10 entries; new screens added to the render check.

### New files

`src/22-data-v3.js`, `src/35-engine-v3.js`, `src/45-fx.js`, `src/47-notify.js`, `src/55-screens-v3.js`, `src/67-actions-v3.js`, `tests/v3.test.js`.

### Added

- Animations: screen transitions, press ripples, particles, scenes for complete / fail / achievement / level-up / defeated enemy / Sin introduction; Animations setting (Full, Reduced, Off) and vibration.
- Record-to-complete missions with 11 entry types and growing stats (average spend per day, expected week, saved this month, water, sleep, movement, study, mood, connections); Insights screen.
- Rituals (water every 2 hours on by default) and notifications for rituals, timed missions, Sin attacks and a daily reminder.
- Relationships, Mental Health, Emotional Health and Purpose paths, introduced over time and growable into main missions; Mind & Heart screen with mood, journal, gratitude, connections and guided breathing.
- The Seven Sins with underlings, companions, Trials, daily timed attacks, damage and healing; 13 new achievements, several with titles.
- Motivational quotes, villain taunts on giving up, timed missions that fail, custom time limits.
- Photo proof, Hall of Proof with honour / how / sacrifice, sharing through the phone's share sheet, photos in backups.

## v2 offline test build (2026-12-14)

Built from the first offline test build (v1). The app was reorganised into modules, and Home was rebuilt to show only today's essentials.

### Changed files

- `index.html`: rewritten. Generated from `src/`.
- `sw.js`: new cache name, caches the icons, falls back to the app when offline.
- `manifest.webmanifest`: app id, start page, icons (v1 had none).
- `README.txt`: replaced by `README.md`.

### New files

`icons/`, `src/`, `tools/build.py`, `tests/app.test.js`, `docs/ARCHITECTURE.md`, `CHANGELOG.md`.

### Added

- System Awakening onboarding (10 steps, runs once).
- Main missions with sub-missions and steps, eight categories, primary mission, pause, replace and complete.
- Daily, weekly, monthly, epic and boss challenges; custom challenges; auto-verified challenges.
- Seven attributes, ranks, 15 achievements, titles, streaks, system log.
- Reward rules: daily cap, cooldowns, per-activity limits, duplicate checks.
- Finance: debts, net worth, credit and investment accounts, reachable analytics.
- Health, learning, tasks and habits modules.
- Backup import for v1 and v2 files, recovery copy, erase all.

### Fixed

- The day changed at 8 AM in the Philippines because dates used UTC. Dates now use the phone's local time.
- The Analytics screen had no way to open it.
- Custom missions could be given up to 500 EXP each. EXP now follows fixed rules.

### Removed

- Demo data on first run. New players start empty and set up through the Awakening. Existing v1 data is kept.
