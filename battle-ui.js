// One fixed footprint for both fighters. Never remount the portrait on damage.
function actorPlate(node,p,self){
 const maxHP=p.maxHP||classes[p.c][2],hp=p.dead?0:Math.max(0,Math.ceil(p.hp));
 const name=fighterName(p),level=p.level||1;
 const identity=[p.id,level,name,p.c,p.seat].join('|');
 if(node.identity!==identity||!node.gauge?.isConnected){
  if(self)node.dataset.office=office(p.seat)||'';
  node.identity=identity;
  node.innerHTML='<div class="duelCard"><div class="effigy">'+(p.kind===5?'♢':p.kind===4?'◆ '+p.beast:p.kind===3?'♜':cameo(p.c,level)+herald(level))+
   '</div><div class="vitals"><div class="cardName"><bdi>'+esc(name)+'</bdi>'+
   '<b dir="ltr"></b></div><div class="gauge"><i></i></div>'+
   '<div class="status"><bdi></bdi><span></span></div></div></div>';
  node.lastWidth=null;node.gauge=node.querySelector('.gauge i');node.value=node.querySelector('.cardName b');
  node.info=node.querySelector('.status bdi');node.effects=node.querySelector('.status span');
  node.title=w.mode==='tower'&&p.kind===5?Spire.get(p.beast).skill:p.kind>=4?name+' · +'+Wilds.get(p.beast).kp+' KP':[name,rankName(level),office(p.seat)].filter(Boolean).join(' · ')
 }
 const pct=Math.max(0,Math.min(100,hp*100/maxHP));
 updateText(node.value,hp+' / '+maxHP+(self?'':'  ·  '+Math.ceil(pct)+'%'));
 const width=pct.toFixed(2)+'%';
 if(node.gauge.style.width!==width&&node.lastWidth!==width)node.gauge.style.width=width;
 node.lastWidth=width;
 node.classList.toggle('critical',pct<25);
 updateText(node.info,self?classes[p.c][0]:Math.round(dist(me,p))+' m');
 const state=p.dead?kpText('Yenildi','Defeated','هُزم'):[p.shield?'⛨ '+Math.ceil(p.shield):'',statusText(p)].filter(Boolean).join(' · ');
 node.effects.classList.toggle('effect',!!state);
 updateText(node.effects,state||(w.mode==='tower'&&p.kind===5?Spire.get(p.beast).skill:p.kind>=4?'+'+Wilds.get(p.beast).kp+' KP':self?cost(wallet.wallet):office(p.seat)))
}
let chainTaught=false;
function castingBar(){
 const bar=$('casting'),a=attacks[uid];
 const duration=a&&contactDelay(me.c,a.k);
 const left=a?.windup&&!me.dead?duration-(time-a.t):0;
 bar.hidden=!(left>0);
 if(left>0){
  updateText(bar,classes[me.c][5][a.k]+'  ·  '+left.toFixed(1)+' s');
  bar.style.setProperty('--progress',100*(1-left/duration)+'%')
 }
}
function combatSetup(){
 const t=kpText;
 $('nav').insertAdjacentHTML('beforeend','<button id="keyGuide" aria-label="'+t('Yardım','Help','مساعدة')+'">?</button>');
 $('dock').insertAdjacentHTML('beforeend','<div id="casting" hidden></div>');
 document.body.insertAdjacentHTML('beforeend','<dialog id="guideBook"><button>×</button><h2>'+t('Savaş rehberi','Combat guide','دليل المعركة')+'</h2><p></p><div></div></dialog>');
 const d=$('guideBook');
 d.querySelector('button').onclick=()=>d.close();
 $('keyGuide').onclick=()=>{
  keys={};queue=[];if(phone)releasePad();notifyInput?.();
  d.querySelector('p').textContent=phone?t('Sol başparmakla yürü. Boş alanda sürükleyerek kamerayı çevir.','Move with the left stick. Drag open space to turn.','تحرك بالعصا اليسرى واسحب لتدوير الكاميرا.'):$('hint').textContent;
  d.querySelector('div').innerHTML=classes[me.c][5].map((n,i)=>'<div><b>'+(i+1)+'</b> '+esc(n)+'</div>').join('')+'<p>'+t('1, 2, 3 arasından iki farklı isabet al. 5 veya 7 ile bitir.','Land two different hits with 1–3. Finish with 5 or 7.','أصب بمهارتين مختلفتين من 1 إلى 3 ثم اختم بـ 5 أو 7.')+'</p>';
  if(w?.war?.open){
   setMarch(false);
   d.querySelector('p').append(' '+t('Haritada (G) bir noktayı işaretle, pusulayı izleyerek yürü. R ile yürüyüşü aç veya durdur. Enter ile yakın ya da parti sohbeti açılır.','Mark a spot on the map (G) and follow the compass on foot. R toggles walking. Enter opens nearby or party chat.','حدد نقطة على الخريطة واتبع البوصلة سيرًا على الأقدام.'))
  }
  d.showModal()
 };
 d.onkeydown=e=>e.stopPropagation();
 displayDialog.querySelector('footer').insertAdjacentHTML('beforebegin',
  '<details class="hudSample"><summary>'+t('Savaş ekranı önizlemesi','Combat preview','معاينة القتال')+'</summary>'+
  '<div><bdi>KnightOfTheNorthernWatch</bdi><b dir="ltr">94 / 1030</b></div>'+
  '<div><span>♜ '+t('Mavi','Blue','أزرق')+' <bdi>84%</bdi></span><span>♜ '+t('Kırmızı','Red','أحمر')+' <bdi>63%</bdi></span></div></details>');
 const tip=$('portrait');
 if(tip){
  try{tip.hidden=sessionStorage.getItem('ka.rotate')==='1'}catch{}
  tip.onclick=()=>{tip.hidden=true;try{sessionStorage.setItem('ka.rotate','1')}catch{}}
 }
}
