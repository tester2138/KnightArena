// Blue defends +Z. Both gates and all hit tests use metres in world space.
const worldLand=typeof module!=='undefined'?require('./wildlands'):typeof Wilds!=='undefined'?Wilds:{gate:152,keepX:146,halfX:200,halfZ:200};
const valley={width:82,length:150,gate:worldLand.gate,opening:5.4,hp:300000,bonus:0,intermission:45};
const laneAt=z=>32*Math.max(0,Math.min(1,(111-Math.abs(z))/52));
function protectedKeep(p){
 const beyond=p.z*p.team-(p.classic?118:valley.gate);
 return p.kind!==3&&p.team&&Math.abs(p.x-(p.classic?0:p.team*worldLand.keepX))<28&&beyond>0&&beyond<24
}
const crossings=[-32,0,32];
function bridgeLane(x){return Math.abs(x)>89?Math.sign(x)*146:x<-16?-32:x>16?32:0}
function onDeck(x,z){const lane=bridgeLane(x);return Math.abs(z)<=11&&Math.abs(x-lane)<=(lane?4:7)}
function deckHeight(z){return Math.max(0,1-z*z/121)*1.55}
function floorY(p){return (p.team||p.kind===5)&&typeof w!=='undefined'&&w?.war?(onDeck(p.x,p.z)?deckHeight(p.z):w.war.open?worldLand.rise(p.x,p.z):0):0}
function jumpY(p){const t=(p.air||0)/.72;return 5.6*t*(1-t)}
function inLava(x,z,classic=false){return classic&& Math.abs(x)<=81&&Math.abs(z)<6.8+1.15*Math.sin(.22*x)&&!onDeck(x,z)}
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
const cells=new Map();
function obstacle(x,z,a,b=a,round=false,top=32){
 const u=a+.38,v=b+.38;
 for(let i=Math.floor((x-u)/8);i<=Math.floor((x+u)/8);i++)
 for(let j=Math.floor((z-v)/8);j<=Math.floor((z+v)/8);j++){
  const k=i*128+j;if(!cells.has(k))cells.set(k,[]);
  cells.get(k).push([x,z,u,v,round,top])
 }
}
if(worldLand.bridges){
 for(const t of [-1,1]){
  const X=t*worldLand.keepX,Z=t*valley.gate;
  for(const s of [-1,1]){
   obstacle(X+s*19,Z,13.65,2.5);obstacle(X+s*30,Z+t*13,1.42,13);
   for(const [x,z,r] of [[10,0,5.05],[31,0,6.9],[29,26,6.15],[15,31,6.15]])obstacle(X+s*x,Z+t*z,r,r,true);
   for(const side of [-1,1])obstacle(X+s*5.72,Z+side*3.5,.64);
   for(const x of worldLand.bridges){
    obstacle(x+s*(x?4:7),0,.28,10.28,false,3.05);
    obstacle(x+s*(x?3.36:6.29),0,.11,.11,false,6.8);
    obstacle(x+s*6.39,t*21,1.14);obstacle(x+s*6.39,t*19,.64)
   }
  }
  obstacle(X,Z+26*t,30,2);obstacle(X,Z+36*t,8.62,8.62,true);
  obstacle(51,t*49,5,5,true);obstacle(-50,t*49,3.6);
  for(let j=0;j<11;j++)obstacle(-50+10*Math.cos(j*2*Math.PI/11),t*49+10*Math.sin(j*2*Math.PI/11),1.37)
 }
 for(const {x,z} of worldLand.overlooks)for(const t of [-1,1])obstacle(x+t*2.5,z-t*2.5,.58,.58,true,6.8);
 for(const p of worldLand.outposts)obstacle(p.x,p.z,3,3,true);
 for(const [x,z,h] of worldLand.woods)obstacle(x,z,h*.055,h*.055,true,h);
 for(const p of worldLand.beasts)for(const [x,z] of worldLand.pillars(p.x,p.z))obstacle(x,z,1.4,1.4,true)
}
// Sweep the camera boom against nearby geometry, leaving a near-plane margin.
function cameraClearance(x,z,dx,dz,reach,height,slope,team){
 const steps=Math.ceil(reach/.12);
 for(let i=1;i<=steps;i++){
  const d=reach*i/steps,u=x+dx*d,v=z+dz*d,y=height+slope*d;
  const side=Math.sign(v);
  if(y<worldLand.rise(u,v)+.32||
    Math.abs(u-side*worldLand.keepX)<6&&Math.abs(Math.abs(v)-valley.gate)<2.5&&(team!==side||y>6.25))return reach*(i-1)/steps;
  const row=cells.get(Math.floor(u/8)*128+Math.floor(v/8));
  if(row)for(const [cx,cz,a,b,circle,top] of row){
   if(y>top+.2+worldLand.rise(cx,cz))continue;
   if(circle?(u-cx)**2+(v-cz)**2<(a-.14)**2:Math.abs(u-cx)<a-.14&&Math.abs(v-cz)<b-.14)return reach*(i-1)/steps
  }
 }
 return reach
}
function solid(x,z,team,classic=false){
 if(!classic&&worldLand.bridges){
  if(Math.abs(x)>worldLand.halfX||Math.abs(z)>worldLand.halfZ||worldLand.water(x,z)&&!onDeck(x,z))return true;
  if(team&&Math.abs(x+team*worldLand.keepX)<28&&-team*z>valley.gate-2.35&&-team*z<valley.gate+26)return true;
  const row=cells.get(Math.floor(x/8)*128+Math.floor(z/8));
  if(row)for(const [u,v,a,b,round] of row)if(round?(x-u)**2+(z-v)**2<a*a:Math.abs(x-u)<a&&Math.abs(z-v)<b)return true;
  return false
 }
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
  const z=p.classic&&Math.abs(p.x)<28&&p.z*p.team>=2.35-gate&&p.z*p.team<=gate+22?
   Math.max(2.35-gate,Math.min(gate+22,p.team*(p.z+dz)))*p.team:p.z+dz;
  if(!solid(p.x,z,p.team,p.classic))p.z=z
 }
}
// Shared two-metre flow fields. Members can rejoin from the keep without
// teleporting or re-planning a route for every fighter on every server tick.
function fieldGuide(){
 const size=201,count=size*size,edges=new Uint8Array(count),queue=new Int32Array(count);
 const key=(x,z)=>Math.round(x/2)+100+(Math.round(z/2)+100)*size;
 const X=i=>2*(i%size-100),Z=i=>2*(Math.floor(i/size)-100);
 const dirs=[1,-1,size,-size],fields=new Map();
 // Exclude both courtyards. The gate exit is handled separately.
 const free=(x,z)=>!solid(x,z,0)&&!(Math.abs(z)>148&&Math.abs(z)<182&&Math.abs(x-Math.sign(z)*146)<32);
 for(let i=0;i<count;i++){
  const x=X(i),z=Z(i);
  if(!free(x,z))continue;
  for(const k of [0,2]){
   const j=i-dirs[k];
   if(j<0||(!k&&x===-200)||!free(X(j),Z(j)))continue;
   let pass=true;
   for(let h=.25;h<2;h+=.25)if(!free(k?x:x-h,k?z-h:z)){pass=false;break}
   if(!pass)continue;
   edges[i]|=2<<k;edges[j]|=1<<k
  }
 }
 function field(goal){
  const end=key(goal.x,goal.z);
  if(fields.has(end))return fields.get(end);
  const next=new Int32Array(count).fill(-1),cost=new Uint16Array(count);
  let head=0,n=1;queue[0]=next[end]=end;
  while(head<n){
   const i=queue[head++];
   for(let k=0;k<4;k++)if(edges[i]&(1<<k)){
    const j=i+dirs[k];
    if(next[j]===-1){next[j]=i;cost[j]=cost[i]+1;queue[n++]=j}
   }
  }
  const flow={next,cost};fields.set(end,flow);return flow
 }
 function clear(p,x,z){
  const a=x-p.x,b=z-p.z,n=Math.ceil(Math.hypot(a,b)*2.5);
  for(let i=1;i<=n;i++)if(solid(p.x+a*i/n,p.z+b*i/n,p.team))return false;
  return true
 }
 function aim(p,goal){
  const {next,cost}=field(goal),start=key(p.x,p.z);
  let i=start;
  if(next[i]<0||!clear(p,X(i),Z(i))||next[i]!==i&&!clear(p,X(next[i]),Z(next[i]))){
   let best=Infinity;
   for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
    const j=start+a+b*size,d=Math.hypot(X(j)-p.x,Z(j)-p.z);
    const score=cost[j]*2+d*.62;
    if(next[j]>=0&&score<best&&clear(p,X(j),Z(j))){i=j;best=score}
   }
  }
  for(let k=0;k<6&&next[i]>=0&&next[i]!==i;k++){
   const j=next[i];if(!clear(p,X(j),Z(j)))break;i=j
  }
  return {x:X(i),z:Z(i)}
 }
 return {aim,clear}
}
let atlasGuide;
function worldPatrols(w,cast){
 const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const targets=new WeakMap();
 const bands=Array.from({length:4},(_,i)=>{
  const t=i<2?1:-1;
  const point=(x,z)=>({x:x*t,z:z*t});
  const hunt=id=>({...worldLand.beasts[id-1],hunt:id});
  const forest=hunt(t===1?1:2),ridge=hunt(t===1?3:4),temple=hunt(t===1?6:5);
  const center=[point(0,28),point(0,0),point(0,-36)];
  const flank=[point(146,26),point(146,-28),point(32,-30),point(0,0),point(32,32)];
  const route=i%2?[forest,...flank,ridge,...center,temple]:[...center,ridge,...flank,forest,point(-32,0),point(-32,-38)];
  return {route,index:0,until:0,wait:0,plan:0,enemy:null,boss:null}
 });
 function advance(b){
  b.index=(b.index+1)%b.route.length;b.chosen=null;b.wait=b.until=0;b.boss=b.enemy=null
 }
 function plan(b,p){
  b.plan=w.time+.28;
  const stop=b.route[b.index];
  // Commit to a crossing for the entire leg, even if the star moves en route.
  if(!stop.x&&!stop.z&&!b.chosen)b.chosen={x:worldLand.starAt(w.time),z:0};
  const goal=b.chosen||stop,alive=w.players.filter(q=>q.squad===p.squad&&!q.dead);
  alive.sort((a,c)=>range(a,goal)-range(c,goal));
  const lead=alive[0],near=alive.filter(q=>range(q,goal)<9).length;
  if(!lead)return;
  if(!alive.includes(b.captain)||range(b.captain,goal)>range(lead,goal)+16)b.captain=lead;
  if(near&&!b.wait)b.wait=w.time+(b.chosen?12:near<3?10:5);
  b.regroup=alive.filter(q=>range(b.captain,q)<16).length<4;
  const rendezvous=!!b.chosen;
  const ready=(!rendezvous&&near>=4)||(b.wait&&w.time>b.wait);
  if(goal.hunt?(b.until&&w.time>b.until):ready){advance(b);return}
  b.boss=null;
  if(goal.hunt){
   const boss=w.players.find(q=>q.kind===4&&q.beast===goal.hunt);
   if(!boss||boss.dead||w.vacant||!b.until&&boss.threat&&w.players.some(q=>!q.kind&&q.id===boss.threat)){advance(b);return}
   if(range(lead,boss)<23){
    if(!b.until)b.until=w.time+40;
    b.boss=boss
   }
  }
  b.enemy=null;
  let best=24;
  for(const q of w.players){
   if(q.kind>=2||q.dead||q.peace||q.team===p.team||protectedKeep(q))continue;
   const d=range(lead,q);
   if(d<best&&atlasGuide.clear(lead,q.x,q.z)){best=d;b.enemy=q}
  }
 }
 return function patrol(p,dt){
  atlasGuide??=fieldGuide();
  const b=bands[p.squad-1],t=p.team;
  if(w.time>=b.plan)plan(b,p);
  const goal=b.chosen||b.route[b.index],exit=p.exiting&&p.z*t>142;
  let dest,foe;
  if(exit)dest={x:t*146+(p.slot-2)*.94,z:t*141};
  else{
   if(w.time>=(p.think||0)||p.mark!==goal){
    p.exiting=false;p.mark=goal;p.think=w.time+.16;
    const c=b.captain;
    p.stepTo=atlasGuide.aim(p,goal);
    p.pace=1;
    if(c===p)p.pace=b.regroup ? .68 : .86;
    else if(c&&!c.dead&&!c.exiting&&range(p,c)<26&&atlasGuide.clear(p,c.x,c.z)){
     const lane=(p.slot-c.slot+5)%5,side=(lane%2?1:-1)*(lane>2?2.7:1.35);
     const back=lane>2?4.6:2.25;
     const x=c.x-Math.sin(c.yaw)*back+Math.cos(c.yaw)*side;
     const z=c.z-Math.cos(c.yaw)*back-Math.sin(c.yaw)*side;
     p.stepTo=atlasGuide.clear(p,x,z)?{x,z}:{x:c.x,z:c.z}
    }
    targets.delete(p);
    let best=22;
    for(const q of w.players){
     if(q.kind>=2||q.dead||q.peace||q.team===t||protectedKeep(q))continue;
     const d=range(p,q),score=d-(q===b.enemy?5:0)-(p.threatTime&&p.threat===q.id?6:0);
     if(score<best&&d<26&&atlasGuide.clear(p,q.x,q.z)){best=score;targets.set(p,q)}
    }
    if(!targets.has(p)&&b.boss&&range(p,b.boss)<25&&atlasGuide.clear(p,b.boss.x,b.boss.z))targets.set(p,b.boss)
   }
   foe=targets.get(p);
   if(foe&&(foe.dead||foe.peace||!w.players.includes(foe)||protectedKeep(foe)))foe=null;
   dest=p.stepTo
  }
  if(foe){
   const d=range(p,foe),melee=p.c<2,alarm=foe.warning;
   p.yaw=Math.atan2(foe.x-p.x,foe.z-p.z);
   const guard=alarm&&alarm.end-w.time<.68&&worldLand.danger(p,alarm)&&alarm.kind!==6;
   if(!p.lock){
    if(!p.cd[5]&&(guard||p.hp<420))cast(p,5,p.id);
    else if(Math.random()<dt*2.65){
     const k=melee&&d>4&&d<8&&!p.cd[3]?3:!p.cd[6]&&d<(melee?7:22)?6:[0,1,2,4,3][Math.floor(Math.random()*5)];
     if(d<=(melee?(k===3?8:3.55):23))cast(p,k,foe.id)
    }
   }
   const gap=melee?2.05:12+p.slot*.94;
   const angle=p.yaw+(p.slot-2)*(melee?.45:.17);
   dest={x:foe.x-Math.sin(angle)*gap,z:foe.z-Math.cos(angle)*gap};
   if(alarm?.kind===5&&alarm.team===t)dest={x:alarm.zones[0][0],z:alarm.zones[0][1]};
   else if(!atlasGuide.clear(p,dest.x,dest.z))dest=d>gap+1?foe:p
  }else if(!exit&&range(p,goal)<3.6)return [0,0];
  const dx=dest.x-p.x,dz=dest.z-p.z,d=Math.hypot(dx,dz);
  if(d<(foe ? .42 : .06))return [0,0];
  if(!foe)p.yaw=Math.atan2(dx,dz);
  const pace=exit||foe?1:Math.min(p.pace,Math.max(.26,d/1.2));
  return [pace*dx/d,pace*dz/d]
 }
}
function siegeWorld(w,add,spawn,cast,restore,roster,classic=false){
 const {hp,bonus,intermission}=valley,gate=classic?118:valley.gate;
 const war=w.war={round:restore?.round||1,winner:restore?.winner||0,remaining:restore?.winner?intermission:0};
 if(!classic)Object.assign(war,{open:true,gate,winner:0,remaining:0});
 const gates=[1,-1].map((team,i)=>{
  const p=add(team===1?'Azure':'Crimson',0,3);
  return Object.assign(p,{team,maxHP:hp,hp:classic?restore?.health?.[i]??hp:hp,peace:classic?0:1,x:classic?0:team*worldLand.keepX,z:team*gate})
 });
 // Migrate three legacy holders by lane coordinate. Capture attempts require a continuous presence.
 const lanes=classic?crossings:worldLand.bridges;
 const saved=restore?.bridges||[];
 const points=w.contest=lanes.map((x,i)=>{
  const owner=saved[saved.length===3?crossings.indexOf(x):i];
  const b={x,owner:[1,-1].includes(owner)?owner:0,meter:0,clash:false};
  if(!classic)b.star=x===worldLand.starAt(0);
  return b
 });
 const flags=lanes.map(()=>0);
 function capture(dt){
  if(!classic){
   const star=worldLand.starAt(w.time);
   for(const b of points)b.star=b.x===star
  }
  flags.fill(0);
  for(const p of w.players){
   if(p.kind===3||p.dead||p.peace||p.air||!p.team||Math.abs(p.z)>5)continue;
   const index=classic?(p.x< -16?0:p.x>16?2:1):lanes.indexOf(bridgeLane(p.x));
   if(index>=0&&Math.abs(p.x-points[index].x)<(points[index].x?(classic?3.6:3.3):6.6))flags[index]|=p.team===1?1:2
  }
  for(let i=0;i<points.length;i++){
   const b=points[i],side=flags[i]===1?1:flags[i]===2?-1:0;
   b.clash=flags[i]===3;
   if(b.clash)continue;
   if(!side||b.owner===side){b.meter=0;continue}
   b.meter=side*(Math.max(0,b.meter*side)+dt);
   if(Math.abs(b.meter)>=6-1e-7){b.owner=side;b.meter=0}
  }
 }
 function deploy(p){
  p.x=(classic?0:p.team*worldLand.keepX)+(Math.random()-.5)*6;p.classic=classic;p.z=p.team*(gate+9+Math.random()*6);p.yaw=p.team===1?Math.PI:0;
  p.exiting=true;p.mark=p.stepTo=null;p.advanced=false;p.run=false;p.hit=0
 }
 for(const [i,{name,c,gear}] of roster.entries()){
  const p=add(name,c,1,{gear,owned:gear});
  Object.assign(p,{team:i<10?1:-1,lane:[0,-1,1,0,0,1,-1,0,0,0][i%10],squad:classic?0:1+Math.floor(i/5),slot:i%5,raider:classic&&(i%10===7||i%10===8)});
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
 const patrol=classic?null:worldPatrols(w,cast);
 function orders(p,dt){
  if(patrol)return patrol(p,dt);
  const home=p.z*p.team,inside=home>gate-3&&home<gate+25&&Math.abs(p.x-(classic?0:p.team*worldLand.keepX))<28;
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
  if(!q&&advance&&home< -gate+25){
   q=gates[p.team===1?1:0];near=Math.hypot(q.x-p.x,q.z-p.z)
  }
  let dx=(q?q.x:x)-p.x,dz=(q?q.z:z)-p.z;
  // Acquire a bridge before passing the arches. Stay in that lane until clear.
  if(classic&&Math.abs(p.z)<33&&Math.abs(p.x)<85){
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
  if(solid(p.x+vx*.45,p.z+vz*.45,p.team,classic)&&Math.abs(p.z)>11){
   const dir=inside?(p.x>0?-1:1):p.x>p.lane*laneAt(p.z)?-1:1;
   if(!solid(p.x+dir*.4,p.z,p.team,classic))return [dir,0]
  }
  return [vx,vz]
 }
 return {deploy,strike,orders,reset,gates,capture,snapshot:()=>({bridges:points.map(b=>b.owner),health:gates.map(g=>g.hp),round:war.round,winner:war.winner})}
}
if(typeof module!=='undefined')module.exports={valley,inLava,onDeck,deckHeight,solid,siegeWorld,siegePosition,protectedKeep};
