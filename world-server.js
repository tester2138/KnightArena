'use strict';
const {WebSocketServer}=require('ws'),http=require('node:http');
const stateFrame=require('./wire');
const {remoteStore,writer}=require('./progress');
function createWorld(origin,key,store=remoteStore()){
 const verify=require('./tickets')(key),active=new Set();
 const lobby=require('./rooms')(store),sessions=new Map();
 const server=http.createServer((req,res)=>{
  res.setHeader('Content-Type','application/json');
  res.setHeader('Cache-Control','no-store');
  if(req.url==='/progress-key')return res.end(JSON.stringify({key:store.key}));
  res.end(JSON.stringify({progress:1,arena:'Kül Hisarı',players:sessions.size,limit:20,modes:['arena','duel','trial','siege'],siege:[...lobby.all].find(r=>r.game.front)?.size||0}))
 });
 const hub=new WebSocketServer({server,maxPayload:1024,perMessageDeflate:{threshold:512},
  verifyClient:info=>info.origin===origin});
 hub.on('connection',socket=>{
  let r,w,game,inputs,frameCache,stream,version;
  let p,profile,standby=false,account,seq=0,last=Date.now(),budget=60,until=last+1000;
  socket.on('error',()=>socket.terminate());
  let loading=false,leaving=false,save;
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
    const mode=b.mode??'arena';
    if(!['arena','siege','duel','trial'].includes(mode)||mode==='siege'&&![1,-1].includes(b.team)||
       mode==='trial'&&(!Number.isInteger(b.stage)||b.stage<0||b.stage>4))return socket.close(1008);
    if(!standby)profile=verify(b.ticket);
    standby=false;
    if(!profile)return socket.close(4001,'Giriş gerekli');
    if(active.has(profile.id))return socket.close(4002,'Hesap açık');
    account=profile.id;active.add(account);
    loading=true;
    let saved;
    try{saved=await store.load(account)}
    catch{active.delete(account);return socket.close(4010,'Progress unavailable')}
    if(leaving||socket.readyState!==1){active.delete(account);return}
    let joined;
    try{joined=await lobby.join(mode,profile,saved,b.team,b.stage)}
    catch{active.delete(account);return socket.close(4010,'World unavailable')}
    if(!joined){active.delete(account);return socket.close(1013,'Dolu')}
    ({r,p}=joined);({game,w,inputs,cache:frameCache}=r);
    if(leaving||socket.readyState!==1){lobby.leave(r,p);active.delete(account);return}
    stream=mode==='siege'&&b.delta===1?(r.stream??=stateFrame.siegeStream()):null;
    version=-1;loading=false;last=Date.now();
    save=writer(store,account,p,saved.revision);
    seq=w.seq;
    socket.send(JSON.stringify({progress:1,id:p.id,w:{...w,events:[]}}));sessions.set(socket,p);return
   }
   if(b.leave===true)return leave();
   if(r.test&&b.trial){
    if(b.trial==='pause'||b.trial==='resume')r.paused=b.trial==='pause';
    if(b.trial==='retry'&&r.test.result)lobby.guardian(r,p,r.test.index);
    if(b.trial==='next'&&r.test.result==='won'&&r.test.index<4)lobby.guardian(r,p,r.test.index+1);
    return
   }
   const a=b.input;
   if(!a||![a.x,a.z,a.yaw].every(v=>Number.isFinite(v)&&Math.abs(v)<1e6))return socket.close(1008);
   last=Date.now();
   inputs[p.id]={jump:a.jump===true||inputs[p.id]?.jump,dodge:a.dodge===true||inputs[p.id]?.dodge,x:a.x,z:a.z,yaw:a.yaw,k:Number.isInteger(a.k)?a.k:inputs[p.id]?.k,id:Number.isInteger(a.id)?a.id:0};
   if(Number.isInteger(b.buy)&&b.buy>=0&&b.buy<36)game.buy(p,b.buy)
  });
  // Detach every participant before a new round can accept players.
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
  while(active.size)await new Promise(resolve=>setTimeout(resolve,50))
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
