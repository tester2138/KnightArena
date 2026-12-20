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
const {solid,siegePosition}=require('./frontier');
// Build a conservative grid independently of the patrol waypoints, then
// drive actual movement inputs into the server along the resulting routes.
for(const t of [-1,1]){
 const parent=new Map(),queue=[[146*t,164*t]],key=(x,z)=>x*512+z;
 parent.set(key(...queue[0]),null);
 for(const a of queue){
  for(const [dx,dz] of [[2,0],[-2,0],[0,2],[0,-2]]){
   const x=a[0]+dx,z=a[1]+dz,k=key(x,z);
   if(parent.has(k)||solid(x,z,t)||solid(x-dx/2,z-dz/2,t))continue;
   if([-.5,.5].some(u=>[-.5,.5].some(v=>solid(x+u,z+v,t)||solid(x-dx/2+u,z-dz/2+v,t))))continue;
   parent.set(k,a);queue.push([x,z])
  }
 }
 for(const goal of [...A.beasts,...A.overlooks,...A.grounds(),...[198,-198].flatMap(x=>[198,-198].map(z=>({x,z}))) ]){
  const {g,players:[p]}=walkers(t);
  const path=[];
  let a=[Math.round(goal.x/2)*2,Math.round(goal.z/2)*2];
  assert(parent.has(key(...a)),JSON.stringify(goal));
  while(a){path.push(a);a=parent.get(key(...a))}
  for(const [x,z] of path.reverse())walk(g,p,x,z);
  walk(g,p,goal.x,goal.z);assert.equal(p.deaths,0)
 }
 for(const {x,z} of A.beasts)for(const [u,v] of A.pillars(x,z))assert(solid(u,v,t));
 for(const [x,z] of A.woods)assert(solid(x,z,t));
 for(const [x,z] of A.lakes)assert(solid(x,z,t));
 for(const {x,z} of A.outposts)assert(solid(x,z,t));
 for(const x of A.bridges){
  const {g,players:[p]}=walkers(t);
  walk(g,p,t*146,120*t);walk(g,p,x,120*t);walk(g,p,x,-120*t);
  assert(!p.deaths);
  for(const s of [-1,1]){
   const end={x:x+15*s,z:0,team:t};siegePosition(end,x,0);
   assert(Math.abs(end.x-x)<(x?4:7)&&!solid(end.x,0,t))
  }
 }
 for(const [x,z,dx,dz] of [[18,17,0,-34],[90,112,0,-60],[146,164,50,0],[160,141,0,27],[146,164,0,30]]){
  const end={x:t*(x+dx),z:t*(z+dz),team:t};siegePosition(end,t*x,t*z);
  assert(Math.hypot(end.x-x*t,end.z-z*t)<Math.hypot(dx,dz)-1&&!solid(end.x,end.z,t))
 }
 const {g,players:[p,ally],events}=walkers(t,t);g.onParty(()=>[p,ally]);
 walk(g,p,146*t,120*t);walk(g,p,123*t,120*t);
 const wolf=g.w.players.find(a=>a.beast===11&&Math.hypot(a.x-p.x,a.z-p.z)<22);
 assert(wolf&&!wolf.peace&&!wolf.threat);fight(g,p,wolf);
 const e=events[0];assert.equal(e.victim,'wild-11');assert.equal(e.rewards[1].source,'party');
 const row={...e,...e.rewards[0]},account=kp.open({np:0,revision:0},{name:p.name,c:2});
 const saved=kp.rewards(account,[row]);assert.equal(saved.wallet,1);assert.equal(kp.rewards(saved,[row]),saved);
 assert.throws(()=>kp.rewards(account,[{...row,amount:2}]));
 walk(g,p,67*t,120*t);
 const spider=g.w.players.find(a=>a.beast===12&&Math.hypot(a.x-p.x,a.z-p.z)<22);
 assert(spider);fight(g,p,spider);
 walk(g,p,-76*t,120*t);walk(g,p,-76*t,110*t);
 const hog=g.w.players.find(a=>a.beast===13&&Math.hypot(a.x-p.x,a.z-p.z)<22);
 assert(hog);fight(g,p,hog);assert.equal(events.at(-1).rewards[0].amount,2);
 walk(g,p,-76*t,120*t);walk(g,p,103*t,120*t);assert(!g.w.players.includes(hog));
 walk(g,p,20*t,120*t);assert(g.w.players.includes(hog)&&hog.dead>0);
 for(let i=0;i<620;i++)g.tick(.025,{});
 assert(!hog.dead&&hog.hp===hog.maxHP&&!hog.peace)
}
const duel=walkers(1,-1),[blue,red]=duel.players;
for(const p of [blue,red]){
 walk(duel.g,p,146*p.team,120*p.team);walk(duel.g,p,0,120*p.team);walk(duel.g,p,0,7*p.team)
}
fight(duel.g,blue,red);assert.equal(duel.events[0].rewards[0].amount,3);assert(!duel.g.w.war.winner);
console.log('World PvP, all 10 lairs and 4 corners from each fort without repositioning ·',Math.floor(metres),'m walked')

