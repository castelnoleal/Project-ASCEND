# Accounts and cloud sync plan (no Supabase)

Status in v4.0: **guest mode only.** All data stays on the phone. Backup and restore by JSON file work. Sign-in and sync are designed below but not built, and the app says so in Settings.

## Why GitHub Pages can't do this alone

GitHub Pages serves static files. It can't keep secrets, check passwords or hold a private database. Anything that signs people in or stores their data needs a separate server.

## Recommended setup

| Piece | Choice | Why |
| --- | --- | --- |
| Sign-in | Firebase Authentication (Google and email link), or Google Identity Services plus your own token check | Free tier, works in a Trusted Web Activity, no passwords stored by ASCEND |
| Data | A small API (Cloud Run or Cloud Functions) in front of Firestore or Postgres | Lets the server enforce one-user-one-record rules and the EXP rules |
| Files | Proof photos stay on the phone by default. Optional upload to Cloud Storage with per-user rules | Photos are private and large |

Any equivalent backend works, as long as it is not Supabase and secrets stay on the server.

## Sync model (already prepared in the data)

- Every record already has `id` and `updatedAt`, and deletions are kept as tombstones (`A.tomb`). That allows a last-write-wins merge per record.
- The EXP ledger (`rewards`) is append-only with unique keys, so merging two phones never doubles EXP.
- The server should recheck reward keys and daily caps so a modified app can't inject EXP.
- `A.sync` is the adapter. Today it is the device-only adapter; a cloud adapter would implement `push(changes)` and `pull(since)`.

## Guest to account migration

1. The guest signs in.
2. If the account is empty, upload the whole local state.
3. If both have data, show both summaries (level, missions, last change) and let the person choose: merge, keep phone, or keep cloud. Make a local backup file first.

## Recovery

- Google and email-link sign-in use the provider's own recovery.
- JSON export stays available forever, signed in or not.
- Account deletion must delete server data too (Google Play requires an in-app and web deletion path).

## Privacy

- Sync is opt-in, and Premium if it costs money to run.
- Finance data is encrypted in transit; consider client-side encryption for journal and mind entries.
- No data goes to AI providers through sync. AI uses its own consent screen.
