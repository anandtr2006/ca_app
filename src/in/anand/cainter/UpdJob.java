package in.anand.cainter;

import android.app.AlertDialog;
import android.content.DialogInterface;
import android.widget.Toast;
import org.json.JSONObject;

/** Jobs for Updater, as a top-level class: d8 34 fails on javac 21's inner and anonymous classes, and android.jar has
 *  no lambda factory - so src/ must use top-level classes only.
 *  0 check (thread) · 1 page updated, reload (UI) · 2 ask to install the APK (UI) · 3 download + install APK (thread)
 *  · 4 show a status message (UI). Also the Install button of the dialog. */
public class UpdJob implements Runnable, DialogInterface.OnClickListener {
    private final Updater u;
    private final int kind;
    private final String a, b, c;

    UpdJob(Updater u, int kind, String a, String b, String c) { this.u = u; this.kind = kind; this.a = a; this.b = b; this.c = c; }

    public void run() {
        switch (kind) {
            case 0: u.doCheck(); break;
            case 1:
                Toast.makeText(u.act, "Updated to v" + a, Toast.LENGTH_LONG).show();
                u.web.reload();
                break;
            case 2:
                new AlertDialog.Builder(u.act)
                    .setTitle("App update v" + a)
                    .setMessage("This update changes the app itself, so Android has to install it. Your progress is kept.\n\nDownload and install now?")
                    .setPositiveButton("Install", this)
                    .setNegativeButton("Later", null)
                    .show();
                break;
            case 3: u.downloadApk(a, b, c); break;
            case 4:
                if (c != null) Toast.makeText(u.act, a, Toast.LENGTH_LONG).show();
                try { u.web.evaluateJavascript("window.updMsg&&updMsg(" + JSONObject.quote(a) + ")", null); } catch (Exception e) { }
                break;
        }
    }

    public void onClick(DialogInterface d, int w) { u.startApk(a, b, c); }
}
