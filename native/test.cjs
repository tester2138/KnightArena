'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=p=>fs.readFileSync(p,'utf8');
const source=read('native/mobile.html');
const script=source.replace('/*LANGUAGE*/',()=>require('../i18n/build.cjs').core(true)).match(/<script>([\s\S]*?)<\/script>/)[1];
const allowed=require('../moderation.cjs');
const runtime=read('native/device.js');
const previewBrowser={navigator:{language:'en',userAgent:'Macintosh DaggerMobile/1'},document:{addEventListener(){}},addEventListener(){},window:{}};
vm.runInNewContext(runtime,previewBrowser);
assert.equal(previewBrowser.window.daggerTouch,true);
for(const agent of ['iPhone DaggerMobile/1','Android DaggerMobile/1']){
 for(const conserve of [true,false,undefined]){
  const browser={...previewBrowser,navigator:{userAgent:agent},window:{daggerConserve:conserve}};
  vm.runInNewContext(runtime,browser);
  assert(browser.window.daggerTouch);
  assert.equal(browser.window.daggerCompact,conserve===true);
 }
}
for(const text of ['gg','Meet at the bridge','Hep birlikte gidelim','epic'])assert(allowed(text));
for(const text of ['hTtPs://example.org','kill yourSelf','sİktİr git','f.u.c.k y.o.u'])assert(!allowed(text));
for(const userAgent of ['iPad','Macintosh','Android 12 Tablet']){
 assert.equal(vm.runInNewContext(read('mobile.js')+'\nphone',{daggerTouch:true,navigator:{userAgent,maxTouchPoints:5},screen:{width:1366,height:1024}}),true)
}
async function checkConnectionScreen(){
 const hook='if(window.arenaSocket)startSession(true)';
 const page='<meta charset="utf-8"><script>async function loadMaterials(){'+hook+'}</script>';
 const pack=require('./pack.cjs');
 assert(pack.game(page,true).includes(hook));
 assert(pack.game(page,false).includes('await openRoster()'));
 for(const file of ['native/mobile.html','native/ios/App.swift','native/android/app/src/main/java/com/daggeronline/game/GameActivity.java','native/ios/DaggerOnline.xcodeproj/project.pbxproj','native/android/app/build.gradle'])
  assert(!/training|offline arena|practice|appassets|loadFileURL/i.test(read(file)),file);
 assert(!source.includes('id="role"'));
}
async function accountGate(){
 const roster=read('roster.js'),loader=read('loading.html');
 assert(!/startTour|rosterPreview|touring=true|[?]tour=/.test(roster+read('town-ui.js')+read('grove.js')));
 assert(loader.indexOf('await requireAccount()')>0&&loader.indexOf('await requireAccount()')<loader.indexOf('await fetch('));
 const gate=roster.slice(roster.indexOf('let entryRoster'),roster.indexOf('async function openRoster'));
 for(const mobile of [true,false]){
  const routes=[];
  const env={window:{daggerTouch:mobile},location:{search:'?tour=1',replace:path=>routes.push(path)}};
  vm.runInNewContext(gate,env);
  for(const result of [{active:false},{active:true},{status:401},{status:403}]){
   env.accountRequest=async req=>{assert.equal(req.action,'roster');if(result.status)throw result;return result};
   assert.equal(await env.requireAccount(),false);
   assert.equal(routes.pop(),mobile?'/mobile.html':'/')
  }
  env.accountRequest=async()=>{throw Error('offline')};
  await assert.rejects(env.requireAccount(),/offline/);
  env.accountRequest=async()=>({active:true,account:'Test',slots:[0,null,null]});
  assert.equal(await env.requireAccount(),true);
  assert.equal(routes.length,0)
 }
}
async function exercise(preview){
 const nodes={},requests=[],routes=[],sessionStorage=new Map();
 const el=id=>nodes[id]??={id,value:'',add(){},reset(){},setAttribute(){},replaceChildren(){},append(){},showModal(){}};
 const context={
  document:{getElementById:el,documentElement:{},createElement:()=>el('temp')},
  Option:class{},navigator:{language:'en'},location:{hash:'',replace:s=>routes.push(s)},
  sessionStorage:{setItem:(key,value)=>sessionStorage.set(key,value)},addEventListener(){},AbortSignal,
  fetch:async(url,{body})=>{
   assert.equal(url,'/api/account');requests.push(JSON.parse(body));
   return Response.json({active:requests.length>1})
  }
 };
 vm.runInNewContext(script.replace('/*preview*/true',String(preview)),context);
 el('join').onclick();assert.equal(el('again').hidden,false);
 el('login').onclick();assert.equal(el('again').hidden,true);el('join').onclick();
 if(preview){assert(el('nick').readOnly&&el('pass').readOnly&&el('again').readOnly)}
 else{el('nick').value='Example';el('pass').value=el('again').value='test'}
 el('remember').checked=true;
 const submit=()=>el('auth').onsubmit({preventDefault(){}});
 submit();if(!preview)submit();
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(routes,['/game?mobile=1']);
 assert.deepEqual(requests.map(r=>r.action),preview?[]:['status','register']);
 if(preview)assert.equal(sessionStorage.get('rosterPreview'),'new');
 else assert(requests[1].remember&&requests[1].landing&&!('c' in requests[1]))
}
(async()=>{
 await checkConnectionScreen();await accountGate();
 await exercise(true);await exercise(false);
 console.log('Mobile routes, staging isolation, registration, tablet controls and online-only packages OK')
})().catch(e=>{console.error(e);process.exitCode=1})
