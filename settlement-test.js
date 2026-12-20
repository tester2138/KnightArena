const {createWorld,listen,connect:openSocket}=require('./test-transport.cjs'),assert=require('node:assert/strict'),{once}=require('node:events');
(async()=>{
 const crypto=require('node:crypto'),pair=crypto.generateKeyPairSync('ed25519');
 const records=new Map([['A',{revision:1,np:60,gear:[0,1,2,3,4,5],owned:[0,1,2,3,4,5]}]]);
 const store={classicFixture:true,load:async id=>records.get(id)||{np:0,revision:0},write:async(id,data)=>{records.set(id,data)}};
 let unblock,war;
 const delayed=new Promise(resolve=>unblock=resolve);
 const put=store.write;
 store.write=async(id,v)=>{if(id==='A'&&v.kp.play>0)await delayed;await put(id,v)};
 const arena=require('./arena'),create=arena.world;
 arena.world=(...args)=>{const g=create(...args);if(g.front)war=g;if(g.w.mode==='city'){const spawn=g.spawn;g.spawn=p=>{spawn(p);p.x=18;p.z=-23}}return g};
 const origin='http://localhost',s=createWorld(origin,pair.publicKey,store);await listen(s);
 const connect=async name=>{
  let socket=openSocket(s,origin);
  await once(socket,'open');const data=Buffer.from(JSON.stringify({id:name,name,c:1,nonce:crypto.randomUUID(),exp:Date.now()+60000})).toString('base64url');
  const ticket=data+'.'+crypto.sign(null,Buffer.from(data),pair.privateKey).toString('base64url');
  socket.send(JSON.stringify({catalog:'ka3',ticket,mode:'siege',team:name==='C'?-1:1}));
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
 const attacker=war.w.players.find(q=>q.name==='A'),victim=war.w.players.find(q=>q.name==='C');
 attacker.z=1;victim.z=-1;attacker.peace=victim.peace=0;war.hit(attacker,victim,9999,0);assert(victim.dead);
 war.hit(p,war.front.gates[1],300000,0);
 await wait(()=>peers.every(c=>c.messages.some(m=>m.result)));
 assert.deepEqual(peers.map(c=>c.messages.find(m=>m.result).result.team),[1,1,-1]);
 await new Promise(resolve=>setTimeout(resolve,170));
 assert(peers.every(c=>!c.messages.some(m=>m.lobby)));
 unblock();
 await wait(()=>peers.every(c=>c.messages.some(m=>m.lobby)));
 assert.equal(records.get('A').kp.wallet,63);assert.equal(records.get('B').kp.wallet,0);
 for(const c of peers)c.socket.send(JSON.stringify({catalog:'ka3',mode:'siege',team:-1}));
 await wait(()=>peers.every(c=>c.messages.some(m=>m.w)));
 for(const c of peers){
  const {w,id,privateSelf}=c.messages.find(m=>m.w),self=w.players.find(q=>q.id===id);
  assert.equal(w.war.round,2);assert.equal(w.war.winner,0);
  assert.equal(self.team,-1);assert.equal(privateSelf.wallet,c.messages.find(m=>m.lobby).wallet);
  c.socket.close()
 }
 await s.shutdown();
 console.log('OK 3 clients, delayed save barrier, two winners and one loser, city re-entry and saved balances')
})().catch(e=>{console.error(e);process.exit(1)})
