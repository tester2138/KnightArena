const crypto=require('node:crypto');
const derive=require('node:util').promisify(crypto.scrypt);
const limits=new Map();
function limited(key,limit){
 const now=Date.now();
 if(limits.size>5000)for(const [k,v] of limits)if(v.end<now)limits.delete(k);
 let row=limits.get(key);
 if(!row||row.end<now)limits.set(key,row={end:now+60000,count:0});
 return ++row.count>limit
}
const cookieName='__Host-knight',lifetime=365*86400;
function cookie(res,token='',remember=true){
 res.setHeader('Set-Cookie',cookieName+'='+token+'; Path=/; HttpOnly; Secure; SameSite=Lax'+(!token?'; Max-Age=0':remember?'; Max-Age='+lifetime:''))
}
const sessionPath=token=>'sessions/v1/'+crypto.createHash('sha256').update(token).digest('hex')+'.json';
const options={access:'private',addRandomSuffix:false,contentType:'application/json'};
const validClass=c=>Number.isInteger(c)&&c>=0&&c<4;
// Legacy profiles keep their exact storage key. Do not copy, rename or reset any ledger.
function characters(profile){
 const slots=Object.hasOwn(profile,'slots')?profile.slots:[profile.c,null,null];
 if(!Array.isArray(slots)||slots.length!==3||slots.some(c=>c!==null&&!validClass(c))||
    validClass(profile.c)&&slots[0]!==profile.c)throw Error('Invalid character record');
 return slots
}
function characterId(owner,slot){
 return slot===0?owner:crypto.createHash('sha256').update('character/v1/'+owner+'/'+slot).digest('hex')
}
// The separator cannot occur in a login name, so these aliases never collide with legacy names.
const characterName=(name,slot)=>slot===0?name:name+'·'+(slot+1);
function actorKey(id,profile){
 return profile.aid||crypto.createHash('sha256').update('analytics/v1/'+id+'/'+profile.salt).digest('hex').slice(0,24)
}
function admit(res,{id,owner,name,c,slot,aid,registeredAt,excluded},key){
 const data=Buffer.from(JSON.stringify({id,owner,name,c,slot,aid,registeredAt,excluded,test:/^KAcheck[0-9a-f]{6}$/.test(name),exp:Date.now()+120000,nonce:crypto.randomUUID()})).toString('base64url');
 const ticket=data+'.'+crypto.sign(null,Buffer.from(data),key).toString('base64url');
 return res.status(200).json({ticket,name,c})
}
const signingKey=()=>crypto.createPrivateKey({key:Buffer.from(process.env.ARENA_SIGNING_KEY,'base64'),format:'der',type:'pkcs8'});
module.exports=async function account(req,res){
 res.setHeader('Cache-Control','private, no-store');
 const reply=(status,error)=>res.status(status).json({error});
 // Preview functions must never read or mutate the live Blob store.
 if((process.env.VERCEL_ENV&&process.env.VERCEL_ENV!=='production')||
    req.headers.host?.split(':')[0].toLowerCase()==='knightarena.vercel.app')return reply(403,'Geçersiz istek.');
 if(req.method!=='POST'||req.headers.origin!=='https://daggeronline.com'||req.headers['content-type']!=='application/json')return reply(403,'Geçersiz istek.');
 const {name,password,action,c}=req.body||{};
 const token=(req.headers.cookie||'').split(/;\s*/).find(p=>p.startsWith(cookieName+'='))?.slice(cookieName.length+1);
 const pathForCookie=/^[a-f0-9]{64}$/.test(token||'')?sessionPath(token):null;
 if(['logout','resume','roster','create','status','report'].includes(action)){
  if(action==='report'&&!pathForCookie)return reply(403,'Oturum gerekli.');
  const end=()=>{cookie(res);return res.status(200).json({active:false})};
  if(!pathForCookie)return action==='logout'?end():res.status(200).json({active:false});
  try{
   const {get,del,put}=await import('@vercel/blob');
   if(action==='logout'){await del(pathForCookie);return end()}
   const row=await get(pathForCookie,{access:'private',useCache:false});
   if(!row)return end();
   const session=await new Response(row.stream).json();
   if(!(session.until>Date.now())){await del(pathForCookie);return end()}
   // Existing profiles and cookies start at generation zero. A password change
   // invalidates older sessions on both hostnames, including dormant browsers.
   const record=await get('fighters/v1/'+session.id+'.json',{access:'private',useCache:false});
   if(!record)return end();
   const profile=await new Response(record.stream).json();
   if((profile.generation||0)!==(session.generation||0))return end();
   if(action==='report'){
    const {tag,reason,details}=req.body;
    if(typeof tag!=='string'||!/^[0-9A-F]{12}$/.test(tag)||!['abuse','spam','other'].includes(reason)||
      typeof details!=='string'||details.length>500)return reply(400,'Geçersiz istek.');
    if(limited('report:'+session.id,5))return reply(429,'Bir dakika bekle.');
    const receipt=crypto.randomUUID();
    await put('support/reports/'+receipt+'.json',JSON.stringify({id:session.id,tag,reason,details,created:Date.now()}),{...options,allowOverwrite:false});
    return res.status(201).json({receipt})
   }
   if(session.remember!==false&&session.until-Date.now()<(lifetime-86400)*1000&&row.blob?.etag){
    session.until=Date.now()+lifetime*1000;
    await put(pathForCookie,JSON.stringify(session),{...options,allowOverwrite:true,ifMatch:row.blob.etag});
    cookie(res,token)
   }
   if(action==='status')return res.status(200).json({active:true});
   const slots=characters(profile);
   if(action==='roster')return res.status(200).json({active:true,account:profile.name,slots});
   const {slot,account}=req.body;
   if(!Number.isInteger(slot)||slot<0||slot>=3)return reply(400,'Geçersiz seçim.');
   if(account!==profile.name)return reply(409,'Oturum değişti.');
   const owner=session.id,key=signingKey();
   if(action==='create'){
    if(!validClass(c))return reply(400,'Geçersiz seçim.');
    if(slots[slot]!==null)return reply(409,'Bu alan dolu.');
    if(!record.blob?.etag)throw Error('Missing profile validator');
    slots[slot]=c;
    // Serialize creations and password changes across all devices.
    try{
     await put('fighters/v1/'+owner+'.json',JSON.stringify({...profile,slots}),
      {...options,allowOverwrite:true,ifMatch:record.blob.etag})
    }catch(e){
     if(e.name==='BlobPreconditionFailedError'||e.status===412)return reply(409,'Tekrar dene.');
     throw e
    }
   }
   if(slots[slot]===null)return reply(409,'Bu alan boş.');
   return admit(res,{owner,id:characterId(owner,slot),name:characterName(profile.name,slot),c:slots[slot],
    slot,aid:actorKey(owner,profile),registeredAt:profile.registeredAt,excluded:!!profile.test||/^KAcheck[0-9a-f]{6}$/.test(profile.name)||
      (process.env.DAGGER_TEST_ACCOUNTS||'').split(',').includes(profile.name)},key)
  }catch{return reply(503,'Hesap servisine ulaşılamadı. Lütfen yeniden dene.')}
 }
 const display=typeof name==='string'?name.trim().normalize('NFC'):'';
 if(!/^[\p{L}\p{N}_-][\p{L}\p{N}\p{M}_-]{0,15}$/u.test(display))return reply(400,'Nick için 1–16 harf, rakam, tire veya alt çizgi kullan.');
 if(typeof password!=='string'||!password||password.length>1024)return reply(400,'Şifreni kontrol et.');
 const signup=action==='register',rotate=action==='password',erase=action==='requestDeletion';
 if(!signup&&action!=='login'&&!rotate&&!erase)return reply(400,'Geçersiz seçim.');
 const id=crypto.createHash('sha256').update(display.toLowerCase().replace(/i\u0307|ı/g,'i')).digest('hex');
 if(limited('ip:'+req.headers['x-forwarded-for'],35)||limited(id,8))return reply(429,'Çok fazla deneme. Bir dakika bekle.');
 const path='fighters/v1/'+id+'.json';
 try{
  signingKey();
  const {put,get}=await import('@vercel/blob');
  const existing=await get(path,{access:'private',useCache:false});
  if(signup&&existing)return reply(409,'Bu nick kullanılıyor. Başka bir nick seç veya giriş yap.');
  const profile=existing?await new Response(existing.stream).json():{name:display,registeredAt:Date.now(),aid:crypto.randomBytes(12).toString("hex"),slots:[null,null,null],salt:crypto.randomBytes(16).toString('hex')};
  const hash=await derive(password,profile.salt,32,{N:32768,r:8,p:3,maxmem:64*1024*1024});
  if(signup){
   profile.hash=hash.toString('hex');
   await put(path,JSON.stringify(profile),{access:'private',allowOverwrite:false,addRandomSuffix:false,contentType:'application/json'})
  }else if(!existing||!crypto.timingSafeEqual(hash,Buffer.from(profile.hash,'hex')))return reply(401,'Nick veya şifre hatalı.');
  if(erase){
   // Verification is identical to login. Queue a manual review, never delete an
   // active ledger or expose the password, session token or hash to support.
   const {confirm,email}=req.body;
   if(confirm!==true||typeof email!=='string'||email.length>254||!/^\S+@[^@\s]+\.[^@\s]+$/.test(email))return reply(400,'Geçersiz istek.');
   const path='support/deletion/'+id+'.json';
   const prior=await get(path,{access:'private',useCache:false});
   if(prior){
    const {receipt,deadline}=await new Response(prior.stream).json();
    return res.status(200).json({receipt,deadline})
   }
   const receipt=crypto.randomUUID(),created=Date.now(),deadline=created+30*86400000;
   await put(path,JSON.stringify({id,characters:characters(profile).flatMap((c,i)=>c===null?[]:[characterId(id,i)]),receipt,created,deadline,email}),{...options,allowOverwrite:false});
   return res.status(202).json({receipt,deadline})
  }
  if(rotate){
   if(!pathForCookie||!existing?.blob?.etag)return reply(403,'Oturum gerekli.');
   const row=await get(pathForCookie,{access:'private',useCache:false});
   if(!row)return reply(403,'Oturum gerekli.');
   const current=await new Response(row.stream).json();
   if(current.id!==id||!(current.until>Date.now())||(current.generation||0)!==(profile.generation||0))return reply(403,'Oturum gerekli.');
   const next=req.body.next;
   if(typeof next!=='string'||next.trim().length<12||next.length>1024||next===password)return reply(400,'Yeni şifreni kontrol et.');
   const salt=crypto.randomBytes(16).toString('hex');
   const updated=await derive(next,salt,32,{N:32768,r:8,p:3,maxmem:64*1024*1024});
   await put(path,JSON.stringify({...profile,aid:actorKey(id,profile),salt,hash:updated.toString('hex'),generation:(profile.generation||0)+1}),
    {...options,allowOverwrite:true,ifMatch:existing.blob.etag});
   cookie(res);return res.status(200).json({changed:true})
  }
  // Keep a separate random session per login. Only a trusted browser gets
  // persistent renewal. Browser-session cookies also have a server-side cap.
  const remember=req.body.remember===true;
  const session={id,generation:profile.generation||0,remember,
   until:Date.now()+(remember?lifetime:8*3600)*1000};
  const fresh=crypto.randomBytes(32).toString('hex');
  await put(sessionPath(fresh),JSON.stringify(session),{...options,allowOverwrite:false});
  cookie(res,fresh,remember);
  return res.status(200).json({active:true})
 }catch(e){
  console.error('Account operation failed',e.name,e.code||'',!!process.env.BLOB_READ_WRITE_TOKEN);
  return reply(503,'Hesap servisine ulaşılamadı. Lütfen yeniden dene.')
 }
}
