'use strict';
const {WebSocketServer}=require('ws'),http=require('node:http');
const {townPlan}=require('./town');
const stateFrame=require('./wire');
const {remoteStore,writer}=require('./progress');
function createWorld(origin,key,store=remoteStore()){
 const verify=require('./tickets')(key),active=new Set();
 const sessions=new Map(),realm=require('./realm').createRealm(store,()=>{
  for(const s of sessions.keys())s.syncRealm?.()
 });
 const award=e=>realm.award(e).catch(()=>console.warn('Could not settle reward'));
 const lobby=require('./rooms')(store,award);
 const server=http.createServer((req,res)=>{
  res.setHeader('Content-Type','application/json');
  res.setHeader('Cache-Control','no-store');
  if(req.url==='/progress-key')return res.end(JSON.stringify({key:store.key}));
  res.end(JSON.stringify({progress:1,version:32,arena:'Kül Hisarı',players:sessions.size,limit:20,modes:['city','arena','duel','trial','siege','ranked'],siege:[...lobby.all].find(r=>r.game.front)?.size||0}))
 });
 const hub=new WebSocketServer({server,maxPayload:1024,perMessageDeflate:{threshold:512},
  verifyClient:info=>info.origin===origin});
 hub.on('connection',socket=>{
  let progressRecord,r,w,game,inputs,frameCache,stream,version;
  let p,profile,standby=false,account,seq=0,last=Date.now(),budget=60,until=last+1000;
  socket.on('error',()=>socket.terminate());
  let modern=false,lastRealm=0,busy=false;
  socket.syncRealm=()=>{
   if(!p||leaving||socket.readyState!==1)return;
   realm.badge(profile,p);
   if(modern&&w.mode==='city'&&socket.bufferedAmount<128000){
    const data=realm.view(profile);
    if(data)socket.send(JSON.stringify({realm:data}))
   }
  };
  let loading=false,leaving=false,save,lastChat=0;
  function valid(b){
   return ['city','arena','siege','duel','trial','ranked'].includes(b.mode)&&
    (b.mode!=='siege'||[1,-1].includes(b.team))&&
    (b.mode!=='trial'||Number.isInteger(b.stage)&&b.stage>=0&&b.stage<5)
  }
  function attach(joined,delta){
   ({r,p}=joined);({game,w,inputs,cache:frameCache}=r);
   stream=(w.mode==='siege'||w.mode==='city')&&delta===1?(r.stream??=stateFrame.siegeStream()):null;
   version=-1;loading=false;last=Date.now();seq=w.seq;
   realm.badge(profile,p);
   socket.send(JSON.stringify({progress:1,id:p.id,w:{...w,events:[]}}));sessions.set(socket,p);socket.syncRealm()
  }
  async function travel(b){
   const city=w.mode==='city';
   const destination=b.mode==='trial'?'duel':b.mode==='ranked'?'arena':b.mode;
   const decline=reason=>{
    loading=false;last=Date.now();
    if(socket.readyState===1)socket.send(JSON.stringify({declined:reason}))
   };
   if(!valid(b)||w.war?.winner||(city?townPlan.gateAt(p,.55)?.mode!==destination:b.mode!=='city'))return decline('gate');
   if(b.mode==='ranked'){
    if(!modern||!realm.view(profile))return decline('world');
    profile.rating=realm.view(profile).self.points
   }
   loading=true;delete inputs[p.id];
   // Keep one account writer and carry the authoritative loadout across every transfer.
   let next;
   try{next=await lobby.join(b.mode,profile,p,b.team,b.stage)}
   catch{return decline('world')}
   if(!next)return decline('full');
   if(leaving||socket.readyState!==1){lobby.leave(next.r,next.p);return}
   lobby.leave(r,p);
   attach(next,b.delta);progressRecord.current=p;
   save()
  }
  function chat(message){
   if(w.mode!=='city'||typeof message!=='string')return;
   const text=message.normalize('NFC').replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu,' ').replace(/\s+/gu,' ').trim();
   if(!text||text.length>160)return;
   const now=Date.now();
   if(now-lastChat<900)return socket.send(JSON.stringify({slowChat:true}));
   lastChat=now;
   const json=JSON.stringify({chat:{id:p.id,name:p.name,text}});
   for(const [peer,q] of sessions)if(peer.readyState===1&&peer.bufferedAmount<64000&&r.w.players.includes(q))peer.send(json)
  }
  async function leave(){
   if(leaving)return;
   leaving=true;
   sessions.delete(socket);
   if(p){
    lobby.leave(r,p);
    await save();active.delete(account);
    if(socket.readyState===1){
     socket.send(JSON.stringify({saved:true,np:p.np}));
     setTimeout(()=>{if(socket.readyState===1)socket.close(1000,'saved')},3000).unref()
    }
   }
  }
  socket.on('close',leave);
  socket.on('message',async raw=>{
   if(leaving||loading)return;
   if(Date.now()>until){budget=60;until=Date.now()+1000}
   if(--budget<0)return socket.close(1008);
   let b;try{b=JSON.parse(raw)}catch{return socket.close(1007)}
   if(!b)return socket.close(1007);
   if(standby&&!b.mode)return;
   if(!p){
    const mode='city';
    if(!valid({...b,mode}))return socket.close(1008);
    if(!standby){profile=verify(b.ticket);modern=b.realmVersion===32}
    standby=false;
    if(!profile)return socket.close(4001,'Giriş gerekli');
    if(active.has(profile.id))return socket.close(4002,'Hesap açık');
    account=profile.id;active.add(account);
    loading=true;
    let saved;
    try{[saved]=await Promise.all([store.load(account),realm.ready().catch(()=>{})])}
    catch{active.delete(account);return socket.close(4010,'Progress unavailable')}
    if(leaving||socket.readyState!==1){active.delete(account);return}
    let joined;
    try{joined=await lobby.join(mode,profile,saved)}
    catch{active.delete(account);return socket.close(4010,'World unavailable')}
    if(!joined){active.delete(account);return socket.close(1013,'Dolu')}
    if(leaving||socket.readyState!==1){lobby.leave(joined.r,joined.p);active.delete(account);return}
    attach(joined,b.delta);
    // Keep a stable writer and revision across room changes and disconnects.
    const record={current:p,get np(){return this.current.np},get gear(){return this.current.gear},get owned(){return this.current.owned}};
    progressRecord=record;
    save=writer(store,account,record,saved.revision);
    return
   }
   if(b.leave===true)return w.mode==='city'?leave():travel({mode:'city',delta:b.delta});
   if(b.travel===true)return travel(b);
   if(b.realm&&modern){
    if(w.mode!=='city'||busy||Date.now()-lastRealm<300||b.realm.op==='temper'&&b.realm.tier!==p.skin){
     socket.send(JSON.stringify({receipt:'retry'}));return
    }
    lastRealm=Date.now();busy=true;
    let ok=false;
    try{ok=await realm.act(profile,b.realm)}catch{}
    busy=false;
    if(socket.readyState===1)socket.send(JSON.stringify({receipt:ok?'ok':'retry'}));
    return
   }
   if(b.chat!==undefined)return chat(b.chat);
   if(b.trial)return; // New encounters always start at a city gate.
   const a=b.input;
   if(!a||![a.x,a.z,a.yaw].every(v=>Number.isFinite(v)&&Math.abs(v)<1e6))return socket.close(1008);
   last=Date.now();
   inputs[p.id]={jump:a.jump===true||inputs[p.id]?.jump,dodge:a.dodge===true||inputs[p.id]?.dodge,x:a.x,z:a.z,yaw:a.yaw,k:Number.isInteger(a.k)?a.k:inputs[p.id]?.k,id:Number.isInteger(a.id)?a.id:0};
   if(b.buy!=null){
    const ok=w.mode==='city'&&Number.isInteger(b.buy)&&b.buy>=0&&b.buy<36&&game.buy(p,b.buy);
    if(ok){realm.badge(profile,p);save()}
    socket.send(JSON.stringify({trade:{ok,id:b.buy}}))
   }
  });
  // Detach every participant before a new round can accept players.
  socket.settle=()=>{
   if(!p||leaving||loading)return;
   if(p.kills>(p.recorded||0)){
    if(['arena','duel','siege'].includes(w.mode))for(let i=p.recorded||0;i<p.kills;i++)award({type:'kill',user:p.profile});
   }
   p.recorded=p.kills
  };
  socket.finishWar=()=>{
   if(!p||leaving||loading||!w.war?.winner)return;
   const result={winner:w.war.winner,round:w.war.round,team:p.team,np:p.np,
    bonus:p.wonRound===w.war.round?500:0,kills:p.kills,deaths:p.deaths};
   if(socket.readyState===1)socket.send(JSON.stringify({result}));
   const room=r;
   sessions.delete(socket);lobby.leave(room,p);
   loading=true;p=null;
   const written=Promise.resolve(save()).then(()=>active.delete(account));
   return {room,written,ready(){
    if(socket.readyState!==1)return;
    standby=true;loading=false;last=Date.now();
    socket.send(JSON.stringify({lobby:true,np:result.np}))
   }}
  };
  socket.step=send=>{
   if(standby){if(Date.now()-last>900000)socket.close(1000);return}
   if(leaving||loading)return;
   const idle=Date.now()-last;
   if(idle>15000||(!p&&idle>6000))return socket.terminate();
   if(!p)return;
   if(send)save();
   if(idle>350)delete inputs[p.id];
   if(!send||socket.bufferedAmount>Math.max(24000,w.players.length*512)||socket.readyState!==1)return;
   if(stream){
    socket.send(stream.encode(w,seq,version));version=stream.version;seq=w.seq;return
   }
   if(!frameCache.has(seq))frameCache.set(seq,stateFrame(w,seq));
   socket.send(frameCache.get(seq));seq=w.seq
  }
 });
 let count=0;
 const clock=setInterval(()=>{
  const send=++count%3===0;
  for(const s of hub.clients)s.step?.(send);
  lobby.tick(.025,send);
  if(count%2400===0&&sessions.size)realm.ready().catch(()=>{});
  for(const s of sessions.keys())s.settle?.();
  for(const room of lobby.all)if(room.w.war?.winner&&room.scored!==room.w.war.round){
   room.scored=room.w.war.round;
   const users=room.w.players.filter(p=>p.profile&&p.team===room.w.war.winner).map(p=>p.profile);
   if(users.length)award({type:'keep',round:room.scored,users})
  }
  const ended=[];
  for(const s of hub.clients){
   const entry=s.finishWar?.();if(entry)ended.push(entry)
  }
  if(ended.length){
   const room=ended[0].room;
   room.settling=Promise.all([room.save(),...ended.map(e=>e.written)]).then(async()=>{
    room.game.clearPending();room.game.front.reset();room.cache.clear();await room.save();
    room.settling=null;
    for(const e of ended)e.ready()
   })
  }
 },25);
 server.on('close',()=>clearInterval(clock));
 server.shutdown=async()=>{
  server.close();
  for(const s of hub.clients)s.close(1001);
  await Promise.all([...lobby.all].map(r=>r.save?.()));
  while(active.size)await new Promise(resolve=>setTimeout(resolve,50));await realm.drain()
 };
 return server
}
if(require.main===module){
 if(!process.env.GAME_ORIGIN)throw Error('GAME_ORIGIN required');
 const server=createWorld(process.env.GAME_ORIGIN);
 process.once('SIGTERM',()=>server.shutdown());
 server.listen(Number(process.env.PORT)||8080,'0.0.0.0')
}
module.exports=createWorld;
