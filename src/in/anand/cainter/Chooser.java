package in.anand.cainter;

import android.net.Uri;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebView;

/** v3.0 BACKUP RULE: lets the page's "Restore from a file" (<input type=file>) open the phone's file picker.
 *  MainActivity hands the chosen file back in onActivityResult. Top-level class: dx cannot dex lambdas. */
public class Chooser extends WebChromeClient {
    static final int REQ = 4242;
    private final MainActivity act;
    Chooser(MainActivity a) { act = a; }

    @Override
    public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> cb, FileChooserParams p) {
        act.setPick(cb);
        try {
            android.content.Intent i = new android.content.Intent(android.content.Intent.ACTION_GET_CONTENT);
            i.addCategory(android.content.Intent.CATEGORY_OPENABLE);
            i.setType("*/*");
            act.startActivityForResult(android.content.Intent.createChooser(i, "Choose the backup file"), REQ);
            return true;
        } catch (Exception e) { act.setPick(null); cb.onReceiveValue(null); return true; }
    }
}
