# Reminders when Metanoia is closed

Metanoia is a web app (PWA). This page says plainly what fires when the app is closed, and what the Android build needs to ring like an alarm clock.

## What works where

| Where Metanoia runs | App open or just used | App closed |
|---|---|---|
| Any browser | On time | No. A web page cannot set an alarm. |
| Installed from Chrome on Android | On time | Sometimes. Chrome may wake the app every few hours (periodic sync); a reminder can come late or not at all. |
| Browser with Notification Triggers (experimental, rare) | On time | Yes, if the browser still supports it |
| Android app with the native bridge below (instApped build) | On time | **Yes, on time, like an alarm**, also after a restart |

Settings › Notifications says which of these the phone has.

There is no push server, by design: everything runs on GitHub and on the phone. A push server (or a scheduled GitHub Action sending Web Push) would add a third party key and still be minutes late, so the native bridge is the better path.

## The native bridge (for the instApped wrapper)

When the page finds `window.MetanoiaNative`, it hands Android every reminder for the next 7 days, each time the schedule changes:

```js
window.MetanoiaNative.cancelAll();                 // optional
window.MetanoiaNative.schedule(JSON.stringify([
  { id: 123456, at: 1767225600000, title: "Rituals", body: "Drink water · +1 Vitality\nSmall rituals, big mercy.", url: "#home", exact: true, alarm: true }
]));
```

When a reminder is tapped, the wrapper opens the app and calls `window.MetanoiaOpen("#home")` with that reminder's `url`.

Capacitor builds work too: if `Capacitor.Plugins.LocalNotifications` exists, the page uses it instead.

### What the Android side needs

- A `@JavascriptInterface` object added as `MetanoiaNative` on the WebView, with `schedule(String json)` and `cancelAll()`.
- `AlarmManager.setAlarmClock()` (shows as an alarm, never delayed by Doze) or `setExactAndAllowWhileIdle()`.
- Permissions: `POST_NOTIFICATIONS` (Android 13+, ask at runtime), `SCHEDULE_EXACT_ALARM` or `USE_EXACT_ALARM` (Android 12+), `RECEIVE_BOOT_COMPLETED`.
- A `BroadcastReceiver` that posts the notification, and one for `BOOT_COMPLETED` that re-arms the saved list (alarms are cleared on restart).
- Store the last list in `SharedPreferences` so the boot receiver can re-arm it.

`docs/android/MetanoiaReminders.kt` is a starting point for that code. It has not been built or run; it needs to be added to the wrapper and tested on a phone.
