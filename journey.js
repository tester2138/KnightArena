let duel=null,chapter=0,mapOpen=false,journal,summary=false,queuedDodge=false,reportAt=0,saveWarning=false;
const bookKey=()=>'ka.eclipse.'+profileKey(me?me.name:esc($('nick').value.trim())||'Gezgin');
function loadBook(){
 let raw={};try{raw=JSON.parse(localStorage.getItem(bookKey()))||{}}catch{}
 const times=guardians.map((_,i)=>Number.isSafeInteger(raw.times?.[i])&&raw.times[i]>0?raw.times[i]:0);
 journal={times,hunts:Number.isSafeInteger(raw.hunts)&&raw.hunts>0?raw.hunts:0,stars:raw.stars!==false,perfect:Number.isSafeInteger(raw.perfect)?raw.perfect:0,pet:Number.isInteger(raw.pet)&&times[raw.pet-1]?raw.pet:0};
 chapter=times.indexOf(0);if(chapter<0)chapter=4
}
function storeBook(){
 try{localStorage.setItem(bookKey(),JSON.stringify(journal));saveWarning=false}catch{saveWarning=true}
}
function petButton(){
 $('spirit').hidden=net||!journal.times.some(Boolean);
 $('spirit').textContent=journal.pet?'Anka · '+houses[journal.pet][0]:'Anka · Kapalı'
}
function chooseBird(){
 let choices=[0,...journal.times.flatMap((n,i)=>n?[i+1]:[])];
 journal.pet=choices[(choices.indexOf(journal.pet)+1)%choices.length];storeBook();petButton()
}
function bindJourney(){
 loadBook();petButton();$('route').hidden=net;
 $('nick').addEventListener('input',()=>{loadBook();petButton()});
 $('route').onclick=()=>{
  if($('start').disabled)return;
  cancelDemo();mapOpen=true;handView(false);turn=.25;renderMap()
 };
 $('backMap').onclick=closeMap;
 $('spirit').onclick=chooseBird;
 $('launch').onclick=()=>{$('start').click()};
 $('mapList').onclick=e=>{let b=e.target.closest('button');if(!b||b.disabled)return;chapter=+b.dataset.stage;renderMap()};
 $('retry').onclick=()=>beginFight(duel.index);
 $('nextGate').onclick=()=>beginFight(duel.index+1);
 $('returnArena').onclick=returnArena;
 $('evade').onpointerdown=()=>queuedDodge=true;
 $('retreat').onclick=()=>{if(!summary&&!panel)showReport(true)}
}
function closeMap(){
 poses.delete(0);mapOpen=false;$('map').hidden=true;$('menu').classList.remove('chart');$('heroLabel').hidden=false
}
function renderMap(){
 $('map').hidden=false;$('menu').classList.add('chart');$('heroLabel').hidden=true;
 const [name,c,skill,hint,story]=guardians[chapter];
 $('map').style.setProperty('--fire',houses[chapter+1][1]);
 $('mapList').innerHTML=guardians.map(([n,k],i)=>{
  let done=journal.times[i],locked=i&&!journal.times[i-1];
  return '<button data-stage="'+i+'" aria-pressed="'+(i===chapter)+'" '+(locked?'disabled':'')+'>'+sigil(k,6,houses[i+1][1])+'<span>'+houses[i+1][0]+'<small>'+n+' · '+classes[k][0]+'</small></span><b>'+(done?'◆ '+(done/10).toFixed(1)+' sn':locked?'Kilitli':'Düello')+'</b></button>'
 }).join('');
 $('tale').textContent=story;
 $('tactic').textContent=skill+' · '+hint;
 $('launch').textContent=name+' ile savaş';
 $('bookCount').textContent=journal.times.filter(Boolean).length+' / 5 mühür　·　'+journal.perfect+' kusursuz kaçış';
 $('birdName').textContent=houses[chapter+1][0]+' Ankası'
}
function mapScene(){
 camera(-.89,1.24,0,Math.PI,-.072,4.75);
 const g=guardians[chapter];
 const p={x:0,z:0,yaw:turn+.12*sin(time),c:g[1],id:0,run:false,...setLook(chapter+1)};
 knight(p,0,true);sunGate(chapter);shrineField(chapter);
 firebird(1.76,1.64+.12*sin(time),.26,1.09,chapter+1,-.74);shadowCount=idx;
 atmosphere(true);finish()
}
function clearFight(){
 keys={};queue=[];fx=[];feed=[];attacks={};poses.clear();ribbons.clear();target=0;follow(0);poisonHits=[];drag=false;queuedDodge=false;
 noticeEnd=impactHold=0;combo=trauma=shaking=push=0;summary=false;reportAt=0;
 $('outcome').hidden=true;$('notice').textContent='';$('death').textContent='';$('hurt').style.opacity=0;
 $('hud').hidden=false;lastHud=-1
}
function beginFight(i){
 clearFight();closeMap();chapter=i;
 duel=trial(game,me,i);follow(duel.g.id);yaw=Math.PI;pitch=.34;zoom=7.58;
 $('hud').classList.add('duelling');$('duelUI').hidden=false;
 $('duelUI').style.setProperty('--fire',houses[i+1][1]);
 $('gateName').textContent=(i+1)+' / 5　·　'+houses[i+1][0];
 message('W ile yaklaş　·　Shift ile kaç　·　6 ile korun',2.65);
 tone(128,.87,.12,'triangle',52)
}
function returnArena(){
 clearFight();duel=null;
 const keep={np:me.np,score:me.score,kills:me.kills,deaths:me.deaths,streak:me.streak};
 game=world();w=game.w;lastEvent=0;me=game.add(me.name,selected,0,me);uid=me.id;
 Object.assign(me,keep);game.spawn(me,true);yaw=Math.PI;pitch=.208;zoom=6.78;
 $('hud').classList.remove('duelling');$('duelUI').hidden=true;message('Serbest arena　·　'+me.np+' NP　·　B Mağaza',3)
}
function showReport(retreat=false){
 const t=duel,win=t.result==='won',i=t.index;
 if(t.result&&retreat)return;
 summary=true;keys={};queue=[];drag=false;
 $('outcome').hidden=false;$('hud').hidden=true;
 $('outcome').style.setProperty('--fire',houses[i+1][1]);
 $('verdict').textContent=retreat?'Sefer duraklatıldı':win?(i===4?'Tutulma sona erdi':'Mühür kırıldı'):'Muhafız galip geldi';
 $('reward').textContent=retreat?'Düelloya dönebilir veya serbest arenaya geçebilirsin.':win?houses[i+1][0]+' Ankası sana eşlik ediyor. Menüde Anka düğmesiyle değiştir.':guardians[t.lastType??i][3]+' Sarı işarette Shift kullan.';
 $('duelStats').textContent=(t.elapsed.toFixed(1))+' sn　·　'+t.perfect+' kusursuz kaçış　·　'+(win?'+3 NP　·　':'')+me.np+' NP bakiye';
 $('writeState').textContent=saveWarning?'Tarayıcı kaydedemedi. Bu ilerleme oturumla sınırlı.':'';
 $('nextGate').hidden=!win||i===4;$('retry').textContent=retreat?'Düelloya dön':'Tekrar savaş';
 $('retry').onclick=()=>{if(retreat){summary=false;$('outcome').hidden=true;$('hud').hidden=false}else beginFight(i)}
}
function duelStep(dt){
 const t=duel;
 if(t.result){if(time>=reportAt)showReport();else{let fallen=t.g.dead?t.g:me;fallen.dead=max(1.92,fallen.dead-dt)}return}
 let input=control(),old=t.cast,phase=t.phase;
 if(queuedDodge&&t.evade(input))tone(552,.24,.055,'sine',89);
 queuedDodge=false;
 t.step(dt,input);events();
 if(t.cast&&!old){
  attacks[t.g.id]={t:time,k:5,yaw:t.g.yaw};
  t.lastType=t.cast.type;tone(172,.43,.075,'triangle',295)
 }
 if(t.cast&&t.cast.left<=.28&&!t.cast.cued){t.cast.cued=true;tone(795,.135,.055,'sine',1105)}
 if(old&&!t.cast&&!t.result){
  attacks[t.g.id]={t:time-contactDelay(t.g.c,6),k:6,yaw:t.g.yaw};
  let b=t.burst;
  if(b.perfect){tone(525,.67,.09,'sine',1046);message('Kusursuz kaçış　·　Muhafız sersemledi',1.15)}
  else if(b.dmg){trauma=.75;shaking=.21;message('−'+b.dmg+' can',.68)}
  tone(145,.35,.1,'triangle',32)
 }
 if(phase!==t.phase&&!t.result)message('İkinci evre　·　Saldırı düzeni değişti',1.3);
 if(t.result){
  reportAt=time+1.08;
  if(t.result==='won'){
   journal=earnSeal(journal,t.index,t.elapsed,t.perfect);storeBook();tone(262,1.17,.11,'triangle',784)
  }else tone(190,1,.084,'triangle',43)
 }
}
function duelHud(){
 const t=duel,c=t.cast;
 $('gateWarning').textContent=c?guardians[c.type][2]+'　·　'+guardians[c.type][3]:t.stun?'Muhafız sersemledi':t.phase===1?'I　·　Muhafızı yen':'II　·　Tutulma';
 $('countdown').style.width=(c?100*(1-c.left/c.duration):0)+'%';
 $('evade').textContent=t.cool?'Kaçış　'+t.cool.toFixed(1)+' sn':'Shift　·　Kaçış';
 $('evade').disabled=t.cool>0;
 $('gateClock').textContent=t.elapsed.toFixed(1)+' sn　·　'+t.perfect+' kusursuz'
}

