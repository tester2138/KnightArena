// Blue defends +Z. Both gates and all hit tests use metres in world space.
const worldLand=typeof module!=='undefined'?require('./wildlands'):typeof Wilds!=='undefined'?Wilds:{gate:758,halfX:2460,halfZ:2500};
const valley={width:82,length:150,gate:worldLand.gate,opening:5.4,hp:300000,bonus:0,intermission:45};
const laneAt=z=>32*Math.max(0,Math.min(1,(111-Math.abs(z))/52));
function protectedKeep(p){
 const beyond=p.z*p.team-(p.classic?118:valley.gate);
 return p.kind!==3&&p.team&&Math.abs(p.x)<28&&beyond>0&&beyond<24
}
const crossings=[-32,0,32];
function bridgeLane(x){return x<-16?-32:x>16?32:0}
function onDeck(x,z){const lane=bridgeLane(x);return Math.abs(z)<=11&&Math.abs(x-lane)<=(lane?4:7)}
function deckHeight(z){return Math.max(0,1-z*z/121)*1.55}
function floorY(p){return p.team&&typeof w!=='undefined'&&w?.war&&onDeck(p.x,p.z)?deckHeight(p.z):0}
function jumpY(p){const t=(p.air||0)/.72;return 5.6*t*(1-t)}
function inLava(x,z){return Math.abs(x)<=81&&Math.abs(z)<6.8+1.15*Math.sin(.22*x)&&!onDeck(x,z)}
// Obstacles expanded by the player's radius. Bucket by depth for the movement loop.
const barriers=Array.from({length:40},()=>[]);
function barrier(x,z,w,d=w){
 const rect=[x-w-.34,x+w+.34,z-d-.34,z+d+.34];
 for(let i=Math.floor((rect[2]+160)/8);i<=Math.floor((rect[3]+160)/8);i++)barriers[i]?.push(rect)
}
for(const t of [-1,1]){
 for(const center of crossings){
  const edge=center+t*(center?4:7);
  barrier(edge,0,.24,10.2);
  for(const side of [-1,1]){
   barrier(center+6.39*side,t*21,1.14);
   barrier(center+6.39*side,t*19,.64)
  }
 }
 for(const s of [-1,1]){
  barrier(s*45,t*118,39.6,1.92);
  for(let j=0;j<7;j++)barrier(s*(16+j*10),t*118,1.24,2.45);
  for(const [x,r] of [[10,4.1],[31,5.6],[62,5]])barrier(s*x,t*118,r*1.23);
  for(const f of [-1,1])barrier(s*5.72,t*118+f*3.5,.64);
  for(const z of [36,63,86])barrier(s*(z===86?9:7),t*z,.64);
  barrier(s*29,t*144,6.15)
 }
 barrier(51,t*49,4.8);barrier(-50,t*49,3.6);
 for(let j=0;j<11;j++){
  const a=j*2*Math.PI/11;
  barrier(-50+10*Math.cos(a),t*49+10*Math.sin(a),1.37)
 }
}
// Central bridge geometry stays at the origin. The keep's local collision
// coordinates are translated with the same offset as the masonry.
function solid(x,z,team,classic=false){
 if(Math.abs(x)>worldLand.halfX||Math.abs(z)>worldLand.halfZ)return true;
 if(Math.abs(x)>88)return false;
 const home=classic?118:valley.gate;
 const local=Math.abs(z)-home;
 if(Math.abs(x)<28&&local<24&&Math.abs(z)>home-2.35&&team*z<0)return true;
 if(Math.abs(x)<28&&local>22&&local<25)return true;
 if(Math.abs(x)>26&&Math.abs(x)<28&&local>0&&local<25)return true;
 if(!classic){
  if(Math.abs(z)>96&&local< -14)return false;
  if(local>=-14)z=Math.sign(z)*(118+local)
 }
 const row=barriers[Math.floor((z+160)/8)];
 if(!row)return false;
 for(let i=0;i<row.length;i++){
  const b=row[i];if(x>b[0]&&x<b[1]&&z>b[2]&&z<b[3])return true
 }
 return false
}
function siegePosition(p,oldX,oldZ){
 // Substeps are shorter than the thinnest obstacle, including on a dash.
 const n=Math.max(1,Math.ceil(Math.max(Math.abs(p.x-oldX),Math.abs(p.z-oldZ))/.24));
 const dx=(p.x-oldX)/n,dz=(p.z-oldZ)/n;
 p.x=oldX;p.z=oldZ;
 for(let i=0;i<n;i++){
  if(!solid(p.x+dx,p.z,p.team,p.classic))p.x+=dx;
  const gate=p.classic?118:valley.gate;
  const z=Math.abs(p.x)<28&&p.z*p.team>=2.35-gate&&p.z*p.team<=gate+22?
   Math.max(2.35-gate,Math.min(gate+22,p.team*(p.z+dz)))*p.team:p.z+dz;
  if(!solid(p.x,z,p.team,p.classic))p.z=z
 }
}
function siegeWorld(w,add,spawn,cast,restore,roster,classic=false){
 const {hp,bonus,intermission}=valley,gate=classic?118:valley.gate;
 const war=w.war={round:restore?.round||1,winner:restore?.winner||0,remaining:restore?.winner?intermission:0};
 if(!classic)Object.assign(war,{open:true,gate,winner:0,remaining:0});
 const gates=[1,-1].map((team,i)=>{
  const p=add(team===1?'Azure':'Crimson',0,3);
  return Object.assign(p,{team,maxHP:hp,hp:classic?restore?.health?.[i]??hp:hp,peace:classic?0:1,x:0,z:team*gate})
 });
 // Only the three holders persist. Capture attempts require a continuous presence.
 const points=w.contest=crossings.map((x,i)=>({x,owner:[1,-1].includes(restore?.bridges?.[i])?restore.bridges[i]:0,meter:0,clash:false}));
 const flags=[0,0,0];
 function capture(dt){
  flags.fill(0);
  for(const p of w.players){
   if(p.kind===3||p.dead||p.peace||p.air||!p.team||Math.abs(p.z)>5)continue;
   const index=p.x< -16?0:p.x>16?2:1;
   if(Math.abs(p.x-points[index].x)<(index===1?6.6:3.6))flags[index]|=p.team===1?1:2
  }
  for(let i=0;i<3;i++){
   const b=points[i],side=flags[i]===1?1:flags[i]===2?-1:0;
   b.clash=flags[i]===3;
   if(b.clash)continue;
   if(!side||b.owner===side){b.meter=0;continue}
   b.meter=side*(Math.max(0,b.meter*side)+dt);
   if(Math.abs(b.meter)>=6-1e-7){b.owner=side;b.meter=0}
  }
 }
 function deploy(p){
  p.x=(Math.random()-.5)*6;p.classic=classic;p.z=p.team*(gate+9+Math.random()*6);p.yaw=p.team===1?Math.PI:0;
  p.route=-1;p.advanced=false;p.run=false;p.hit=0
 }
 for(const [i,{name,c,gear}] of roster.entries()){
  const p=add(name,c,1,{gear,owned:gear});
  Object.assign(p,{team:i<10?1:-1,lane:[0,-1,1,0,0,1,-1,0,0,0][i%10],squad:i%10>=5&&!classic?i%5+1:0,raider:classic&&(i%10===7||i%10===8)});
  deploy(p)
 }
 function strike(p,q,d){
  if(!classic||war.winner||q.team===p.team||q.hp<=0)return;
  const held=points.filter(b=>b.owner===p.team).length;
  const dealt=Math.round(d*(1+held*.12));
  q.hp=Math.max(0,q.hp-dealt);q.hit=.14;
  if(!q.hp){
   war.winner=p.team;war.remaining=intermission;
   for(const ally of w.players)if(!ally.kind&&ally.team===p.team){
    ally.wonRound=war.round
   }
  }
  return dealt
 }
 function reset(){
  if(!classic)return;
  for(const b of points){b.owner=b.meter=0;b.clash=false}
  w.events.length=0;
  war.winner=0;war.round++;war.remaining=0;
  for(const p of w.players){
   if(p.kind===3){p.hp=hp;p.hit=0}
   else spawn(p)
  }
 }
 const patrols=new Map();
 function patrolRoute(team){
  if(!patrols.has(team)){
   // Patrols leave through their gate, head for different hunting trails
   // and meet on the west/east causeways rather than cutting through walls.
   const road=[[-570,640],[-640,335],[-640,-320],[-640,-640],[0,-640],[560,-640],[640,-330],[640,340],[640,640],[0,640]];
   const start=team===1?0:5;
   patrols.set(team,{road,stage:start,changed:w.time})
  }
  return patrols.get(team)
 }
 function orders(p,dt){
  const home=p.z*p.team,inside=home>gate-3&&home<gate+25&&Math.abs(p.x)<28;
  if(home<12)p.advanced=true;
  let q,near=Infinity;
  if(!inside)for(const b of w.players){
   if(b.team===p.team||b.kind>=3||b.dead||b.peace||protectedKeep(b))continue;
   const d=Math.hypot(b.x-p.x,b.z-p.z);
   if(d<near&&d<32){q=b;near=d}
  }
  const advance=p.advanced&&p.raider&&w.players.some(u=>!u.kind);
  let z=inside?p.team*(gate-5):advance?-p.team*gate:Math.sin(p.id*2+w.time*.22)*13;
  let x=inside?0:advance?0:p.lane*laneAt(p.z)*Math.min(1,Math.abs(p.z)/32)+Math.sin(p.id*17+w.time*.28)*6;
  if(p.squad&&!inside){
   const slot=p.squad-3,group=patrolRoute(p.team);
   if(p.route<0&&home<gate-105)p.route=0;
   if(p.route<0){x=0;z=p.team*640}
   else{
    const [u,v]=group.road[group.stage];
    // Regroup on the outer road after respawning before crossing either bank.
    const side=Math.sign(u)||p.team;
    const exit=Math.abs(p.x)<112&&p.z*v<0;
    x=(exit?side*152:u)+slot*2.2;z=(exit?Math.sign(p.z)*640:v)+slot*1.6;
    if(!q&&Math.hypot(u-p.x,v-p.z)<9&&w.time-group.changed>3){
     let count=0;
     for(const a of w.players)if(a.squad&&a.team===p.team&&!a.dead&&Math.hypot(u-a.x,v-a.z)<14)count++;
     if(count>=4||w.time-group.changed>28){
      group.stage=(group.stage+1)%group.road.length;group.changed=w.time
     }
    }
   }
  }
  if(!classic&&!q&&!p.squad&&!inside&&home>110){x=0;z=p.team*94}
  if(!q&&advance&&home< -gate+25){
   q=gates[p.team===1?1:0];near=Math.hypot(q.x-p.x,q.z-p.z)
  }
  let dx=(q?q.x:x)-p.x,dz=(q?q.z:z)-p.z;
  // Acquire a bridge before passing the arches. Stay in that lane until clear.
  if(Math.abs(p.z)<33&&Math.abs(p.x)<85){
   const lane=bridgeLane(p.x),edge=lane?2.75:4;
   if(Math.abs(p.z)>11&&Math.abs(p.x-lane)>edge){
    dx=lane-p.x;dz=Math.sign(p.z)*23-p.z
   }else{
    dx=Math.max(-edge,Math.min(edge,p.x+dx-lane))+lane-p.x;
    if(!q&&!advance)dz= -p.team*6-p.z
   }
  }
  const dist=Math.hypot(dx,dz);
  p.yaw=Math.atan2(dx,dz);
  if(q&&!p.lock&&Math.random()<2.6*dt){
   const k=p.hp<410&&!p.cd[5]?5:!p.cd[6]&&near<7?6:!p.cd[3]&&near>4&&near<8?3:[0,1,2,4][Math.floor(Math.random()*4)];
   if(near<=(p.c<2? (k===3?8:3.6):23)||k===5)cast(p,k,q.id)
  }
  const walk=dist>(q?(p.c<2?2.1:13):1);
  if(!walk)return [0,0];
  const vx=dx/dist,vz=dz/dist;
  if(solid(p.x+vx*.45,p.z+vz*.45,p.team)&&Math.abs(p.z)>11){
   const dir=inside?(p.x>0?-1:1):p.x>p.lane*laneAt(p.z)?-1:1;
   if(!solid(p.x+dir*.4,p.z,p.team))return [dir,0]
  }
  return [vx,vz]
 }
 return {deploy,strike,orders,reset,gates,capture,snapshot:()=>({bridges:points.map(b=>b.owner),health:gates.map(g=>g.hp),round:war.round,winner:war.winner})}
}
if(typeof module!=='undefined')module.exports={valley,inLava,onDeck,deckHeight,solid,siegeWorld,siegePosition,protectedKeep};
