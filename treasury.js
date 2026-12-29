// Prices shown in the native checkout always come from the current storefront.
const bundlesKP=[1,5,10,20,50,100,500,1000].map(usd=>({usd,amount:usd*1000,sku:'com.daggeronline.game.kp'+usd*1000}));
const pendingKP=new Map();
let shopper='',checkout='',priceList={},chosenPack='',shopTimer,storeNote='',billingWait=false;
function nativeStore(){
 if(window.webkit?.messageHandlers?.kpStore)return 'apple';
 if(window.DaggerStore?.postMessage)return 'google';
 return ''
}
function sendStore(message){
 if(!checkout||!online||touring||shopper!==wallet.publicId)return;
 const bridge=checkout==='apple'?window.webkit?.messageHandlers?.kpStore:window.DaggerStore;
 bridge?.postMessage(JSON.stringify({...message,account:shopper}))
}
function connectStore(modes){
 clearTimeout(shopTimer);pendingKP.clear();
 const native=nativeStore();
 checkout=native&&modes?.includes(native)&&kaReady&&!touring?native:'';
 shopper=wallet.publicId;chosenPack=storeNote='';priceList={};billingWait=false;
 $('kpStore')?.close();
 if(checkout)sendStore({op:'restore'})
}
function setupKP(){
 const t=kpText;
 $('hud').insertAdjacentHTML('beforeend','<button id="kpOpen">KP ＋</button>');
 $('kpOpen').setAttribute('aria-label',t('KP mağazası','KP store','متجر KP'));
 const d=document.createElement('dialog');d.id='kpStore';d.setAttribute('aria-labelledby','kpTitle');
 d.innerHTML='<header><div><h2 id="kpTitle">'+t('KP mağazası','KP store','متجر KP')+'</h2><small></small></div><button aria-label="'+t('Kapat','Close','إغلاق')+'">×</button></header><div id="kpPacks"></div><footer><output role="status"></output><button hidden></button></footer>';
 document.body.append(d);
 d.onkeydown=e=>e.stopPropagation();
 d.querySelector('header button').onclick=()=>d.close();
 $('kpOpen').onclick=()=>{
  if(!me||panel||d.open||forgeOpen())return;
  keys={};queue=[];stopOrbit();if(phone)releasePad();if(inTown())stopTown();if(marching)setMarch(false);
  $('hud').classList.remove('open','slim');chosenPack='';storeNote='';
  d.showModal();paintKP();sendStore({op:'list'})
 };
 d.querySelector('footer button').onclick=()=>{
  if(billingWait||pendingKP.size||!online||!checkout||!priceList[chosenPack])return;
  billingWait=true;storeNote=t('Mağaza onayı bekleniyor','Waiting for store approval','بانتظار المتجر');
  paintKP();sendStore({op:'buy',sku:chosenPack})
 }
}
function kpCoins(count){
 let art='';
 for(let i=0;i<count;i++){
  const x=13+Math.floor(i/3)*16,y=29-i%3*6;
  art+='<ellipse cx="'+x+'" cy="'+y+'" rx="11" ry="5" fill="#a77231" stroke="#633815"/><ellipse cx="'+x+'" cy="'+(y-3)+'" rx="11" ry="5" fill="#eeb961" stroke="#ffe5a1"/><path d="M'+(x-5)+' '+(y-3)+'l5 -2 5 2 -5 2z" fill="#84532c"/>'
 }
 return '<svg viewBox="0 0 58 36" aria-hidden="true"><g transform="translate('+(16-Math.floor((count-1)/3)*8)+' 0)">'+art+'</g></svg>'
}
function paintKP(){
 const d=$('kpStore');if(!d?.open)return;
 const t=kpText;
 d.querySelector('small').textContent=me.name+'  ·  '+Number(wallet.wallet||0).toLocaleString(kaLocale)+' KP';
 const list=$('kpPacks');list.replaceChildren();
 for(const [i,{amount,usd,sku}] of bundlesKP.entries()){
  const b=document.createElement('button');
  b.innerHTML=kpCoins(i+1)+'<b dir="ltr">'+amount.toLocaleString(kaLocale)+' KP</b><span></span>';
  b.lastChild.textContent=checkout?(priceList[sku]||'—'):'US$'+usd.toLocaleString(kaLocale);
  b.disabled=billingWait||pendingKP.size>0||!checkout||!priceList[sku];
  b.setAttribute('aria-pressed',sku===chosenPack);
  b.onclick=()=>{chosenPack=sku;storeNote='';paintKP();d.querySelector('footer button').focus()};
  list.append(b)
 }
 const buy=d.querySelector('footer button');
 buy.hidden=!checkout||!priceList[chosenPack]||billingWait||pendingKP.size>0;
 buy.textContent=t('Satın al','Buy','شراء')+' · '+(priceList[chosenPack]||'');
 d.querySelector('output').textContent=storeNote||(!checkout?
  t('Paket önizlemesi. Mobil mağazalarda satış henüz açılmadı.','Pack preview. Mobile purchases are not available yet.','معاينة الباقات. الشراء غير متاح الآن.'):
  chosenPack?t('KP bu karaktere eklenecek','KP goes to this character','ستضاف النقاط إلى هذه الشخصية')+' · '+me.name:
  t('Mağazandaki paketlerden birini seç.','Choose a pack available in your store.','اختر باقة من متجرك.'))
}
function redemptionRetry(){
 clearTimeout(shopTimer);
 if(!pendingKP.size)return;
 shopTimer=setTimeout(()=>{
  if(!online||shopper!==wallet.publicId)return;
  const [key,receipt]=pendingKP.entries().next().value;
  marketSend({redeem:{key,provider:checkout,receipt}});
  redemptionRetry()
 },15000)
}
function receiptReply({key,status,amount}){
 const receipt=pendingKP.get(key);
 if(!receipt)return;
 billingWait=false;
 if(status==='applied'||status==='revoked'){
  pendingKP.delete(key);
  if(checkout==='apple')sendStore({op:'finish',receipt});
  chosenPack='';
  storeNote=status==='applied'?kpText('Teslim edildi','Delivered','تم التسليم')+' · '+amount.toLocaleString(kaLocale)+' KP':kpText('İade edildi','Refunded','تم رد المبلغ');
  if(!$('kpStore').open)message(storeNote,4)
 }else{
  pendingKP.delete(key);pendingKP.set(key,receipt);
  storeNote=kpText('Ödeme kontrol ediliyor. Tekrar satın alma.','Verifying payment. Do not buy again.','جار التحقق من الدفع')
 }
 redemptionRetry();paintKP()
}
window.daggerStoreResult=data=>{
 if(!online||!checkout||data.account!==shopper||shopper!==wallet.publicId)return;
 if(data.prices){
  priceList=data.prices;
  if(!Object.keys(priceList).length)storeNote=kpText('Paketler şu an kullanılamıyor.','Packs currently unavailable.','الباقات غير متوفرة')
 }
 if(data.receipt){
  if([...pendingKP.values()].includes(data.receipt))return;
  const key=crypto.randomUUID();
  pendingKP.set(key,data.receipt);
  marketSend({redeem:{key,provider:checkout,receipt:data.receipt}});
  storeNote=kpText('Ödeme kontrol ediliyor…','Verifying payment…','جار التحقق من الدفع');
  redemptionRetry()
 }
 if(data.status){
  billingWait=false;chosenPack='';
  storeNote=data.status==='pending'?kpText('Ödeme beklemede','Payment pending','الدفع معلق'):
    data.status==='cancelled'?kpText('İptal edildi','Cancelled','ألغيت'):kpText('Mağazaya bağlanılamadı','Store unavailable','المتجر غير متاح')
 }
 paintKP()
};
