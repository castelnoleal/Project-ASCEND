# ASCEND architecture (offline build v4.0)

## Modules

`index.html` is built from `src/` by `tools/build.py`. Each file becomes one script block and adds to `window.ASC`.

| File | Module | Purpose |
| --- | --- | --- |
| 00-head.html | — | Meta, theme (navy, electric blue, gold), layout shell |
| 10-core.js | `ASC` | Local dates, money in cents, schema v2, load / save, v1 migration, backup parsing |
| 20-data.js | `ASC.CATS`, `TEMPLATES`, `ACH` | Categories, mission templates, situations, achievements |
| 22-data-v3.js | `ASC.SINS`, `INPUTS`, `QUOTES`, `RITUAL_DEFAULTS`, `HONORS` | New paths and templates, the Seven Sins, quotes, ritual defaults, v3 achievements |
| 30-engine.js | `ASC.E`, `ASC.F` | Rewards gate, levels, ranks, challenges, mission generation, recommendations, finance maths |
| 35-engine-v3.js | `ASC.E`, `ASC.media` | Boss damage (wraps `E.grant`), Sin attacks and Trials, timed failure, paths, rituals, `recordInput` and `stats`, proof gallery, photo store (IndexedDB) |
| 40-ui.js | `ASC.ui` | Hash router, sheets, toasts, reward routing, game tick |
| 45-fx.js | `ASC.fx` | Scene queue (complete, fail, achievement, level, foe, intro), particles, ripples, haptics, screen transitions |
| 46-sound.js | `ASC.sound` | Synthesized sound effects (Web Audio, no files), drones, a reading-time pause for story lines (the spoken voice was removed in v5.1) |
| 47-notify.js | `ASC.notify` | Notification planner (pure), firing and de-duplication, schedule handed to the service worker |
| 50-screens.js | — | Home, Missions, Mission detail, Modules, Status, Advisor, Settings |
| 55-screens-v3.js | — | Sins, boss detail, Hall of Proof, Rituals, Mind & Heart, Insights, ritual check-in, notification settings |
| 60-modules.js | — | Finance, Health, Learning, Tasks, Habits screens |
| 65-actions.js | `ASC.act` | Every form and button action |
| 67-actions-v3.js | `ASC.act` | Record-to-complete forms, proof photos, sharing, rituals, paths, give-up taunts, custom timers, backup with photos |
| 70-onboarding.js | `ASC.onboarding` | System Awakening |
| 72-story.js | `ASC.story` | The Prologue: title screen, shadows, blackout, light, System prompts, infusion, teleport; skip and replay |
| 80-boot.js | — | Start-up, offline status, service worker |

Routes: `#home`, `#missions`, `#missions/challenges`, `#mission/<id>`, `#modules`, `#finance[/ledger|budgets|goals|debts|analytics]`, `#health`, `#learning`, `#tasks`, `#habits`, `#status`, `#settings`, `#advisor`, and in v3 `#missions/bosses`, `#boss/<sin>`, `#gallery`, `#rituals`, `#mind`, `#insights`, `#checkin/<ritual>` (opened from a ritual notification).

## Data (localStorage `ascend.data.v2`)

```
version: 2, deviceId, mode: 'guest', createdAt, updatedAt
profile   { name, title, onboarded, difficulty, currency, reduceMotion, secondary[] }
attributes{ finDiscipline, finAwareness, vitality, intelligence, productivity, consistency, social }
mains     [{ id, cat, title, goal, status active|paused|done, primary, difficulty }]
subs      [{ id, mainId, title, status active|suggested|paused|done, tasks[{id,title,done}] }]
challenges[{ id, title, cat, cad daily|weekly|monthly|epic|boss, diff, attr, verify?, source system|custom, status, doneKeys[] }]
rewards   [{ key, src, kind, exp, attr, at, day }]   // the EXP ledger
achievements { id: isoDate }, streak { current, best, last }
finance   { accounts, transactions, budgets, goals, debts }
health, learning, tasks, habits, journal
meta      { lastBackup, migratedFrom }, tombstones[{ id, kind, at }]
```

Every record has `id`, `createdAt`, `updatedAt`, and deletes leave a tombstone, so a future sync can merge by last-writer-wins.

Each save first copies the previous save to `ascend.data.v2.prev`. If the main copy is unreadable, the app loads the previous one. Data written by a newer app version is loaded read-only and never overwritten.

## Rewards

Total EXP is the sum of the `rewards` ledger, so it can always be recomputed. Every reward goes through `E.grant`, in this order:

1. **Duplicate:** a reward key (for example `ch:<id>:2026-12-14`) can only pay once.
2. **Per activity:** cooldown of 60 s, and a daily limit per kind: transactions 2 EXP ×5, health logs 5 ×3, study 1 per 5 min up to 30 ×3, to-dos 8 ×10, habits 5 ×8, sub-mission steps 8 ×12.
3. **Daily cap:** repeatable sources stop at 300 EXP per day.

