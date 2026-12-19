// Only interpolate consecutive walking samples. Never predict an unconfirmed
// position or queue up old packets. Simulation, targeting and hits use server data.
let walkView=null;
function walkingSamples(previous,current,received){
 const span=current.time-previous.time;
 if(!(span>0&&span<=.13))return null;
 const moves=[];
 let previousById,dashes;
 const players=current.players.map((p,i)=>{
  if(p.dead||p.kind===2)return p;
  // Rows keep their order until somebody leaves. Build the lookup only on churn.
  let before=previous.players[i];
  if(before?.id!==p.id){
   previousById??=new Map(previous.players.map(q=>[q.id,q]));
   before=previousById.get(p.id)
  }
  if(!before||before.dead||before.c!==p.c)return p;
  const lift=(before.air||0)-(p.air||0);
  const walking=p.run&&before.run&&!p.root&&!p.frozen&&!before.root&&!before.frozen;
  const x=p.x-before.x,z=p.z-before.z;
  if((!(x||z)||!walking)&&!lift||x*x+z*z>(classes[p.c][3]*span+.025)**2)return p;
  if(p.c<2&&current.events.length){
   if(!dashes){
    dashes=new Set();
    for(const event of current.events)if(event.windup&&event.k===3)dashes.add(event.from)
   }
   if(dashes.has(p.id))return p
  }
  const display={...p};
  moves.push({display,p,x,z,lift:lift<0?.72-p.air:lift});
  return display
 });
 if(!moves.length)return null;
 return {state:{...current,players},moves,received,duration:Math.min(70,span*1000)}
}
function sampleWalk(view,now){
 const remaining=Math.min(1,1-(now-view.received)/view.duration);
 if(remaining<=0)return null;
 for(const {display,p,x,z,lift} of view.moves){
  if(lift)display.air=p.air+lift*remaining;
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
  if(last&&!input.jump&&!input.dodge&&input.k==null&&pendingBuy==null&&now-lastSent<120&&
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
 let stop,joined=false,leaving=false,result,returning=false;
 const timer=setTimeout(()=>socket.close(),85000);
 socket.onopen=()=>socket.send(JSON.stringify({ticket,...choice,delta:1}));
 socket.onmessage=e=>{
  const packet=JSON.parse(e.data);
  if(packet.result){
   stop?.();exitWorld=null;walkView=null;pendingBuy=waiting=null;
   result=showSiegeResult(packet.result);return
  }
  if(packet.lobby&&result){
   result.confirm(packet.np).then(async()=>{
    if(socket.readyState!==1)return;
    const name=me.name;
    me=w=uid=null;online=false;joined=false;leaving=false;returning=true;result=null;
    clearFight();$('hud').hidden=true;$('hud').classList.remove('warring','open');
    $('front').hidden=true;$('menu').hidden=false;$('exit').textContent=words[19];
    yaw=Math.PI;pitch=.208;zoom=6.78;radarBounds=null;
    choice=await chooseBattle(name);
    document.querySelector('#menu main').inert=false;
    if(socket.readyState===1)socket.send(JSON.stringify({...choice,delta:1}))
   });
   return
  }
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
   if(returning){
    returning=false;$('menu').hidden=true;$('hud').hidden=false;startWish();skillBelt()
   }
   resolve();return
  }
  const prior=w;
  w=applySiege(packet,prior);me=find(uid);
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
  if(result)result.cancel();
  if(returning||result){$('error').textContent='Bağlantı kesildi. Yeniden katılmak için sayfayı yenile.';return}
  if(leaving&&e.code===1000&&e.reason==='saved'){location.reload();return}
  if(!joined)reject(Error(e.code===4002?'Bu hesap zaten arenada. Önce diğer oturumu kapat.':e.code===4001?'Giriş süren doldu. Tekrar giriş yap.':e.code===1013?'Arena dolu. Biraz sonra tekrar dene.':'Arenaya ulaşılamadı. Sunucu uyanıyor olabilir. Tekrar dene.'));
  else $('error').textContent='Bağlantı kesildi. Yeniden katılmak için sayfayı yenile.'
 }
 })
}
