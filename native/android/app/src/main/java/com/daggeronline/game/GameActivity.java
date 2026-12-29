package com.daggeronline.game;

import android.app.Activity;
import android.app.AlertDialog;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.*;
import android.widget.FrameLayout;
import java.io.IOException;
import java.util.Locale;

public final class GameActivity extends Activity {
    private static final String HOST = BuildConfig.DEBUG ? "knightarena.vercel.app" : "daggeronline.com";
    private static final String HOME = "https://" + HOST + "/mobile.html";
    private static final String LOCAL = "https://appassets.androidplatform.net/training.html";
    private final boolean tr = Locale.getDefault().getLanguage().equals("tr");
    private WebView web;
    private AlertDialog recovery;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final Runnable loadTimeout = () -> {
        if (web != null && !isFinishing() && !isDestroyed()) {
            web.stopLoading();
            recover();
        }
    };

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }
        open(-1);
    }

    private void open(int role) {
        if (isFinishing() || isDestroyed()) return;
        ui.removeCallbacks(loadTimeout);
        boolean training = role >= 0;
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
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(0xff080e16);
        frame.addView(web);
        // Keep interactive controls away from the camera and the software keyboard
        // even when Android enforces edge-to-edge on large screens.
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets padding = insets.getInsets(WindowInsets.Type.displayCutout()
                    | WindowInsets.Type.ime() | WindowInsets.Type.captionBar());
                view.setPadding(padding.left, padding.top, padding.right, padding.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(frame);
        if (old != null && old.getParent() instanceof FrameLayout) ((FrameLayout) old.getParent()).removeView(old);
        if (old != null) old.destroy();
        ui.postDelayed(loadTimeout, 35000);
        web.loadUrl(training ? LOCAL + "#" + role : HOME);
    }

    @Override public void onBackPressed() { handleBack(); }

    // Keep the live session running. In a match, Back opens the in-game
    // menu so that the normal return-to-city flow still handles settlement.
    private void handleBack() {
        WebView current = web;
        if (current == null || (recovery != null && recovery.isShowing())) return;
        current.evaluateJavascript("(()=>{const d=document.querySelector('dialog[open]');"
            + "if(d){d.close();return true}const m=document.getElementById('quickMenu');"
            + "if(m && m.offsetWidth){m.click();return true}return false})()", result -> {
            if (current == web && !isFinishing() && !isDestroyed() && !"true".equals(result))
                moveTaskToBack(true);
        });
    }

    private void recover() {
        ui.removeCallbacks(loadTimeout);
        if (isFinishing() || isDestroyed() || (recovery != null && recovery.isShowing())) return;
        recovery = new AlertDialog.Builder(this).setTitle("Dagger Online")
            .setMessage(tr ? "Oyun açılamadı." : "Could not load the game.")
            .setPositiveButton(tr ? "Yeniden dene" : "Retry", (d,i) -> open(-1))
            .setNegativeButton(tr ? "Çevrimdışı arena" : "Offline arena", (d,i) -> open(0))
            .setNeutralButton(tr ? "Kapat" : "Close", (d,i) -> finish())
            .setCancelable(false).show();
    }

    private final class Client extends WebViewClient {
        private final boolean local;
        Client(boolean local) { this.local = local; }
        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            if (!request.isForMainFrame() || view != web) return true;
            Uri url = request.getUrl();
            if (local) {
                if ("return".equals(url.getFragment())) {
                    view.post(() -> { if (view == web) open(-1); });
                    return true;
                }
                return !LOCAL.equals(url.buildUpon().fragment(null).build().toString());
            }
            if (!"https".equals(url.getScheme()) || !HOST.equals(url.getEncodedAuthority())) return true;
            String path = url.getPath();
            if ("/training.html".equals(path)) {
                String hash = url.getFragment();
                int choice = hash != null && hash.matches("[0-3]") ? Integer.parseInt(hash) : 0;
                view.post(() -> { if (view == web) open(choice); });
                return true;
            }
            if ("/".equals(path)) { view.loadUrl(HOME); return true; }
            return !("/game".equals(path) || "/game.html".equals(path) || "/mobile.html".equals(path));
        }
        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            if (!local) return null;
            if (request.isForMainFrame() && LOCAL.equals(request.getUrl().buildUpon().fragment(null).build().toString())) {
                try { return new WebResourceResponse("text/html","utf-8",getAssets().open("training.html")); }
                catch (IOException e) { view.post(() -> { if (view == web) recover(); }); }
            }
            return new WebResourceResponse("text/plain","utf-8",403,"Blocked",null,null);
        }
        @Override public void onPageStarted(WebView v,String url,Bitmap icon) {
            if (v != web) return;
            String path = Uri.parse(url).getPath();
            v.setKeepScreenOn(local || "/game".equals(path) || "/game.html".equals(path));
            ui.removeCallbacks(loadTimeout);
            ui.postDelayed(loadTimeout, 35000);
        }
        @Override public void onPageCommitVisible(WebView v, String url) {
            if (v == web) ui.removeCallbacks(loadTimeout);
        }
        @Override public void onPageFinished(WebView v, String url) {
            if (v == web && url.equals(v.getUrl())) ui.removeCallbacks(loadTimeout);
        }
        @Override public void onReceivedError(WebView v,WebResourceRequest r,WebResourceError e) {
            if (v == web && r.isForMainFrame()) recover();
        }
        @Override public void onReceivedHttpError(WebView v,WebResourceRequest r,WebResourceResponse response) {
            if (v == web && r.isForMainFrame()) recover();
        }
        @Override public boolean onRenderProcessGone(WebView view,RenderProcessGoneDetail detail) {
            if (view == web) {
                if (view.getParent() instanceof FrameLayout) ((FrameLayout) view.getParent()).removeView(view);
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
    @Override public void onDestroy() {
        ui.removeCallbacks(loadTimeout);
        if (recovery != null) recovery.dismiss();
        WebView old = web;
        web = null;
        if (old != null) {
            if (old.getParent() instanceof FrameLayout) ((FrameLayout) old.getParent()).removeView(old);
            old.destroy();
        }
        super.onDestroy();
    }
}
