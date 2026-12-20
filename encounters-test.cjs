'use strict';
const assert=require('node:assert/strict');
const {world,damage}=require('./arena'),Atlas=require('./wildlands');
function raid(n=5,id=10){
 const game=world('siege'),{w}=game;
 w.players=w.players.filter(q=>q.kind!==1);
 const boss=game.front.wild.hosts[id-1];
 const party=Array.from({length:n},(_,i)=>{
  const q=game.add('Hunter'+i,2);q.team=1;game.bind(q,q.name);game.spawn(q);
  Object.assign(q,{x:boss.x+i*.36,z:boss.z+12,peace:0});return q
 });
 const tick=(n=1)=>{while(n-->0)game.tick(.025,{})};
 const impact=()=>w.events.filter(e=>e.quake).at(-1);
 const begin=kind=>{
  const turn=Array.from({length:8},(_,i)=>i).find(i=>Atlas.pattern(boss,party[0],i,party).kind===kind);
  assert.notEqual(turn,undefined);
  boss.turn=turn;boss.cool=0;
  game.hit(party[0],boss,1,0);tick();assert.equal(boss.warning.kind,kind);
  return boss.warning
 };
 const resolve=()=>tick(Math.ceil((boss.warning.end-w.time)*40)+1);
 return {game,w,boss,party,tick,impact,begin,resolve}
}
for(const b of Atlas.beasts){
 const {boss,party,tick,game}=raid(5,b.id);
 const kinds=new Set();
 for(let i=0;i<8;i++){
  const a=Atlas.pattern(boss,party[0],i,party);
  kinds.add(a.kind);assert(a.zones.length>0&&a.span>1.1);
  assert.notEqual(Atlas.pattern(boss,party[0],i).kind,5);
  for(const [x,z,r,h] of a.zones)assert(Number.isFinite(x+z+r+h)&&r>h&&h>=0)
 }
 assert.equal(kinds.size,7);
 tick(90);assert(!boss.warning);assert(!boss.run);
 game.hit(party[0],boss,boss.hp*.79,0);boss.turn=1;boss.cool=0;
 tick();assert.equal(boss.warning.phase,2);
 tick(Math.ceil(boss.warning.span*40)+15);assert.equal(boss.warning.kind,7);
 assert(!game.w.war.winner)
}
for(const abandon of [true,false]){
 const {party,begin,resolve,impact}=raid(6);
 const [mark,guard,away,,,opponent]=party;
 opponent.team=-1;
 const a=begin(5);assert.equal(a.mark,mark.id);assert.equal(a.need,3);
 away.x+=8;guard.shield=5;
 if(abandon)mark.x+=8;
 resolve();
 const hits=impact().hits;
 assert.equal(hits.length,abandon?1:4);
 assert(!hits.some(([id])=>id===away.id||id===opponent.id));
 if(abandon)assert(mark.dead&&guard.hp===1150);
 else{
  assert(!mark.dead&&mark.hp<1150);
  const share=Math.round(460*1.39*3/4);
  assert.equal(1150-mark.hp,share);assert.equal(1150-guard.hp,Math.round(share*.3))
 }
}
for(const interrupt of [true,false]){
 const {game,party,boss,begin,resolve,impact,tick}=raid();
 const a=begin(6);assert.equal(Atlas.remaining(boss,a),a.poise);
 if(interrupt){
  for(const p of party)game.cast(p,6,boss.id);
  tick(19);assert(!boss.warning&&boss.lock>2&&impact().interrupted);
  assert(!impact().hits.length);
  const old=boss.hp;game.cast(party[0],0,boss.id);tick(12);
  assert(old-boss.hp>=Math.round(damage[2][0]*1.3));
  tick(120);assert.equal(boss.lock,0);
 }else{
  game.hit(party[0],boss,a.poise-1,0);assert.equal(Atlas.remaining(boss,a),1);
  party[4].z+=21;resolve();
  assert(!impact().interrupted&&impact().hits.length===4&&!boss.lock)
 }
}
{
 const {party,begin,impact,resolve}=raid(5,2);
 const a=begin(2);const original=JSON.stringify(a);
 party[3].x+=12;resolve();
 assert.equal(impact().hits.length,4);assert.equal(JSON.stringify(a),original);
 assert.equal(new Set(impact().hits.map(h=>h[0])).size,4)
}
console.log('10 unique rotations, solo fallback, 5-person rally, enemy exclusion, abandoned mark, shield, spread, interrupt, vulnerability, rage echoes OK');
// Finish a full last-tier encounter with only regular movement and skill inputs.
// Five archers aim for the nearest safe patch and meet up for the shared hit.
{
 const {game,w,boss,party}=raid();
 let breaks=0,shared=0,seq=0;
 const phases=new Set(),toward=new Map();
 const castKeys=[6,2,1,4,0,3];
 function safePoint(q,a){
  if(a.kind===5)return {x:a.zones[0][0],z:a.zones[0][1]};
  if(a.kind===6||!Atlas.danger(q,a))return q;
  for(let r=1;r<=16;r++)for(let i=0;i<24;i++){
   const x=q.x+r*Math.sin(i*Math.PI/12),z=q.z+r*Math.cos(i*Math.PI/12);
   if(Math.hypot(boss.x-x,boss.z-z)<24&&!Atlas.danger({x,z},a))return {x,z}
  }
  return q
 }
 let last;
 while(!boss.dead&&w.time<160){
  const a=boss.warning,inputs={};
  if(a&&a!==last){
   phases.add(a.phase);
   for(const p of party)toward.set(p,safePoint(p,a))
  }
  last=a;
  for(const p of party){
   const goal=a?toward.get(p):p;
   const guard=a&&a.end-w.time<.56&&Atlas.danger(p,a)&&!p.cd[5]&&a.kind!==6;
   const k=guard?5:castKeys.find(i=>!p.cd[i]);
   inputs[p.id]={x:goal.x-p.x,z:goal.z-p.z,k,id:boss.id,yaw:Math.atan2(boss.x-p.x,boss.z-p.z)}
  }
  game.tick(.025,inputs);
  for(const e of w.events)if(e.n>seq&&e.quake){
   if(e.interrupted)breaks++;
   if(e.kind===5&&e.hits.length>1)shared++
  }
  seq=w.seq
 }
 console.log('Full Noxar encounter, five archers',w.time.toFixed(1),'s, interrupts',breaks,'rallies',shared,'deaths',party.map(p=>p.deaths));
 assert.equal(phases.size,3);assert(breaks&&shared);
 assert(boss.dead&&boss.hp===0&&!w.war.winner)
}
