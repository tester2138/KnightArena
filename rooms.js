const {world}=require('./arena');
const trial=require('./trials');
const {writer}=require('./progress');
// Reserved server record, distinct from all nickname-derived account records.
const campaignId='0'.repeat(64);
function rooms(store,onDeath,partyAssist,partyOf=()=>null){
 const tower=require('./tower');
 function align(r){
  const teams=new Map();
  for(const p of r.w.players)if(!p.kind){
   const party=partyOf(p.publicKeyId);
   if(party&&!teams.has(party))teams.set(party,p.id);
   p.team=party?teams.get(party):0
  }
 }
 const all=new Set();
 function make(mode,restore){
  const game=world(mode,restore,store.classicFixture===true);game.onDeath?.(onDeath);game.onParty?.(partyAssist);
  for(const p of game.w.players)if(p.botId)p.tag=require('./social').code(p.botId);
  const r={game,w:game.w,inputs:{},cache:new Map(),size:0};
  if(['siege','tower','trial'].includes(mode))r.ground=require('./hunt-server.cjs').ground(game.w);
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
  if(mode==='tower'){
   const floor=index??1;
   if(!Number.isInteger(floor)||floor<1||floor>tower.unlocked(saved.towerKills))return null;
   const available=[...all].filter(x=>x.w.mode===mode&&x.w.contest.floor===floor&&x.size<tower.capacity);
   const party=partyOf(saved.publicId);
   const r=(party&&available.find(x=>x.w.players.some(q=>!q.kind&&partyOf(q.publicKeyId)===party)))||available[0]||make(mode,{floor});
   const joined=insert(r,mode,profile,saved,team);
   joined.p.publicKeyId=saved.publicId;align(r);return joined
  }
  // Pair and insert synchronously, including simultaneous arrivals.
  const r=mode==='duel'?([...all].find(o=>o.w.mode==='duel'&&o.size===1&&!o.w.contest?.champion)||make(mode)):await select(mode);
  if(r.settling)await r.settling;
  if(!fits(r,mode,team,1))return null;
  return insert(r,mode,profile,saved,team,index)
 }
 function insert(r,mode,profile,saved,team,index){
  const p=r.game.add(profile.name,profile.c,0,saved);
  r.game.bind?.(p,profile.id);r.size++;
  if(mode==='siege')p.team=team;
  if(mode==='duel'){
   p.team=-(r.w.players.find(q=>q!==p)?.team||-1);
   resetRound(r,1);queueSignal()
  }else if(mode==='trial')guardian(r,p,index);
  else r.game.spawn(p);
  r.cache.clear();return {r,p}
 }
 function fits(r,mode,team,n){
  if(mode==='arena')return r.size+n<=20;
  if(mode==='siege')return !r.w.war.winner&&r.w.players.filter(p=>p.kind===0&&p.team===team).length+n<=(Number(process.env.SIEGE_SIDE_LIMIT)||Infinity);
  return true
 }
 async function group(mode,team,rows,valid){
  if(!['arena','siege'].includes(mode)||rows.length<1||rows.length>5)return null;
  const r=await select(mode);
  if(r.settling)await r.settling;
  if(!valid()||!fits(r,mode,team,rows.length))return null;
  // No async boundary between the capacity check and the last insertion.
  const added=[];
  try{for(const {profile,saved} of rows)added.push(insert(r,mode,profile,saved,team));return added}
  catch(e){for(const {p} of added)leave(r,p);throw e}
 }
 function leave(r,p){
  r.size--;delete r.inputs[p.id];r.w.players=r.w.players.filter(q=>q!==p);r.cache.clear();
  if(r.w.mode==='duel'){
   if(!r.w.contest?.champion){
    for(const q of r.w.players){q.kills=q.deaths=q.assists=q.pvpStreak=q.streak=0}
    resetRound(r,1)
   }
   queueSignal()
  }
  if(!r.size&&r.save)r.save();
  if(r.w.mode==='tower')delete r.w.contest.counts[p.id];
  if(!r.size&&['trial','duel','tower'].includes(r.w.mode))all.delete(r)
 }
 function tick(dt,send){
  if(champion&&city.w.time>=champion.until){champion=null;queueSignal()}
  for(const r of all){
   if(send)r.cache.clear();
   if(r.settling||!r.size&&!r.game.front)continue;
   if(r.w.mode==='duel'){duelTick(r,dt);continue}
   if(r.test){
    const p=r.w.players[0],a=r.inputs[p.id]||{};
    if(!r.paused){
     if(a.dodge){r.test.evade(a);a.dodge=false}
     const before=r.test.result;
     r.test.step(dt,a);
     if(!before&&r.test.result==='won')r.ground.win(r.test.index,p);
     publish(r)
    }
   }else{
    if(r.w.mode==='tower')align(r);
    const winner=r.w.war?.winner;
    if(r.game.front)r.w.vacant=!r.size;
    r.game.tick(dt,r.inputs);
    if(r.save&&send&&r.w.time>=(r.newsAt||0)){
     r.newsAt=r.w.time+1;
     frontline={counts:[1,-1].map(t=>r.w.players.filter(p=>p.team===t&&p.kind<2).length),bridges:r.w.contest.map(b=>b.owner),star:r.w.contest.findIndex(b=>b.star),health:r.game.front.gates.map(g=>Math.ceil(100*g.hp/g.maxHP))};
     queueSignal()
    }
    if(r.save&&(winner!==r.w.war.winner||r.w.time>=(r.checkpoint||0)||r.w.dirtyHunt)){
     r.save();r.w.dirtyHunt=false;r.checkpoint=r.w.time+2
    }
   }
  }
 }
 return {join,group,leave,tick,guardian,all,arena,city}
}
module.exports=rooms
