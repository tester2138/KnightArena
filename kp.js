'use strict';
const Atlas=require('./atlas'),{randomUUID}=require('node:crypto');
const tower=require('./tower');
// Pre-52 receipts were awarded only after a group of kills. A surviving
// receipt proves all lower gates and at least one group, never unrecorded kills.
function legacyTower(a){
 const counts=tower.floors.map(()=>0);
 for(const r of a.recent||[]){
  if(r.mode!=='tower'||!Number.isInteger(r.match)||!tower.floors[r.match-1])continue;
  for(let i=0;i<r.match-1;i++)counts[i]=Math.max(counts[i],tower.floors[i].goal);
  if(r.reason==='hunt')counts[r.match-1]+=20-2*r.match
 }
 return counts
}
function towerAward(match,victim,amount,rule){
 const floor=tower.floors[match-1];
 if(!floor||floor.floor!==match||!tower.roster.some(m=>m.floor===match&&victim==='tower-'+m.id))return false;
 // Pending legacy journal records must settle at the original value.
 return rule===2?amount===floor.kp:rule===undefined&&amount===1
}
const base=[0,1,2,3,4,5],DAY=86400000;
const days=t=>Math.floor(t/DAY),week=t=>Math.floor((days(t)+3)/7);
function valid(a){
 return require('./hunt-items').valid(a)&&(a.towerKills===undefined||Array.isArray(a.towerKills)&&a.towerKills.length===7&&
  a.towerKills.every(n=>Number.isSafeInteger(n)&&n>=0))&&Array.isArray(a.owned)&&new Set(a.owned).size===a.owned.length&&base.every(k=>a.owned.includes(k))&&
  a.owned.every(k=>Number.isInteger(k)&&Atlas.catalog[k])&&Array.isArray(a.gear)&&a.gear.length===6&&
  a.gear.every((v,i)=>v%6===i&&a.owned.includes(v))&&
  [a.M,a.remaining,a.play,a.wallet,a.lifetime,a.remainder,a.spent,a.version].every(n=>Number.isSafeInteger(n)&&n>=0)&&
  a.remaining<=a.M&&a.lifetime===a.M+a.play+a.paid&&a.wallet===a.lifetime+a.gift-a.spent&&a.remainder<24000
}
function open(old,profile,now=Date.now()){
 const M=old.np;
 if(!old.kp&&old.revision&&(!old.gear||!old.owned||old.owned.some(n=>n>=36)))throw Error('Legacy profile needs review');
 const a=old.kp||{M,remaining:M,play:0,paid:0,gift:0,spent:0,wallet:M,lifetime:M,remainder:0,
  source:old.revision,version:0,appearance:0,owned:old.owned||base.slice(),gear:old.gear||base.slice(),
  reached:now,publicId:randomUUID(),name:profile.name,c:profile.c,seq:0,receipts:[],lots:[],refunds:[],review:false};
 if(a.c!==profile.c||!valid(a))throw Error('Invalid KP snapshot');
 const copy=structuredClone(a);
 copy.towerKills??=legacyTower(a);
 if(copy.archiveMs==null){copy.archiveMs=copy.remainder;copy.remainder=0;
  copy.combatBase={play:copy.play,reached:copy.reached,day:copy.day,week:copy.week}
 }
 if(copy.owned.length>Atlas.capacity)copy.review=true;
 if(profile.test===true)copy.test=true;
 return copy
}
function self(a){
 return {loot:{...a.loot},huntLook:a.huntLook?.slice()||['','',''],publicId:a.publicId,towerKills:a.towerKills.slice(),wallet:String(a.wallet),lifetime:String(a.lifetime),owned:a.owned.slice(),gear:a.gear.slice(),level:Atlas.level(a.lifetime),
  remaining:String(a.remaining),combat:a.combat||{kills:0,assists:0},recent:a.recent||[],version:a.version,held:String(a.held||0),play:String(a.play)}
}
function period(a,k,n){
 if(a[k]?.n!==n)a[k]={n,play:0,rivals:[],objective:0};
 return a[k]
}
// Replaying a signed batch never spends, re-equips or converts a legacy time fragment.
function rewards(account,entries){
 const a=structuredClone(account),lines=[];
 a.cursors??={};a.combat??={kills:0,assists:0};
 for(const {room,order,at,killId,victim,amount,reason,source,mode,match,killer,fallen,towerRule} of entries){
  if(!Number.isSafeInteger(order)||order<1||!Number.isSafeInteger(at)||!room||!killId||
   !(reason==='assist'&&amount===1||reason==='kill'&&amount===3||
     reason==='hunt'&&mode==='tower'&&towerAward(match,victim,amount,towerRule)||
     reason==='hunt'&&mode==='siege'&&(require('./wildlands').beasts.some(b=>victim==='warden-'+b.id&&amount===b.kp)||
       require('./wildlands').trails.some(b=>victim==='wild-'+b.id&&amount===b.kp))))throw Error('Invalid award');
  if((a.cursors[room]||0)>=order)continue;
  a.cursors[room]=order;
  if(mode==='tower'&&reason==='hunt'){
   a.towerKills??=legacyTower(a);
   if(towerRule===2)a.towerKills[match-1]++;
   else{
    for(let i=0;i<match-1;i++)a.towerKills[i]=Math.max(a.towerKills[i],tower.floors[i].goal);
    a.towerKills[match-1]+=20-2*match
   }
  }
  for(const [k,n] of [['day',days(at)],['week',week(at)]]){
   if(a[k]?.n>n)continue;
   const b=period(a,k,n);
   if(victim&&!b.rivals.includes(victim))b.rivals.push(victim);
   b.play+=amount;b.at=Math.max(at,b.at||0)
  }
  if(reason==='hunt')a.combat.hunts=(a.combat.hunts||0)+1;
  else a.combat[reason==='kill'?'kills':'assists']++;
  a.play+=amount;a.lifetime+=amount;a.wallet+=amount;a.version++;a.seq++;a.reached=Math.max(a.reached,at);
  for(const threshold of [500,1000])if(a.play>=threshold&&!a.combat[threshold])
   a.combat[threshold]={kills:a.combat.kills,assists:a.combat.assists,at};
  if(source==='party')a.combat.party=(a.combat.party||0)+1;
  lines.push({killId,amount,reason,at,version:a.version,room,mode,match,killer,fallen,...(source?{source}:{})})
 }
 if(!lines.length)return account;
 a.lastRewards=lines;a.recent=[...lines.slice().reverse(),...(a.recent||[])].slice(0,30);
 if(!valid(a))throw Error('Invalid award balance');
 return a
}
// Offline repair, fed the complete immutable history for this account and its migration baseline.
// Never expose a cancellation or an arbitrary amount as a client command.
function rebuild(account,baseline,history,cancelled){
 const a=structuredClone(account);
 for(const k of ['day','week','combat','towerKills','cursors','lastRewards','recent','play','reached'])a[k]=structuredClone(baseline[k]);
 a.wallet-=account.play-a.play;a.lifetime-=account.play-a.play;
 const next=rewards(a,history.filter(e=>!cancelled.has(e.killId)));
 if(next.wallet<(a.held||0)||next.play<(a.usedPlay||0)||!valid(next))throw Error('review');
 next.cursors=account.cursors;next.version=account.version+1;next.seq=account.seq+1;
 next.cancelled=[...cancelled];return next
}
function publicRow(a){
 const row={};
 for(const k of ['name','publicId','c','lifetime','reached','play'])row[k]=a[k];
 for(const k of ['day','week'])if(a[k])row[k]={...a[k],rivals:a[k].rivals.length};
 return row
}
function rankings(data,tab,now=Date.now()){
 let period=tab==='day'?days(now):week(now),life=tab==='life';
 return [...data].filter(a=>a.lifetime>0&&!a.test&&!a.blocked&&(life||a[tab]?.n===period&&a[tab].play>0))
 .sort((a,b)=>(life?b.lifetime-a.lifetime||Number(!!a.botId)-Number(!!b.botId)||b.play-a.play||a.reached-b.reached:
 b[tab].play-a[tab].play||b[tab].rivals-a[tab].rivals||b[tab].objective-a[tab].objective||a[tab].at-b[tab].at)||a.publicId.localeCompare(b.publicId))
}
function item(b){
 if(b.scope==='SET'&&Number.isInteger(b.setNo)&&b.setNo>=1&&b.setNo<=10&&!('itemId'in b))return b.setNo*6;
 if(b.scope==='ITEM'&&Number.isInteger(b.itemId)&&Atlas.catalog[b.itemId]?.enabled&&!('setNo'in b))return b.itemId;
 throw Error('selection')
}
function quote(a,b,now=Date.now()){
 const id=item(b),set=b.scope==='SET';
 const plan=Atlas.offer(a,id,set,b.useLegacy===true);
 if(plan.extra)throw Error('capacity');
 if(plan.useLegacy&&!plan.old)throw Error('legacy');
 return {...plan,id,set,scope:b.scope,catalogVersion:Atlas.version,...(set?{setNo:b.setNo}:{itemId:b.itemId}),quoteId:randomUUID(),version:a.version,expires:now+60000}
}
function purchase(account,q,request,now=Date.now()){
 const found=account.receipts.find(r=>r.request===request);
 if(found){if(found.quote!==q.quoteId)throw Error('conflict');return account}
 if(q.catalogVersion!==Atlas.version||q.expires<=now||q.version!==account.version)throw Error('expired');
 const a=structuredClone(account),plan=Atlas.offer(a,q.id,q.set,q.useLegacy);
 if(plan.extra)throw Error('capacity');
 if(plan.old!==q.old||plan.burn!==q.burn)throw Error('expired');
 if(plan.total!==q.total||['ids','costs','missing'].some(k=>plan[k].join()!==q[k].join())||a.wallet-(a.held||0)<plan.total)throw Error('funds');
 const lines=[];
 let regular=plan.burn-plan.old;
 for(const [i,id] of plan.missing.entries()){
  const price=plan.costs[i],legacy=price!==Atlas.catalog[id].price;
  let gift=legacy?0:Math.min(a.gift-(a.usedGift||0),price);
  let old=legacy?price:Math.min(regular,price-gift);
  if(!legacy)regular-=old;
  const play=Math.min(price-gift-old,a.play-(a.usedPlay||0)),paid=[];
  let need=price-gift-old-play;
  for(const lot of a.lots){
   if(!need)break;
   let amount=Math.min(need,lot.left);
   if(amount){lot.left-=amount;paid.push([lot.id,amount]);need-=amount}
  }
  if(need)throw Error('funds');
  lines.push({id,price,list:Atlas.catalog[id].price,gift,old,play,paid});
  a.usedPlay=(a.usedPlay||0)+play;a.usedGift=(a.usedGift||0)+gift;a.remaining-=old;a.spent+=price;a.wallet-=price;a.owned.push(id)
 }
 for(let id of plan.ids)a.gear[id%6]=id;
 a.version++;a.appearance++;
 a.receipts.push({request,scope:q.scope,setNo:q.setNo,quote:q.quoteId,version:a.version,catalog:Atlas.version,useLegacy:q.useLegacy,total:plan.total,lines,at:now});
 if(!valid(a))throw Error('invalid');
 return a
}
// Settlement is called only with verified store events. No client supplies a KP amount.
function settlement(account,{id,status,amount,event,refunded,original},now=Date.now()){
 if(status==='pending'||account.refunds.some(r=>r.event===event))return account;
 const a=structuredClone(account);
 let lot=a.lots.find(l=>l.id===id);
 if(status==='confirmed'){
  if(lot)return account;
  if(!Number.isSafeInteger(amount)||amount<1)throw Error('amount');
  a.lots.push({id,left:amount,amount,voided:0,at:now});a.paid+=amount;a.wallet+=amount;a.lifetime+=amount
 }else if(status==='refund'&&lot){
  if(![original,refunded].every(Number.isSafeInteger)||original<=0||refunded>original||refunded<0)throw Error('amount');
  const total=Number(BigInt(lot.amount)*BigInt(refunded)/BigInt(original)),n=total-lot.voided;
  if(n<=0)return account;
  const undone=[];
  for(const r of a.receipts.slice().reverse())for(const l of r.lines.slice().reverse()){
   if(lot.left>=n||!l.paid.some(([k])=>k===id)||a.refunds.some(x=>x.undone.includes(r.request+'/'+l.id)))continue;
   undone.push(r.request+'/'+l.id);
   for(const [k,v] of l.paid)a.lots.find(x=>x.id===k).left+=v;
   a.usedPlay-=l.play;a.usedGift-=l.gift;a.remaining+=l.old;a.spent-=l.price;a.wallet+=l.price;
   a.owned.splice(a.owned.indexOf(l.id),1);if(a.gear[l.id%6]===l.id)a.gear[l.id%6]=l.id%6
  }
  if(lot.left<n)throw Error('review');
  lot.left-=n;lot.voided=total;a.paid-=n;a.wallet-=n;a.lifetime-=n;a.refunds.push({event,id,n,undone,at:now,restored:account.spent-a.spent})
 }else throw Error('unknown');
 if(status==='refund')a.appearance++;
 a.version++;a.reached=now;
 if(!valid(a))throw Error('invalid');
 return a
}
module.exports={open,valid,rewards,rebuild,item,quote,purchase,settlement,rankings,publicRow,self};