Challenge EXP = difficulty (easy 10, normal 20, hard 35, elite 50) × cadence (daily 1, weekly 3, monthly 6, epic 10, boss 15). Custom challenges earn ×0.8. Challenges confirmed by your own logs earn +25%. Milestones (sub-mission 60 × pace, main mission 300, achievements 50) are one-time and not capped.

Nothing rewards spending, income size, weight loss or extra exercise volume. Weight is tracked only. Users cannot type an EXP amount.

Levels: EXP to next level = 100 + (level − 1) × 35. Ranks follow level thresholds as in v1.

## Migration from v1

`ascend.offline.v1` is converted once: accounts, transactions, budgets and goals keep their ids and values. v1 attributes map to the new seven. Total v1 EXP becomes one ledger entry (`migrate:v1`) so level and progress are unchanged. v1 missions become daily challenges (custom ones stay custom, with the v2 EXP rules). The v1 key is left in place as a rollback copy. Backup files from either version can be imported in Settings.

## v3 additions to the data

Same schema version (2); new fields are filled in on load, so v2 saves open unchanged.

```
attributes.resilience            8th attribute (Mental and Emotional paths)
mind { moods[], entries[], calm[] } · social { logs[] } · finance.noSpend[]
rituals[]   { kind, title, every (h), from, to, attr, gain, enabled, last }
aspects{}   per path: stage new → trial → main (or later), trialId
bosses{}    per Sin: stage 0–2 underlings, 3 companion, 4 the Sin; hp, dealt, defeatedAt
gallery[]   { title, honor, how, sacrifice, mediaId, exp, date } (photo in IndexedDB 'ascend-media')
failures[]  { cid, title, sin, why, healed, seen }
challenge   + input, proof, deadline, once, sin, minion, trial, dmg
settings    + motion (full|reduced|off), haptics, notify { on, rituals, timed, boss, daily }
settings    + sound, voice, intro (v3.1) · meta + prologueSeen, prologueDone, prologueAt
```

Boss damage = EXP granted (+ mission bonus) × 1.5 in the Sin's areas, × 0.75 elsewhere. Achievement, migration and boss EXP deal none. Underling HP 100, companion 250, Sin 600, each × (1 + 0.3 × Sin index). A Sin defeat grants 200 EXP. A failed Sin mission heals the current fighter by 15%. Ritual and mind/social logs go through the same reward gate (ritual 2 EXP up to 16 a day; mind and social 4 EXP up to 4 a day).

## v4 additions

New source files: `23-data-v4.js` (enemy shapes, forces, arenas, threat ranks, music moods, plans, cosmetics, AI scopes, Lockdown limits), `36-engine-v4.js` (migration, reward gate additions, enemy forces and phases, briefings, archive, clock, calendar, timeline, reports, Lockdown, subscription state, `A.billing`, `A.ai`, `A.sync`), `48-fx-v4.js` (weather canvas, enemy art, System notices, new scenes), `56-screens-v4.js` (new screens and router hooks), `68-actions-v4.js`. Changed: `46-sound.js` (music engine and volume buses), `72-story.js` (System Awakening), `50-screens.js`, `55-screens-v3.js`, `00-head.html`.

New data: `settings.clock24`, `settings.music`, `settings.vol {music, sfx, voice}`, `settings.lockdown {on, minutes, onFail, onGiveUp, perDay}`, `lockdown {until, startedAt, reason, log}`, `account {plan, sub, purchases, history, cosmetics, equipped, supporter}`, `ai {consent, consentAt, usage}`, `mains[].acceptedAt / abandonedAt`, `rewards[].cat`, `bosses[].scale / phase`, `meta.v4`. All are filled in by `A.normalize` on first open, so older saves load unchanged.

Rules: during Lockdown `E.grant` returns `{granted: 0, reason: 'locked'}` except for achievements and migration. Only an entitlement marked `verified` by the server can change `account`. Purchases never touch the EXP ledger. Reports read finance totals from the ledger; rewards never write to it.

## v5 additions

