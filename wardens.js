// Real-time neutral enemies. Only a server tick can resolve an impact or move a player to a shrine.
function wardens(w,add,life,hit,event,restore,safe){
 const atlas=typeof module!=='undefined'?require('./wildlands'):Wilds;
 const sites=w.war.lairs=atlas.sites(restore?.lairs);
 const hosts=atlas.beasts.map(({name,hp,id},i)=>{
  const a=sites[i],p=add(name,0,4),until=restore?.until?.[i];
  const dead=Number.isFinite(until)?Math.min(300,Math.max(0,(until-Date.now())/1000)):0;
  return Object.assign(p,a,{beast:id,team:0,peace:0,hp:dead?0:hp,maxHP:hp,dead,until:dead?until:0,yaw:Math.atan2(-a.x,-a.z),cool:2,turn:0,quiet:0,warning:null})
 });
 function reset(p,a){
  life(p);
  Object.assign(p,a,{hp:p.maxHP,dead:0,until:0,hit:0,threat:0,warning:null,cool:2,quiet:0,turn:0,run:false,lock:0,echo:false,gaze:null})
 }
 function step(p,dt){
  const home=sites[p.beast-1],d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  if(p.dead){if((p.dead-=dt)<=0)reset(p,home);return}
  p.hit=Math.max(0,p.hit-dt);
  p.run=false;
  if(!p.threat&&!p.warning){
   // Face a nearby visitor without forcing a hunt on passers-by.
   if(w.time>=(p.lookAt||0)){
    p.lookAt=w.time+.24;
    let near=41;
    for(const other of w.players)if(!other.kind&&!other.dead){
     const range=d(p,other);
     if(range<near){near=range;p.gaze=Math.atan2(other.x-p.x,other.z-p.z)}
    }
   }
   if(p.gaze!=null){
    const delta=p.gaze-p.yaw;
    p.yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*3.1);
    if(Math.abs(Math.sin(delta))<.001&&Math.cos(delta)>0)p.gaze=null
   }
   return
  }
  const hunters=[];
  for(const q of w.players){
   if(q.kind||q.dead||q.peace||safe(q)||d(q,home)>49||d(p,q)>42)continue;
   hunters.push(q)
  }
  if(hunters.length)p.quiet=0;
  else if((p.quiet+=dt)>9){reset(p,home);return}
  if(p.lock>0){p.lock=Math.max(0,p.lock-dt);return}
  if(p.warning){
   const a=p.warning,hits=[];
   const emit=interrupted=>event({quake:true,from:p.id,beast:p.beast,kind:a.kind,phase:a.phase,zones:a.zones,hits,interrupted});
   if(a.kind===6&&atlas.remaining(p,a)===0){
    p.lock=2.75;p.cool=.55;p.warning=null;emit(true);return
   }
   if(w.time<a.end)return;
   p.warning=null;p.cool=[2.1,1.42,.94][a.phase];
   p.echo=a.kind===4&&a.phase>0;
   if(p.echo)p.cool=.32;
   const pool=a.kind===5?hunters.filter(q=>atlas.inside(q,a)):[];
   const marked=hunters.find(q=>q.id===a.mark);
   const split=marked&&pool.includes(marked);
   const power=(150+31*p.beast)*[1,1.18,1.34][a.phase];
   for(const q of w.players){
    if(q.kind>=2||q.dead||q.peace||safe(q))continue;
    if(a.kind===5){
     // If the marked player abandons the rally point, allies take no damage.
     if(split?!pool.includes(q):q!==marked)continue
    }else if(!atlas.danger(q,a))continue;
    const scale=a.kind===5?1.39*a.need/(split?pool.length:1):[1,1.07,1,1.19,1.26,0,1.91,.86][a.kind];
    const blocked=!!q.shield;
    const damage=Math.round(power*scale*(blocked ? 0.3:1));
    hit(p,q,damage,0);
    if(a.kind===4&&!q.dead&&!blocked){
     if(p.beast===2||p.beast===5)q.slow=Math.max(q.slow,1.32);
     if(p.beast===1&&!q.resist)q.root=Math.max(q.root,.86)
    }
    hits.push([q.id,damage,false,blocked])
   }
   emit(false);return
  }
  if(!hunters.length)return;
  hunters.sort((a,b)=>d(p,a)-d(p,b));
  const near=d(p,hunters[0]),rage=p.hp<=p.maxHP*.5;
  const focus=p.turn%3===2?hunters[hunters.length-1]:
   p.turn%3===1?hunters.find(q=>q.id===p.threat)||hunters[0]:hunters[0];
  const angle=Math.atan2(focus.x-p.x,focus.z-p.z),delta=angle-p.yaw;
  p.yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*6);
  if((p.cool-=dt)<=0){
   const attack=atlas.pattern(p,focus,p.turn,hunters,p.echo);
   if(!p.echo)p.turn++;
   p.echo=false;p.yaw=angle;
   p.warning={...attack,end:w.time+attack.span};
   return
  }
  const advance=!p.echo&&near>4.8?Math.min(near-4.8,dt*(rage?5:3.3)):0;
  let x=p.x+Math.sin(p.yaw)*advance,z=p.z+Math.cos(p.yaw)*advance;
  if(advance&&Math.hypot(x-home.x,z-home.z)<16){p.run=true;p.x=x;p.z=z}
 }
 function travel(p,id){
  if(!Number.isInteger(id)||!hosts[id-1]||p.kind||p.dead||!safe(p)||p.root||p.frozen||p.lock||p.hit||p.threatTime>0)return false;
  const a=sites[id-1];
  p.x=a.x+(Math.random()-.5)*5;p.z=a.z+28*p.team;
  p.yaw=p.team>0?Math.PI:0;p.air=0;p.peace=2.5;p.run=false;
  return true
 }
 const snapshot=()=>({lairs:sites,until:hosts.map(p=>p.until)});
 return {step,travel,snapshot,hosts}
}
if(typeof module!=='undefined')module.exports=wardens;
