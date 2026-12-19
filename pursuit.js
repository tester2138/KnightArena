// Follow a stable entity id. The soft dead zone prevents a flip at zero separation.
const pursuit={id:0,blend:0,distance:0,turn:1};
function follow(id){
 pursuit.id=id||0;
 if(id)target=id
}
function track(dt){
 let q=find(pursuit.id);
 if(pursuit.id&&!me.dead&&(!q||q.dead||q.peace||q.team&&protectedKeep(q))){
  choose();follow(target);q=find(target)
 }
 if(!q||q.dead||q.peace||q.team&&protectedKeep(q)||me.dead)follow(0);
 const d=pursuit.id?dist(me,q):0;
 const gain=1-Math.exp(-dt*12);
 pursuit.blend+=((pursuit.id?1:0)-pursuit.blend)*gain;
 pursuit.distance+=(d-pursuit.distance)*gain;
 if(!pursuit.id||drag||d<.22)return;
 const delta=atan2(q.x-me.x,q.z-me.z)-yaw;
 let gap=atan2(sin(delta),cos(delta));
 if(Math.abs(gap)>3.07)gap=pursuit.turn*Math.abs(gap);
 else if(Math.abs(gap)>.04)pursuit.turn=Math.sign(gap);
 const rate=1-Math.exp(-dt*(16+min(10,d))*min(1,d/.85));
 yaw+=max(-10*dt,min(10*dt,rate*gap))
}
function statusText(p){
 const labels=[];
 if(p.frozen)labels.push('Dondu '+p.frozen.toFixed(1)+' sn');
 else if(p.root)labels.push('Sabit '+p.root.toFixed(1)+' sn');
 else if(p.slow)labels.push('Yavaş');
 if(p.venom)labels.push('Zehir ×'+p.venom.left);
 if(p.resist&&!p.root&&!p.frozen)labels.push('Direnç '+Math.ceil(p.resist)+' sn');
 return labels.join(' · ')
}
let poisonHits=[];
function conditionArt(){
 for(const p of w.players){
  if(p.dead||(!p.root&&!p.frozen&&!p.venom)||dist(p,me)>36)continue;
  const P=(a,d,h)=>circlePoint(p.x,p.z,a,d,h);
  for(let j=0;j<8;j++){
   const a=TAU*j/8;
   if(p.frozen)shard(P(a,.35,.03),P(a+.13,.57,1.34+.48*sin(j*11)),.16,'#81e8ff',min(.8,p.frozen*4),a);
   if(p.root)streamer((s,v)=>P(a+s*.91,.4+v,.12+.21*sin(s*Math.PI)),.13,'#a1f42c',min(1,p.root*5),7);
   if(p.venom)gleam(P(a+time,.47,.23+1.55*((time+j*.37)%1)),.19,'#92ff28',1.28)
  }
 }
 poisonHits=poisonHits.filter(v=>time-v.t<.77);
 
 ctx.save();ctx.textAlign='center';ctx.font='bold 18px system-ui';ctx.shadowColor='#112000';ctx.shadowBlur=5;
 for(const v of poisonHits)if(v.mine){
  const age=time-v.t,q=project([v.x,2.25+age,v.z]);if(!q)continue;
  ctx.globalAlpha=1-age/.77;ctx.fillStyle='#b7ff63';ctx.fillText('−'+v.d+' Zehir',q[0],q[1])
 }
 ctx.restore()
}
