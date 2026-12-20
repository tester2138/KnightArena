const assert=require('node:assert/strict'),rooms=require('./rooms'),{world}=require('./arena');
const {protectedKeep,valley}=require('./frontier'),frame=require('./wire');
const step=(g,n=1,input={})=>{for(let i=0;i<n;i++)g.tick(.025,input)};
function player(g,team,c=0){
 const p=g.add('P'+g.w.players.length,c);
 p.team=team;g.spawn(p);assert(protectedKeep(p));p.peace=0;
 return p
}
function bots(){
 const game=world('siege'),army=game.w.players.filter(p=>p.kind===1);
 for(const t of [1,-1])assert.equal(army.filter(p=>p.team===t&&protectedKeep(p)).length,10);
 const groups=new Map();
 for(const p of army){
  if(!groups.has(p.squad))groups.set(p.squad,[]);
  groups.get(p.squad).push(p)
 }
 assert.equal(groups.size,4);
 for(const group of groups.values()){
  assert.equal(group.length,5);assert.equal(new Set(group.map(p=>p.team)).size,1);
  assert.equal(new Set(group.map(p=>p.slot)).size,5)
 }
 let detected=new Set();
 const seconds=Math.ceil(valley.gate/6.5)+45;
 for(let i=0;i<seconds*40;i++){
  step(game);
  for(const p of army)if(Math.abs(p.z)<32)detected.add(p.team)
 }
 assert.equal(detected.size,2);assert(army.some(q=>q.deaths));assert.equal(army.length,20);
 console.log('Both armies reached midfield. Kills after marching from the keeps',army.reduce((s,p)=>s+p.kills,0))
}
function combat(t){
 const g=world('siege',null,true);
 g.w.players=g.w.players.filter(p=>p.kind===3);
 const a=player(g,t,2),b=player(g,t),c=player(g,-t),d=player(g,-t);
 const home=g.front.gates.find(q=>q.team===t),gate=g.front.gates.find(q=>q.team!==t);
 a.x=b.x=c.x=d.x=0;a.z=0;b.z=c.z=3;
 g.cast(a,0,b.id);assert.equal(a.cd[0],0);
 g.cast(a,3,c.id);step(g,22);assert(c.root&&c.venom);assert(!b.root&&!b.venom);assert.equal(b.hp,1550);
 g.hit(a,b,2000,0);g.hit(a,d,2000,0);g.hit(a,home,9000,0);
 assert.equal(b.hp,1550);assert.equal(d.hp,1550);assert.equal(home.hp,valley.hp);
 b.x=9;b.z=t*121;b.yaw=t===1?Math.PI:0;g.cast(b,3,0);assert(protectedKeep(b));
 step(g,50,{[b.id]:{z:-t}});assert(protectedKeep(b));
 b.x=0;step(g,50,{[b.id]:{z:-t}});assert(!protectedKeep(b));
 b.x=0;b.z=-t*115;b.yaw=t===1?Math.PI:0;g.cast(b,3,0);assert.equal(b.z,-115.65*t);
 step(g,280,{[b.id]:{z:-t}});assert.equal(b.z,-115.65*t);
 b.x=4.95;const before=gate.hp;g.cast(b,0,gate.id);step(g,30);assert(gate.hp<before);
 const hp=gate.hp;
 step(g,450);assert.equal(gate.hp,hp);
 assert.equal(world('siege',g.front.snapshot(),true).front.gates.find(q=>q.team===-t).hp,hp);
 step(g,1);b.dead=2;const awards=[];g.onDeath(e=>awards.push(e));
 g.hit(a,gate,valley.hp,2);g.hit(a,gate,100,0);g.hit(c,home,valley.hp,2);
 const newcomer=player(g,t);step(g,2);
 assert.equal(gate.hp,0);assert.equal(g.w.war.winner,t);
 assert.deepEqual([a,b,c,d,newcomer].map(p=>p.wonRound||0),[1,1,0,0,0]);assert.deepEqual(awards,[]);
 const copy=frame.unpack(JSON.parse(frame(g.w,0)));
 assert.equal(copy.war.winner,t);assert.equal(copy.players.find(q=>q.id===b.id).wonRound,1);
 step(g,1810);assert.equal(g.w.war.round,2);assert.equal(gate.hp,valley.hp);
 assert(g.w.players.every(q=>q.kind||protectedKeep(q)));assert.deepEqual(awards,[])
}
async function shared(){
 const db=new Map();
 const store={classicFixture:true,load:async id=>db.get(id)||{revision:0},write:async(id,v)=>db.set(id,v)};
 const l=rooms(store);
 const join=(mode,i=0,r=l)=>r.join(mode,{name:'test'+i,c:i%4},{np:12},i%2?-1:1,i%5);
 const users=await Promise.all(Array.from({length:100},(_,i)=>join('siege',i)));
 const {r,p}=users[0];
 assert(users.every(a=>a.r===r));assert.equal(r.w.players.length,122);
 for(let i=0;i<40;i++)l.tick(.025,i%3===0);
 p.z=-116;r.game.hit(p,r.game.front.gates[1],200,1);await r.save();
 const reboot=await join('siege',0,rooms(store));
 assert.equal(reboot.r.game.front.gates[1].hp,299800);
 const awards=[];r.game.onDeath(e=>awards.push(e));
 r.game.hit(p,r.game.front.gates[1],300000,1);
 await r.save();
 const postWin=rooms(store);
 const comeback=await postWin.join('siege',{name:'test0',c:0},{np:12},-1);
 assert(!comeback.p.wonRound);assert.equal(comeback.r.w.war.winner,0);
 assert.equal(comeback.r.game.front.gates[1].hp,valley.hp);
 postWin.tick(.025,true);assert(!comeback.p.wonRound);
 assert.equal(users.filter(u=>u.p.wonRound===1).length,50);assert.equal(users.filter(u=>!u.p.wonRound).length,50);
 assert(r.w.players.filter(q=>q.kind===1).every(q=>!q.wonRound));
 const [a,b,c]=await Promise.all([join('duel'),join('duel',1),join('duel',2)]);
 assert(a.r===b.r&&a.r!==c.r&&a.r.size===2&&c.r.size===1);
 l.leave(a.r,a.p);assert.equal(b.r.size,1);
 const match=await join('duel',3);assert(match.r===b.r);assert.equal(match.p.team,-b.p.team);
 const v=await join('trial',4);l.tick(.025,true);assert.equal(v.r.w.trial.index,4);
 const ordinary=await join('arena');assert.equal(ordinary.r.w.players.filter(q=>q.kind===1).length,12);
 console.log('100 simulated players in one siege, 20 bots, 50 winners. Duel pairing, trial and shared arena isolated.')
}
bots();combat(1);combat(-1);shared().catch(e=>{console.error(e);process.exitCode=1})

