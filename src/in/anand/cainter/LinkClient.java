package in.anand.cainter;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import java.io.FileInputStream;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class LinkClient extends WebViewClient {
    private final Context ctx;
    public LinkClient(Context c) { ctx = c; }

    @Override
    public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if ("file".equals(u.getScheme())) return false;
        try { ctx.startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
        return true;
    }

    /** 1.17.11 UPDATE BUTTON RULE: serve the downloaded page (files/web.html) at the same address as the built-in one,
     *  so the page keeps its storage (progress). Falls back to the built-in page on any problem. */
    @Override
    public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        String u = r.getUrl().toString();
        if (u.startsWith("file:///android_asset/index.html") && Updater.useWeb(ctx)) {
            try {
                return new WebResourceResponse("text/html", "utf-8", new FileInputStream(Updater.webFile(ctx)));
            } catch (Exception e) { }
        }
        return null;
    }
}
