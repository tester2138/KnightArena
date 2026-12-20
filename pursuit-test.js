const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const {world,contactDelay}=require('./arena');
const read=f=>fs.readFileSync(f+'.js','utf8');
vm.runInNewContext(read('atlas')+'\n;'+read('arena')+'\n;'+read('pursuit')+`
let me={x:0,z:0},enemy={id:1,x:.01,z:-5},next={id:2,x:3,z:0},find=id=>[enemy,next].find(p=>p.id===id),drag=false,yaw=-Math.PI+.05,target=0;
function choose(){target=next.dead?0:2}
follow(1);track(.016);assert(Math.abs(yaw+Math.PI)<.05);
enemy.z=5;let start=yaw;track(.016);assert(Math.abs(yaw-start)<=.16001);
drag=true;start=yaw;track(.05);assert.equal(yaw,start);
drag=false;enemy.dead=1;track(.016);assert.equal(pursuit.id,2);
for(let i=0;i<60;i++)track(.016);
assert(Math.abs(Math.sin(yaw)-1)<.001);
next.dead=1;track(.016);assert.equal(pursuit.id,0);
`,{assert});
function field(c,setup=()=>{}){
 const g=world();g.w.players.length=0;
 const p=g.add('A',c),q=g.add('B',0);q.x=6;p.peace=q.peace=0;
 g.cast(p,3,0);assert.equal(p.cd[3],0);
 g.cast(p,3,q.id);assert.equal(p.cd[3],c===2?12:14);
 setup(q);g.tick(contactDelay(c,3),{});assert.equal(Math.hypot(p.x,p.z),0);
 return {g,p,q};
}
{
 const {g,p,q}=field(2),hp=q.hp;
 assert.equal(q.root,1.6);g.cast(q,3,p.id);assert.equal(q.cd[3],0);
 g.tick(.1,{[q.id]:{x:1}});assert.equal(q.x,6);
 const mage=g.add('M',3);g.cast(mage,3,q.id);g.tick(.55,{});
 assert(!q.frozen);const before=q.hp;assert(before<hp);
 for(let i=0;i<25;i++)g.tick(.1,{});
 assert.equal(q.hp,before-45);assert(!q.venom&&!q.root);
}
{
 const {g,p,q}=field(2);g.bind(p,'A');let award;g.onDeath(e=>award=e);q.hp=10;g.tick(1,{});assert.equal(award.rewards[0].amount,3);assert(q.dead);
}
{
 const {g,p,q}=field(3);assert.equal(q.frozen,1.1);
 g.cast(q,5,p.id);assert(!q.shield);
 g.tick(1.2,{});assert(!q.frozen&&q.slow);g.tick(1.5,{});assert(!q.slow);
}
for(const c of [2,3]){
 for(const setup of [q=>q.shield=2,q=>q.x+=5]){
  const {q}=field(c,setup);assert(!q.root&&!q.venom&&!q.frozen&&!q.slow);
 }
}
console.log('OK camera, lock transfer, cooldowns, shield, root, venom, KP, freeze and resistance')