// Free-for-all bounty. The marked rival and the clock are local to this arena.
let hunt=null,skyMode=0;
function markRival(){
 const options=w.players.filter(p=>p.kind===1&&!p.dead&&p!==hunt?.rival);
 if(!options.length){hunt=null;return}
 const rival=options.sort((a,b)=>b.streak-a.streak||dist(me,a)-dist(me,b))[0];
 hunt={rival,until:w.time+45}
}
function huntTick(){
 if(net||duel)return;
 if(!hunt||w.time>=hunt.until)markRival();
}
function huntVictory(id){
 if(net||duel||hunt?.rival.id!==id)return;
 journal.hunts++;journal.stars=true;storeBook();
 tone(550,.54,.074,'triangle',1100);
 message('Av tamamlandı　·　+3 NP　·　Yıldız izi '+journal.hunts,2.4);
 markRival()
}
function huntHud(){
 const el=$('hunt');el.hidden=net||!!duel||!hunt;
 if(el.hidden)return;
 const q=hunt.rival;
 el.innerHTML='<small>HİSAR AVI　 /　'+Math.ceil(hunt.until-w.time)+' sn</small><strong>'+esc(q.name)+'　·　'+(q.dead?'Doğuyor':Math.round(dist(q,me))+' m')+'</strong><span>H　Hedefle　 ·　✧ '+journal.hunts+'</span>'
}
function focusHunt(){
 if(!hunt||duel||net||panel)return;
 const q=hunt.rival;
 if(q.dead||q.peace){message('Av hedefi koruma altında');return}
 follow(q.id);message('Hisar avı　·　'+q.name)
}
function huntArt(){
 if(net||duel)return;
 const q=hunt?.rival;
 if(q&&!q.dead){
  const P=(x,y)=>plus(plus([q.x,3.28+.086*sin(time*3),q.z],rt,x),up,y);
  for(let s of [-1,1]){
   rod(P(0,.22),P(s*.157,0),.022,.033,'#ffd477',1.47,4);
   rod(P(s*.157,0),P(0,-.22),.033,.022,'#ffe391',1.32,4)
  }
  halo(P(0,0),.37,'#ff962a',.55)
 }
 if(journal.hunts&&journal.stars&&!me.dead){
  for(let j=0;j<Math.min(5,journal.hunts);j++){
   let a=time*1.62+TAU*j/Math.min(5,journal.hunts);
   const S=(v,h)=>[me.x+.57*sin(a-v),.23+.15*sin(2*a-v)+h,me.z+.57*cos(a-v)];
   rod(S(0,-.073),S(0,.076),.025,0,'#fff4c7',1.7,5);
   for(let k=0;k<6;k++)rod(S(k*.087,0),S((k+1)*.087,0),.011-k*.0015,.01-k*.0015,'#ffc04c',1.43,3);
   halo(S(0,0),.16,'#ffb431',.64)
  }
 }
}

