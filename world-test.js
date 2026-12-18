const createWorld=require('./world-server'),WebSocket=require('ws'),assert=require('node:assert/strict'),{once}=require('node:events');
(async()=>{
 const crypto=require('node:crypto'),pair=crypto.generateKeyPairSync('ed25519');
 const origin='http://localhost',s=createWorld(origin,pair.publicKey);s.listen(0,'127.0.0.1');await once(s,'listening');
 const connect=async name=>{
  let socket=new WebSocket('ws://127.0.0.1:'+s.address().port,{origin});
  await once(socket,'open');const data=Buffer.from(JSON.stringify({id:name,name,c:1,nonce:crypto.randomUUID(),exp:Date.now()+60000})).toString('base64url');
  const ticket=data+'.'+crypto.sign(null,Buffer.from(data),pair.privateKey).toString('base64url');
  socket.send(JSON.stringify({ticket,c:3}));
  let {id,w}=JSON.parse((await once(socket,'message'))[0]);assert.equal(w.players.find(q=>q.id===id).c,1);return {socket,id,w}
 };
 const a=await connect('A'),b=await connect('B');
 assert.equal(b.w.players.filter(p=>p.kind===1).length,12);
 assert.equal(b.w.players.filter(p=>!p.kind).length,2);
 a.socket.send(JSON.stringify({input:{x:1,z:0,yaw:0,k:5,id:b.id}}));
 let state;for(let i=0;i<4;i++)state=require('./wire').unpack(JSON.parse((await once(b.socket,'message'))[0]));
 assert(state.players.find(p=>p.id===a.id).shield>0);
 a.socket.close();await once(a.socket,'close');
 for(let i=0;i<2;i++)state=require('./wire').unpack(JSON.parse((await once(b.socket,'message'))[0]));
 assert(!state.players.some(p=>p.id===a.id));b.socket.close();s.close();
 console.log('OK shared WS world, two users, 12 bots, skill, disconnect')
})().catch(e=>{console.error(e);process.exit(1)})
