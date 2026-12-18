const assert=require('node:assert/strict'),{world,contactDelay}=require('./arena'),{handle,tick}=require('./server');
for(let c=0;c<4;c++)for(let k=0;k<7;k++){
 const g=world();g.w.players.length=0;
 let p=g.add('A',c),q=g.add('B',1),b=g.add('C',2);
 p.peace=q.peace=b.peace=0;q.x=2;b.x=2.5;
 g.cast(p,k,q.id);assert(p.cd[k]>0);assert.equal(q.hp,1090);
 g.tick(contactDelay(c,k)-.001,{});assert.equal(q.hp,1090);g.tick(.001,{});let hp=q.hp;
 if(k===5)assert(p.shield>0);else if(k===3&&c<2)assert(p.x||p.z);else assert(hp<1090);
 if(k===6)assert(b.hp<1150);
 g.cast(p,k,q.id);assert.equal(hp,q.hp);
}
let g=world();g.w.players.length=0;let p=g.add('P',0),q=g.add('Q',2);
q.hp=1;p.peace=q.peace=0;g.cast(p,0,q.id);assert.equal(p.score,0);g.tick(contactDelay(0,0),{});assert.equal(p.score,3);assert(q.dead);
for(let i=0;i<130;i++)g.tick(.025,{});assert(!q.dead);
g.buy(p,6);assert.equal(p.skin,1);assert.equal(p.np,0);assert.equal(p.score,3);
const a=handle('/join',{name:'A',c:1}),b=handle('/join',{name:'B',c:3});
assert.notEqual(a.token,b.token);
const sync=(who,x,k)=>handle('/sync',{token:who.token,input:{x,z:0,yaw:0,id:b.id,k},seq:0});
let x=sync(a,1,5).players.find(v=>v.id===a.id).x;tick();let seen=sync(b,0).players.find(v=>v.id===a.id);assert(seen.x>x&&seen.shield>0);
for(let i=0;i<1800;i++)tick();
let arena=sync(a,0);assert(arena.players.every(p=>Number.isFinite(p.hp)&&Math.hypot(p.x,p.z)<49.01));assert(arena.players.some(p=>p.kills));
console.log('OK: 28 abilities, respawn, NP, shop, two sessions, movement, shield, 45s bot simulation');
