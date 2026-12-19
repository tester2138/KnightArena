const battleWords={
 tr:'Savaş alanını seç|1v1 Arena|Arena|Kale Savaşları|Düello|Serbest savaş|Mavi|Kırmızı|Takımını seç|Düşman kapısını yık|Takım ödülü|Savaşa katıl|Rakip bekleniyor|Mavi Kapı|Kırmızı Kapı|Yeni savaş|Kazanan|Oyuncu|Muhafız|Çık|Karşılaşma|Kendi kalen|Bot',
 en:'Choose your battlefield|1v1 Arena|Arena|Castle Wars|Duel|Free for all|Blue|Red|Choose your side|Break the enemy gate|Team reward|Join battle|Waiting for an opponent|Blue Gate|Red Gate|Next battle|Winner|Player|Guardian|Exit|Match|Your stronghold|Bots',
 ar:'اختر ساحة القتال|مبارزة فردية|الحلبة|حروب القلاع|مبارزة|الكل ضد الكل|الأزرق|الأحمر|اختر فريقك|حطم بوابة العدو|مكافأة الفريق|انضم للقتال|بانتظار خصم|بوابة الأزرق|بوابة الأحمر|المعركة التالية|الفائز|لاعب|حارس|خروج|مباراة|قلعتك|روبوتات',
 zh:'选择战场|单挑竞技场|竞技场|城堡战争|决斗|自由混战|蓝队|红队|选择阵营|攻破敌方城门|团队奖励|加入战斗|等待对手|蓝方城门|红方城门|下一场|胜者|玩家|守卫|退出|对局|己方城堡|机器人',
 hi:'युद्धभूमि चुनें|1v1 अखाड़ा|अखाड़ा|किला युद्ध|द्वंद्व|मुक्त युद्ध|नीला|लाल|दल चुनें|शत्रु का द्वार तोड़ें|दल का इनाम|युद्ध में जाएँ|प्रतिद्वंद्वी की प्रतीक्षा|नीला द्वार|लाल द्वार|अगला युद्ध|विजेता|खिलाड़ी|रक्षक|बाहर|मुकाबला|अपना किला|बॉट',
 es:'Elige el campo de batalla|Arena 1v1|Arena|Guerra de castillos|Duelo|Todos contra todos|Azul|Rojo|Elige tu bando|Destruye la puerta enemiga|Premio de equipo|Combatir|Esperando rival|Puerta azul|Puerta roja|Próxima batalla|Victoria|Jugador|Guardián|Salir|Partida|Tu castillo|Bots',
 fr:'Choisir le champ de bataille|Arène 1v1|Arène|Guerre des châteaux|Duel|Chacun pour soi|Bleu|Rouge|Choisir son camp|Détruisez la porte adverse|Gain par allié|Combattre|En attente d’un rival|Porte bleue|Porte rouge|Prochain combat|Victoire|Joueur|Gardien|Quitter|Manche|Votre château|Bots',
 bn:'যুদ্ধক্ষেত্র বাছুন|১v১ এরিনা|এরিনা|দুর্গ যুদ্ধ|দ্বৈরথ|মুক্ত যুদ্ধ|নীল|লাল|দল বাছুন|শত্রুর ফটক ভাঙুন|দলীয় পুরস্কার|যোগ দিন|প্রতিপক্ষের অপেক্ষা|নীল ফটক|লাল ফটক|পরের যুদ্ধ|বিজয়ী|খেলোয়াড়|রক্ষী|প্রস্থান|ম্যাচ|নিজের দুর্গ|বট',
 pt:'Escolha o campo de batalha|Arena 1v1|Arena|Guerra de castelos|Duelo|Todos contra todos|Azul|Vermelho|Escolha seu lado|Destrua o portão inimigo|Prêmio da equipe|Lutar|Aguardando adversário|Portão azul|Portão vermelho|Próxima batalha|Vitória|Jogador|Guardião|Sair|Partida|Seu castelo|Bots',
 ru:'Выберите поле боя|Арена 1 на 1|Арена|Война замков|Дуэль|Все против всех|Синие|Красные|Выберите сторону|Разрушьте вражеские ворота|Награда команды|В бой|Ожидание соперника|Синие ворота|Красные ворота|Новый бой|Победа|Игрок|Страж|Выход|Матч|Ваша крепость|Боты',
 ur:'میدان چنیں|ایک بمقابلہ ایک|میدان|قلعوں کی جنگ|مقابلہ|آزاد جنگ|نیلا|سرخ|ٹیم چنیں|دشمن کا دروازہ توڑیں|ٹیم کا انعام|جنگ میں شامل ہوں|حریف کا انتظار|نیلا دروازہ|سرخ دروازہ|اگلی جنگ|فاتح|کھلاڑی|محافظ|باہر|میچ|اپنا قلعہ|بوٹس',
 id:'Pilih medan perang|Arena 1v1|Arena|Perang Benteng|Duel|Semua melawan semua|Biru|Merah|Pilih tim|Hancurkan gerbang lawan|Hadiah tim|Bertempur|Menunggu lawan|Gerbang biru|Gerbang merah|Pertempuran baru|Pemenang|Pemain|Penjaga|Keluar|Laga|Bentengmu|Bot'
};
const words=(battleWords[kaLocale]||battleWords.en).split('|');
let battlefield='arena',allegiance=0,scouting=false,trialCommand;
const teamInk=t=>t===1?'#73ccff':'#ff8276';
const fighterName=q=>q.kind===3?words[q.team===1?13:14]:q.kind===2?kaText(q.name):q.name;
function chooseBattle(name){
 const menu=$('menu'),main=menu.querySelector('main'),panel=document.createElement('section');
 panel.id='campaign';menu.classList.add('campaign');main.prepend(panel);main.inert=false;
 const icons=[marks[1][1],'M2 9L16 4 30 9V21L16 28 2 21ZM2 9L16 15 30 9M16 15V28M8 12V24M24 12V24','M3 29V12H8V16H12V5L20 5V16H24V12H29V29H20V24A4 4 0 0 0 12 24V29ZM16 5V1H23L20 3 23 5H16'];
 const glyph=path=>'<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" d="'+path+'"/></svg>';
 panel.innerHTML='<div class="summons"><small></small><h2>'+words[0]+'</h2></div>'+
 ['duel','arena','siege'].map((m,i)=>'<button type="button" class="fieldChoice" data-field="'+m+'">'+glyph(icons[i])+'<span><strong>'+words[i+1]+'</strong><em>'+[words[4]+' · PvP / PvE',words[5]+' · 12 '+words[22],words[9]+' · 10 + 10 '+words[22]][i]+'</em></span><b>◆</b></button>').join('')+
 '<div id="sidePick"><small>'+words[8]+'</small><div class="pacts">'+[1,-1].map((t,i)=>'<button type="button" data-team="'+t+'" style="--ink:'+teamInk(t)+'">'+glyph(i?'M16 2L28 8 23 21 16 30 9 21 4 8ZM7 9L16 19 25 9M16 4V28':'M16 2L28 8 23 21 16 30 9 21 4 8ZM9 17L16 7 23 17 16 23Z')+words[6+i]+'</button>').join('')+'</div><p>'+words[10]+'　<b>+500 NP</b></p></div>'+
 '<div id="duelist"><select id="rival" aria-label="'+words[4]+'"><option value="-1">PvP · '+words[17]+'</option>'+guardians.map(([n],i)=>'<option value="'+i+'">'+words[18]+'　'+(i+1)+' / 5　·　'+n+'</option>').join('')+'</select></div>'+
 '<button type="button" id="march">'+words[11]+'</button><button type="button" id="logout">'+words[19]+'</button>';
 panel.querySelector('small').textContent=name+'   /   KnightArena';
 const paint=()=>{
  scouting=battlefield==='siege';menu.classList.toggle('scout',scouting);
  $('sidePick').hidden=!scouting;$('duelist').hidden=battlefield!=='duel';
  $('march').disabled=scouting&&!allegiance;
  for(const b of panel.querySelectorAll('[data-field]'))b.setAttribute('aria-pressed',b.dataset.field===battlefield);
  for(const b of panel.querySelectorAll('[data-team]'))b.setAttribute('aria-pressed',+b.dataset.team===allegiance);
  if(scouting)prepareValley()
 };
 for(const b of panel.querySelectorAll('[data-field]'))b.onclick=()=>{battlefield=b.dataset.field;paint()};
 for(const b of panel.querySelectorAll('[data-team]'))b.onclick=()=>{allegiance=+b.dataset.team;paint()};
 $('logout').onclick=()=>location.reload();
 battlefield='siege';allegiance=0;paint();main.scrollTop=0;
 return new Promise(resolve=>{
  $('march').onclick=()=>{
   const stage=+$('rival').value;
   if(battlefield==='duel'&&stage>=0)battlefield='trial';
   scouting=false;main.inert=true;menu.classList.remove('campaign','scout');panel.remove();
   resolve({mode:battlefield,team:allegiance,stage})
  }
 })
}
function syncTrial(first=false){
 const t=w.trial;if(!t)return;
 const old=duel;
 duel={...t,g:find(t.id)};
 if(first||!old||old.id!==t.id){
  clearFight();follow(t.id);pitch=.34;zoom=7.58;chapter=t.index;
  $('hud').classList.add('duelling');$('duelUI').hidden=false;
  $('duelUI').style.setProperty('--fire',houses[t.index+1][1]);
  $('gateName').textContent=(t.index+1)+' / 5　·　'+houses[t.index+1][0];
  $('returnArena').textContent=words[19];
  return
 }
 if(t.cast&&!old.cast){attacks[t.id]={t:time,k:5,yaw:duel.g.yaw};tone(172,.43,.075,'triangle',295)}
 if(old.cast&&!t.cast&&t.burst){
  attacks[t.id]={t:time-contactDelay(duel.g.c,6),k:6,yaw:duel.g.yaw};
  if(t.burst.dmg){trauma=.75;shaking=.21}
  tone(145,.35,.1,'triangle',32)
 }
 if(t.cast&&t.cast.left<=.28&&old.cast?.left>.28)tone(795,.135,.055,'sine',1105);
 if(!t.cast&&old.cast&&t.burst?.perfect)tone(525,.67,.09,'triangle',1046);
 if(t.result&&!old.result){
  if(t.result==='won'){journal=earnSeal(journal,t.index,t.elapsed,t.perfect);storeBook()}
  showReport()
 }
}
const gateNumbers=new Intl.NumberFormat(kaLocale);
function battleHud(){
 const el=$('front');
 if(w.mode==='duel'){
  el.hidden=w.players.length===2;updateText(el,words[12]);return
 }
 if(!w.war)return;
 const war=w.war;
 if(!el.forts){
  el.innerHTML='<div class="forts"><span><i><b></b></i></span><span><i><b></b></i></span></div><strong></strong>';
  el.forts=[...el.querySelectorAll('span')];
  for(const node of el.forts)node.prepend(document.createTextNode(''));
  el.statusLine=el.querySelector('strong')
 }
 const counts=[0,0];let gate;
 for(const q of w.players){
  if(q.kind!==3){counts[q.team===me.team?0:1]++;continue}
  if(q.team!==me.team)gate=q;
  const node=el.forts[q.team===1?0:1];
  if(node.health===q.hp)continue;
  node.health=q.hp;node.style.setProperty('--ink',teamInk(q.team));
  node.firstChild.data=fighterName(q)+'　'+gateNumbers.format(q.hp);
  node.querySelector('b').style.width=100*q.hp/q.maxHP+'%'
 }
 const result=words[16]+' · '+words[war.winner===1?6:7]+(me.wonRound===war.round?'　+500 NP':'')+'　·　'+words[15]+' '+Math.ceil(war.remaining);
 const status=words[me.team===1?6:7]+'　'+counts.join(' ⚔ ')+'　·　'+(protectedKeep(me)?words[21]:fighterName(gate)+' '+Math.round(dist(me,gate))+' m');
 el.hidden=false;
 const burning=!me.dead&&!me.air&&inLava(me.x,me.z);
 el.statusLine.style.color=burning?'#ff9855':'';
 updateText(el.statusLine,war.winner?result:burning?'🔥  −20% / s':status)
}
let radarLanes,radarScale;
function warRadar(x,y,r){
 ctx.save();ctx.translate(x,y);
 const scale=r/146;
 ctx.fillStyle='#091725e6';ctx.strokeStyle='#e3bd7d';
 ctx.fillRect(-r*.61,-r*1.04,r*1.22,r*2.08);ctx.strokeRect(-r*.61,-r*1.04,r*1.22,r*2.08);
 ctx.fillStyle='#ef5119';ctx.fillRect(-82*scale,-7*scale,164*scale,14*scale);
 ctx.fillStyle='#e9c689';for(const x of [-32,0,32])ctx.fillRect((x-(x?4:7))*scale,-11*scale,(x?8:14)*scale,22*scale);
 ctx.strokeStyle='#bcb0a362';ctx.lineWidth=1.3;
 if(radarScale!==scale){
  radarScale=scale;
  radarLanes=[-1,0,1].map(lane=>{
   const path=new Path2D();
   for(let z=-122;z<=122;z+=4)path.lineTo(lane*laneAt(z)*scale,z*scale);
   return path
  })
 }
 for(const path of radarLanes)ctx.stroke(path)
 for(const q of w.players){
  if(q.dead||q===me)continue;
  ctx.fillStyle=teamInk(q.team);
  if(q.kind===3){ctx.fillRect(-r*.23,q.z*scale-2,r*.46,4);continue}
  ctx.beginPath();ctx.arc(q.x*scale,q.z*scale,q.id===target?3:1.65,0,TAU);ctx.fill()
 }
 ctx.translate(me.x*scale,me.z*scale);ctx.rotate(-yaw);
 ctx.fillStyle='#fff';ctx.strokeStyle='#0c1219';ctx.beginPath();ctx.moveTo(0,7);ctx.lineTo(-4,-4);ctx.lineTo(4,-4);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()
}

