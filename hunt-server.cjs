'use strict';
const {randomInt,randomUUID}=require('node:crypto');
const items=require('./hunt-items');
const ttl=90000,range=3.5;
// These weights stay in the world process. One draw, disjoint windows.
 const chances=new Map();
 for(const e of items.primary){
  const base=Math.round(1000*Math.pow(.05,e.weight)),armor=items.outfits.get(e.source);
  chances.set(e.code,base);
  if(armor)chances.set(armor.code,Math.floor(base*.97))
 }
 function select(source,value){
  const first=items.bySource.get(source);if(!first)return;
  const threshold=chances.get(first.code);
  if(value<threshold)return first;
  const second=items.outfits.get(source);
  if(second&&value<threshold+chances.get(second.code))return second
 }
function ground(w,roll=()=>randomInt(1000000),now=Date.now){
 const active=new Map();
 let revision=0,cache;
 function dirty(){revision++;cache=null}
 function expire(){
  if(!active.size)return;
  const t=now();
  for(const [id,d] of active)if(t>=d.until){active.delete(id);dirty()}
 }
 function drop(source,q){
  const item=select(source,roll());
  if(!item)return;
  const d={id:randomUUID(),code:item.code,x:q.x,z:q.z,until:now()+ttl};
  active.set(d.id,d);dirty();return d
 }
 // Arena closes a life before calling this hook. Trial uses a separate victory transition.
 w.onHunt=(q,p)=>{
  if(!p||p.kind!==0||!w.players.includes(p))return;
  if(w.mode==='tower'&&q.kind===5)return drop('tower-'+q.beast,q);
  if(w.mode==='siege'&&(q.kind===4||q.kind===5))return drop((q.kind===4?'warden-':'wild-')+q.beast,q)
 };
 let victory=false;
 function win(i,p){
  if(w.mode!=='trial'||victory)return;
  victory=true;return drop('trial-'+i,p)
 }
 function packet(last){
  expire();
  if(last===revision)return;
  cache=JSON.stringify({ground:[...active.values()],clock:now()});
  return [revision,cache]
 }
 async function take(id,p,ledger){
  expire();
  const d=active.get(id);
  if(!d)return 'gone';
  if(!p||p.kind!==0||p.dead||!(p.hp>0)||!w.players.includes(p)||w.war?.winner)return 'invalid';
  if(!(Math.hypot(p.x-d.x,p.z-d.z)<=range))return 'closer';
  // Consume the room token synchronously, before account IO can yield.
  active.delete(id);dirty();
  try{await ledger.hunt(d.code,true);return 'taken'}
  catch{
   if(now()<d.until){active.set(id,d);dirty()}
   return 'failed'
  }
 }
 return {packet,take,win,item:id=>active.get(id)?.code}
}
module.exports={ground,ttl,range,chances,select};
