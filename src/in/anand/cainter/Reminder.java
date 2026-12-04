package in.anand.cainter;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.Calendar;
import java.util.Locale;

/** 1.30.1 TARGET REMINDER RULE (Anand, 01-12-2026): "Can the app give me notifications stating that days this and this
 *  are pending at regular intervals, every 2 or 3 hours per day, stating that your today's targets are days 11, 12, 13
 *  and 14". The page works out the text for every date (Target tab, tgPush() in app.html) and hands it over with
 *  Android.setReminders(json) = {"on":true,"slots":[480,630,…] (minutes after midnight),"msgs":{"2026-12-01":{"t":title,
 *  "b":body},…}}. This receiver fires at the next slot, shows that date's message (nothing when the date has none,
 *  i.e. no target is pending) and sets the alarm for the slot after. Boot and app updates set the alarm again.
 *  Top-level class only (d8 34 cannot dex anonymous classes). */
public class Reminder extends BroadcastReceiver {
    static final String ACT = "in.anand.cainter.REMIND";
    static final String CH = "targets";
    static final int NID = 3011;

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("remind", Context.MODE_PRIVATE); }

    static JSONObject cfg(Context c) {
        try { return new JSONObject(prefs(c).getString("cfg", "{}")); } catch (Exception e) { return new JSONObject(); }
    }

    static String day(Calendar k) {
        return String.format(Locale.US, "%04d-%02d-%02d", k.get(Calendar.YEAR), k.get(Calendar.MONTH) + 1, k.get(Calendar.DAY_OF_MONTH));
    }

    @Override
    public void onReceive(Context c, Intent i) {
        try { if (ACT.equals(i.getAction())) post(c, false); } catch (Exception e) { }
        schedule(c);
    }

    /** Called by the page whenever the plan, the finished days or the reminder settings change. */
    static void save(Context c, String json) {
        prefs(c).edit().putString("cfg", json).apply();
        schedule(c);
    }

    static PendingIntent alarmPi(Context c) {
        Intent i = new Intent(c, Reminder.class).setAction(ACT);
        int f = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        return PendingIntent.getBroadcast(c, 7, i, f);
    }

    /** Sets one alarm for the next slot (today or a later date that still has a message). */
    static void schedule(Context c) {
        try {
            AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            PendingIntent pi = alarmPi(c);
            am.cancel(pi);
            JSONObject j = cfg(c);
            if (!j.optBoolean("on", false)) return;
            JSONArray s = j.optJSONArray("slots");
            JSONObject msgs = j.optJSONObject("msgs");
            if (s == null || s.length() == 0 || msgs == null) return;
            long now = System.currentTimeMillis(), best = -1;
            for (int d = 0; d < 40 && best < 0; d++) {
                Calendar k = Calendar.getInstance();
                k.add(Calendar.DAY_OF_MONTH, d);
                if (!msgs.has(day(k))) continue;
                for (int x = 0; x < s.length(); x++) {
                    int m = s.optInt(x, -1);
                    if (m < 0) continue;
                    k.set(Calendar.HOUR_OF_DAY, m / 60); k.set(Calendar.MINUTE, m % 60);
                    k.set(Calendar.SECOND, 0); k.set(Calendar.MILLISECOND, 0);
                    long t = k.getTimeInMillis();
                    if (t > now + 20000 && (best < 0 || t < best)) best = t;
                }
            }
            if (best < 0) return;
            if (Build.VERSION.SDK_INT >= 23) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, best, pi);
            else am.set(AlarmManager.RTC_WAKEUP, best, pi);
        } catch (Exception e) { }
    }

    /** Shows today's message. test = true: the page's "Send a test reminder" button (shows something even if nothing is pending). */
    static boolean post(Context c, boolean test) {
        try {
            JSONObject j = cfg(c), msgs = j.optJSONObject("msgs");
            JSONObject m = msgs == null ? null : msgs.optJSONObject(day(Calendar.getInstance()));
            String t, b;
            if (m != null && m.optString("t").length() > 0) { t = m.optString("t"); b = m.optString("b"); }
            else if (test) { t = "CA Inter Daily · Target"; b = "Nothing is pending for today. Reminders will show your day targets here."; }
            else return false;
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return false;
            Notification.Builder nb;
            if (Build.VERSION.SDK_INT >= 26) {
                NotificationChannel ch = new NotificationChannel(CH, "Study targets", NotificationManager.IMPORTANCE_HIGH);
                ch.setDescription("Day targets of the catch-up plan, every few hours");
                nm.createNotificationChannel(ch);
                nb = new Notification.Builder(c, CH);
            } else {
                nb = new Notification.Builder(c);
                nb.setPriority(Notification.PRIORITY_HIGH);
                nb.setDefaults(Notification.DEFAULT_ALL);
            }
            Intent open = new Intent(c, MainActivity.class).putExtra("go", "target")
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            int f = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
            nb.setSmallIcon(android.R.drawable.ic_popup_reminder)
              .setColor(0xFF0B5D63)
              .setContentTitle(t)
              .setContentText(b)
              .setStyle(new Notification.BigTextStyle().bigText(b))
              .setContentIntent(PendingIntent.getActivity(c, 8, open, f))
              .setAutoCancel(true)
              .setShowWhen(true);
            nm.notify(NID, nb.build());
            return true;
        } catch (Exception e) { return false; }
    }

    /** "on" (allowed), "off" (blocked in Android settings). */
    static String state(Context c) {
        try {
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            return nm != null && nm.areNotificationsEnabled() ? "on" : "off";
        } catch (Exception e) { return "off"; }
    }
}
