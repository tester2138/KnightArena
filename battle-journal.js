'use strict';
const {randomUUID}=require('node:crypto'),KP=require('./kp');
const {session}=require('./kp-session');
// Only the game process can open a batch. Always finish a pending batch before advancing a room cursor.
module.exports=function journal(store,board){
 const queue=[],online=new Map(),locks=new Map(),waiters=new Map();
 let running,ready=false,stamp=0;
 let applying=Promise.resolve();
 function serial(id,fn){
  const job=(locks.get(id)||Promise.resolve()).catch(()=>{}).then(fn);
  locks.set(id,job);
  const clear=()=>{if(locks.get(id)===job)locks.delete(id)};
  job.then(clear,clear);return job
 }
 async function retry(fn){
  for(let ms=300;;ms=Math.min(ms*2,8000)){
   try{return await fn()}catch(e){
    console.error('Battle journal retry',e.name);
    await new Promise(resolve=>setTimeout(resolve,ms))
   }
  }
 }
 const write=(op,batch,cursor)=>store.journal?retry(()=>store.journal({op,batch,cursor})):Promise.resolve({rows:[]});
 async function settle(batch){
  const shares=new Map();
  for(const {rewards,...entry} of batch.events){
   for(const {id,amount,reason,source} of rewards){
    if(!shares.has(id))shares.set(id,[]);
    shares.get(id).push({...entry,amount,reason,...(source?{source}:{})})
   }
  }
  await Promise.all([...shares].map(([id,entries])=>retry(()=>serial(id,async()=>{
   const owner=online.get(id);
   if(owner)return owner.reward(entries);
   const saved=await store.load(id),a=saved.kp;
   if(!a)throw Error('Missing participant');
   const ledger=session(store,board,id,{name:a.name,c:a.c,test:a.test},saved,()=>{});
   await ledger.reward(entries)
  }))));
  await write('done',batch)
 }
 async function drain(){
  if(!ready){
   // Listing order is unrelated to combat order. Read all pages before deleting
   // pending records or advancing a participant's per-room cursor.
   const rows=[];
   let cursor;
   do{
    const page=await write('restore',undefined,cursor);
    rows.push(...page.rows);cursor=page.cursor
   }while(cursor);
   for(const batch of rows.sort((a,b)=>a.at-b.at))await settle(batch);
   ready=true
  }
  while(queue.length){
   const events=queue.splice(0,40);
   // Persist subsequent combat even while an earlier account is saving.
   // A strictly ordered clock keeps replay consistent when two batches share a millisecond.
   stamp=Math.max(stamp+1,Date.now());
   const batch={key:randomUUID(),at:stamp,events};
   await write('begin',batch);
   applying=applying.then(async()=>{
    await settle(batch);
    for(const e of events)for(const {id} of e.rewards){
     const waiter=waiters.get(id);
     if(!--waiter.n){waiters.delete(id);waiter.resolve()}
    }
   })
  }
 }
 function kick(){
  if(!running)running=Promise.resolve().then(drain).finally(()=>{running=null;if(queue.length)kick()});
  return running
 }
 const startup=kick();
 return {
  async connect(id,create){
   await startup;
   return serial(id,async()=>{const ledger=await create();online.set(id,ledger);return ledger})
  },
  async close(id,ledger){
   await waiters.get(id)?.promise;
   return serial(id,async()=>{if(online.get(id)===ledger)online.delete(id);await ledger.close()})
  },
  death(event){
   for(const {id} of event.rewards){
    if(!waiters.has(id)){
     const w={n:0};w.promise=new Promise(r=>w.resolve=r);waiters.set(id,w)
    }
    waiters.get(id).n++
   }
   queue.push(event);kick()
  },
  wait:id=>waiters.get(id)?.promise,
  flush:async()=>{do{while(running)await running;await applying}while(running||waiters.size)}
 }
}
