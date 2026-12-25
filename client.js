const net=true;
let selected=0,game,me,w,uid,lastEvent=0,online=false,exitWorld;
let turn=.285,turning=false;
$('menu').addEventListener('pointerdown',e=>{
 if(e.target.closest('main,button,input,select,#scrub'))return;
 turning=true;$('menu').setPointerCapture(e.pointerId)
});
$('menu').addEventListener('pointermove',e=>{if(turning){if(demo)orbit+=e.movementX*.011;else turn+=e.movementX*.011}});
for(let event of ['pointerup','pointercancel'])$('menu').addEventListener(event,()=>turning=false);
let impactHold=0,pressure=0,wingsVisible=true;
$('showWings').onclick=()=>{wingsVisible=!wingsVisible;$('showWings').textContent=wingsVisible?'Kanatları gizle':'Kanatları göster'};
let keys={},queue=[],target=0,yaw=Math.PI,pitch=.208,zoom=6.78,drag=false,fx=[],feed=[],attacks={},shaking=0,mute=false,audio,noticeEnd=0,panel="",lastSave="",lastHud=0;
// Network snapshots and interpolated views own separate player arrays.
const playerIndex=new WeakMap();
function find(id){
 const rows=w.players;
 if(rows.length<16||!online)return rows.find(p=>p.id===id);
 let index=playerIndex.get(rows);
 if(!index){
  index=new Map();
  for(const p of rows)index.set(p.id,p);
  playerIndex.set(rows,index)
 }
 return index.get(id)
}
const esc=s=>s.replace(/[&<>"']/g,"");
kaSetup();if(phone)setupPhone();chooseClass(0);bindForge();bindJourney();setupDisplay();combatSetup();socialSetup();atlasSetup();

function tone(f,d,vol=.05,type="sine",end=40){
 if(!audio||mute)return;let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.type=type;o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(end,t+d);g.gain.value=vol;g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(audio.destination);o.start();o.stop(t+d)}
if(window.arenaSocket)fetch(window.arenaSocket.replace('wss:','https:'),{mode:'no-cors',cache:'no-store'}).catch(()=>{});
const signIn=accountMenu();
$('start').onclick=()=>startSession(false);
async function startSession(resume){
 if(!resume){
 if(phone)enterWideScreen().catch(()=>{});cancelDemo();$('start').disabled=true;
 try{audio??=new AudioContext();audio.resume();tone(170,.45,.1,'sine',510)}catch{}
 }else{
  $('start').disabled=true;
 }
 try{
  if(!await signIn(resume)){
   if(resume && location.pathname==='/game')location.replace('/');
   $('start').disabled=false;return
  }
  if(resume){
   const unlock=()=>{try{audio??=new AudioContext();audio.resume()}catch{}
    removeEventListener('keydown',unlock);removeEventListener('pointerdown',unlock)};
   addEventListener('keydown',unlock);addEventListener('pointerdown',unlock)
  }
 }
 catch(e){$('mode').textContent=e.message;$('start').disabled=false;return}

 $('menu').hidden=true;$('hud').hidden=false;
 $('hud').tabIndex=-1;$('hud').focus({preventScroll:true});
 skillBelt();
};
function message(s,d=1.7){$('notice').textContent=s;noticeEnd=time+d}
function enqueue(k){if(inTown()||!me||me.dead||panel)return;if(w.war?.open&&marching)setMarch(false);if(queue.length<3)queue.push({k,t:time});notifyInput?.()}
let orbitPointer=null,jumpQueued=false;
function requestJump(){
 if(!me||me.dead||panel||summary||me.frozen||me.root||me.air)return;
 frameProbe?.intent(true);jumpQueued=true;notifyInput?.()
}
function control(){
 if(typeof $==='function'&&($('company')?.open||$('worldBook')?.open))return {x:0,z:0,yaw,k:null,id:target};
 if(w.mode==='city')return townControl();
 let t=find(target);
 if(!t||t.dead||t.peace||w.war&&dist(me,t)>42||protectedKeep(t)||t.kind===3&&(!t.hp||dist(me,t)>35)){
  const resume=!!pursuit.id&&!me.dead;
  choose();follow(resume?target:0);t=find(target)
 }
 let x=+!!keys.KeyD-!!keys.KeyA,z=+!!keys.KeyW-!!keys.KeyS,k=null;
 if(w.war?.open&&typeof marching!=='undefined'&&marching){
  if(phone&&(pad.x||pad.z)||me.dead||me.hit||me.threatTime>0)setMarch(false);else z=1
 }
 if(phone){x+=pad.x;z+=pad.z}
 if(panel||me.dead){x=z=0;queue=[];if(phone&&(pad.look||pad.stick!==null||pad.attack))releasePad()}
 else{
 while(queue.length&&time-queue[0].t>.6)queue.shift();
 if(!me.lock&&!me.frozen){
 let i=queue.findIndex(a=>!me.cd[a.k]);
 if(i>=0)k=queue.splice(i,1)[0].k;
 else for(let j=0;j<7;j++)if((keys['Digit'+(j+1)]||j===0&&pad.attack)&&!me.cd[j]){k=j;break}
 }}
 if(k!=null&&k!==5&&!pursuit.id){choose();follow(target);t=find(target)}
 if(k!=null&&(k!==3||me.c>=2)&&k!==5&&(!size(me,k)||me.c>=2)&&(!t||dist(me,t)>range(me,k)))message("Menzil dışında",.48);
 const dodge=!!duel&&queuedDodge;queuedDodge=false;
 const jump=jumpQueued&&!panel&&!me.dead;jumpQueued=false;
 return {jump,dodge,x:z*sin(yaw)-x*cos(yaw),z:z*cos(yaw)+x*sin(yaw),yaw:pursuit.id&&t?atan2(t.x-me.x,t.z-me.z):yaw,k,id:target}
}
function toggle(s){
 if(!online||!inTown()||touring||crossingGate)return;
 if(s!=='bag'&&!(s==='shop'&&(panel===s||townPlan.nearVendor(me))))return;
 stopTown();panel=panel===s?'':s;
 $('forge').hidden=!forgeOpen();$('hud').hidden=forgeOpen();
 if(forgeOpen()){
  $('leaveForge').textContent=townCopy[3]+'　×';openForge()
 }else{radarBounds=null;hud()}
}
$('exit').onclick=()=>exitWorld?.();
addEventListener('keydown',e=>{
 if(!me&&(e.target.closest?.('#gate,select')||$('campaign')))return;

 if($('worldBook')?.open||$('company')?.open)return;
 if($('courtBoard')?.open)return;
 if($('chronicle')?.open)return;
 if(e.code==='Escape'&&inspectId){inspectId=0;return}
 if($('chronicle')?.open||$('guideBook')?.open)return;
 if(inTown()){townKey(e);return}
 if(summary||duel?.result)return;
 if(mapOpen){if(e.code==='Escape')closeMap();else if(e.code==='Enter'&&e.target.tagName!=='BUTTON')$('launch').click();return}
 if(!me){if(e.code==='Escape'&&demo){cancelDemo();return}if(e.code==='Space'&&demo&&e.target!==$('nick')){e.preventDefault();if(!e.repeat)pauseDemo();return}if(e.target===$('nick')&&e.code!=='Enter')return;if(e.code==='Enter'&&e.target.tagName!=='BUTTON')$('start').click();if(/^Digit[1-7]$/.test(e.code)&&!e.repeat)playDemo(+e.code[5]-1);return}
 let k=e.code;if(['Space','Tab'].includes(k))e.preventDefault();if(e.repeat)return;
 if(w.war?.open){
  if(k==='KeyR'){setMarch(!marching);return}
  if(marching&&(/^Key[WASD]$/.test(k)||k==='Escape'||/^Digit[1-7]$/.test(k)))setMarch(false);
  if(k==='Enter'){e.preventDefault();if($('talk').classList.contains('folded'))$('fold').click();$('say').focus();return}
 }
 if(duel&&!panel){
  if(k==='ShiftLeft'||k==='ShiftRight'){queuedDodge=true;return}
 }
 if(frameProbe&&/^Key[WASD]$/.test(k)&&!me.dead&&!me.root&&!me.frozen&&!panel)frameProbe.intent(false);
 keys[k]=true;if(k==='KeyZ'||k==='Tab'){choose(k==='Tab');follow(target)}
 if(k==='KeyC'&&!panel){follow(pursuit.id?0:target);message(pursuit.id?'Hedef kilitli':'Serbest kamera',1)}
 if(k==='KeyH')focusHunt();
 if(k==='KeyG'&&w.war?.open)openWorld();
 if(k==='KeyN'&&!duel&&!panel){setSeason((skyMode+1)%4);message(['Gökyüzü · Döngü','Gökyüzü · Gündüz','Gökyüzü · Tutulma','Gökyüzü · Kuzey ışıkları'][skyMode])}
 if(k==='KeyJ'&&!duel&&!net&&!panel&&journal.hunts){journal.stars=!journal.stars;storeBook();message(journal.stars?'Yıldız izi açık':'Yıldız izi kapalı')}
 if(k==='KeyV'){wingsVisible=!wingsVisible;message(wingsVisible?'Kanatlar açık':'Kanatlar gizlendi',1)}
 if(k==='KeyF')$('meter').hidden=!$('meter').hidden;if(k==='KeyM')mute=!mute;
 if(/^Digit[1-7]$/.test(k))enqueue(+k[5]-1);if(k==='Space')requestJump();if(/^Key[WASD]$/.test(k))notifyInput?.()
});
addEventListener('keyup',e=>{delete keys[e.code];if(/^Key[WASD]$/.test(e.code))notifyInput?.()});addEventListener('blur',()=>{if(typeof marching!=='undefined'&&marching)setMarch(false);keys={};queue=[];jumpQueued=false;stopOrbit();notifyInput?.()});
addEventListener('contextmenu',e=>e.preventDefault());
$('hud').onpointerdown=e=>{
 if(e.target!==$('hud')||panel||duel?.result)return;
 if(phone){beginLook(e);return}
 if(orbitPointer||![0,2].includes(e.button))return;
 orbitPointer={id:e.pointerId,x:e.clientX,y:e.clientY,pick:e.button===0};
 $('hud').setPointerCapture(e.pointerId)
};
function pickUnder(px,py){
 if(inspectAt(px,py)||inTown())return;
 let best=Infinity;
 for(let q of w.players){if(q.id===uid||q.dead||q.peace||me.team&&q.team===me.team||protectedKeep(q)||w.war&&dist(me,q)>38||q.kind===3&&(!q.hp||dist(me,q)>34))continue;let a=project([q.x,q.kind===5?1.18+floorY(q):q.kind>=3?4.5:1.3+floorY(q)+jumpY(q),q.z]);if(!a)continue;
 let d=hypot(px*W/innerWidth-a[0],py*H/innerHeight-a[1]);if(d<max(25,a[2]*(q.kind>=3?5:1.45))&&d<best){best=d;target=q.id}}
 if(best<Infinity){follow(target);enqueue(0)}
};
function stopOrbit(){orbitPointer=null;drag=false}
function dragOrbit(e){
 const a=orbitPointer;
 if(!a||e.pointerId!==a.id)return;
 const x=e.clientX-a.x,y=e.clientY-a.y;
 if(!drag&&x*x+y*y<16)return;
 drag=true;follow(0);
 yaw-=x*.006;pitch=max(.06,min(1.12,pitch+y*.005));
 a.x=e.clientX;a.y=e.clientY
}
addEventListener('pointermove',dragOrbit);
addEventListener('pointerup',e=>{
 if(e.pointerId!==orbitPointer?.id)return;
 dragOrbit(e);
 const pick=!drag&&orbitPointer.pick&&!panel&&!summary&&!me?.dead;
 stopOrbit();if(pick)pickUnder(e.clientX,e.clientY)
});
for(const name of ['pointercancel','lostpointercapture'])addEventListener(name,e=>{
 if(orbitPointer?.id===e.pointerId)stopOrbit()
});

function events(){
 for(let e of w.events){if(e.n<=lastEvent)continue;lastEvent=e.n;
 if(e.killId){reportDeath(e);continue}
 let a=find(e.from);if(!a)continue;
 if(e.quake){quake(e);continue}
 if(e.poison){
  const victim=find(e.to);
  if(victim)poisonHits.push({x:victim.x,z:victim.z,t:time,d:e.d,mine:e.from===uid||e.to===uid});
  continue
 }
 if(e.kill){
 let b=find(e.to);if(!b)continue;
 if(e.to===uid)message("Yenildin");
 if(e.points)feed.unshift({s:esc(a.name)+' ⚔ '+esc(b.name),t:time});
 if(e.from===uid&&!e.lava){message(e.points?(e.bounty?'♛　':'')+'+'+e.points+' ⚔   ·   '+e.streak+' seri':'Talim tamamlandı');tone(390,.52,.11,'sine',980);huntVictory(e.to)}
 continue}
 let mine=e.from===uid,hurt=e.hits.some(h=>h[0]===uid);
 if(e.windup){
  if(mine&&frameProbe)frameProbe.skill(e.k);
  if(mine&&e.aim&&e.k!==5&&target===e.aim)follow(e.aim);
  const act=attacks[e.from]={...e,t:time,mine,hurt:false,spots:[]};
  if(hypot(me.x-e.tx,me.z-e.tz)<35||mine||e.aim===uid){
   battleSound(act,false);fx.push(act)
  }
  continue
 }
 if(mine&&e.rad&&e.hits.length&&!e.hits.some(h=>h[0]===target)&&(!e.aim||target===e.aim)){
  const victim=e.hits.map(h=>find(h[0])).filter(q=>q&&!q.dead).sort((a,b)=>dist(me,a)-dist(me,b))[0];
  if(victim)follow(victim.id)
 }
 if(e.hits.some(h=>h[4]&&h[0]===uid)){
  message(clashText[2]+'　◆　5 / 7',1.4);tone(740,.34,.075,'sine',1480)
 }
 let act=fx.find(v=>v.castId===e.castId);
 if(e.cancelled){if(act)act.cancelled=true;continue}
 if(!act){
  if(!mine&&!hurt&&hypot(me.x-e.tx,me.z-e.tz)>35)continue;
  act={};fx.push(act)
 }
 const spots=e.hits.map(([id,d,crit,blocked,parry])=>{let q=find(id);return q&&{x:aimX(a,q),z:q.z,d,crit,id,blocked,parry}}).filter(Boolean);
 Object.assign(act,e,{windup:false,t:time-contactDelay(e.c,e.k),mine,hurt,spots});
 if(mine&&spots.length&&e.boost)message(awakened[e.c]+'  ·  '+classes[e.c][5][e.k],1.1);
 if(mine&&!spots.length&&damage[e.c][e.k])message('Iskaladın',.55)
 }}
function aHostile(e){return !w.war||find(e.from)?.team!==me.team}
function effects(){
 drawTrails();
 const firstSpell=idx;
 let active=0;
 for(const e of fx)if(!e.cancelled&&time-e.t<(e.windup?2:spellLife(e)))fx[active++]=e;
 fx.length=active;
 for(let e of fx){

 let U=e.k===6,x=e.tx,z=e.tz,age=time-e.t,delay=contactDelay(e.c,e.k);
 let c=spellHue(e);
 let important=e.show||e.mine||e.hurt||hypot(x-me.x,z-me.z)<12;
 if(e.windup||age<delay){
  if(important){
   const u=min(.999,age/delay);
   if(!e.rad&&e.k<3&&e.aim){const q=find(e.aim);if(q){e.tx=q.x;e.tz=q.z}}
   if(!e.show&&!e.mine&&e.rad&&e.k!==5&&aHostile(e)){
    ring(x,z,e.rad,'#ff4843',.055,40,.055);
    ring(x,z,max(.1,e.rad*u),'#ffb769',.06,40,.045)
   }
   incoming(e,u,c);gather(e,u,c)
  }
  continue
 }
 beatFX(e);
 let f=(age-delay)/(spellLife(e)-delay);
 if(!important){if(e.rad)ring(x,z,e.rad*(.11+.89*Math.sqrt(f)),c,.055,32,.043);continue}
 aftermath(e,f,c);
 impact(e,x,z,f,c,U);
 signature(e,f,c);
 for(let b of e.spots){
 if(b.parry){
  const t=min(1,f*2.5);
  if(t<1){
   for(let j=0;j<12;j++){
    const a=j*TAU/12+t*.35,r=.79+t*.86;
    shard([b.x+r*cos(a),.72+t,b.z+r*sin(a)],[b.x+(r+.22)*cos(a),1.47+t,b.z+(r+.22)*sin(a)],.13,'#82faff',1-t,a)
   }
   ring(b.x,b.z,.8+t*2,'#affaff',.08,40,.1*(1-t))
  }
  continue
 }
 if(!e.show&&(e.mine||b.id===uid)){

 let p=project([b.x,3.27+floorY({team:1,x:b.x,z:b.z})+f*1.51+(b.id%3)*.26,b.z]);if(!p)continue;
 ctx.globalAlpha=1-f*f;ctx.fillStyle=b.blocked?"#9eeaff":b.id===uid?'#ff6969':b.crit?'#ffd04a':'white';ctx.font='bold '+Math.round(H*(b.crit?.042:.029))+'px system-ui';ctx.textAlign='center';ctx.shadowBlur=4;ctx.shadowColor='#000';ctx.fillText((b.blocked?'◇ ':b.id===uid?'−':'')+b.d+(b.crit?'!':''),p[0]+sin(e.n+b.id)*26,p[1]);ctx.shadowBlur=0;ctx.globalAlpha=1}
 }
 }
 if(w?.war)liftSpells(firstSpell)
}
function liftSpells(start){
 for(let i=start;i<idx;i+=10){
  const z=geometry[i+2];
  if(w.war.open)geometry[i+1]+=Wilds.rise(geometry[i],z);
  if(Math.abs(z)<11&&onDeck(geometry[i],z))geometry[i+1]+=deckHeight(z)
 }
}
// Layout only changes on resize or re-entering the arena. Reading a rect every
// frame forces pending HUD styles to be resolved before the next draw.
let radarBounds=null;
addEventListener('resize',()=>radarBounds=null);
// Cache the translated label, not a raster. Subpixel positions, native
// glyph hinting, language, outline, size and target colours stay live.
const translatedNames=new Map(),labelX=[],labelY=[];
function labelFor(q){
 if(q.kind!==2)return q.name;
 if(!translatedNames.has(q.name)){
  if(translatedNames.size>=64)translatedNames.clear();
  translatedNames.set(q.name,kaText(q.name))
 }
 return translatedNames.get(q.name)
}
function labels(){
 heraldLabels(false);drawRally();ctx.textAlign='center';ctx.font='600 12px system-ui';
 if(!phone&&innerWidth<470)return;
 let r=H*.069,x=W-r-29,y=H-r-30;
 if(phone){
  const point=radarBounds??$('radarSpot').getBoundingClientRect();
  radarBounds=point;if(!point.width)return;
  r=point.width*.45*W/innerWidth;x=(point.left+point.width/2)*W/innerWidth;y=(point.top+point.height/2)*H/innerHeight;
 }
 if(w.war){warRadar(x,y,r);return}
 ctx.strokeStyle='#997343';ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,y,r+4,0,TAU);ctx.stroke();
 ctx.fillStyle='#0a1215d4';ctx.strokeStyle='#ecd19c';ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();ctx.stroke();
 ctx.fillStyle='#d7be8960';ctx.fillRect(x-r,y-1,2*r,2);ctx.fillRect(x-1,y-r,2,2*r);
 ctx.beginPath();ctx.arc(x,y,r*.21,0,TAU);ctx.fill();ctx.fillStyle='#f1dba1';ctx.fillText(kaLocale==='tr'?'K':'N',x,y-r+(phone?11:-9));
 for(let q of w.players)if(!q.dead){ctx.fillStyle=q===hunt?.rival?'#ffdf57':q.id===uid?'white':q.kind===2?'#d1a96c':q.id===target?'#ffdc36':'#ff5465';
 ctx.beginPath();ctx.arc(x+q.x*r/50,y+q.z*r/50,q.id===uid?4:2.5,0,TAU);ctx.fill()}
 ctx.strokeStyle='white';ctx.beginPath();ctx.moveTo(x+me.x*r/50,y+me.z*r/50);ctx.lineTo(x+me.x*r/50+sin(yaw)*12,y+me.z*r/50+cos(yaw)*12);ctx.stroke()
}
// Keep existing elements alive on unchanged HUD ticks, including during a touch.
const lastMarkup=new WeakMap();
function updateMarkup(node,html){
 if(lastMarkup.get(node)===html)return;
 node.innerHTML=html;lastMarkup.set(node,html)
}
function updateText(node,text){
 if(node.textContent!==text)node.textContent=text
}
function hud(){
 inspectFrame();if(inTown()){townHud();return}
 actorPlate($('stats'),me,true);
 targetCard();castingBar();
 if(duel)duelHud();huntHud();battleHud();
 updateText($('death'),me.dead&&!duel&&w.mode!=='duel'?'Yeniden doğuş · '+Math.ceil(me.dead):'');
 if(time>noticeEnd)updateText($('notice'),'');
 updateText($('hint'),'WASD Hareket　·　Q/E ↶ ↷　·　Space ↑　·　🖱 ↔　·　Z En yakın　·　Tab Yakın 3　·　C Kilit　·　1–7 Yetenek　·　V Kanatlar　·　N Işık'+(!net&&journal.hunts?'　·　J Yıldız izi':''));
 updateReports();
 Array.from($('skills').children).forEach((b,i)=>{let d=me.cd[i];if(b.lastCooldown===d)return;b.lastCooldown=d;let a=b.cooldownNode??=b.querySelector('i');a.style.setProperty('--cd',d*100/cooldownFor(me.c,i)+'%');updateText(a,d?(Math.ceil(d*10)/10).toFixed(1):'')});
 chainMeter();counter();

}
// Optional live diagnostics. Aggregate locally, with timing echoes in siege only.
const steadyWalk=location.hash!=='#sample';
const frameProbe=['#sample','#baseline','#stream','#steady'].includes(location.hash)?makeFrameProbe():null;
function makeFrameProbe(){
 let mode,prev,arrival,x,z,running,n,slow,stall,peak,steps,holds,gaps,total,packetMax,mask,casts,bridge,blocked,drawPeak,drawSlow;
 const drawHist=new Uint32Array(501);
 const hist=new Uint32Array(501);
 let walk,jump,air,airBefore,same,walking,inAir,airHold,raw,clock,cost,skips,group,groupSteps,groupHolds,groupAir,groupStill,groupSlow,late;
 const stats=Array.from({length:4},()=>new Uint32Array(1002));
 function record(index,value){
  const h=stats[index];
  h[Math.min(1000,Math.max(0,Math.round(value)))]++;h[1001]++
 }
 function summaryOf(h){
  let sum=0,i=0;
  const at=q=>{while(i<1000&&sum+h[i]<q*h[1001])sum+=h[i++];return i};
  return [h[1001],at(.5),at(.95)].join('/')
 }
 function reset(){
  prev=arrival=running=n=slow=stall=peak=steps=holds=gaps=total=packetMax=0;
  for(const h of stats)h.fill(0);
  walk=jump=null;air=inAir=airHold=raw=clock=cost=skips=group=groupSteps=groupHolds=groupAir=groupStill=groupSlow=0;
  hist.fill(0);drawHist.fill(0);mask=casts=bridge=blocked=drawPeak=drawSlow=0
 }
 reset();document.addEventListener('visibilitychange',reset);
 return {
  skill(k){mask|=1<<k;casts++},
  draw(cost){
   drawHist[Math.min(500,Math.round(cost))]++;
   drawPeak=Math.max(drawPeak,cost);if(cost>16.67)drawSlow++
  },
  intent(up){
   if(mode!=='siege')return;
   if(up){if(!air)jump=performance.now()}
   else if(!running)walk=performance.now()
  },
  link(ms,age){record(2,ms);record(3,age)},
  crowd(fighting){
   // Count other on-screen combatants who were hit or cast within two seconds.
   if(fighting<3||fighting>5)return;
   group++;if(late)groupSlow++;
   if(walking){groupSteps++;if(same)groupHolds++}
   if(air){groupAir++;if(air===airBefore)groupStill++}
  },
  packet(now,meta,length){
   raw+=length;
   if(meta?.length===5){
    cost=Math.max(cost,meta[2]/10);clock=Math.max(clock,meta[3]);skips=meta[4]
   }
   if(arrival){const d=now-arrival;total++;if(d>110)gaps++;packetMax=Math.max(packetMax,d)}
   arrival=now
  },
  frame(now,p){
   if(mode!==w.mode){reset();mode=w.mode}
   airBefore=air;air=p.air||0;
   walking=prev&&running&&p.run&&!p.dead&&!p.root&&!p.frozen;
   same=prev&&Math.hypot(x-p.x,z-p.z)<.01;
   late=prev&&now-prev>50;
   if(p.dead||p.root||p.frozen)walk=jump=null;
   if(walk!=null&&p.run&&!same){
    const d=performance.now()-walk;
    record(0,d);walk=null
   }
   if(jump!=null&&air){
    const d=performance.now()-jump;
    record(1,d);jump=null
   }
   if(air){inAir++;if(airBefore===air)airHold++}
   if(prev){
    const d=now-prev;hist[Math.min(500,Math.round(d))]++;n++;
    if(d>50)slow++;if(d>100)stall++;peak=Math.max(peak,d);
    if(running&&p.run){steps++;if(same){holds++;if(p.root||p.frozen)blocked++}}
   }
   if(w.mode==='siege'&&!p.dead&&onDeck(p.x,p.z))bridge++;
   prev=now;x=p.x;z=p.z;running=p.run
  },
  report(){
   let i=0,sum=0;while(i<500&&(sum+=hist[i])<n*.95)i++;
   let j=0,d=0;while(j<500&&(d+=drawHist[j])<n*.95)j++;
   return ' | '+[mode,W,H,n,i,slow,stall,Math.round(peak),steps,holds,total,gaps,Math.round(packetMax)].join(' ')+
    ' | CPU '+[j,Math.round(drawPeak),drawSlow].join('/')+' K '+casts+'/'+mask+' B '+bridge+' CC '+blocked+
    (mode==='siege'?' | W J RTT Q '+stats.map(summaryOf).join(' ')+' AIR '+inAir+'/'+airHold+
     ' G '+[group,groupSlow,groupSteps,groupHolds,groupAir,groupStill].join('/')+
     ' S '+[cost,clock,skips,Math.round(raw/(total+1))].join('/'):'')
  }
 }
}
let previous=performance.now(),sampleStart=previous,frames=0,fps=0;
function profile(now){
 frames++;
 if(now-sampleStart<1250)return;
 fps=Math.round(1000*frames/(now-sampleStart));frames=0;sampleStart=now;
 if(!document.hidden&&me&&!summary&&!screenPrefs.width&&fps>2&&fps<screenPrefs.rate*.73&&qualityScale>.72){
  qualityScale=max(.72,qualityScale-.14);resize()
 }
 if(displayDialog?.open)displayDialog.querySelector('output').textContent=W+' × '+H;
 if(me)updateText($('meter'),fps+' FPS'+(frameProbe?frameProbe.report():''));
}
function frame(now){
 // Simulation is authoritative on the server. Avoid GPU work for hidden clients.
 if(document.hidden){previous=now;nextDraw=null;requestAnimationFrame(frame);return}
 if(!drawDue(now)){requestAnimationFrame(frame);return}
 profile(now);let dt=max(0,min(.09,(now-previous)/1000));previous=now;
 if(summary){requestAnimationFrame(frame);return}
 if(tryingProfile){studio(dt);requestAnimationFrame(frame);return}
 if(forgeOpen()){
  if(net)time+=dt;
  studio(dt);forgePanel();requestAnimationFrame(frame);return
 }

 if(impactHold>0&&me&&!net){
  const pause=min(dt,impactHold);impactHold-=pause;dt-=pause*.84
 }
 time+=me||!demo?dt:frozen?0:dt*.49;
 if(mapOpen){mapScene()
 }else if(!me){if(scouting)scoutValley();else previewScene()
 }else{

 shaking=max(0,shaking-dt*.65);trauma=max(0,trauma-dt*1.9);push*=Math.exp(-14*dt);
 const started=frameProbe?performance.now():0;
 const turnKey=+!!keys.KeyQ-!!keys.KeyE;
 if(!panel&&turnKey){follow(0);yaw+=turnKey*2.45*dt}
 if(w.mode==='city'&&touring)tourTick(dt);
 track(dt);
 const display=walkView&&sampleWalk(walkView,performance.now());
 if(!display)walkView=null;
 const scene=localMotion?.predict?localMotion.draw(display||w,performance.now()):display;
 if(scene){
  const server=w,player=me;
  // The view exists only during this synchronous draw, never across an input event.
  try{w=scene;me=find(uid);frameProbe?.frame(now,me);drawBattle(dt)}
  finally{w=server;me=player}
 }else{walkView=null;frameProbe?.frame(now,me);drawBattle(dt)}
 if(time-lastHud>.065){hud();lastHud=time}
 if(frameProbe)frameProbe.draw(performance.now()-started)
 }
 requestAnimationFrame(frame)
}


const visibleOrder=[],distanceKey=new WeakMap();
function fighterOrder(){

 visibleOrder.length=0;
 for(const p of w.players){
  if(p.kind>=3||w.war?.open&&p!==me&&dist(me,p)>124)continue;
  distanceKey.set(p,p===me?-1:dist(me,p));visibleOrder.push(p)
 }
 return visibleOrder.sort((a,b)=>distanceKey.get(a)-distanceKey.get(b))
}
function clashArt(){
 if(w.mode==='arena'){
  const leader=arenaLeader(w);
  if(leader){
   const y=2.46+jumpY(leader)+sin(time*3)*.06;
   ring(leader.x,leader.z,.31,'#ffc050',y,24,.05);
   for(let j=0;j<8;j++){
    const a=j*TAU/8+time,P=(r,h)=>[leader.x+cos(a)*r,y+h,leader.z+sin(a)*r];
    shard(P(.33,0),P(.41,j%2?.19:.32),.08,'#ffd872',1,a)
   }
  }
  return
 }
 if(w.mode!=='duel')return;
 const m=w.contest,r=m?.radius??17,ink=m?.champion?'#ffcf56':r<17?'#ff6340':'#74dcff';
 ring(0,0,r,ink,.057,144,.09);
 ring(0,0,r+.31,ink,.06,144,.034);
 for(let j=0;j<48;j++){
  const a=j*TAU/48,x=r*cos(a),z=r*sin(a),pulse=.5+.5*sin(j*.78-time*3);
  const h=.18+pulse*.26+(j%6?0:.73);
  shard([x,.06,z],[x,h,z],.072,ink,.8,a);
  if(!(j%6))halo([x,h,z],.68,ink,.52)
 }
 if(m?.champion){
  const victor=find(m.point);
  if(victor)firebird(victor.x+1.6*cos(time),2.6+.24*sin(time*2),victor.z+1.6*sin(time),1.25,5,-time)
 }
}
let beastZoom=0,beastLift=0;
function drawBattle(dt){
 if(inTown()){townFrame(dt);return}
 let back=me.x*sin(yaw)+me.z*cos(yaw),edge=w.war?100:back+Math.sqrt(max(0,49.5**2-me.x**2-me.z**2+back**2));
 let opponent=find(target);
 let crowd=opponent&&!opponent.dead?min(1,max(0,(5.2-dist(me,opponent))/3)):0;
 pressure+=(crowd-pressure)*(1-Math.exp(-dt*6));
 const lock=pursuit.blend;
 const autoPitch=.165+.36/(1+pursuit.distance*.34);
 let angle=max((1-lock)*min(1.12,pitch+pressure*.24)+lock*autoPitch,Math.acos(min(1,edge/zoom))*.93);
 let shoulder=(.58+pressure*.38)*(1+lock*(1.05/(1+.23*pursuit.distance)-.45))*max(0,min(1,(9-zoom)/2));
 let kick=shaking*sin(time*71);
 let distance=zoom+kick*.34+.6*pressure-push;
 // Keep the mouth, weapon and warning floor in frame even at melee reach.
 const bossRange=opponent?.kind===4&&!opponent.dead?dist(me,opponent):Infinity;
 const large=min(1,max(0,(42-bossRange)/16));
 const scale=large?[0,.59,.07,.57,.22,.79,.64,.27,.81,.84,1][opponent.beast]:0;
 const close=min(1,max(0,(25-bossRange)/21));
 const ease=1-Math.exp(-dt*4.6);
 beastZoom+=(large-beastZoom)*ease;
 beastLift+=(scale*close*large-beastLift)*ease;
 if(beastZoom>.003){
  distance+=beastZoom*(7.6+pressure*1.52)+beastLift*5.87;
  angle+=(max(.06,min(.39,pitch*.77))-.015-angle)*beastZoom+beastLift*.045
 }
 let focus=1.64+beastZoom*1.67+beastLift*1.77+floorY(me)+jumpY(me)*.48+kick*.43;
 const heading=yaw+kick*.011;
 angle+=kick*.018;
 if(w.war?.open){
  const desired=max(.1,distance);
  distance=wallDistance(desired,angle,shoulder,focus,dt,heading);
  shoulder*=distance/desired;
  focus+=max(0,1-distance/2.7)*(1.1+jumpY(me)*.52)
 }else boomReach=Infinity;
 camera(me.x-cos(yaw)*shoulder,focus,me.z+sin(yaw)*shoulder,heading,angle,distance);
 const q=opponent;
 const marker=(x,z,r,color,y,count,width)=>{
  const start=idx;
  ring(x,z,r,color,y,count,width);
  if(w.war)liftSpells(start)
 };
 if(q&&!q.dead)marker(aimX(me,q),q.kind===3?q.z-q.team*2:q.z,1.06,'#ffcb67',.055,32,.082);
 let fighting=0;
 for(let p of fighterOrder())if(!p.dead||p.dead>(p.kind===2?1.26:2.26)){
 let a=project([p.x,1.3+floorY(p)+jumpY(p),p.z]);if(a&&(p===me||a[2]<F/2.6)&&a[1]>-2.3*a[2]&&a[1]<H+2.3*a[2]&&a[0]>-2*a[2]&&a[0]<W+2*a[2]){
  if(w.war){
   if(p!==me&&dist(me,p)<29&&!p.dead)marker(p.x,p.z,.51,teamInk(p.team),.042,18,.035);
   if(frameProbe&&p!==me&&!p.dead&&a[0]>=0&&a[0]<W&&a[1]>=0&&a[1]<H&&dist(p,me)<35){
    if(p.hit||time-attacks[p.id]?.t<2)fighting++
   }
   if(distantFighter(p))continue
  }
  const act=attacks[p.id];
  if(p.c<2&&act?.k===3&&act.windup&&!p.dead){
   const t=smooth01((time-act.t)/contactDelay(p.c,3));
   animateCharacter({...p,x:act.x+(p.x-act.x)*t,z:act.z+(p.z-act.z)*t})
  }else animateCharacter(p)
 }}
 if(w.war?.open)drawWilds();
 if(w.war){frameProbe?.crowd(fighting);if(Math.abs(me.x)<245&&(Math.abs(me.z)<284||Math.abs(Math.abs(me.z)-valley.gate)<230))warDetails(me.team)}
 if(duel)shrineField(duel.index);
 shadowCount=idx;if(w.war?.open){const firstOmen=idx;omenArt();liftSpells(firstOmen)}if(w.war&&w.contest&&Math.abs(me.z)<100)bridgeArt();clashArt();effects();const statusStart=idx;conditionArt();if(w.war)liftSpells(statusStart);atmosphere(false);escort(me);huntArt();
 if(duel){warningMesh(duel);dashTrail(duel)}
 finish();labels();
}
