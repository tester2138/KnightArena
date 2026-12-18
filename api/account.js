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
module.exports=async function account(req,res){
 res.setHeader('Cache-Control','private, no-store');
 const reply=(status,error)=>res.status(status).json({error});
 if(req.method!=='POST'||req.headers.origin!=='https://knightarena.vercel.app'||req.headers['content-type']!=='application/json')return reply(403,'Geçersiz istek.');
 const {name,password,action,c}=req.body||{};
 const display=typeof name==='string'?name.trim().normalize('NFC'):'';
 if(!/^[\p{L}\p{N}_-][\p{L}\p{N}\p{M}_-]{0,15}$/u.test(display))return reply(400,'Nick için 1–16 harf, rakam, tire veya alt çizgi kullan.');
 if(typeof password!=='string'||!password||password.length>1024)return reply(400,'Şifreni kontrol et.');
 const signup=action==='register';
 if(signup?(!Number.isInteger(c)||c<0||c>3):action!=='login')return reply(400,'Geçersiz seçim.');
 const id=crypto.createHash('sha256').update(display.toLowerCase().replace(/i\u0307|ı/g,'i')).digest('hex');
 if(limited('ip:'+req.headers['x-forwarded-for'],35)||limited(id,8))return reply(429,'Çok fazla deneme. Bir dakika bekle.');
 const path='fighters/v1/'+id+'.json';
 try{
  const key=crypto.createPrivateKey({key:Buffer.from(process.env.ARENA_SIGNING_KEY,'base64'),format:'der',type:'pkcs8'});
  const {put,get}=await import('@vercel/blob');
  const existing=await get(path,{access:'private',useCache:false});
  if(signup&&existing)return reply(409,'Bu nick kullanılıyor. Başka bir nick seç veya giriş yap.');
  const profile=existing?await new Response(existing.stream).json():{name:display,c,salt:crypto.randomBytes(16).toString('hex')};
  const hash=await derive(password,profile.salt,32,{N:32768,r:8,p:3,maxmem:64*1024*1024});
  if(signup){
   profile.hash=hash.toString('hex');
   await put(path,JSON.stringify(profile),{access:'private',allowOverwrite:false,addRandomSuffix:false,contentType:'application/json'})
  }else if(!existing||!crypto.timingSafeEqual(hash,Buffer.from(profile.hash,'hex')))return reply(401,'Nick veya şifre hatalı.');
  const data=Buffer.from(JSON.stringify({id,name:profile.name,c:profile.c,exp:Date.now()+120000,nonce:crypto.randomUUID()})).toString('base64url');
  const ticket=data+'.'+crypto.sign(null,Buffer.from(data),key).toString('base64url');
  res.status(200).json({ticket,name:profile.name,c:profile.c})
 }catch(e){
  console.error('Account operation failed',e.name,e.code||'',!!process.env.BLOB_READ_WRITE_TOKEN);
  return reply(503,'Hesap servisine ulaşılamadı. Lütfen yeniden dene.')
 }
}
