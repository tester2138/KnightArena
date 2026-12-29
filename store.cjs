'use strict';
// Receipts come from the currently authenticated character's socket. Neither
// amounts nor transaction claims are accepted from the game or native client.
const {createHash,sign,createPrivateKey}=require('node:crypto');
const bundle='com.daggeronline.game';
const products=new Map([1,5,10,20,50,100,500,1000].map(usd=>[bundle+'.kp'+(usd*1000),usd*1000]));
const digest=token=>createHash('sha256').update(token).digest('hex');
const requireValid=value=>{if(!value)throw Error('Invalid store response')};
function configuration(provider,test){
 const env=process.env;
 if(!['apple','google'].includes(provider))return;
 const mode=env['KP_'+provider.toUpperCase()+'_MODE'];
 if(mode!==(test?'sandbox':'production'))return;
 try{
  if(provider==='apple'){
   const {APPLE_IAP_KEY_ID:kid,APPLE_IAP_ISSUER:iss,APPLE_IAP_KEY:pem}=env;
   if(kid&&iss&&pem)return {kid,iss,key:createPrivateKey(pem.replaceAll('\\n','\n')),test}
  }else{
   const {private_key,client_email:iss}=JSON.parse(env.GOOGLE_IAP_SERVICE_ACCOUNT||'{}');
   if(iss&&private_key)return {iss,key:createPrivateKey(private_key),test}
  }
 }catch{} // Fail closed on missing or malformed credentials.
}
function platforms(account){
 return ['apple','google'].filter(p=>configuration(p,!!account.test))
}
function auth(config,apple){
 const now=Math.floor(Date.now()/1000);
 const encode=data=>Buffer.from(JSON.stringify(data)).toString('base64url');
 const header=apple?{alg:'ES256',kid:config.kid,typ:'JWT'}:{alg:'RS256',typ:'JWT'};
 const claims=apple?{aud:'appstoreconnect-v1',bid:bundle}:
  {aud:'https://oauth2.googleapis.com/token',scope:'https://www.googleapis.com/auth/androidpublisher'};
 const payload=encode(header)+'.'+encode({...claims,iss:config.iss,iat:now,exp:now+300});
 return payload+'.'+sign('sha256',Buffer.from(payload),{key:config.key,dsaEncoding:'ieee-p1363'}).toString('base64url')
}
async function call(url,options){
 const response=await fetch(url,{...options,redirect:'error',signal:AbortSignal.timeout(8500)});
 requireValid(response.ok);
 return response.status===204?null:response.json()
}
function parseApple(row,receipt,account){
 requireValid(row.bundleId===bundle&&row.transactionId===receipt&&row.type==='Consumable'&&row.quantity===1);
 requireValid(row.environment===(account.test?'Sandbox':'Production')&&row.appAccountToken?.toLowerCase()===account.publicId);
 requireValid(row.inAppOwnershipType==='PURCHASED'&&products.has(row.productId));
 return {id:'apple:'+receipt,sku:row.productId,revoked:row.revocationDate!=null}
}
function parseGoogle(row,receipt,account){
 requireValid(!!row.testPurchaseContext===!!account.test&&row.obfuscatedExternalAccountId===account.publicId);
 requireValid(row.productLineItem?.length===1);
 const {productId:sku,productOfferDetails:offer}=row.productLineItem[0];
 const status=row.purchaseStateContext?.purchaseState;
 requireValid(products.has(sku)&&offer?.quantity===1&&['PURCHASED','CANCELLED'].includes(status));
 const consumed=offer.consumptionState==='CONSUMPTION_STATE_CONSUMED';
 requireValid(consumed||offer.consumptionState==='CONSUMPTION_STATE_YET_TO_BE_CONSUMED');
 return {id:'google:'+digest(receipt),sku,consumed,revoked:status==='CANCELLED'||offer.refundableQuantity===0}
}
async function verify({provider,receipt},account){
 const cfg=configuration(provider,!!account.test);
 requireValid(cfg&&typeof receipt==='string');
 if(provider==='apple'){
  requireValid(/^[1-9][0-9]{4,24}$/.test(receipt));
  const origin=cfg.test?'https://api.storekit-sandbox.apple.com':'https://api.storekit.apple.com';
  // Only decode the authenticated, non-redirectable Apple API response.
  // A client-supplied signedTransactionInfo is never used.
  const result=await call(origin+'/inApps/v1/transactions/'+receipt,{headers:{Authorization:'Bearer '+auth(cfg,true)}});
  const parts=result.signedTransactionInfo.split('.');
  requireValid(parts.length===3&&parts.every(Boolean));
  return parseApple(JSON.parse(Buffer.from(parts[1],'base64url')),receipt,account)
 }
 requireValid(/^[\w.-]{12,768}$/.test(receipt));
 const token=await call('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({
  grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:auth(cfg,false)})});
 requireValid(token.access_token);
 const headers={Authorization:'Bearer '+token.access_token};
 const base='https://androidpublisher.googleapis.com/androidpublisher/v3/applications/'+bundle+'/purchases/';
 const row=await call(base+'productsv2/tokens/'+receipt,{headers});
 const item=parseGoogle(row,receipt,account);
 if(!item.consumed&&!item.revoked)item.consume=()=>call(base+'products/'+item.sku+'/tokens/'+receipt+':consume',{headers,method:'POST'});
 return item
}
function apply(a,item){
 const amount=products.get(item.sku);
 const lot=a.lots.find(l=>l.id===item.id);
 requireValid(amount&&(!lot||lot.amount===amount));
 if(item.revoked){
  if(!lot)return a;
  return require('./kp').settlement(a,{status:'refund',event:item.id+'/refund',id:item.id,original:1,refunded:1})
 }
 requireValid(!item.consumed||lot);
 requireValid(!lot?.voided);
 return require('./kp').settlement(a,{status:'confirmed',id:item.id,event:item.id,amount})
}
module.exports={platforms,products,verify,apply,parseGoogle,parseApple};
