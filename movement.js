// A view of our own actor, never a source for combat, rewards or outgoing position.
// All times are from the local performance clock. The server sends durations only.
function siegeMotion(player,now,protocol,predict,probe){
 const pending=[],idle={x:0,z:0};
 let acknowledged=idle,serial=0,rtt,arrival=now,last=now,base=player;
 let active=idle,body={...base},offsetX=0,offsetZ=0,landAt=0;
 let source,view,shown;
 const free=p=>!p.dead&&!p.frozen&&!p.root;
 function advance(t){
  // Bound extrapolation on hidden tabs, stalls and lost connections.
  const until=Math.min(t,arrival+175);
  if(until<=last)return;
  const dt=(until-last)/1000;
  last=until;
  body.air=Math.max(0,(body.air||0)-dt);
  body.run=free(body)&&!!(active.x||active.z);
  if(!body.run)return;
  const speed=classes[body.c][3]*dt*(body.slow?.52:1)/Math.max(1,Math.hypot(active.x,active.z));
  const x=body.x,z=body.z;
  body.x+=active.x*speed;body.z+=active.z*speed;
  siegePosition(body,x,z)
 }
 function apply(a){
  active=a;
  if(a.lift&&free(body)&&!body.air)body.air=.72
 }
 function send(input,t){
  const lift=input.jump&&t>=landAt&&free(base)&&!base.air;
  const a={seq:++serial,x:input.x,z:input.z,t,lift};
  if(lift)landAt=t+1040;
  if(pending.length===64)pending.shift();
  pending.push(a);
  if(predict){advance(t);apply(a)}
  return protocol===2?[serial,a.x,a.z,input.yaw,input.k,input.id,+input.jump]:{seq:serial,input}
 }
 function receive(p,t,meta,reset){
  const [seq,age]=meta;
  while(pending.length&&pending[0].seq<=seq){
   acknowledged=pending.shift();
   if(acknowledged.seq===seq){
    // Subtract time waiting for simulation and publication, without assuming clock sync.
    const sample=Math.max(0,t-acknowledged.t-age);
    probe?.link(sample,age);
    rtt=rtt==null?sample:rtt+.16*(Math.min(rtt+45,sample)-rtt)
   }
  }
  if(!predict)return;
  const gap=t-arrival;
  const warp=reset||p.dead||base.dead||p.deaths!==base.deaths||
    Math.hypot(p.x-base.x,p.z-base.z)>2||gap>350;
  advance(t);
  const x=body.x,z=body.z,air=body.air;
  base=p;arrival=t;
  const lead=Math.min(145,(rtt??35)+12.5);
  last=t-lead;body={...p};active=acknowledged;
  if(warp){
   pending.length=0;active=acknowledged=idle;landAt=0;last=t
  }else{
   // Replay only unacknowledged transitions in their original order.
   for(const a of pending){advance(a.t);apply(a)}
   advance(t)
  }
  // Preserve the local jump phase on small discrepancies. Rejected jumps,
  // teleports, deaths and crowd control always yield to the confirmed state.
  if(!warp&&air&&body.air&&Math.abs(air-body.air)<.085)body.air=air;
  if(!warp&&free(p)&&Math.hypot(x-body.x,z-body.z)<.95){
   offsetX+=x-body.x;offsetZ+=z-body.z;
   if(Math.hypot(offsetX,offsetZ)>.95)offsetX=offsetZ=0
  }else offsetX=offsetZ=0
 }
 let drawnAt=now;
 function draw(scene,t){
  if(!predict||base.dead)return scene;
  advance(t);
  if(scene!==source){
   source=scene;
   const index=scene.players.findIndex(p=>p.id===base.id);
   if(index<0){source=null;return scene}
   view={...scene,players:scene.players.slice()};
   shown=view.players[index]={...base}
  }
  const decay=Math.exp(-Math.max(0,t-drawnAt)/65);
  drawnAt=t;offsetX*=decay;offsetZ*=decay;
  shown.x=body.x+offsetX;shown.z=body.z+offsetZ;
  if(Math.abs(offsetX)+Math.abs(offsetZ)>.00001)siegePosition(shown,body.x,body.z);
  shown.air=body.air;shown.run=body.run;
  return view
 }
 return {send,receive,draw,predict}
}
