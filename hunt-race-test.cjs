// Exercise the account handler with isolated in-memory storage and an ephemeral signing key.
const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs');
const db=new Map(),pair=crypto.generateKeyPairSync('ed25519'),verify=require('./tickets')(pair.publicKey);
const storage={
 get:async path=>db.has(path)?{stream:db.get(path),blob:{etag:db.get(path)}}:null,
 put:async(path,data,o)=>{assert.equal(o.access,'private');if(db.has(path)&&o.ifMatch!==db.get(path))throw Object.assign(Error(),{status:412});db.set(path,data)},
 del:async path=>db.delete(path)
};
const code=fs.readFileSync('api/account.js','utf8').replaceAll("import('@vercel/blob')",'storage');
const mod={};
new Function('module','require','process','storage',code)(mod,require,{env:{ARENA_SIGNING_KEY:pair.privateKey.export({type:'pkcs8',format:'der'}).toString('base64')}},storage);
const call=async(action,cookie='',body={})=>{
 let result={};
 await mod.exports({method:'POST',headers:{origin:'https://daggeronline.com','content-type':'application/json',cookie},body:{...body,action}},{
  setHeader(k,v){if(k==='Set-Cookie')result.cookie=v},
  status(status){result.status=status;return this},json(data){result.data=data}
 });
 return result
};
// Only this test process controls the loot roll, spawn positions and storage latency.
// Authentication, kill handling, the two transports, ledger and room transfers are real.
const {once}=require('node:events'),{setTimeout:delay}=require('node:timers/promises');
const {createWorld,listen,connect}=require('./test-transport.cjs');
const hunt=require('./hunt-server.cjs'),rooms=require('./rooms'),{townPlan}=require('./town');
const origin='https://daggeronline.com',saved=new Map(),clients=new Set();
let hold;
let lobby,roll=hunt.scale-1,order=[],graph={revision:0,edges:[],prefs:[]};
const store={
 load:async id=>structuredClone(saved.get(id)||{np:0,revision:0}),
 async write(id,row){
  if(hold&&row.kp?.loot?.[hold.code]===1)await hold.promise;
  assert.equal(row.revision,(saved.get(id)?.revision||0)+1);
  saved.set(id,structuredClone(row))
 },
 social:async q=>{if(q.op==='save')graph=structuredClone(q.value);return {value:structuredClone(graph)}}
};
const realGround=hunt.ground;
hunt.ground=w=>{
 const g=realGround(w,()=>roll),take=g.take;
 g.take=(id,p,ledger)=>{order.push(p.name);return take(id,p,ledger)};
 return g
};
require.cache[require.resolve('./rooms')].exports=(...args)=>lobby=rooms(...args);
const server=createWorld(origin,pair.publicKey,store);
require.cache[require.resolve('./rooms')].exports=rooms;
const users=['Aster','Beryl'].map(name=>({name,password:crypto.randomUUID(),expected:{},look:['','','','']}));
async function enter(u,first){
 const auth=await call(first?'register':'login','',{name:u.name,password:u.password,c:1,remember:true});
 assert.equal(auth.status,200);u.cookie=auth.cookie.split(';')[0];
 const {data:{ticket}}=await call(first?'create':'resume',u.cookie,{account:u.name,slot:0,c:1});
 u.id=verify(ticket).id;
 const s=u.socket=connect(server,origin);clients.add(s);
 const inbox=[];
 s.on('message',data=>{
  const m=JSON.parse(data);
  if(m.privateSelf)u.bag=m.privateSelf;
  if(m.huntStatus||m.ground||m.saved||m.id||m.declined)inbox.push(m)
 });
 u.send=b=>s.send(JSON.stringify(b));
 u.wait=async fn=>{
  for(let i=0;i<500;i++){
   const j=inbox.findIndex(fn);if(j!==-1)return inbox.splice(j,1)[0];
   await delay(10)
  }
  throw Error(u.name+' timeout '+fn+' '+s.readyState+' '+inbox.map(m=>m.declined||m.huntStatus||m.w?.mode))
 };
 await once(s,'open');
 u.send({ticket,mode:'city',catalog:require('./atlas').version,treasures:1,delta:1});
 await arrived(u,'city')
}
async function arrived(u,mode){
 const m=await u.wait(m=>m.id&&m.w.mode===mode);
 const actor=m.w.players.find(p=>p.id===m.id);
 assert.equal(actor.huntSkin||'',u.look.join(''));
 assert.deepEqual(m.privateSelf.loot,u.expected);
 assert(!m.w.players.some(p=>'loot'in p));
 u.room=[...lobby.all].find(r=>r.w.mode===mode&&r.w.players.some(p=>p.name===u.name));
 u.p=u.room.w.players.find(p=>p.name===u.name);
 if(mode==='city')assert.deepEqual([...m.privateSelf.huntLook,''].slice(0,4),u.look)
}
async function leave(u){
 u.send({leave:true});await u.wait(m=>m.saved);
 const closed=once(u.socket,'close');u.socket.close();await closed;
 clients.delete(u.socket);await call('logout',u.cookie);
 assert.equal((await call('status',u.cookie)).data.active,false)
}
async function travel(u,mode){
 if(mode!=='city'){
  const gate=townPlan.gates.find(g=>g.mode===mode);
  Object.assign(u.p,{x:gate.x,z:gate.z+.5})
 }
 u.send({travel:true,mode,team:1,stage:1,delta:1});
 await arrived(u,mode)
}
async function race(mode,beast,code,leader,disconnect=false){
 await Promise.all(users.map(u=>travel(u,mode)));
 const [a,b]=users,r=a.room;assert.equal(r,b.room);
 if(beast===11){
  const den=require('./wildlands').grounds().find(d=>d.id===beast);
  Object.assign(a.p,{x:den.x,z:den.z,peace:100});
  for(let i=0;i<100&&!r.w.players.some(p=>p.beast===beast);i++)await delay(15)
 }
 const npc=r.w.players.find(p=>p.kind>=4&&p.beast===beast);
 assert(npc,'missing monster '+beast);
 for(const [i,u] of users.entries())Object.assign(u.p,{x:npc.x+(i?1:-1),z:npc.z,peace:100});
 const item=require('./hunt-items').byCode.get(code);
 roll=item.pair?hunt.chances.get(item.pair):0;
 r.game.hit(a.p,npc,1e6,0);roll=hunt.scale-1;
 const ids=await Promise.all(users.map(async u=>(await u.wait(m=>m.ground?.some(d=>d.code===code))).ground.find(d=>d.code===code).id));
 assert.equal(ids[0],ids[1]);assert.equal(r.ground.item(ids[0]),code);
 const request={pickup:ids[0]};
 order=[];
 const simultaneous=leader===null;
 hold={code,...Promise.withResolvers()};
 if(simultaneous){a.send(request);b.send(request)}
 else users[leader].send(request);
 // Both sockets contend while the winning storage operation is still pending.
 for(let i=0;!order.length&&i<200;i++)await delay(1);
 if(simultaneous)leader=users.findIndex(u=>u.name===order[0]);
 const first=users[leader],other=users[1-leader];
 assert.equal(order[0],first.name);
 if(!simultaneous)other.send(request);
 if(disconnect){
  const closed=once(first.socket,'close');
  first.socket.close();await closed;clients.delete(first.socket)
 }else first.send(request);
 const status=u=>u.wait(m=>m.drop===ids[0]);
 assert.equal((await status(other)).huntStatus,'gone');
 hold.resolve();hold=null;
 if(disconnect){
  first.expected[code]=1;
  for(let i=0;i<250&&!saved.get(first.id)?.kp.loot[code];i++)await delay(10);
  assert.deepEqual(saved.get(first.id).kp.loot,first.expected);
  await call('logout',first.cookie);
  await travel(other,'city');await enter(first,false);
  console.log(mode,code,'lost socket during write, one grant restored at login');
  return
 }
 const outcomes=[(await status(first)).huntStatus,(await status(first)).huntStatus];
 assert.deepEqual(outcomes.sort(),['gone','taken']);
 first.expected[code]=1;
 for(const u of users){
  assert.deepEqual(u.bag.loot,u.expected);
  assert.deepEqual(saved.get(u.id).kp.loot||{},u.expected)
 }
 await Promise.all(users.map(u=>travel(u,'city')));
 if(simultaneous){
  console.log(mode,code,'same turn sends, first valid arrival',first.name,'one copy');
  return
 }
 first.send({wearHunt:code,expectedSlot:''});
 assert.equal((await first.wait(m=>m.wear===code)).huntStatus,'worn');
 first.look[item.slot]=code;
 assert.deepEqual(first.bag.huntLook,first.look);
 first.send({wearHunt:code,expectedSlot:''});
 assert.equal((await first.wait(m=>m.wear===code)).huntStatus,'invalid','stale wear changed the equipped item');
 assert.deepEqual(first.bag.huntLook,first.look);
 other.send({wearHunt:code,expectedSlot:''});
 assert.equal((await other.wait(m=>m.wear===code)).huntStatus,'invalid');
 console.log(mode,code,first.name,'won once, other and duplicate rejected')
}
async function receiptFailure(){
 const econ=require('./kp-session'),game=require('./arena').world('tower',{floor:1});
 const hero=game.add('Fixture',0),g=realGround(game.w,()=>0);
 const ledger=econ.session(store,econ.standings(store),'fixture',{name:'Fixture',c:0},{np:0,revision:0},()=>{throw Error('notification lost')});
 ledger.attach(hero,game.w);
 const target=game.w.players.find(p=>p.beast===101);
 Object.assign(hero,{x:target.x,z:target.z});game.hit(hero,target,1e6,0);
 const d=JSON.parse(g.packet(-1)[1]).ground[0];
 const result=await g.take(d.id,hero,ledger);
 assert.equal(saved.get('fixture').kp.loot.W01,1);
 assert.equal(result,'taken','a notification failure cannot undo a durable grant');
 assert.equal(g.item(d.id),undefined);
 await ledger.close()
}
(async()=>{

 await listen(server);
 try{
  await receiptFailure();
  console.log("Simulated loss of notification did not reissue the drop");
  await Promise.all(users.map(u=>enter(u,true)));assert.notEqual(users[0].id,users[1].id);
  await race('siege',2,'A09',0);
  await race('tower',103,'D01',0);
  await race('siege',11,'D08',1);
  await race('tower',103,'A01',1);
  await Promise.all(users.map(leave));
  await Promise.all(users.map(u=>enter(u,false)));
  for(const u of users)console.log(u.name,'relogin',u.expected,u.look.join(''));
  await race('siege',10,'N01',null);
  await race('tower',105,'S01',null);
  await race('siege',4,'A10',0,true);
  await Promise.all(users.map(leave))
 }finally{
  hold?.resolve();
  for(const s of clients)s.close();
  await server.shutdown()
 }
})().catch(e=>{console.error(e);process.exitCode=1});