function expedition(){
 const g=world('siege'),{w}=g,people=w.players.filter(p=>p.squad);
 const fights=new Set(),hunts=new Set(),rallied=new Set(),kills=new Set();
 let seq=0,retaliation=0;
 for(let i=0;i<40*230;i++){
  step(g);
  for(let j=w.events.length-1;j>=0&&w.events[j].n>seq;j--){
   const e=w.events[j],p=people.find(a=>a.id===e.from);
   if(e.quake&&e.hits.length)retaliation++;
   if(!p)continue;
   if(e.kill&&g.front.wild.hosts.some(b=>b.id===e.to))kills.add(e.to);
   if(!e.windup)for(const [id] of e.hits||[]){
    if(g.front.wild.hosts.some(b=>b.id===id))hunts.add(p.squad);
    if(people.some(q=>q.id===id&&q.team!==p.team))fights.add(p.squad)
   }
  }
  seq=w.seq;
  if(i%40===0)for(const p of people){
   assert(!require('./frontier').solid(p.x,p.z,p.team));
   if(Math.abs(p.z)<140&&people.filter(q=>q.squad===p.squad&&!q.dead&&Math.hypot(q.x-p.x,q.z-p.z)<10).length===5)rallied.add(p.squad)
  }
 }
 console.log('Patrols grouped / engaged in PvP / hunting / different bosses slain / counterattacks',rallied.size,fights.size,hunts.size,kills.size,retaliation);
 assert(rallied.size===4&&fights.size>=2&&hunts.size>=2&&kills.size>=2&&retaliation>0);
 assert(!w.war.winner);
 const empty=world('siege');empty.w.vacant=true;step(empty,1500);
 assert(empty.front.wild.hosts.every(p=>!p.dead&&p.hp===p.maxHP))
}
expedition()
