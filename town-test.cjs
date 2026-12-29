const assert=require('node:assert/strict'),{EventEmitter,once}=require('node:events');
const {townPlan}=require('./town'),{citizens,world,classes}=require('./arena');
const {applySiege}=require('./wire');
const crypto=require('node:crypto');
const city=world('city'),pop=city.w.players;
assert.equal(pop.length,20);
assert.deepEqual(pop.map(p=>p.name),'Sable Eren Selene Khan Asil Lyn Alp Altair Suna Atlas Talon Dara Bora Idris Ayla Fenris Mira Vega Ember Flint'.split(' '));
assert.equal(new Set(pop.flatMap(p=>p.gear)).size,36);
assert.equal(pop.filter(p=>p.gear.every(id=>Math.floor(id/6)===p.skin)).length,5);
for(const mode of ['city','arena','siege']){
 for(const p of world(mode).w.players.filter(q=>q.kind===1)){
  const citizen=citizens.find(c=>c.name===p.name);
  assert.deepEqual(p.gear,citizen.gear);assert.equal(p.c,citizen.c)
 }
}
const start=pop.map(p=>[p.x,p.z]);
let moving=false;
for(let i=0;i<2400;i++){
 city.tick(.025,{});
 for(const p of pop)assert(!townPlan.blocked(p.x,p.z));
 const count=pop.filter(p=>p.run).length;
 if(count>0&&count<20)moving=true
}
assert(moving&&pop.every((p,i)=>p.x!==start[i][0]||p.z!==start[i][1]));
// Drive the actual server handlers on an isolated transport with a manual clock.
async function test(){
 const ws=require('ws'),original=ws.WebSocketServer;
 let hub,tick;
 ws.WebSocketServer=class extends EventEmitter{constructor(){super();this.clients=new Set();hub=this}};
 const create=require('./world-server');ws.WebSocketServer=original;
 const pair=crypto.generateKeyPairSync('ed25519'),db=new Map();
 const store={load:async id=>db.get(id)||{np:65,revision:0},write:async(id,row)=>db.set(id,row)};
 const interval=global.setInterval;
 global.setInterval=fn=>{tick=fn};
 let server;
 try{server=create('http://localhost',pair.publicKey,store)}finally{global.setInterval=interval}
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 async function join(name,mode='city',owner,denied=false){
  const s=new EventEmitter();s.readyState=1;s.bufferedAmount=0;s.log=[];
  s.close=code=>{s.reason=code;s.readyState=3;s.emit('close');hub.clients.delete(s)};
  s.send=data=>{
   const b=JSON.parse(data);
   if(b.privateSelf)s.self=b.privateSelf;
   if(b.w){s.w=b.w;s.id=b.id}
   else if(Array.isArray(b))s.w=applySiege(b,s.w);
   else s.log.push(b)
  };
  s.post=data=>s.emit('message',JSON.stringify(data));
  s.me=()=>s.w.players.find(p=>p.id===s.id);
  s.input=(x=0,z=0,other={})=>s.post({input:{x,z,yaw:Math.PI,...other}});
  hub.clients.add(s);hub.emit('connection',s);
  const d=Buffer.from(JSON.stringify({name,id:name,owner,c:1,nonce:crypto.randomUUID(),exp:Date.now()+60000})).toString('base64url');
  s.post({catalog:'ka3',mode,delta:1,ticket:d+'.'+crypto.sign(null,Buffer.from(d),pair.privateKey).toString('base64url')});
  await flush();
  if(denied){assert.equal(s.reason,4002);assert(!s.w);return}
  assert.equal(s.w.mode,'city');return s
 }
 const a=await join('Ada'),b=await join('Efe'),c=await join('Tuna','arena');
 const step=n=>{for(let i=0;i<n;i++)tick()};
 c.close();step(6);assert.equal(a.w.players.length,22);
 a.post({chat:'  Selam\nşehir!  ',name:'Efe'});a.post({chat:'flood'});
 assert.deepEqual(b.log,[{chat:{id:a.id,name:'Ada',text:'Selam şehir!'}}]);assert(!c.log.length);
 assert(a.log.at(-1).slowChat);
 a.post({buy:6,input:{x:0,z:0,yaw:0,k:5,jump:true,id:b.id}});step(6);
 assert(a.me().air>0&&!a.me().shield&&!a.self.owned.includes(6)&&a.self.wallet==='65'&&!('owned' in a.me()));
 assert.equal(b.me().hp,classes[1][2]);
 a.post({travel:true,mode:'arena'});assert.equal(a.log.at(-1).declined,'gate');
 const go=async(mode,extra={})=>{a.post({travel:true,mode,delta:1,...extra});await flush();assert.equal(a.w.mode,mode)};
 b.close();
 a.input(1,0);step(72);a.input(0,-1);step(57);a.input();step(6);
 assert(townPlan.nearVendor(a.me()),JSON.stringify([a.me().x,a.me().z]));
 async function trade(itemId,ok){
  const body={scope:'ITEM',catalogVersion:require('./atlas').version,useLegacy:!a.self.owned.includes(itemId),itemId,requestId:crypto.randomUUID(),expectedVersion:a.self.version};
  const send=async op=>{a.post({shop:{...body,op}});await flush();return a.log.at(-1).shop};
  const prior=a.self.wallet;
  if(!a.self.owned.includes(itemId)){
   const q=await send('quote');
   if(q.status==='quote')body.quoteId=q.quoteId
  }
  const reply=await send(a.self.owned.includes(itemId)?'equip':'commit');
  assert.equal(reply.status==='applied',ok,JSON.stringify(reply));
  if(!ok)assert.equal(a.self.wallet,prior);
  step(6)
 }
 await trade(6,true);assert.equal(a.self.wallet,'62');
 a.input(0,1);step(57);a.input(-1,0);step(72);a.input();step(6);
 assert(!townPlan.nearVendor(a.me()));await trade(7,false);
 await trade(0,true);assert.equal(a.me().gear[0],0);await trade(6,true);

 for(const [mode,i] of [['arena',1],['duel',0],['trial',0],['siege',2]]){
  const g=townPlan.gates[i];
  a.input(0,-1);step(Math.round((a.me().z-10)/.3825)*3);
  const dx=g.x-a.me().x;
  a.input(Math.sign(dx),0);step(Math.round(Math.abs(dx)/.3825)*3);
  a.input(0,-1);step(420);a.input();step(6);
  assert.equal(townPlan.gateAt(a.me())?.mode,g.mode,JSON.stringify([a.me().x,a.me().z]));
  await go(mode,{team:1,stage:2});step(6);
  await trade(7,false);await trade(0,false);assert.equal(a.me().gear[0],6);
  if(mode==='trial')assert.equal(a.w.trial.index,2);
  if(mode==='siege')assert.equal(a.me().team,1);
  if(mode==='arena'){a.post({leave:true});await flush();assert.equal(a.w.mode,'city')}
  else await go('city');step(6);assert.equal(a.me().gear[0],6);assert.equal(a.self.wallet,'62')
 }
 await join('Ada·2','city','Ada',true);
 a.close();await flush();assert.equal(db.get('Ada').kp.wallet,62);
 const alt=await join('Ada·2','city','Ada');
 assert.equal(alt.self.wallet,'65');assert.equal(alt.me().gear[0],0);
 await join('Ada','city','Ada',true);
 alt.close();await flush();
 const originalHero=await join('Ada','city','Ada');
 assert.equal(originalHero.self.wallet,'62');assert.equal(originalHero.me().gear[0],6);
 originalHero.close();await flush();
 console.log('One active character per login, separate wallets and equipment, legacy gear preserved');
 server.emit('close');
 console.log('OK 20 citizens, 36 items, shared chat, movement, jump, gates, 4 destinations, return and KP')
}
test().catch(e=>{console.error(e);process.exitCode=1})
