'use strict';
const {createWorld,listen,connect}=require('./test-transport.cjs');
const assert=require('node:assert/strict'),{once}=require('node:events'),crypto=require('node:crypto');
const origin='https://daggeronline.com';
const pair=crypto.generateKeyPairSync('ed25519'),saved=new Map();
let graph={revision:0,edges:[],prefs:[]};
const store={load:async id=>saved.get(id)||{np:0,revision:0},write:async(id,data)=>saved.set(id,structuredClone(data)),
 social:async q=>{if(q.op==='save')graph=structuredClone(q.value);return {value:structuredClone(graph)}}};
const server=createWorld(origin,pair.publicKey,store),clients=[];
async function player(n){
 const name='Player'+n,s=connect(server,origin);
 clients.push(s);
 const inbox=[];
 s.on('message',raw=>{
  const p=JSON.parse(raw);
  if(p.w)s.scene=p.w;
  if(Array.isArray(p))s.scene=require('./wire').applySiege(p,s.scene);
  if(p.social)s.view=p.social;
  if(p.chat||p.declined||p.socialError||p.partyEvent||p.id||p.profiles)inbox.push(p)
 });
 const wait=async (label,check)=>{
  for(let i=0;i<250;i++){
   const result=check();if(result)return result;
   await new Promise(r=>setTimeout(r,12))
  }
  throw Error(name+' waiting for '+label+' '+JSON.stringify(inbox.map(v=>v.socialError).filter(Boolean)))
 };
 const pop=check=>{const i=inbox.findIndex(check);if(i>=0)return inbox.splice(i,1)[0]};
 s.packet=(label,check)=>wait(label,()=>pop(check));
 s.until=(label,check)=>wait(label,()=>s.view&&check(s.view));
 s.act=(op,b={})=>s.send(JSON.stringify({social:{op,...b}}));
 await once(s,'open');
 const data=Buffer.from(JSON.stringify({id:name,name,c:1,nonce:crypto.randomUUID(),exp:Date.now()+60000})).toString('base64url');
 const ticket=data+'.'+crypto.sign(null,Buffer.from(data),pair.privateKey).toString('base64url');
 s.send(JSON.stringify({catalog:'ka4',socialVersion:1,ticket,mode:'city'}));
 const first=await s.packet('city',p=>p.id);assert.equal(first.w.mode,'city');assert.equal(first.catalog,'ka4');
 s.tag=await s.until('social',v=>v.you);s.first=first;
 return s
}
(async()=>{
 await listen(server);
 for(let i=0;i<6;i++)await player(i);
 const [a,b,c,d,e,f]=clients;
 assert.equal(f.first.w.players.filter(p=>!p.kind).length,6);
 a.act('request',{tag:b.tag});await b.until('request',v=>v.people.some(p=>p.pending==='in'));
 b.act('accept',{tag:a.tag});await a.until('friends',v=>v.people[0]?.friend);assert(graph.edges[0].friends);
 a.act('create');await a.until('leader',v=>v.party?.leader===a.tag);
 for(const peer of [b,c,d,e]){
  a.act('invite',{tag:peer.tag});const token=await peer.until('invite',v=>v.invite?.token);
  peer.act('join',{token});await peer.until('join',v=>v.party?.leader===a.tag)
 }
 a.act('invite',{tag:f.tag});await a.packet('full',v=>v.socialError==='full');
 a.act('transfer',{tag:b.tag});await b.until('transfer',v=>v.party.leader===b.tag);
 b.act('chat',{text:'Ready'});await e.packet('party chat',v=>v.partyEvent?.text==='Ready');
 // No remote gate, even with a forged count. Walk the real route as three clients.
 a.send(JSON.stringify({travel:true,mode:'tower',stage:1}));
 await a.packet('remote denied',v=>v.declined==='gate');
 const gate=require('./town').townPlan.gates.find(g=>g.mode==='tower');
 const idle=setInterval(()=>{for(const peer of [c,d,e])peer.send(JSON.stringify({input:{x:0,z:0,yaw:0}}))},900);
 try{
  await Promise.all([a,b,f].map(peer=>require('./city-live-helpers.cjs').walk({
   self:()=>peer.scene.players.find(p=>p.id===peer.first.id),
   send:(input={x:0,z:0,yaw:0})=>peer.send(JSON.stringify({input}))
  },gate)))
 }finally{clearInterval(idle)}
 // Enter separately in one party. No client can forge a floor or tally.
 for(const peer of [a,b,f]){
  assert.equal(peer.first.tower,1);
  peer.send(JSON.stringify({travel:true,mode:'tower',stage:7,floor:7,counts:999}));
  await peer.packet('locked floor',v=>v.declined==='gate');
  peer.send(JSON.stringify({travel:true,mode:'tower',stage:1,counts:999}));
  const frame=await peer.packet('tower',v=>v.w?.mode==='tower');
  assert.equal(frame.w.contest.floor,1);assert.equal(frame.w.contest.counts[frame.id],0);
  if(peer===f){
   const [x,y,z]=frame.w.players.filter(p=>!p.kind);
   assert(x.team&&x.team===y.team&&!z.team)
  }
 }
 a.send(JSON.stringify({travel:true,mode:'tower',stage:7,kills:9999}));
 await a.packet('early ascent denied',v=>v.declined==='gate');
 for(const peer of [a,b,f]){
  peer.send(JSON.stringify({travel:true,mode:'city'}));
  await peer.packet('tower exit',v=>v.w?.mode==='city')
 }
 b.act('rally',{mode:'siege',team:-1});
 for(const peer of [a,c,d,e])peer.act('ready',{token:await peer.until('check',v=>v.party?.check?.token)});
 for(const peer of [a,b,c,d,e]){
  const frame=await peer.packet('group siege',v=>v.group);
  assert(frame.w.war.open&&frame.w.war.gate===152);
  assert.equal(frame.w.mode,'siege');assert.equal(frame.w.players.filter(p=>!p.kind&&p.team===-1).length,5)
 }
 a.send(JSON.stringify({expedition:10}));
 a.send(JSON.stringify({travel:true,mode:'siege',team:1}));
 await a.packet('no field transfers',v=>v.declined==='gate');
 a.send(JSON.stringify({chat:'Meet at the gate'}));
 await d.packet('still in range at the red fort',v=>v.chat?.text==='Meet at the gate');
 c.act('chat',{text:'Party trail'});await a.packet('world party chat',v=>v.partyEvent?.text==='Party trail');
 for(const peer of [a,b,c,d,e])peer.send(JSON.stringify({leave:true}));
 for(const peer of [a,b,c,d,e]){
  await peer.packet('returned',v=>v.w?.mode==='city');await peer.until('party retained',v=>v.party?.members.filter(p=>p.mode==='city').length===5)
 }
 assert(!f.view.party);assert(!f.view.invite);console.log('OK production origin, six connections, friendship, 5/5 capacity, transfer, chat, same siege side, return together')
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{for(const s of clients)s.close();await server.shutdown()})
