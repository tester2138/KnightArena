"use strict";
const TAU=Math.PI*2, {sin,cos,hypot,atan2,max,min,random}=Math;
const classes=[
 ["Savaşçı","Ağır zırh · Yakın dövüş",1550,6.5,"#ff782d",["Yarma","Hilal","Ezici","Hücum","Kasırga","Demir Ten","Kıyamet"]],
 ["Suikastçı","Çift hançer · Ani hasar",1090,8.7,"#bb65ff",["Kesik","Çifte Diş","Pusu","Gölge Adım","Bıçak Yağmuru","Sis","Gece Sonu"]],
 ["Okçu","Uzun yay · Hareketlilik",1150,7.6,"#36efae",["Seri Atış","Delici Ok","Dikenli Ok","Zehir Kapanı","Ok Yağmuru","Rüzgâr","Bin Ok"]],
 ["Büyücü","Elementler · Alan hasarı",1030,6.9,"#46caff",["Kıvılcım","Buz Oku","Yıldırım","Ayaz Mührü","Alev Çemberi","Mana Kalkanı","Göktaşı"]]
];
// Stable ids: each forge produces one piece for every slot.
const slots=['Silah','Zırh','Kanat','Pelerin','Taç','Aura'];
const houses=[
 ['Nöbetçi','#c8c3b2','#535657','#827762','#423831','Kül Hisarı’nın kapıları yalın çelikle açılır. İlk zaferin, ocağın ilk ateşi.'],
 ['Kor Ocağı','#ff9757','#66362e','#b27843','#6c221c','Küllerin altından bir kıvılcım kaldır. Demirciler ilk zaferini bakıra işler.'],
 ['Ayaz','#8ae6ff','#345169','#c7e3f1','#153d54','Kuzey burcunda donmuş bir sancak dalgalanır. Buzun içinden gümüş bir yemin çıkar.'],
 ['Zümrüt Yemin','#62ffbd','#17534b','#e6b868','#0b4536','Surların köklerinde uyuyan orman, unutulmuş muhafızlarına yeniden filiz verir.'],
 ['Gece Mührü','#da92ff','#412854','#c8b5ee','#361643','Ay tutulduğunda batı kulesinin mührü kırılır. Mor kristaller gölgelerden doğar.'],
 ['Güneş Tahtı','#ffdc78','#895526','#ffe6a6','#761d28','Beşinci ocak gün doğumunu döver. Hisarın en yüksek sancağı artık senin renklerini taşır.'],
 ['Fırtına Ahdi','#77dfff','#183552','#b7d5f0','#152438'],
 ['Kızıl Mercan','#61f4e6','#954448','#ffdfbd','#0d3945'],
 ['Yıldız Dokuması','#b3baff','#262855','#ffda90','#171834'],
 ['Zaman Kırığı','#56ffe3','#495457','#df9859','#113939'],
 ['Ezel Tacı','#fff6ab','#f4e6cc','#e9b450','#321a32']
];
const catalog=(typeof module!=='undefined'?require('./atlas'):Atlas).catalog;
function wardrobe(save={}){
 const owned=catalog.filter(i=>!i.tier||Array.isArray(save?.owned)&&save.owned.includes(i.id)).map(i=>i.id);
 const gear=slots.map((_,j)=>{let id=save?.gear?.[j];return owned.includes(id)&&catalog[id].slot===j?id:j});
 return {owned,gear,skin:catalog[gear[0]].tier}
}
function wear(p,id){
 if(!Number.isInteger(id)||!catalog[id])return false;
 const item=catalog[id];
 if(!p.owned.includes(id))return false;
 p.gear[item.slot]=id;p.skin=catalog[p.gear[0]].tier;return true
}
function tierOf(p,j){return catalog[p.gear?.[j]]?.tier||0}

