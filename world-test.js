const createWorld=require('./world-server'),WebSocket=require('ws'),assert=require('node:assert/strict'),{once}=require('node:events');
(async()=>{
 const origin='http://localhost',s=createWorld(origin);s.listen(0,'127.0.0.1');await once(s,'listening');
 const connect=async name=>{
  let socket=new WebSocket('ws://127.0.0.1:'+s.address().port,{origin});
  await once(socket,'open');socket.send(JSON.stringify({name,c:1}));
  let {id,w}=JSON.parse((await once(socket,'message'))[0]);return {socket,id,w}
 };
 const a=await connect('A'),b=await connect('B');
 assert.equal(b.w.players.filter(p=>p.kind===1).length,12);
 assert.equal(b.w.players.filter(p=>!p.kind).length,2);
 a.socket.send(JSON.stringify({input:{x:1,z:0,yaw:0,k:5,id:b.id}}));
 let state;for(let i=0;i<4;i++)state=JSON.parse((await once(b.socket,'message'))[0]);
 assert(state.players.find(p=>p.id===a.id).shield>0);
 a.socket.close();await once(a.socket,'close');
 for(let i=0;i<2;i++)state=JSON.parse((await once(b.socket,'message'))[0]);
 assert(!state.players.some(p=>p.id===a.id));b.socket.close();s.close();
 console.log('OK shared WS world, two users, 12 bots, skill, disconnect')
})().catch(e=>{console.error(e);process.exit(1)})
