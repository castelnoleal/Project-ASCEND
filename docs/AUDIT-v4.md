# ASCEND v3.1 → v4.0 source audit

Audited before any v4 change, on the v3.1 test build (17 source files, about 3,500 lines, 342 automated checks passing in 3 time zones).

## What v3.1 already does well

- **Offline-first single page.** One `index.html` built from `src/`, a service worker, localStorage for data, IndexedDB for proof photos. Works with no network.
- **One EXP gate.** Every reward goes through `E.grant`: duplicate key, per-activity daily limit, 60-second cooldown, 300 EXP daily cap. EXP is never stored as a number; it is derived from the reward ledger, so it cannot drift.
- **Finance is separate from the game.** Balances are computed from transactions in whole cents. Rewards never write to finance records.
- **Backward-compatible saves.** `A.normalize` fills missing keys from defaults; v1 data migrates to v2 and the v1 copy is kept.
- **Seven Sins.** Each Sin has three underlings, a companion and the Sin itself; every reward deals damage; failures heal the enemy.
- **Prologue, sound and voice.** Synthesized sound (no audio files) and on-device speech.

## Gaps against the v4.0 brief

| Area | v3.1 state | v4.0 work |
|---|---|---|
| Opening | Shadows → blackout → light → choices → teleport. No world, weather or threat build-up. | Ruined world with rain, fog and ash; watchers; creatures closing in; apparent defeat; System interrupt; activation. |
| Animation | Scene queue for complete, fail, level, achievement, foe, intro. | Boss intros with HP bar and dialogue, enemy attacks, phase changes, mission acceptance, briefing reveals, System notices, victory and defeat. |
| Sound | One master volume, effects only, no music. | Procedural original music by mood, separate music, effects and voice volumes. |
| Bosses | Underlings are a name list; no visuals per Sin; no elite stage; one phase. | Own silhouette, arena, weather, attacks and lines for every Sin, underling, elite and companion; three boss phases. |
| Missions | Main missions can be active, paused or done. No briefing, no archive, no abandon. | Briefing screen, acceptance scene, Mission Archive with completed, failed, paused and abandoned. |
| Time | No clock, calendar, timeline or reports. Reward ledger has no category. | Live clock (12/24 h), calendar with month, week and day views, growth timeline, period reports with comparison. Ledger stores the category from now on. |
| Monetization | None. | Plans, entitlements and a billing interface for Google Play Billing; nothing is sold until a real provider and server exist. |
| AI | Placeholder card. | Provider interface with consent per data type, a preview of exactly what would be sent, and a usage meter. No provider is connected. |
| Accounts | Guest only. | Account and sync adapter interface, design doc for a non-Supabase backend. Not deployed. |
| Penalties | Failures heal the enemy. | Opt-in Lockdown that locks ASCEND for a set time after a failed challenge (added on request, 2026-12-16). |

## Bugs and risks found

1. **Reward ledger loses the category.** `E.grant` receives `cat` but does not store it, so history by area must be guessed from attributes. Fixed in v4 for new rewards; old rewards fall back to the attribute's area.
2. **All scripts share one global scope.** A duplicated top-level name breaks the whole app. v4 files use prefixed names and the build is checked for duplicates.
3. **Boss HP cap after a heal.** `E.heal` caps at the foe's base HP. With v4's level scaling, the cap uses the boss's stored scale so old saves are not affected.
4. **`m-off` hides elements.** Any element whose base style is `opacity:0` disappears when animations are off. v4 styles keep elements visible by default and animate from hidden.
5. **Canvas in tests.** jsdom has no canvas; the new rain and ash layer only starts when a 2D context exists and motion is Full.
6. **Purchases.** A client-only web app cannot verify a purchase. v4 refuses to start a purchase unless Google Play Billing is present and a verification server is configured.
7. **Phone lockouts.** A web app cannot lock the phone or block other apps. The in-app Lockdown is honest about this; device-level blocking is documented as a native add-on.

## Modules reviewed (15)

Finance, Health & Fitness, Mind & Heart, Learning, Tasks, Habits, Rituals, Insights, Missions (main, sub, challenges), the Seven Sins, Hall of Proof, Status window, System Administrator, Notifications, Settings & backup. Changes per module are listed in CHANGELOG.md under v4.0.

## How v4.0 handled these risks

1. Reward rows now store their category, so reports and the calendar can group EXP by area.
2. Every new top-level name was checked for clashes across the shared script scope.
3. Boss healing and damage use the scaled health of each enemy.
4. New animations start from hidden and end at the normal state, so the Off mode shows everything.
5. Tests stub the canvas, and the weather engine does nothing without a 2D context.
6. Purchases stay disabled until Google Play Billing and a verification server exist.
7. Lockdown locks only ASCEND itself; the phone-level design is in NATIVE-LOCKDOWN.md.
