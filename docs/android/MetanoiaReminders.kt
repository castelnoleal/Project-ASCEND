// Starting point for alarm-style reminders in the Android wrapper. Not built or tested yet.
// Add to the WebView:  webView.addJavascriptInterface(MetanoiaReminders(context), "MetanoiaNative")
// Manifest: POST_NOTIFICATIONS, SCHEDULE_EXACT_ALARM (or USE_EXACT_ALARM), RECEIVE_BOOT_COMPLETED,
//           <receiver android:name=".ReminderReceiver" android:exported="false"/>
//           <receiver android:name=".BootReceiver" android:exported="true"><intent-filter><action android:name="android.intent.action.BOOT_COMPLETED"/></intent-filter></receiver>
package app.metanoia

import android.app.*
import android.content.*
import android.os.Build
import android.webkit.JavascriptInterface
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import org.json.JSONArray

class MetanoiaReminders(private val ctx: Context) {
    @JavascriptInterface fun schedule(json: String) { ctx.getSharedPreferences("metanoia", 0).edit().putString("reminders", json).apply(); arm(ctx, json) }
    @JavascriptInterface fun cancelAll() { val old = ctx.getSharedPreferences("metanoia", 0).getString("reminders", "[]") ?: "[]"; disarm(ctx, old) }
    companion object {
        const val CHANNEL = "metanoia_reminders"
        private fun pi(ctx: Context, id: Int, title: String, body: String, url: String): PendingIntent {
            val i = Intent(ctx, ReminderReceiver::class.java).putExtra("id", id).putExtra("title", title).putExtra("body", body).putExtra("url", url)
            return PendingIntent.getBroadcast(ctx, id, i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        }
        fun arm(ctx: Context, json: String) {
            val am = ctx.getSystemService(AlarmManager::class.java); val list = JSONArray(json); val now = System.currentTimeMillis()
            for (k in 0 until list.length()) { val n = list.getJSONObject(k); val at = n.getLong("at"); if (at <= now) continue
                val p = pi(ctx, n.getInt("id"), n.getString("title"), n.getString("body"), n.optString("url", "#home"))
                if (Build.VERSION.SDK_INT >= 31 && !am.canScheduleExactAlarms()) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p)
                else am.setAlarmClock(AlarmManager.AlarmClockInfo(at, p), p) }
        }
        fun disarm(ctx: Context, json: String) { val am = ctx.getSystemService(AlarmManager::class.java); val list = JSONArray(json)
            for (k in 0 until list.length()) { val n = list.getJSONObject(k); am.cancel(pi(ctx, n.getInt("id"), n.getString("title"), n.getString("body"), n.optString("url", "#home"))) } }
    }
}
class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, i: Intent) {
        val nm = ctx.getSystemService(NotificationManager::class.java)
        if (Build.VERSION.SDK_INT >= 26) nm.createNotificationChannel(NotificationChannel(MetanoiaReminders.CHANNEL, "Reminders", NotificationManager.IMPORTANCE_HIGH))
        val open = ctx.packageManager.getLaunchIntentForPackage(ctx.packageName)!!.putExtra("url", i.getStringExtra("url"))
        val tap = PendingIntent.getActivity(ctx, i.getIntExtra("id", 0), open, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val n = NotificationCompat.Builder(ctx, MetanoiaReminders.CHANNEL).setSmallIcon(ctx.applicationInfo.icon)
            .setContentTitle(i.getStringExtra("title")).setStyle(NotificationCompat.BigTextStyle().bigText(i.getStringExtra("body")))
            .setPriority(NotificationCompat.PRIORITY_HIGH).setCategory(NotificationCompat.CATEGORY_REMINDER).setAutoCancel(true).setContentIntent(tap).build()
        try { NotificationManagerCompat.from(ctx).notify(i.getIntExtra("id", 0), n) } catch (e: SecurityException) {}
    }
}
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, i: Intent) { MetanoiaReminders.arm(ctx, ctx.getSharedPreferences("metanoia", 0).getString("reminders", "[]") ?: "[]") }
}
// In the activity: when started with an "url" extra, call webView.evaluateJavascript("MetanoiaOpen(" + JSONObject.quote(url) + ")", null) once the page loads.