- `src/24-data-v5.js`: familiar species, stages and moods (`A.FAMILIAR`), each Sin's identity (`A.SIN_ID`), co-op templates (`A.COOP`), online limits and the public field list (`A.ONLINE`).
- `src/37-engine-v5.js`: the familiar (adopt, daily judgement with catch-up, stats, damage share, revive, fall, memorial), player IDs, allies, rallies, co-op missions. Hooks into `E.grant`, `E.completeChallenge` and `E.sweepExpired`.
- `src/39-net-v5.js`: `A.net`, adapters (GitHub: signed player files in ASCEND-Online through the owner's key; memory for tests), outbox, inbox, leaderboard. `tools/board.js` and `.github/workflows/board.yml` build the board on GitHub.
- `src/46b-sound-v5.js`: reverb space, click sounds, new effects, Sin signatures, the new music engine.
- `src/49-art-v5.js`: `U.creature`, `U.sigil`, `U.familiarArt`, cinematic scenes.
- `src/57-screens-v5.js`, `src/69-actions-v5.js`: new home, Familiar, Allies, Board, settings additions.
- Data: `familiar`, `memorial`, `online` (enabled, board, pid, uid, key, friends, requests, coops, rallies, outbox, lastSync, seen) and `settings.clickSound`, all filled in by `A.normalize` for older saves. `online.key` is the player's signing key; the online ID is made from it. The game key read from ASCEND-Online is cached, scrambled, in localStorage `ascend.portalkey`, never in the save or backups.

## Plan: registered accounts and sync (not built)

See `docs/ACCOUNTS.md` for the v4 plan. Earlier notes:

Requirements from the brief: Google or email sign-in, cloud sync across devices, guest data moving to the account, no Supabase, free or low-cost services. GitHub Pages hosts the app files only; it can't be the backend.

Suggested path, to decide before building:

- **Option A: Firebase Auth + Firestore (Spark free tier).** Google and email sign-in built in, offline persistence in the SDK, per-user security rules.
- **Option B: Cloudflare Workers + D1, with Firebase Auth or Google sign-in tokens.** More control and a generous free tier; more code to write.

Sync design (either option): on first sign-in, upload the guest state as-is (records already have ids, `updatedAt` and tombstones). After that, push changed records and pull newer ones, last writer wins per record, with the rewards ledger merged by `key` so EXP is never paid twice across devices. `mode` changes from `guest` to `account`; a guest backup is taken first.

## AI administrator (removed in v5.1)

The AI screen, `A.ai`, its consent data and scopes were removed in v5.1. `A.normalize` deletes `s.ai` from older saves. Recommendations come from offline rules (`E.recommend`).

## Manual checks still needed on a phone

1. Layout on a small Android screen (about 360 px wide) and with the keyboard open in sheets.
2. Serve over HTTPS, install to Home screen, turn on airplane mode, reopen.
3. Android back gesture closes sheets and returns to the previous screen.
4. Upgrade from the first test build on the same browser keeps your data.
5. v3: animations play smoothly on a mid-range Android phone; try Settings › Animations › Reduced and Off.
6. v3: turn on notifications, install to Home screen, check a water reminder arrives while the app is open, in the background and closed (expect delays when closed).
7. v3: take a proof photo with the camera, see it in the Hall of Proof after reopening the app, and share it to a social app.
8. v3: a timed custom challenge (1 hour) fails on time and shows the failure scene the next time you open the app.
9. v3.1: on a fresh install, the Prologue plays with sound and voice after the first tap; check the timing feels short, the blackout pause, both prompts, and the teleport into registration.
10. v3.1: the shadows' voice is understandable at its low pitch; if the phone has no offline English voice, the words still show and the story keeps moving.
11. v3.1: Skip and the Sound switch work at every moment; Settings › Replay the prologue returns to Settings.
12. v4: the System Awakening plays smoothly with rain, fog and hunters; music starts after the first tap; volumes change music, effects and voice separately.
13. v4: boss screens show weather and art; boss intro, encounter, attack and phase scenes look right on a 360 px screen and in landscape.
14. v4: Lockdown on a phone: give up on a challenge, check the lock screen, the finance banner and Emergency exit.
15. v4: no sideways scrolling on any screen; safe areas on phones with a notch.

## v5.1

New files: `38-engine-v51.js` (record specs per step and challenge, `E.inferRec`, `E.recState`, `E.saveRecord`, completion gates that refuse with reason `record`), `49b-art-v51.js` (`U.shadowFigure`, `U.sinPortrait`), `69b-actions-v51.js` (record sheets, Records screen), `72b-story-art.js` (prologue uses the new figures), `76-theme.js` (`A.theme`: presets, recolouring the stylesheet by colour family, html classes `pn-`, `cn-`, `d-`, `bg-`, `f-`).

New data: `records[]` ({id, ref, refType, pk, kind, title, summary, data, date, at}, last 3,000 kept), `settings.theme` ({preset, accent, base, font, corners, panel, density, bg}), `rec` on steps and challenges. Removed: `ai`, `settings.aiConsent`.

Manual checks for v5.1: the shadows and Sins on a phone, every theme on Home, Missions and a record sheet, and long mission names on a narrow phone.

## v6 (Metanoia)

New files: `41-logo.js` (`U.logo`, `U.wordmark`), `77-poetry.js` (`A.VERSES`, `U.verse`, `U.verseOfDay`, verses on scenes, Home, empty screens and record sheets; press-and-hold `A.act.holdify`; `records[].feel`), `78-reminders.js` (`A.notify.plan`, `syncClosed` to `window.MetanoiaNative` or Capacitor LocalNotifications, Notification Triggers where present, `window.MetanoiaOpen`), `79-support.js` (Support screen). Storage keys (`ascend.*`), `window.ASC` and the ASCEND-Online repository keep their names on purpose.
