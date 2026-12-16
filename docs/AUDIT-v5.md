# ASCEND v5.0 audit: what was broken and what changed

## Bugs found and fixed

| Area | Problem | Fix |
| --- | --- | --- |
| Layout | Buttons cut off on Rituals and other lists (screenshot). Long names in a row widened the grid track past the card, and the cut-corner `clip-path` on cards and buttons hid the overflow. | List and stack columns use `minmax(0,1fr)`, rows use `min-width:0`, buttons and badges keep their size, long text wraps or ellipsizes. `clip-path` removed from cards, buttons, dialogs and gallery tiles. |
| Layout | Two-column grids could overflow the same way. | `.two` uses `minmax(0,1fr)` columns. |
| Markup | Some block elements were nested inside buttons. | Replaced with spans. |
| Sound | Some scenes played their sound twice (scene sound plus the queue's sound). | One sound per scene. |
| Familiar | Missions done while the familiar was fading were counted twice (live and again in the daily check). | Counted once, live. Covered by a test. |
| Online | The public profile only updated when the board was switched on. | It updates after each reward (one pending update at most). |
| Online | A co-op part could be marked done by a message from someone other than the partner. | Only the partner's own page counts. Covered by a test. |
| Online | Loading the board did not record which tab it belonged to, so the screen could show "Loading" forever. | The tab is saved with the results. |

## How it was checked

- 926 automated tests pass in Asia/Manila, UTC and America/Los_Angeles (578 from v1 to v4, 278 for v5, 70 for the admin page and game news).
- New tests cover: layout rules, the simpler home, the familiar's whole life (lock, adopt, hatch, stats, growth, neglect, warnings, fading, revival, falling, memorial, long absence), click sounds and the setting, every Sin's identity, every cinematic scene, the privacy whitelist, two simulated players going through allies, rallies, a co-op mission, the board and the offline outbox, and the GitHub version end to end against a simulated GitHub, including forged messages and tampered profiles.

## Not checked

- How the new look, animations and layout appear on a real phone. The screenshot tools were not available, so no picture of v5 was taken.
- How the music and sound effects sound. They are generated in code; tests only confirm they exist and are triggered.
- The real GitHub API. See docs/ONLINE.md.