let still=null;
function photoMode(){
 if(net||!me||panel||summary||duel?.result)return;
 keys={};drag=false;queue=[];queuedDodge=false;
 if(still)still=null;
 else{
  still={actor:me,a:yaw,p:pitch,d:zoom,h:1.28,drag:false};
  $('focusHero').textContent='Rakibe odaklan';
  $('focusHero').disabled=!find(target)
 }
 $('hud').hidden=!!still;$('director').hidden=!still
}
function bindDirector(){
 $('takeStill').onclick=()=>captureFrame=true;
 $('closeStill').onclick=photoMode;
 $('openStill').hidden=net;$('openStill').onclick=photoMode;
 $('turnStill').onclick=()=>{still.a+=Math.PI};
 $('focusHero').onclick=()=>{
  still.actor=still.actor===me?find(target)||me:me;
  $('focusHero').textContent=still.actor===me?'Rakibe odaklan':'Bana odaklan'
 };
 const stage=$('director');
 stage.onpointerdown=e=>{
  if(e.target.closest('button'))return;
  still.drag=true;stage.setPointerCapture(e.pointerId)
 };
 stage.onpointermove=e=>{
  if(!still?.drag)return;
  still.a-=e.movementX*.008;
  still.p=max(-.52,min(1.31,still.p+e.movementY*.005))
 };
 stage.onlostpointercapture=()=>{if(still)still.drag=false};
 stage.onwheel=e=>{
  e.preventDefault();
  if(e.shiftKey)still.h=max(.3,min(3,still.h-(e.deltaY||e.deltaX)*.002));
  else still.d=max(1.38,min(16,still.d+e.deltaY*.007))
 }
}
function stillCamera(){
 const {actor:p,a,h,d}=still;
 let pitch=max(still.p,-Math.asin(min(1,(h-.12)/d)));
 camera(p.x,h,p.z,a,pitch,d)
}
