// Only interpolate consecutive walking samples. Never predict an unconfirmed
// position or queue up old packets. Simulation, targeting and hits use server data.
let walkView=null;
function walkingSamples(previous,current,received){
 const span=current.time-previous.time;
 if(!(span>0&&span<=.13))return null;
 const moves=[];
 const players=current.players.map(p=>{
  if(!p.run||p.dead||p.root||p.frozen||p.kind===2)return p;
  const before=previous.players.find(q=>q.id===p.id);
  if(!before?.run||before.dead||before.root||before.frozen||before.c!==p.c)return p;
  const x=p.x-before.x,z=p.z-before.z;
  if(!(x||z)||x*x+z*z>(classes[p.c][3]*span+.025)**2)return p;
  if(current.events.some(e=>e.from===p.id&&e.windup&&e.k===3&&p.c<2))return p;
  const display={...p};
  moves.push({display,p,x,z});
  return display
 });
 if(!moves.length)return null;
 return {state:{...current,players},moves,received,duration:Math.min(70,span*1000)}
}
function sampleWalk(view,now){
 const remaining=Math.min(1,1-(now-view.received)/view.duration);
 if(remaining<=0)return null;
 for(const {display,p,x,z} of view.moves){
  display.x=p.x-x*remaining;display.z=p.z-z*remaining
 }
 return view.state
}
// Send key/touch transitions without waiting for a polling slot. Suppress
// identical packets, but refresh well before the server releases idle input.
let notifyInput=null;
function inputSender(socket){
 let last=null,lastSent=-Infinity,lastSkill=-Infinity,next=null,stopped=false;
 function send(){
  if(stopped||socket.readyState!==1)return;
  const now=performance.now();
  // Never consume a queued cast or purchase while the transport is blocked.
  if(socket.bufferedAmount>2048)return;
  const wait=Math.max(lastSent+18,lastSkill+35)-now;
  if(wait>0){
   if(next===null)next=setTimeout(()=>{next=null;send()},Math.ceil(wait));
   return
  }
  const input=control();
  if(last&&!input.dodge&&input.k==null&&pendingBuy==null&&now-lastSent<120&&
    input.x===last.x&&input.z===last.z&&input.yaw===last.yaw&&input.id===last.id)return;
  socket.send(JSON.stringify({input,buy:pendingBuy}));
  if(input.k!=null)lastSkill=now;
  last=input;lastSent=now;pendingBuy=null
 }
 const interval=setInterval(send,40);
 notifyInput=send;
 return ()=>{
  stopped=true;clearInterval(interval);clearTimeout(next);
  if(notifyInput===send)notifyInput=null
 }
}
function enterWorld(url,ticket,choice){
 return new Promise((resolve,reject)=>{
 const socket=new WebSocket(url);
 let stop,joined=false,leaving=false;
 const timer=setTimeout(()=>socket.close(),85000);
 socket.onopen=()=>socket.send(JSON.stringify({ticket,...choice}));
 socket.onmessage=e=>{
  const packet=JSON.parse(e.data);
  if(leaving){
   if(packet.saved===true){socket.onclose=null;socket.close(1000);location.reload()}
   return
  }
  if(!joined){
   if(packet.progress!==1||packet.w?.mode!==choice.mode){socket.close();return}
   clearTimeout(timer);joined=true;uid=packet.id;w=packet.w;lastEvent=w.seq;me=find(uid);online=true;
   if(w.mode!=='arena')yaw=me.yaw;
   trialCommand=trial=>socket.send(JSON.stringify({trial}));
   if(w.trial)syncTrial(true);
   if(w.war)$('hud').classList.add('warring');
   stop=inputSender(socket);
   exitWorld=()=>{
    if(leaving)return;
    leaving=true;stop();
    $('exit').textContent='…';
    socket.send(JSON.stringify({leave:true}));
    setTimeout(()=>{if(socket.readyState===1)$('error').textContent='Kayıt bekleniyor…'},5000)
   };
   resolve();return
  }
  const prior=w;
  w=unpackFrame(packet);me=find(uid);
  if(w.trial)syncTrial();
  if(w.war&&prior.players.find(q=>q.id===uid)?.dead&&!me.dead){yaw=me.yaw;follow(0);target=0}
  if(w.war&&prior.war?.round!==w.war.round){yaw=me.yaw;target=0;follow(0);fx=[];attacks={};queue=[]}
  walkView=walkingSamples(prior,w,performance.now());
  // Release animation state for departed players even in long sessions.
  for(const p of prior.players)if(!p.kind&&!find(p.id)){
   poses.delete(p.id);delete attacks[p.id];
   ribbons.delete(p.id*2);ribbons.delete(p.id*2+1)
  }
  if(waiting!=null&&pendingBuy==null){
   if(me.owned.includes(waiting)){
    if(me.owned.includes(wish))wish=nextWish();
    if(catalog[waiting].slot===2)wingsVisible=true;
    waiting=null
   }else if(me.np<catalog[waiting].price)waiting=null
  }
  events()
 };
 socket.onclose=e=>{
  clearTimeout(timer);stop?.();online=false;walkView=null;exitWorld=null;
  if(leaving&&e.code===1000&&e.reason==='saved'){location.reload();return}
  if(!joined)reject(Error(e.code===4002?'Bu hesap zaten arenada. Önce diğer oturumu kapat.':e.code===4001?'Giriş süren doldu. Tekrar giriş yap.':e.code===1013?'Arena dolu. Biraz sonra tekrar dene.':'Arenaya ulaşılamadı. Sunucu uyanıyor olabilir. Tekrar dene.'));
  else $('error').textContent='Bağlantı kesildi. Yeniden katılmak için sayfayı yenile.'
 }
 })
}
