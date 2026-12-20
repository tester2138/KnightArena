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
  Object.assign(p,a,{hp:p.maxHP,dead:0,until:0,hit:0,threat:0,warning:null,cool:2,quiet:0,turn:0,run:false})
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
  let focus,near=Infinity;
  for(const q of w.players){
   if(q.kind||q.dead||q.peace||safe(q)||d(q,home)>49)continue;
   const range=d(p,q);
   if(range<near&&range<39){focus=q;near=range}
  }
  if(focus)p.quiet=0;
  else if((p.quiet+=dt)>9){reset(p,home);return}
  const rage=p.hp<=p.maxHP*.5;
  if(p.warning){
   if(w.time<p.warning.end)return;
   const warning=p.warning,hits=[];
   p.warning=null;p.cool=rage?1.8:2.6;
   for(const q of w.players){
    if(q.kind>=2||q.dead||q.peace||safe(q)||!atlas.danger(q,warning))continue;
    const damage=Math.round((132+p.beast*30)*(rage?1.22:1)*(warning.kind===4?1.15:1)*(q.shield?.3:1));
    hit(p,q,damage,0);
    if(warning.kind===4&&!q.dead&&!q.shield&&(p.beast===2||p.beast===5))q.slow=Math.max(q.slow,1.58);
    hits.push([q.id,damage,false,!!q.shield])
   }
   event({quake:true,from:p.id,zones:warning.zones,hits});
   return
  }
  if(!focus)return;
  p.yaw=Math.atan2(focus.x-p.x,focus.z-p.z);
  if((p.cool-=dt)<=0){
   const attack=atlas.pattern(p,focus,p.turn++);
   p.warning={...attack,end:w.time+attack.span};
   return
  }
  const advance=near>4.8?Math.min(near-4.8,dt*(rage?5:3.3)):0;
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
