package in.anand.cainter;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.PendingIntent;
import android.content.Context;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.webkit.WebView;
import android.widget.Toast;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * 1.17.11 UPDATE BUTTON RULE: "Check for updates" in the menu.
 * Every build is published by publish_live.sh to the branch "live" of anandtr2006/ca_app (one commit, force-pushed):
 * version.json {"vc":…, "vn":"…", "shell":…}, index.html and CA-Inter-Daily.apk. The repository is public, so the app
 * reads them from raw.githubusercontent.com with no token.
 * - New build, same SHELL: only index.html is downloaded to files/web.html and served in place of
 *   file:///android_asset/index.html (LinkClient.shouldInterceptRequest). Same URL, so progress (localStorage) is kept.
 * - New build with a higher SHELL (Java, manifest or resources changed): the APK is downloaded and installed
 *   through PackageInstaller (Android shows its Update prompt unless it allows a silent self-update).
 * Bump SHELL whenever anything outside content/app.html and the day content changes.
 */
public class Updater {
    public static final int SHELL = 2;  // 1 = CA Inter Daily 2.0 (first APFC-style shell); 2 = 3.0 (backup file save and file picker). Bump when Java, manifest or resources change.
    static final String API = "https://raw.githubusercontent.com/anandtr2006/ca_app/live/";
    static final String RAW = "application/vnd.github.raw+json";

    static String live(String name) { return API + name + "?t=" + System.currentTimeMillis(); }

    final Activity act;
    final WebView web;
    private volatile boolean busy = false;

    public Updater(Activity a, WebView w) { act = a; web = w; }

