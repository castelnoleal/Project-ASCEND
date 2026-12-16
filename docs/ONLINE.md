# ASCEND online play on GitHub (v5.0 test build)

Online play is optional and runs entirely on GitHub: no Firebase, no Supabase, no other server.
ASCEND stays fully usable offline, and nothing leaves the phone until the player turns online play on in
**Modules > Allies** and links a GitHub account.

## What players can do

- **Player ID.** Every player gets an ID like `ASC-7KQ2-M9XD`. Friends can also add each other by GitHub name (`@name`).
- **Allies.** Send, accept or decline requests; remove an ally.
- **Rally.** Once a day per ally, cheer them on. Their next mission against a Sin does 25% more damage. A rally never gives EXP.
- **Co-op missions.** Pick one of 8 shared missions with an ally. You both have 48 hours. When both finish, each gets the shared bonus once, through the normal reward rules (daily cap included). If time runs out, nothing is lost and no Sin is healed.
- **Weekly board.** Opt-in only, ranked by missions finished this week. A Friends tab shows only you and your allies.
- **Works offline.** Actions taken offline wait and are sent when the phone reconnects.

## How it works

| Piece | Where it lives |
| --- | --- |
| The registry | A public gist named **ASCEND registry** on the game owner's account (castelnoleal). The owner's app creates it the first time the owner connects. It is also the owner's own player page. |
| Each player's page | A fork of the registry on the player's own GitHub account, with one file, `ascend.json`: the public profile and messages to other players (kept 7 days). |
| Messages | A player writes a message to their own page; the receiver's app reads it from there. The sender is always the page the message sits in, so nobody can send in someone else's name. |
| The board | `.github/workflows/board.yml` runs `tools/board.js` every 15 minutes. It reads every fork, keeps only allowed public fields after checking their types and ranges, notes who has messages waiting for whom, and publishes `players.json` on the repository's `data` branch. |
| The app | Reads `players.json` from raw.githubusercontent.com and talks to api.github.com with the player's key. It checks allies for news every minute while open, and has a Check now button. |

## What each player does once

1. Sign in to GitHub (or create a free account).
2. In Allies, tap **Create a key**. It opens GitHub's key page with only the **gist** box ticked. Pick an expiry, tap Generate, copy the key (`ghp_…`).
3. Paste it in Allies and tap **Link and connect**.

The key can only edit the player's own gists. It is stored only on that phone, is never sent anywhere except api.github.com, and is not included in backups. Erase all data removes it. Unlink removes it from the phone.

## What the owner does once

1. In the repository, **Settings > Pages > Source: GitHub Actions** (this publishes the app itself at castelnoleal.github.io/project-ascend).
2. Open the app, turn on online play and link your own GitHub account first. This creates the **ASCEND registry** gist. Do not rename or delete that gist.
3. Optional: **Actions > Online board > Run workflow** to build the board right away instead of waiting 15 minutes.

Other players who connect before step 2 are told that online play opens after the owner connects.

## What is shared (and nothing else)

`pid`, `name`, `level`, `rank`, `title`, `streak`, `weekMissions`, `familiar` (species and stage), `board` (opted in or not), `updatedAt`, plus the week, and the messages a player sends to allies (type, time, co-op mission number, player name). Gists are public, so anyone can read these.

Money, accounts, transactions, health logs, journal text, mission names, the email address and the GitHub key never leave the phone.

## Known limits of this test build

- **Not tested against the real GitHub API yet.** The adapter and the board builder were tested against a simulated GitHub that follows the same endpoints (registry creation, forks, gist updates, user gist lists, the data branch). The first real run will be when the owner connects.
- **Delays.** A new player can be found by ID after the next board run (up to about 15 minutes; GitHub sometimes runs scheduled jobs late). Finding someone by `@name` works right away. Between allies, news arrives within a minute while the app is open.
- **Everyone needs a GitHub account** and a key. Keys expire on the date the player picks; when one expires, Allies asks to link again.
- **The board can be gamed.** `weekMissions` is reported by the phone. The board builder caps it (0 to 300) but cannot prove it.
- **GitHub limits.** Each player can make 5,000 GitHub requests an hour, far more than the app uses. The board builder reads only pages that changed. Without a key it can read 60 gists an hour, enough for a small group. For more players, create a classic key with no boxes ticked and save it in the repository as the Actions secret `GIST_READ_TOKEN`; that raises the limit to 5,000.
- **Scheduled workflows pause** if the repository has no activity for 60 days. Re-enable it in the Actions tab.
- **Blocking and reporting players** are not built yet. Names are limited to 24 characters but not filtered.
