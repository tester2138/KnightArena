const createWorld=require('./world-server'),WebSocket=require('ws'),assert=require('node:assert/strict'),{once}=require('node:events');
(async()=>{
 const crypto=require('node:crypto'),pair=crypto.generateKeyPairSync('ed25519');
 const records=new Map([['A',{revision:1,np:60}]]);
 const store={load:async id=>records.get(id)||{np:0,revision:0},write:async(id,data)=>{records.set(id,data)}};
 const arena=require('./arena'),create=arena.world;
 arena.world=(...args)=>{const g=create(...args);if(g.w.mode==='city'){const spawn=g.spawn;g.spawn=p=>{spawn(p);p.x=9;p.z=6}}return g};
 const origin='http://localhost',s=createWorld(origin,pair.publicKey,store);s.listen(0,'127.0.0.1');await once(s,'listening');
 const connect=async name=>{
  let socket=new WebSocket('ws://127.0.0.1:'+s.address().port,{origin});
  await once(socket,'open');const data=Buffer.from(JSON.stringify({id:name,name,c:1,nonce:crypto.randomUUID(),exp:Date.now()+60000})).toString('base64url');
  const ticket=data+'.'+crypto.sign(null,Buffer.from(data),pair.privateKey).toString('base64url');
  socket.send(JSON.stringify({ticket,c:3,mode:'arena'}));
  let {id,w}=JSON.parse((await once(socket,'message'))[0]);assert.equal(w.players.find(q=>q.id===id).c,1);return {socket,id,w}
 };
 const a=await connect('A'),b=await connect('B');
 assert.equal(b.w.mode,'city');assert.equal(b.w.players.filter(p=>p.kind===1).length,20);
 assert.equal(b.w.players.filter(p=>!p.kind).length,2);
 assert.equal(a.w.players.find(p=>p.id===a.id).np,60);
 assert.equal(b.w.players.find(p=>p.id===b.id).np,0);
 a.socket.send(JSON.stringify({buy:6,input:{x:1,z:0,yaw:0,k:5,id:b.id}}));
 let state;for(let i=0;i<4;i++)state=require('./wire').unpack(JSON.parse((await once(b.socket,'message'))[0]));
 assert(!state.players.find(p=>p.id===a.id).shield);
 const changed=state.players.find(p=>p.id===a.id);
 assert(changed.owned.includes(6)&&changed.np<60);
 a.socket.send(JSON.stringify({leave:true}));let ack;do{ack=JSON.parse((await once(a.socket,'message'))[0])}while(!ack.saved);
 assert.equal(ack.np,changed.np);a.socket.close();await once(a.socket,'close');
 for(let i=0;i<2;i++)state=require('./wire').unpack(JSON.parse((await once(b.socket,'message'))[0]));
 assert(!state.players.some(p=>p.id===a.id));const again=await connect('A');
 const restored=again.w.players.find(p=>p.id===again.id);
 assert.equal(restored.np,changed.np);assert.equal(restored.gear[0],6);
 assert(again.w.players.some(p=>p.id===b.id));
 again.socket.close();b.socket.close();s.close();
 console.log('OK shared WS world, two users, 20 residents, merchant, no cast, disconnect')
})().catch(e=>{console.error(e);process.exit(1)})
