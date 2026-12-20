const {createWorld,listen,connect:openSocket}=require('./test-transport.cjs'),assert=require('node:assert/strict'),{once}=require('node:events');
(async()=>{
 const crypto=require('node:crypto'),pair=crypto.generateKeyPairSync('ed25519');
 const records=new Map([['A',{revision:1,np:60,gear:[0,1,2,3,4,5],owned:[0,1,2,3,4,5]}]]);
 const store={classicFixture:true,load:async id=>records.get(id)||{np:0,revision:0},write:async(id,data)=>{records.set(id,data)}};
 let war;const arena=require('./arena'),create=arena.world;
 arena.world=(...args)=>{const g=create(...args);if(g.front)war=g;if(g.w.mode==='city'){const spawn=g.spawn;g.spawn=p=>{spawn(p);p.x=18;p.z=-23}}return g};
 const origin='http://localhost',s=createWorld(origin,pair.publicKey,store);await listen(s);
 const connect=async name=>{
  let socket=openSocket(s,origin);
  await once(socket,'open');const data=Buffer.from(JSON.stringify({id:name,name,c:1,nonce:crypto.randomUUID(),exp:Date.now()+60000})).toString('base64url');
  const ticket=data+'.'+crypto.sign(null,Buffer.from(data),pair.privateKey).toString('base64url');
  const c={socket,w:null,id:0,delta:0,deadline:0,delivery:Promise.resolve()};
  socket.on('message',m=>{
   const packet=JSON.parse(m);
   if(packet.w?.mode==='city'){
    c.crossing=true;socket.send(JSON.stringify({travel:true,mode:'siege',net:name==='A'?2:0,trace:1,team:name==='A'?1:-1,delta:1}));return
   }
   if(packet.w?.mode==='siege'){c.crossing=false;assert.equal(packet.net,name==='A'?2:0)}
   if(c.crossing)return;
   // Ordered delivery with a delayed downlink, including a burst after a stall.
   const now=Date.now();
   c.deadline=Math.max(c.deadline,now+delay+(c.freeze?650:0));c.freeze=false;
   const due=c.deadline;
   c.delivery=c.delivery.then(async()=>{
    if(due>Date.now())await new Promise(r=>setTimeout(r,due-Date.now()));
    if(packet.w){c.w=packet.w;c.id=packet.id}
    else if(packet.result)c.result=packet.result;
    else if(packet.lobby)c.balance=packet.wallet;
    else{
     if(typeof packet[4]==='number')c.delta++;
     if(name==='A'){
      const [ack,age,sim,interval,skip]=packet.at(-1);
      assert(ack>=(c.ack||0)&&ack<=(c.sent||0)&&age>=0&&sim>=0&&interval>=0&&skip>=0);
      c.ack=ack
     }else assert.equal(packet.length,typeof packet[4]==='number'?6:8);
     const next=require('./wire').applySiege(packet,c.w);
     assert(Math.round(next.time*1000)>=Math.round(c.w.time*1000),[next.time,c.w.time]);c.w=next
    }
   })
  });
  socket.send(JSON.stringify({catalog:'ka3',ticket,mode:'siege',team:name==='A'?1:-1,delta:1}));
  return c
 };
 let delay=20;
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const until=async fn=>{for(let i=0;i<200&&!fn();i++)await wait(50);assert(fn())};
 const [a,b]=await Promise.all([connect('A'),connect('B')]);
 for(const round of [1,2,3]){
  delay=[20,90,175][round-1];
  if(round>1)for(const c of [a,b]){
   c.w=null;c.ack=c.sent=0;c.result=null;c.balance=null;c.delta=0;
   c.socket.send(JSON.stringify({catalog:'ka3',mode:'siege',team:c===a?1:-1,delta:1}))
  }
  await until(()=>a.w&&b.w);
  assert.equal(a.w.war.round,round);
  // Keep 20 bots. Shorten only the final assault in this test process.
  const p=war.w.players.find(q=>q.id===a.id),gate=war.front.gates[1];
  for(const bot of war.w.players)if(bot.kind===1)bot.z=bot.team*16;
  Object.assign(p,{x:0,z:-116,peace:0});gate.hp=320;
  for(let i=0;i<120&&!a.result;i++){
   if(round===3&&i===2)a.freeze=true;
   const input=[i+1,0,0,Math.PI,0,gate.id,0];a.sent=i+1;
   setTimeout(()=>a.socket.send(JSON.stringify(input)),delay);
   await wait(120)
  }
  assert(a.result,"Assault did not finish, remaining HP "+gate.hp+" player z "+p.z);
  await until(()=>a.balance!=null&&b.balance!=null);
  assert.equal(a.balance,'60');assert.equal(b.balance,'0');
  assert(a.delta&&b.delta&&a.ack>0);assert.equal(a.result.winner,1);
  console.log('Round',round,'simulated RTT',delay*2,'ms, patches',a.delta,b.delta,'KP',a.balance,b.balance);
  await wait(550)
 }
 a.socket.close();b.socket.close();await s.shutdown()
})().catch(e=>{console.error(e);process.exit(1)})
