package com.daggeronline.game;

import android.app.Activity;
import android.net.Uri;
import android.webkit.WebView;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import com.android.billingclient.api.*;
import java.util.*;
import org.json.JSONObject;

// Only the main frame at our HTTPS game origin may start a Play purchase.
// Consumption is performed on the server after the character save succeeds.
final class KPStore {
    private final Activity activity;
    private final WebView web;
    private final String origin;
    private BillingClient client;
    private String player;
    private boolean connecting, buying, closed;
    private final Map<String,ProductDetails> items = new HashMap<>();
    private final Map<String,String> offers = new HashMap<>();
    private static final int OK = BillingClient.BillingResponseCode.OK;

    KPStore(Activity activity, WebView web, String origin) {
        this.activity=activity; this.web=web; this.origin=origin;
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return;
        WebViewCompat.addWebMessageListener(web,"DaggerStore",Collections.singleton(origin),
            (v,m,from,main,proxy) -> {
                if (!main || !game() || !origin.equals(from.getScheme()+"://"+from.getEncodedAuthority()) || m.getData()==null || m.getData().length()>1024) return;
                try {
                    JSONObject packet = new JSONObject(m.getData());
                    String op=packet.getString("op"), id=packet.getString("account");
                    if (!UUID.fromString(id).toString().equals(id)) return;
                    if ("restore".equals(op)) { player=id; restore(); return; }
                    if (!id.equals(player)) return;
                    if ("list".equals(op)) connect(true);
                    if ("buy".equals(op)) buy(packet.getString("sku"));
                } catch (Exception ignored) { status("error"); }
            });
    }

    private boolean game() {
        if (closed || web.getUrl()==null) return false;
        Uri url = Uri.parse(web.getUrl());
        return origin.equals(url.getScheme()+"://"+url.getEncodedAuthority()) &&
            ("/game".equals(url.getPath()) || "/game.html".equals(url.getPath()));
    }

    private void reply(String key,Object value) {
        if (!game() || player==null) return;
        try {
            JSONObject data = new JSONObject().put("account",player).put(key,value);
            web.evaluateJavascript("window.daggerStoreResult?.("+data+")",null);
        } catch (Exception ignored) { }
    }
    private void status(String value) { reply("status",value); }
    void restore() { if (player!=null && game()) connect(false); }
    void close() { closed=true; if(client!=null)client.endConnection(); }

    private void connect(boolean list) {
        if(client==null) client=BillingClient.newBuilder(activity)
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection()
            .setListener((result,purchases)->activity.runOnUiThread(()->{
                buying=false;
                if(result.getResponseCode()==OK && purchases!=null) deliver(purchases);
                else if(result.getResponseCode()==BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) restore();
                else status(result.getResponseCode()==BillingClient.BillingResponseCode.USER_CANCELED?"cancelled":"error");
            })).build();
        if(client.isReady()){ if(list) catalog(); else owned(); return; }
        if(connecting)return;
        connecting=true;
        client.startConnection(new BillingClientStateListener(){
            public void onBillingSetupFinished(BillingResult result) {
                connecting=false;
                if(closed)return;
                if(result.getResponseCode()!=OK){status("error");return;}
                owned(); catalog();
            }
            public void onBillingServiceDisconnected(){connecting=false;}
        });
    }
    private void owned() {
        QueryPurchasesParams params=QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build();
        client.queryPurchasesAsync(params,(r,purchases)->activity.runOnUiThread(()->{
            if(r.getResponseCode()==OK)deliver(purchases);
        }));
    }
    private void deliver(List<Purchase> purchases) {
        for(Purchase p:purchases){
            if(p.getAccountIdentifiers()==null || !player.equals(p.getAccountIdentifiers().getObfuscatedAccountId()))continue;
            if(p.getPurchaseState()==Purchase.PurchaseState.PURCHASED)reply("receipt",p.getPurchaseToken());
            else if(p.getPurchaseState()==Purchase.PurchaseState.PENDING)status("pending");
        }
    }
    private void catalog() {
        List<QueryProductDetailsParams.Product> products=new ArrayList<>();
        for(int usd:new int[]{1,5,10,20,50,100,500,1000})
            products.add(QueryProductDetailsParams.Product.newBuilder()
                .setProductId("com.daggeronline.game.kp"+(usd*1000)).setProductType(BillingClient.ProductType.INAPP).build());
        client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(products).build(),
            (result,response)->activity.runOnUiThread(()->{
                if(closed)return;
                items.clear();offers.clear();
                if(result.getResponseCode()!=OK){status("error");return;}
                Map<String,String> prices=new HashMap<>();
                for(ProductDetails item:response.getProductDetailsList()){
                    ProductDetails.OneTimePurchaseOfferDetails offer=item.getOneTimePurchaseOfferDetails();
                    if(offer==null)continue;
                    String sku=item.getProductId();
                    items.put(sku,item);
                    offers.put(sku,offer.getOfferToken());
                    prices.put(sku,offer.getFormattedPrice());
                }
                reply("prices",new JSONObject(prices));
            }));
    }
    private void buy(String sku) {
        if(buying)return;
        if(!items.containsKey(sku)||!client.isReady()){status("error");return;}
        BillingFlowParams.ProductDetailsParams.Builder item=BillingFlowParams.ProductDetailsParams.newBuilder()
            .setProductDetails(items.get(sku));
        String offer=offers.get(sku);
        if(offer!=null&&!offer.isEmpty())item.setOfferToken(offer);
        BillingFlowParams params=BillingFlowParams.newBuilder().setObfuscatedAccountId(player)
            .setProductDetailsParamsList(Collections.singletonList(item.build())).build();
        buying=true;
        if(client.launchBillingFlow(activity,params).getResponseCode()!=OK){buying=false;status("error");}
    }
}
