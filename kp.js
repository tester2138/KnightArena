'use strict';
const Atlas=require('./atlas'),{randomUUID}=require('node:crypto');
const base=[0,1,2,3,4,5],DAY=86400000;
const days=t=>Math.floor(t/DAY),week=t=>Math.floor((days(t)+3)/7);
function valid(a){
 return Array.isArray(a.owned)&&new Set(a.owned).size===a.owned.length&&base.every(k=>a.owned.includes(k))&&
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
 if(profile.test===true)copy.test=true;
 return copy
}
function self(a){
 return {wallet:String(a.wallet),lifetime:String(a.lifetime),owned:a.owned.slice(),gear:a.gear.slice(),level:Atlas.level(a.lifetime),
  remaining:String(a.remaining),remainderMs:a.remainder,version:a.version,held:String(a.held||0),play:String(a.play)}
}
function period(a,k,n){
 if(a[k]?.n!==n)a[k]={n,play:0,rivals:[],objective:0};
 return a[k]
}
function credit(a,start,end,sequence,rivals=[],objective=0){
 if(sequence<=a.seq)return;
 if(sequence!==a.seq+1||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=end)throw Error('Out of order');
 a.seq++;
 while(start<end){
  let stop=Math.min(end,(days(start)+1)*DAY),ms=stop-start,sum=a.remainder+ms,k=Math.floor(sum/24000);
  a.remainder=sum%24000;
  for(const b of [period(a,'day',days(start)),period(a,'week',week(start))]){
   for(let id of rivals)if(!b.rivals.includes(id))b.rivals.push(id);
   b.objective+=Math.min(ms,objective);
   if(k){b.play+=k;b.at=stop-a.remainder}
  }
  objective=Math.max(0,objective-ms);
  if(k){a.play+=k;a.lifetime+=k;a.wallet+=k;a.version++;a.reached=stop-a.remainder}
  start=stop
 }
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
 .sort((a,b)=>(life?b.lifetime-a.lifetime||b.play-a.play||a.reached-b.reached:
 b[tab].play-a[tab].play||b[tab].rivals-a[tab].rivals||b[tab].objective-a[tab].objective||a[tab].at-b[tab].at)||a.publicId.localeCompare(b.publicId))
}
function item(b){
 if(b.scope==='SET'&&Number.isInteger(b.setNo)&&b.setNo>=1&&b.setNo<=10&&!('itemId'in b))return b.setNo*6;
 if(b.scope==='ITEM'&&Number.isInteger(b.itemId)&&Atlas.catalog[b.itemId]?.enabled&&!('setNo'in b))return b.itemId;
 throw Error('selection')
}
function quote(a,b,now=Date.now()){
 const id=item(b),set=b.scope==='SET';
 return {...Atlas.offer(a,id,set),id,set,quoteId:randomUUID(),version:a.version,expires:now+60000}
}
function purchase(account,q,request,now=Date.now()){
 const found=account.receipts.find(r=>r.request===request);
 if(found){if(found.quote!==q.quoteId)throw Error('conflict');return account}
 if(q.expires<=now||q.version!==account.version)throw Error('expired');
 const a=structuredClone(account),plan=Atlas.offer(a,q.id,q.set);
 if(plan.total!==q.total||a.wallet-(a.held||0)<plan.total)throw Error('funds');
 const lines=[];
 let reserved=plan.old;
 for(const [i,id] of plan.missing.entries()){
  const price=plan.costs[i],legacy=price!==Atlas.catalog[id].price;
  let gift=legacy?0:Math.min(a.gift-(a.usedGift||0),price);
  let old=legacy?price:Math.min(a.remaining-reserved,price-gift);
  if(legacy)reserved-=price;
  const play=Math.min(price-gift-old,a.play-(a.usedPlay||0)),paid=[];
  let need=price-gift-old-play;
  for(const lot of a.lots){
   if(!need)break;
   let amount=Math.min(need,lot.left);
   if(amount){lot.left-=amount;paid.push([lot.id,amount]);need-=amount}
  }
  if(need)throw Error('funds');
  lines.push({id,price,gift,old,play,paid});
  a.usedPlay=(a.usedPlay||0)+play;a.usedGift=(a.usedGift||0)+gift;a.remaining-=old;a.spent+=price;a.wallet-=price;a.owned.push(id)
 }
 for(let id of plan.ids)a.gear[id%6]=id;
 a.version++;a.appearance++;
 a.receipts.push({request,quote:q.quoteId,version:a.version,total:plan.total,lines,at:now});
 if(!valid(a))throw Error('invalid');
 return a
}
// Offline accounting primitives only. No payment routes or browser-originated credit commands.
function settlement(account,{id,status,amount,event,refunded,original},now=Date.now()){
 if(status==='pending'||account.refunds.some(r=>r.event===event))return account;
 const a=structuredClone(account);
 let lot=a.lots.find(l=>l.id===id);
 if(status==='confirmed'){
  if(lot)return account;
  if(!Number.isSafeInteger(amount)||amount<1)throw Error('amount');
  a.lots.push({id,left:amount,amount,voided:0});a.paid+=amount;a.wallet+=amount;a.lifetime+=amount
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
  lot.left-=n;lot.voided=total;a.paid-=n;a.wallet-=n;a.lifetime-=n;a.refunds.push({event,id,n,undone})
 }else throw Error('unknown');
 a.version++;a.reached=now;
 if(!valid(a))throw Error('invalid');
 return a
}
module.exports={open,valid,credit,quote,purchase,settlement,rankings,publicRow,self};
