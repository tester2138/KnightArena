// The full atlas shows party members and public hunts only. Enemy positions are local to radar.
let marked=0,choice41=1,atlasClock=-1;
const compass41=(x,z)=>atan2(x-me.x,z-me.z)-yaw;
const member41=q=>q.tag&&society.party?.members.some(m=>m.tag===q.tag);
const worldCopy=(tr,en,ar)=>kpText(tr,en,ar);
function resetAtlas(){
 marked=0;choice41=1;beastZoom=beastLift=0;impacts41.length=0;beastFeet.clear();beastSockets.clear();
 $('worldBook')?.close();$('front').classList.remove('worldBar');
 $('front').replaceChildren();$('front').forts=null;lastMarkup.delete($('front'))
}
function atlasSetup(){
 const t=worldCopy,d=document.createElement('dialog');d.id='worldBook';
 const pins=Wilds.beasts.map(b=>'<button type="button" data-pin="'+b.id+'" title="'+b.name+'" style="--h:'+b.light+'">'+b.id+'</button>').join('');
 const list=Wilds.beasts.map(b=>'<button type="button" data-mon="'+b.id+'" style="--h:'+b.light+'"><i>'+b.id+'</i><b>'+b.name+'</b><span></span></button>').join('');
 d.innerHTML='<header><div><small>◆　WORLD PvP　 /　 ∞</small><h2>'+t('Kadim Topraklar','Ancient Lands','الأراضي القديمة')+'</h2></div><button id="foldBook" aria-label="'+t('Kapat','Close','إغلاق')+'">×</button></header>'+
 '<section><div id="fieldChart" dir="ltr"><canvas width="830" height="830"></canvas>'+pins+
 '<i class="bluefort">♜</i><i class="redfort">♜</i><i id="here41">▲</i></div><div id="index41">'+list+'</div></section>'+
 '<footer><div id="details41"><b></b><span></span></div><div><button id="track41"></button><button id="ride41">'+t('Yola çık','Travel','انطلق')+' →</button></div></footer><p></p>';
 document.body.append(d);
 d.onkeydown=e=>{if(e.code==='KeyG'&&!e.repeat)d.close();e.stopPropagation()};
 d.onclick=e=>{
  const el=e.target.closest('button');if(!el)return;
  const id=+(el.dataset.pin||el.dataset.mon);
  if(id){choice41=id;paintBook();if(el.dataset.pin)d.querySelector('[data-mon="'+id+'"]').scrollIntoView({block:'nearest'});return}
  if(el.id==='track41')marked=marked===choice41?0:choice41;
  if(el.id==='ride41'&&protectedKeep(me)&&!me.dead){
   marked=choice41;marketSend({expedition:choice41})
  }
  d.close()
 }
}
function openWorld(){
 if(!w?.war?.open||$('worldBook').open)return;
 keys={};queue=[];if(phone)releasePad();notifyInput?.();
 choice41=marked||choice41;atlasClock=-1;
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
  const {x,z}=lairs[i],b=Wilds.get(i+1);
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
 c.setLineDash([6,6]);
 for(let i=0;i<10;i++){
  const a=lairs[i],b=lairs[[6,7,5,4,8,9,3,2,7,6][i]];
  line([[a.x,a.z],[b.x,b.z]],'#ffd89661',2.3)
 }
 c.setLineDash([]);line([[-81,0],[81,0]],'#e77647',12);
 for(const x of [-32,0,32])line([[0,-118],[x,-50],[x,50],[0,118]],'#d5c497',4);
 c.font='bold 26px Georgia';c.textAlign='center';c.fillStyle='#ffdea5';c.fillText('N',-440,-435);
 for(let i=0;i<8;i++){
  const a=i*TAU/8;c.beginPath();c.moveTo(-440+cos(a-.73)*9,-382+sin(a-.73)*9);
  c.lineTo(-440+cos(a)*(i%2?19:36),-382+sin(a)*(i%2?19:36));
  c.lineTo(-440+cos(a+.73)*9,-382+sin(a+.73)*9);c.fill()
 }
 c.restore()
}
function paintBook(){
 const t=worldCopy,d=$('worldBook'),b=Wilds.get(choice41),hosts=w.players.filter(q=>q.kind===4);
 const place=(el,q)=>{el.style.left=(50+q.x*.1)+'%';el.style.top=(50+q.z*.1)+'%'};
 if(atlasClock<0)parchment();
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
 place($('here41'),me);$('here41').style.rotate=(Math.PI-yaw)+'rad';
 const info=$('details41'),q=hosts.find(h=>h.beast===choice41);
 if(!q)return;
 info.style.color=b.light;
 updateText(info.firstChild,b.name+'  ·  '+(kaLocale==='tr'?b.zone:['Jade Grove','Widow Pass','Red Foundry','Amber Sands','Ice Cathedral','Sun Terrace','Lost Temple','Serpent Well','Ash Peak','Eclipse Throne'][choice41-1]));
 updateText(info.lastChild,gateNumbers.format(Math.ceil(q.hp))+' / '+gateNumbers.format(b.hp)+' HP  ·  +'+b.kp+' KP  ·  '+Math.round(dist(me,q))+' m');
 updateText($('track41'),marked===choice41?t('İzi sil','Unmark','مسح'):t('İşaretle','Track','تتبع'));
 const safe=!!protectedKeep(me)&&!me.dead;
 $('ride41').disabled=!safe||!!q.dead;
 const tactic=kaLocale==='tr'?[
  'Kök çemberinin ortasında kal.','Ağa yakalanırsan hareketin yavaşlar.','Çekiç kalkınca örsten ve Korvak’tan uzaklaş.','Kuyruk darbesinden dik açıyla kaç.','Buz duvarlarının arasından çık.','Kanatlar kapanınca alev boşluklarına koş.','İki halkanın arasında dur.','Üç çenenin arasındaki boşlukları izle.','Nefesten yana doğru kaç.','Tutulmada iç ve dış alan arasındaki boşluğu bul.'
 ]:[
  'Stay in the eye of the roots.','Silk slows you. Escape the web.','Clear the anvil and the smith.','Dodge across the venom trail.','Escape between the ice walls.','Find gaps between the flares.','Stand between both rings.','Find a gap between the three jets.','Sidestep the flame cone.','Look for gaps in the eclipse.'
 ];
 updateText(d.querySelector('p'),kaLocale==='ar'?
  (safe?'انتقل من قلعتك إلى جوار الوحش. تفاد الدوائر الحمراء.':'السفر السريع متاح فقط من قلعتك.'):
  tactic[choice41-1]+' '+(safe?t('Turkuazda toplan, morda saldır.','Stack on teal, attack on violet.'):t('Geçiş için kalene dön.','Travel from your keep.')))
}
function worldBar(el){
 const t=worldCopy;el.hidden=false;
 if(!el.classList.contains('worldBar')||!$('chartBtn')){
  el.classList.add('worldBar');
  el.innerHTML='<button id="chartBtn">◇ '+t('Harita','Map','الخريطة')+(phone?'':'　G')+'</button><div id="wildLine"></div><div id="wildHolds"></div><div id="wildCast"></div>';
  $('chartBtn').onclick=openWorld
 }
 if($('worldBook').open){if(me.dead)$('worldBook').close();else if(time-atlasClock>.28)paintBook()}
 const line=$('wildLine'),text=$('wildCast');
 const counts=[0,0];let near,q;
 for(const p of w.players){
  if(p.kind<2)counts[p.team===1?0:1]++;
  if(p.kind!==4)continue;
  if(p.beast===marked)q=p;
  if(!p.dead&&dist(me,p)<50)near=p
 }
 q=near||q;
 if(q){
  const b=Wilds.get(q.beast),d=Math.round(dist(me,q));
  line.style.setProperty('--h',b.light);
  updateMarkup(line,'<b>'+b.name+'</b>　'+(q.dead?Math.ceil(q.dead)+' s':d+' m　+'+b.kp+' KP')+'<em style="rotate:'+(-compass41(q.x,q.z))+'rad">↑</em>');
  updateMarkup($('wildHolds'),'<div class="beastLife"><i style="background:'+b.light+';width:'+(q.hp*100/q.maxHP).toFixed(1)+'%"></i></div>')
 }else{
  updateMarkup(line,'<b style="color:#80caff">'+words[6]+' '+counts[0]+'</b>　⚔　<b style="color:#ff9a89">'+words[7]+' '+counts[1]+'</b>');
  updateMarkup($('wildHolds'),bridgeStrip(w.contest))
 }
 const warn=near?.warning;
 let title='',hot=false,color='';
 if(warn){
  const inside=Wilds.danger(me,warn);
  hot=inside;
  const titleByKind=[t('İçe gir','Move in','ادخل'),t('Yana kaç','Sidestep','تفادَ'),t('Dağıl','Spread','تفرقوا'),t('Geri çekil','Retreat','ابتعد'),
   Wilds.specials[near.beast-1][kaLocale==='tr'?0:1]];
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
 else if(near&&near.hp<=near.maxHP*.5){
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
 ctx.fillStyle='#da653e';ctx.fillRect(-81*s,-6*s,162*s,12*s);
 for(const b of w.contest){ctx.fillStyle=bridgeInk(b.owner);ctx.fillRect((b.x-5)*s,-11*s,10*s,22*s)}
 for(const q of w.players){
  if(q===me||q.dead)continue;
  const ally=member41(q);
  ctx.fillStyle=q.beast?Wilds.get(q.beast).light:ally?'#62ffbf':teamInk(q.team);
  if(q.kind===3){ctx.fillRect(-24*s,q.z*s-2,48*s,4);continue}
  ctx.beginPath();ctx.arc(q.x*s,q.z*s,q.beast?4.4:ally?3.4:2,0,TAU);ctx.fill()
 }
 ctx.translate(me.x*s,me.z*s);ctx.rotate(-yaw);ctx.fillStyle='#fff';
 ctx.beginPath();ctx.moveTo(0,8);ctx.lineTo(-5,-5);ctx.lineTo(5,-5);ctx.closePath();ctx.fill();ctx.restore()
}
