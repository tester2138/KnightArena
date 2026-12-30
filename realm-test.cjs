'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f,'utf8');
const code=read('court-ranks.js'),social=read('fellowship.js');
const state={party:{members:[{tag:'one'},{tag:'two'}]},you:'one'};
const ctx={society:state,me:{team:1},w:{mode:'city'},inTown:()=>ctx.w.mode==='city',protectedKeep:p=>p.safe};
vm.runInNewContext(code.slice(code.indexOf('const plateTones'),code.indexOf('function plateFor'))+
 social.slice(social.indexOf('function incomingSocial'),social.indexOf('function setupInvitations')),ctx);
const q={tag:'two',team:1};
const side=()=>ctx.plateSide(q,ctx.partyMate(q));
assert.equal(side(),'party');q.tag='three';assert.equal(side(),'town');
ctx.w={mode:'siege',war:{open:true}};
assert.equal(side(),'ally');q.team=-1;assert.equal(side(),'rival');
q.safe=true;assert.equal(side(),'safe');q.safe=false;q.tag='two';assert.equal(side(),'rival');
q.team=1;assert.equal(side(),'party');
ctx.w={mode:'arena'};assert.equal(side(),'rival');q.peace=1;assert.equal(side(),'safe');
const requests=ctx.incomingSocial({invite:{token:'xx',leader:q},people:[{tag:'two',pending:'in'},{tag:'three',pending:'out'},{tag:'four',blocked:true,pending:'in'}]});
assert.deepEqual(Array.from(requests,e=>e.key),['party/xx','friend/two']);
for(const provider of ['web','google','apple']){
 const sent=[],bridge={postMessage:v=>sent.push(JSON.parse(v))},els={};
 const $=id=>els[id]??={children:[],setAttribute(){},insertAdjacentHTML(){},classList:{remove(){},toggle(){}},
  querySelector:s=>$(id+'/'+s),replaceChildren(){this.children=[]},append(n){this.children.push(n)},
  focus(){},showModal(){this.open=true},close(){this.open=false},lastChild:{}};
 const window=provider==='web'?{}:provider==='apple'?{webkit:{messageHandlers:{kpStore:bridge}}}:{DaggerStore:bridge};
 const scope={window,navigator:{userAgent:'browser'},document:{body:$('body'),createElement:()=>$(String(Object.keys(els).length))},
  wallet:{publicId:'one',wallet:0},kaUI:{buy:'Buy'},realmWords:['','','Install'],kaLocale:'en',kpText:(tr,en)=>en,kaReady:true,
  me:{name:'Test'},$,online:true,touring:false,panel:false,forgeOpen:()=>false,inTown:()=>false,stopOrbit(){},phone:false,marching:false,clearTimeout};
 vm.runInNewContext(read('treasury.js')+';setupKP();connectStore(["apple","google"]);',scope);
 // The dialog is added dynamically.
 const dlg=Object.values(els).find(n=>n.id==='kpStore');
 els.kpStore=dlg;
 $('kpOpen').onclick();
 assert.equal($('mobileOffer').hidden,provider!=='web');
 const packs=$('kpPacks');
 if(provider==='web'){assert.equal(packs.children.length,0);assert.equal(sent.length,0);continue}
 assert.deepEqual(sent.map(b=>b.op),['restore','list']);
 assert.equal(packs.children.length,8);assert(packs.children.every(p=>p.disabled));
 const sku='com.daggeronline.game.kp1000';
 const prices={[sku]:'€1.29',unlisted:'$1'};
 window.daggerStoreResult({account:'wrong',prices});assert(packs.children.every(p=>p.disabled));
 window.daggerStoreResult({account:'one',prices});
 assert.equal(packs.children.filter(p=>!p.disabled).length,1);
 packs.children[0].onclick();
 const pay=dlg.querySelector('footer button');assert.match(pay.textContent,/€1.29/);
 assert.equal(pay.hidden,false);pay.onclick();pay.onclick();
 assert.deepEqual(sent.filter(b=>b.op==='buy'),[{op:'buy',sku,account:'one'}]);assert.equal(scope.wallet.wallet,0)
}
console.log('Relation states, invitation filtering, browser redirect, both mobile bridges, price binding and duplicate purchase prevention OK');
