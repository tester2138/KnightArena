'use strict';
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const {handle,storage}=require('./access.cjs');
const {characterId}=require('./data.cjs');
const {open,rewards}=require('../kp');
const random=n=>crypto.randomBytes(n).toString('hex');
const salt=random(16),password=random(16);
const config=[salt,crypto.scryptSync(password,salt,32,{N:131072,r:8,p:1,maxmem:192*1024*1024}).toString('hex'),random(32)].join(':');
const env={VERCEL_ENV:'production',VERCEL_GIT_COMMIT_REF:'main',DAGGER_ADMIN_AUTH:config};
const live='admin.daggeronline.com',stage='knightarena.vercel.app';
const db=new Map(),owner=random(32),old=random(32),empty=random(32);
const key=id=>'fighters/v1/'+id+'.json';
const profiles=[owner,old,empty].map(id=>({pathname:key(id)}));
db.set(key(owner),{name:'Ada',slots:[1,null,2],hash:'never_serialize',salt});
db.set(key(old),{name:'KAcheckabcdef',c:0});
db.set(key(empty),{name:'New',slots:[null,null,null]});
const source=open({np:7},{c:1,name:'Ada'});
const kp=rewards(source,[{room:'t',order:1,killId:'x',reason:'kill',at:Date.now(),amount:3}]);
db.set('progress/ka3/'+owner+'.json',{kp});
db.set('progress/v1/'+owner+'.json',{np:75});
const third=crypto.createHash('sha256').update('character/v1/'+owner+'/2').digest('hex');
assert.equal(third,characterId(owner,2));
db.set('progress/v1/'+third+'.json',{np:14});
let connections=0,reads=0;
const connect=async()=>{
 connections++;
 return storage({
  list:async args=>{
   assert.equal(args.prefix,'fighters/v1/');
   return args.cursor?{blobs:profiles.slice(1),hasMore:false}:{blobs:profiles.slice(0,1),hasMore:true,cursor:'second'};
  },
  get:async(path,opts)=>{
   assert.equal(opts.useCache,false);reads++;
   return db.has(path)?{stream:Response.json(db.get(path)).body,blob:{etag:'version'}}:null;
  },
  put:async(path,value,opts)=>{
   assert.equal(path,'admin/v1/access.json');
   assert.equal(opts.access,'private');
   if(db.has(path))assert.equal(opts.ifMatch,'version');
   db.set(path,JSON.parse(value));
  }
 });
};
async function call(body,cookie='',host=live,e=env,origin='https://'+host){
 const headers={};
 const req={body,method:'POST',headers:{host,origin,cookie,'content-type':'application/json'}};
 const res={setHeader(k,v){headers[k]=v},status(code){this.code=code;return this},json(data){this.data=data}};
 await handle(req,res,e,connect,require('./demo.cjs'));
 assert.equal(headers['Cache-Control'],'private, no-store');
 return {...res,cookie:headers['Set-Cookie']};
}
(async()=>{
 const login={action:'login',name:'Kerem',password},page={action:'page'};
 assert.equal((await call(page)).code,401);
 assert.equal((await call(login,'',stage)).code,403);
 assert.equal((await call(login,'',live,env,'https://daggeronline.com')).code,403);
 assert.equal((await call(login,'','daggeronline.com')).code,403);
 assert.equal((await call(login,'',live,{...env,DAGGER_ADMIN_AUTH:''})).code,503);
 assert.equal(connections,0);
 assert.equal((await call({...login,name:'kerem'})).code,401);
 assert.equal((await call({...login,password:'invalid'})).code,401);
 const auth=await call(login);
 assert.equal(auth.code,200);
 assert.match(auth.cookie,/HttpOnly; Secure; SameSite=Strict; Max-Age=1800/);
 const token=auth.cookie.split(';')[0];
 assert.equal((await call(page,token+'a')).code,401);
 const start=Date.now;
 try{
  const later=start()+1800001;
  Date.now=()=>later;
  assert.equal((await call(page,token)).code,401);
 }finally{Date.now=start}
 const data=(await call(page,token)).data;
 assert.equal(data.preview,false);
 assert.equal(data.cursor,'second');
 assert.deepEqual(data.rows[0].chars.map(c=>[c.slot,c.wallet,c.play,c.kills]),[[1,10,3,1],[3,14,0,0]]);
 for(const field of [owner,salt,'never_serialize','publicId','receipts','hash','sessions'])assert(!JSON.stringify(data).includes(field));
 const more=await call({...page,cursor:data.cursor},token);
 assert.equal(more.data.rows[0].test,true);
 assert.equal(more.data.rows[0].chars[0].wallet,0);
 assert.equal(more.data.rows[1].chars.length,0);
 db.set('progress/ka3/'+owner+'.json',{kp:{...kp,wallet:9999}});
 assert.equal((await call(page,token)).code,503);
 assert.equal((await call({action:'logout'},token)).code,200);
 assert.equal((await call(page,token)).code,401);
 const prior=reads;
 const preview={VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'staging',DAGGER_PREVIEW_AUTH:config};
 assert.equal((await call(page,token,stage,preview)).code,401);
 const session=await call(login,'',stage,preview);
 assert.equal((await call(page,session.cookie,stage,preview)).data.preview,true);
 for(const action of ['pulse','history','support','lookup']){
  const body={action,name:'Astra'};
  assert.equal((await call(body)).code,401);
  const reply=await call(body,session.cookie,stage,preview);
  assert.equal(reply.code,200);assert(reply.data.preview);
  if(action==='lookup')assert.equal(reply.data.rows.length,1);
  if(action==='history')assert.equal(reply.data.history.series.length,4);
 }
 assert.equal(reads,prior);
 db.set('admin/v1/access.json',{attempts:Array(12).fill(Date.now()),sessions:[]});
 assert.equal((await call(login)).code,429);
 console.log('Admin isolation, session revocation, pagination, migration, balances and redaction passed');
})().catch(err=>{console.error(err);process.exitCode=1});
