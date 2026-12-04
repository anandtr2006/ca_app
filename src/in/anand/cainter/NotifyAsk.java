package in.anand.cainter;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.provider.Settings;

/** 1.30.1 TARGET REMINDER RULE: asks Android 13+ for the notification permission, on the UI thread. If Android no longer
 *  shows the dialog (asked and refused before), opens the app's notification settings instead. Top-level class only. */
public class NotifyAsk implements Runnable {
    private final Activity a;
    NotifyAsk(Activity a) { this.a = a; }

    public void run() {
        try {
            if (Build.VERSION.SDK_INT >= 33 && a.checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED
                    && !Reminder.prefs(a).getBoolean("asked", false)) {
                Reminder.prefs(a).edit().putBoolean("asked", true).apply();
                a.requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 31);
                return;
            }
            if ("on".equals(Reminder.state(a))) return;
            Intent i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, a.getPackageName());
            a.startActivity(i);
        } catch (Exception e) { }
    }
}
