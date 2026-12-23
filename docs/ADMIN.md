# Metanoia Admin

A separate page for the game owner to send announcements and notices to every player (or to chosen players), and to take players off the weekly board. Like online play, it runs on GitHub only and needs no server.

Open it at `admin/` next to the game (for example `https://<your-name>.github.io/Project-ASCEND/admin/` once Pages is on), or open `admin/index.html` from the zip in a browser.

Rule for this project: every ASCEND update includes the admin too. `tools/build_admin.py` copies the game's online settings into the admin page, and the tests run both.

## How it works

- The admin page makes its own **admin key** in your browser and locks it with a passphrase (PBKDF2 with 210,000 rounds, then AES-GCM). It never leaves the browser unencrypted. Download the backup after you make it; without the key or the backup you cannot sign announcements, and you would have to name a new admin (below).
- Announcements are saved in `admin/news.json` in ASCEND-Online, **signed with the admin key**. Writing uses the game key, the same one players' apps use.
- The board Action names the admin in `players.json`: the ID in the `ASCEND_ADMIN_ID` Actions variable if you set one, otherwise the admin it named before, otherwise the first valid signed `admin/admin.json`. Players' apps trust news only from that ID, so someone who recovers the shared game key still cannot send announcements.
- Players' apps check for news at start, every 10 minutes while open, and when the connection returns. This works even with online play off, because reading a public file sends nothing about the player. One line shows on Home for the newest unread item (high priority first), the full list is in Modules > News, and players can turn news or news notifications off there.
- Hiding a player writes `admin/mod.json`, signed. The board Action applies it only when the signature is the admin's.

## First setup

1. Turn on Pages in Project-ASCEND (Settings > Pages > Source: GitHub Actions), so the game and the admin page are published.
2. Open the admin page, create your admin key with a passphrase of at least 10 characters, and download the backup.
3. Save the game key under Setup if it is not saved yet (a fine-grained key with only ASCEND-Online selected and Contents: Read and write). This does the same thing as Allies > Game owner setup in the game.
4. Press **Publish admin ID**. Within about 15 minutes the board Action names you as admin, and the Setup tab shows that players' apps trust your key.
5. Recommended: in Project-ASCEND, add an Actions variable (Settings > Secrets and variables > Actions > Variables) named `ASCEND_ADMIN_ID` with your admin ID. Then nobody can become admin by publishing first, and you can move to a new admin key by changing it.

## Sending

Kind (announcement, notice, event, maintenance, update), title (up to 80 characters), message (up to 1,000), an optional https link, priority, an optional end date, and who gets it: every player or a list of ASC-IDs. Items past their end date drop off. Retract removes an item for everyone the next time their app checks.

## Known limits

- **No push server.** Phone notifications appear only while ASCEND is open or recently used. Waking a closed app needs a push service (for example Firebase Cloud Messaging), which this project does not use.
- **The shared game key can delete or overwrite the news file.** It cannot forge news, which players' apps reject, but someone with the key could blank it. Git history keeps every version, and sending again restores it.
- **Until an admin is named, nothing is trusted.** If someone publishes `admin/admin.json` before you and you have not set `ASCEND_ADMIN_ID`, set the variable to your ID to take it back.
- **Not tested against the real GitHub API or on a phone yet.** All flows were tested against a simulated GitHub.

## Look (v5.1)

The Look tab sets the admin page's theme: the same six themes as the game, or your own accent, base, font, corners and panels. On a phone where you also play ASCEND, it starts from your game theme. It is saved on that device only.

## v6

The admin page is renamed Metanoia Admin and shows the new logo. The admin key, its storage and the ASCEND-Online repository keep their old names, so nothing needs to be set up again.
