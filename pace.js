'use strict';
// Volatile per-connection samples. Never log player identifiers, chats, positions or receipts.
// No reads/writes of balances. Active = meaningful movement, jump or cast in the last 10 seconds.
function pace(){
 const online=new Map(),samples=new Map(),thresholds=[];
 const valid=mode=>['siege','arena','duel','tower'].includes(mode);
 function bind(id,c,play){
  const tracker={c,play,first:play===0,seconds:0,last:-Infinity};
  online.set(id,tracker);
  return {
   input(a,t){if(a.x||a.z||a.jump||a.dodge||Number.isInteger(a.k)&&a.k>=0)tracker.last=t},
   sample(mode,size,t){if(valid(mode)){
    const current=row(tracker,mode,size);
    current.seconds++;
    if(t-tracker.last<10000){current.active++;tracker.seconds++}
   }else tracker.last=-Infinity},
   close(){if(online.get(id)===tracker)online.delete(id)}
  }
 }
 function row(p,mode,size){
  const key=mode+'/'+p.c+'/'+size;
  if(!samples.has(key))samples.set(key,new Map());
  const group=samples.get(key);
  if(!group.has(p))group.set(p,{active:0,seconds:0,all:0,activeKP:0});
  return group.get(p)
 }
 function event(e,size){
  if(!valid(e.mode))return;
  for(const reward of e.rewards){
   const p=online.get(reward.id);if(!p)continue;
   const r=row(p,e.mode,size(reward.id));r.all+=reward.amount;
   if(e.at-p.last<10000)r.activeKP+=reward.amount;
   p.play+=reward.amount;
   if(p.first&&p.play>=200){p.first=false;thresholds.push(p.seconds)}
  }
 }
 function median(values){
  if(!values.length)return null;
  values.sort((a,b)=>a-b);
  return Math.round(50*(values[(values.length-1)>>1]+values[values.length>>1]))/100
 }
 function take(){
  const rows=[];
  for(const [group,map] of samples){
   const v=[...map.values()],sum=k=>v.reduce((a,r)=>a+r[k],0);
   const rates=v.filter(r=>r.active>=60).map(r=>3600*r.activeKP/r.active);
   rows.push({group,samples:v.length,seconds:sum('seconds'),active:sum('active'),kp:sum('all'),activeKP:sum('activeKP'),n:rates.length,medianPerHour:median(rates)})
  }
  samples.clear();return {rows,first200Count:thresholds.length,first200Seconds:median(thresholds.splice(0))}
 }
 return {bind,event,take}
}
module.exports=pace;
