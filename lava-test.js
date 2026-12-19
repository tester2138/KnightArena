const assert=require('node:assert/strict'),{world,classes}=require('./arena'),{onDeck,deckHeight,inLava,siegePosition,solid}=require('./frontier'),wire=require('./wire');
const step=(g,p,n,a={})=>{for(let i=0;i<n;i++)g.tick(.025,{[p.id]:a})};
for(const team of [1,-1])for(let c=0;c<4;c++){
 const g=world('siege'),hp=classes[c][2];
 g.w.players=g.w.players.filter(q=>q.kind===3);
 const p=g.add('pilot',c);p.team=team;g.spawn(p);
 Object.assign(p,{x:13,z:0,np:10,frozen:2,shield:3});
 step(g,p,40);assert(Math.abs(p.hp-hp*.8)<1e-6);
 step(g,p,160);assert.equal(p.hp,0);assert.equal(p.np,9);assert.equal(p.kills,0);assert.equal(p.deaths,1);
 step(g,p,125);assert(p.z*team>118);assert.equal(p.hp,hp);
 p.x=13;p.z=0;
 step(g,p,1,{jump:true});assert(p.air>0);assert.equal(p.hp,hp);
 const stream=wire.siegeStream(),prior=wire.unpack(JSON.parse(stream.encode(g.w,0,-1)));
 step(g,p,12);assert.equal(p.hp,hp);
 const copy=wire.applySiege(JSON.parse(stream.encode(g.w,g.w.seq,stream.version)),prior);
 assert.equal(copy.players.at(-1).air,.395);
 step(g,p,20);assert(!p.air&&p.hp<hp);
 p.root=1;step(g,p,1,{jump:true});assert.equal(p.air,0);
 for(const x of [-32,0,32]){
  p.x=x;p.z=team*13;p.hp=hp;p.root=0;
  step(g,p,170,{z:-team});assert.equal(p.hp,hp);assert(p.z*team<-11);
  assert(onDeck(x,0)&&!inLava(x,0)&&deckHeight(0)>1);
  for(const s of [-1,1]){
   const end={x:x+s*14,z:0,team};siegePosition(end,x,0);
   assert(Math.abs(end.x-x)<(x?4:7));assert(!solid(end.x,end.z,team))
  }
 }
 for(const [x,z,dx,dz] of [[20,110,0,19],[0,-110,0,-18],[0,21,13,0],[39,49,22,0],[-70,49,25,0],[0,138,0,8],[79,29,8,0]]){
  const end={x:x+dx,z:team*(z+dz),team};siegePosition(end,x,z*team);
  assert(!solid(end.x,end.z,team));assert(Math.hypot(end.x-x,end.z-z*team)<Math.hypot(dx,dz)-1)
 }
}
for(const mode of ['arena','duel']){
 const g=world(mode),p=g.add('A',1);g.add('B',0);
 g.spawn(p);step(g,p,1,{jump:true});assert(p.air>0)
}
console.log('Lava, death, jump, delta, both teams, all classes, three bridges, railings and obstacles passed')
