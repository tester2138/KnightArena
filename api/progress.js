// Accept only snapshots signed by the current authoritative game process.
// Resolve its public key at a fixed HTTPS origin, never from the caller.
const crypto=require('node:crypto');
module.exports=async function progress(req,res){
 res.setHeader('Cache-Control','private, no-store');
 const fail=status=>res.status(status).json({error:'Progress unavailable'});
 // Preview functions must never read or mutate the live Blob store.
 if((process.env.VERCEL_ENV&&process.env.VERCEL_ENV!=='production')||
    req.headers.host?.split(':')[0].toLowerCase()==='knightarena.vercel.app')return fail(403);
 let phase='verify';const {data,sig}=req.body||{};
 if(req.method!=='POST'||req.headers.origin||typeof data!=='string'||data.length>500000||typeof sig!=='string'||sig.length!==88)return fail(403);
 try{
  const r=await fetch('https://knightarena-kul-hisari.onrender.com/progress-key',{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(6000)});
  if(!r.ok)return fail(503);
  const key=crypto.createPublicKey({key:Buffer.from((await r.json()).key,'base64'),format:'der',type:'spki'});
  if(!crypto.verify(null,Buffer.from(data),key,Buffer.from(sig,'base64')))return fail(403);
  const {id,time,save,board,journal,social,protocol,telemetry}=JSON.parse(data);
  if(!/^[0-9a-f]{64}$/.test(id)||Math.abs(Date.now()-time)>60000)return fail(403);
  const {get,put,list,del,head}=await import('@vercel/blob');
  const campaign=id==='0'.repeat(64);
  const read=pathname=>get(pathname,{access:'private',useCache:false});
  const json=blob=>new Response(blob.stream).json();
  if(telemetry&&campaign&&protocol==='ka3'&&!save&&!social&&!journal&&!board){
   phase='telemetry';
   await require('../admin/history.cjs').persist({get,put},telemetry);
   return res.status(200).json({accepted:telemetry.key})
  }
  if(social&&campaign&&protocol==='ka3'){
   phase='social';
   const path='social/v1/relations.json';
   const existing=await read(path);
   const value=existing?await json(existing):{revision:0,edges:[],prefs:[]};
   if(social.op==='read')return res.status(200).json({social:true,value});
   const next=social.value;
   if(social.op!=='save'||!next?.change||!Array.isArray(next.edges)||!Array.isArray(next.prefs))return fail(409);
   if(next.change===value.change)return res.status(200).json({social:true});
   if(next.revision!==value.revision+1||existing&&!existing.blob?.etag)return fail(409);
   await put(path,JSON.stringify(next),{access:'private',addRandomSuffix:false,contentType:'application/json',
    ...(existing?{allowOverwrite:true,ifMatch:existing.blob.etag}:{allowOverwrite:false})});
   return res.status(200).json({social:true})
  }
  if(journal&&campaign&&protocol==='ka3'){
   phase=journal.op;
   const prefix='combat/pending/',{op,batch}=journal;
   const done=(rows=[],cursor)=>res.status(200).json({journal:true,rows,cursor});
   if(op==='restore'){
    const items=await list({prefix,access:'private',limit:20,cursor:journal.cursor});
    return done(await Promise.all(items.blobs.map(async item=>json(await read(item.pathname)))),items.hasMore?items.cursor:null)
   }
   if(!/^[0-9a-f-]{36}$/.test(batch?.key)||!Array.isArray(batch.events)||!batch.events.length)return fail(409);
   const name=batch.key+'.json',path=prefix+name,closed='combat/settled/'+name;
   const write=async path=>{
    phase=op+'-read';const prior=await read(path);
    if(prior){
     if(JSON.stringify(await json(prior))!==JSON.stringify(batch))throw Error('Journal conflict');
    }else {phase=op+'-put';await put(path,JSON.stringify(batch),{access:'private',contentType:'application/json',addRandomSuffix:false,allowOverwrite:false})}
   };
   if(op==='begin'){if(!await read(closed))await write(path)}
   else if(op==='done'){await write(closed);phase='complete';await del(path,{access:'private'})}
   else return fail(409);
   return done()
  }
  if(board&&campaign&&protocol==='ka3'){
   const page=await list({prefix:'progress/ka3/',limit:20,cursor:board.cursor,access:'private'});
   const rows=await Promise.all(page.blobs.map(async b=>{
    const snapshot=await json(await read(b.pathname));
    return snapshot.kp&&!snapshot.kp.blocked?{...require('../kp').publicRow(snapshot.kp),gear:snapshot.kp.gear,test:!!snapshot.kp.test}:null
   }));
   return res.status(200).json({rows:rows.filter(Boolean),cursor:page.hasMore?page.cursor:null})
  }
  phase=save?'account-save':'account-read';const legacy='progress/v1/'+id+'.json',path=campaign?legacy:'progress/ka3/'+id+'.json';
  // Take the canonical storage validator BEFORE reading the payload. A concurrent
  // write between these calls must fail the conditional PUT, never overwrite the winner.
  const meta=save?await head(path).catch(e=>{
   if(!/not found|does not exist|404/i.test(e.message))throw e;
   return null
  }):null;
  const current=await read(path);
  // Preserve legacy records. Once a KP record exists, an old writer cannot replace it.
  if(!campaign&&protocol!=='ka3'&&current)return fail(409);
  const target=campaign||protocol==='ka3'?path:legacy;
  const source=current||(!campaign&&await read(legacy));
  const prior=source?await json(source):{revision:0,np:0};
  prior.protocol='ka3';
  if(save&&!campaign&&protocol==='ka3'&&(!save.kp||!require('../kp').valid(save.kp)))return fail(409);
  if(!Number.isSafeInteger(prior.revision)||!Number.isSafeInteger(prior.np))return fail(503);
  if(!save||save.change===prior.change&&save.change)return res.status(200).json(prior);
  if(save.revision!==prior.revision+1||!Number.isSafeInteger(save.np)||save.np<0||!Array.isArray(save.gear)||!Array.isArray(save.owned))return fail(409);
  const existing=target===path?current:source;
  const etag=meta?.etag;
  if(existing&&meta&&existing.blob?.etag&&String(existing.blob.etag).replace(/^W\//,'').replaceAll('"','')!==String(etag).replaceAll('"',''))throw Error('Inconsistent read validator');
  if(existing&&!etag)return fail(503);
  save.protocol='ka3';
  await put(target,JSON.stringify(save),{access:'private',addRandomSuffix:false,contentType:'application/json',
   ...(existing?{allowOverwrite:true,ifMatch:etag}:{allowOverwrite:false})});
  return res.status(200).json(save)
 }catch(e){console.error('Progress operation failed',phase,e.name,String(e.message).replace(/[a-z0-9_-]{16,}/gi,'…').slice(0,150));return fail(503)}
}
