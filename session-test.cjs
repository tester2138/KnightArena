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
(async()=>{
 assert.equal((await call('resume')).data.active,false);
 // A cookie belongs to one browser profile. Opening the landing page
 // reveals neither login names nor game tickets, even for remembered users.
 const hero={name:'First',password:crypto.randomUUID(),c:1,landing:true,remember:true};
 const browser1=await call('register','',hero);
 const idOf=name=>crypto.createHash('sha256').update(name.toLowerCase()).digest('hex');
 const firstPath='fighters/v1/'+idOf('First')+'.json';
 // Simulate a production profile and pre-upgrade remembered session.
 const legacy=JSON.parse(db.get(firstPath));delete legacy.slots;legacy.c=1;
 db.set(firstPath,JSON.stringify(legacy));
 const browser2=await call('login','',hero);
 const browser3=await call('register','',{...hero,name:'Second',c:3,remember:false});
 const cookies=[browser1,browser2,browser3].map(r=>{
  assert.deepEqual(r.data,{active:true});
  assert(!r.cookie.includes(hero.name)&&!r.cookie.includes(hero.password));
  return r.cookie.split(';')[0];
 });
 assert.equal(new Set(cookies).size,3);
 assert.equal(browser3.cookie.includes('Max-Age'),false);
 assert.match(browser1.cookie,/Max-Age=31536000/);
 assert.deepEqual((await call('status')).data,{active:false});
 const first={slot:0,account:'First'},second={slot:0,account:'Second'};
 assert.deepEqual((await call('roster',cookies[0])).data.slots,[1,null,null]);
 assert.equal(db.get(firstPath),JSON.stringify(legacy));
 assert.deepEqual((await call('roster',cookies[2])).data.slots,[null,null,null]);
 assert.equal((await call('resume',cookies[2],second)).status,409);
 assert.equal((await call('create',cookies[2],{...second,c:3})).data.c,3);
 for(const [i,cookie] of cookies.entries()){
  assert.deepEqual((await call('status',cookie)).data,{active:true});
  const player=verify((await call('resume',cookie,i===2?second:first)).data.ticket);
  assert.equal(player.name,i===2?'Second':'First');
 }
 const create=(slot,c)=>call('create',cookies[0],{...first,slot,c});
 for(const slot of [-1,3,'1',1.5,null])assert.equal((await create(slot,0)).status,400);
 for(const c of [-1,4,'1',null])assert.equal((await create(1,c)).status,400);
 assert.equal((await create(0,2)).status,409);
 assert.equal((await call('resume',cookies[2],first)).status,409);
 const races=await Promise.all([create(2,0),create(2,3)]);
 assert.deepEqual(races.map(r=>r.status).sort(),[200,409]);
 const third=verify(races.find(r=>r.status===200).data.ticket);
 assert.equal(third.owner,idOf('First'));
 assert.equal((await create(1,2)).status,200);
 const ids=new Set();
 for(const slot of [0,1,2]){
  const p=verify((await call('resume',cookies[1],{...first,slot,c:3,id:'fake'})).data.ticket);
  if(slot===0)assert.equal(p.id,idOf('First'));
  if(slot===2)assert.equal(p.id,third.id);
  ids.add(p.id);assert.equal(p.c,[1,2,third.c][slot])
 }
 assert.equal(ids.size,3);
 assert.deepEqual((await call('roster',cookies[1])).data.slots,[1,2,third.c]);
 console.log('Legacy identity, empty signup, simultaneous creation, all three slots and cross-device tickets OK');
 await call('logout',cookies[0]);
 assert.deepEqual((await call('status',cookies[0])).data,{active:false});
 assert.deepEqual((await call('status',cookies[1])).data,{active:true});
 const report={tag:'0123456789AB',details:'test',reason:'abuse'};
 assert.equal((await call('report','',report)).status,403);
 assert.equal((await call('report',cookies[1],{...report,tag:'invalid'})).status,400);
 const ticket=await call('report',cookies[1],report);
 assert.equal(ticket.status,201);
 assert.equal(JSON.parse(db.get('support/reports/'+ticket.data.receipt+'.json')).reason,'abuse');
 const erasure={...hero,email:'test@example.invalid',confirm:true};
 assert.equal((await call('requestDeletion','',{...erasure,password:'incorrect'})).status,401);
 assert.equal((await call('requestDeletion','',{...erasure,confirm:false})).status,400);
 const receipt=await call('requestDeletion','',erasure);
 assert.equal(receipt.status,202);
 assert.deepEqual((await call('requestDeletion','',erasure)).data,receipt.data);
 const records=[...db.entries()].filter(([key])=>key.startsWith('support/deletion/'));
 assert.equal(records.length,1);
 const record=JSON.parse(records[0][1]);
 assert.equal(record.deadline-record.created,30*86400000);
 assert(!records[0][1].includes(hero.password));
 assert.equal((await call('status',cookies[1])).data.active,true);
 console.log('Private moderation and idempotent password-verified deletion requests OK');
 const epoch=Date.now;
 try{
  Date.now=()=>epoch()+9*3600000;
  assert.deepEqual((await call('status',cookies[2])).data,{active:false});
  assert.deepEqual((await call('status',cookies[1])).data,{active:true});
 }finally{Date.now=epoch}
 console.log('Separate device cookies, private status, local logout and short sessions OK');
 const profile={name:'Test',password:crypto.randomUUID(),c:2,remember:true};
 for(const action of ['register','login']){
  const auth=await call(action,'',profile);
  assert.equal(auth.status,200);
  assert.deepEqual(auth.data,{active:true});
  assert.match(auth.cookie,/^__Host-knight=[a-f0-9]{64}; Path=\/; HttpOnly; Secure; SameSite=Lax; Max-Age=31536000$/);
  const cookie=auth.cookie.split(';')[0];
  const chosen={slot:2,account:'Test',c:2};
  const back=await call(action==='register'?'create':'resume',cookie,chosen);
  assert.equal(verify(back.data.ticket).c,2);
  assert.notEqual(back.data.ticket,(await call('resume',cookie,chosen)).data.ticket);
  const clock=Date.now;
  try{
   Date.now=()=>clock()+2*86400000;
   assert.match((await call('resume',cookie)).cookie,/Max-Age=31536000/)
  }finally{Date.now=clock}
  const out=await call('logout',cookie);
  assert.match(out.cookie,/Max-Age=0$/);
  assert.equal((await call('resume',cookie)).data.active,false)
 }
 const active=(await call('login','',profile)).cookie.split(';')[0],next=crypto.randomUUID();
 const other=(await call('login','',profile)).cookie.split(';')[0];
 assert.equal((await call('password','',{...profile,next})).status,403);
 assert.equal((await call('password',active,{...profile,next:'short'})).status,400);
 assert.equal((await call('password',active,{...profile,next})).data.changed,true);
 for(const prior of [active,other])assert.equal((await call('resume',prior)).data.active,false);
 assert.equal((await call('login','',profile)).status,401);
 assert.equal((await call('login','',{...profile,password:next})).status,429);
 const time=Date.now;
 try{
  Date.now=()=>time()+65000;
  assert.equal((await call('login','',{...profile,password:next})).status,200);
 }finally{Date.now=time}
 console.log('Registration, login, renewal, fresh world tickets and server logout OK')
})().catch(e=>{console.error(e);process.exitCode=1})
