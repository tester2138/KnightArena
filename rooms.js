const {world}=require('./arena');
const trial=require('./trials');
const {writer}=require('./progress');
// Reserved server record, distinct from all nickname-derived account records.
const campaignId='0'.repeat(64);
function rooms(store){
 const all=new Set();
 function make(mode,restore){
  const game=world(mode,restore);
  const r={game,w:game.w,inputs:{},cache:new Map(),size:0};
  all.add(r);return r
 }
 const arena=make('arena'),city=make('city');
 let keep;
 async function campaign(){
  const record=await store.load(campaignId);
  const room=make('siege',record.campaign);
  if(room.w.war.winner)room.game.front.reset();
  room.save=writer(store,campaignId,{np:0,gear:[],owned:[]},record.revision,()=>({campaign:room.game.front.snapshot()}));
  return room
 }
 async function select(mode){
  if(mode==='siege'){
   if(!keep)keep=campaign().catch(e=>{keep=null;throw e});
   return keep
  }
  if(mode==='city')return city;
  if(mode==='trial')return make(mode);
  return arena
 }
 function guardian(r,p,index){
  delete r.inputs[p.id];p.evading=false;
  r.test=trial(r.game,p,index);
  r.paused=false;publish(r)
 }
 function publish(r){
  const {g,step,evade,...state}=r.test;
  r.w.trial={...state,id:g.id}
 }
 async function join(mode,profile,saved,team,index){
  // Pair and insert synchronously, including simultaneous arrivals.
  const r=mode==='duel'?([...all].find(o=>o.w.mode==='duel'&&o.size===1)||make(mode)):await select(mode);
  if(r.settling)await r.settling;
  if(mode==='arena'&&r.size>=20)return null;
  const p=r.game.add(profile.name,profile.c,0,saved);p.np=saved.np;
  r.size++;
  if(mode==='siege')p.team=team;
  if(mode==='duel'){
   p.team=-(r.w.players.find(q=>q!==p)?.team||-1);
   for(const q of r.w.players)r.game.spawn(q)
  }else if(mode==='trial')guardian(r,p,index);
  else r.game.spawn(p);
  r.cache.clear();return {r,p}
 }
 function leave(r,p){
  r.size--;delete r.inputs[p.id];r.w.players=r.w.players.filter(q=>q!==p);r.cache.clear();
  if(r.w.mode==='duel')for(const q of r.w.players){delete r.inputs[q.id];r.game.spawn(q)}
  if(!r.size&&r.save)r.save();
  if(!r.size&&['trial','duel'].includes(r.w.mode))all.delete(r)
 }
 function tick(dt,send){
  for(const r of all){
   if(send)r.cache.clear();
   if(r.settling||!r.size&&!r.game.front)continue;
   if(r.test){
    const p=r.w.players[0],a=r.inputs[p.id]||{};
    if(!r.paused){
     if(a.dodge){r.test.evade(a);a.dodge=false}
     r.test.step(dt,a);publish(r)
    }
   }else{
    const winner=r.w.war?.winner;
    r.game.tick(dt,r.inputs);
    if(r.save&&(winner!==r.w.war.winner||r.w.time>=(r.checkpoint||0))){
     r.save();r.checkpoint=r.w.time+2
    }
   }
  }
 }
 return {join,leave,tick,guardian,all,arena}
}
module.exports=rooms
