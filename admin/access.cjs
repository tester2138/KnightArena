'use strict';
const crypto=require('node:crypto');
const derive=require('node:util').promisify(crypto.scrypt);
const {page}=require('./data.cjs');
const cookie='__Host-dagger-admin',ttl=1800;
const authPath='admin/v1/access.json';
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const matches=(a,b)=>a.length===b.length&&crypto.timingSafeEqual(Buffer.from(a),Buffer.from(b));
const opts={N:131072,r:8,p:1,maxmem:192*1024*1024};
const local=new Map();
function throttle(ip,now){
 const window=Math.floor(now/60000);
 if(local.size>2000)local.clear();
 let r=local.get(ip);
 if(r?.window!==window)local.set(ip,r={window,count:0});
 return ++r.count>6;
}
function storage(blob){
 async function get(path){
  const result=await blob.get(path,{access:'private',useCache:false});
  if(!result)return null;
  if(!result.stream)throw Error('Read failed');
  return {value:await new Response(result.stream).json(),etag:result.blob.etag};
 }
 return {
  list:blob.list,read:async path=>(await get(path))?.value,
  auth:()=>get(authPath),
  async save(prior,value){
   if(prior&&!prior.etag)throw Error('Missing validator');
   await blob.put(authPath,JSON.stringify(value),{access:'private',contentType:'application/json',
    addRandomSuffix:false,...(prior?{allowOverwrite:true,ifMatch:prior.etag}:{allowOverwrite:false})});
  }
 };
}
async function handle(req,res,env,connect,fixtures){
 const {host,origin}=req.headers;
 const preview=env.VERCEL_ENV==='preview'&&env.VERCEL_GIT_COMMIT_REF==='staging'&&host==='knightarena.vercel.app';
 const live=env.VERCEL_ENV==='production'&&env.VERCEL_GIT_COMMIT_REF==='main'&&host==='admin.daggeronline.com';
 const send=(code,value={})=>res.status(code).json(value);
 res.setHeader('Cache-Control','private, no-store');
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('X-Robots-Tag','noindex');
 if((!live&&!preview)||req.method!=='POST'||origin!=='https://'+host||req.headers['content-type']!=='application/json')return send(403);
 const config=preview?env.DAGGER_PREVIEW_AUTH:env.DAGGER_ADMIN_AUTH;
 if(!/^[a-f0-9]{32}:[a-f0-9]{64}:[a-f0-9]{64}$/.test(config||''))return send(503);
 const [salt,digest,secret]=config.split(':');
 const signature=value=>crypto.createHmac('sha256',secret).update(host+'|'+value).digest('hex');
 const {action,name,password,cursor}=req.body||{};
 const now=Date.now();
 const set=token=>res.setHeader('Set-Cookie',cookie+'='+token+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+(token?ttl:0));
 const token=(req.headers.cookie||'').split(/;\s*/).find(s=>s.startsWith(cookie+'='))?.slice(cookie.length+1)||'';
 const [random,end,mac]=token.split('.');
 const valid=/^[0-9a-f]{64}\.\d{13}\.[0-9a-f]{64}$/.test(token)&&Number(end)>now&&matches(mac,signature(random+'.'+end));
 try{
  if(action==='login'){
   if(typeof name!=='string'||typeof password!=='string'||name.length>32||!password||password.length>256)return send(400);
   if(throttle(req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||'shared',now))return send(429);
   const db=live?await connect():null;
   const prior=await db?.auth();
   const attempts=(prior?.value.attempts||[]).filter(t=>now-t<300000);
   if(attempts.length>=12)return send(429);
   const key=await derive(password,salt,32,opts);
   if(!matches(key.toString('hex'),digest)||name!=='Kerem'){
    if(db)await db.save(prior,{attempts:[...attempts,now],sessions:prior?.value.sessions||[]});
    return send(401);
   }
   const until=now+ttl*1000;
   const body=crypto.randomBytes(32).toString('hex')+'.'+until;
   const next=body+'.'+signature(body);
   if(db){
    const sessions=(prior?.value.sessions||[]).filter(s=>s.until>now).slice(-4);
    await db.save(prior,{attempts:[],sessions:[...sessions,{id:hash(next),until}]});
   }
   set(next);
   return send(200,{until});
  }
  if(action==='logout')set('');
  if(!valid)return send(401);
  if(!['page','logout','pulse','history','support','lookup'].includes(action))return send(400);
  const db=live?await connect():null;
  const state=await db?.auth();
  if(live&&!state?.value.sessions.some(s=>s.until>now&&s.id===hash(token)))return send(401);
  if(action==='logout'){
   if(db)await db.save(state,{...state.value,sessions:state.value.sessions.filter(s=>s.id!==hash(token))});
   return send(200);
  }
  if(['pulse','history','support'].includes(action)){
   const result=await require('./insights.cjs').insights(action,db,env,preview,now);
   return send(200,{...result,preview,until:Number(end),at:now});
  }
  if(action==='lookup'){
   const nick=typeof name==='string'?name.trim().normalize('NFC'):'';
   if(!nick||nick.length>64)return send(400);
   const norm=s=>s.toLowerCase().replace(/i\u0307|ı/g,'i');
   const found=preview?[...fixtures(null).rows,...fixtures('next').rows].find(r=>norm(r.name)===norm(nick)):
     await require('./data.cjs').lookup(db,hash(norm(nick)),now);
   return send(200,{rows:found?[found]:[],preview,until:Number(end),at:now});
  }
  if(cursor!=null&&(typeof cursor!=='string'||cursor.length>4096))return send(400);
  const data=preview?fixtures(cursor):await page(db,cursor??undefined,now);
  return send(200,{...data,preview,until:Number(end),at:now});
 }catch(e){
  if(e.name==='BlobPreconditionFailedError'||e.status===412)return send(429);
  return send(503);
 }
}
module.exports={handle,storage};