function showSiegeResult(r){
 const copy=({
 tr:'Zafer|Yenilgi|NP kaydediliyor…|Kaydedildi|Lobi',en:'Victory|Defeat|Saving NP…|Saved|Lobby',
 ar:'النصر|الهزيمة|جارٍ الحفظ…|تم الحفظ|الردهة',fr:'Victoire|Défaite|Sauvegarde…|Enregistré|Salon',
 es:'Victoria|Derrota|Guardando…|Guardado|Sala',pt:'Vitória|Derrota|Salvando…|Salvo|Sala',
 zh:'胜利|战败|保存中…|已保存|大厅',ru:'Победа|Поражение|Сохранение…|Сохранено|Лобби',
 hi:'जीत|हार|सहेजा जा रहा है…|सहेजा गया|लॉबी',bn:'জয়|পরাজয়|সংরক্ষণ হচ্ছে…|সংরক্ষিত|লবি',
 ur:'فتح|شکست|محفوظ ہو رہا ہے…|محفوظ ہوگیا|لابی',id:'Menang|Kalah|Menyimpan…|Tersimpan|Lobi'
 })[kaLocale].split('|');
 const pane=document.createElement('section');
 pane.id='warEnd';pane.setAttribute('role','status');
 pane.style.setProperty('--side',teamInk(r.winner));
 pane.innerHTML='<article><small>'+words[3]+'　 /　 '+r.round+'</small><h2>'+copy[r.team===r.winner?0:1]+'</h2><strong>'+words[16]+' · '+words[r.winner===1?6:7]+'</strong><p>'+words[10]+'　<b>+'+r.bonus+' NP</b></p><div>'+copy[2]+'</div><footer></footer></article>';
 document.body.append(pane);
 summary=true;panel='';keys={};queue=[];drag=false;
 for(const id of ['hud','panel','forge'])$(id).hidden=true;
 if(phone)releasePad();
 tone(r.bonus?330:165,1.6,.08,'triangle',r.bonus?660:82);
 return {
  confirm(np){
   pane.querySelector('div').textContent=copy[3]+' · '+np+' NP';
   return new Promise(resolve=>{
    const end=Date.now()+7000;
    const tick=()=>{
     const left=Math.ceil((end-Date.now())/1000);
     if(!pane.isConnected)return;
     if(left<=0){pane.remove();resolve();return}
     pane.querySelector('footer').textContent=copy[4]+'　·　'+left;
     setTimeout(tick,250)
    };tick()
   })
  },
  cancel(){pane.remove()}
 }
}
