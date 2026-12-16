# ASCEND online play (v5.0 test build)

Online play is optional. ASCEND stays fully usable offline, and nothing leaves the phone until the player turns
online play on in **Modules > Allies**.

## What players can do

- **Player ID.** Every player gets an ID like `ASC-7KQ2-M9XD`. Share it to add each other. Look-alike letters (O/0, I/L/1) are accepted.
- **Allies.** Send, accept or decline requests; remove an ally.
- **Rally.** Once a day per ally, cheer them on. Their next mission against a Sin does 25% more damage. A rally never gives EXP. Up to 3 rallies count per day.
- **Co-op missions.** Pick one of 8 shared missions with an ally. You both have 48 hours. When both finish, each of you gets the shared bonus once, through the normal reward rules (daily cap included). If time runs out, nothing is lost and no Sin is healed.
- **Weekly board.** Opt-in only. Ranked by missions finished this week, then streak. A Friends tab shows only you and your allies. It is kept small on purpose, as a source of inspiration and not the main goal.
- **Works offline.** Actions taken offline wait in an outbox and are sent when the phone reconnects.

## What is shared (and nothing else)

`pid`, `name`, `level`, `rank`, `title`, `streak`, `weekMissions`, `familiar` (species and stage), `board` (opted in or not), `updatedAt`.

Money, accounts, transactions, health logs, journal text, mission names and the email address never leave the phone.
The rule is enforced three times: `E.publicProfile()` builds only these fields, the test adapter rejects anything else,
and `firestore.rules` rejects any other field on the server.

## Why Firebase (and not Supabase)

The master prompt rules out Supabase and GitHub Pages is static hosting only, so the server part needs a hosted backend.
Firebase Authentication (anonymous sign-in) and Cloud Firestore have a free tier, work from a static page, and need no server code.
The Firebase SDK is loaded from Google's CDN only after online play is turned on, so offline players never download it.

## Set it up (about 15 minutes)

1. Create a project at console.firebase.google.com. Google Analytics is not needed.
2. **Build > Authentication > Get started > Sign-in method > Anonymous > Enable.**
3. **Build > Firestore Database > Create database** (production mode, a region near your players, for example `asia-southeast1`).
4. Paste the contents of `firestore.rules` into **Firestore > Rules** and publish. (Or with the Firebase CLI: `firebase deploy --only firestore`, which also creates the index in `firestore.indexes.json`.)
5. **Project settings > Your apps > Add app > Web.** Copy the `firebaseConfig` values.
6. Copy `config.example.js` to `config.js`, paste the values, and deploy it next to `index.html`.
   For a quick personal test you can instead paste the config into **Allies > Set up online play** on one phone.
7. **Authentication > Settings > Authorized domains:** add your site, for example `castelnoleal.github.io`.
8. The first time the weekly board loads, Firestore may report a missing index with a link. Open the link once to create it (step 4 with the CLI does this for you).

The config values are not passwords; they identify the project. Security comes from the rules.

## Known limits of this test build

- **Not tested against a live Firebase project.** The Firebase adapter was written against the SDK 13.5.1 API but could not be run here. The same flows were tested end to end with the in-memory adapter (two simulated players).
- **The board can be gamed.** `weekMissions` is reported by the phone. The rules cap it (0 to 300) but cannot prove it. A Cloud Function that recounts would fix this and needs the Blaze plan.
- **Anonymous accounts are tied to the phone.** Clearing app data or changing phones creates a new player ID. Linking an email or Google account is the next step.
- **Anyone signed in can send a friend request** to a known player ID. Messages from non-allies other than requests are ignored by the app. Rate limits would need a Cloud Function.
- **Abuse reporting and blocking** are not built yet. Names are limited to 24 characters but not filtered.
