const crypto=require('node:crypto');
function remoteStore(){
 const {publicKey,privateKey}=crypto.generateKeyPairSync('ed25519');
 const endpoint=process.env.PROGRESS_ORIGIN||'https://daggeronline.com';
 if(endpoint!=='https://daggeronline.com')throw Error('Progress origin');
 let acknowledged=false;
 async function request(id,save,board,journal,social,telemetry){
  const data=JSON.stringify({id,time:Date.now(),save,board,journal,social,telemetry,protocol:'ka3'});
  const sig=crypto.sign(null,Buffer.from(data),privateKey).toString('base64');
  const r=await fetch(endpoint+'/api/progress',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({data,sig}),redirect:'error',signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw Error('Progress HTTP '+r.status);
  const result=await r.json();
  if(journal&&!result.journal)throw Error('Journal unavailable');
  if(social&&!result.social)throw Error('Social storage unavailable');
  if(telemetry){
   if(result.accepted!==telemetry.key)throw Error('Metrics unavailable');
   if(!acknowledged){acknowledged=true;console.info('Dagger analytics first summary acknowledged')}
   return result
  }
  if(board||journal||social)return result;
  if(id!=='0'.repeat(64)&&result.protocol!=='ka3')throw Error('Storage upgrade required');
  if(!Number.isSafeInteger(result.revision)||!Number.isSafeInteger(result.np)||result.np<0||save&&result.change!==save.change)throw Error('Invalid snapshot');
  return result
 }
 return {telemetry:data=>request('0'.repeat(64),undefined,undefined,undefined,undefined,data),social:social=>request('0'.repeat(64),undefined,undefined,undefined,social),journal:journal=>request('0'.repeat(64),undefined,undefined,journal),key:publicKey.export({type:'spki',format:'der'}).toString('base64'),ranks:cursor=>request('0'.repeat(64),undefined,{cursor}),load:id=>request(id),write:request}
}
// A single writer per account. Coalesce changes while a write is outstanding.
// Keep the same operation ID on retries, including lost acknowledgements.
function writer(store,id,p,revision,extra){
 const snapshot=()=>JSON.stringify({np:p.np,owned:p.owned,gear:p.gear,...(extra?extra():{})});
 let saved=snapshot(),running;
 async function flush(){
  let next;
  while((next=snapshot())!==saved){
   const row={...JSON.parse(next),revision:++revision,change:crypto.randomUUID()};
   for(let delay=250;;delay=Math.min(8000,delay*2)){
    try{await store.write(id,row);break}
    catch(e){console.warn('Retrying progress write',e.message);await new Promise(resolve=>setTimeout(resolve,delay))}
   }
   saved=next
  }
  running=null
 }
 return ()=>running||(snapshot()!==saved?(running=flush()):null)
}
module.exports={remoteStore,writer}
