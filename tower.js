// Encounter data is shared with the renderer, isolated preview and server.
const Spire=(()=>{
 const floors=[
  ['Cinder Watch','#ff9c50','#482b2b','#cd8354',18],
  ['Jade Mire','#89ff89','#153737','#60a988',32],
  ['Frost Choir','#80ebff','#193859','#94bcdf',56],
  ['Magma Court','#ff7630','#39252a','#a26b53',96],
  ['Veil of Dusk','#da9aff','#302046','#9660be',150],
  ['Blood Eyrie','#ff4056','#281829','#a43b51',224],
  ['Eclipse Throne','#ffea94','#48334b','#ebce85',330]
 ].map(([title,light,base,trim,goal],i)=>({title,light,base,trim,goal,kp:2**i,floor:i+1}));
 // Name, signature, articulated anatomy, attack geometry.
 const roster=[
  ['Orvath','Cinder Maul','mace',0],['Selkir','Rust Arrow','bow',1],['Varkesh','Coal Pounce','hound',2],['Neruva','Furnace Bloom','staff',3],['Draughal','Oath Splitter','axe',4],
  ['Kethra','Mandible Snap','beetle',4],['Ossuva','Brood Mist','spider',3],['Zirrax','Jade Lance','mantis',1],['Velkith','Hook Dive','scorpion',2],['Morghul','Shell Quake','scarab',5],
  ['Iskarn','Snowblind','wolf',2],['Vaelys','Icicle Fan','spine',6],['Rhyven','Cold Pike','spear',1],['Torgard','Glacier Bell','shield',5],['Eirvoss','Hail Crown','crown',3],
  ['Dromek','Lava Fist','fist',0],['Balthor','Basalt Rush','bull',2],['Kharum','Forge Wheel','hammer',5],['Skarvex','Geode Burst','crag',6],['Volgrin','Caldera','anvil',3],
  ['Nymera','Dust Spiral','moth',5],['Lythene','Mirror Swarm','swarm',6],['Orielith','Lost Lantern','lantern',3],['Vespara','Moon Harvest','scythe',4],['Maelora','Star Needle','seraph',1],
  ['Gharvek','Spire Crash','gargoyle',2],['Rezakar','Red Meridian','lancer',1],['Noxwyr','Ember Breath','drake',6],['Vyrkhan','Blood Tide','dragon',4],['Azrakar','Ash Eclipse','wyrm',5],
  ['Aurelith','Sun Glaive','sunblade',4],['Caelion','Orbital Lock','orrery',5],['Ilyrion','Dawn Spear','angel',1],['Thaeriel','Six Rays','throne',6],['Solvane','Black Sunrise','eclipse',3]
 ].map(([name,skill,rig,shape],i)=>{
  const rank=i%5,tier=Math.floor(i/5),level=floors[tier];
  return {id:101+i,name,skill,rig,shape,rank,...level,hp:(420+rank*46)*level.kp,power:47+9*tier+rank*6,
   span:[.93,1.12,1.04,1.61,1.25,1.44,1.38][shape]+rank*.035,reach:[3,14,8,12,5,5,10][shape]}
 });
 const get=id=>roster[id-101];
 // A completed floor stays open even when the player farms a lower floor.
 const unlocked=counts=>{
  const first=floors.findIndex((b,i)=>(counts?.[i]??0)<b.goal);
  return first<0?floors.length:first+1
 };
 return {floors,roster,get,unlocked,capacity:20,ready:(w,p)=>w.mode==='tower'&&!p.dead&&w.contest.floor<7&&w.contest.counts[p.id]>=floors[w.contest.floor-1].goal}
})();
if(typeof module!=='undefined')module.exports=Spire;

// A telegraph contains the actual server hit volumes: [x,z,outer,inner].
function spireLife(w,add,life,hit,event,floor){
 const book=typeof module==='undefined'?Spire:require('./tower');
 const data=book.floors[floor-1];
 if(!data)throw Error('Unknown tower floor');
 const {sin,cos,hypot,atan2}=Math;
 const state=w.contest={floor,counts:{}},homes=new Map();
 for(let i=0;i<15;i++){
  const a=i*2*Math.PI/15,r=[10,24,38][i%3],b=book.get(101+(floor-1)*5+i%5);
  const m=add(b.name,0,5);
  Object.assign(m,{x:r*sin(a),z:r*cos(a),beast:b.id,maxHP:b.hp,hp:b.hp,level:floor,peace:0,ready:1});
  homes.set(m,{x:m.x,z:m.z,b})
 }
 function prepare(m,t,b){
  const a=m.yaw,r=Math.hypot(t.x-m.x,t.z-m.z);
  const arc=(d,s,n)=>[-1,0,1].map(i=>[m.x+d*sin(a+i*s),m.z+d*cos(a+i*s),n,0]);
  const zones=[
   ()=>[[m.x,m.z,3,0]],
   ()=>Array.from({length:8},(_,i)=>[m.x+(1+2*i)*sin(a),m.z+(1+2*i)*cos(a),1.22,0]),
   ()=>[[t.x,t.z,2.35,0]],()=>[[t.x,t.z,3.5,0]],
   ()=>arc(3,.67,2.2),()=>[[m.x,m.z,6,1.7]],()=>arc(Math.max(3,r),.59,1.95)
  ][b.shape]();
  m.run=false;m.warning={zones,span:b.span,end:w.time+b.span}
 }
 function step(m,dt){
  const h=homes.get(m),b=h.b;
  m.hit=Math.max(0,m.hit-dt);
  if(m.dead){
   if((m.dead-=dt)<=0){
    life(m);Object.assign(m,{x:h.x,z:h.z,hp:b.hp,dead:0,ready:w.time+1.2,warning:null,threat:0})
   }
   return
  }
  const warn=m.warning;
  if(warn){
   if(w.time<warn.end)return;
   m.warning=null;m.ready=w.time+1.3+.13*(4-b.rank);
   if(b.shape===2)[m.x,m.z]=warn.zones[0];
   event({spireImpact:true,from:m.id,zones:warn.zones,beast:m.beast});
   for(const q of w.players){
    if(q.kind||q.dead||q.peace)continue;
    if(warn.zones.some(([x,z,r,inner])=>{const d=hypot(x-q.x,z-q.z);return d<=r&&d>=inner})){
     hit(m,q,Math.round(b.power*(q.shield?.3:1)),0)
    }
   }
   return
  }
  let target,distance=Infinity;
  for(const p of w.players){
   if(p.kind||p.dead||p.peace)continue;
   const d=hypot(m.x-p.x,m.z-p.z);
   if(d<distance&&d<=(p.id===m.threat?26:10+floor*.5)&&hypot(p.x-h.x,p.z-h.z)<25){target=p;distance=d}
  }
  const a=w.time*.44+m.id,goal=target||{x:h.x+2*sin(a),z:h.z+2*cos(a)};
  m.yaw=atan2(goal.x-m.x,goal.z-m.z);
  if(target&&distance<=b.reach&&w.time>=m.ready)return prepare(m,target,b);
  m.run=target?distance>b.reach*.8:hypot(m.x-goal.x,m.z-goal.z)>.24;
  if(m.run){
   const d=(target?3+floor*.19:1.3)*dt;
   m.x+=sin(m.yaw)*d;m.z+=cos(m.yaw)*d
  }
 }
 function slay(p,q){
  q.warning=null;q.run=false;q.dead=6;
  if(!p||p.kind||!w.players.includes(p))return false;
  state.counts[p.id]++;
  return data.kp
 }
 return {step,slay}
}
if(typeof module!=='undefined')module.exports.life=spireLife;
