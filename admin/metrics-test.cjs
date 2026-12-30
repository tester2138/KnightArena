'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const {monitor,keys,platform}=require('../telemetry.cjs'),KP=require('../kp');
const {persist,report,combine,summary}=require('./history.cjs');
const {support}=require('./insights.cjs');
const H=3600000,D=24*H;
(async()=>{
 let t=Date.UTC(2026,1,1,23,45),outage=true;
 const blocks=[],db=new Map();
 const store={
  get:async k=>db.has(k)?{stream:Response.json(db.get(k)).body,blob:{etag:'current'}}:null,
  put:async(k,v,opts)=>{assert.equal(opts.access,'private');if(db.has(k))assert.equal(opts.ifMatch,'current');db.set(k,JSON.parse(v))}
 };
 const m=monitor(async part=>{if(outage)throw Error('offline');blocks.push(part);await persist(store,part,t)},()=>t);
 const profile={name:'private-name',aid:'a'.repeat(24),c:2,registeredAt:t};
 let a=KP.open({revision:0,np:0},profile,t);
 const commit=b=>{m.commit('p',a,b);a=b};
 for(const other of [{test:true},{excluded:true},{aid:''}])m.attach('e',{...profile,...other},a,'city');
 m.attach('bot',profile,{botId:'bot'},'city');assert.equal(m.live().online,0);
 m.attach('p',profile,a,'city','Android DaggerMobile/1');assert.equal(m.live().active,0);
 assert.equal(platform('iPhone DaggerMobile/1'),'ios');assert.equal(platform(),'unknown');
 m.touch('p');m.sample();m.attach('p',profile,a,'siege');m.party('p',3);
 const item={id:'google:private-order',status:'confirmed',amount:10000};
 commit(KP.settlement(a,item,t));commit(KP.settlement(a,item,t));
 const quote=KP.quote(a,{scope:'SET',setNo:1},t);
 commit(KP.purchase(a,quote,'sale',t));commit(KP.purchase(a,quote,'sale',t));
 commit(KP.purchase(a,KP.quote(a,{scope:'ITEM',itemId:6},t),'free',t));
 commit(KP.settlement(a,{...item,status:'refund',original:10,refunded:10,event:'void'},t));
 assert.equal(a.wallet,0);
 for(let i=0;i<600;i++){
  t+=1000;m.frame(2);m.sample();if(i===59)assert.equal(m.live().active,0);
  if(i%30===0)await new Promise(r=>setImmediate(r))
 }
 assert.equal(blocks.length,0);assert(m.live().failed>0&&m.live().queue<=12);
 const events=[{reason:'kill',victimType:'player',amount:3},{reason:'assist',source:'party',amount:1},{reason:'hunt',victim:'warden-1',amount:require('../wildlands').beasts[0].kp}]
  .map((e,i)=>({...e,killId:'event'+i,room:'test',order:i+1,mode:'siege',at:t}));
 events.forEach(e=>m.target(e));m.leave('p',false);
 commit(KP.rewards(a,events));commit(KP.rewards(a,events));m.retire('p');
 m.attach('q',{...profile,slot:1},a,'arena');m.touch('q');
 assert.equal(m.live().active,1);assert.equal(m.live().online,1);
 outage=false;await m.flush();assert.equal(m.live().queue,0);
 for(const part of blocks)await persist(store,part,t);
 assert(!JSON.stringify(blocks).includes('private-'));
 const n=summary(combine(blocks));
 assert.equal(n.sessions,1);assert.equal(n.reconnect,1);assert.equal(n.unique,1);assert.equal(n.battle,1);
 assert.equal(n.spent,quote.total);assert.equal(n.sales,1);assert.equal(n.buyers,1);assert.equal(n.set1,1);
 assert.equal(n.loaded_google,10000);assert.equal(n.refund,10000);assert.equal(n.restored,n.spent);
 assert.equal(n.pvp,1);assert.equal(n.boss1,1);assert.equal(n.partyAssist,1);assert.equal(n.net,a.wallet);
 assert.equal(n.earned,a.play);assert.equal(n.closing-n.opening,a.wallet);
 const view=()=>report(db.get('metrics/v1/current.json'),db.get('metrics/v1/archive.json'),t);
 assert.equal(view().periods[0].spent,quote.total);assert.equal(view().cohort[0].base,0);
 t=Date.UTC(2026,1,2);m.sample();await m.flush();assert.equal(view().periods[0].unique,0);
 for(let i=1;i<=32;i++){
  t=Date.UTC(2026,1,1+i,23);
  const sets=Object.fromEntries(keys.map(k=>[k,[]]));sets.active=[profile.aid];
  await persist(store,{hour:t/H,at:t,key:crypto.randomUUID(),sets,n:{active:500,online:700,seconds:86400,peak:2}},t)
 }
 const v=view();assert.deepEqual(v.series.map(x=>x.length),[24,30,12,12]);
 assert.equal(v.periods[2].unique,1);assert.equal(v.series[3].at(-1).v.unique,1);
 assert.equal(v.series[2].at(-1).v.unique,1);assert(v.cohort.every(r=>r.returned===1&&r.base===1));
 assert(!JSON.stringify(v).includes(profile.aid));
 const requests=await support({list:async()=>({blobs:[28,31].map(d=>({uploadedAt:t-d*D}))})},t);
 assert.equal(requests.deletions.soon,1);assert.equal(requests.deletions.overdue,1);
 console.log('Metrics: private rollups, 10 min outage, midnight, weeks, months, D1/7/30, confirmed sale, refund, replay OK');
})().catch(e=>{console.error(e);process.exitCode=1});