    static File webFile(Context c) { return new File(c.getFilesDir(), "web.html"); }
    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("upd", Context.MODE_PRIVATE); }

    static long installedVc(Context c) {
        try {
            PackageInfo p = c.getPackageManager().getPackageInfo(c.getPackageName(), 0);
            return Build.VERSION.SDK_INT >= 28 ? p.getLongVersionCode() : p.versionCode;
        } catch (Exception e) { return 0; }
    }

    static String installedVn(Context c) {
        try { return c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionName; } catch (Exception e) { return "?"; }
    }

    /** True when a downloaded page newer than the installed APK is present. */
    static boolean useWeb(Context c) {
        return webFile(c).isFile() && prefs(c).getLong("webVc", 0) > installedVc(c);
    }

    /** At start: drop a downloaded page that is not newer than the installed APK (a newer APK carries its own page). */
    static void tidy(Context c) {
        if (prefs(c).getLong("webVc", 0) <= installedVc(c)) {
            webFile(c).delete();
            prefs(c).edit().remove("webVc").remove("webVn").apply();
        }
    }

    /** Version the app is running now: the downloaded page's if in use, else the APK's. */
    String currentVn() {
        return useWeb(act) ? prefs(act).getString("webVn", "?") : installedVn(act);
    }

    private String token() {
        return "";  // ca_app is public: the live branch is read without a token
    }

    public void check() {
        if (busy) { status("Already checking…", false); return; }
        busy = true;
        status("Checking for updates…", false);
        new Thread(new UpdJob(this, 0, null, null, null)).start();
    }

    void doCheck() {
        try {
            String tok = token();
            ByteArrayOutputStream b = new ByteArrayOutputStream();
            fetch(live("version.json"), tok, RAW, b);
            JSONObject info = new JSONObject(b.toString("UTF-8").trim());
            final long vc = info.getLong("vc");
            final String vn = info.getString("vn");
            int shell = info.optInt("shell", 1);
            long have = installedVc(act);
            if (useWeb(act)) have = Math.max(have, prefs(act).getLong("webVc", 0));
            if (vc <= have) { finish("Up to date · v" + currentVn(), true); return; }
            if (shell > SHELL) { askApk(vn, live("CA-Inter-Daily.apk"), tok); return; }
            String pageUrl = live("index.html");
            status("Downloading v" + vn + "…", false);
            File tmp = new File(act.getFilesDir(), "web.tmp");
            try (OutputStream o = new FileOutputStream(tmp)) { fetch(pageUrl, tok, RAW, o); }
            if (!looksRight(tmp, vn)) { tmp.delete(); finish("The download looked incomplete · nothing changed · try again", true); return; }
            File dst = webFile(act);
            if (!tmp.renameTo(dst)) { tmp.delete(); finish("Could not save the update", true); return; }
            prefs(act).edit().putLong("webVc", vc).putString("webVn", vn).apply();
            busy = false;
            act.runOnUiThread(new UpdJob(this, 1, vn, null, null));
        } catch (Exception ex) {
            finish("Update failed: " + shortMsg(ex), true);
        }
    }

    /** A complete page: big enough, ends with </html> and carries the expected version label. */
    private static boolean looksRight(File f, String vn) {
        try {
            if (f.length() < 100000) return false;
            String s = new String(readAll(new FileInputStream(f)), "UTF-8");
            return s.contains("CA Inter Daily") && s.contains("v" + vn) && s.trim().endsWith("</html>");
        } catch (Exception e) { return false; }
    }

    private void askApk(final String vn, final String apkUrl, final String tok) {
        busy = false;
        status("v" + vn + " changes the app itself", false);
        act.runOnUiThread(new UpdJob(this, 2, vn, apkUrl, tok));
    }

    void startApk(final String vn, final String apkUrl, final String tok) {
        if (Build.VERSION.SDK_INT >= 26 && !act.getPackageManager().canRequestPackageInstalls()) {
            Toast.makeText(act, "Allow CA Inter Daily to install apps, then tap Check for updates again", Toast.LENGTH_LONG).show();
            try {
                act.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + act.getPackageName())));
            } catch (Exception e) { }
            return;
        }
        busy = true;
        status("Downloading the app v" + vn + "…", true);
        new Thread(new UpdJob(this, 3, vn, apkUrl, tok)).start();
    }

    void downloadApk(String vn, String apkUrl, String tok) {
        try {
            File apk = new File(act.getCacheDir(), "update.apk");
            try (OutputStream o = new FileOutputStream(apk)) { fetch(apkUrl, tok, RAW, o); }
            if (apk.length() < 100000) { finish("The app download looked incomplete · try again", true); return; }
            status("Installing v" + vn + "… the app may close; open it again", true);
            install(apk);
            busy = false;
        } catch (Exception ex) {
            finish("App update failed: " + shortMsg(ex), true);
        }
    }

    private void install(File apk) throws IOException {
        PackageInstaller pi = act.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        p.setAppPackageName(act.getPackageName());
        if (Build.VERSION.SDK_INT >= 31) p.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
        int id = pi.createSession(p);
        PackageInstaller.Session s = pi.openSession(id);
        try {
            try (OutputStream o = s.openWrite("base.apk", 0, apk.length()); InputStream in = new FileInputStream(apk)) {
                byte[] buf = new byte[65536]; int n;
                while ((n = in.read(buf)) > 0) o.write(buf, 0, n);
                s.fsync(o);
            }
            Intent i = new Intent(act, InstallReceiver.class);
            int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
            PendingIntent pend = PendingIntent.getBroadcast(act, id, i, fl);
            s.commit(pend.getIntentSender());
        } finally {
            s.close();
        }
    }

    /** GET with the token on GitHub hosts; follows redirects by hand and drops the token when the host changes. */
    static void fetch(String u, String tok, String accept, OutputStream out) throws IOException {
        URL url = new URL(u);
        String auth = (tok == null || tok.isEmpty()) ? null : tok;
        for (int hop = 0; hop < 6; hop++) {
            HttpURLConnection c = (HttpURLConnection) url.openConnection();
            c.setConnectTimeout(20000);
            c.setReadTimeout(90000);
            c.setUseCaches(false);
            c.setInstanceFollowRedirects(false);
            c.setRequestProperty("User-Agent", "CA-Inter-Daily");
            c.setRequestProperty("Accept", accept);
            if (auth != null) {
                c.setRequestProperty("Authorization", "Bearer " + auth);
                c.setRequestProperty("X-GitHub-Api-Version", "2022-11-28");
            }
            int code = c.getResponseCode();
            if (code >= 300 && code < 400) {
                String loc = c.getHeaderField("Location");
                c.disconnect();
                if (loc == null) throw new IOException("redirect without a location");
                URL next = new URL(url, loc);
                if (!next.getHost().equalsIgnoreCase(url.getHost())) auth = null;
                url = next;
                continue;
            }
            if (code != 200) {
                c.disconnect();
                if (code == 401) throw new IOException("GitHub refused the token (401) · the token may have expired");
                if (code == 404) throw new IOException("not found on GitHub (404)");
                throw new IOException("HTTP " + code);
            }
            try (InputStream in = c.getInputStream()) {
                byte[] buf = new byte[65536]; int n;
                while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            } finally {
                c.disconnect();
            }
            return;
        }
        throw new IOException("too many redirects");
    }

    static byte[] readAll(InputStream in) throws IOException {
        try {
            ByteArrayOutputStream b = new ByteArrayOutputStream();
            byte[] buf = new byte[65536]; int n;
            while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
            return b.toByteArray();
        } finally { in.close(); }
    }

    private static String shortMsg(Exception e) {
        String m = e.getMessage();
        if (m == null || m.isEmpty()) m = e.getClass().getSimpleName();
        if (e instanceof java.net.UnknownHostException) m = "no internet connection";
        if (e instanceof java.net.SocketTimeoutException) m = "the connection timed out";
        return m.length() > 120 ? m.substring(0, 120) : m;
    }

    private void finish(String msg, boolean toast) { busy = false; status(msg, toast); }

    /** Shows the message in the menu tile (updMsg in app.html) and, if asked, as a toast. */
    void status(final String msg, final boolean toast) {
        act.runOnUiThread(new UpdJob(this, 4, msg, null, toast ? "t" : null));
    }
}
