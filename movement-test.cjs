// Run presentation and authority on separate clocks. Simulate stable, bursty
// and delayed delivery, with the same controls, map and class stats as live.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {world,classes}=require('./arena'),{siegePosition,solid}=require('./frontier');
const motion=new Function('classes','siegePosition',fs.readFileSync('movement.js','utf8')+';return siegeMotion')(classes,siegePosition);
const legacy=new Function('classes',fs.readFileSync('online.js','utf8')+';return {walkingSamples,sampleWalk,siegeJitter}')(classes);
const row={id:1,x:0,z:3,c:3,team:1,run:false,air:0,deaths:0};
const snap=p=>({players:[Object.freeze({...p})]});
const walk={x:1,z:0,jump:false,k:null,id:0,yaw:1};
const m=motion(row,0,2,true);
assert.deepEqual(m.send({...walk,jump:true},1),[1,1,0,1,null,0,1]);
const scene=snap(row),draw=(scene,t)=>m.draw(scene,t).players[0];
assert(draw(scene,16).x>0&&draw(scene,16).air>0);
assert.equal(scene.players[0].x,0);
const stalled=draw(scene,190).x;
assert.equal(draw(scene,800).x,stalled);
for(const patch of [{root:1},{frozen:1},{dead:1},{deaths:1,z:130}]){
 const p={...row,...patch},q=motion(row,0,2,true);
 q.send({...walk,jump:true},1);
 q.receive(p,65,[1,25]);
 const actor=q.draw(snap(p),100).players[0];
 assert.equal(actor.x,0);assert.equal(actor.z,p.z);assert.equal(actor.air,0)
}
const wall={...row,x:6.30};
const edge=motion(wall,0,2,true);
edge.send(walk,1);
for(let t=2;t<=150;t+=5)assert(!solid(edge.draw(snap(wall),t).players[0].x,wall.z,1));
const rejected=motion(row,0,2,true);
rejected.send({...walk,jump:true},1);rejected.receive(row,74,[1,31]);
assert.equal(rejected.draw(scene,85).players[0].air,0);
const slow=motion({...row,slow:1},0,2,true);
slow.send(walk,1);
assert(Math.abs(slow.draw(scene,101).players[0].x-6.9*.052)<1e-6);
const jump=motion(row,0,2,true);
jump.send({...walk,x:0,jump:true},1);
jump.receive({...row,air:.67},80,[1,42]);
assert(jump.draw(scene,92).players[0].air<.65);
const off=motion(row,0,1,false);
assert.deepEqual(off.send(walk,0),{seq:1,input:walk});
assert.equal(off.draw(scene,20),scene);
function run(hz,oneWay,c){
 const g=world('siege'),p=g.add('Motion',c);
 p.team=1;g.spawn(p);Object.assign(p,{x:0,z:4,peace:999});
 const snapshot=()=>({time:g.w.time,mode:'siege',players:[Object.freeze({...p,x:Math.round(p.x*100)/100,z:Math.round(p.z*100)/100})],events:[]});
 let scene=snapshot(),view,last,heldAt,delay=0,now=0,next=0,seq=0,held={},input,walkAt,airAt;
 const q=motion(scene.players[0],0,2,true),up=[],down=[],metrics=[0,1].map(()=>({walk:[],air:[],still:0,stuck:0}));
 const prev=[{},{}];
 for(;now<9800;now++){
  const phase=now%1600;
  if(now%120===0||phase===205||phase===805||phase===1405){
   input={...walk,x:phase<205||phase>=1405?0:phase<805?1:-1,jump:phase===205};
   if(phase===205){walkAt=airAt=now;for(const m of metrics){m.waitWalk=m.waitAir=true}}
   const [id]=q.send(input,now);
   up.push({due:now+oneWay,input,id})
  }
  while(up[0]?.due<=now){
   const a=up.shift();
   held={...a.input,jump:a.input.jump||held.jump,at:a.due,idNo:a.id}
  }
  if(now%25===0){
   if(now%75===0&&now){
    const lag=[0,4,2,42,0,4,1,0,0,1,62,0][(now/75)%12];
    down.push({due:now+oneWay+lag,scene:snapshot(),ack:[seq,now-(heldAt||0)]})
   }
   g.tick(.025,{[p.id]:held});
   seq=held.idNo||0;heldAt=held.at
  }
  while(down[0]?.due<=now){
   const msg=down.shift(),old=scene;scene=msg.scene;
   q.receive(scene.players[0],now,msg.ack);
   delay=legacy.siegeJitter(delay,now,last,75);last=now;
   view=legacy.walkingSamples(old,scene,now,view&&legacy.sampleWalk(view,now));
   if(view){view.ease=true;view.duration=82+Math.round(delay)}
  }
  if(now<next)continue;
  next+=1000/hz;
  const old=(view&&legacy.sampleWalk(view,now))||scene;
  const modern=q.draw(scene,now);
  for(let i=0;i<2;i++){
   const a=(i?modern:old).players[0],b=prev[i],r=metrics[i];
   if(r.waitWalk&&a.run&&Math.abs(a.x-b.x)>.01){r.walk.push(now-walkAt);r.waitWalk=false}
   if(r.waitAir&&a.air){r.air.push(now-airAt);r.waitAir=false}
   if(a.air&&a.air===b.air)r.still++;
   if(a.run&&b.run&&Math.abs(a.x-b.x)<.01)r.stuck++;
   assert(Math.abs(a.x)<6.4);
   prev[i]={...a}
  }
 }
 const [before,after]=metrics;
 assert.equal(after.walk.length,6);assert.equal(after.air.length,6);
 assert(Math.max(...after.air)<=Math.ceil(1000/hz)+1);
 assert(Math.max(...after.walk)<=Math.ceil(1000/hz)+1);
 assert(after.still<=before.still&&after.stuck<=before.stuck,JSON.stringify(metrics));
 if(c===3)console.log(hz,oneWay*2,metrics.map(r=>[Math.max(...r.walk),Math.max(...r.air),r.still,r.stuck]))
}
for(const hz of [30,60])for(const lag of [20,55,90])for(let c=0;c<4;c++)run(hz,lag,c);
console.log('OK replay, jump, wall, control, death, respawn, stale connection and authoritative state isolation')
