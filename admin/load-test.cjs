'use strict';
// Isolated game process, test keys, synthetic storage. No public network.
const assert=require('node:assert/strict'),crypto=require('node:crypto'),{once}=require('node:events');
const {createWorld,listen,connect}=require('../test-transport.cjs');
const arena=require('../arena'),create=arena.world;
const pair=crypto.generateKeyPairSync('ed25519'),origin='https://metrics.test';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const memory=process.env.KA_TEST_TRANSPORT==='memory';
function ticket(i){
 const id='client'+i;
 const data=Buffer.from(JSON.stringify({name:id,id,aid:i.toString(16).padStart(24,'0'),c:i%4,
  nonce:crypto.randomUUID(),exp:Date.now()+60000})).toString('base64url');
 return data+'.'+crypto.sign(null,Buffer.from(data),pair.privateKey).toString('base64url')
}
async function round(size,enabled){
 const visited=new Set(),clients=[],hist=[],records=new Map();
 arena.world=(...args)=>{
  const game=create(...args),spawn=game.spawn;
  game.spawn=p=>{
   spawn(p);if(p.kind!==0)return;
   const i=Number(p.name.slice(6));
   if(game.w.mode==='city'){
    const gate=i<20&&!visited.has(i);
    p.x=gate?0:18;p.z=gate?-26:-23;visited.add(i)
   }
   if(game.w.mode==='siege')Object.assign(p,{x:i%8-4,z:i%2?1:-1,peace:0})
  };
  return game
 };
 const store={load:async id=>records.get(id)||{revision:0,np:0},write:async(id,row)=>records.set(id,row)};
 if(enabled)store.telemetry=async row=>hist.push(row);
 delete require.cache[require.resolve('../rooms')];const server=createWorld(origin,pair.publicKey,store);
 await listen(server);
 const read=async(url,options={})=>{
  if(!memory)return fetch('http://127.0.0.1:'+server.address().port+'/admin-pulse',options);
  return new Promise(resolve=>server.emit('request',{url:'/admin-pulse',headers:{'x-dagger-pulse':options.headers?.['X-Dagger-Pulse']}},
   {setHeader(){},end(data){resolve(new Response(data,{status:this.statusCode||200}))}}))
 };
 const pulse=async()=>{
  const time=Date.now(),sig=crypto.sign(null,Buffer.from('Dagger:admin:pulse:'+time),pair.privateKey).toString('base64url');
  const res=await read('',{headers:{'X-Dagger-Pulse':time+'.'+sig}});
  assert(res.ok);return res.json()
 };
 try{
  assert.equal((await read()).status,403);
  let arrived=0,arenaCount=0;
  await Promise.all(Array.from({length:size},async(_,i)=>{
   const s=connect(server,origin);clients.push(s);await once(s,'open');
   const send=v=>s.send(JSON.stringify(v));
   let first=true;
   s.on('message',raw=>{
    if(raw[0]!==123)return;
    const b=JSON.parse(raw);
    if(b.declined)throw Error('Travel: '+b.declined);
    if(!b.w)return;
    if(b.w.mode==='city'){
     send({travel:true,mode:first&&i<20?'arena':'siege',delta:1,team:i%2?1:-1});first=false
    }else if(b.w.mode==='arena'){arenaCount++;send({travel:true,mode:'city',delta:1})}
    else if(b.w.mode==='siege'){arrived++;send({input:{x:1,z:0,yaw:0,k:0}})}
   });
   send({catalog:'ka3',ticket:ticket(i),mode:'city',delta:1})
  }));
  for(let i=0;arrived<size&&i<250;i++)await delay(20);
  assert.equal(arrived,size);assert.equal(arenaCount,20);
  for(let i=0;i<12;i++){
   for(const s of clients)s.send(JSON.stringify({input:{x:0,z:i%2?1:-1,yaw:0,k:i%4}}));
   await delay(55)
  }
  if(enabled){
   let p=await pulse();
   for(let i=0;i<25&&p.active<size;i++){await delay(30);p=await pulse()}
   assert.equal(p.online,size);assert.equal(p.active,size);assert.equal(p.modes.siege.active,size);
   if(size===100){
    const result=await require('./insights.cjs').pulse({ARENA_SIGNING_KEY:pair.privateKey.export({type:'pkcs8',format:'der'}).toString('base64')},read);
    assert.equal(result.online,100)
   }
  }
 }finally{
  for(const s of clients)s.close();
  await server.shutdown();arena.world=create
 }
 if(enabled){assert.equal(hist.reduce((s,r)=>s+(r.n.sessions||0),0),size);assert.equal(hist.reduce((s,r)=>s+(r.n.entries_arena||0),0),20)}
}
(async()=>{
 for(const size of [20,50,100]){
  for(let i=0;i<3;i++)for(const flag of [false,true])await round(size,flag);
  console.log('Analytics '+(memory?'memory':'WebSocket loopback')+' '+size+' clients, 3x off/on, city, Arena (20), World PvP bridge, disconnect OK')
 }
})().catch(e=>{console.error(e);process.exit(1)});
