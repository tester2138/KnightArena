'use strict';
const KP=require('./kp'),{randomUUID}=require('node:crypto'),{townPlan}=require('./town');
const now=()=>Math.floor(performance.now());
const stamp=Math.floor(Date.now()-performance.now());
function standings(store){
 let rows=new Map(),top=[],version=0,king;
 const canonical=s=>s.trim().normalize('NFC').toLowerCase().replace(/i\u0307|ı/g,'i');
 const lists=new Map();
 function ordered(tab){
  const t=Date.now(),period=tab==='life'?0:Math.floor(t/86400000),cached=lists.get(tab);
  if(cached?.period===period)return cached.list;
  const list=KP.rankings(rows.values(),tab,t);
  lists.set(tab,{period,list});
  return list
 }
 const actors=new Map();
 function refresh(){
  lists.clear();
  top=ordered('life').slice(0,10).map(r=>r.publicId);
  version++;
  for(const [id,p] of actors){p.seat=top.indexOf(id)+1;p.rankVersion=version}
  const changed=king&&king!==top[0];king=top[0];
  if(changed&&actors.has(king))board.onCrown?.(rows.get(king).name)
 }
 const board={
  set(a,p){
   const key=a.publicId,r=rows.get(key);
   actors.set(key,p);p.seat=top.indexOf(key)+1;p.rankVersion=version;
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
   return {version,tab,page,pages,found,mine:index+1,rows:all.slice(page*10,page*10+10).map(r=>({
    name:r.name,c:r.c,level:require('./atlas').level(r.lifetime),seat:top.indexOf(r.publicId)+1,kp:String(tab==='life'?r.lifetime:r[tab].play)
   }))}
  }
 };
 async function restore(){
  if(!store.ranks)return;
  let cursor;
  try{
   do{
    const page=await store.ranks(cursor);
    for(const row of page.rows)if(!rows.has(row.publicId))rows.set(row.publicId,row);
    cursor=page.cursor
   }while(cursor);
   refresh()
  }catch{setTimeout(restore,30000).unref()}
 }
 restore();return board
}
function meter(a,p,w){
 let last=now(),until=0,objective=0,previousCheck=0,samples=[],goal,record=[],lastMove=0,perfect=0;
 let exchanges=new Map(),rivals=new Set();
 function accrue(t){
  const end=Math.min(t,until);
  if(end>last){
   KP.credit(a,stamp+last,stamp+end,a.seq+1,rivals,Math.max(0,Math.min(objective,end)-last));
   rivals.clear()
  }
  last=t
 }
 function mark(isGoal=false){
  const t=now();accrue(t);until=t+12000;if(isGoal)objective=until
 }
 p.contact=(q,obj)=>{
  if(w.mode==='city'||p.dead||q.kind===2)return;
  mark(obj);
  if(q.publicKeyId)rivals.add(q.publicKeyId);
  const e=exchanges.get(q)||{};e.out=now();exchanges.set(q,e)
 };
 p.engaged=q=>{const e=exchanges.get(q)||{};e.in=now();exchanges.set(q,e)};
 function cut(){
  accrue(now());until=objective=0;samples=[];exchanges.clear();rivals.clear()
 }
 function tick(){
  if(w.mode==='city')return;
  const t=now(),m=w.contest;
  if(p.dead||w.war?.winner||w.trial?.result||w.mode==='duel'&&(w.players.length!==2||m.point||m.champion||w.time<m.start))return cut();
  if(w.trial?.perfect>perfect){perfect=w.trial.perfect;mark()}
  accrue(t);
  if(t-previousCheck<250)return;
  previousCheck=t;
  while(samples.length&&t-samples[0].t>5000)samples.shift();
  let moved=0;
  for(const q of samples)moved=Math.max(moved,Math.hypot(q.x-p.x,q.z-p.z));
  for(const [q,e] of exchanges){
   if(q.dead||!w.players.includes(q)||t-Math.max(e.in||0,e.out||0)>5000){exchanges.delete(q);continue}
   if(!(e.in&&e.out)||t-Math.min(e.in,e.out)>5000||t-lastMove<2000)continue;
   const d=Math.hypot(q.x-p.x,q.z-p.z);
   if(e.x!=null&&Math.abs(d-e.distance)>=2&&Math.hypot(e.x-p.x,e.z-p.z)>=2&&t-e.at<=5000){mark();lastMove=t;e.x=null}
   if(e.x==null||t-e.at>5000)Object.assign(e,{x:p.x,z:p.z,at:t,distance:d})
  }
  samples.push({x:p.x,z:p.z,t});
  if(!w.war)return;
  const point=m.find((b,i)=>Math.abs(p.z)<=5&&Math.abs(p.x-b.x)<(i===1?6.6:3.6));
  if(!p.air&&!p.peace&&point&&(point.meter*p.team>0&&!point.clash||point.clash&&(moved>=1||until-t>=7000&&[...exchanges.values()].some(e=>t-e.out<=5000))))mark(true);
  const gate=w.players.find(q=>q.kind===3&&q.team!==p.team&&q.hp>0);
  const target=p.z*p.team>5?m.reduce((a,b)=>Math.abs(a.x-p.x)<Math.abs(b.x-p.x)?a:b):gate;
  if(!target)return;
  if(goal!==target){goal=target;record=[]}
  const distance=q=>Math.hypot(q.x-target.x,q.z-(target.z||0));
  record=record.filter(r=>t-r.t<=30000);
  const d=distance(p);
  if(samples.length>1&&distance(samples[0])-d>=4&&record.every(r=>r.d>d))mark();
  record.push({t,d})
 }
 return {tick,cut}
}
function session(store,board,id,profile,saved,send){
 let a=KP.open(saved,profile),revision=saved.revision,actor,world,clock,lastSave=now(),writing,quote,busy=false,closed=false;
 let confirmed=structuredClone(a);
 function expose(value,initial=false){
  confirmed=value;
  if(closed){board.set(value,actor);board.remove(value);return}
  Object.assign(actor,{level:require('./atlas').level(value.lifetime),gear:value.gear.slice(),owned:value.owned.slice(),
   skin:Math.floor(value.gear[0]/6),appearanceVersion:value.appearance});
  board.set(value,actor);
  if(!initial)send({privateSelf:KP.self(value)})
 }
 function snapshot(value){
  const row={revision:revision+1,change:randomUUID(),np:0,gear:value.gear,owned:value.owned,kp:value};
  return (async()=>{
   for(let pause=300;;pause=Math.min(pause*2,8000)){
    try{await store.write(id,row);revision++;return}
    catch(e){
     if(/409/.test(e.message))throw Error('conflict');
     await new Promise(r=>setTimeout(r,pause))
    }
   }
  })()
 }
 async function drain(){
  while(a.seq!==confirmed.seq){
   const next=structuredClone(a);await snapshot(next);
   if(confirmed.version!==next.version)expose(next);else {confirmed=next;if(!closed)board.set(next,actor)}
  }
 }
 function flush(){
  if(!writing&&a.seq!==confirmed.seq)writing=drain().finally(()=>writing=null);
  return writing
 }
 function answer(request,status,more={}){send({shop:{request,status,...more}})}
 const signature=b=>JSON.stringify([b.scope,b.itemId,b.setNo,b.expectedVersion,b.catalogVersion]);
 function operation(b){
  const request=b.requestId;
  if(typeof request!=='string'||!/^[-\w]{8,72}$/.test(request))return;
  const receipt=confirmed.receipts.find(r=>r.request===request);
  if(receipt){
   if(b.op!=='status'&&(receipt.quote!==b.quoteId||b.op!==receipt.op||receipt.signature!==signature(b)))return answer(request,'conflict');
   return answer(request,'applied',{self:KP.self(confirmed),spent:String(receipt.total)})
  }
  if(b.op==='status')return answer(request,busy?'pending':'unknown');
  if(busy||world.mode!=='city'||b.catalogVersion!=='ka3')return answer(request,'sync');
  try{
   if(b.op==='quote'){
    quote=KP.quote(a,b);
    const {total,costs,missing,version,expires,quoteId}=quote;
    return answer(request,'quote',{quoteId,total:String(total),costs:costs.map(String),missing,version,expires,after:String(a.wallet-total),near:townPlan.nearVendor(actor)})
   }
   if(!['commit','equip'].includes(b.op)||b.expectedVersion!==a.version)throw Error('expired');
   const free=b.op==='equip';
   if(free){quote=KP.quote(a,b);if(quote.missing.length)throw Error('funds')}
   else if(!quote||quote.quoteId!==b.quoteId||!townPlan.nearVendor(actor)||!quote.missing.length)throw Error('expired');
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
  }catch(e){answer(request,e.message)}
 }
 return {
  async prepare(){
   if(!saved.kp&&saved.revision>0)await snapshot(confirmed)
  },
  get busy(){return busy},get state(){return confirmed},
  attach(p,w){
   actor=p;world=w;quote=null;clock=meter(a,p,w);
   p.publicKeyId=a.publicId;expose(confirmed,true)
  },
  tick(){
   clock.tick();
   if(now()-lastSave>=1000){lastSave=now();flush()?.catch(()=>send({syncError:true}))}
  },
  cut(){clock.cut();quote=null;return flush()},
  close(){closed=true;board.remove(a);clock.cut();return flush()},
  operation,rank:b=>send({ranks:board.page(confirmed,b)})
 }
}
module.exports={standings,session};
