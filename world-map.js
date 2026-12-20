// The full atlas shows party members and public hunts only. Enemy positions are local to radar.
let trailMark=null,trailDraft=null,marked=0,choice41=1,atlasClock=-1,marching=false;
function setMarch(on){
 marching=!!on;
 if(marching)follow(0);
 const el=$('stride43');
 if(el)el.setAttribute('aria-pressed',String(marching));
 notifyInput?.()
}
function paintWaters(c,s){
 c.save();c.scale(s,s);
 for(const {x,z} of Wilds.overlooks){
  for(const r of [14,10,6]){
   c.beginPath();c.arc(x,z,r,0,Math.PI*2);c.fillStyle='#c0ac6355';c.fill();
   c.lineWidth=.8;c.strokeStyle='#d8be80';c.stroke()
  }
  c.save();c.translate(x,z);c.rotate(Math.PI/4);
  c.fillStyle='#473522';c.fillRect(-4,-4,8,8);c.fillStyle='#ffe397';c.fillRect(-2,-2,4,4);c.restore()
 }
 c.lineJoin='round';c.lineCap='round';
 for(const path of Wilds.paths){
  c.beginPath();for(const [x,z] of path)c.lineTo(x,z);
  c.strokeStyle='#382b23';c.lineWidth=5;c.stroke();
  c.strokeStyle='#e9c07c';c.lineWidth=2.4;c.stroke()
 }
 c.fillStyle='#187492';c.strokeStyle='#74dcca';c.lineWidth=1.4;
 c.beginPath();
 for(let x=-200;x<=200;x+=2)c.lineTo(x,Wilds.bank(x));
 for(let x=200;x>=-200;x-=2)c.lineTo(x,-Wilds.bank(x));
 c.closePath();c.fill();c.stroke();
 for(const [x,z,u,v] of Wilds.lakes){
  c.beginPath();c.ellipse(x,z,u,v,0,0,TAU);c.fill();c.stroke()
 }
 for(const x of Wilds.bridges){
  c.fillStyle='#efc989';c.strokeStyle='#57362a';const r=x?4:7;
  c.fillRect(x-r,-12,2*r,24);c.strokeRect(x-r,-12,2*r,24)
 }
 for(const t of [-1,1]){
  c.fillStyle=t===1?'#275891':'#922d45';c.strokeStyle=t===1?'#87d5ff':'#ffa080';
  c.fillRect(t*146-31,t*165-13,62,26);c.strokeRect(t*146-31,t*165-13,62,26)
 }
 c.restore()
}
const mapX=x=>x*500/Wilds.halfX,mapZ=z=>z*500/Wilds.halfZ;
const trailDistance=d=>d<1000?Math.round(d)+' m':(d/1000).toFixed(2)+' km';
const compass41=(x,z)=>atan2(x-me.x,z-me.z)-yaw;
const member41=q=>q.tag&&society.party?.members.some(m=>m.tag===q.tag);
const worldCopy=(tr,en,ar)=>kpText(tr,en,ar);
function resetAtlas(){
 marching=false;trailDraft=trailMark=null;marked=0;choice41=1;beastZoom=beastLift=0;impacts41.length=0;beastFeet.clear();beastSockets.clear();
 $('worldBook')?.close();$('front').classList.remove('worldBar');
 $('front').replaceChildren();$('front').forts=null;lastMarkup.delete($('front'))
}
function atlasSetup(){
 const t=worldCopy,d=document.createElement('dialog');d.id='worldBook';
 const pins=Wilds.beasts.map(b=>'<button type="button" data-pin="'+b.id+'" title="'+b.name+'" style="--h:'+b.light+'">'+b.id+'</button>').join('');
 const list=Wilds.beasts.map(b=>'<button type="button" data-mon="'+b.id+'" style="--h:'+b.light+'"><i>'+b.id+'</i><b>'+b.name+'</b><span></span></button>').join('');
 d.innerHTML='<header><div><small>◆　WORLD PvP　 /　 400 × 400 m</small><h2>'+t('İkiz Sular','Twin Waters','المياه التوأم')+'</h2></div><button id="foldBook" aria-label="'+t('Kapat','Close','إغلاق')+'">×</button></header>'+
 '<section><div id="fieldChart" dir="ltr"><canvas width="830" height="830"></canvas>'+pins+
 '<i id="star47">✦</i><i id="goal43" hidden>⚑</i><i class="bluefort">♜</i><i class="redfort">♜</i><i id="here41">▲</i></div><div id="index41">'+list+'</div></section>'+
 '<footer><div id="details41"><b></b><span></span></div><div><button id="track41"></button></div></footer><p></p>';
 document.body.append(d);
 d.onkeydown=e=>{if(e.code==='KeyG'&&!e.repeat)d.close();e.stopPropagation()};
 d.onclick=e=>{
  const el=e.target.closest('button');
  if(!el){
   if(e.target.id!=='fieldChart')return;
   const r=e.target.getBoundingClientRect();
   const coord=(t,L)=>Math.max(-L,Math.min(L,Math.round((2*t-1)*L)));
   trailDraft={x:coord((e.clientX-r.left)/r.width,Wilds.halfX),z:coord((e.clientY-r.top)/r.height,Wilds.halfZ)};
   choice41=-1;paintBook();return
  }
  const id=+(el.dataset.pin||el.dataset.mon);
  if(id){choice41=id;paintBook();if(el.dataset.pin)d.querySelector('[data-mon="'+id+'"]').scrollIntoView({block:'nearest'});return}
  if(el.id==='track41'){
   marked=marked===choice41&&(choice41>0||trailMark===trailDraft)?0:choice41;
   trailMark=marked===-1?trailDraft:null
  }
  d.close()
 }
}
function openWorld(){
 if(!w?.war?.open||$('worldBook').open)return;
 setMarch(false);keys={};queue=[];if(phone)releasePad();notifyInput?.();
 trailDraft=trailMark;choice41=marked||Math.max(1,choice41);atlasClock=-1;
 const d=$('worldBook');d.showModal();paintBook();
 $('foldBook').focus()
}
function parchment(){
 const c=$('fieldChart').querySelector('canvas').getContext('2d');
 const lairs=w.war.lairs;
 c.save();c.scale(.83,.83);c.translate(500,500);
 c.fillStyle='#111f28';c.fillRect(-500,-500,1000,1000);
 let s=5723;
 const rand=()=>((s=s*16807%2147483647)/2147483647);
 const line=(points,color,width)=>{
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.strokeStyle=color;c.lineWidth=width;c.stroke()
 };
 for(let i=0;i<10;i++){
  const x=mapX(lairs[i].x),z=mapZ(lairs[i].z),b=Wilds.get(i+1);
  const g=c.createRadialGradient(x,z,0,x,z,275);
  g.addColorStop(0,b.light+'53');g.addColorStop(1,b.light+'00');
  c.fillStyle=g;c.fillRect(x-280,z-280,560,560);
  for(let n=0;n<7;n++){
   const a=[];
   for(let k=0;k<=90;k++){
    const u=k*TAU/90,r=(64+n*17)*(1+.05*sin(u*9+i)+.11*cos(u*4+i)+.06*rand());
    a.push([x+cos(u)*r,z+sin(u)*r])
   }
   line(a,b.light+'26',1.35)
  }
 }
 for(let i=0;i<550;i++){
  const a=rand()*TAU,r=rand()<.55?450+rand()*37:90+rand()*360,x=cos(a)*r,z=sin(a)*r,h=5+rand()*23;
  line([[x-h*.76,z],[x,z-h],[x+h*.77,z]],'#b6b88944',1.83);
  line([[x,z-h],[x+h*.23,z-1]],'#060f1b66',2)
 }
 for(let i=-450;i<=450;i+=100){
  line([[i,-500],[i,500]],'#e0c08515',1);line([[-500,i],[500,i]],'#e0c08515',1)
 }
 // Draw the very same roads and junctions that cross the 3D terrain.
 c.lineJoin='round';c.lineCap='round';
 for(const [x,z,h] of Wilds.woods){
  const u=mapX(x),v=mapZ(z);
  c.fillStyle=z<0?'#598579aa':'#a1b47388';
  c.beginPath();c.moveTo(u-h*.5,v+4);c.lineTo(u,v-h*.72);c.lineTo(u+h*.5,v+4);c.fill()
 }
 paintWaters(c,2.5);
 for(const [x,z,u,v] of Wilds.lakes){
  c.beginPath();c.ellipse(mapX(x),mapZ(z),u*2.14,v*2.14,0,0,TAU);c.strokeStyle='#a9eadd78';c.stroke();
  for(let i=-1;i<=1;i++){
   const y=mapZ(z)+i*6;
   line([[-15,0],[-9,-2],[-3,0],[3,-2],[9,0],[15,-2]].map(([a,b])=>[mapX(x)+a,y+b]),'#c0faffaa',1.6)
  }
 }
 for(const q of Wilds.outposts){
  const x=mapX(q.x),z=mapZ(q.z);
  c.fillStyle='#241e1a';c.beginPath();c.arc(x,z,6,0,TAU);c.fill();
  c.fillStyle='#ffdfa0';c.fillRect(x-2.8,z-2.8,5.6,5.6)
 }
 for(const a of Wilds.grounds(lairs)){
  c.fillStyle='#ffe1a486';c.beginPath();c.arc(mapX(a.x),mapZ(a.z),2.35,0,TAU);c.fill()
 }
 c.textAlign='center';c.font='bold 19px Georgia';c.fillStyle='#ffe7be';
 c.fillText('80 m',-363,451);
 line([[-465,461],[-465,471],[-265,471],[-265,461]],'#d7b47a',3);
 c.save();c.translate(872,0);c.font='bold 26px Georgia';c.textAlign='center';c.fillStyle='#ffdea5';c.fillText('N',-440,-435);
 for(let i=0;i<8;i++){
  const a=i*TAU/8;c.beginPath();c.moveTo(-440+cos(a-.73)*9,-382+sin(a-.73)*9);
  c.lineTo(-440+cos(a)*(i%2?19:36),-382+sin(a)*(i%2?19:36));
  c.lineTo(-440+cos(a+.73)*9,-382+sin(a+.73)*9);c.fill()
 }
 c.restore();c.restore()
}
function paintBook(){
 const t=worldCopy,d=$('worldBook'),b=Wilds.get(choice41),hosts=w.players.filter(q=>q.kind===4);
 const place=(el,q)=>{el.style.left=(50+mapX(q.x)*.1)+'%';el.style.top=(50+mapZ(q.z)*.1)+'%'};
 if(atlasClock<0){
  parchment();
  for(const team of [1,-1])place(d.querySelector(team===1?'.bluefort':'.redfort'),{x:team*Wilds.keepX,z:team*Wilds.gate})
 }
 atlasClock=time;
 for(const q of hosts){
  const i=q.beast,pin=d.querySelector('[data-pin="'+i+'"]'),row=d.querySelector('[data-mon="'+i+'"]');
  place(pin,q.dead?w.war.lairs[i-1]:q);
  for(const el of [pin,row]){el.setAttribute('aria-pressed',i===choice41);el.classList.toggle('asleep',!!q.dead)}
  updateText(row.lastChild,q.dead?Math.ceil(q.dead)+' s':q.hp<q.maxHP?Math.ceil(q.hp*100/q.maxHP)+'%':'+'+Wilds.get(i).kp+' KP')
 }
 const members=w.players.filter(q=>!q.kind&&q.id!==uid&&member41(q));
 const map=$('fieldChart'),old=map.querySelectorAll('.friend41');
 old.forEach((el,i)=>{if(i>=members.length)el.remove()});
 members.forEach((q,i)=>{
  const el=old[i]||map.appendChild(document.createElement('i'));el.className='friend41';el.title=q.name;place(el,q)
 });
 const star=w.contest.find(p=>p.star);
 $('star47').hidden=!star;
 if(star){
  place($('star47'),{x:star.x,z:0});
  $('star47').dataset.time=Math.ceil(Wilds.starPeriod-w.time%Wilds.starPeriod)+'s';
  $('star47').style.color=bridgeInk(star.owner);
  updateText($('star47'),star.clash?'⚔':'✦')
 }
 place($('here41'),me);$('here41').style.rotate=(Math.PI-yaw)+'rad';
 const flag=$('goal43');flag.hidden=choice41!==-1;
 if(!flag.hidden)place(flag,trailDraft);
 const info=$('details41'),q=choice41===-1?trailDraft:hosts.find(h=>h.beast===choice41);
 if(!q)return;
 const seconds=Math.ceil(dist(me,q)/classes[me.c][3]);
 const eta=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
 const duration=t('Yürüyerek en az ','Walk · at least ','المشي · ')+eta;
 const active=marked===choice41&&(choice41>0||trailMark===trailDraft);
 updateText($('track41'),active?t('İzi sil','Unmark','مسح'):t('İşaretle','Track','تتبع'));
 const here='X '+Math.round(me.x)+'  Z '+Math.round(me.z);
 if(choice41===-1){
  info.style.color='#ffe398';
  updateText(info.firstChild,'⚑  X '+q.x+'  Z '+q.z+'   ·   '+trailDistance(dist(me,q)));
  updateText(info.lastChild,t('Konumun','You','أنت')+'   ·   '+here);
  updateText(d.querySelector('p'),duration+'　·　'+t('Pusula sadece yön gösterir.','Compass guidance only.','للتوجيه فقط.'));
  return
 }
 info.style.color=b.light;
 updateText(info.firstChild,b.name+'  ·  '+(kaLocale==='tr'?b.zone:['Jade Grove','Widow Pass','Red Foundry','Amber Sands','Ice Cathedral','Sun Terrace','Lost Temple','Serpent Well','Ash Peak','Eclipse Throne'][choice41-1]));
 updateText(info.lastChild,gateNumbers.format(Math.ceil(q.hp))+' / '+gateNumbers.format(b.hp)+' HP  ·  +'+b.kp+' KP  ·  '+Math.round(dist(me,q))+' m');
 const tactic=kaLocale==='tr'?[
  'Kök çemberinin ortasında kal.','Ağa yakalanırsan hareketin yavaşlar.','Çekiç kalkınca örsten ve Korvak’tan uzaklaş.','Kuyruk darbesinden dik açıyla kaç.','Buz duvarlarının arasından çık.','Kanatlar kapanınca alev boşluklarına koş.','İki halkanın arasında dur.','Üç çenenin arasındaki boşlukları izle.','Nefesten yana doğru kaç.','Tutulmada iç ve dış alan arasındaki boşluğu bul.'
 ]:[
  'Stay in the eye of the roots.','Silk slows you. Escape the web.','Clear the anvil and the smith.','Dodge across the venom trail.','Escape between the ice walls.','Find gaps between the flares.','Stand between both rings.','Find a gap between the three jets.','Sidestep the flame cone.','Look for gaps in the eclipse.'
 ];
 updateText(d.querySelector('p'),here+'　·　'+duration+'　·　'+(kaLocale==='ar'?'اتبع البوصلة سيرًا على الأقدام.':tactic[choice41-1]))
}
function worldBar(el){
 const t=worldCopy;el.hidden=false;
 if(!el.classList.contains('worldBar')||!$('chartBtn')){
  el.classList.add('worldBar');
  el.innerHTML='<div class="walkTools"><button id="chartBtn">◇ '+t('Harita','Map','الخريطة')+(phone?'':'　G')+'</button><button id="stride43" aria-pressed="false">➤ '+t('Yürü','Walk','امش')+(phone?'':'　R')+'</button></div><div id="wildLine"></div><div id="wildHolds"></div><div id="wildCast"></div>';
  $('chartBtn').onclick=openWorld;
  $('stride43').onclick=()=>{setMarch(!marching);$('stride43').blur()}
 }
 if(marching&&(me.dead||me.root||me.frozen||me.hit||me.threatTime>0))setMarch(false);
 if($('worldBook').open){if(me.dead)$('worldBook').close();else if(time-atlasClock>.28)paintBook()}
 const line=$('wildLine'),text=$('wildCast');
 const counts=[0,0];let near,q,best=Infinity;
 for(const p of w.players){
  if(p.kind<2)counts[p.team===1?0:1]++;
  if(p.kind===4&&p.beast===marked)q=p;
  if(p.kind!==4&&p.kind!==5||p.dead)continue;
  const d=dist(me,p);
  if(p.kind===5?(d>=38||!p.warning&&(p.id!==target||marked)):d>=50)continue;
  const score=d-(p.warning?100:0)-(p.id===target?55:0);
  if(score<best){best=score;near=p}
 }
 q=near||q;
 if(q){
  const b=Wilds.get(q.beast),d=Math.round(dist(me,q));
  line.style.setProperty('--h',b.light);
  updateMarkup(line,'<b>'+b.name+'</b>　'+(q.dead?Math.ceil(q.dead)+' s':trailDistance(d)+'　+'+b.kp+' KP')+'<em style="rotate:'+(-compass41(q.x,q.z))+'rad">↑</em>');
  updateMarkup($('wildHolds'),'<div class="beastLife"><i style="background:'+b.light+';width:'+(q.hp*100/q.maxHP).toFixed(1)+'%"></i></div>')
 }else if(trailMark){
  const left=dist(me,trailMark);
  line.style.setProperty('--h','#ffdd91');
  updateMarkup(line,'<b>⚑　'+trailDistance(left)+'</b>　'+(left<8?'✓':'<em style="rotate:'+(-compass41(trailMark.x,trailMark.z))+'rad">↑</em>'));
  updateMarkup($('wildHolds'),bridgeStrip(w.contest))
 }else{
  const star=w.contest.find(b=>b.star);
  const seconds=Math.ceil(Wilds.starPeriod-w.time%Wilds.starPeriod);
  const onStar=star&&Math.abs(me.x-star.x)<(star.x?3.3:6.6)&&Math.abs(me.z)<=5;
  const signal=onStar?'✦ '+(star.clash?'⚔':star.owner===me.team?'+9%':Math.ceil(6-Math.abs(star.meter))+'s'):star?'✦ '+trailDistance(hypot(me.x-star.x,me.z))+'<em style="rotate:'+(-compass41(star.x,0))+'rad">↑</em> · '+seconds+'s':'⚔';
  line.style.setProperty('--h','#ffde88');
  updateMarkup(line,'<b style="color:#80caff">'+counts[0]+'</b>　'+signal+'　<b style="color:#ff9a89">'+counts[1]+'</b>');
  updateMarkup($('wildHolds'),bridgeStrip(w.contest))
 }
 const warn=near?.warning;
 let title='',hot=false,color='';
 if(warn){
  const inside=Wilds.danger(me,warn);
  hot=inside;
  const titleByKind=[t('İçe gir','Move in','ادخل'),t('Yana kaç','Sidestep','تفادَ'),t('Dağıl','Spread','تفرقوا'),t('Geri çekil','Retreat','ابتعد'),
   Wilds.specials[near.beast-1]?.[kaLocale==='tr'?0:1]];
  title=titleByKind[warn.kind]||'';
  if(warn.kind===5){
   const own=me.team===warn.team;
   const marked=w.players.find(q=>q.id===warn.mark);
   const n=w.players.filter(q=>Wilds.inside(q,warn)).length;
   hot=own&&(me.id===warn.mark&&!inside||inside&&n<warn.need);
   color=own?'#6affed':'#c7ccda';
   title=own?(me.id===warn.mark?t('Merkezde kal','Hold centre','ابق في الوسط'):t('Toplan','Stack','تجمعوا'))+' · '+n+'/'+warn.need:
    t('Rakip grubu','Enemy stack','تجمع العدو');
   if(own&&marked&&me.id!==warn.mark&&!phone)title+=' · '+marked.name.slice(0,12)
  }
  if(warn.kind===6){
   title=t('Büyüyü kır','Interrupt','اقطع')+' · '+Wilds.remaining(near,warn)+' HP';color='#e2aaff';hot=false
  }
  if(warn.kind===7)title='↻ '+Wilds.echoes[near.beast-1][kaLocale==='tr'?0:1];
  const left=max(0,warn.end-w.time);
  title+=' · '+left.toFixed(1)+' s'+(hot?'  !':'');
  text.style.setProperty('--charge',min(100,100*left/warn.span).toFixed(1)+'%')
 }else if(near?.lock>0){
  title=t('Savunma kırıldı','Exposed','مكشوف')+' · +30% · '+near.lock.toFixed(1)+' s';color='#9bffbc'
 }else if(inLava(me.x,me.z)&&!me.air)title='−20% HP / s';
 else if(near?.kind===4&&near.hp<=near.maxHP*.5){
  title=near.hp<=near.maxHP*.23?t('Son direniş','Last stand','الهجوم الأخير'):t('Öfke','Enraged','غضب');color='#ffab7e'
 }
 text.classList.toggle('hot',hot);text.classList.toggle('casting',!!warn);
 text.style.color=hot?'':color;updateText(text,title)
}
function fieldRadar(x,y,r){
 const range=93,s=r/range;
 ctx.save();ctx.translate(x,y);ctx.fillStyle='#071823e3';ctx.strokeStyle='#d1ab73';ctx.lineWidth=1.5;
 ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill();ctx.stroke();ctx.clip();
 ctx.translate(-me.x*s,-me.z*s);
 ctx.strokeStyle='#a4926c77';ctx.lineWidth=3.2;
 paintWaters(ctx,s);
 for(const b of w.contest){ctx.fillStyle=bridgeInk(b.owner);ctx.fillRect((b.x-5)*s,-11*s,10*s,22*s);
  if(b.star){ctx.beginPath();ctx.arc(b.x*s,0,7,0,TAU);ctx.lineWidth=1.5;ctx.strokeStyle='#ffdc73';ctx.stroke()}
 }
 for(const q of w.players){
  if(q===me||q.dead)continue;
  const ally=member41(q);
  ctx.fillStyle=q.kind===5?'#ffc180':q.beast?Wilds.get(q.beast).light:ally?'#62ffbf':teamInk(q.team);
  if(q.kind===3){ctx.fillRect((q.x-30)*s,q.z*s-2,60*s,4);continue}
  ctx.beginPath();ctx.arc(q.x*s,q.z*s,q.kind===5?2.7:q.beast?4.4:ally?3.4:2,0,TAU);ctx.fill()
 }
 ctx.translate(me.x*s,me.z*s);ctx.rotate(-yaw);ctx.fillStyle='#fff';
 ctx.beginPath();ctx.moveTo(0,8);ctx.lineTo(-5,-5);ctx.lineTo(5,-5);ctx.closePath();ctx.fill();ctx.restore()
}
