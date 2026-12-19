// Accept only snapshots signed by the current authoritative game process.
// Resolve its public key at a fixed HTTPS origin, never from the caller.
const crypto=require('node:crypto');
module.exports=async function progress(req,res){
 res.setHeader('Cache-Control','private, no-store');
 const fail=status=>res.status(status).json({error:'Progress unavailable'});
 const {data,sig}=req.body||{};
 if(req.method!=='POST'||req.headers.origin||typeof data!=='string'||data.length>1900000||typeof sig!=='string'||sig.length!==88)return fail(403);
 try{
  const r=await fetch('https://knightarena-kul-hisari.onrender.com/progress-key',{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(6000)});
  if(!r.ok)return fail(503);
  const key=crypto.createPublicKey({key:Buffer.from((await r.json()).key,'base64'),format:'der',type:'spki'});
  if(!crypto.verify(null,Buffer.from(data),key,Buffer.from(sig,'base64')))return fail(403);
  const {id,time,save}=JSON.parse(data);
  if(!/^[0-9a-f]{64}$/.test(id)||Math.abs(Date.now()-time)>60000)return fail(403);
  const {get,put}=await import('@vercel/blob');
  const path='progress/v1/'+id+'.json';
  const current=await get(path,{access:'private',useCache:false});
  const prior=current?await new Response(current.stream).json():{revision:0,np:0};
  if(!Number.isSafeInteger(prior.revision)||!Number.isSafeInteger(prior.np))return fail(503);
  if(!save||save.change===prior.change&&save.change)return res.status(200).json(prior);
  if(save.revision!==prior.revision+1||!Number.isSafeInteger(save.np)||save.np<0||!Array.isArray(save.gear)||!Array.isArray(save.owned))return fail(409);
  const etag=current?.blob?.etag;
  if(current&&!etag)return fail(503);
  await put(path,JSON.stringify(save),{access:'private',addRandomSuffix:false,contentType:'application/json',
   ...(current?{allowOverwrite:true,ifMatch:etag}:{allowOverwrite:false})});
  return res.status(200).json(save)
 }catch(e){console.error('Progress operation failed',e.name);return fail(503)}
}
