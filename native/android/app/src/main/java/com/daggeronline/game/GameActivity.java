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
import java.util.Locale;

public final class GameActivity extends Activity {
    private static final String HOST = BuildConfig.DEBUG ? "knightarena.vercel.app" : "daggeronline.com";
    private static final String HOME = "https://" + HOST + "/mobile.html";
    private final boolean tr = Locale.getDefault().getLanguage().equals("tr");
    private WebView web;
    private KPStore store;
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
        open();
    }

    private void open() {
        if (isFinishing() || isDestroyed()) return;
        ui.removeCallbacks(loadTimeout);
        WebView old = web;
        web = new WebView(this);
        web.setBackgroundColor(0xff080e16);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setUserAgentString(settings.getUserAgentString() + " DaggerMobile/1");
        CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
        if (androidx.webkit.WebViewFeature.isFeatureSupported(androidx.webkit.WebViewFeature.DOCUMENT_START_SCRIPT)) {
            android.os.PowerManager power = getSystemService(android.os.PowerManager.class);
            android.app.ActivityManager memory = getSystemService(android.app.ActivityManager.class);
            boolean conserve = (memory != null && memory.isLowRamDevice()) ||
                    (power != null && (power.isPowerSaveMode() ||
                    power.getCurrentThermalStatus() >= android.os.PowerManager.THERMAL_STATUS_SEVERE));
            String tags = getResources().getConfiguration().getLocales().toLanguageTags();
            androidx.webkit.WebViewCompat.addDocumentStartJavaScript(web,
                "window.daggerLanguages = " + org.json.JSONObject.quote(tags) + ".split(',');window.daggerConserve = " + conserve,
                java.util.Collections.singleton("https://" + HOST));
        }
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new Client());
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
        if (store != null) store.close();
        store = new KPStore(this, web, "https://" + HOST);
        web.loadUrl(HOME);
    }

    @Override public void onBackPressed() { handleBack(); }

    // Keep the live session running. In a match, Back opens the in-game
    // menu so that the normal return-to-city flow still handles settlement.
    private void handleBack() {
        WebView current = web;
        if (current == null || (recovery != null && recovery.isShowing())) return;
        current.evaluateJavascript("(()=>{const back=document.getElementById('rosterBack');if(back?.offsetWidth){back.click();return true}const d=document.querySelector('dialog[open]');"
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
            .setMessage(tr ? "İnternet bağlantını kontrol et." : "Check your internet connection.")
            .setPositiveButton(tr ? "Yeniden dene" : "Retry", (d,i) -> open())
            .setNeutralButton(tr ? "Kapat" : "Close", (d,i) -> finish())
            .setCancelable(false).show();
    }

    private final class Client extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            if (!request.isForMainFrame() || view != web) return true;
            Uri url = request.getUrl();
            if (!"https".equals(url.getScheme()) || !HOST.equals(url.getEncodedAuthority())) return true;
            String path = url.getPath();
            if ("/".equals(path)) { view.loadUrl(HOME); return true; }
            return !("/game".equals(path) || "/game.html".equals(path) || "/mobile.html".equals(path));
        }
        @Override public void onPageStarted(WebView v,String url,Bitmap icon) {
            if (v != web) return;
            String path = Uri.parse(url).getPath();
            v.setKeepScreenOn("/game".equals(path) || "/game.html".equals(path));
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
    @Override public void onResume() { super.onResume(); if (web != null) web.onResume(); if (store != null) store.restore(); }
    @Override public void onDestroy() {
        ui.removeCallbacks(loadTimeout);
        if (store != null) store.close();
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
