'use strict';
// Only anonymous counters and opaque cohort keys cross the analytics boundary.
// No I/O on input, simulation or transaction paths.
const {randomUUID}=require('node:crypto');
const H=3600000,interval=300000;
const plus=(o,k,v=1)=>o[k]=(o[k]||0)+v;
const keys=['newJoin','newBattle','active','buyers','joined','battle','fresh','weapons','reached'];
const empty=hour=>({hour,n:{},edges:{},sets:Object.fromEntries(keys.map(k=>[k,new Set()])),seconds:{}});
const packet=r=>({...r,sets:Object.fromEntries(keys.map(k=>[k,[...r.sets[k]]]))});
function platform(ua=''){
 if(!ua)return 'unknown';
 if(!ua.includes('DaggerMobile/'))return 'web';
 return /Android/i.test(ua)?'android':/iPhone|iPad|Macintosh|iPod/i.test(ua)?'ios':'unknown';
}
function monitor(send,clock=Date.now){
 const online=new Map(),closing=new Map(),left=new Map(),victims=new Map(),out=[];
 let serial=0;
 let batch=empty(Math.floor(clock()/H)),lastBlock=Math.floor(clock()/interval),sent=0,failed=0,lost=0;
 let inFlight,previous=clock(),step=0,over=0,frames=0,skips=0;
 const bins=new Uint32Array(102);
 const row=()=>{
  const h=Math.floor(clock()/H);
  if(batch.hour!==h){seal();batch=empty(h)}
  return batch;
 };
 function seal(){
  if(!Object.keys(batch.n).length)return;
  if(out.length>=12){out.shift();lost++}
  serial++;out.push({...packet(batch),key:randomUUID(),at:clock()});
  batch=empty(Math.floor(clock()/H));
 }
 async function pump(){
  if(inFlight)return inFlight;
  inFlight=(async()=>{
   while(out.length){
    const head=out[0];
    try{await send(head);sent=clock();if(head===out[0])out.shift()}
    catch{failed++;break}
   }
  })().finally(()=>{inFlight=null});
  return inFlight
 }
 function touch(id){
  const p=online.get(id);if(!p)return;
  const now=clock();p.last=now;
  if(p.seen===serial&&batch.hour===Math.floor(now/H))return;
  const r=row();p.seen=serial;
  if(!r.sets.active.has(p.uid)){
   r.sets.active.add(p.uid);
   if(p.registered&&now-p.registered<30*86400000)r.sets.fresh.add(p.uid)
  }
 }
 function live(){
  const now=clock(),modes={},devices={},builds={};let active=0;
  for(const p of online.values()){
   plus(devices,p.device);if(p.device!=='web')plus(builds,p.build||'unknown');
   const m=modes[p.mode]??={online:0,active:0};m.online++;
   if(now-p.last<60000){m.active++;active++}
  }
  return {version:1,at:now,online:online.size,active,modes,devices,builds,step,over,skips,failed,lost,sent,queue:out.length}
 }
 function attach(id,profile,state,mode,ua){
  if(profile.test||profile.excluded||state.test||state.botId)return;
  const uid=profile.aid;
  if(!/^[0-9a-f]{24}$/.test(uid||''))return;
  const r=row();
  let p=online.get(id);
  if(!p){
   p={uid,registered:profile.registeredAt,c:profile.c,device:platform(ua),build:/DaggerBuild\/([0-9]{1,6})\b/.exec(ua)?.[1],last:-Infinity,party:1,
    cid:uid+'-'+(profile.slot||0),track:!!profile.registeredAt&&state.play<200};
   online.set(id,p);
   r.sets.joined.add(uid);if(p.registered)r.sets.newJoin.add(uid);
   if(clock()-(left.get(uid)??-Infinity)>90000)plus(r.n,'sessions');
   else plus(r.n,'reconnect');
   left.delete(uid);
   r.n.peak=Math.max(r.n.peak||0,online.size)
  }
  if(mode!==p.mode){
   p.mode=mode;plus(r.n,'entries_'+mode);
   if(['siege','duel','arena','tower'].includes(mode)){r.sets.battle.add(uid);if(p.registered)r.sets.newBattle.add(uid)}
  }
 }
 function leave(id,natural){
  const p=online.get(id);if(!p)return;
  if(!natural)plus(row().n,'drops');
  left.set(p.uid,clock());closing.set(id,p);online.delete(id)
 }
 function frame(elapsed){
  const index=Math.min(101,Math.ceil(elapsed));
  bins[index]++;frames++;
  if(elapsed>25)over++
 }
 function sample(){
  const t=clock(),r=row(),n=r.n;
  if(t-previous>2100)plus(n,'gap',Math.floor((t-previous)/1000)-1);
  previous=t;
  let a=0,acc=0;
  for(let i=0;i<bins.length;i++){acc+=bins[i];if(acc>=frames*.95){step=i;break}}
  bins.fill(0);frames=0;
  n.step=Math.max(n.step||0,step);
  plus(n,'seconds');plus(n,'online',online.size);
  n.peak=Math.max(n.peak||0,online.size);
  for(const p of online.values()){
   plus(n,'device_'+p.device);plus(n,'mode_'+p.mode);
   if(t-p.last>=60000)continue;
   a++;plus(n,'active_'+p.mode);
   if(p.track&&t-p.registered<60*86400000)plus(r.seconds,p.cid);
   if(['arena','siege','duel','tower'].includes(p.mode)){
    plus(n,'classSec'+p.c);plus(n,'partySec'+p.party)
   }
  }
  plus(n,'active',a);n.maxActive=Math.max(n.maxActive||0,a);
  for(const [key,end] of left)if(t-end>90000)left.delete(key);
  const b=Math.floor(t/interval);
  if(lastBlock!==b||(!sent&&!out.length&&n.seconds===30)){
   lastBlock=b;seal();void pump()
  }else if(out.length&&n.seconds%30===0)void pump()
 }
 function commit(id,before,after){
  const p=online.get(id)||closing.get(id);if(!p||before===after)return;
  const r=row(),n=r.n;
  const earn=after.play-before.play,paid=after.paid-before.paid;
  if(after.wallet!==before.wallet){
   const edge=r.edges[p.cid]??=[before.wallet,before.wallet];edge[1]=after.wallet
  }
  if(earn>0){
   plus(n,'earned',earn);
   for(const e of after.lastRewards||[]){
    plus(n,'earned_'+e.mode,e.amount);
    plus(n,'classKP'+p.c,e.amount);plus(n,'partyKP'+p.party,e.amount);
    if(e.reason==='assist'){plus(n,e.source==='party'?'partyAssist':'directAssist')}
    if(e.reason==='kill')plus(n,victims.get(e.killId)||'otherKill');
    if(e.reason==='hunt')plus(n,'hunts');
    const target=victims.get(e.killId);
    if(target?.startsWith('boss')){
     plus(n,target+'KP',e.amount);plus(n,target+'Shares');
     if(e.reason==='hunt')plus(n,target)
    }
   }
   if(before.play<200&&after.play>=200){
    if(p.track&&clock()-p.registered<60*86400000)r.sets.reached.add(p.cid);
    p.track=false
   }
  }
  if(paid){
   const source=(paid>0?after.lots:after.refunds).at(-1)?.id?.split(':')[0];
   const provider=['google','apple'].includes(source)?source:'other';
   plus(n,paid>0?'loaded':'refund',Math.abs(paid));
   plus(n,(paid>0?'loaded_':'refund_')+provider,Math.abs(paid));
   plus(n,paid>0?'loads':'refunds');
  }
  const spent=after.spent-before.spent;
  if(spent<0)plus(n,'restored',-spent);
  if(after.receipts?.length&&after.receipts.at(-1)?.request!==before.receipts?.at(-1)?.request)touch(id);
  if(spent>0){
   const sale=after.receipts.at(-1);
   plus(n,'spent',spent);plus(n,'sales');r.sets.buyers.add(p.uid);
   if(sale.scope==='SET')plus(n,'set'+sale.setNo);
   for(const l of sale.lines){
    plus(n,'item'+l.id);plus(n,'price'+l.id,l.price);
    if(l.id%6===0)r.sets.weapons.add(p.uid)
   }
  }
  plus(n,'net',after.wallet-before.wallet);
  plus(n,'gift',after.gift-before.gift)
 }
 return {attach,leave,touch,live,frame,sample,commit,retire(id){closing.delete(id)},
  party(id,size){const p=online.get(id);if(p)p.party=Math.max(1,Math.min(5,size||1))},
  skip(){skips++;plus(row().n,'skips')},
  error(){plus(row().n,'errors')},
  target(e){
   const boss=/^warden-(10|[1-9])$/.exec(e.victim);
   victims.set(e.killId,boss?'boss'+boss[1]:e.victimType==='bot'?'bot':e.victimType==='player'?'pvp':'otherKill');
   if(victims.size>4096)victims.delete(victims.keys().next().value)
  },
  async flush(){seal();if(inFlight)await inFlight;if(out.length)await pump()}
 }
}
module.exports={monitor,platform,keys};
