// One hand-drawn glyph per ability. Shared paths keep the two skill bars in sync.
const marks=[
['M5 3L12 5 24 21 20 24 6 12Z M15 25L25 15 M22 22L29 29 M5 15Q1 22 5 26','M29 24C3 32 -5 7 23 3C7 9 8 23 29 24Z M28 18L18 16 25 13','M16 2V20M11 4L16 23 21 4ZM3 17L11 23 6 27 15 25 20 29 20 25 30 20','M2 8L13 16 2 24M11 8L22 16 11 24M20 8L30 16 20 24','M3 18C-1 1 27 -3 26 14C24 24 6 20 13 11 M30 13C36 31 6 34 6 20 M11 28L16 24','M16 2L28 7Q28 24 16 30Q4 24 4 7Z M16 6V26 M8 10L24 10','M16 1L20 12 29 6 24 16 31 21 21 21 16 31 11 21 1 21 8 16 3 6 12 12Z M16 11V21'],
['M3 29L16 8 28 3 24 14Z M13 20L24 9','M3 3L14 9 16 16 9 14ZM29 3L19 8 10 20 13 23 25 14Z M20 19L28 28M5 28L11 22','M2 16Q16 -1 30 16Q16 33 2 16Z M16 10L19 16 16 22 13 16Z M27 2L6 30','M3 9H14L7 15H1 M5 22H14L8 27 M16 4L30 15 16 28 22 15Z','M15 2L18 11 15 28 12 11ZM5 5L9 13 7 24 3 12ZM26 5L28 13 24 24 22 12Z','M3 10Q12 13 20 7C30 1 33 14 21 12 M2 18Q9 21 18 17T30 18M7 24Q13 28 22 23','M20 2Q1 15 26 28Q8 33 4 15Q7 4 20 2Z M23 7L25 12 30 14 25 16 23 22 21 16 16 14 21 12Z'],
['M4 28L28 4M17 6L28 4 26 15 M4 19L4 28 13 28','M1 16H30L20 9M30 16L20 23 M9 5L16 16 9 27','M16 2Q10 12 7 18C2 33 30 33 25 18Z M12 20L20 26M20 20L12 26','M2 11L6 21 11 14 16 22 21 14 26 21 30 11M4 25H28M16 3Q7 15 16 15Q25 15 16 3Z','M11 2L3 20 10 17M3 20L2 13M20 4L11 25 18 21M11 25L10 18M30 7L21 29 28 25M21 29L20 22','M2 12H18C28 12 25 0 18 6 M5 17H24C32 17 31 8 27 9 M8 22H17C24 22 22 31 15 27','M16 30V3L10 10M16 3L22 10 M16 30L2 11 10 14 M2 11L3 20 M16 30L30 11 22 14 M30 11L29 20'],
['M17 2C25 13 11 11 24 18L27 12Q34 26 16 30Q0 27 6 13L11 17Z M15 20L12 26','M16 2V30M4 9L28 23M4 23L28 9M10 5L16 10 22 5M10 27L16 22 22 27','M21 1L6 18 15 17 11 31 27 11 17 13Z','M16 2L22 14 16 29 10 14ZM8 9L2 11 8 24 14 29M24 9L30 11 24 24 18 29','M3 19C-1 31 33 31 29 19M16 3Q25 13 21 20L16 23 10 19 9 11 14 14Z','M16 2L29 10 26 23 16 30 6 23 3 10Z M16 8L22 16 16 24 10 16Z','M30 2L22 24Q11 37 3 23Q0 14 12 10Z M14 16L18 20 14 26 8 23 8 18ZM4 8L14 3M24 27L30 17']
];
function sigil(c,k,col){
 return '<svg viewBox="0 0 32 32" aria-hidden="true" style="color:'+col+'"><path d="'+marks[c][k]+'" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"/></svg>'
}
function abilityColor(c,k){
 return k===5?'#ffe0a1':k===6?'#ffd074':c===3?['#ff9953','#99edff','#d7bfff','#83e4ff','#ff7946'][k]:['#ffa462','#dfadff','#92ffd4','#a7e6ff'][c]
}
function skillName(c,k){
 let note=k===5?'115 can · 1,65 sn %70 koruma':k===3?['48 hasar','Sıçra · 59 hasar','2,85 m · 1,6 sn sabitle · 38 + 3×15 zehir','3,45 m · 1,1 sn dondur · 1,5 sn yavaşlat · 61 hasar'][c]:damage[c][k]+' hasar'+(k===2?' · %48 yavaşlatır (10 sn ara)':'')+(size({c},k)?' · '+size({c},k).toLocaleString(kaLocale)+' m alan':'');
 return classes[c][5][k]+' · '+note+' · '+cooldownFor(c,k).toLocaleString(kaLocale)+' sn'
}
function chooseClass(i){
 selected=i;let [name,txt,hp,speed,color,skills]=classes[i];
 $('stance').textContent=['İki elle kavrama','Çapraz gard','Kiriş çekişi','Asa hâkimiyeti'][i];
 cancelDemo();
 document.documentElement.style.setProperty('--accent',color);
 $('choices').innerHTML=classes.map(([n,t,,,co],j)=>'<button aria-label="'+n+'" aria-pressed="'+(i===j)+'" class="'+(i===j?'on':'')+'">'+sigil(j,[0,1,0,0][j],j===i?'#ffda89':'#b3ab99')+'<span><strong>'+n+'</strong>'+t+'</span></button>').join('');
 Array.from($('choices').children).forEach((b,j)=>b.onclick=()=>chooseClass(j));
 $('heroName').textContent=name;$('heroText').textContent=['Büyük kılıç','Çift hançer','Uzun yay','Kristal asa'][i];
 $('info').innerHTML='<span>Can <b>'+hp+'</b></span><span>Hız <b>'+speed.toLocaleString(kaLocale)+'</b></span><span>Ulti <b>'+skills[6]+'</b></span>';
 $('previewSkills').innerHTML=skills.map((n,k)=>'<button title="'+skillName(i,k)+'" aria-label="'+n+'">'+skillArt(i,k)+'</button>').join('');
 Array.from($('previewSkills').children).forEach((b,k)=>b.onclick=()=>playDemo(k))
}
function skillBelt(){
 $('skills').innerHTML=classes[selected][5].map((n,k)=>'<button title="'+skillName(selected,k)+'" aria-label="'+n+'"><div class="medal">'+skillArt(selected,k)+'<span>'+(k+1)+'</span><i></i></div>'+n+'</button>').join('');
 Array.from($('skills').children).forEach((b,i)=>phone?bindAbility(b,i):b.onpointerdown=()=>enqueue(i))
}
let orbit=0,frozen=false,demo=null,combo=0,comboTime=-10,trauma=0,push=0;
function cancelDemo(){
 orbit=0;frozen=false;$('pauseDemo').hidden=true;demo=null;fx=[];delete attacks[0];ribbons.clear();poses.delete(0);
 $('scrub').hidden=true;$('previewCaption').textContent='1 – 7  ·  Bir yeteneği izle';
 for(let b of $('previewSkills').children)b.classList.remove('active')
}
function pauseDemo(){
 if(!demo)return;
 frozen=!frozen;$('pauseDemo').textContent=frozen?'Devam et · Boşluk':'Durdur · Boşluk'
}
$('pauseDemo').onclick=pauseDemo;
function playDemo(k,boost=false,silent=false){
 cancelDemo();
 let c=selected,a=-1.285,tgt=c>=2?[-1.59,0,.41]:[0,0,0];
 let e=demo={c,k,from:0,boost,skin:fitting.skin,x:0,z:0,tx:tgt[0],tz:tgt[2],yaw:a,t:time,n:1,mine:true,show:true,spots:[],rad:min(2.35,size({c},k)),hits:[]};
 if(k===3&&c<2){e.tx=-.86;e.tz=.26}
 if(k===5){e.tx=e.tz=0}
 if(!silent)try{audio??=new AudioContext();audio.resume();battleSound(e,false)}catch{}
 $('pauseDemo').hidden=false;$('pauseDemo').textContent='Durdur · Boşluk';
 attacks[0]=e;fx.push(e);$('scrub').hidden=false;
 $('awaken').hidden=k!==4&&k!==6;
 $('awaken').setAttribute('aria-pressed',String(boost));
 $('awaken').textContent=boost?'✦ '+awakened[c]:'✦ Zincirli';
 $('previewCaption').textContent=boost?classes[c][5][k]+' · '+bonusNotes[c]:skillName(c,k);
 $('previewSkills').children[k].classList.add('active')
}
function previewScene(){
 if(demo&&!frozen&&time-demo.t>spellLife(demo)+2.15)cancelDemo();
 let age=demo?max(0,time-demo.t):0,u=demo?smooth01(age/.24)*(1-smooth01((age-spellLife(demo))/.37)):0;
 if(demo)$('seek').value=Math.round(min(1,age/spellLife(demo))*1000);
 const selection=typeof rosterVisible!=='undefined'&&rosterVisible;
 let d=selection?max(4.05,5.35*H/W)+u*.85:max(3.63+.094*tierOf(fitting,2),7.34*H/W)+u*1.85;
 let adjust=u;
 let high=demo&&(demo.k===6||demo.k===4||demo.c===0&&demo.k===2||demo.c===3);
 if(high)d+=(selection?.72:1.25)*adjust;
 let offset=(selection?.169:.143)*W*d/H, focus=demo&&demo.c>=2?-.54*u:0;
 camera(focus-cos(orbit)*offset,(selection?.93:1.008)+(high?.54:.25)*adjust, sin(orbit)*offset,Math.PI+orbit,.018+u*.144,d);
 let slide=demo?.k===3&&demo.c<2?smooth01(age/contactDelay(demo.c,3))*u:0;
 let p={x:slide*(demo?.tx??0),z:slide*(demo?.tz??0),yaw:demo?demo.yaw:turn+sin(time*.53)*.096,c:selected,...fitting,id:0,run:false};
 knight(p,0,true);shadowCount=idx;if(!demo&&!selection)escort(p);
 if(demo)effects();
 atmosphere(true);finish()
}
function counter(){
 if(time-comboTime>1.62)combo=0;
 updateMarkup($('chain'),combo>1?combo+'<small>İSABET</small>':'');
 $('hurt').style.opacity=String(max(trauma,me.dead?0:max(0,.3-me.hp/classes[me.c][2])*1.48))
}

