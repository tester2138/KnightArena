package com.daggeronline.game;

import android.app.Activity;
import android.app.AlertDialog;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.*;
import java.io.IOException;
import java.util.Locale;

public final class GameActivity extends Activity {
    private static final String HOST = BuildConfig.DEBUG ? "knightarena.vercel.app" : "daggeronline.com";
    private static final String HOME = "https://" + HOST + "/mobile.html";
    private static final String LOCAL = "https://appassets.androidplatform.net/training.html";
    private final boolean tr = Locale.getDefault().getLanguage().equals("tr");
    private WebView web;
    private AlertDialog recovery;
    private boolean training;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        open(-1);
    }

    private void open(int role) {
        training = role >= 0;
        WebView old = web;
        web = new WebView(this);
        web.setBackgroundColor(0xff080e16);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setKeepScreenOn(training);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setUserAgentString(settings.getUserAgentString() + " DaggerMobile/1");
        CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new Client(training));
        setContentView(web);
        if (old != null) old.destroy();
        web.loadUrl(training ? LOCAL + "#" + role : HOME);
    }

    private void recover() {
        if (isFinishing() || isDestroyed() || (recovery != null && recovery.isShowing())) return;
        recovery = new AlertDialog.Builder(this).setTitle("Dagger Online")
            .setMessage(tr ? "Oyun açılamadı." : "Could not load the game.")
            .setPositiveButton(tr ? "Yeniden dene" : "Retry", (d,i) -> open(-1))
            .setNegativeButton(tr ? "Çevrimdışı arena" : "Offline arena", (d,i) -> open(0))
            .setCancelable(false).show();
    }

    private final class Client extends WebViewClient {
        private final boolean local;
        Client(boolean local) { this.local = local; }
        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            if (!request.isForMainFrame() || view != web) return true;
            Uri url = request.getUrl();
            if (local) {
                if ("return".equals(url.getFragment())) view.post(() -> open(-1));
                return !LOCAL.equals(url.buildUpon().fragment(null).build().toString());
            }
            if (!"https".equals(url.getScheme()) || !HOST.equals(url.getEncodedAuthority())) return true;
            String path = url.getPath();
            if ("/training.html".equals(path)) {
                String hash = url.getFragment();
                int choice = hash != null && hash.matches("[0-3]") ? Integer.parseInt(hash) : 0;
                view.post(() -> open(choice));
                return true;
            }
            if ("/".equals(path)) { view.loadUrl(HOME); return true; }
            return !("/game".equals(path) || "/game.html".equals(path) || "/mobile.html".equals(path));
        }
        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            if (!local) return null;
            if (request.isForMainFrame() && LOCAL.equals(request.getUrl().buildUpon().fragment(null).build().toString())) {
                try { return new WebResourceResponse("text/html","utf-8",getAssets().open("training.html")); }
                catch (IOException e) { view.post(GameActivity.this::recover); }
            }
            return new WebResourceResponse("text/plain","utf-8",403,"Blocked",null,null);
        }
        @Override public void onPageStarted(WebView v,String url,Bitmap icon) {
            v.setKeepScreenOn(local || "/game".equals(Uri.parse(url).getPath()));
        }
        @Override public void onReceivedError(WebView v,WebResourceRequest r,WebResourceError e) {
            if (v == web && r.isForMainFrame()) recover();
        }
        @Override public void onReceivedHttpError(WebView v,WebResourceRequest r,WebResourceResponse response) {
            if (v == web && r.isForMainFrame()) recover();
        }
        @Override public boolean onRenderProcessGone(WebView view,RenderProcessGoneDetail detail) {
            if (view == web) {
                setContentView(new View(GameActivity.this));
                web = null;
                view.destroy();
                recover();
            }
            return true;
        }
    }
    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (!focused) return;
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController bars = getWindow().getInsetsController();
            if (bars != null) {
                bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                bars.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY |
                    View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION);
        }
    }
    @Override public void onPause() {
        if (web != null) { web.evaluateJavascript("window.dispatchEvent(new Event('blur'))",null);web.onPause(); }
        CookieManager.getInstance().flush();
        super.onPause();
    }
    @Override public void onResume() { super.onResume(); if (web != null) web.onResume(); }
    @Override public void onDestroy() { if (web != null) web.destroy();super.onDestroy(); }
}
