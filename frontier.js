// Blue defends +Z. Both gates and all hit tests use metres in world space.
const valley={width:82,length:150,gate:118,opening:5.4,hp:300000,bonus:500,intermission:45};
const laneAt=z=>32*Math.max(0,Math.min(1,(111-Math.abs(z))/52));
function protectedKeep(p){return p.kind!==3&&p.team&&p.z*p.team>valley.gate}
function siegePosition(p,oldX,oldZ){
 const {gate,opening,width,length}=valley;
 const side=p.team,home=side*oldZ;
 p.x=Math.max(-width,Math.min(width,p.x));
 p.z=side*Math.max(-gate+1,Math.min(length,side*p.z));
 // Sweep the segment so a dash cannot jump through the curtain wall.
 const dest=side*p.z;
 if((home>gate)!==(dest>gate)){
  const x=oldX+(p.x-oldX)*(gate-home)/(dest-home);
  if(Math.abs(x)>opening||Math.abs(p.x)>opening)p.z=side*(home>gate?gate+1:gate-1)
 }
 if(side*p.z>gate){
  p.x=Math.max(-27,Math.min(27,p.x));
  p.z=side*Math.min(140,side*p.z)
 }
 if(Math.abs(p.x)>opening&&side*p.z>=gate-1&&side*p.z<=gate+1)p.z=side*(home>gate?gate+1:gate-1)
}
function siegeWorld(w,add,spawn,cast,restore){
 const {hp,gate,bonus,intermission}=valley;
 const war=w.war={round:restore?.round||1,winner:restore?.winner||0,remaining:restore?.winner?intermission:0};
 const gates=[1,-1].map((team,i)=>{
  const p=add(team===1?'Azure':'Crimson',0,3);
  return Object.assign(p,{team,maxHP:hp,hp:restore?.health?.[i]??hp,peace:0,x:0,z:team*gate})
 });
 function deploy(p){
  p.x=(Math.random()-.5)*6;p.z=p.team*(127+Math.random()*6);p.yaw=p.team===1?Math.PI:0;
  p.advanced=false;p.run=false;p.hit=0
 }
 const names=['Sable','Eren','Selene','Khan','Asil','Lyn','Alp','Altair','Suna','Atlas','Talon','Dara','Bora','Idris','Ayla','Fenris','Mira','Vega','Ember','Flint'];
 for(let i=0;i<20;i++){
  const gear=Array.from({length:6},(_,j)=>(1+i%4)*6+j);
  const p=add(names[i],i%10%4,1,{gear,owned:gear});
  Object.assign(p,{team:i<10?1:-1,lane:[0,-1,1,0,0,1,-1,0,0,0][i%10],raider:i%10===7||i%10===8});
  deploy(p)
 }
 function strike(p,q,d){
  if(war.winner||q.team===p.team||q.hp<=0)return;
  q.hp=Math.max(0,q.hp-d);q.hit=.14;
  if(!q.hp){
   war.winner=p.team;war.remaining=intermission;
   for(const ally of w.players)if(!ally.kind&&ally.team===p.team){
    ally.np+=bonus;ally.wonRound=war.round
   }
  }
 }
 function reset(){
  w.events.length=0;
  war.winner=0;war.round++;war.remaining=0;
  for(const p of w.players){
   if(p.kind===3){p.hp=hp;p.hit=0}
   else spawn(p)
  }
 }
 function orders(p,dt){
  const home=p.z*p.team,inside=home>gate-3;
  if(home<12)p.advanced=true;
  let q,near=Infinity;
  if(!inside)for(const b of w.players){
   if(b.team===p.team||b.kind===3||b.dead||b.peace||protectedKeep(b))continue;
   const d=Math.hypot(b.x-p.x,b.z-p.z);
   if(d<near&&d<32){q=b;near=d}
  }
  const advance=p.advanced&&p.raider&&w.players.some(u=>!u.kind);
  const z=inside?p.team*(gate-5):advance?-p.team*gate:Math.sin(p.id*2+w.time*.22)*13;
  const x=inside?0:advance?0:p.lane*laneAt(p.z)*Math.min(1,Math.abs(p.z)/32)+Math.sin(p.id*17+w.time*.28)*6;
  if(!q&&advance&&home< -gate+25){
   q=gates[p.team===1?1:0];near=Math.hypot(q.x-p.x,q.z-p.z)
  }
  const dx=(q?q.x:x)-p.x,dz=(q?q.z:z)-p.z,dist=Math.hypot(dx,dz);
  p.yaw=Math.atan2(dx,dz);
  if(q&&!p.lock&&Math.random()<2.6*dt){
   const k=p.hp<410&&!p.cd[5]?5:!p.cd[6]&&near<7?6:!p.cd[3]&&near>4&&near<8?3:[0,1,2,4][Math.floor(Math.random()*4)];
   if(near<=(p.c<2? (k===3?8:3.6):23)||k===5)cast(p,k,q.id)
  }
  const walk=dist>(q?(p.c<2?2.1:13):1);
  return walk?[dx/dist,dz/dist]:[0,0]
 }
 return {deploy,strike,orders,reset,gates,snapshot:()=>({health:gates.map(g=>g.hp),round:war.round,winner:war.winner})}
}
if(typeof module!=='undefined')module.exports={valley,siegeWorld,siegePosition,protectedKeep};
