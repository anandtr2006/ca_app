package in.anand.cainter;

import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.webkit.JavascriptInterface;

/** Small bridge so the page can copy text (scorecards, backup) to the phone clipboard. */
public class Bridge {
    private final Context ctx;
    private Updater upd;
    private android.webkit.WebView web;
    public Bridge(Context c) { ctx = c; }
    void setUpdater(Updater u) { upd = u; }
    void setWeb(android.webkit.WebView w) { web = w; }

    /** 1.17.11 UPDATE BUTTON RULE: menu "Check for updates". */
    @JavascriptInterface
    public void checkUpdate() { if (upd != null) upd.check(); }

    /** 1.17.13 PAGE SWAP RULE: versionCode of the downloaded page if it is newer than the APK, else 0. */
    @JavascriptInterface
    public int webVc() { return Updater.useWeb(ctx) ? (int) Updater.prefs(ctx).getLong("webVc", 0) : 0; }

    /** The downloaded page (files/web.html) as text, or "" if there is none newer than the APK. */
    @JavascriptInterface
    public String webPage() {
        try {
            if (!Updater.useWeb(ctx)) return "";
            return new String(Updater.readAll(new java.io.FileInputStream(Updater.webFile(ctx))), "UTF-8");
        } catch (Exception e) { return ""; }
    }

    /** Version the app is running now (downloaded page or APK). */
    @JavascriptInterface
    public String appVersion() { return upd != null ? upd.currentVn() : ""; }

    /** 1.30.1 TARGET REMINDER RULE: the page hands over the reminder times and the text for each date. */
    @JavascriptInterface
    public void setReminders(String json) { Reminder.save(ctx, json); }

    /** "on" or "off": whether Android lets the app show notifications. */
    @JavascriptInterface
    public String notifyState() { return Reminder.state(ctx); }

    /** Asks for the notification permission (Android 13+) or opens the app's notification settings. */
    @JavascriptInterface
    public void askNotify() { if (ctx instanceof android.app.Activity) ((android.app.Activity) ctx).runOnUiThread(new NotifyAsk((android.app.Activity) ctx)); }

    /** Shows today's reminder now (Target tab "Send a test reminder"). */
    @JavascriptInterface
    public boolean testNotify() { return Reminder.post(ctx, true); }

    @JavascriptInterface
    public void copy(String text) {
        ClipboardManager cm = (ClipboardManager) ctx.getSystemService(Context.CLIPBOARD_SERVICE);
        if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("CA Inter Daily", text));
    }
}
