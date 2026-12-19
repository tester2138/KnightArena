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
 ['Güneş Tahtı','#ffdc78','#895526','#ffe6a6','#761d28','Beşinci ocak gün doğumunu döver. Hisarın en yüksek sancağı artık senin renklerini taşır.']
];
const pieceNames=[
 ['Çelik','Sefer zırhı','Kanatsız','Pelerinsiz','Taçsız','Aurasız'],
 ['Köz','Bakır nöbet','Kırlangıç','Kızıl sancak','Kıvılcım','İlk ateş'],
 ['Kırağı','Buz siperi','Kar şahini','Kuzey sisi','Ay tacı','Kutup ışığı'],
 ['Diken','Kök zırhı','Orman ruhu','Sarmaşık','Defne','Kadim nefes'],
 ['Hilal','Gece örtüsü','Kuzgun','Alacakaranlık','Tutulma','Mor yörünge'],
 ['Şafak','İmparator','Anka','Hanedan','Gün yıldızı','Tan vakti']
];
const catalog=houses.flatMap((house,tier)=>slots.map((slot,j)=>({
 id:tier*6+j,slot:j,tier,name:pieceNames[tier][j],price:[3,6,9,4,5,7][j]*[0,1,2,4,7,11][tier]
})));
function wardrobe(save={}){
 const owned=catalog.filter(i=>!i.tier||Array.isArray(save?.owned)&&save.owned.includes(i.id)).map(i=>i.id);
 const gear=slots.map((_,j)=>{let id=save?.gear?.[j];return owned.includes(id)&&catalog[id].slot===j?id:j});
 return {owned,gear,skin:catalog[gear[0]].tier}
}
function wear(p,id){
 if(!Number.isInteger(id)||!catalog[id])return false;
 const item=catalog[id];
 if(!p.owned.includes(id)){
  if(p.np<item.price)return false;
  p.np-=item.price;p.owned.push(id)
 }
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
 let seed=Array.from(name).reduce((s,c)=>Math.imul(s,31)+c.charCodeAt(0)>>>0,28);
 const roll=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>16)%6;
 const set=[1,2,3,4,5][i/4];
 const gear=slots.map((_,j)=>(set??roll())*6+j);
 return Object.freeze({name,c:i%10%4,gear:Object.freeze(gear)})
}));
function arenaLeader(w){
 if(w.mode!=='arena')return;
 let leader;
 for(const p of w.players)if(!p.dead&&p.streak>=3&&(!leader||p.streak>leader.streak))leader=p;
 return leader
}
function world(mode='arena',restore){
 const siege=mode==='siege',pair=mode==='duel';
 const rules=siege?(typeof module!=='undefined'?require('./frontier'):{siegeWorld,siegePosition,protectedKeep,inLava}):null;
 function bound(p,x,z){
  if(siege)return rules.siegePosition(p,x,z);
  if(!pair)return clamp(p);
  const r=hypot(p.x,p.z);const radius=w.contest?.radius??17;if(r>radius){p.x*=radius/r;p.z*=radius/r}
 }
 function legal(p,q){
  if(mode==='ranked')return p.team!==q.team;
  return !siege||(!w.war.winner&&p.team!==q.team&&!rules.protectedKeep(p)&&!rules.protectedKeep(q))
 }
 const w={players:[],events:[],seq:0,time:0};let uid=0,pending=[];w.mode=mode;let front;
 function add(name,c,kind=0,save={}){
 let p={id:++uid,name,c,kind,x:0,z:0,yaw:0,hp:classes[c][2],cd:cooldown.map(()=>0),dead:0,shield:0,slow:0,root:0,frozen:0,resist:0,chillGuard:0,venom:null,peace:2,score:0,np:0,chain:0,chainLeft:0,primed:false,...wardrobe(save),kills:0,deaths:0,streak:0,lock:0,hit:0,idle:0,air:0,run:false};
 w.players.push(p);return p}
 function event(e){w.events.push({...e,n:++w.seq});if(w.events.length>100)w.events.shift()}
 function spawn(p,first=false){
 let a=random()*TAU,r=first?15:12+random()*18;
 p.x=first?0:sin(a)*r;p.z=first?15:cos(a)*r;p.yaw=atan2(-p.x,-p.z);
 if(siege)front.deploy(p);
 if(mode==='ranked'){p.x=(p.lane||0)*6;p.z=(p.team||1)*14;p.yaw=p.team===1?Math.PI:0}
 if(pair){p.x=0;p.z=p.team*7;p.yaw=p.team===1?Math.PI:0}
 pending=pending.filter(a=>a.p!==p);
 p.chain=p.chainLeft=0;p.primed=false;
 p.threatTime=p.threat=0;p.root=p.frozen=p.resist=p.chillGuard=0;p.venom=null;
 p.air=p.landDelay=0;p.peace=2.5;p.hp=classes[p.c][2];p.slow=p.shield=p.lock=p.idle=p.dead=0;p.cd.fill(0);p.run=false;p.counterUntil=0}
 function hit(p,q,d,k){
 if(q.dead||p.dead||!legal(p,q))return;
 if(q.kind===3)return front.strike(p,q,d);
 if(d>0&&p!==q){q.threat=p.id;q.threatTime=4}
 q.hp=max(0,q.hp-d);q.hit=.14;q.idle=0;if(k===2&&!q.shield&&!q.chillGuard&&!q.resist){q.slow=.65;q.chillGuard=10}

 if(!q.hp)defeat(q,p)
 }
 function defeat(q,p){
 const bounty=p&&!p.kind&&arenaLeader(w)===q?2:0;
 q.air=0;
 q.venom=null;q.root=q.frozen=q.slow=0;q.dead=q.kind===2?2:3;q.deaths++;q.streak=0;q.chain=q.chainLeft=0;q.primed=false;
 let reward=!p||q.kind===2?0:3+bounty,loss=q.kind===2?0:min(q.np,1);
 q.np-=loss;q.score=max(0,q.score-(q.kind===2?0:1));
 if(reward){p.np+=reward;p.score+=reward;p.kills++;p.streak++}
 event({kill:true,from:p?.id??q.id,to:q.id,reward,loss,bounty,streak:p?.streak||0,...(!p?{lava:true}:{})})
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
   q.counterUntil=0;q.primed=true;q.chainLeft=chainWindow;
   hits.push([q.id,0,false,true,true]);continue
  }
  const crit=random()<.13,raw=damage[p.c][k]+(boost?chargedBonus(p,q):0);
  const d=Math.round(raw*(siege||mode==='arena'?1+(p.enchant||0)*.01:1)*(crit?1.48:1)*(q.shield?.3:1)*(p.kind?.76:1));
  const blocked=q.shield>0;
  q.blow=atan2(q.x-p.x,q.z-p.z);q.force=(crit||k===6?1.55:1)*(blocked?.33:1);
  const gateDamage=hit(p,q,d,k);
  if(q.kind!==3&&k===3&&p.c>=2&&!q.dead&&!blocked&&!q.resist){
   q.resist=10;
   if(p.c===2){
    q.root=1.6;q.venom={from:p.id,left:3,next:1}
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
 if(siege)front=rules.siegeWorld(w,add,spawn,cast,restore,citizens);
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
 for(let p of w.players){
 if(p.kind===3){p.hit=max(0,p.hit-dt);continue}
 if(p.dead){p.dead-=dt;if(p.dead<=0){if(p.kind===2){p.dead=0;p.hp=1550}else spawn(p)}continue}
 for(let f of ['threatTime','shield','slow','root','frozen','resist','chillGuard','lock','hit','peace','chainLeft'])p[f]=max(0,p[f]-dt);
 if(!p.chainLeft){p.chain=0;p.primed=false}
 for(let i=0;i<7;i++)p.cd[i]=max(0,p.cd[i]-dt);
 if(p.venom){
  const v=p.venom,a=w.players.find(q=>q.id===v.from);
  v.next-=dt;
  if(!a||a.dead||!legal(a,p))p.venom=null;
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
 if(siege&&!p.air&&rules.inLava(p.x,p.z)){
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
 if(p.root)dx=dz=0;
 const ox=p.x,oz=p.z;p.run=!!(dx||dz);p.x+=dx*speed;p.z+=dz*speed;bound(p,ox,oz);
 if(!p.kind&&input.k!=null){cast(p,input.k,input.id);input.k=null}
 }
 if(siege)front.capture(dt);
 const ready=pending.filter(a=>a.due<=w.time+1e-8);
 pending=pending.filter(a=>a.due>w.time+1e-8);
 for(let a of ready.sort((a,b)=>a.due-b.due))resolve(a)
 }
 return {w,add,spawn,buy,tick,cast,hit,front,clearPending}
}
if(typeof module!=='undefined')module.exports={citizens,world,classes,catalog,wardrobe,wear,contactDelay,damage,chainWindow};