// Draw each enamel inset once, with the same linework as its corresponding skill.
const artCache=new Map();
function skillArt(c,k){
 const id=c*7+k;
 if(!artCache.has(id)){
  const cv=document.createElement('canvas');cv.width=cv.height=160;
  const g=cv.getContext('2d'),color=spellTints[c][k];
  let seed=17+id*79;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  let bg=g.createRadialGradient(95,54,0,80,80,107);
  bg.addColorStop(0,color+'d1');bg.addColorStop(.37,color+'64');bg.addColorStop(1,'#070714');
  g.fillStyle='#060812';g.fillRect(0,0,160,160);g.fillStyle=bg;g.fillRect(0,0,160,160);
  g.save();g.translate(80,80);g.globalCompositeOperation='lighter';
  for(let j=0;j<55;j++){
   g.rotate(rand()*TAU);
   const r=26+rand()*57;
   g.strokeStyle=color;g.lineWidth=rand()*3+.4;g.globalAlpha=rand()*.52;
   g.beginPath();g.moveTo(r,0);
   if(c===0)g.lineTo(r+23,-24);
   if(c===1)g.quadraticCurveTo(r+9,19,r-24,37);
   if(c===2)g.quadraticCurveTo(r*.62,-11,11,-28);
   if(c===3)g.lineTo(r-18,3);
   g.stroke();g.fillStyle='#fffae3';g.fillRect(r,0,rand()*4,rand()*4)
  }
  g.restore();g.scale(3.69,3.69);g.translate(5.68,5.68);
  const shape=new Path2D(marks[c][k]);g.lineCap=g.lineJoin='round';
  g.shadowBlur=14;g.shadowColor='#02030c';g.fillStyle='#04061694';g.fill(shape);
  for(let [width,tone] of [[3.8,'#050919'],[2.95,color],[1.56,'#fff5ce'],[.55,'white']]){
   g.lineWidth=width;g.strokeStyle=tone;g.stroke(shape);g.shadowBlur=0
  }
  artCache.set(id,cv.toDataURL())
 }
 return '<img alt="" draggable="false" src="'+artCache.get(id)+'">'
}
const bonusNotes=['+32 hasar ve 0,7 sn koruma','+24 hasar, canı %45 veya altında olana +78','Mesafeye göre +19–51 hasar','+24 hasar ve 65 can'];
function chainMeter(){
 const meter=$('sequence'),left=me.chainLeft;
 meter.hidden=!!me.dead;
 const active=me.primed;
 const note=active?awakened[me.c]+'   ·   5 veya 7 ile bitir':me.chain?'Farklı bir vuruş yap   ·   '+[1,2,3].filter(k=>!(me.chain&(1<<(k-1)))).join(' / '):'Zincir   ·   1, 2, 3 içinden iki farklı isabet';
 if(active)chainTaught=true;
 const tip=active?kpText('Bitir','Finish','اختم')+'  5 / 7':me.chain||!chainTaught?(phone||chainTaught?kpText('İki farklı isabet','Two different hits','ضربتان مختلفتان'):note):'';
 if(meter.textContent!==tip)meter.textContent=tip;
 meter.style.setProperty('--timer',100*left/chainWindow+'%');
 meter.classList.toggle('lit',active);
 Array.from($('skills').children).forEach((b,k)=>{
  b.classList.toggle('ready',active&&(k===4||k===6)&&!me.cd[k]);
  b.classList.toggle('linked',k<3&&!!(me.chain&(1<<k)))
 })
}
function seekDemo(age){
 if(!demo)return;
 if(!frozen)pauseDemo();
 // Reconstruct from the chosen point. No camera or ribbon history from the future.
 demo.t=time-age;demo.fired=true;demo.origin=null;fx=[demo];poses.delete(0);ribbons.clear()
}
$('seek').oninput=()=>{if(demo)seekDemo(Number($('seek').value)*spellLife(demo)/1000)};
$('contact').onclick=()=>{if(demo)seekDemo(contactDelay(demo.c,demo.k)+[.026,.063,.11,.018,.117,.21,.211][demo.k])};
$('again').onclick=()=>{if(demo)playDemo(demo.k,demo.boost)};
$('awaken').onclick=()=>{if(demo)playDemo(demo.k,!demo.boost)};