const cooldown=[.5,.72,.95,2.6,1,5,12], dist=(a,b)=>hypot(a.kind===3||b.kind===3?max(0,Math.abs(a.x-b.x)-5):a.x-b.x,a.z-b.z);
const aimX=(p,t)=>t.kind===3?max(-5,min(5,p.x)):t.x;
const cooldownFor=(c,k)=>k===3&&c>=2?(c===2?12:14):cooldown[k];
const range=(p,k)=>k===5?0:k===3&&p.c<2?8:p.c>=2?(p.c===2?29:25):[3.6,4,4.5,8,5,0,8][k];
const damage=[[55,68,92,48,62,0,320],[53,80,113,59,58,0,365],[44,59,76,38,50,0,245],[40,54,80,61,62,0,275]];
const size=(p,k)=>k===3&&p.c>=2?(p.c===2?2.85:3.45):k===6?[8,6,8,10][p.c]:k===4?[5,4,5,6][p.c]:k===1&&p.c===0?3.3:k===2&&p.c===3?3:0;
function clamp(p){let r=hypot(p.x,p.z);if(r>49){p.x*=49/r;p.z*=49/r}}
// Combat and animation share the same contact clock (seconds).
function contactDelay(c,k){
 return [[.137,.184,.225,.153,.204,.12,.355],[.097,.14,.174,.115,.171,.096,.289],
 [.204,.251,.234,.405,.292,.127,.392],[.198,.249,.277,.48,.284,.143,.426]][c][k]
}
const chainWindow=3.2;
const awakened=['Çelik Yemin','Son Nefes','Avcı Gözü','Küllerden'];
function chargedBonus(p,q){
 // Calculated from the pre-impact state, before crit and shield.
 if(p.c===0)return 32;
 if(p.c===1)return q.hp<=(q.maxHP||classes[q.c][2])*.45?78:24;
 if(p.c===2)return Math.round(19+min(32,dist(p,q)*1.6));
 return 24
}
// Permanent citizens. Stable seed per name keeps outfits identical across rooms and restarts.
const citizens=Object.freeze(['Sable','Eren','Selene','Khan','Asil','Lyn','Alp','Altair','Suna','Atlas','Talon','Dara','Bora','Idris','Ayla','Fenris','Mira','Vega','Ember','Flint'].map((name,i)=>{
 const career=[245,821,8910,5160,1480,2720,482,68700,14660,26340,41100,561400,96640,27,234600,167250,1042500,384000,98,825900][i];
 const level=(typeof module!=='undefined'?require('./atlas'):Atlas).level(career);
 let seed=Array.from(name).reduce((s,c)=>Math.imul(s,31)+c.charCodeAt(0)>>>0,28);
 const roll=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>16)%6;
 const set=[1,2,3,4,5][i/4];
 const gear=slots.map((_,j)=>(set??roll())*6+j);
 return Object.freeze({name,career,level,botId:'dawn-'+(i+1),c:i%10%4,gear:Object.freeze(gear)})
}));
function arenaLeader(w){
 if(w.mode!=='arena')return;
 let leader;
 for(const p of w.players)if(!p.dead&&p.streak>=3&&(!leader||p.streak>leader.streak))leader=p;
 return leader
}
function world(mode='arena',restore,classic=false){
 let tower;
 const siege=mode==='siege',pair=mode==='duel';
 const rules=siege?(typeof module!=='undefined'?require('./frontier'):{siegeWorld,siegePosition,protectedKeep,inLava}):null;
 function bound(p,x,z){
  if(siege)return rules.siegePosition(p,x,z);
  if(!pair)return clamp(p);
  const r=hypot(p.x,p.z);const radius=w.contest?.radius??17;if(r>radius){p.x*=radius/r;p.z*=radius/r}
 }
 function legal(p,q){
  if(tower)return !(p.team&&p.team===q.team)&&(!p.kind||!q.kind)&&w.players.includes(p)&&w.players.includes(q);
  return !siege||(!w.war.winner&&(!w.war.open||q.kind!==3&&p.kind!==3)&&p.team!==q.team&&!rules.protectedKeep(p)&&!rules.protectedKeep(q))
 }
 const w={players:[],events:[],seq:0,time:0};let uid=0,pending=[];w.mode=mode;let front;
 const lives=new WeakMap(),sources=new WeakMap(),owners=new WeakMap();
 const room=globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+random().toString(36).slice(2);
 let onDeath,shareParty,serial=0;
 function life(q){
  const state={n:1+(lives.get(q)?.n||0),hits:new Map(),closed:false};lives.set(q,state);return state
 }
 function identity(p){
  const account=owners.get(p);
  return {key:account||p.botId||'actor-'+p.id,account,id:p.id,name:p.name,life:lives.get(p)?.n}
 }
 function add(name,c,kind=0,save={}){
 let p={id:++uid,name,c,kind,x:0,z:0,yaw:0,hp:classes[c][2],cd:cooldown.map(()=>0),dead:0,shield:0,slow:0,root:0,frozen:0,resist:0,chillGuard:0,venom:null,peace:2,score:0,level:1,seat:0,chain:0,chainLeft:0,primed:false,...wardrobe(save),kills:0,deaths:0,streak:0,lock:0,hit:0,idle:0,air:0,run:false};
 const bot=kind===1&&citizens.find(b=>b.name===name);
 if(bot){p.level=bot.level;p.botId=bot.botId}
 p.assists=0;life(p);
 if(tower&&!kind)w.contest.counts[p.id]=save.towerKills?.[w.contest.floor-1]??0;
 w.players.push(p);return p}
 function event(e){w.events.push({...e,n:++w.seq});if(w.events.length>100)w.events.shift()}
 function spawn(p,first=false){
 life(p);
 let a=random()*TAU,r=first?15:12+random()*18;
 p.x=first?0:sin(a)*r;p.z=first?15:cos(a)*r;p.yaw=atan2(-p.x,-p.z);
 if(siege)front.deploy(p);
 if(pair){p.x=0;p.z=p.team*7;p.yaw=p.team===1?Math.PI:0}
 pending=pending.filter(a=>a.p!==p);
 p.chain=p.chainLeft=0;p.primed=false;
 p.threatTime=p.threat=0;p.root=p.frozen=p.resist=p.chillGuard=0;p.venom=null;
 p.air=p.landDelay=0;p.peace=2.5;p.hp=classes[p.c][2];p.slow=p.shield=p.lock=p.idle=p.dead=0;p.cd.fill(0);p.run=false;p.counterUntil=0}
 function hit(p,q,d,k){
 if(q.dead||q.hp<=0||p.dead&&k!==-1||!legal(p,q)||!(d>0)||!Number.isFinite(d))return;
 if(q.kind===3){const dealt=front.strike(p,q,d);if(dealt>0)p.contact?.(q,true);return dealt}
 if((q.kind<2||q.kind===4||q.kind===5)&&p.kind<2&&p!==q&&mode!=='trial'&&identity(p).key!==identity(q).key&&q.hp-d<q.hp){
  const who=identity(p);lives.get(q).hits.set(who.key,who)
 }
 if(d>0&&p!==q){q.threat=p.id;q.threatTime=4}
 q.hp=max(0,q.hp-d);q.hit=.14;q.idle=0;if(q.kind<4&&k===2&&!q.shield&&!q.chillGuard&&!q.resist){q.slow=.65;q.chillGuard=10}

 if(!q.hp)defeat(q,p,k===-1?sources.get(q.venom):null)
 }
 function defeat(q,p,source){
 const state=lives.get(q);
 if(q.dead||state.closed&&q.kind!==2)return;
 state.closed=true;
 const killer=p&&identity(p),contributors=[...state.hits.values()].filter(v=>v.key!==killer?.key);
 state.hits.clear();
 if(tower&&(q.kind===5||p?.kind===5)){
  q.venom=null;q.dead=3;q.deaths++;q.pvpStreak=q.streak=q.air=0;
  if(q.kind!==5){event({kill:true,from:p.id,to:q.id,points:0});return}
  const amount=tower.slay(p,q);if(!amount)return;
  w.onHunt?.(q,p);
  const match=w.contest.floor,killId=[room,match,q.id,state.n].join('/'),order=++serial;
  if(killer.account)onDeath?.({killId,room,order,at:Date.now(),mode,match,killer:p.name,fallen:q.name,victimType:'hunt',victim:'tower-'+q.beast,towerRule:2,rewards:[{id:killer.account,amount,reason:'hunt'}]});
  event({kill:true,killId,from:p.id,to:q.id,killer:p.name,victim:q.name,assists:[],step:Math.round(w.time*1000),tower:true,hunt:amount,points:amount,streak:0});return
 }
 const prey=q.kind>=4?(typeof module!=='undefined'?require('./wildlands'):Wilds).get(q.beast):null;
 if(prey)w.onHunt?.(q,p);
 const scored=prey||q.kind<2&&['arena','siege','duel','tower'].includes(mode);
 const winner=scored&&p&&p.kind<2&&killer.key!==identity(q).key;
 const current=!source||source.life===killer?.life;
 
 const bounty=p&&!p.kind&&arenaLeader(w)===q?2:0;
 q.air=0;
 q.venom=null;q.root=q.frozen=q.slow=0;q.dead=q.kind===2?2:3;q.deaths++;q.streak=0;q.pvpStreak=0;q.chain=q.chainLeft=0;q.primed=false;
 if(q.kind===5){q.dead=48;q.warning=null;q.run=false}
 else if(prey){w.dirtyHunt=true;q.dead=50+q.beast*16;q.until=Date.now()+q.dead*1000;q.warning=null;q.run=false}
 let points=!p||q.kind===2||p.kind>=2?0:prey?prey.kp:3+bounty;
 q.score=max(0,q.score-(q.kind===2?0:1));
 if(points){p.score+=points;p.kills++;if(!p.dead&&current){p.streak++;if(winner&&!prey)p.pvpStreak=(p.pvpStreak||0)+1}}
 if(!scored){event({kill:true,from:p?.id??q.id,to:q.id,points,bounty,streak:0});return}
 const match=w.war?.round||w.contest?.round||1,killId=[room,match,q.botId||q.id,state.n].join('/');
 const rewards=[],at=Date.now(),order=++serial;
 if(winner&&killer.account)rewards.push({id:killer.account,amount:prey?prey.kp:3,reason:prey?'hunt':'kill'});
 // Freeze eligible accounts now. Later party changes must never affect a replay.
 if(winner&&killer.account&&shareParty&&['arena','siege','tower'].includes(mode)){
  const seen=new Set([killer.key,identity(q).key,...contributors.map(c=>c.key)]);
  for(const member of shareParty(p,q,w)){
   const who=identity(member);
   if(!who.account||seen.has(who.key))continue;
   seen.add(who.key);contributors.push({...who,party:true})
  }
 }
 const assists=contributors.map(v=>{
  const live=w.players.find(x=>identity(x).key===v.key);
  if(live)live.assists++;
  if(v.account)rewards.push({id:v.account,amount:1,reason:'assist',...(v.party?{source:'party'}:{})});
  return {id:live?.id||v.id,name:v.name,...(v.party?{party:true}:{})}
 });
 if(rewards.length)onDeath?.({killId,room,order,at,mode,match,killer:p?.name,fallen:q.name,victimType:prey?'hunt':q.kind===1?'bot':q.kind===0?'player':'other',victim:prey?(q.kind===5?'wild-':'warden-')+prey.id:q.publicKeyId||q.botId||String(q.id),rewards});
 event({kill:true,killId,from:p?.id??0,to:q.id,killer:p?.name,victim:q.name,assists,step:Math.round(w.time*1000),...(prey?{hunt:prey.kp}:{}),points,bounty,score:p?.score||0,pvpStreak:current&&!p?.dead&&!prey?p?.pvpStreak||0:0,streak:current&&!p?.dead?p?.streak||0:0,...(!p?{lava:true}:{})})
 }
 const buy=wear;
 function cast(p,k,id){
 if(siege&&(w.war.winner||rules.protectedKeep(p))||p.dead||p.frozen||(p.root&&k===3&&p.c<2)||p.lock>0||p.cd[k]>0||!Number.isInteger(k)||k<0||k>6)return;
 let t=w.players.find(q=>q.id===id&&q!==p&&legal(p,q)&&!q.dead&&!q.peace),r=range(p,k),rad=size(p,k);
 if((k!==3||p.c>=2)&&k!==5&&(!rad||p.c>=2)&&(!t||dist(p,t)>r))return;
 if(t&&dist(p,t)>r)t=null;
 let x=p.x,z=p.z;
 if(t&&k!==5)p.yaw=atan2(aimX(p,t)-x,t.z-z);
 p.cd[k]=cooldownFor(p.c,k);p.lock=max(.245,contactDelay(p.c,k)+.047);p.peace=0;
 if(k===5){if(!p.kind&&mode!=='trial')p.counterUntil=w.time+.42;p.shield=1.65;p.hp=min(classes[p.c][2],p.hp+115)}
 if(k===3&&p.c<2){
 let d=t?max(0,dist(p,t)-1.4):7;
 p.x+=sin(p.yaw)*d;p.z+=cos(p.yaw)*d;bound(p,x,z)}
 const u=rad&&p.c<2||!t?p:t,boost=p.primed&&(k===4||k===6);
 const e={from:p.id,k,x,z,tx:aimX(p,u),tz:u.z,rad,c:p.c,skin:p.skin,yaw:p.yaw,boost,
  aim:t?.id||0,castId:w.seq+1};
 if(k===3&&p.c<2){e.tx=p.x;e.tz=p.z}
 if(boost){p.primed=false;p.chain=p.chainLeft=0}
 event({...e,windup:true,hits:[]});
 pending.push({p,t,e,due:w.time+contactDelay(p.c,k)})
 }
 function resolve({p,t,e}){
 const {k,rad,boost}=e,hits=[];
 if(p.dead||p.frozen||!w.players.includes(p)){
  event({...e,cancelled:true,hits});return
 }
 // Ground fields are fixed. Single projectiles track their target, melee can be dodged.
 if(t&&!rad&&k!==3){e.tx=aimX(p,t);e.tz=t.z}
 if(damage[p.c][k])for(let q of w.players){
  if(q===p||!legal(p,q)||q.dead||q.peace||q.evading)continue;
  if(rad?dist(q,{x:e.tx,z:e.tz})>rad:q!==t)continue;
  if(!rad&&p.c<2&&dist(p,q)>(k===3?3:range(p,k)+.55))continue;
  // One precise guard per shield. Never negate gate damage or damage over time.
  if(!q.kind&&q.shield&&q.counterUntil>w.time){
   q.contact?.(p);q.counterUntil=0;q.primed=true;q.chainLeft=chainWindow;
   hits.push([q.id,0,false,true,true]);continue
  }
  const crit=random()<.13,raw=damage[p.c][k]+(boost?chargedBonus(p,q):0);
  const boostHunt=q.kind===4?(q.lock?1.3:1)+(typeof module!=='undefined'?require('./wildlands'):Wilds).huntBonus(w.contest,p.team)/100:1;
  const d=Math.round(raw*boostHunt*(crit?1.48:1)*(q.shield?.3:1)*(p.kind?.76:1));
  const blocked=q.shield>0;
  q.blow=atan2(q.x-p.x,q.z-p.z);q.force=(crit||k===6?1.55:1)*(blocked?.33:1);
  const gateDamage=hit(p,q,d,k);
  if(q.kind<3&&k===3&&p.c>=2&&!q.dead&&!blocked&&!q.resist){
   q.resist=10;
   if(p.c===2){
    q.root=1.6;q.venom={from:p.id,left:3,next:1};sources.set(q.venom,{p,life:lives.get(p).n})
   }else{
    if(!q.guardian)q.frozen=1.1;
    q.slow=2.6
   }
  }
  hits.push([q.id,gateDamage??d,crit,blocked]);
 }
 if(hits.some(h=>!h[4])){
  if(k<=2&&!p.primed){
   const bit=1<<k;
   if(!(p.chain&bit)){
    p.primed=!!p.chain;p.chain|=bit;p.chainLeft=chainWindow
   }
  }
  if(boost&&p.c===0)p.shield=max(p.shield,.7);
  if(boost&&p.c===3)p.hp=min(classes[p.c][2],p.hp+65)
 }
 event({...e,hits})
 }
 if(mode==='city')return (typeof module!=='undefined'?require('./town').townLife:townLife)(w,add,citizens,wear);
 if(siege){
  front=rules.siegeWorld(w,add,spawn,cast,restore,citizens,classic);
  if(!classic){
   const wild=(typeof module!=='undefined'?require('./wardens'):wardens)(w,add,life,hit,event,restore,rules.protectedKeep);
   const prior=front.snapshot;
   Object.assign(front,{wild,snapshot:()=>({...prior(),...wild.snapshot()})})
  }
 }
 else if(mode==='tower')tower=(typeof module==='undefined'?spireLife:require('./tower').life)(w,add,life,hit,event,restore?.floor??1);
 else if(mode==='arena'){
 citizens.slice(0,12).forEach(({name,c,gear},i)=>{
  const p=add(name,c,1,{gear,owned:gear}),a=i*TAU/12;
  p.x=sin(a)*(i%2?19:10);p.z=cos(a)*(i%2?19:10);p.peace=0
 });
 for(let i=0;i<6;i++){let p=add("Talim "+(i+1),0,2);p.x=(i%3-1)*4;p.z=i<3?12:-33;p.peace=0}
 }
 function clearPending(){pending=[]}
 function tick(dt,inputs){
 if(pair&&w.players.length<2)return;
 if(siege&&w.war.winner){
  w.time+=dt;pending=[];
  if((w.war.remaining-=dt)<=0)front.reset();
  return
 }
 w.time+=dt;
 front?.wild?.wildlife();
 for(let p of w.players){
 if(tower&&p.kind===5){tower.step(p,dt);continue}
 if(p.kind===5){front.wild.roam(p,dt);continue}
 if(p.kind===4){front.wild.step(p,dt);continue}
 if(p.kind===3){p.hit=max(0,p.hit-dt);continue}
 if(p.dead){p.dead-=dt;if(p.dead<=0){if(p.kind===2){p.dead=0;p.hp=1550}else spawn(p)}continue}
 for(let f of ['threatTime','shield','slow','root','frozen','resist','chillGuard','lock','hit','peace','chainLeft'])p[f]=max(0,p[f]-dt);
 if(!p.chainLeft){p.chain=0;p.primed=false}
 for(let i=0;i<7;i++)p.cd[i]=max(0,p.cd[i]-dt);
 if(p.venom){
  const v=p.venom,a=sources.get(v)?.p||w.players.find(q=>q.id===v.from);
  v.next-=dt;
  if(!a||!legal(a,p))p.venom=null;
  else while(p.venom&&v.next<=1e-8){
   const d=Math.round((a.kind?11:15)*(p.shield?.3:1));
   hit(a,p,d,-1);event({poison:true,from:a.id,to:p.id,d});
   v.next++;if(!--v.left)p.venom=null
  }
  if(p.dead)continue
 }
 const jump=inputs[p.id]?.jump;
 if(jump)inputs[p.id].jump=false;
 p.landDelay=max(0,(p.landDelay||0)-dt);
 if(jump&&!p.landDelay&&!p.air&&!p.root&&!p.frozen&&!p.kind){p.air=.72;p.landDelay=1.04}
 if(siege&&!p.air&&rules.inLava(p.x,p.z,classic)){
  const d=classes[p.c][2]*.2*dt;
  p.idle=0;p.hit=.08;p.hp=max(0,p.hp-d);
  if(p.hp<1e-6){p.hp=0;defeat(p,null);continue}
 }
 if(p.air)p.air=max(0,p.air-dt);
 if(p.frozen){p.run=false;continue}
 p.idle+=dt;if(p.guardian)continue;if(p.idle>5)p.hp=min(classes[p.c][2],p.hp+dt*75);
 if(p.kind===2)continue;
 let input=inputs[p.id]||{},dx=input.x||0,dz=input.z||0;
 if(siege&&p.kind){[dx,dz]=front.orders(p,dt)}else if(p.kind){
 let q,near=Infinity;
 for(let b of w.players)if(b!==p&&b.kind!==2&&!b.dead&&!b.peace){let d=dist(p,b);if(d<near){q=b;near=d}}
 if(!q)continue;
 let a=atan2(q.x-p.x,q.z-p.z),reach=p.c<2?2.2:13;
 p.yaw=a;
 if(near>reach){dx=sin(a);dz=cos(a)}
 else if(p.c>=2){dx=cos(a)*.45;dz=-sin(a)*.45}
 if(!p.lock&&random()<dt*2.25){
 let k=p.hp<450&&!p.cd[5]?5:near>reach+2&&p.c<2?3:p.c>=2&&!p.cd[3]&&!q.resist&&random()<.18?3:random()<.08?6:[0,1,2,4][Math.floor(random()*4)];
 if(near<=range(p,k)||k===5)cast(p,k,q.id)}
 }else if(Number.isFinite(input.yaw))p.yaw=input.yaw;
 let speed=classes[p.c][3]*dt*(p.slow?.52:1)/max(1,hypot(dx,dz));
 if(p.squad&&!p.threatTime)speed*=6.5/classes[p.c][3];
 if(p.root)dx=dz=0;
 const ox=p.x,oz=p.z;p.run=!!(dx||dz);p.x+=dx*speed;p.z+=dz*speed;bound(p,ox,oz);
 if(!p.kind&&input.k!=null){cast(p,input.k,input.id);input.k=null}
 }
 if(siege)front.capture(dt);
 const ready=pending.filter(a=>a.due<=w.time+1e-8);
 pending=pending.filter(a=>a.due>w.time+1e-8);
 for(let a of ready.sort((a,b)=>a.due-b.due))resolve(a)
 }
 return {w,add,spawn,buy,tick,cast,hit,front,clearPending,bind:(p,id)=>owners.set(p,id),onDeath:fn=>onDeath=fn,onParty:fn=>shareParty=fn}
}
if(typeof module!=='undefined')module.exports={citizens,world,classes,catalog,wardrobe,wear,contactDelay,damage,chainWindow};
