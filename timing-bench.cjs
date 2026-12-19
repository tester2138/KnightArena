// Loopback only. Exercise the real room clock, ws compression and delta decoding.
// Aggregate timings only. No deployed server, production data or stored accounts.
const ws=require('ws'),crypto=require('node:crypto'),{once}=require('node:events');
const {performance}=require('node:perf_hooks'),assert=require('node:assert/strict');
const wire=require('./wire'),makeRooms=require('./rooms');
const now=()=>performance.now(),samples={};
function add(key,value){(samples[key]??=[]).push(value)}
function measure(obj,key,name){
 const fn=obj[key];
 obj[key]=function(...args){
  const t=now(),result=fn.apply(this,args);add(name,now()-t);return result
 }
}
const createStream=wire.siegeStream;
wire.siegeStream=()=>{
 const stream=createStream();measure(stream,'encode','encodeMs');return stream
};
require.cache[require.resolve('./rooms')].exports=store=>{
 const lobby=makeRooms(store),tick=lobby.tick;let prev;
 lobby.tick=(dt,send)=>{
  const t=now();if(prev)add('tickIntervalMs',t-prev);prev=t;
  tick(dt,send);add('roomMs',now()-t)
 };
 return lobby
};
const send=ws.prototype.send;
ws.prototype.send=function(...args){
 if(this._isServer)add('queueBytes',this.bufferedAmount);
 return send.apply(this,args)
};
async function run(){
 const keys=crypto.generateKeyPairSync('ed25519'),origin='http://localhost';
 const server=require('./world-server')(origin,keys.publicKey,{load:async()=>({np:0,revision:0}),write:async()=>{}});
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const sockets=[],timers=[];let missed=0;
 try{
  for(let i=0;i<2;i++){
   const socket=new ws('ws://127.0.0.1:'+server.address().port,{origin});
   sockets.push(socket);await once(socket,'open');
   const id='Local'+i;
   const data=Buffer.from(JSON.stringify({id,name:id,c:i,nonce:crypto.randomUUID(),exp:Date.now()+60000})).toString('base64url');
   const ticket=data+'.'+crypto.sign(null,Buffer.from(data),keys.privateKey).toString('base64url');
   socket.send(JSON.stringify({ticket,mode:'siege',team:i?-1:1,delta:1}));
   let {w,id:uid}=JSON.parse((await once(socket,'message'))[0]);
   const player=()=>w.players.find(p=>p.id===uid),z=player().z;
   let prev,started=now(),moving=false,ping;
   socket.on('pong',()=>add('roundTripMs',now()-ping));
   socket.on('message',bytes=>{
    const t=now(),prior=w;
    w=wire.applySiege(JSON.parse(bytes),prior);
    add('decodeMs',now()-t);
    if(prev){
     add('arrivalMs',t-prev);
     const span=Math.round((w.time-prior.time)*1000);
     add('simulationMs',span);if(span>75)missed++
    }
    prev=t;
    if(!moving&&player().z!==z){add('firstMovementMs',t-started);moving=true}
   });
   const step=()=>socket.send(JSON.stringify({input:{x:0,z:i?1:-1,yaw:0}}));
   step();timers.push(setInterval(step,100),setInterval(()=>{ping=now();socket.ping()},500))
  }
  await new Promise(r=>setTimeout(r,15500));
  assert.equal(samples.firstMovementMs?.length,2);
  for(const [k,list] of Object.entries(samples)){
   list.sort((a,b)=>a-b);
   console.log(k,list.length,...[.5,.95,.99,1].map(p=>+list[Math.ceil(list.length*p)-1].toFixed(3)))
  }
  console.log('simulation intervals over 75 ms:',missed)
 }finally{
  timers.forEach(clearInterval);
  sockets.forEach(s=>s.close());
  await server.shutdown()
 }
}
run().catch(error=>{console.error(error);process.exitCode=1})
