# Lockdown: what v4.0 does, and how a phone-level lock could work

## What is built (web app)

An **opt-in in-app Lockdown**, off by default, in Settings > Lockdown.

- Trigger: time running out on a challenge, giving up on one, or both.
- Length: 5 minutes to 2 hours, chosen by the player. At most 1 to 3 per day.
- During Lockdown: missions, rewards and the shop close, and a countdown fills the screen. No EXP can be earned.
- Always open: the finance ledger (with a slim banner), and **Emergency exit**, which ends it at once. Leaving early is recorded and the current enemy recovers 10% of its health.
- It never locks the phone, other apps, calls or messages.

A web app, even installed from Google Play as a Trusted Web Activity, has no permission to lock the device or other apps. Pretending otherwise would be dishonest, so v4.0 doesn't.

## A native Android add-on (design only, not built)

This would be a small native companion app (Kotlin), installed separately, that ASCEND talks to.

| Goal | Android API | Notes |
| --- | --- | --- |
| Lock the screen now | `DevicePolicyManager.lockNow()` with a Device Admin receiver | Only turns the screen off; the person can unlock with their PIN. A true "unusable for 30 minutes" lock needs Device Owner mode, which is for managed or kiosk devices and isn't suitable for a consumer app. |
| Block chosen apps | `UsageStatsManager` to detect the app in front, then a full-screen overlay (`SYSTEM_ALERT_WINDOW`) or an Accessibility Service | This is how focus apps work. Accessibility use is reviewed strictly by Google Play and must be the app's core purpose with a clear disclosure. |
| Schedule focus | Android's own Digital Wellbeing and Focus mode | No public API to turn it on from another app; can only send the person to the settings screen. |

### Google Play policy limits (check the current policy before building)

- Accessibility API: allowed only for genuine accessibility or a declared core purpose, with a prominent in-app disclosure and consent.
- Device Admin: allowed for security and management purposes; must not prevent uninstall or be used to pressure users.
- Apps must not mislead users or make the device unusable in a way they can't reverse.

### Safety rules the add-on must keep

- Opt-in, with a clear explanation, and easy to turn off and uninstall.
- Emergency calls, the phone dialer, messages and an allow-list (maps, banking OTP, health apps) are never blocked.
- A visible countdown and an emergency unlock at all times.
- Hard limits on length and frequency, like the web Lockdown.
- No lock while driving or during active navigation.

### Effort estimate

A minimum version (app blocker with overlay, allow-list, countdown, emergency unlock, linked to ASCEND by an intent or a local broadcast) is a separate project of several weeks, plus Play policy review.
