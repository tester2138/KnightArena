'use strict';
const KP=require('./kp'),{randomUUID}=require('node:crypto'),{townPlan}=require('./town');
const now=()=>Math.floor(performance.now());
const bots=require('./arena').citizens.map(({name,c,career,botId})=>({name,c,botId,publicId:botId,lifetime:career,play:0,reached:0}));
function standings(store){
 let rows=new Map(),top=[],version=0,king;
 const canonical=s=>s.trim().normalize('NFC').toLowerCase().replace(/i\u0307|ı/g,'i');
 const lists=new Map();
 function ordered(tab){
  const t=Date.now(),period=tab==='life'?0:Math.floor(t/86400000),cached=lists.get(tab);
  if(cached?.period===period)return cached.list;
  const list=KP.rankings(tab==='life'?[...rows.values(),...bots]:rows.values(),tab,t);
  lists.set(tab,{period,list});
  return list
 }
 const actors=new Map();
 function refresh(){
  lists.clear();
  top=ordered('life').filter(r=>!r.botId).slice(0,10).map(r=>r.publicId);
  version++;
  for(const [id,p] of actors){p.seat=top.indexOf(id)+1;p.rankVersion=version}
  const changed=king&&king!==top[0];king=top[0];
  if(changed&&actors.has(king))board.onCrown?.(rows.get(king).name)
 }
 const board={
  people:new Map(),
  set(a,p){
   if(a.gear){board.people.set(a.publicId,{publicId:a.publicId,name:a.name,c:a.c,lifetime:a.lifetime,gear:a.gear});board.directory?.(a)}
   const key=a.publicId,r=rows.get(key);
   if(p){actors.set(key,p);p.seat=top.indexOf(key)+1;p.rankVersion=version}
   if(a.lifetime&&!a.test&&!a.blocked){
    const next=KP.publicRow(a);
    rows.set(key,next);
    if(!r||a.lifetime!==r.lifetime||a.play!==r.play)refresh();
    else for(const tab of ['day','week']){
     const b=next[tab],prev=r[tab];
     if(b?.n!==prev?.n||b?.objective!==prev?.objective||b?.rivals!==prev?.rivals)lists.delete(tab)
    }
   }else if(r){rows.delete(key);refresh()}
  },
  remove:a=>actors.delete(a.publicId),
  page(a,b){
   const tab=['day','week'].includes(b.tab)?b.tab:'life',all=ordered(tab);
   const index=all.findIndex(r=>r.publicId===a.publicId),pages=Math.max(1,Math.ceil(all.length/10));
   const query=typeof b.search==='string'?canonical(b.search.slice(0,64)):'';
   const found=query?all.findIndex(r=>canonical(r.name)===query)+1:null;
   const page=Math.max(0,Math.min(pages-1,found?Math.floor((found-1)/10):b.mine?Math.floor(index/10):b.page|0));
   const eligible=tab==='life'?all.filter(r=>!r.botId):all;
   return {version,tab,page,pages,crownRank:eligible.findIndex(r=>r.publicId===a.publicId)+1,crownTotal:eligible.length,total:all.length,found,mine:index+1,rows:all.slice(page*10,page*10+10).map(r=>({
    tag:require('./social').code(r.publicId),botId:r.botId,name:r.name,c:r.c,level:require('./atlas').level(r.lifetime),seat:top.indexOf(r.publicId)+1,kp:String(tab==='life'?r.lifetime:r[tab].play)
   }))}
  }
 };
 async function restore(){
  if(!store.ranks)return;
  let cursor;
  try{
   do{
    const page=await store.ranks(cursor);
    for(const row of page.rows){
     if(!board.people.has(row.publicId)&&row.gear){board.people.set(row.publicId,row);board.directory?.(row)}
     if(!rows.has(row.publicId)&&row.lifetime&&!row.test)rows.set(row.publicId,row)
    }
    cursor=page.cursor
   }while(cursor);
   refresh()
  }catch{setTimeout(restore,30000).unref()}
 }
 restore();return board
}
function session(store,board,id,profile,saved,send,stats){
 let a=KP.open(saved,profile),revision=saved.revision,actor,world,writing,quote,busy=false,closed=false;
 let confirmed=structuredClone(a);
 const billing=require('./store.cjs');
 let checking=false,nextCheck=0;
 async function redeem(request){
  // Network verification may run alongside combat. Only the final ledger
  // update enters the same serialization path as a reward or an item sale.
  const key=request?.key;
  if(typeof key!=='string'||!/^[-a-zA-Z0-9]{8,48}$/.test(key))return;
  function reply(status,amount=0){
   if(!closed)send({redemption:{key,status,amount}})
  }
  if(closed||checking||Date.now()<nextCheck)return reply('retry');
  checking=true;nextCheck=Date.now()+1500;
  try{
   const item=await billing.verify(request,confirmed);
   while(writing)await writing;
   if(closed)return;
   const next=billing.apply(a,item);
   if(next!==a){
    quote=null;busy=true;
    writing=snapshot(next).then(()=>{a=next;expose(next)}).finally(()=>{busy=false;writing=null});
    await writing
   }
   // Crash before consumption: the same token can safely be submitted again.
   if(item.consume)await item.consume();
   reply(item.revoked?'revoked':'applied',item.revoked?0:billing.products.get(item.sku))
  }catch{reply('retry')}finally{checking=false}
 }
 function expose(value,initial=false){
  confirmed=value;
  if(closed||!actor){board.set(value);return}
  Object.assign(actor,{huntSkin:value.huntLook?.join('')||'',level:require('./atlas').level(value.lifetime),gear:value.gear.slice(),owned:value.owned.slice(),
   skin:Math.floor(value.gear[0]/6),appearanceVersion:value.appearance});
  board.set(value,actor);
  if(!initial)send({privateSelf:KP.self(value)})
 }
 function snapshot(value){
  const row={revision:revision+1,change:randomUUID(),np:0,gear:value.gear,owned:value.owned,kp:value};
  return (async()=>{
   for(let pause=300;;pause=Math.min(pause*2,8000)){
    try{await store.write(id,row);revision++;
     // A monitoring fault must never trigger a second write.
     try{stats?.commit(id,confirmed,value)}catch{}
     return}
    catch(e){
     stats?.error();if(/409/.test(e.message))throw Error('conflict');
     await new Promise(r=>setTimeout(r,pause))
    }
   }
  })()
 }
 function answer(request,status,more={}){send({shop:{request,status,...more}})}
 const signature=b=>JSON.stringify([b.scope,b.itemId,b.setNo,b.expectedVersion,b.catalogVersion,!!b.useLegacy,!!b.useBalance]);
 function operation(b){
  const request=b.requestId;
  if(typeof request!=='string'||!/^[-\w]{8,72}$/.test(request))return;
  const receipt=confirmed.receipts.find(r=>r.request===request);
  if(receipt){
   if(b.op!=='status'&&(receipt.quote!==b.quoteId||b.op!==receipt.op||receipt.signature!==signature(b)))return answer(request,'conflict');
   return answer(request,'applied',{self:KP.self(confirmed),spent:String(receipt.total)})
  }
  if(b.op==='status')return answer(request,busy?'pending':'unknown');
  if(busy||world.mode!=='city'||b.catalogVersion!==require('./atlas').version){quote=null;return answer(request,'sync')}
  try{
   if(b.op==='quote'){
    if(b.expectedVersion!=null&&b.expectedVersion!==a.version)throw Error('expired');
    quote=KP.quote(a,b);
    const {total,costs,missing,version,expires,quoteId}=quote;
    return answer(request,'quote',{...quote,total:String(total),costs:costs.map(String),missing,version,expires,after:String(a.wallet-total),near:townPlan.nearVendor(actor)})
   }
   if(!['commit','equip'].includes(b.op)||b.expectedVersion!==a.version)throw Error('expired');
   const free=b.op==='equip';
   if(free){quote=KP.quote(a,b);if(quote.missing.length)throw Error('funds')}
   else if(process.env.DAGGER_SALES_OFF==='1'||!quote||quote.useLegacy!==(b.useLegacy===true)||quote.burn>quote.old&&b.useBalance!==true||KP.item(b)!==quote.id||b.scope!==quote.scope||b.catalogVersion!==quote.catalogVersion||quote.quoteId!==b.quoteId||!townPlan.nearVendor(actor)||!quote.missing.length)throw Error('expired');
   const candidate=KP.purchase(a,quote,request);
   // Keep purchases permanently. Compact no-cost wardrobe acknowledgements separately.
   const cutoff=candidate.receipts.length-100;
   if(cutoff>0)candidate.receipts=candidate.receipts.filter((r,i)=>i>=cutoff||r.lines.length>0);
   const record=candidate.receipts.at(-1);
   record.op=b.op;record.signature=signature(b);if(free)record.quote=undefined;
   quote=null;busy=true;
   writing=snapshot(candidate).then(()=>{
    a=candidate;expose(a);answer(request,'applied',{self:KP.self(a),spent:String(record.total)})
   }).catch(()=>answer(request,'conflict')).finally(()=>{busy=false;writing=null})
  }catch(e){quote=null;answer(request,e.message)}
 }
 // Reserve a place in the same account writer immediately, even during a KP commit.
 let chain=null;
 function hunt(code,award=false,expectedSlot){
  const item=require('./hunt-items').byCode.get(code);
  if(closed||!item||(!award&&(chain||busy||item.slot<0||!confirmed.loot?.[code]||
    item.c>=0&&item.c!==a.c)))return Promise.reject(Error('unavailable'));
  const run=async()=>{
   while(writing)await writing;
   const next=structuredClone(a);
   if(award){
    next.loot??={};next.loot[code]=(next.loot[code]||0)+1
   }else{
    // Compare inside the serialized writer. Retrying a successful toggle must
    // never remove the item or overwrite a newer appearance.
    if(expectedSlot!==undefined&&expectedSlot!==(next.huntLook?.[item.slot]||''))throw Error('stale appearance');
    next.huntLook??=['','',''];
    if(next.huntLook.length===3)next.huntLook.push('');
    next.huntLook[item.slot]=next.huntLook[item.slot]===code?'':code;
    next.appearance++
   }
   if(!KP.valid(next))throw Error('invalid hunt');
   next.version++;busy=true;quote=null;
   writing=snapshot(next).then(()=>{
    // A successful snapshot is final. A disconnected socket or observer
    // failure must never signal ground.take to publish the same drop again.
    a=next;
    try{expose(next)}catch{
     console.warn('Hunt saved, account update delivery failed')
    }
   }).finally(()=>{busy=false;writing=null});
   return writing
  };
  const task=(chain||Promise.resolve()).then(run);
  const fence=task.catch(()=>{}).finally(()=>{if(chain===fence)chain=null});
  chain=fence;
  return task.finally(()=>fence)
 }
 return {
  hunt,
  async prepare(){
   if(!saved.kp||saved.kp.archiveMs==null)await snapshot(confirmed)
  },
  get busy(){return busy||!!chain},get state(){return confirmed},
  attach(p,w){
   actor=p;world=w;quote=null;
   p.publicKeyId=a.publicId;p.tag=require('./social').code(a.publicId);expose(confirmed,true)
  },
  tick(){},
  async reward(entries){
   while(writing)await writing;
   const next=KP.rewards(a,entries);
   if(next===a)return;
   busy=true;quote=null;
   writing=snapshot(next).then(()=>{
    a=next;expose(next);
    if(!closed)send({awards:next.lastRewards})
   }).finally(()=>{busy=false;writing=null});
   await writing
  },
  cut(){quote=null;return chain||writing},
  close(){closed=true;board.remove(a);return chain||writing},
  redeem,operation,rank:b=>{
   const page=board.page(confirmed,b);
   page.rows=page.rows.map(({botId,...r})=>r);
   send({ranks:page})
  }
 }
}
module.exports={standings,session};
