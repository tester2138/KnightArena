// Interpolate other actors between confirmed samples. Our own optional siege
// view is composed separately, strictly inside the synchronous draw.
let walkView=null,localMotion=null;
function walkingSamples(previous,current,received,continuation=null,skipId=null){
 const span=current.time-previous.time;
 if(!(span>0&&span<=.13))return null;
 const moves=[];
 let previousById,dashes;
 const players=current.players.map((p,i)=>{
  if(p.id===skipId||p.dead||p.kind===2)return p;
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
  // Only continue an unfinished straight walk along the same confirmed segment.
  // Never carry a correction through a turn, teleport, stop or control effect.
  let dx=x,dz=z;
  if(continuation&&walking&&!lift&&!p.air&&before===previous.players[i]){
   const drawn=continuation.players[i];
   if(drawn?.id===p.id){
    const a=before.x-drawn.x,b=before.z-drawn.z;
    // Two bunched deliveries can leave more than 40 cm pending.
    // Permit one extra partial stride only on the same straight line.
    const limit=current.mode==='siege' ? .64 : .16;
    if(a*x+b*z>0&&Math.abs(a*z-b*x)<.012&&a*a+b*b<limit){
     dx+=a;dz+=b
    }
   }
  }
  const display={...p};
  moves.push({display,p,x:dx,z:dz,lift:lift<0?.72-p.air:lift});
  return display
 });
 if(!moves.length)return null;
 return {state:{...current,players},moves,received,duration:Math.min(70,span*1000)}
}
// Fast attack, slow release. Add at most 21 ms of playback time during
// irregular delivery. Never delay events, input, targeting or damage.
function siegeJitter(prev,now,last,step){
 if(last==null||now-last>350)return 0;
 const late=Math.min(21,Math.max(0,now-last-step-3));
 return Math.max(prev*.88,late)
}
function sampleWalk(view,now){
 const age=Math.max(0,now-view.received);
 const linear=Math.max(0,1-age/view.duration);
 // Finish the final third gently when a snapshot is late. Value and
 // derivative agree at the join. Never go past the confirmed endpoint.
 const tail=view.ease&&age>view.duration*2/3;
 if(age>=view.duration+(view.ease?70:0))return null;
 const remaining=tail?Math.exp(2-3*age/view.duration)/3:linear;
 for(const {display,p,x,z,lift} of view.moves){
  const fraction=lift||p.air?Math.max(0,1-age/70):remaining;
  if(lift)display.air=p.air+lift*fraction;
  display.x=p.x-x*fraction;display.z=p.z-z*fraction
 }
 return view.state
}
// Send key/touch transitions without waiting for a polling slot. Suppress
// identical packets, but refresh well before the server releases idle input.
let notifyInput=null;
function inputSender(socket,lastSnapshot){
 let last=null,lastSent=-Infinity,lastSkill=-Infinity,next=null,stopped=false;
 function send(urgent=false){
  if(stopped||socket.readyState!==1)return;
  const now=performance.now();
  // Never consume a queued cast or purchase while the transport is blocked.
  // On a stalled mobile WebView the outbound queue may drain in one burst.
  // Coalesce motion before sampling controls, preserving the current key state.
  // A quiet connection still gets periodic input to detect recovery.
  if(socket.bufferedAmount>(urgent?2048:384))return;
  const lag=lastSnapshot?now-lastSnapshot():0;
  if(!urgent&&lag>650&&now-lastSent<(lag>1800?1000:200))return;
  const wait=Math.max(lastSent+18,lastSkill+35)-now;
  if(wait>0){
   if(urgent&&next!==null){clearTimeout(next);next=null}
   if(next===null)next=setTimeout(()=>{next=null;send(urgent)},Math.ceil(wait));
   return
  }
  const input=control();
  if(last&&!input.jump&&!input.dodge&&input.k==null&&now-lastSent<120&&
    input.x===last.x&&input.z===last.z&&input.yaw===last.yaw&&input.id===last.id)return;
  socket.send(JSON.stringify(localMotion?localMotion.send(input,now):{input}));
  if(input.k!=null)lastSkill=now;
  last=input;lastSent=now
 }
 const interval=setInterval(send,40);
 // A deliberate key or touch transition takes priority over periodic motion.
 const immediate=()=>send(true);
 notifyInput=immediate;
 return ()=>{
  stopped=true;clearInterval(interval);clearTimeout(next);
  if(notifyInput===immediate){notifyInput=null;localMotion=null}
 }
}
function enterWorld(url,ticket,choice){
 return new Promise((resolve,reject)=>{
 const socket=new WebSocket(url);
 const protocol=location.hash==='#sample'?0:location.hash==='#baseline'?1:2;
 const predict=protocol===2&&location.hash!=='#stream';
 const capabilities={treasures:1,socialVersion:1,catalog:Atlas.version,delta:1,net:protocol,trace:frameProbe?1:0};
 let jitter=0,lastArrival,snapshotAt;
 let destination,stop,joined=false,leaving=false,result,returning=false;
 const timer=setTimeout(()=>socket.close(),85000);
 socket.onopen=()=>socket.send(JSON.stringify({ticket,...choice,...capabilities}));
 socket.onmessage=e=>{
  const packet=JSON.parse(e.data);
  if(packet?.ground||packet?.huntStatus){globalThis.daggerHunt?.receive(packet);return}
  if(packet.social||packet.profiles||packet.socialError||packet.partyEvent||packet.partyHealth){socialPacket(packet);return}
  if(packet.group&&packet.w)destination={mode:packet.w.mode};
  if(packet.awards){awardReceipts(packet.awards);return}
  if(packet.redemption){receiptReply(packet.redemption);return}
  if(packet.shop){shopReply(packet.shop);return}
  if(packet.ranks){renderCourt(packet.ranks);return}
  if(packet.crown){if(inTown())townMessage({id:0,name:'♛',text:packet.crown});return}
  if(packet.syncError){message(kpText('İşlem kontrol ediliyor','Checking save'));return}
  if(packet.privateSelf&&!packet.w){syncWallet(packet.privateSelf);return}
  if(packet.chat){if(inTown()||w?.war?.open)townMessage(packet.chat);return}
  if(packet.slowChat){message(townCopy[9]);return}
  if(packet.declined){
   destination=null;townBusy(false);
   message(packet.declined==='full'?'Arena dolu. Biraz sonra tekrar dene.':townCopy[10],3);
   return
  }
  if(packet.result){
   townBusy(false);destination=null;
   stop?.();exitWorld=null;walkView=null;
   result=showSiegeResult(packet.result);return
  }
  if(packet.lobby&&result){
   result.confirm(packet.wallet??packet.np).then(async()=>{
    if(socket.readyState!==1)return;
    joined=false;returning=true;result=null;
    choice={mode:'city'};
    if(socket.readyState===1)socket.send(JSON.stringify({...choice,...capabilities}))
   });
   return
  }
  if(leaving){
   if(packet.saved===true){socket.onclose=null;socket.close(1000);location.replace('/')}
   return
  }
  if(packet.w&&destination){
   stop?.();choice=destination;destination=null;joined=false;returning=true
  }
  if(!joined){
   if(![1,2].includes(packet.progress)||packet.w?.mode!==choice.mode){socket.close();return}
   clearTimeout(timer);jitter=0;lastArrival=undefined;joined=true;uid=packet.id;w=packet.w;lastEvent=w.seq;me=find(uid);online=true;
   spireOnline=packet.towerVersion===2;
   kaReady=packet.progress===2&&packet.catalog===Atlas.version;
   marketSend=b=>{if(socket.readyState===1)socket.send(JSON.stringify(b))};
   globalThis.daggerHunt?.join(!!packet.treasures);
   if(kaReady)syncWallet(packet.privateSelf);
   else wallet={wallet:me.np||0,owned:me.owned||[0,1,2,3,4,5],remaining:0,version:0};
   resetRoom();if(kaReady){awardReceipts(wallet.recent||[]);recoverSale()}
   if(typeof connectStore==='function')connectStore(packet.stores);
   if(w.war?.open)prepareTerritories();
   if(w.war)prepareValley();
   if(inTown())prepareTown();
   yaw=me.yaw;
   travelTo=next=>{
    if(destination||leaving||socket.readyState!==1||result)return;
    destination=next;townBusy(true);
    socket.send(JSON.stringify({...next,travel:true,...capabilities}))
   };
   sendTown=text=>{if(!destination&&socket.readyState===1)socket.send(JSON.stringify({chat:text}))};
   if(w.trial)syncTrial(true);
   if(w.war)$('hud').classList.add('warring');
   walkView=null;
   localMotion=w.mode==='siege'&&packet.net&&packet.net===protocol?
    siegeMotion(me,performance.now(),protocol,predict,frameProbe):null;
   snapshotAt=performance.now();
   stop=inputSender(socket,()=>snapshotAt);
   exitWorld=async()=>{
    if(leaving||destination)return;
    if(!inTown())return travelTo({mode:'city'});
    leaving=true;townBusy(true);
    try{await accountRequest({action:'logout'})}
    catch{leaving=false;townBusy(false);message(kaText('Yeniden dene.'),4);return}
    stop();
    if(socket.readyState!==1){location.replace('/');return}
    $('exit').textContent='…';
    socket.send(JSON.stringify({leave:true}));
    setTimeout(()=>{if(socket.readyState===1)$('error').textContent='Kayıt bekleniyor…'},5000)
   };
   if(returning){
    returning=false;$('menu').hidden=true;$('hud').hidden=false;skillBelt()
   }
   resolve();return
  }
  const prior=w,wasDead=me.dead;
  w=applySiege(packet,prior);me=find(uid);
  if(!kaReady){
   wallet.wallet=me.level||0;
   for(const p of w.players){p.level=1;p.seat=0}
  }
  if(w.mode==='duel'&&w.contest&&!w.contest.champion&&w.players.length===2&&
     (prior.players.length!==2||prior.contest?.round!==w.contest.round)){
   clearFight();yaw=me.yaw;target=w.players.find(q=>q!==me).id;follow(target)
  }
  if(w.trial)syncTrial();
  // The first snapshot after spawn may already echo the camera sent before death.
  // Face the gate, clear stale casts and discard the previous life's prediction.
  const respawn=w.war&&wasDead&&!me.dead;
  if(respawn||w.war&&prior.war?.round!==w.war.round){
   yaw=me.team===1?Math.PI:0;follow(0);target=0;queue=[];jumpQueued=false;
   if(!respawn){fx=[];attacks={}}
  }
  const received=performance.now();
  snapshotAt=received;
  const meta=localMotion&&packet[typeof packet[4]==='number'?6:8];
  if(frameProbe)frameProbe.packet(received,meta,e.data.length);
  if(localMotion){
   const reset=respawn||prior.war?.round!==w.war.round||me.c<2&&w.events.some(e=>e.from===uid&&e.windup&&e.k===3);
   localMotion.receive(me,received,meta,reset)
  }
  const smooth=steadyWalk&&(w.mode==='city'||w.mode==='siege');
  if(w.mode==='siege'){
   jitter=siegeJitter(jitter,received,lastArrival,Math.round((w.time-prior.time)*1000));lastArrival=received
  }
  const ongoing=smooth&&walkView&&sampleWalk(walkView,received);
  walkView=walkingSamples(prior,w,received,ongoing,localMotion?.predict?uid:null);
  if(smooth&&walkView){
   const step=Math.round((w.time-prior.time)*1000);
   if(w.mode==='siege'){
    walkView.duration=Math.min(103,step+7+Math.round(jitter))
   }else walkView.duration=Math.min(85,step+7);
   walkView.ease=true
  }
  // Release animation state for departed players even in long sessions.
  for(const p of prior.players)if(!p.kind&&!find(p.id)){
   poses.delete(p.id);delete attacks[p.id];
   ribbons.delete(p.id*2);ribbons.delete(p.id*2+1)
  }
  events()
 };
 socket.onclose=e=>{
  globalThis.daggerHunt?.join(false);
  clearTimeout(timer);stop?.();kaReady=false;if(saving)shopNote=kpText('İşlem kontrol ediliyor','Checking receipt');online=false;if(typeof syncInvitations==='function')syncInvitations();walkView=null;exitWorld=null;
  if(result)result.cancel();
  if($('travelling'))townBusy(false);sendTown=travelTo=null;
  if(returning||result){$('error').textContent='Bağlantı kesildi. Yeniden katılmak için sayfayı yenile.';return}
  if(leaving&&e.code===1000&&e.reason==='saved'){location.replace('/');return}
  if(!joined)reject(Object.assign(Error(e.code===4002?'Bu hesap zaten arenada. Önce diğer oturumu kapat.':e.code===4001?'Giriş süren doldu. Tekrar giriş yap.':e.code===1013?'Arena dolu. Biraz sonra tekrar dene.':'Arenaya ulaşılamadı. Sunucu uyanıyor olabilir. Tekrar dene.'),{code:e.code}));
  else $('error').textContent='Bağlantı kesildi. Yeniden katılmak için sayfayı yenile.'
 }
 })
}
