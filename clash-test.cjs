const assert=require('node:assert/strict'),rooms=require('./rooms'),wire=require('./wire'),{world}=require('./arena');
const arena=world();arena.w.players.length=0;
const [a,b,c]=[1,0,1].map((v,i)=>arena.add('p'+i,v));
a.peace=b.peace=c.peace=0;b.x=1;
arena.cast(a,0,b.id);arena.cast(c,0,b.id);arena.cast(b,5);
arena.tick(.1,{});
const [one,two]=arena.w.events.filter(e=>!e.windup);
assert.deepEqual(one.hits[0],[b.id,0,false,true,true]);assert(b.primed&&!a.primed&&!a.chain);
assert(two.hits[0][1]>0&&two.hits[0][3]&&!two.hits[0][4]);
arena.tick(.3,{});arena.cast(b,6,a.id);assert(arena.w.events.at(-1).boost);
async function series(){
 const awards=[];const l=rooms({},e=>awards.push(...e.rewards)),join=(name,mode='duel')=>l.join(mode,{name,id:name,c:0},{np:10});
 const city=await join('Spectator','city'),first=await join('A'),r=first.r,x=first.p;
 const stream=wire.siegeStream();
 const step=n=>{for(let i=0;i<n;i++)l.tick(.025,true)};
 step(3);
 const before=wire.unpack(JSON.parse(stream.encode(city.r.w,0,-1)));
 assert.equal(before.contest.waiting,'A');
 const y=(await join('B')).p;
 step(3);
 const after=wire.applySiege(JSON.parse(stream.encode(city.r.w,0,stream.version)),before);
 assert(!after.contest.waiting);
 r.inputs[x.id]={x:1,z:0,k:5};step(60);assert.equal(x.x,0);assert(!x.shield);
 step(1500);assert(r.w.contest.radius<17);
 for(const [i,[p,q]] of [[x,y],[y,x],[x,y]].entries()){
  assert.equal(r.w.contest.round,i+1);
  r.game.hit(p,q,9999,0);step(1);
  assert.equal(r.w.contest.point,p.id);
  if(i<2){step(220);assert(!q.dead&&q.hp===1550&&p.cd.every(t=>!t))}
 }
 assert.equal(r.w.contest.champion,'A');assert.deepEqual(awards.map(v=>[v.id,v.amount]),[['A',3],['B',3],['A',3]]);
 l.leave(r,x);assert.equal(city.r.w.contest.champion,'A');
 const next=await join('C');assert.notEqual(r,next.r);
 assert.equal(city.r.w.contest.waiting,'C');
 city.r.w.time+=301;step(2);assert(!city.r.w.contest.champion);
 assert.equal(city.r.w.contest.waiting,'C');
 console.log('Perfect guard, city signal, countdown, circle, 2–1, rewards, expiry and queue isolation OK')
}
series().catch(e=>{console.error(e);process.exitCode=1})
