'use strict';
const {WebSocketServer}=require('ws'),{world}=require('./arena'),http=require('node:http');
const stateFrame=require('./wire');
const {remoteStore,writer}=require('./progress');
function createWorld(origin,key,store=remoteStore()){
 const verify=require('./tickets')(key),active=new Set();
 let frameCache=new Map();
 const game=world(),w=game.w,inputs={},sessions=new Map();
 const server=http.createServer((req,res)=>{
  res.setHeader('Content-Type','application/json');
  res.setHeader('Cache-Control','no-store');
  if(req.url==='/progress-key')return res.end(JSON.stringify({key:store.key}));
  res.end(JSON.stringify({progress:1,arena:'Kül Hisarı',players:sessions.size,limit:20}))
 });
 const hub=new WebSocketServer({server,maxPayload:1024,perMessageDeflate:{threshold:512},
  verifyClient:info=>info.origin===origin});
 hub.on('connection',socket=>{
  if(hub.clients.size>24)return socket.close(1013,'Dolu');
  let p,account,seq=0,last=Date.now(),budget=60,until=last+1000;
  socket.on('error',()=>socket.terminate());
  let loading=false,leaving=false,save;
  async function leave(){
   if(leaving)return;
   leaving=true;
   sessions.delete(socket);
   if(p){
    delete inputs[p.id];w.players=w.players.filter(q=>q!==p);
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
   if(!p){
    if(active.size>=20)return socket.close(1013,'Dolu');
    const profile=verify(b.ticket);
    if(!profile)return socket.close(4001,'Giriş gerekli');
    if(active.has(profile.id))return socket.close(4002,'Hesap açık');
    account=profile.id;active.add(account);
    loading=true;
    let saved;
    try{saved=await store.load(account)}
    catch{active.delete(account);return socket.close(4010,'Progress unavailable')}
    if(leaving||socket.readyState!==1){active.delete(account);return}
    loading=false;last=Date.now();
    p=game.add(profile.name,profile.c,0,saved);p.np=saved.np;
    save=writer(store,account,p,saved.revision);
    game.spawn(p);seq=w.seq;
    socket.send(JSON.stringify({progress:1,id:p.id,w:{...w,events:[]}}));sessions.set(socket,p);return
   }
   if(b.leave===true)return leave();
   const a=b.input;
   if(!a||![a.x,a.z,a.yaw].every(v=>Number.isFinite(v)&&Math.abs(v)<1e6))return socket.close(1008);
   last=Date.now();
   inputs[p.id]={x:a.x,z:a.z,yaw:a.yaw,k:Number.isInteger(a.k)?a.k:inputs[p.id]?.k,id:Number.isInteger(a.id)?a.id:0};
   if(Number.isInteger(b.buy)&&b.buy>=0&&b.buy<36)game.buy(p,b.buy)
  });
  socket.step=send=>{
   if(leaving||loading)return;
   const idle=Date.now()-last;
   if(idle>15000||(!p&&idle>6000))return socket.terminate();
   if(!p)return;
   if(send)save();
   if(idle>350)delete inputs[p.id];
   if(!send||socket.bufferedAmount>24000||socket.readyState!==1)return;
   if(!frameCache.has(seq))frameCache.set(seq,stateFrame(w,seq));
   socket.send(frameCache.get(seq));seq=w.seq
  }
 });
 let count=0;
 const clock=setInterval(()=>{
  const send=++count%3===0;if(send)frameCache.clear();
  for(const s of hub.clients)s.step?.(send);
  if(sessions.size)game.tick(.025,inputs)
 },25);
 server.on('close',()=>clearInterval(clock));
 server.shutdown=async()=>{
  server.close();
  for(const s of hub.clients)s.close(1001);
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
