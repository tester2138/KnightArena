'use strict';
const {keys}=require('../telemetry.cjs');
const H=3600000,D=24*H,hot='metrics/v1/current.json',cold='metrics/v1/archive.json';
const day=h=>Math.floor(h/24);
const month=d=>new Date(d*D).toISOString().slice(0,7);
const monday=d=>d-((d+3)%7);
const seq=(length,f)=>Array.from({length},(_,i)=>f(i));
const union=(rows,k)=>new Set(rows.flatMap(r=>r.sets?.[k]||[]));
function combine(rows){
 const n={},seconds={},edges={};
 for(const r of rows){
  for(const [k,v] of Object.entries(r.n))n[k]=['peak','maxActive','step'].includes(k)?Math.max(n[k]||0,v):(n[k]||0)+v;
  for(const [id,[a,b]] of Object.entries(r.edges||{})){
   if(!edges[id])edges[id]=[a,b];else edges[id][1]=b
  }
  for(const [id,v] of Object.entries(r.seconds||{}))seconds[id]=(seconds[id]||0)+v
 }
 return {n,seconds,edges,sets:Object.fromEntries(keys.map(k=>[k,[...union(rows,k)]]))}
}
function summary(r){
 const n=r.n;
 const sums=Object.values(r.edges||{}).reduce(([x,y],[a,b])=>[x+a,y+b],[0,0]);
 return {...n,newJoin:r.sets.newJoin?.length||0,newBattle:r.sets.newBattle?.length||0,opening:sums[0],closing:sums[1],battle:r.sets.battle.length,weapons:r.sets.weapons.length,unique:r.sets.active.length,buyers:r.sets.buyers.length,joined:r.sets.joined.length,
  avg:n.seconds?+(n.online/n.seconds).toFixed(2):null,playing:n.seconds?+(n.active/n.seconds).toFixed(2):null}
}
function archive(history,hours,today){
 const rows=Object.values(hours);
 if(!rows.length)return;
 const d=day(rows[0].hour),data=combine(rows);
 history.days[d]={...data,heat:rows.filter(r=>r.n.seconds).map(r=>[r.hour%24,r.n.active,r.n.seconds,r.n.online])};
 const group=month(d);
 const days=Object.keys(history.days).filter(k=>month(+k)===group).map(k=>history.days[k]);
 history.months[group]=summary(combine(days));
 for(const k of Object.keys(history.days))if(+k<=today-90)delete history.days[k];
 for(const k of Object.keys(history.months))if(k<month(Date.UTC(new Date(today*D).getUTCFullYear(),new Date(today*D).getUTCMonth()-12,1)/D))delete history.months[k]
}
async function persist({get,put},part,now=Date.now()){
 if(!Number.isSafeInteger(part.hour)||Math.abs(part.hour-Math.floor(now/H))>2||
    !/^[a-f0-9-]{36}$/.test(part.key)||!Number.isSafeInteger(part.at))throw Error('Bad block');
 const read=async path=>{
  const item=await get(path,{access:'private',useCache:false});
  if(!item)return {};
  if(!item.blob?.etag||!item.stream)throw Error('Missing validator');
  return {value:await new Response(item.stream).json(),etag:item.blob.etag}
 };
 const write=(path,data,prior)=>put(path,JSON.stringify(data),{access:'private',contentType:'application/json',addRandomSuffix:false,
  ...(prior.etag?{allowOverwrite:true,ifMatch:prior.etag}:{allowOverwrite:false})});
 const base=await read(hot),doc=base.value||{hours:{},seen:{},at:0};
 if(Object.hasOwn(doc.seen,part.key))return;
 const d=day(part.hour);
 // Retain two open days for late arrivals. Rollover can be safely retried.
 const old=Object.values(doc.hours).filter(r=>day(r.hour)<d-1);
 if(old.length){
  const prior=await read(cold),history=prior.value||{days:{},months:{}};
  for(const past of new Set(old.map(r=>day(r.hour)))){
   const group=old.filter(r=>day(r.hour)===past);
   archive(history,group,d);
   for(const r of group)delete doc.hours[r.hour]
  }
  await write(cold,history,prior)
 }
 const prev=doc.hours[part.hour];
 doc.hours[part.hour]={...combine(prev?[prev,part]:[part]),hour:part.hour};
 doc.seen[part.key]=now;
 for(const [k,at] of Object.entries(doc.seen))if(at<now-4*H)delete doc.seen[k];
 doc.at=Math.max(doc.at,part.at);
 await write(hot,doc,base)
}
function report(current,history,now){
 const h=Math.floor(now/H),d=day(h),hours=current?.hours||{},months={...history?.months},days={...history?.days};
 for(const k of Object.keys(days))if(+k<=d-90)delete days[k];
 const rows=Object.values(hours).filter(r=>day(r.hour)>d-90);
 for(const k of new Set(rows.map(r=>day(r.hour))))archive({months,days},rows.filter(r=>day(r.hour)===k),d);
 const range=(end,len)=>seq(len,i=>days[end-len+1+i]).filter(Boolean);
 const roll=(end,len)=>{
  const data=range(end,len);
  return data.length?{...summary(combine(data)),days:data.length}:null
 };
 const highlight=seq(7,()=>seq(24,()=>[0,0,0]));
 const visits=new Map(),first=new Map(),elapsed={},samples=[],reached=new Set(),cohort=[];
 let peak=0;
 for(const [k,r] of Object.entries(days)){
  const t=+k;
  for(const [i,a,s,b] of r.heat){
   if(t>=d-28&&t<d){
    const v=highlight[(t+3)%7][i];v[0]+=a;v[1]+=s;v[2]+=b
   }
  }
  const active=new Set(r.sets.active);visits.set(t,active);
  for(const id of r.sets.fresh)if(!first.has(id))first.set(id,t);
  for(const [id,seconds] of Object.entries(r.seconds))elapsed[id]=(elapsed[id]||0)+seconds;
  for(const id of r.sets.reached)if(!reached.has(id)){
   reached.add(id);if(elapsed[id]&&t>d-30)samples.push(elapsed[id])
  }
 }
 for(const lag of [1,7,30]){
  let base=0,returned=0;
  for(const [id,t] of first){
   // Never classify an unobserved return day as churn.
   if(t<d-59||t+lag>=d||!visits.has(t+lag)||!(days[t+lag].n.seconds>=85500))continue;
   base++;if(visits.get(t+lag).has(id))returned++
  }
  cohort.push({lag,base,returned})
 }
 samples.sort((a,b)=>a-b);
 const median=samples.length?(samples[(samples.length-1)>>1]+samples[samples.length>>1])/2:null;
 const series=[
  seq(24,i=>{const r=hours[h-23+i];return {t:(h-23+i)*H,v:r?summary(r):null}}),
  seq(30,i=>({t:(d-29+i)*D,v:roll(d-29+i,1)})),
  seq(12,i=>{const start=monday(d)-(12-i)*7;return {t:start*D,v:roll(start+6,7)}}),
  seq(12,i=>{const dt=new Date(now),t=Date.UTC(dt.getUTCFullYear(),dt.getUTCMonth()-12+i,1);return {t,v:months[month(t/D)]||null}})
 ];
 for(const v of Object.values(months))peak=Math.max(peak,v.peak||0);
 const comparison=[1,7,30].map(len=>[roll(d-1,len),roll(d-len-1,len)].map(v=>v?.days===len&&v.seconds>=len*85500?v:null));
 const checks=seq(7,i=>({date:(d-i-1)*D,value:roll(d-i-1,1)}));
 const periods=[1,7,30].map(n=>roll(d,n));
 const trend=[0,1].map(back=>{
  const target=h-1-back,hr=hours[target];
  const prior=seq(4,i=>days[day(target)-7*(i+1)]?.heat.find(v=>v[0]===target%24)).filter(x=>x&&x[2]>3300);
  if(prior.length!==4||!(hr?.n.seconds>3300))return false;
  const base=prior.reduce((a,b)=>a+b[1]/b[2],0)/4;
  return base-hr.n.active/hr.n.seconds>=10&&hr.n.active/hr.n.seconds<base*.6
 });
 return {at:current?.at||null,series,periods,comparison,checks,cohort,peak,median,sampleSize:samples.length,decline:trend.every(Boolean),
  heat:highlight.map(row=>row.map(([a,s])=>s?+(a/s).toFixed(2):null))}
}
async function readHistory(db,now){
 const [recent,history]=await Promise.all([db.read(hot),db.read(cold)]);
 return report(recent,history,now)
}
module.exports={report,persist,readHistory,combine,summary,archive};
