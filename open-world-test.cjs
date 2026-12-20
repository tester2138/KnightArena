'use strict';
const assert=require('node:assert/strict'),{world}=require('./arena'),rooms=require('./rooms');
const Atlas=require('./wildlands'),front=require('./frontier'),wire=require('./wire'),kp=require('./kp');
const step=(g,n,inputs={})=>{for(let i=0;i<n;i++)g.tick(.025,inputs)};
function enter(g,team=1,c=2){
 const p=g.add('Scout'+g.w.players.length,c);g.bind(p,p.name);p.team=team;g.spawn(p);return p
}
assert.equal(4*Atlas.halfX*Atlas.halfZ,984*1000*25);
assert.equal(front.valley.gate,758);
assert.equal(Atlas.grounds(Atlas.sites()).length,216);
for(const sign of [-1,1]){
 assert(front.solid((Atlas.halfX+.1)*sign,0,sign));
 assert(front.solid(0,(Atlas.halfZ+.1)*sign,sign));
 assert(!front.solid(2459*sign,2499*sign,sign))
}
// Isolated combat fixtures: only server-owned test data, no travel action.
function stageFight(g,p,id){
 const a=g.w.war.lairs[id-1];
 Object.assign(p,{x:a.x,z:a.z+28*p.team,yaw:p.team>0?Math.PI:0,run:false})
}
for(let i=0;i<100;i++){
 const sites=Atlas.sites();
 sites.forEach((p,k)=>{
  assert(Math.hypot(p.x,p.z)>130);
  for(const t of [-1,1])assert(!front.solid(p.x,p.z+28*t,t));
  assert(!sites.slice(k+1).some(q=>Math.hypot(p.x-q.x,p.z-q.z)<120))
 })
}
for(const team of [1,-1]){
 const g=world('siege',{winner:1,health:[0,1]}),p=enter(g,team);
 assert(g.w.war.open&&!g.w.war.winner&&front.protectedKeep(p));
 assert(!front.protectedKeep({team,x:400,z:400*team}));
 assert(!front.inLava(140,0));assert(front.inLava(18,0));
 for(const [x,z] of [[490,498],[-490,-492],[280,0],[-236,172]])assert(!front.solid(x,z,team));
 assert(!front.solid(493,0,team)&&!front.solid(0,501,team));
 const gate=g.front.gates.find(b=>b.team!==team);
 Object.assign(p,{x:0,z:-(front.valley.gate-3)*team,peace:0});
 g.hit(p,gate,9e8,1);g.front.strike(p,gate,9e8);
 assert.equal(gate.hp,front.valley.hp);assert(!g.w.war.winner);
 step(g,42,{[p.id]:{z:-team}});assert(Math.abs(p.z)<=front.valley.gate-2.35);
 assert.equal(g.front.wild.travel,undefined);
 g.spawn(p);
 const start=p.z;
 for(let i=0;i<920;i++){
  const prev=p.z;step(g,1,{[p.id]:{z:-team}});
  assert(Math.abs(p.z-prev)<.2)
 }
 assert(Math.abs(start-p.z)>168);
 assert(!front.protectedKeep(p));assert(!p.dead);assert(g.w.players.some(q=>q.kind===5))
}
const g=world('siege'),p=enter(g),ally=enter(g),remote=enter(g),foe=enter(g,-1);
g.w.players=g.w.players.filter(q=>q.kind!==1);
const {hosts}=g.front.wild,log=[];g.onDeath(e=>log.push(e));g.onParty(()=>[ally,remote,p,remote]);
assert.equal(hosts.length,10);
let account=kp.open({np:12,revision:0},{name:p.name,c:2});
for(const [i,q] of hosts.entries()){
 assert(!i||q.maxHP>hosts[i-1].maxHP&&Atlas.get(i+1).kp>Atlas.get(i).kp);
 g.spawn(p);stageFight(g,p,i+1);
 Object.assign(ally,{x:p.x+1,z:p.z,peace:0});
 Object.assign(foe,{x:p.x-1,z:p.z,peace:0});
 g.cast(p,0,q.id);step(g,11);assert(q.hp<q.maxHP);
 g.hit(p,ally,9999,0);assert(!ally.dead);
 g.hit(p,foe,10,0);assert(foe.hp<1150);
 g.hit(ally,q,10,0);
 const phases=Atlas.pattern(q,ally,1);assert.equal(phases.kind,4);assert(phases.zones.length);
 g.hit(p,q,q.hp,0);g.hit(p,q,10,0);
 assert(q.dead&&q.hp===0&&log.length===i+1);
 const event=log.at(-1),reward=event.rewards[0];
 assert.deepEqual(reward,{id:p.name,amount:Atlas.get(i+1).kp,reason:'hunt'});
 assert.equal(event.rewards.length,3);
 assert.deepEqual(event.rewards[2],{id:remote.name,amount:1,reason:'assist',source:'party'});
 assert.equal(event.rewards[1].amount,1);
 const row={...event,...reward},next=kp.rewards(account,[row]);
 assert.equal(next.wallet,account.wallet+reward.amount);
 assert.throws(()=>kp.rewards(account,[{...row,amount:reward.amount+1}]));
 assert.throws(()=>kp.rewards(account,[{...row,mode:'arena'}]));
 assert.equal(kp.rewards(next,[row]),next);account=next
}
assert.equal(account.combat.hunts,10);
const snapshot=g.front.snapshot(),boot=world('siege',snapshot);
assert.deepEqual(boot.w.war.lairs,g.w.war.lairs);
assert(boot.front.wild.hosts.every(q=>q.dead>0));
step(g,40*211);
assert(hosts.every(q=>!q.dead&&q.hp===q.maxHP));assert(!g.w.war.winner);
g.spawn(p);stageFight(g,p,2);const b=hosts[1];
p.peace=0;g.hit(p,b,b.hp*.6,0);step(g,82);assert(b.warning);
const {end,zones}=b.warning;const [x,z]=zones[0];Object.assign(p,{peace:0,x,z});step(g,Math.ceil((end-g.w.time)*40)+1);
assert(p.hp<1150&&!b.warning);assert(g.w.events.some(e=>e.quake));
g.spawn(p);step(g,40*11);assert.equal(b.hp,b.maxHP);
console.log('25x realm, 100 random layouts, invulnerable forts, walking, 10 hunts, party receipts, replay, rage, leash and respawns OK');
(async()=>{
 const store={load:async()=>({revision:0}),write:async()=>{}};
 const l=rooms(store),users=await Promise.all(Array.from({length:70},(_,i)=>l.join('siege',{name:'Traveler'+i,id:'acct'+i,c:i%4},{np:0},i%2?-1:1)));
 const {r}=users[0];assert(users.every(v=>v.r===r));assert.equal(r.size,70);assert.equal(r.w.players.length,102);
 for(const [i,{p}] of users.entries())stageFight(r.game,p,i%10+1);
 const stream=wire.siegeStream(),ms=[];let version=-1,seq=0,copy,casts=0,quakes=0;
 for(let tick=0;tick<2400;tick++){
  const begin=performance.now();
  for(const [i,{p}] of users.entries()){
   const boss=r.game.front.wild.hosts[i%10];
   if(front.protectedKeep(p)&&!p.dead)continue;
   const a=Math.atan2(boss.x-p.x,boss.z-p.z);
   const far=Math.hypot(boss.x-p.x,boss.z-p.z)>(p.c<2?2.1:15);
   r.inputs[p.id]={x:far?Math.sin(a):.35*Math.cos(a),z:far?Math.cos(a):-.35*Math.sin(a),yaw:a,k:tick%12?null:(tick/12+i)%7,id:boss.id,jump:!(tick%64)}
  }
  const send=tick%3===0;l.tick(.025,send);
  let packet;if(send)packet=stream.encode(r.w,seq,version,true);
  ms.push(performance.now()-begin);
  if(send){
   copy=wire.applySiege(JSON.parse(packet),copy);
   assert.deepEqual(copy,wire.unpack(JSON.parse(wire(r.w,seq))));
   version=stream.version;seq=r.w.seq;casts+=copy.events.filter(e=>e.windup).length;quakes+=copy.events.filter(e=>e.quake).length
  }
 }
 assert(casts>500&&quakes>20);assert.equal(r.w.war.winner,0);
 ms.sort((a,b)=>a-b);
 console.log('70 simultaneous simulated fighters · 60 game seconds · casts',casts,'boss attacks',quakes,'tick+encode p95 ms',ms[2280].toFixed(2),'p99',ms[2376].toFixed(2))
})().catch(e=>{console.error(e);process.exitCode=1})
