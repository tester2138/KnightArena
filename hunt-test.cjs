'use strict';
const assert=require('node:assert/strict'),{world}=require('./arena'),{ground,chances,select,balance,scale}=require('./hunt-server.cjs');
const catalog=require('./hunt-items'),spire=require('./tower'),land=require('./wildlands'),kp=require('./kp'),econ=require('./kp-session');
const trial=require('./trials');
const list=g=>JSON.parse(g.packet(-1)[1]).ground;
async function test(){
 let prev=scale/1000+1,t=0;
 for(let n=0;n<100;n++){
  const weights=balance('fixture-'+n);
  assert.equal(weights.size,93);
  let last=scale/1000+1;
  for(const e of catalog.all){
   const value=weights.get(e.code);
   assert.ok(value<last&&value>=scale/20000);last=value
  }
 }
 assert.equal(chances.get(catalog.all[0].code),scale/1000);
 assert.notDeepEqual(balance('fixture-A'),balance('fixture-B'));
 assert.equal(catalog.byCode.size,93);assert.equal(catalog.bySource.size,53);
 for(let c=0;c<4;c++){
  const weapons=catalog.primary.filter(e=>e.c===c&&e.slot===0);
  assert.equal(weapons.length,10);
  assert.equal(weapons.filter(e=>!e.source.startsWith('tower-')).length,3);
  for(const weapon of weapons){
   const suit=catalog.outfits.get(weapon.source);
   assert.equal(suit.pair,weapon.code);assert.equal(suit.c,c);
   assert.equal(suit.hp,weapon.hp);
   assert.ok(chances.get(suit.code)<chances.get(weapon.code))
  }
 }
 for(const item of catalog.all){
  const [zone,key]=item.source.split('-'),id=+key;
  let actor;
  if(zone==='trial'){
   const game=world('trial'),p=game.add('test',0);
   const a=trial(game,p,id);actor={name:a.g.name,hp:a.health}
  }else actor=zone==='tower'?spire.get(id):land.get(id);
  assert.equal(actor.hp,item.hp);assert.equal(actor.name,item.enemy);
  const ppm=chances.get(item.code);
  assert.ok(ppm<prev&&ppm>=scale/20000);prev=ppm;
  assert.equal(item.ppm,undefined);
  const start=item.slot===3?chances.get(item.pair):0;
  assert.equal(select(item.source,start).code,item.code);
  assert.equal(select(item.source,start+ppm-1).code,item.code);
  assert.notEqual(select(item.source,start+ppm)?.code,item.code);
  if(item.slot===3)assert.equal(catalog.byCode.get(item.pair).c,item.c);
  const w={mode:zone==='tower'?'tower':zone==='trial'?'trial':'siege',players:[]},p={kind:0,hp:500,x:1,z:1};
  w.players.push(p);
  for(const pass of [true,false]){
   const g=ground(w,()=>pass?start+ppm-1:scale-1);
   if(zone==='trial'){g.win(id,p);g.win(id,p)}
   else w.onHunt({kind:zone==='warden'?4:5,beast:id,x:0,z:0},p);
   assert.deepEqual(list(g).map(x=>x.code),pass?[item.code]:[])
  }
 }
 for(let floor=1;floor<=7;floor++){
  const trialRoom=world('tower',{floor}),hunter=trialRoom.add('Scout',2);
  const drops=ground(trialRoom.w,()=>offset);
  let offset=0;
  for(const target of trialRoom.w.players.slice(0,5)){
   const source='tower-'+target.beast,armor=catalog.outfits.get(source);
   if(!armor)continue;
   offset=chances.get(armor.pair);
   trialRoom.hit(hunter,target,1e6,0)
  }
  assert.deepEqual(list(drops).map(x=>catalog.byCode.get(x.code).c).sort(),[0,1,2,3]);
  const game=world('tower',{floor}),g=ground(game.w,()=>0),p=game.add('Hero',1);
  for(const npc of game.w.players.slice(0,5)){
   game.hit(p,npc,1e6,0);game.hit(p,npc,1e6,0)
  }
  assert.deepEqual(list(g).map(x=>x.code[0]).sort(),['A','M','R','S','W'])
 }
 const {w,add,hit}=world('tower',{floor:1}),g=ground(w,()=>0,()=>t),a=add('One',0),b=add('Two',0);
 const npc=w.players[0];hit(a,npc,9999,0);const d=list(g)[0];
 for(const p of [a,b])Object.assign(p,{x:d.x,z:d.z});
 const saved={},profile={name:'Two',c:0},store={write:async(id,row)=>{await new Promise(r=>setTimeout(r,8));saved[id]=structuredClone(row)}};
 const writer=econ.session(store,econ.standings(store),'two',profile,{np:0,revision:0},()=>{});
 writer.attach(b,w);
 assert.equal(await g.take(d.id,{...a},writer),'invalid');
 b.dead=1;assert.equal(await g.take(d.id,b,writer),'invalid');b.dead=0;
 b.x+=4;assert.equal(await g.take(d.id,b,writer),'closer');b.x-=4;
 assert.equal(await g.take('missing',b,writer),'gone');
 const first=g.take(d.id,b,writer);
 const second=g.take(d.id,a,writer);
 await Promise.all([writer.reward([{room:'r',killId:'k',at:Date.now(),order:1,reason:'hunt',amount:1,towerRule:2,mode:'tower',match:1,victim:'tower-101'}]),first,second]);
 assert.deepEqual(await Promise.all([first,second]),['taken','gone']);
 assert.equal(saved.two.kp.loot.W01,1);assert.equal(saved.two.kp.towerKills[0],1);
 await assert.rejects(writer.hunt('W07'));
 await writer.hunt('W01');await writer.cut();
 assert.equal(b.huntSkin,'W01');
 await writer.hunt('A02',true);await writer.cut();await assert.rejects(writer.hunt('A02'));
 await writer.hunt('V01',true);await writer.hunt('V01');await writer.cut();
 assert.equal(b.huntSkin,'W01V01');
 assert.equal(kp.self(kp.open(saved.two,profile)).huntLook[3],'V01');
 await writer.hunt('V01');await writer.cut();
 assert.equal(b.huntSkin,'W01');
 assert.ok(catalog.valid({huntLook:['','','']}));
 assert.ok(!catalog.valid({c:1,loot:{V01:1},huntLook:['','','','V01']}));
 const recovered=kp.open(saved.two,profile);assert.equal(kp.self(recovered).huntLook[0],'W01');
 const wire=require('./wire'),snapshot=wire.publicWorld(w);
 assert.equal(snapshot.players.find(p=>p.id===b.id).huntSkin,'W01');assert.ok(!JSON.stringify(snapshot).includes('loot'));
 w.onHunt(npc,a);const retry=list(g)[0];
 assert.equal(await g.take(retry.id,b,{hunt:async()=>{throw Error()}}),'failed');
 assert.equal(list(g)[0].id,retry.id);t+=90000;assert.equal(await g.take(retry.id,a,writer),'gone');
 const skinTest=require('node:vm').runInNewContext(require('node:fs').readFileSync('./hunt-art.js','utf8')+';huntWeapon',{
  sin:Math.sin,cos:Math.cos,time:1,TAU:2*Math.PI,rod:(a,b,r,s,c,g=0,n=5,cap=true)=>{check(a,b,r,s,c,g,n);assert.equal(typeof cap,"boolean")},halo:check,suitQuad:check,quad:check,triangle:check,plus:(a,b,s)=>a.map((x,i)=>x+b[i]*s)
 });
 function check(...args){for(const v of args.flat())if(typeof v!=='string')assert.ok(Number.isFinite(v))}
 for(const e of catalog.all.filter(x=>x.slot===0))for(const detail of [false,true])skinTest(e,(x,y=0,z=0)=>[x,y,z],detail,1);
 const vm=require('node:vm'),fs=require('node:fs');
 const P=(x,y,z)=>[x,y,z],axes=[P(1,0,0),P(0,1,0),P(0,0,1)];
 const ctx={HuntItems:catalog,sin:Math.sin,cos:Math.cos,TAU:2*Math.PI,time:1,offset3:(a,F,x,y,z)=>P(a[0]+x,a[1]+y,a[2]+z),mix3:(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t),plus:(a,b,t)=>a.map((x,i)=>x+t*b[i]),rod:(a,b,r,s,c,g=0,n=5,cap=true)=>{check(a,b,r,s,c,g,n);assert.equal(typeof cap,"boolean")},suitQuad:check,quad:check,lathe:()=>{},triangle:check,halo:check};
 vm.runInNewContext(fs.readFileSync('hunt-art.js','utf8')+'\n'+fs.readFileSync('hunt-armor.js','utf8'),ctx);
 const origin=P(0,0,0),rig={P,chest:axes,neck:origin,head:axes,hands:[-1,1].map(s=>({s,shoulder:origin,elbow:origin,wrist:origin})),legs:[{knee:origin,foot:origin}],pelvis:axes,motion:{power:.5,m:{run:.3}}};
 assert.equal(catalog.armor.length,40);
 for(const item of catalog.armor){
  const p={huntSkin:item.pair+'N01P01'+item.code,c:item.c,id:4};
  const suit=ctx.huntSuit(p);assert.equal(suit.name,item.name);
  for(const d of [true,false])ctx.huntDress(p,rig,suit,d,d);
  ctx.huntCuirass(item,P,2);
 }
 for(const f of ['hunt-items.js','hunt-gallery.js','hunt-ui.js'])assert.doesNotMatch(fs.readFileSync(f,'utf8'),/\bppm\b|hunt-server|dropRate|dropChance/);
 console.log('53 sources, 40 outfits, 40 weapon profiles, 7 floors, race, expiry, storage and reconnect passed')
}
test().catch(e=>{console.error(e);process.exitCode=1})
