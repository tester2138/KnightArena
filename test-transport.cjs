// Default to a real loopback connection. In restricted environments exercise
// the same world handlers and JSON messages without listening on a port.
const ws=require('ws'),{EventEmitter,once}=require('node:events');
const memory=process.env.KA_TEST_TRANSPORT==='memory';
let hub;
const Server=ws.WebSocketServer;
if(memory)ws.WebSocketServer=class extends EventEmitter{
 constructor(){super();this.clients=new Set();hub=this}
};
const createWorld=require('./world-server');
ws.WebSocketServer=Server;
async function listen(server){
 if(memory)return;
 server.listen(0,'127.0.0.1');await once(server,'listening')
}
function connect(server,origin){
 if(!memory)return new ws('ws://127.0.0.1:'+server.address().port,{origin});
 const client=new EventEmitter(),peer=new EventEmitter();
 for(const [a,b] of [[client,peer],[peer,client]]){
  a.readyState=1;a.bufferedAmount=0;
  a.send=raw=>setImmediate(()=>{if(b.readyState===1)b.emit('message',Buffer.from(raw))});
  a.close=()=>{
   if(a.readyState!==1)return;
   a.readyState=b.readyState=3;hub.clients.delete(peer);
   setImmediate(()=>{a.emit('close');b.emit('close')})
  }
 }
 hub.clients.add(peer);hub.emit('connection',peer);
 setImmediate(()=>client.emit('open'));
 return client
}
module.exports={createWorld,listen,connect};
