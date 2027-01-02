'use strict';
const {WebSocketServer}=require('ws'),http=require('node:http');
const terrain=require('./wildlands');
const {townPlan}=require('./town');
const stateFrame=require('./wire');
const {remoteStore}=require('./progress');
function createWorld(origin,key,store=remoteStore()){
 const verify=require('./tickets')(key),active=new Set();
 const sessions=new Map();
 const stats=store.telemetry&&process.env.DAGGER_STATS_OFF!=='1'?require('./telemetry.cjs').monitor(store.telemetry):null;
 const sampler=stats?setInterval(()=>stats.sample(),1000).unref():null;
 const economy=require('./kp-session'),board=economy.standings(store);
 const pace=require('./pace')(),sizes=new Map();
 const journal=require('./battle-journal')(store,board);
 function award(event){
  journal.death(event);stats?.target(event);
  pace.event(event,id=>sizes.has(id)?friends.groupSize(sizes.get(id)):1)
 }
 function reportPace(){
  const result=pace.take();
  if(result.rows.length&&require.main===module)console.info('Dagger combat rates',JSON.stringify(result))
 }
 const lobby=require('./rooms')(store,award,(...args)=>friends.partyAssist(...args),id=>friends.groupOf(id));
 const friends=require('./social').social(store,board,async (group,check,valid)=>{
  const locked=[];
  try{
   for(const c of group){if(!c.lock())throw Error('busy');locked.push(c)}
   await Promise.all(group.map(c=>c.cut()));
   if(!valid())throw Error('left');
   const rows=await lobby.group(check.mode,check.team,group.map(c=>c.row()),valid);
   if(!rows)return false;
   for(let i=0;i<rows.length;i++)group[i].move(rows[i]);
   return true
  }finally{for(const c of locked)c.unlock()}
 });
 const Atlas=require('./atlas');
 let crownTimer,crownName;
 board.onCrown=name=>{
  crownName=name;
  if(!crownTimer)crownTimer=setTimeout(()=>{
   for(const [s,p] of sessions)if(s.readyState===1&&lobby.city?.w.players.includes(p))s.send(JSON.stringify({crown:crownName}));
   crownTimer=null
  },60000).unref()
 };
 const server=http.createServer((req,res)=>{
  res.setHeader('Content-Type','application/json');
  res.setHeader('Cache-Control','no-store');
  if(req.url==='/admin-pulse'){
   if(!stats||!require('./tickets').pulse(req.headers['x-dagger-pulse'],key)){res.statusCode=403;return res.end('{}')}
   return res.end(JSON.stringify(stats.live()))
  }
  if(req.url==='/progress-key')return res.end(JSON.stringify({key:store.key}));
  res.end(JSON.stringify({progress:2,version:52,release:"52.0",tower:{persistent:true,floors:7,species:35,room:require('./tower').capacity},worldPvP:{encounters:2,width:2*terrain.halfX,length:2*terrain.halfZ,fastTravel:false,huntingGrounds:terrain.grounds().length,bosses:terrain.beasts.length,continuous:true,perSide:Number(process.env.SIEGE_SIDE_LIMIT)||null},catalog:Atlas.version,arena:'Kül Hisarı',players:sessions.size,limit:20,modes:['city','arena','duel','trial','siege','tower'],siege:[...lobby.all].find(r=>r.game.front)?.size||0}))
 });
 const hub=new WebSocketServer({server,maxPayload:1024,perMessageDeflate:{threshold:512},
  verifyClient:info=>info.origin===origin});
 hub.on('connection',(socket,req)=>{
  let ledger,r,w,game,inputs,frameCache,stream,version;
  let p,profile,standby=false,account,owner,seq=0,last=Date.now(),budget=60,until=last+1000;
  socket.on('error',()=>socket.terminate());
  let loading=false,leaving=false,lastChat=0;
  function valid(b){
   return ['city','arena','siege','duel','trial','tower'].includes(b.mode)&&
    (b.mode!=='siege'||[1,-1].includes(b.team))&&
    (b.mode!=='trial'||Number.isInteger(b.stage)&&b.stage>=0&&b.stage<5)
  }
  let net=0,ack=0,ackAt=0,skips=0,trace=false;
  let socialId,rate,capabilities={},explicit=false;
  const peer={
   player:()=>p,mode:()=>w?.mode,room:()=>w,connected:()=>socket.readyState===1&&!leaving,
   send:data=>{if(capabilities.socialVersion===1&&socket.readyState===1&&!leaving)socket.send(JSON.stringify(data))},
   lock:()=>{if(loading||leaving||w.mode!=='city'||ledger.busy)return false;loading=true;delete inputs[p.id];return true},
   cut:async()=>{await journal.wait(account);await ledger.cut()},
   row:()=>({profile,saved:ledger.state}),
   move:next=>{lobby.leave(r,p);attach(next,capabilities.delta,capabilities,true)},
   unlock:()=>{loading=false;last=Date.now()}
  };
  let seenGround=-1,wearing=false;
  function attach(joined,delta,request,group=false){
   ({r,p}=joined);({game,w,inputs,cache:frameCache}=r);
   stream=(w.mode==='siege'||w.mode==='city')&&delta===1?(r.stream??=stateFrame.siegeStream()):null;
   net=stream&&w.mode==='siege'&&[1,2].includes(request.net)?request.net:0;
   trace=net&&request.trace===1;ack=ackAt=skips=0;
   version=-1;loading=false;last=Date.now();seq=w.seq;
   seenGround=-1;ledger.attach(p,w);
   socket.send(JSON.stringify({progress:2,treasures:1,tower:1,towerVersion:2,catalog:Atlas.version,group,id:p.id,net,w:stateFrame.publicWorld(w),stores:require('./store.cjs').platforms(ledger.state),privateSelf:require('./kp').self(ledger.state)}));sessions.set(socket,p);
   stats?.attach(account,profile,ledger.state,w.mode,req?.headers?.['user-agent']);
   socialId=ledger.state.publicId;friends.connect(socialId,peer);
   if(!profile.test&&!rate){rate=pace.bind(account,profile.c,ledger.state.play);sizes.set(account,socialId)}
  }
  async function travel(b){
   const city=w.mode==='city';
   const destination=b.mode==='trial'?'duel':b.mode;
   const decline=reason=>{
    loading=false;last=Date.now();
    if(socket.readyState===1)socket.send(JSON.stringify({declined:reason}))
   };
   const climb=b.mode==='tower'&&require('./tower').ready(w,p);
   const allowed=city?townPlan.gateAt(p,.55)?.mode===destination:b.mode==='city'||climb;
   if(!valid(b)||w.war?.winner||!allowed)return decline('gate');
   const stage=b.mode==='tower'?(b.stage===undefined?(climb?w.contest.floor+1:1):b.stage):b.stage;
   if(b.mode==='tower'&&(!Number.isInteger(stage)||stage<1||stage>7||
    (climb?stage!==w.contest.floor+1:stage>require('./tower').unlocked(ledger.state.towerKills))))return decline('gate');
   loading=true;delete inputs[p.id];
   // Keep one account writer and carry the authoritative loadout across every transfer.
   let next;
   try{await journal.wait(account);await ledger.cut();if(leaving)return;next=await lobby.join(b.mode,profile,ledger.state,b.team,stage)}
   catch{return decline('world')}
   if(!next)return decline('full');
   if(leaving||socket.readyState!==1){lobby.leave(next.r,next.p);return}
   friends.remember(socialId);lobby.leave(r,p);
   attach(next,b.delta,b)
  }
  function chat(message){
   if(w.mode!=='city'&&!w.war?.open||typeof message!=='string')return;
   const text=message.normalize('NFC').replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu,' ').replace(/\s+/gu,' ').trim();
   if(!text||text.length>160||!require('./moderation.cjs')(text))return;
   const now=Date.now();
   if(now-lastChat<900)return socket.send(JSON.stringify({slowChat:true}));
   lastChat=now;
   const json=JSON.stringify({chat:{id:p.id,name:p.name,text}});
   for(const [peer,q] of sessions)if(peer.readyState===1&&peer.bufferedAmount<64000&&r.w.players.includes(q)&&(!w.war||Math.hypot(q.x-p.x,q.z-p.z)<=95)&&!friends.muted(q.publicKeyId,socialId))peer.send(json)
  }
  async function leave(){
   if(leaving)return;
   leaving=true;stats?.leave(account,explicit);
   if(rate){rate.close();sizes.delete(account);rate=null}
   if(socialId)friends.disconnect(socialId,peer,explicit);
   sessions.delete(socket);
   if(p){
    lobby.leave(r,p);
    try{await journal.close(account,ledger)}catch{socket.close(4010);return}finally{stats?.retire(account);active.delete(owner)}
    if(socket.readyState===1){
     socket.send(JSON.stringify({saved:true}));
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
    if(!['ka3',Atlas.version].includes(b.catalog))return socket.close(4009,'Update required');
    capabilities={treasures:b.treasures,delta:b.delta,net:b.net,trace:b.trace,socialVersion:b.socialVersion};
    const mode='city';
    if(!valid({...b,mode}))return socket.close(1008);
    if(!standby)profile=verify(b.ticket);
    standby=false;
    if(!profile)return socket.close(4001,'Giriş gerekli');
    // A single login cannot play several characters against each other.
    owner=profile.owner||profile.id;
    if(active.has(owner))return socket.close(4002,'Hesap açık');
    account=profile.id;active.add(owner);
    loading=true;
    let joined;
    async function abandon(){
     if(ledger)await journal.close(account,ledger);
     active.delete(owner)
    }
    try{
     ledger=await journal.connect(account,async()=>{
      const saved=await store.load(account);
      const value=economy.session(store,board,account,profile,saved,data=>{
       if(socket.readyState===1&&!leaving)socket.send(JSON.stringify(data))
      },stats);
      await value.prepare();return value
     });
     if(leaving||socket.readyState!==1)return abandon();
     joined=await lobby.join(mode,profile,ledger.state)
    }
    catch{await abandon();return socket.close(4010,'World unavailable')}
    if(!joined){await abandon();return socket.close(1013,'Dolu')}
    if(leaving||socket.readyState!==1){lobby.leave(joined.r,joined.p);await abandon();return}
    attach(joined,b.delta,b);
    return
   }
   if(b.pickup!==undefined||b.wearHunt!==undefined){
    if(standby||!r||!ledger||!w.players.includes(p))return;
    const room=r,actor=p;
    const answer=(status,item)=>{
     if(!leaving&&p===actor&&room===r&&socket.readyState===1)socket.send(JSON.stringify({huntStatus:status,item,drop:b.pickup,wear:b.wearHunt}))
    };
    if(typeof b.pickup==='string'&&b.pickup.length===36&&b.wearHunt===undefined&&r.ground){
     const code=r.ground.item(b.pickup);answer(await r.ground.take(b.pickup,p,ledger),code)
    }else if(b.pickup===undefined&&typeof b.wearHunt==='string'&&b.wearHunt.length===3&&!wearing&&w.mode==='city'){
     wearing=true;
     try{await ledger.hunt(b.wearHunt,false,b.expectedSlot);answer('worn')}catch{answer('invalid')}finally{wearing=false}
    }else answer('invalid');
    return
   }
   if(b.social)return friends.action(socialId,b.social);
   if(b.redeem)return ledger.redeem(b.redeem);
   if(b.shop)return ledger.operation(b.shop);
   if(b.ranks)return ledger.rank(b.ranks);
   // travel and leave already await the journal and the current account write.
   if(b.leave===true){if(w.mode==='city'){explicit=true;return leave()}return travel({mode:'city',delta:b.delta})}
   if(b.travel===true)return travel(b);
   if(b.chat!==undefined)return chat(b.chat);
   if(b.expedition!==undefined)return; // Ignore retired map controls from stale browser tabs.
   if(b.trial)return; // New encounters always start at a city gate.
   // Delayed controls from the prior room must never steer a city character.
   if((Array.isArray(b)&&net!==2)||(b.seq!=null&&!net))return;
   const a=Array.isArray(b)?{x:b[1],z:b[2],yaw:b[3],k:b[4],id:b[5],jump:b[6]===1}:b.input;
   if(!a||![a.x,a.z,a.yaw].every(v=>Number.isFinite(v)&&Math.abs(v)<1e6))return socket.close(1008);
   last=Date.now();
   rate?.input(a,last);
   if(stats&&(a.x||a.z||a.jump===true||a.dodge===true||Number.isInteger(a.k)&&a.k>=0&&a.k<7))stats.touch(account);
   inputs[p.id]={jump:a.jump===true||inputs[p.id]?.jump,dodge:a.dodge===true||inputs[p.id]?.dodge,x:a.x,z:a.z,yaw:a.yaw,k:Number.isInteger(a.k)?a.k:inputs[p.id]?.k,id:Number.isInteger(a.id)?a.id:0};
   if(net){
    const n=Array.isArray(b)?b[0]:b.seq;
    if(Number.isSafeInteger(n)&&n>0){
     inputs[p.id].seq=n;
     inputs[p.id].at=performance.now()
    }
   }
  });
  // Detach every participant before a new round can accept players.
  socket.finishWar=()=>{
   if(!p||leaving||loading||!w.war?.winner)return;
   friends.remember(socialId);
   const result={winner:w.war.winner,round:w.war.round,team:p.team,kills:p.kills,deaths:p.deaths,assists:p.assists||0};
   if(capabilities.socialVersion===1)result.recent=friends.view(socialId).recent.map(({name,tag})=>({name,tag}));
   if(socket.readyState===1)socket.send(JSON.stringify({result}));
   const room=r;
   if(rate){rate.close();sizes.delete(account);rate=null}
   stats?.leave(account,true);friends.disconnect(socialId,peer);sessions.delete(socket);lobby.leave(room,p);
   loading=true;p=null;
   const written=Promise.resolve(journal.close(account,ledger)).finally(()=>{stats?.retire(account);active.delete(owner)});
   return {room,written,ready(){
    if(socket.readyState!==1)return;
    standby=true;loading=false;last=Date.now();
    socket.send(JSON.stringify({lobby:true,wallet:String(ledger.state.wallet)}))
   }}
  };
  // Record a sequence only after the world has advanced with that input.
  socket.applied=()=>{
   if(!net||!p||leaving||loading)return;
   const input=inputs[p.id];
   if(input?.seq>ack){ack=input.seq;ackAt=input.at}
  };
  socket.step=send=>{
   if(standby){if(Date.now()-last>900000)socket.close(1000);return}
   if(leaving||loading)return;
   const idle=Date.now()-last;
   if(idle>15000||(!p&&idle>6000))return socket.terminate();
   if(!p)return;
   ledger.tick();
   if(count%40===0&&rate){
    const size=friends.groupSize(socialId);rate.sample(w.mode,size,Date.now());stats?.party(account,size)
   }
   if(idle>350)delete inputs[p.id];
   if(!send||socket.readyState!==1)return;
   if(socket.bufferedAmount>Math.max(24000,w.players.length*512)){skips++;stats?.skip();return}
   if(r.ground&&capabilities.treasures===1){
    const packet=r.ground.packet(seenGround);
    if(packet){seenGround=packet[0];socket.send(packet[1])}
   }
   if(stream){
    let data=stream.encode(w,seq,version,net===2);
    if(net){
     const age=ack?Math.round(performance.now()-ackAt):0;
     const meta=trace?[ack,age,Math.round(stepMax*10),Math.round(intervalMax),skips]:[ack,age];
     data=data.slice(0,-1)+','+JSON.stringify(meta)+']'
    }
    socket.send(data);version=stream.version;seq=w.seq;return
   }
   if(!frameCache.has(seq))frameCache.set(seq,stateFrame(w,seq));
   socket.send(frameCache.get(seq));seq=w.seq
  }
 });
 let count=0,stepMax=0,intervalMax=0,previous=performance.now();
 const clock=setInterval(()=>{
  const start=performance.now(),send=++count%3===0;
  intervalMax=Math.max(intervalMax,start-previous);previous=start;
  for(const s of hub.clients)s.step?.(send);
  if(send)stepMax=intervalMax=0;
  if(count%12===0)friends.tick();
  if(count%24000===0)reportPace();
  const sim=performance.now();
  lobby.tick(.025,send);
  stepMax=Math.max(stepMax,performance.now()-sim);
  const ended=[];
  for(const s of hub.clients){
   s.applied?.();
   const entry=s.finishWar?.();if(entry)ended.push(entry)
  }
  stats?.frame(performance.now()-start);
  if(ended.length){
   const room=ended[0].room;
   room.settling=Promise.all([room.save(),...ended.map(e=>e.written)]).then(async()=>{
    room.game.clearPending();room.game.front.reset();room.cache.clear();await room.save();
    room.settling=null;
    for(const e of ended)e.ready()
   })
  }
 },25);
 server.on('close',()=>{clearInterval(clock);clearInterval(sampler)});
 server.shutdown=async()=>{
  reportPace();server.close();
  for(const s of hub.clients)s.close(1001);
  await Promise.all([...lobby.all].map(r=>r.save?.()));
  while(active.size)await new Promise(resolve=>setTimeout(resolve,50));await journal.flush();await friends.flush();
  if(stats)await Promise.race([stats.flush(),new Promise(r=>setTimeout(r,1500).unref())])
 };
 return server
}
if(require.main===module){
 if(!process.env.GAME_ORIGIN)throw Error('GAME_ORIGIN required');
 if(process.env.GAME_ORIGIN==='https://knightarena.vercel.app')throw Error('Staging must not connect to the live world');
 const server=createWorld(process.env.GAME_ORIGIN);
 process.once('SIGTERM',()=>server.shutdown());
 server.listen(Number(process.env.PORT)||8080,'0.0.0.0')
}
module.exports=createWorld;
