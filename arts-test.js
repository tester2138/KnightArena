const assert=require('node:assert/strict');
const {world,contactDelay,damage,chainWindow}=require('./arena');
function duel(c){
 const g=world();g.w.players.length=0;
 const p=g.add('A',c),q=g.add('B',0);q.x=2;p.peace=q.peace=0;
 const step=t=>g.tick(t,{});
 function land(k){
  const count=g.w.seq;
  g.cast(p,k,q.id);assert.equal(g.w.seq,count+1);
  const start=g.w.events.at(-1);
  assert(start.windup);
  step(contactDelay(c,k));
  const end=g.w.events.at(-1);
  assert.equal(start.castId,end.castId);assert(!end.windup);
  step(.27);
  return end
 }
 return {g,p,q,step,land}
}
for(let c=0;c<4;c++){
 for(let finisher of [4,6]){
  const {p,q,land}=duel(c);
  land(0);assert.equal(p.chain,1);
  land(1);assert(p.primed);
  q.hp=650;p.hp=500;
  const e=land(finisher);
  assert(e.boost);assert.equal(e.hits.length,1);
  const [,d,crit]=e.hits[0];
  assert.equal(d,Math.round((damage[c][finisher]+[32,78,22,24][c])*(crit?1.48:1)));
  assert.equal(q.hp,Math.max(0,650-d));
  assert(!p.primed&&!p.chain);if(!c)assert(p.shield>0);
  if(c===3)assert.equal(p.hp,565)
 }
 const {land,p,step}=duel(c);
 land(0);step(.41);land(0);assert(!p.primed);
 land(2);assert(p.primed);
 step(chainWindow);assert(!p.primed);assert(!land(4).boost)
}
{
 const {g,p,q,step}=duel(0);
 g.cast(p,0,q.id);q.x=7;step(.15);
 assert.equal(q.hp,1550);assert.equal(p.chain,0)
}
{
 const {g,p,q,step}=duel(3);
 g.cast(p,6,q.id);q.x=14;step(.43);
 assert.equal(q.hp,1550)
}
{
 const {g,p,q,step}=duel(1);
 g.cast(q,5);step(.45);g.cast(p,0,q.id);step(.098);
 const [,d,crit,blocked]=g.w.events.at(-1).hits[0];
 assert(blocked);assert.equal(d,Math.round(53*(crit?1.48:1)*.3))
}
{
 const {g,p,q,step,land}=duel(0);
 land(0);land(1);g.cast(p,6,q.id);
 const hp=q.hp;g.hit(q,p,9999,0);step(.36);
 assert.equal(q.hp,hp);assert(!p.primed);assert(g.w.events.at(-1).cancelled)
}
console.log('OK: four classes × two finishers, expiry, repeated keys, melee and area misses, shield timing, interruption');
