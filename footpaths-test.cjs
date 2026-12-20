'use strict';
const assert=require('node:assert/strict'),{world}=require('./arena'),A=require('./wildlands'),kp=require('./kp');
function walkers(...teams){
 const g=world('siege');
 g.w.players=g.w.players.filter(p=>p.kind!==1);
 const players=teams.map((team,i)=>{
  const p=g.add('Trail'+i,2);g.bind(p,p.name);p.team=team;g.spawn(p);return p
 });
 const events=[];g.onDeath(e=>events.push(e));
 return {g,players,events}
}
let metres=0;
function walk(g,p,x,z){
 let remaining=Math.hypot(x-p.x,z-p.z),n=Math.ceil(remaining/.19)+3;
 const frame={[p.id]:{x:0,z:0,yaw:0}},a=frame[p.id];
 while(remaining>.17){
  const X=p.x,Z=p.z;
  assert(n-->0,'Blocked at '+X+','+Z+' heading to '+x+','+z);
  a.x=(x-X)/remaining;a.z=(z-Z)/remaining;a.yaw=Math.atan2(a.x,a.z);
  g.tick(.025,frame);
  const d=Math.hypot(p.x-X,p.z-Z);assert(d<=.19001&&!p.dead);
  remaining=Math.hypot(x-p.x,z-p.z);metres+=d
 }
}
function fight(g,p,q){
 for(let tick=0;tick<600&&!q.dead;tick++){
  if(tick%14===0)g.cast(p,[0,1,2,4,6][tick/14%5],q.id);
  g.tick(.025,{})
 }
 assert(q.dead>0&&q.hp===0,'Must be targetable and take damage')
}
for(const t of [-1,1]){
 const {g,players:[p,ally],events}=walkers(t,t);
 g.onParty(()=>[p,ally]);
 walk(g,p,0,t*670);
 const wolf=g.w.players.find(a=>a.beast===11&&Math.abs(a.x)<30&&a.z*t>620);
 assert(wolf&&!wolf.peace&&!wolf.threat&&!p.dead);
 assert.equal(g.w.players.filter(a=>a.id===wolf.id).length,1);
 fight(g,p,wolf);
 assert.equal(events.length,1);
 const e=events[0];assert.equal(e.victim,'wild-11');
 assert.equal(e.rewards[0].amount,1);
 assert.equal(e.rewards[1].source,'party');
 const row={...e,...e.rewards[0]},account=kp.open({np:0,revision:0},{name:p.name,c:2});
 const saved=kp.rewards(account,[row]);
 assert.equal(saved.wallet,1);assert.equal(kp.rewards(saved,[row]),saved);
 assert.throws(()=>kp.rewards(account,[{...row,amount:2}]));
 walk(g,p,0,t*640);walk(g,p,t*166,t*640);
 const hog=g.w.players.find(a=>a.beast===13&&Math.hypot(a.x-p.x,a.z-p.z)<22);
 assert(hog);walk(g,ally,0,t*449);fight(g,p,hog);assert.equal(events.at(-1).rewards[0].amount,2);
 walk(g,p,t*338,t*640);assert(!g.w.players.includes(hog));
 walk(g,p,t*184,t*640);assert(g.w.players.includes(hog)&&hog.dead>0);
 for(let i=0;i<310;i++)g.tick(.025,{});
 assert(!hog.dead&&hog.hp===hog.maxHP&&!hog.peace);
 walk(g,p,0,t*640);walk(g,p,0,t*351);
 const spider=g.w.players.find(a=>a.beast===12&&Math.abs(a.x)<33&&a.z*t>320);
 assert(spider);fight(g,p,spider);assert.equal(events.at(-1).victim,'wild-12');
 walk(g,p,0,-t*640);assert.equal(p.deaths,0);assert(!g.w.war.winner)
}
console.log('Both sides: continuous bridge crossing, 3 wildlife hunts, party KP, sleep, cooldown and respawn OK');
const duel=walkers(1,-1),[blue,red]=duel.players;
walk(duel.g,blue,0,7);walk(duel.g,red,0,-7);fight(duel.g,blue,red);
assert.equal(duel.events[0].rewards[0].amount,3);assert(!duel.g.w.war.winner);
for(const team of [1,-1])for(let i=0;i<14;i++){
 const {g,players:[p]}=walkers(team);
 const {x,z}=g.w.war.lairs[i]||{x:(i%2?1:-1)*(A.halfX-1),z:(i>=12?1:-1)*(A.halfZ-1)};
 const flank=Math.sign(x||1)*224;
 walk(g,p,0,team*640);walk(g,p,flank,team*640);
 walk(g,p,flank,z);walk(g,p,x,z);
 assert(Math.hypot(x-p.x,z-p.z)<.2);
 assert.equal(p.deaths,0);assert(!g.w.war.winner)
}
console.log('World PvP, all 10 lairs and 4 corners from each fort without repositioning ·',Math.floor(metres),'m walked')

