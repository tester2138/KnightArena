// Historical integration test. Both endpoints must be supplied by an isolated lab.
const {LAB_ORIGIN:origin,LAB_SOCKET:url}=process.env;
if(!/^https:\/\/[a-z0-9.-]+\.test$/.test(origin)||!/^wss:\/\/[a-z0-9.-]+\.test$/.test(url))
 throw Error('Use offline staging at knightarena.vercel.app or supply .test lab endpoints');
const assert=require('node:assert/strict'),crypto=require('node:crypto'),WS=require('ws');
const wait=n=>new Promise(r=>setTimeout(r,n));
const account=()=>({name:'QA'+crypto.randomBytes(5).toString('hex'),password:crypto.randomBytes(24).toString('hex'),c:3});
async function connect(user,action='register'){
 const r=await fetch(origin+'/api/account',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({...user,action})});
 if(!r.ok)throw Error('Account HTTP '+r.status);
 const {ticket}=await r.json();
 const s=new WS(url,{origin}),client={s};
 s.on('error',e=>console.error(e.message));
 s.on('open',()=>s.send(JSON.stringify({ticket})));
 s.on('message',raw=>{
  const msg=JSON.parse(raw);
  if(msg.trade||msg.chat)return;
  if(msg.declined)throw Error(msg.declined);
  if(msg.saved){client.ack=msg;return}
  if(msg.w){client.id=msg.id;client.w=msg.w;client.version=msg.progress}
  else client.w=require('./wire').unpack(msg)
 });
 s.on('close',(code,reason)=>{client.closed=code;console.log('Closed',client.id,code,reason.toString().slice(0,50))});
 client.self=()=>client.w.players.find(p=>p.id===client.id);
 client.send=(input={},extra={})=>s.send(JSON.stringify({input:{x:0,z:0,yaw:0,...input},...extra}));
 for(let i=0;i<250&&!client.w&&!client.closed;i++)await wait(100);
 if(!client.w)throw Error('Join failed '+client.closed);
 assert.equal(client.version,1);assert.equal(client.w.mode,'city');
 return client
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
 const user=account(),a=await connect(user),b=await connect(account());
 assert.notEqual(a.id,b.id);
 const seen=(c,d)=>c.w.players.find(p=>p.id===d.id&&p.name===d.self().name);
 await wait(400);assert(seen(a,b)&&seen(b,a));
 assert.equal(a.w.players.filter(p=>p.kind===1).length,20);
 await Promise.all([a,b].map(c=>travel(c,'arena')));await wait(400);assert(seen(a,b)&&seen(b,a));
 console.log('Mutual visibility, 12 residents',a.id,b.id);
 const timer=setInterval(()=>{if(!b.closed)b.send()},150);
 a.send({k:5});await wait(450);assert(seen(b,a).shield>0);
 b.send({k:5});await wait(450);assert(seen(a,b).shield>0);
 console.log('Both shields observed across connections');
 for(let i=0;i<900&&a.self().np<6;i++){
  const p=a.self(),q=a.w.players.filter(t=>t.kind===1&&!t.dead&&!t.peace).sort((u,v)=>Math.hypot(u.x-p.x,u.z-p.z)-Math.hypot(v.x-p.x,v.z-p.z))[0];
  if(q){
   const x=q.x-p.x,z=q.z-p.z,d=Math.hypot(x,z);
   const k=[6,2,1,4,0].find(k=>!p.cd[k]);
   a.send({x:d>8?x/d:0,z:d>8?z/d:0,k,id:q.id,yaw:Math.atan2(x,z)})
  }else a.send();
  await wait(125)
 }
 assert(a.self().np>=3);
 console.log('Earned NP',a.self().np);
 clearInterval(timer);await Promise.all([a,b].map(c=>travel(c,'city')));
 await walk(a,require('./town').townPlan.vendor);
 a.send({},{buy:6});
 for(let i=0;i<25&&!a.self().owned.includes(6);i++)await wait(100);
 assert(a.self().owned.includes(6));
 await wait(400);
 const balance=a.self().np;
 console.log("before exit",balance);await leave(a);await wait(350);assert(!seen(b,a));
 const c=await connect(user,'login');
 console.log("after login",c.self().np,c.self().gear[0]);assert.equal(c.self().np,balance);assert.equal(c.self().gear[0],6);
 assert(c.self().owned.includes(6)&&seen(c,b));console.log('Saved, rejoined, item and balance restored',balance);
 c.s.terminate();await wait(1000);
 const d=await connect(user,'login');
 assert.equal(d.self().np,balance);assert.equal(d.self().gear[0],6);
 assert(seen(d,b));console.log('Abrupt disconnect and second login OK');
 await leave(d);await leave(b)
}
run().then(()=>process.exit(0)).catch(e=>{console.error(e.stack);process.exit(1)})
