# ASCEND online play (GitHub only, no player accounts)

Online play is optional and off until a player turns it on in **Modules > Allies**. ASCEND works fully offline either way.
It runs entirely on GitHub, the same way MeiNote does: the app is the portal, and **players do not need a GitHub account**.

## How it works

| Piece | Where it lives |
|---|---|
| The game key | A fine-grained GitHub key from the game owner, limited to the **ASCEND-Online** repository. The owner saves it once from the app; the app stores it there, scrambled, in `key.json`. Every player's app reads it from there. |
| Player identity | Each phone makes its own signing key (ECDSA P-256). The player's online ID is made from that key, so it can only be used with that key. It is kept in the save, so a restored backup keeps the same online ID. |
| Each player's file | `p/<id>.json` in ASCEND-Online: the public profile and the messages that player sent to allies (kept 7 days), signed with the player's key. |
| Friend ID claims | `i/<ASC-ID>.json` in ASCEND-Online, signed, so a new player can be found by ID straight away. |
| The index and board | `players.json` on the `data` branch of Project ASCEND, built every 15 minutes by `.github/workflows/board.yml` (`tools/board.js`). It checks every signature, keeps only the allowed fields, rejects impossible numbers and lists who has messages waiting for whom. |

The app checks other players' files about once a minute, using ETags, so an unchanged file does not count against GitHub's hourly limit.
A player's progress is published at most every 5 minutes.

Nobody can send a message or publish a profile in another player's name: every file must be signed with the key its ID was made from, and both the app and the board builder ignore anything else.

## Owner setup (once)

1. On GitHub, create a **public** repository named **ASCEND-Online**, with a README.
2. Create a **fine-grained** key: GitHub > Settings > Developer settings > Personal access tokens > Fine-grained tokens > Generate new token.
   - Repository access: **Only select repositories**, and choose only **ASCEND-Online**.
   - Permissions: **Contents: Read and write**. Nothing else.
   - Pick an expiry. Before it ends, make a new key and save it the same way.
3. Open ASCEND > Modules > Allies > Turn on online play > **Game owner setup**, paste the key and tap Save. The app checks the key, then stores it scrambled in ASCEND-Online.
4. In Project ASCEND, set Settings > Pages > Source to **GitHub Actions**, so the app is published.

The board workflow needs no setup and no secrets. You can start it by hand from the Actions tab (Online board > Run workflow).

## Players

Turn on online play in Allies. That is all: no sign-in, no key, no GitHub account. Share your ASC ID so friends can add you.

## What is shared

`pid`, `name`, `level`, `rank`, `title`, `streak`, `weekMissions`, `familiar` (species and stage), `board` (opted in or not), `updatedAt`, the week, and the messages a player sends to allies (type, time, co-op mission number, player name). ASCEND-Online is public, so anyone can read these. Money, health, mind, journal, tasks and photos never leave the phone.

## The admin page

Announcements, notices and hiding players from the board are sent from the admin page (`admin/`). They are signed with the admin's own key, and the board Action names which key players' apps trust. See `docs/ADMIN.md`.

## Known limits (read before going live)

- **Anyone who digs into the app can recover the game key.** Scrambling only stops automatic scanners. With the key, someone could write to or delete files in ASCEND-Online. They cannot post in a player's name (signatures), cannot change the app's code (the key only reaches ASCEND-Online), and every change is kept in Git history, so it can be undone. This is why the key must only reach ASCEND-Online. MeiNote has the same trade-off.
- **Shared GitHub limits.** All players use the owner's key, and GitHub's limits are per account: about 5,000 requests an hour, and about 80 file saves a minute and 500 an hour. Unchanged files cost nothing, and progress is saved at most every 5 minutes, so this suits a small community (a few dozen active players). A large player base would need a real server.
- **Every save is a commit** in ASCEND-Online, so its history grows over time.
- **Not tested against the real GitHub API yet.** The adapter and the board builder were tested against a simulated GitHub (Contents API, raw files, ETags, conflicts). The first real run is when the owner saves the key.
- **Delays.** Messages arrive within about a minute once the sender's file is saved. Players who are not allies yet are found through the index, which updates every 15 minutes; finding a new player by ID works straight away.
- **Scheduled workflows** pause after 60 days without commits in Project ASCEND; GitHub emails a reminder, and any commit or a manual run turns it back on.
- **No block or report feature yet.** Allies can remove each other.
