const assert=require('node:assert/strict'),{world}=require('./arena'),wire=require('./wire');
const g=world('siege',null,true),f=g.front;
g.w.players=g.w.players.filter(p=>p.kind===3);
const fighter=(team,x)=>Object.assign(g.add('F'+g.w.players.length,0),{team,x,z:0,peace:0});
const a=fighter(1,0),b=fighter(-1,0),center=g.w.contest[1],gate=f.gates[1];
const step=n=>{for(let i=0;i<n;i++)g.tick(.025,{})};
step(250);assert(center.clash);assert.equal(center.owner,0);
b.z=16;step(239);assert.equal(center.owner,0);step(1);assert.equal(center.owner,1);
const before=gate.hp;f.strike(a,gate,100);assert.equal(before-gate.hp,112);
fighter(1,-32);fighter(1,32);step(240);
f.strike(a,gate,100);assert.equal(before-gate.hp,248);
const restored=world('siege',f.snapshot(),true);assert(restored.w.contest.every(p=>p.owner===1));
a.z=16;b.z=0;step(240);assert.equal(center.owner,-1);
assert.equal(wire.unpack(JSON.parse(wire(g.w,0))).contest[1].owner,-1);
f.reset();assert(g.w.contest.every(p=>!p.owner&&!p.meter));
const arena=world();arena.w.players.length=0;
const hunter=arena.add('Hunter',2),champ=arena.add('Crown',3);champ.streak=3;
let award;arena.bind(hunter,'hunter');arena.onDeath(e=>award=e);arena.hit(hunter,champ,9999,1);assert.equal(hunter.score,5);assert.equal(award.rewards[0].amount,3);assert.equal(champ.streak,0);
console.log('Contested bridge, capture, +12/36%, restore, recapture, reset and bounty OK')
{
 const atlas=require('./wildlands'),match=world('siege',{bridges:[1,-1,1]}),{w}=match;
 w.players=w.players.filter(p=>p.kind===3);
 const points=w.contest;
 assert.deepEqual(points.map(p=>p.owner),[0,1,-1,1,0]);
 assert.equal(atlas.huntBonus(points,-1),9);
 assert.equal(atlas.huntBonus(points,1),6);
 const p=Object.assign(match.add('Watch',1),{team:1,peace:0,x:-146,z:0});
 for(let i=0;i<240;i++)match.tick(.025,{});
 assert.equal(points[0].owner,1);
 for(let i=0;i<5;i++){
  w.time=i*100;match.front.capture(.025);
  assert.equal(points.filter(b=>b.star).length,1);
  assert.equal(points.find(b=>b.star).x,[0,-146,32,146,-32][i]);
  if(i===1)assert.equal(atlas.huntBonus(points,1),15)
 }
 assert.equal(atlas.starAt(500),0);
 assert.deepEqual(world('siege',match.front.snapshot()).w.contest.map(b=>b.owner),[1,1,-1,1,0]);
 assert.equal(p.x,-146)
}
