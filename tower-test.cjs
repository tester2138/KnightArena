'use strict';
const assert=require('node:assert/strict'),book=require('./tower'),{world}=require('./arena');
const wire=require('./wire'),kp=require('./kp');
const profile={name:'Pilot',c:2,id:'pilot'};
let account=kp.open({np:0,revision:0},profile);
assert.equal(new Set(book.roster.map(m=>m.name)).size,35);
assert.equal(new Set(book.roster.map(m=>m.rig)).size,35);
assert.equal(new Set(book.roster.map(m=>m.skill)).size,35);
for(const {floor,goal,rate} of book.floors){
 const game=world('tower',{floor}),w=game.w,received=[];
 const p=game.add('Pilot',2),q=game.add('Rival',3),ally=game.add('Partner',1);
 game.bind(p,'pilot');game.bind(q,'rival');game.bind(ally,'mate');
 p.team=ally.team=21;
 game.onDeath(e=>received.push(e));
 const mobs=w.players.filter(m=>m.kind===5);
 assert.equal(new Set(mobs.map(m=>m.beast)).size,5);
 game.hit(p,ally,99999,1);assert(!ally.dead);
 game.hit(p,q,99999,1);assert(q.dead);assert.equal(received.pop().rewards[0].amount,3);
 assert.equal(w.contest.counts[p.id],0);
 const m=mobs[0];
 for(let i=1;i<=goal;i++){
  game.hit(ally,m,2,0);game.hit(p,m,1e4,0);game.hit(p,m,1e4,0);
  assert.equal(w.contest.counts[p.id],i);
  assert.equal(w.contest.counts[ally.id],0);
  assert.equal(book.ready(w,p),floor<7&&i===goal);
  assert.equal(received.length,Math.floor(i/rate));
  // Respawn without advancing the other actors into melee.
  if(i<goal){m.dead=.01;game.tick(.025,{})}
 }
 assert.equal(wire.unpack(JSON.parse(wire(w,0))).contest.counts[p.id],goal);
 assert(received.every(e=>e.rewards.length===1&&e.rewards[0].amount===1&&e.rewards[0].id==='pilot'));
 const entries=received.map(e=>({...e,...e.rewards[0]}));
 account=kp.rewards(account,entries);
 assert.equal(kp.rewards(account,entries),account);
 assert.throws(()=>kp.rewards(account,[{...entries[0],amount:3}]));
 assert.throws(()=>kp.rewards(account,[{...entries[0],match:9}]));
 game.hit(mobs[1],p,10000,0);assert(!book.ready(w,p));
 game.spawn(p);assert.equal(w.contest.counts[p.id],goal);
 for(const b of book.roster.filter(m=>m.floor===floor)){
  const g=world('tower',{floor}),t=g.add('Target',0);
  const a=g.w.players.find(m=>m.beast===b.id);
  g.w.players=[a,t];g.w.time=2;t.x=a.x;t.z=a.z+2;t.peace=0;
  g.tick(.025,{});assert(a.warning,b.name);
  const hp=t.hp;
  if(b.shape===5)t.z=a.z+3;
  for(let j=0;j<Math.ceil(b.span/.025)+1;j++)g.tick(.025,{});
  assert.equal(t.hp,hp-b.power,b.name);
  assert(g.w.events.some(e=>e.spireImpact))
 }
}
assert.equal(account.wallet,113);
(async()=>{
 const lobby=require('./rooms')({},null,null,x=>x==='pilot'||x==='mate'?'team':null);
 const crowd=await Promise.all(Array.from({length:101},(_,i)=>lobby.join('tower',{...profile,id:'test'+i},{publicId:i===0?'pilot':i===1?'mate':'guest'+i})));
 const active=[...lobby.all].filter(r=>r.w.mode==='tower');
 assert.deepEqual(active.map(r=>r.size),[20,20,20,20,20,1]);
 assert(crowd[0].p.team&&crowd[0].p.team===crowd[1].p.team&&!crowd[2].p.team);
 for(let i=0;i<400;i++)lobby.tick(.025,i%3===0);
 for(const {r,p} of crowd)lobby.leave(r,p);
 assert.equal(lobby.all.size,2);
 console.log('TOWER 35 casts, all 7 floors, 906 hunts, 113 receipts, replay, PvP, party and 101 concurrent simulated players on six channels OK')
})().catch(e=>{console.error(e);process.exitCode=1})

// Exercise the actual client helpers against overlapping server volumes.
{
 const src=require('node:fs').readFileSync('tower-art.js','utf8');
 const api=new Function('Spire','const {hypot,min,max,sin,cos}=Math,beastClamp=x=>min(1,max(0,x));'+
  'const fw=[0,-.5,-.86],rt=[1,0,0],me={x:0,z:0},eye=[0,4,6];let time=0;'+src+
  ';return {spireDyes,spireLights,spireScale,spireNameHeight,spireDanger,spireInFront,spireStepPose,advance:()=>time+=.05}')(book);
 for(const colors of [api.spireDyes,api.spireLights]){
  assert.equal(new Set(colors).size,book.roster.length);
  assert(colors.every(c=>/^#[a-f0-9]{6}$/.test(c)));
 }
 for(const b of book.roster){
  assert(api.spireScale(b)>.85&&api.spireScale(b)<1.6);
  assert(api.spireNameHeight({beast:b.id})>2*api.spireScale(b));
 }
 const player={x:0,z:0},a={kind:5,warning:{end:3,zones:[[0,0,6,1.7]]}},
  b={kind:5,warning:{end:4,zones:[[0,0,3,0]]}},scene={time:2,players:[b,a]};
 assert.equal(api.spireDanger(scene,player),b);
 player.x=1.7;assert.equal(api.spireDanger(scene,player),a);
 player.x=6;assert.equal(api.spireDanger(scene,player),a);
 player.x=6.01;assert.equal(api.spireDanger(scene,player),null);
 player.x=2;player.peace=1;assert.equal(api.spireDanger(scene,player),null);
 player.peace=0;scene.time=3.1;assert.equal(api.spireDanger(scene,player),b);
 player.dead=1;assert.equal(api.spireDanger(scene,player),null);
 const mob={id:7,x:0,z:1,beast:116,yaw:3.13,run:true};
 assert(api.spireInFront({...mob,z:0}));assert(api.spireInFront({...mob,z:-.5}));
 assert(!api.spireInFront({...mob,z:-1.2}));
 assert(api.spireInFront(mob));assert(!api.spireInFront({...mob,z:-1}));
 assert(!api.spireInFront({...mob,x:2}));
 const first=api.spireStepPose(mob);api.advance();
 const next=api.spireStepPose({...mob,x:.2,yaw:-3.13});
 assert(next.stride>first.stride&&Math.abs(next.yaw-first.yaw)<.04);
 assert.equal(api.spireStepPose({...mob,x:5}).stride,next.stride);
 assert(!Object.hasOwn(mob,'stride'));
}
