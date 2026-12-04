package in.anand.cainter;

import android.app.Activity;
import android.graphics.Color;
import android.os.Build;
import android.view.View;
import android.view.Window;
import android.os.Bundle;
import android.view.ActionMode;
import android.view.Menu;
import android.view.MenuItem;
import android.webkit.WebSettings;
import android.webkit.ValueCallback;
import android.webkit.WebView;
import android.widget.Toast;

public class MainActivity extends Activity implements ValueCallback {
    private WebView web;
    private long lastBack = 0;
    private ValueCallback<android.net.Uri[]> pick;

    /** v3.0 BACKUP RULE: the file picker opened by Chooser waits here for its result. */
    void setPick(ValueCallback<android.net.Uri[]> cb) {
        if (pick != null && cb != null) pick.onReceiveValue(null);
        pick = cb;
    }

    @Override
    protected void onActivityResult(int req, int res, android.content.Intent data) {
        super.onActivityResult(req, res, data);
        if (req != Chooser.REQ || pick == null) return;
        android.net.Uri u = (res == RESULT_OK && data != null) ? data.getData() : null;
        pick.onReceiveValue(u != null ? new android.net.Uri[]{u} : null);
        pick = null;
    }

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        blackNavBar();
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setUseWideViewPort(false);
        s.setLoadWithOverviewMode(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        Updater.tidy(this);
        Bridge br = new Bridge(this);
        br.setUpdater(new Updater(this, web));
        br.setWeb(web);
        web.addJavascriptInterface(br, "Android");
        web.setWebViewClient(new LinkClient(this));
        web.setWebChromeClient(new Chooser(this));
        setContentView(web);
        if (saved != null) web.restoreState(saved);
        else web.loadUrl("file:///android_asset/index.html" + ("target".equals(getIntent().getStringExtra("go")) ? "#target" : ""));
    }

    /** 1.30.1 TARGET REMINDER RULE: tapping a reminder opens the Target tab. */
    @Override
    protected void onNewIntent(android.content.Intent i) {
        super.onNewIntent(i);
        if (i != null && "target".equals(i.getStringExtra("go")) && web != null)
            web.evaluateJavascript("location.hash='#target'", null);
    }

    /** 1.15.16 BLACK NAV BAR RULE: pure black navigation bar with a light gesture handle, no divider line. */
    private void blackNavBar() {
        try {
            Window w = getWindow();
            w.setStatusBarColor(0xFF0B5D63);
            w.setNavigationBarColor(Color.BLACK);
            if (Build.VERSION.SDK_INT >= 28) w.setNavigationBarDividerColor(Color.BLACK);
            if (Build.VERSION.SDK_INT >= 29) w.setNavigationBarContrastEnforced(false);
            if (Build.VERSION.SDK_INT >= 26) {
                View d = w.getDecorView();
                d.setSystemUiVisibility(d.getSystemUiVisibility() & ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
            }
        } catch (Exception e) { }
    }

    /** 1.30.6 SCREEN-ONLY TIMER RULE: tell the page the moment the app leaves or returns to the screen, so the
     *  time-on-app clock (USAGE TIMER RULE) stops at once in the background and never depends on the WebView's own
     *  visibility event alone. */
    @Override
    protected void onPause() {
        super.onPause();
        try { if (web != null) web.evaluateJavascript("window.appFg&&appFg(false)", null); } catch (Exception e) { }
    }

    @Override
    protected void onResume() {
        super.onResume();
        try { if (web != null) web.evaluateJavascript("window.appFg&&appFg(true)", null); } catch (Exception e) { }
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    /** Adds "Web search" to the long-press text selection menu when the system menu does not offer one. */
    @Override
    public void onActionModeStarted(ActionMode mode) {
        super.onActionModeStarted(mode);
        try {
            Menu m = mode.getMenu();
            for (int i = 0; i < m.size(); i++) {
                CharSequence t = m.getItem(i).getTitle();
                if (t != null && t.toString().toLowerCase().contains("search")) return;
            }
            MenuItem it = m.add(Menu.NONE, Menu.NONE, 1, "Web search");
            it.setShowAsAction(MenuItem.SHOW_AS_ACTION_IF_ROOM);
            it.setOnMenuItemClickListener(new SearchAction(this, web, mode));
        } catch (Exception e) { }
    }

    /** 1.16.5 BACK STEP RULE: back is handled by the page's own back stack (appBack() in app.html), never by WebView
     *  history. appBack() returns true when it closed an overlay or went one screen back; false only at Home with
     *  nothing saved, and then a second back within 2 seconds closes the app. */
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(function(){try{return window.appBack?window.appBack():false}catch(e){return false}})()", this);
    }

    /** Result of appBack(): "true" = handled in the page; otherwise a second back within 2 seconds closes the app. */
    @Override
    public void onReceiveValue(Object o) {
        String v = o == null ? "" : o.toString();
        if ("true".equals(v)) return;
        long now = System.currentTimeMillis();
        if (now - lastBack < 2000) { finish(); return; }
        lastBack = now;
        Toast.makeText(this, "Swipe back again to exit", Toast.LENGTH_SHORT).show();
    }
}
