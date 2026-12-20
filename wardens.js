// Shared server authority for all wildlife. Only active hunting grounds need network actors.
function wardens(w,add,life,hit,event,restore,safe){
 const atlas=typeof module!=='undefined'?require('./wildlands'):Wilds;
 const blocked=typeof module!=='undefined'?require('./frontier').solid:solid;
 const sites=w.war.lairs=atlas.sites(restore?.lairs);
 const hosts=atlas.beasts.map(({name,hp,id},i)=>{
  const a=sites[i],p=add(name,0,4),until=restore?.until?.[i];
  const dead=Number.isFinite(until)?Math.min(300,Math.max(0,(until-Date.now())/1000)):0;
  return Object.assign(p,a,{beast:id,team:0,peace:0,hp:dead?0:hp,maxHP:hp,dead,until:dead?until:0,yaw:Math.atan2(-a.x,-a.z),cool:2,turn:0,quiet:0,warning:null})
 });
 function reset(p,a){
  life(p);
  Object.assign(p,a,{hp:p.maxHP,peace:0,dead:0,until:0,hit:0,threat:0,warning:null,cool:2,quiet:0,turn:0,run:false,lock:0,echo:false,gaze:null})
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
   if(q.kind>=2||q.kind===1&&!q.squad||q.dead||q.peace||safe(q)||d(q,home)>49||d(p,q)>42)continue;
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
  if(advance&&!blocked(x,z,0)&&Math.hypot(x-home.x,z-home.z)<16){p.run=true;p.x=x;p.z=z}
 }
 // Each den is shared by both factions. Keep its life and respawn state
 // when the last witness leaves, without replicating hundreds of idle actors.
 const dens=atlas.grounds(sites).map((a,index)=>({...a,index,animal:null,visible:false}));
 let poll=0;
 function wildlife(){
  if(w.time<poll)return;
  poll=w.time+.5;
  const humans=w.players.filter(p=>!p.kind&&!p.dead);
  for(const a of dens){
   const r=a.visible?168:123;
   const seen=humans.some(p=>Math.abs(a.x-p.x)<r&&Math.abs(a.z-p.z)<r);
   if(!seen){
    if(a.visible){
     const i=w.players.indexOf(a.animal);
     if(i>=0)w.players.splice(i,1);
     a.visible=false;a.sleep=w.time
    }
    continue
   }
   if(a.visible)continue;
   if(!a.animal){
    const b=atlas.get(a.id),p=add(b.name,0,5);
    a.animal=Object.assign(p,{team:0,beast:a.id,maxHP:b.hp,den:a.index});
    reset(p,{x:a.x,z:a.z})
   }else{
    const p=a.animal;
    if(p.dead)p.dead=Math.max(0,p.dead-(w.time-a.sleep));
    if(!p.dead)reset(p,{x:a.x,z:a.z});
    w.players.push(p)
   }
   a.visible=true
  }
 }
 function roam(p,dt){
  const a=dens[p.den],d=(q,r)=>Math.hypot(q.x-r.x,q.z-r.z);
  if(p.dead){if((p.dead-=dt)<=0)reset(p,{x:a.x,z:a.z});return}
  p.hit=Math.max(0,p.hit-dt);p.run=false;
  let foe=w.players.find(q=>q.id===p.threat&&!q.kind&&!q.dead&&!q.peace&&!safe(q)&&d(q,a)<42);
  if(p.warning){
   if(w.time<p.warning.end)return;
   const hits=[],{zones,kind}=p.warning;
   for(const q of w.players){
    if(q.kind||q.dead||q.peace||safe(q)||!atlas.danger(q,p.warning))continue;
    const dmg=Math.round((84+(p.beast-11)*23)*(q.shield?0.3:1));
    hit(p,q,dmg,0);hits.push([q.id,dmg,false,!!q.shield])
   }
   event({quake:true,from:p.id,beast:p.beast,zones,kind,hits});
   p.warning=null;p.cool=1.82;return
  }
  // Independent stops and foraging arcs. Wolves cover more ground than spiders.
  const species=p.beast-11,period=[6.4,9.8,8.6][species]+(a.index%4)*.43;
  const leg=Math.floor(w.time/period+a.index*.618);
  const angle=leg*2.4+a.index*4.29+.68*Math.sin(leg*7+a.index);
  const range=[7.6,3.9,5.8][species]*(.78+.22*Math.cos(leg*3+a.index));
  const goal=foe||{x:a.x+Math.cos(angle)*range,z:a.z+Math.sin(angle)*range};
  if(!foe){
   if(p.threat&&(p.quiet+=dt)>8){life(p);p.hp=p.maxHP;p.threat=0;p.cool=2}
  }else p.quiet=0;
  const gap=d(p,goal),delta=Math.atan2(goal.x-p.x,goal.z-p.z)-p.yaw;
  p.yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*7);
  if(foe&&(p.cool-=dt)<=0&&gap<10){
   const span=1.15;
   p.warning={kind:3,span,end:w.time+span,zones:[[foe.x,foe.z,3.2,0]]};return
  }
  const pace=Math.min(gap-(foe?2.2:.34),dt*(foe?5.6:[2.65,1.66,1.8][species]));
  if(pace>0){
   const x=p.x+Math.sin(p.yaw)*pace,z=p.z+Math.cos(p.yaw)*pace;
   if(!blocked(x,p.z,0))p.x=x;
   if(!blocked(p.x,z,0))p.z=z;
   p.run=true
  }
 }
 const snapshot=()=>({lairs:sites,until:hosts.map(p=>p.until)});
 return {step,wildlife,roam,snapshot,hosts,dens}
}
if(typeof module!=='undefined')module.exports=wardens;
