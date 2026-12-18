'use strict';
const {WebSocketServer}=require('ws'),{world}=require('./arena'),http=require('node:http');
const stateFrame=require('./wire');
function createWorld(origin,key){
 const verify=require('./tickets')(key),active=new Set();
 let frameCache=new Map();
 const game=world(),w=game.w,inputs={},sessions=new Map();
 const server=http.createServer((req,res)=>{
  res.setHeader('Content-Type','application/json');
  res.end(JSON.stringify({arena:'Kül Hisarı',players:sessions.size,limit:20}))
 });
 const hub=new WebSocketServer({server,maxPayload:1024,perMessageDeflate:{threshold:512},
  verifyClient:info=>info.origin===origin});
 hub.on('connection',socket=>{
  if(hub.clients.size>24)return socket.close(1013,'Dolu');
  let p,account,seq=0,last=Date.now(),budget=60,until=last+1000;
  socket.on('error',()=>socket.terminate());
  socket.on('close',()=>{
   sessions.delete(socket);
   if(p){active.delete(account);delete inputs[p.id];w.players=w.players.filter(q=>q!==p)}
  });
  socket.on('message',raw=>{
   if(Date.now()>until){budget=60;until=Date.now()+1000}
   if(--budget<0)return socket.close(1008);
   let b;try{b=JSON.parse(raw)}catch{return socket.close(1007)}
   if(!b)return socket.close(1007);
   if(!p){
    if(sessions.size>=20)return socket.close(1013,'Dolu');
    const profile=verify(b.ticket);
    if(!profile)return socket.close(4001,'Giriş gerekli');
    if(active.has(profile.id))return socket.close(4002,'Hesap açık');
    account=profile.id;active.add(account);
    p=game.add(profile.name,profile.c);
    game.spawn(p);seq=w.seq;
    socket.send(JSON.stringify({id:p.id,w:{...w,events:[]}}));sessions.set(socket,p);return
   }
   const a=b.input;
   if(!a||![a.x,a.z,a.yaw].every(v=>Number.isFinite(v)&&Math.abs(v)<1e6))return socket.close(1008);
   last=Date.now();
   inputs[p.id]={x:a.x,z:a.z,yaw:a.yaw,k:Number.isInteger(a.k)?a.k:inputs[p.id]?.k,id:Number.isInteger(a.id)?a.id:0};
   if(Number.isInteger(b.buy)&&b.buy>=0&&b.buy<36)game.buy(p,b.buy)
  });
  socket.step=send=>{
   const idle=Date.now()-last;
   if(idle>15000||(!p&&idle>6000))return socket.terminate();
   if(!p)return;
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
 return server
}
if(require.main===module){
 if(!process.env.GAME_ORIGIN)throw Error('GAME_ORIGIN required');
 createWorld(process.env.GAME_ORIGIN).listen(Number(process.env.PORT)||8080,'0.0.0.0')
}
module.exports=createWorld;
