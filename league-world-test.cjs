const assert=require('node:assert/strict'),{EventEmitter,once}=require('node:events');
const {townPlan}=require('./town'),{citizens,world,classes}=require('./arena');
const {applySiege}=require('./wire');
const crypto=require('node:crypto');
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
 async function join(name,mode='city'){
  const s=new EventEmitter();s.readyState=1;s.bufferedAmount=0;s.log=[];
  s.close=()=>{s.readyState=3;s.emit('close');hub.clients.delete(s)};
  s.send=data=>{
   const b=JSON.parse(data);
   if(b.w){s.w=b.w;s.id=b.id}
   else if(Array.isArray(b))s.w=applySiege(b,s.w);
   else s.log.push(b)
  };
  s.post=data=>s.emit('message',JSON.stringify(data));
  s.me=()=>s.w.players.find(p=>p.id===s.id);
  s.input=(x=0,z=0,other={})=>s.post({input:{x,z,yaw:Math.PI,...other}});
  hub.clients.add(s);hub.emit('connection',s);
  const d=Buffer.from(JSON.stringify({name,id:name,c:1,nonce:crypto.randomUUID(),exp:Date.now()+60000})).toString('base64url');
  s.post({mode,realmVersion:32,delta:1,ticket:d+'.'+crypto.sign(null,Buffer.from(d),pair.privateKey).toString('base64url')});
  await flush();assert.equal(s.w.mode,'city');return s
 }
 const six=await Promise.all(Array.from({length:6},(_,i)=>join('Team'+i)));
 const data=s=>s.log.findLast(v=>v.realm).realm;
 const step=n=>{for(let i=0;i<n;i++)tick()};
 const [a,b]=six;
 a.post({realm:{op:'list',price:3,ore:1}});await flush();
 assert.equal(data(b).offers[0].mine,false);
 for(const s of six){
  const g=townPlan.gates[1],dx=-s.me().x;
  s.input(Math.sign(dx),0);step(Math.round(Math.abs(dx)/.1275));
  s.input(0,-1);step(390);s.input();step(6);
  assert.equal(townPlan.gateAt(s.me()),g);
  s.post({travel:true,mode:'ranked'});await flush();assert.equal(s.w.mode,'ranked')
 }
 step(210);
 for(const s of six){
  assert.equal(s.w.players.length,6);assert.equal(s.w.players.filter(p=>p.team===1).length,3);
  assert(s.w.contest.start<=s.w.time)
 }
 const side=a.me().team,win=six.find(s=>s.me().team!==side);
 a.post({travel:true,mode:'city'});await flush();step(6);
 assert.equal(win.w.contest.side,-side);
 assert.equal(data(a).self.points,980);
 win.post({travel:true,mode:'city'});await flush();
 assert.equal(data(win).self.points,1024);
 assert.equal(data(win).self.gold,12);
 a.close();
 win.post({realm:{op:'take',id:data(win).offers[0].id,price:3}});await flush();
 assert.equal(data(win).self.gold,9);
 assert.equal(data(win).self.ore[1],2);
 const seller=await join('Team0');
 assert.equal(data(seller).self.gold,3);
 assert.equal(data(seller).offers.length,0);
 for(const s of Array.from(hub.clients))s.close();
 await flush();server.emit('close');
 console.log('OK 6 signed clients, gate, ranked forfeit, offline seller, purchase, persisted payout')
}
test().catch(e=>{console.error(e);process.exitCode=1})
