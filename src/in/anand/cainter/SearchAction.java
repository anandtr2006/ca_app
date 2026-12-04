package in.anand.cainter;

import android.app.Activity;
import android.app.SearchManager;
import android.content.Intent;
import android.net.Uri;
import android.view.ActionMode;
import android.view.MenuItem;
import android.webkit.ValueCallback;
import android.webkit.WebView;
import org.json.JSONArray;

/** "Web search" entry in the text-selection menu: reads the selected text and opens a web search. */
public class SearchAction implements MenuItem.OnMenuItemClickListener, ValueCallback {
    private final Activity act;
    private final WebView web;
    private final ActionMode mode;

    public SearchAction(Activity act, WebView web, ActionMode mode) {
        this.act = act; this.web = web; this.mode = mode;
    }

    @Override
    public boolean onMenuItemClick(MenuItem item) {
        web.evaluateJavascript("(function(){return String(window.getSelection())})()", this);
        return true;
    }

    @Override
    public void onReceiveValue(Object value) {
        String json = value == null ? "\"\"" : value.toString();
        String q = "";
        try { q = new JSONArray("[" + json + "]").getString(0).trim(); } catch (Exception e) { }
        try { mode.finish(); } catch (Exception e) { }
        if (q.length() == 0) return;
        if (q.length() > 300) q = q.substring(0, 300);
        try {
            Intent i = new Intent(Intent.ACTION_WEB_SEARCH);
            i.putExtra(SearchManager.QUERY, q);
            act.startActivity(i);
        } catch (Exception e) {
            try {
                act.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://www.google.com/search?q=" + Uri.encode(q))));
            } catch (Exception e2) { }
        }
    }
}
