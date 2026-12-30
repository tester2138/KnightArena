'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const store=require('./store.cjs'),kp=require('./kp');
const profile={name:'Pilot',c:1},fresh=()=>kp.open({revision:0,np:0},profile);
const a=fresh(),sku='com.daggeronline.game.kp1000',token='fixture-receipt-123';
const row={type:'Consumable',bundleId:'com.daggeronline.game',productId:sku,quantity:1,environment:'Production',
 transactionId:'12345',appAccountToken:a.publicId,inAppOwnershipType:'PURCHASED'};
const parse=changes=>store.parseApple({...row,...changes},'12345',a);
for(const bad of [{type:'Subscription'},{environment:'Sandbox'},{bundleId:'other'},{productId:'bad'},{quantity:2},
 {appAccountToken:fresh().publicId},{transactionId:'99999'},{inAppOwnershipType:'FAMILY_SHARED'}])assert.throws(()=>parse(bad));
const offer={consumptionState:'CONSUMPTION_STATE_YET_TO_BE_CONSUMED',quantity:1,refundableQuantity:1};
const google=changes=>store.parseGoogle({productLineItem:[{productId:sku,productOfferDetails:offer}],
 purchaseStateContext:{purchaseState:'PURCHASED'},obfuscatedExternalAccountId:a.publicId,...changes},token,a);
for(const bad of [{purchaseStateContext:{purchaseState:'PENDING'}},{testPurchaseContext:{}},{productLineItem:[]},
 {obfuscatedExternalAccountId:fresh().publicId}])assert.throws(()=>google(bad));
assert.equal(store.products.size,8);
for(const [id,k] of store.products){
 const entry=parse({productId:id}),state=store.apply(a,entry);
 assert.equal(state.wallet,k);assert.equal(state.lifetime,k);assert.equal(state.play,0);assert.equal(state.paid,k);
 assert.equal(store.apply(state,entry),state);
 assert.equal(kp.rankings([state],'day').length,0)
}
const paid=store.apply(a,google()),twice=store.apply(paid,parse());
assert.equal(twice.wallet,2000);
assert(!JSON.stringify(twice).includes(token));
const gear=kp.purchase(paid,kp.quote(paid,{scope:'ITEM',itemId:6}),'fixturebuy');
assert.equal(gear.gear[0],6);assert(gear.wallet<1000);
const refund=google({purchaseStateContext:{purchaseState:'CANCELLED'}});
const undo=store.apply(gear,refund);
assert.equal(undo.wallet,0);assert.equal(undo.gear[0],0);
assert.equal(store.apply(undo,refund),undo);assert.throws(()=>store.apply(undo,google()));
assert.equal(store.apply(twice,parse({revocationDate:42})).wallet,1000);
const model=fs.readFileSync('model.js','utf8');
vm.runInNewContext(model.slice(model.indexOf('let fittedCount'),model.indexOf('function knight('))+`
 const actor=x=>costumeLOD({id:x,x,z:0},x+7);
 assert(actor(15).fitted);assert(actor(16).fitted);assert(!actor(17).fitted);
 assert(actor(19).near);assert(!actor(22).near);
 for(let i=0;i<20;i++)actor(10);
 assert(!actor(14).fitted);assert(actor(20).fitted)`,{me:{x:0,z:0},target:20,inspectId:0,w:{},phone:true,hypot:Math.hypot,assert});
const rank=fs.readFileSync('court-ranks.js','utf8');
vm.runInNewContext(rank.slice(rank.indexOf('function playerActions'),rank.indexOf('function courtSetup'))+rank.slice(rank.indexOf('function inspectAt'),rank.indexOf('function portraitLine'))+`
 function openProfile(tag){assert.equal(tag,'player');calls++}
 inspectAt(20,20);assert.equal(inspectId,1);assert.equal(calls,0);
 inspectAt(20,20);assert.equal(calls,1);calls=0;
 nameBoxes.length=0;inspectAt(20,20);assert.equal(inspectId,1);assert.equal(calls,0)
`,{nameBoxes:[{x:20,y:22,w:10,h:6,id:1}],W:100,H:100,innerWidth:100,innerHeight:100,me:{},calls:0,
 inspectId:0,target:0,uid:2,online:true,touring:false,follow(){},find:()=>({id:1,tag:'player'}),inTown:()=>true,
 w:{players:[{id:1,tag:'player'}]},dist:()=>5,obscured:()=>false,project:()=>[20,20,20],jumpY:()=>0,hypot:Math.hypot,assert});
(async()=>{
 // Real session writer, fake verified provider, no live endpoints or credentials.
 const writes=[],events=[],db={write:async(id,row)=>{writes.push(row)}};
 const original=store.verify;
 const s=require('./kp-session').session(db,{set(){},remove(){}},'fixture',profile,{kp:a,revision:1},packet=>events.push(packet));
 s.attach({},{mode:'city'});
 await s.redeem({key:'invalid01',amount:1000000});assert.equal(writes.length,0);
 const replay=require('./kp-session').session(db,{set(){},remove(){}},'fixture',profile,{kp:a,revision:1},packet=>events.push(packet));
 replay.attach({},{mode:'city'});
 let consumed=false;
 store.verify=async()=>({...google(),consume:async()=>{assert.equal(writes.at(-1).kp.wallet,1000);consumed=true}});
 try{
  await Promise.all([replay.redeem({key:'receipt01'}),replay.redeem({key:'receipt02'})]);
  assert.equal(writes.length,1);assert(consumed);assert.equal(events.at(-1).redemption.status,'applied');
  const restored=require('./kp-session').session(db,{set(){},remove(){}},'fixture',profile,writes[0],()=>{});
  restored.attach({},{mode:'city'});await restored.redeem({key:'receipt03'});
  assert.equal(writes.length,1);assert.equal(restored.state.wallet,1000)
 }finally{store.verify=original}
 console.log('8 packs, character and environment isolation, retries, item spend, reversal, HUD selection and crowd detail passed')
})().catch(e=>{console.error(e);process.exitCode=1});
