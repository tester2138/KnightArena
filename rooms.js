const {world}=require('./arena');
const trial=require('./trials');
const {writer}=require('./progress');
// Reserved server record, distinct from all nickname-derived account records.
const campaignId='0'.repeat(64);
const league=require('./league');
function rooms(store,award=()=>{}){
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
  if(mode==='ranked'){
   let r=[...all].find(r=>r.w.mode==='ranked'&&r.size+(r.reserved||0)<6&&r.w.contest.start==null);
   if(!r){r=make(mode);r.w.contest={blue:0,red:0}}
   r.reserved=(r.reserved||0)+1;
   return r
  }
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
 let champion,frontline;
 function queueSignal(){
  const open=[...all].find(r=>r.w.mode==='duel'&&r.size===1&&!r.w.contest?.champion);
  city.w.contest={frontline,waiting:open?.w.players[0].name,champion:champion?.name}
 }
 function resetRound(r,round){
  const w=r.w;
  r.game.clearPending();
  for(const q of w.players){
   delete r.inputs[q.id];r.game.spawn(q);q.peace=0;q.hit=0
  }
  w.contest={round,start:w.time+3,radius:17}
 }
 function duelTick(r,dt){
  const w=r.w,m=w.contest;
  if(w.players.length<2||m.champion)return;
  if(m.point){
   w.time+=dt;
   if(w.time>=m.next)resetRound(r,m.round+1);
   return
  }
  if(w.time<m.start){
   w.time+=dt;
   for(const p of w.players)delete r.inputs[p.id];
   return
  }
  m.radius=Math.max(4,17-Math.max(0,w.time-m.start-35)*.4);
  r.game.tick(dt,r.inputs);
  const fallen=w.players.find(p=>p.dead);
  if(!fallen)return;
  const victor=w.players.find(p=>p!==fallen);
  m.point=victor.id;m.next=w.time+2;
  if(victor.kills>=2){
   m.champion=victor.name;m.score=w.players.map(p=>[p.id,p.kills]);
   champion={name:victor.name,until:city.w.time+300};queueSignal()
  }
  r.game.clearPending();
  for(const p of w.players)p.run=false
 }
 async function join(mode,profile,saved,team,index){
  // Pair and insert synchronously, including simultaneous arrivals.
  const r=mode==='duel'?([...all].find(o=>o.w.mode==='duel'&&o.size===1&&!o.w.contest?.champion)||make(mode)):await select(mode);
  if(r.settling)await r.settling;
  if(mode==='arena'&&r.size>=20)return null;
  const p=r.game.add(profile.name,profile.c,0,saved);p.np=saved.np;
  r.size++;
  Object.defineProperty(p,'profile',{value:{id:profile.id,name:profile.name,c:profile.c}});
  if(mode==='ranked'){
   r.reserved--;p.rating=profile.rating||1000;r.game.spawn(p);league.draft(r);r.cache.clear();return {r,p}
  }
  if(mode==='siege')p.team=team;
  if(mode==='duel'){
   p.team=-(r.w.players.find(q=>q!==p)?.team||-1);
   resetRound(r,1);queueSignal()
  }else if(mode==='trial')guardian(r,p,index);
  else r.game.spawn(p);
  r.cache.clear();return {r,p}
 }
 function leave(r,p){
  if(r.w.mode==='ranked')league.conclude(r,-p.team,'leave',award);
  r.size--;delete r.inputs[p.id];r.w.players=r.w.players.filter(q=>q!==p);r.cache.clear();
  if(r.w.mode==='duel'){
   if(!r.w.contest?.champion){
    for(const q of r.w.players){q.kills=q.deaths=q.streak=0}
    resetRound(r,1)
   }
   queueSignal()
  }
  if(!r.size&&r.save)r.save();
  if(!r.size&&['trial','duel','ranked'].includes(r.w.mode))all.delete(r)
 }
 function tick(dt,send){
  if(champion&&city.w.time>=champion.until){champion=null;queueSignal()}
  for(const r of all){
   if(send)r.cache.clear();
   if(r.settling||!r.size&&!r.game.front)continue;
   if(r.w.mode==='ranked'){league.advance(r,dt,award);continue}
   if(r.w.mode==='duel'){duelTick(r,dt);continue}
   if(r.test){
    const p=r.w.players[0],a=r.inputs[p.id]||{};
    if(!r.paused){
     if(a.dodge){r.test.evade(a);a.dodge=false}
     r.test.step(dt,a);publish(r)
    }
   }else{
    const winner=r.w.war?.winner;
    r.game.tick(dt,r.inputs);
    if(r.save&&send&&r.w.time>=(r.newsAt||0)){
     r.newsAt=r.w.time+1;
     frontline={bridges:r.w.contest.map(b=>b.owner),health:r.game.front.gates.map(g=>Math.ceil(100*g.hp/g.maxHP))};
     queueSignal()
    }
    if(r.save&&(winner!==r.w.war.winner||r.w.time>=(r.checkpoint||0))){
     r.save();r.checkpoint=r.w.time+2
    }
   }
  }
 }
 return {join,leave,tick,guardian,all,arena}
}
module.exports=rooms
