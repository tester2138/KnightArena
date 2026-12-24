// Historical integration test. Both endpoints must be supplied by an isolated lab.
const {LAB_ORIGIN:origin,LAB_SOCKET:url}=process.env;
if(!/^https:\/\/[a-z0-9.-]+\.test$/.test(origin)||!/^wss:\/\/[a-z0-9.-]+\.test$/.test(url))
 throw Error('Use offline staging at knightarena.vercel.app or supply .test lab endpoints');
const assert=require('node:assert/strict'),crypto=require('node:crypto'),WS=require('ws');
const wait=n=>new Promise(r=>setTimeout(r,n));
const account=()=>({name:'QA'+crypto.randomBytes(5).toString('hex'),password:crypto.randomBytes(24).toString('hex'),c:3});
async function connect(user,action='register',mode='siege',team=1,stage=0){
 const r=await fetch(origin+'/api/account',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({...user,action})});
 if(!r.ok)throw Error('Account HTTP '+r.status);
 const {ticket}=await r.json();
 const s=new WS(url,{origin}),client={s};
 s.on('error',e=>console.error(e.message));
 s.on('open',()=>s.send(JSON.stringify({ticket,mode:'city',delta:1})));
 s.on('message',raw=>{
  const msg=JSON.parse(raw);
  if(msg.trade||msg.chat)return;
  if(msg.declined)throw Error(msg.declined);
  if(msg.saved){client.ack=msg;return}
  if(msg.w){client.id=msg.id;client.w=msg.w;client.version=msg.progress}
  else {if(typeof msg[4]==='number')client.delta=true;client.w=require('./wire').applySiege(msg,client.w)}
 });
 s.on('close',(code,reason)=>{client.closed=code;console.log('Closed',client.id,code,reason.toString().slice(0,50))});
 client.self=()=>client.w.players.find(p=>p.id===client.id);
 client.send=(input={},extra={})=>s.send(JSON.stringify({input:{x:0,z:0,yaw:0,...input},...extra}));
 for(let i=0;i<250&&!client.w&&!client.closed;i++)await wait(100);
 if(!client.w)throw Error('Join failed '+client.closed);
 assert.equal(client.version,1);assert.equal(client.w.mode,'city');
 await travel(client,mode,{team,stage});return client
}
const {travel,walk}=require('./city-live-helpers.cjs');
async function leave(c){
 if(c.w.mode!=='city')await travel(c,'city');
 c.s.send(JSON.stringify({leave:true}));
 for(let i=0;i<300&&!c.closed&&!c.ack;i++)await wait(100);
 assert(c.ack?.saved,'No save acknowledgement');
 console.log('Save acknowledged',c.ack.np);
 c.s.close(1000)
}
async function run(){
 assert(process.argv.includes('--live'));
 const A=account(),B=account();
 const seen=(a,b)=>a.w.players.some(q=>q.id===b.id&&q.name===b.self().name);
 async function two(mode,action='login'){
  const [a,b]=await Promise.all([connect(A,action,mode,1),connect(B,action,mode,-1)]);
  for(let i=0;i<60&&(!seen(a,b)||!seen(b,a));i++){
   a.send();b.send();await wait(100)
  }
  console.log(mode,'players',a.id,b.id,'peers',seen(a,b),seen(b,a));
  assert.equal(a.w.mode,mode);assert.equal(b.w.mode,mode);
  assert(seen(a,b)&&seen(b,a));console.log(mode,'reciprocal visibility');
  return [a,b]
 }
 const army=await two('siege','register');
 for(const [i,c] of army.entries()){
  const t=i?-1:1;
  assert.equal(c.self().team,t);assert(c.self().z*t>118);
  assert.equal(c.w.players.filter(q=>q.kind===1&&q.team===t).length,10);
  const gate=c.w.players.find(q=>q.kind===3&&q.team===t);
  assert.equal(gate.maxHP,300000);assert(gate.hp>0);
  console.log('Team',t,'spawn',c.self().z,'gate',gate.hp,'round',c.w.war.round)
 }
 army[0].send({jump:true});
 for(let j=0;j<50&&!army[1].w.players.find(p=>p.id===army[0].id)?.air;j++)await wait(30);
 assert(army[1].w.players.find(p=>p.id===army[0].id)?.air>0);
 console.log('Remote jump visible');
 for(let i=0;i<26;i++){
  for(const c of army)c.send({x:Math.abs(c.self().x)>.6?-Math.sign(c.self().x)*.25:0,z:-c.self().team});
  await wait(130)
 }
 await wait(500);
 for(const c of army){
  assert(c.delta);assert(c.self().z*c.self().team<118);
  const other=army.find(o=>o!==c);
  assert(other.w.players.find(q=>q.id===c.id).z*c.self().team<118)
 }
 console.log('Both crossed the correct gate as seen by the other client');
 await Promise.all(army.map(leave));
 const duel=await two('duel');assert.equal(duel[0].w.players.length,2);
 await Promise.all(duel.map(leave));
 const solo=await connect(A,'login','trial',1,2);assert.equal(solo.w.trial.index,2);
 await wait(350);assert(solo.w.trial.elapsed>0);
 await leave(solo);
 const arena=await two('arena');assert.equal(arena[0].w.players.filter(q=>q.kind===1).length,12);
 await Promise.all(arena.map(leave));
 const back=await connect(A,'login','siege',-1);
 assert.equal(back.self().team,-1);assert(back.self().z< -118);
 await leave(back);console.log('Passed all modes and changed sides on re-entry')
}
run().catch(e=>{console.error(e);process.exit(1)})
