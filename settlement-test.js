const createWorld=require('./world-server'),WebSocket=require('ws'),assert=require('node:assert/strict'),{once}=require('node:events');
(async()=>{
 const crypto=require('node:crypto'),pair=crypto.generateKeyPairSync('ed25519');
 const records=new Map([['A',{revision:1,np:60}]]);
 const store={load:async id=>records.get(id)||{np:0,revision:0},write:async(id,data)=>{records.set(id,data)}};
 let unblock,war;
 const delayed=new Promise(resolve=>unblock=resolve);
 const put=store.write;
 store.write=async(id,v)=>{if(id==='A')await delayed;await put(id,v)};
 const arena=require('./arena'),create=arena.world;
 arena.world=(...args)=>{const g=create(...args);if(g.front)war=g;if(g.w.mode==='city'){const spawn=g.spawn;g.spawn=p=>{spawn(p);p.x=18;p.z=-23}}return g};
 const origin='http://localhost',s=createWorld(origin,pair.publicKey,store);s.listen(0,'127.0.0.1');await once(s,'listening');
 const connect=async name=>{
  let socket=new WebSocket('ws://127.0.0.1:'+s.address().port,{origin});
  await once(socket,'open');const data=Buffer.from(JSON.stringify({id:name,name,c:1,nonce:crypto.randomUUID(),exp:Date.now()+60000})).toString('base64url');
  const ticket=data+'.'+crypto.sign(null,Buffer.from(data),pair.privateKey).toString('base64url');
  socket.send(JSON.stringify({ticket,mode:'siege',team:name==='C'?-1:1}));
  assert.equal(JSON.parse((await once(socket,'message'))[0]).w.mode,'city');
  socket.send(JSON.stringify({travel:true,mode:'siege',team:name==='C'?-1:1}));
  let id,w;do{({id,w}=JSON.parse((await once(socket,'message'))[0]))}while(!w);assert.equal(w.players.find(q=>q.id===id).c,1);return {socket,id,w}
 };
 const peers=await Promise.all(['A','B','C'].map(connect));
 for(const c of peers){
  c.messages=[];
  c.socket.on('message',m=>{const v=JSON.parse(m);if(v.w?.mode==='city')c.socket.send(JSON.stringify({travel:true,mode:'siege',team:-1}));else c.messages.push(v)})
 }
 const wait=async condition=>{
  for(let i=0;i<100&&!condition();i++)await new Promise(resolve=>setTimeout(resolve,20));
  assert(condition())
 };
 const p=war.w.players.find(q=>q.name==='B');p.z=-116;
 war.hit(p,war.front.gates[1],300000,0);
 await wait(()=>peers.every(c=>c.messages.some(m=>m.result)));
 assert.deepEqual(peers.map(c=>c.messages.find(m=>m.result).result.bonus),[500,500,0]);
 await new Promise(resolve=>setTimeout(resolve,170));
 assert(peers.every(c=>!c.messages.some(m=>m.lobby)));
 unblock();
 await wait(()=>peers.every(c=>c.messages.some(m=>m.lobby)));
 assert.equal(records.get('A').np,560);assert.equal(records.get('B').np,500);
 for(const c of peers)c.socket.send(JSON.stringify({mode:'siege',team:-1}));
 await wait(()=>peers.every(c=>c.messages.some(m=>m.w)));
 for(const c of peers){
  const {w,id}=c.messages.find(m=>m.w),self=w.players.find(q=>q.id===id);
  assert.equal(w.war.round,2);assert.equal(w.war.winner,0);
  assert.equal(self.team,-1);assert.equal(self.np,c.messages.find(m=>m.lobby).np);
  c.socket.close()
 }
 await s.shutdown();
 console.log('OK 3 clients, delayed save barrier, two winners and one loser, city re-entry and saved balances')
})().catch(e=>{console.error(e);process.exit(1)})
