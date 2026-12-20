// Exercise the account handler with isolated in-memory storage and an ephemeral signing key.
const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs');
const db=new Map(),pair=crypto.generateKeyPairSync('ed25519'),verify=require('./tickets')(pair.publicKey);
const storage={
 get:async path=>db.has(path)?{stream:db.get(path),blob:{etag:'current'}}:null,
 put:async(path,data,o)=>{assert.equal(o.access,'private');assert(!db.has(path)||o.ifMatch==='current');db.set(path,data)},
 del:async path=>db.delete(path)
};
const code=fs.readFileSync('api/account.js','utf8').replaceAll("import('@vercel/blob')",'storage');
const mod={};
new Function('module','require','process','storage',code)(mod,require,{env:{ARENA_SIGNING_KEY:pair.privateKey.export({type:'pkcs8',format:'der'}).toString('base64')}},storage);
const call=async(action,cookie='',body={})=>{
 let result={};
 await mod.exports({method:'POST',headers:{origin:'https://knightarena.vercel.app','content-type':'application/json',cookie},body:{...body,action}},{
  setHeader(k,v){if(k==='Set-Cookie')result.cookie=v},
  status(status){result.status=status;return this},json(data){result.data=data}
 });
 return result
};
(async()=>{
 assert.equal((await call('resume')).data.active,false);
 const profile={name:'Test',password:crypto.randomUUID(),c:2};
 for(const action of ['register','login']){
  const auth=await call(action,'',profile);
  assert.equal(auth.status,200);
  assert.equal(verify(auth.data.ticket).name,'Test');
  assert.match(auth.cookie,/^__Host-knight=[a-f0-9]{64}; Path=\/; HttpOnly; Secure; SameSite=Lax; Max-Age=31536000$/);
  const cookie=auth.cookie.split(';')[0];
  const back=await call('resume',cookie);
  assert.equal(verify(back.data.ticket).c,2);
  assert.notEqual(back.data.ticket,auth.data.ticket);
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
