const {createWorld,listen,connect:openSocket}=require('./test-transport.cjs'),assert=require('node:assert/strict'),{once}=require('node:events');
(async()=>{
 const crypto=require('node:crypto'),pair=crypto.generateKeyPairSync('ed25519');
 const records=new Map([['A',{revision:1,np:60,gear:[0,1,2,3,4,5],owned:[0,1,2,3,4,5]}]]);
 const store={load:async id=>records.get(id)||{np:0,revision:0},write:async(id,data)=>{records.set(id,data)}};
 const arena=require('./arena'),create=arena.world;
 arena.world=(...args)=>{const g=create(...args);if(g.w.mode==='city'){const spawn=g.spawn;g.spawn=p=>{spawn(p);p.x=9;p.z=6}}return g};
 const origin='http://localhost',s=createWorld(origin,pair.publicKey,store);await listen(s);
 const connect=async name=>{
  let socket=openSocket(s,origin);
  await once(socket,'open');const data=Buffer.from(JSON.stringify({id:name,name,c:1,nonce:crypto.randomUUID(),exp:Date.now()+60000})).toString('base64url');
  const ticket=data+'.'+crypto.sign(null,Buffer.from(data),pair.privateKey).toString('base64url');
  socket.send(JSON.stringify({catalog:'ka3',ticket,c:3,mode:'arena'}));
  let {id,w,privateSelf}=JSON.parse((await once(socket,'message'))[0]);assert.equal(w.players.find(q=>q.id===id).c,1);return {socket,id,w,privateSelf}
 };
 const a=await connect('A'),b=await connect('B');
 assert.equal(b.w.mode,'city');assert.equal(b.w.players.filter(p=>p.kind===1).length,20);
 assert.equal(b.w.players.filter(p=>!p.kind).length,2);
 assert.equal(a.privateSelf.wallet,'60');assert.equal(b.privateSelf.wallet,'0');
 const shop=async body=>{
  a.socket.send(JSON.stringify({shop:body}));
  for(;;){const m=JSON.parse((await once(a.socket,'message'))[0]);if(m.shop)return m.shop}
 };
 const item={catalogVersion:require('./atlas').version,useLegacy:true,scope:'ITEM',itemId:6,requestId:crypto.randomUUID()};
 const quote=await shop({...item,op:'quote'});
 assert.equal(quote.total,'3');
 const commit={...item,op:'commit',expectedVersion:quote.version,quoteId:quote.quoteId};
 assert.equal((await shop(commit)).self.wallet,'57');
 assert.equal((await shop(commit)).self.wallet,'57');
 assert.equal((await shop({...commit,itemId:7})).status,'conflict');
 assert.equal(records.get('A').kp.receipts.length,1);
 a.socket.send(JSON.stringify({buy:6,input:{x:1,z:0,yaw:0,k:5,id:b.id}}));
 let state;for(let i=0;i<4;i++)state=require('./wire').unpack(JSON.parse((await once(b.socket,'message'))[0]));
 assert(!state.players.find(p=>p.id===a.id).shield);
 const changed=state.players.find(p=>p.id===a.id);
 assert(changed.gear[0]===6&&!('owned' in changed)&&!('wallet' in changed)&&!('np' in changed));
 a.socket.send(JSON.stringify({leave:true}));let ack;do{ack=JSON.parse((await once(a.socket,'message'))[0])}while(!ack.saved);
 assert(!ack.np);a.socket.close();await once(a.socket,'close');
 for(let i=0;i<2;i++)state=require('./wire').unpack(JSON.parse((await once(b.socket,'message'))[0]));
 assert(!state.players.some(p=>p.id===a.id));const again=await connect('A');
 const restored=again.w.players.find(p=>p.id===again.id);
 assert.equal(again.privateSelf.wallet,'57');assert(again.privateSelf.owned.includes(6));assert.equal(restored.gear[0],6);
 assert(again.w.players.some(p=>p.id===b.id));
 again.socket.close();b.socket.close();await s.shutdown();
 console.log('OK shared WS world, two users, 20 residents, merchant, no cast, disconnect')
})().catch(e=>{console.error(e);process.exit(1)})
