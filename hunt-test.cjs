'use strict';
const assert=require('node:assert/strict'),{world}=require('./arena'),{ground}=require('./hunt-server.cjs');
const catalog=require('./hunt-items'),spire=require('./tower'),land=require('./wildlands'),kp=require('./kp'),econ=require('./kp-session');
const trial=require('./trials');
const list=g=>JSON.parse(g.packet(-1)[1]).ground;
async function test(){
 let prev=1001,t=0;
 assert.equal(catalog.byCode.size,53);assert.equal(catalog.bySource.size,53);
 for(const item of catalog.all){
  const [zone,key]=item.source.split('-'),id=+key;
  let actor;
  if(zone==='trial'){
   const game=world('trial'),p=game.add('test',0);
   const a=trial(game,p,id);actor={name:a.g.name,hp:a.health}
  }else actor=zone==='tower'?spire.get(id):land.get(id);
  assert.equal(actor.hp,item.hp);assert.equal(actor.name,item.enemy);
  assert.ok(item.ppm<prev&&item.ppm>=50);prev=item.ppm;
  const w={mode:zone==='tower'?'tower':zone==='trial'?'trial':'siege',players:[]},p={kind:0,hp:500,x:1,z:1};
  w.players.push(p);
  for(const pass of [true,false]){
   const g=ground(w,()=>item.ppm-(pass?1:0));
   if(zone==='trial'){g.win(id,p);g.win(id,p)}
   else w.onHunt({kind:zone==='warden'?4:5,beast:id,x:0,z:0},p);
   assert.deepEqual(list(g).map(x=>x.code),pass?[item.code]:[])
  }
 }
 for(let floor=1;floor<=7;floor++){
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
 const recovered=kp.open(saved.two,profile);assert.equal(kp.self(recovered).huntLook[0],'W01');
 const wire=require('./wire'),snapshot=wire.publicWorld(w);
 assert.equal(snapshot.players.find(p=>p.id===b.id).huntSkin,'W01');assert.ok(!JSON.stringify(snapshot).includes('loot'));
 w.onHunt(npc,a);const retry=list(g)[0];
 assert.equal(await g.take(retry.id,b,{hunt:async()=>{throw Error()}}),'failed');
 assert.equal(list(g)[0].id,retry.id);t+=90000;assert.equal(await g.take(retry.id,a,writer),'gone');
 const skinTest=require('node:vm').runInNewContext(require('node:fs').readFileSync('./hunt-art.js','utf8')+';huntWeapon',{
  sin:Math.sin,cos:Math.cos,time:1,TAU:2*Math.PI,rod:check,halo:check,quad:check,triangle:check,plus:(a,b,s)=>a.map((x,i)=>x+b[i]*s)
 });
 function check(...args){for(const v of args.flat())if(typeof v!=='string')assert.ok(Number.isFinite(v))}
 for(const e of catalog.all.filter(x=>x.c>=0))for(const detail of [false,true])skinTest(e,(x,y=0,z=0)=>[x,y,z],detail,1);
 console.log('53 sources, 40 weapon profiles, 7 floors, race, expiry, storage and reconnect passed')
}
test().catch(e=>{console.error(e);process.exitCode=1})
