'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=p=>fs.readFileSync(p,'utf8');
const source=read('native/mobile.html');
const script=source.match(/<script>([\s\S]*?)<\/script>/)[1];
const allowed=require('../moderation.cjs');
const runtime=read('native/device.js');
const previewBrowser={navigator:{language:'en',userAgent:'Macintosh'},document:{addEventListener(){}},addEventListener(){},window:{}};
vm.runInNewContext('window.daggerTraining=true;'+runtime,previewBrowser);
assert.equal(previewBrowser.window.daggerTouch,true);
const packed=require('./pack.cjs').training('<meta charset="utf-8"><canvas id="view"></canvas><script>'+[
 'function shareOf(e){}', 'const popup=seal+label+reward+""',
 "if(location.protocol==='file:')location.replace('https://daggeronline.com/')",
 "function net(){const socket=new WebSocket(url);fetch('/api/account',{})}",
 "const signIn=accountMenu();","if(w.mode==='city'&&touring)tourTick(dt);",
 'requestAnimationFrame(frame);if(window.arenaSocket)startSession(true)'
].join(';')+'</script>');
assert(packed.includes('window.daggerTraining=true;'+runtime));
assert(!packed.includes('/api/account')&&packed.includes("connect-src 'none'"));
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
 const script=pack.game(page,false).split('<script>').at(-1).split('</script>')[0];
 for(const mobile of [false,true]){
  const session=Promise.withResolvers(),stage={},calls=[];
  const context={window:{arenaSocket:'fixture',daggerTouch:mobile},townCopy:{8:'Travelling…'},
   $:id=>{assert.equal(id,'loadStage');return stage},
   startSession:resume=>{calls.push(resume);return session.promise}};
  const load=vm.runInNewContext(script+';loadMaterials()',context);
  let ready=false;
  load.then(()=>ready=true);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(ready,!mobile);
  assert.equal(stage.textContent,mobile?'Travelling…':undefined);
  session.resolve();
  await load;
  assert(ready);
  assert.deepEqual(calls,[true])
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
 el('role').value='3';el('remember').checked=true;
 const submit=()=>el('auth').onsubmit({preventDefault(){}});
 submit();if(!preview)submit();
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(routes,['/game?mobile=1']);
 assert.deepEqual(requests.map(r=>r.action),preview?[]:['status','register']);
 if(preview)assert.equal(sessionStorage.get('demoClass'),'3');
 else assert(requests[1].remember&&requests[1].landing&&requests[1].c===3)
}
(async()=>{
 await checkConnectionScreen();
 await exercise(true);await exercise(false);
 const arena=read('native/training.js'),{world}=require('../arena');
 for(let role=0;role<4;role++){
  const dummy={remove(){},style:{},classList:{add(){}},append(){}};
  const context={world,kaLocale:'en',selected:0,location:{hash:'#'+role},window:{},$:()=>dummy,
   document:{createElement:()=>dummy,body:dummy},chooseClass:i=>context.selected=i,
   resetRoom(){},skillBelt(){},message(){},addEventListener(){},requestAnimationFrame(){},frame(){},
   control:()=>({x:0,z:1,yaw:0,k:null,jump:false}),events(){}};
  vm.runInNewContext(arena,context);
  assert.equal(context.me.c,role);assert.equal(context.w.players.filter(p=>p.kind===1).length,12);
  for(let i=0;i<100;i++)context.window.trainingTick(.035);
  assert(context.w.time>3&&Number.isFinite(context.me.z))
 }
 console.log('Mobile routes, staging isolation, registration, tablet controls and all four practice classes OK')
})().catch(e=>{console.error(e);process.exitCode=1})
