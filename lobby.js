const battleWords={
 tr:'Savaş alanını seç|1v1 Arena|Arena|Kale Savaşları|Düello|Serbest savaş|Mavi|Kırmızı|Takımını seç|Düşman kapısını yık|Takım ödülü|Savaşa katıl|Rakip bekleniyor|Mavi Kapı|Kırmızı Kapı|Yeni savaş|Kazanan|Oyuncu|Muhafız|Çık|Karşılaşma|Kendi kalen',
 en:'Choose your battlefield|1v1 Arena|Arena|Castle Wars|Duel|Free for all|Blue|Red|Choose your side|Break the enemy gate|Team reward|Join battle|Waiting for an opponent|Blue Gate|Red Gate|Next battle|Winner|Player|Guardian|Exit|Match|Your stronghold',
 ar:'اختر ساحة القتال|مبارزة فردية|الحلبة|حروب القلاع|مبارزة|الكل ضد الكل|الأزرق|الأحمر|اختر فريقك|حطم بوابة العدو|مكافأة الفريق|انضم للقتال|بانتظار خصم|بوابة الأزرق|بوابة الأحمر|المعركة التالية|الفائز|لاعب|حارس|خروج|مباراة|قلعتك',
 zh:'选择战场|单挑竞技场|竞技场|城堡战争|决斗|自由混战|蓝队|红队|选择阵营|攻破敌方城门|团队奖励|加入战斗|等待对手|蓝方城门|红方城门|下一场|胜者|玩家|守卫|退出|对局|己方城堡',
 hi:'युद्धभूमि चुनें|1v1 अखाड़ा|अखाड़ा|किला युद्ध|द्वंद्व|मुक्त युद्ध|नीला|लाल|दल चुनें|शत्रु का द्वार तोड़ें|दल का इनाम|युद्ध में जाएँ|प्रतिद्वंद्वी की प्रतीक्षा|नीला द्वार|लाल द्वार|अगला युद्ध|विजेता|खिलाड़ी|रक्षक|बाहर|मुकाबला|अपना किला',
 es:'Elige el campo de batalla|Arena 1v1|Arena|Guerra de castillos|Duelo|Todos contra todos|Azul|Rojo|Elige tu bando|Destruye la puerta enemiga|Premio de equipo|Combatir|Esperando rival|Puerta azul|Puerta roja|Próxima batalla|Victoria|Jugador|Guardián|Salir|Partida|Tu castillo',
 fr:'Choisir le champ de bataille|Arène 1v1|Arène|Guerre des châteaux|Duel|Chacun pour soi|Bleu|Rouge|Choisir son camp|Détruisez la porte adverse|Gain par allié|Combattre|En attente d’un rival|Porte bleue|Porte rouge|Prochain combat|Victoire|Joueur|Gardien|Quitter|Manche|Votre château',
 bn:'যুদ্ধক্ষেত্র বাছুন|১v১ এরিনা|এরিনা|দুর্গ যুদ্ধ|দ্বৈরথ|মুক্ত যুদ্ধ|নীল|লাল|দল বাছুন|শত্রুর ফটক ভাঙুন|দলীয় পুরস্কার|যোগ দিন|প্রতিপক্ষের অপেক্ষা|নীল ফটক|লাল ফটক|পরের যুদ্ধ|বিজয়ী|খেলোয়াড়|রক্ষী|প্রস্থান|ম্যাচ|নিজের দুর্গ',
 pt:'Escolha o campo de batalha|Arena 1v1|Arena|Guerra de castelos|Duelo|Todos contra todos|Azul|Vermelho|Escolha seu lado|Destrua o portão inimigo|Prêmio da equipe|Lutar|Aguardando adversário|Portão azul|Portão vermelho|Próxima batalha|Vitória|Jogador|Guardião|Sair|Partida|Seu castelo',
 ru:'Выберите поле боя|Арена 1 на 1|Арена|Война замков|Дуэль|Все против всех|Синие|Красные|Выберите сторону|Разрушьте вражеские ворота|Награда команды|В бой|Ожидание соперника|Синие ворота|Красные ворота|Новый бой|Победа|Игрок|Страж|Выход|Матч|Ваша крепость',
 ur:'میدان چنیں|ایک بمقابلہ ایک|میدان|قلعوں کی جنگ|مقابلہ|آزاد جنگ|نیلا|سرخ|ٹیم چنیں|دشمن کا دروازہ توڑیں|ٹیم کا انعام|جنگ میں شامل ہوں|حریف کا انتظار|نیلا دروازہ|سرخ دروازہ|اگلی جنگ|فاتح|کھلاڑی|محافظ|باہر|میچ|اپنا قلعہ',
 id:'Pilih medan perang|Arena 1v1|Arena|Perang Benteng|Duel|Semua melawan semua|Biru|Merah|Pilih tim|Hancurkan gerbang lawan|Hadiah tim|Bertempur|Menunggu lawan|Gerbang biru|Gerbang merah|Pertempuran baru|Pemenang|Pemain|Penjaga|Keluar|Laga|Bentengmu'
};
const words=(battleWords[kaLocale]||battleWords.en).split('|');
let battlefield='arena',allegiance=0,scouting=false;
const teamInk=t=>t===1?'#73ccff':'#ff8276';
const fighterName=q=>q.kind===3?words[q.team===1?13:14]:q.kind===2?kaText(q.name):q.name;
function syncTrial(first=false){
 const t=w.trial;if(!t)return;
 const old=duel;
 duel={...t,g:find(t.id)};
 if(first||!old||old.id!==t.id){
  clearFight();follow(t.id);pitch=.34;zoom=7.58;chapter=t.index;
  $('hud').classList.add('duelling');$('duelUI').hidden=false;
  $('duelUI').style.setProperty('--fire',houses[t.index+1][1]);
  $('gateName').textContent=(t.index+1)+' / 5　·　'+houses[t.index+1][0];
  $('returnArena').textContent=townCopy[3];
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
const clashText=({
 tr:'2 raund kazan|6 ile darbeyi savuştur|Kusursuz savunma|Çember daralıyor',
 en:'First to 2 wins|Parry with 6|Perfect guard|Circle closing',
 es:'Gana dos rondas|Bloquea con 6|Defensa perfecta|El círculo se cierra',
 fr:'Deux manches gagnantes|Parade avec 6|Parade parfaite|Le cercle rétrécit',
 pt:'Vença duas rodadas|Defenda com 6|Defesa perfeita|Círculo fechando',
 ru:'До двух побед|Блок на 6|Идеальный блок|Круг сужается',
 zh:'三局两胜|按6格挡|完美格挡|战圈缩小',
 ar:'الفوز بجولتين|صد بالزر 6|صد مثالي|الدائرة تضيق',
 hi:'दो दौर जीतें|6 से रोकें|सटीक बचाव|घेरा सिमट रहा है',
 bn:'দুই রাউন্ড জিতুন|৬ দিয়ে ঠেকান|নিখুঁত রক্ষা|বৃত্ত ছোট হচ্ছে',
 ur:'دو راؤنڈ جیتیں|۶ سے روکیں|بہترین دفاع|دائرہ سکڑ رہا ہے',
 id:'Menangkan dua ronde|Tangkis dengan 6|Tangkisan sempurna|Lingkaran mengecil'
})[kaLocale].split('|');
function duelScore(el){
 const m=w.contest,other=w.players.find(q=>q!==me);
 el.hidden=false;
 if(!m||!other&&!m.champion){lastMarkup.delete(el);updateText(el,'⚔　'+words[12]+'　·　'+clashText[0]);return}
 const left=Math.ceil(m.start-w.time);
 const own=me.kills,away=other?.kills??m.score?.find(([id])=>id!==uid)?.[1]??0;
 const title=m.champion?'♛　'+words[16]+'　·　'+m.champion:m.point?'⚔　'+find(m.point)?.name:left>0?String(left):m.radius<17?clashText[3]:words[20]+' '+m.round;
 const score=n=>n===2?'◆ ◆':n===1?'◆ ◇':'◇ ◇';
 updateMarkup(el,'<div class="duelScore"><b>'+score(own)+'</b><strong>'+esc(title)+'</strong><b>'+score(away)+'</b></div>');
}
const siegeCopy=({
 tr:'Köprüde 6 sn kal. Her köprü düşman kapısına +%12 hasar verir.|Taç Avı|Taçlı lideri yen ve 5 ⚔ kazan.',
 en:'Hold a bridge for 6s. Each adds 12% gate damage.|Crown Hunt|Defeat the crowned leader for 5 ⚔.',
 fr:'Tiens le pont 6 s. +12 % de dégâts aux portes par pont.|Chasse royale|Bats le porteur de couronne pour 5 ⚔.',
 es:'Domina el puente 6 s. +12 % de daño a puertas por puente.|Caza real|Derrota al líder por 5 ⚔.',
 pt:'Domine a ponte por 6 s. +12% de dano ao portão por ponte.|Caçada real|Vença o líder por 5 ⚔.',
 ru:'Удерживай мост 6 с. Каждый мост даёт +12% урона воротам.|Охота за короной|Победи лидера за 5 ⚔.',
 zh:'占领桥梁6秒。每座桥对城门伤害增加12%。|王冠猎杀|击败戴王冠的首领获得5 ⚔。',
 ar:'سيطر على الجسر 6 ثوان. يزيد كل جسر ضرر البوابة 12٪.|صيد التاج|اهزم حامل التاج لتحصل على 5 ⚔.',
 id:'Kuasai jembatan 6 dtk. +12% kerusakan gerbang per jembatan.|Buru Mahkota|Kalahkan pemimpin untuk 5 ⚔.',
 hi:'पुल को 6 सेकंड पकड़ें। प्रति पुल फाटक को 12% अधिक क्षति।|ताज का शिकार|नेता को हराकर 5 ⚔ पाएँ।',
 bn:'৬ সেকেন্ড সেতু দখল করুন। প্রতি সেতুতে ফটকে আরও ১২% ক্ষতি।|মুকুট শিকার|নেতাকে হারিয়ে ৫ ⚔ পান।',
 ur:'پل پر ۶ سیکنڈ رکیں۔ ہر پل سے دروازے کو ۱۲٪ زیادہ نقصان۔|تاج کا شکار|سردار کو ہرا کر 5 ⚔ پائیں۔'
})[kaLocale].split('|');
const bridgeInk=t=>t?teamInk(t):'#ffe6ac';
function bridgeStrip(points){
 const percent=t=>12*points.filter(p=>p.owner===t).length;
 return '<div class="bridgeStrip"><em>+'+percent(1)+'%</em>'+points.map((p,i)=>{
  const filling=Math.sign(p.meter||0);
  return '<span style="--ink:'+bridgeInk(p.owner)+';--fill:'+bridgeInk(filling)+';--pct:'+Math.floor(Math.abs(p.meter||0)*100/6)+'%">'+(p.clash?'⚔':['Ⅰ','Ⅱ','Ⅲ'][i])+'</span>'
 }).join('')+'<em>+'+percent(-1)+'%</em></div>'
}
function battleHud(){
 const el=$('front');
 if(w.mode==='duel'){
  el.forts=null;
  duelScore(el);return
 }
 if(!w.war)return;
 lastMarkup.delete(el);
 const war=w.war;
 if(!el.forts||!el.forts[0].isConnected){
  el.innerHTML='<div class="forts"><span><i><b></b></i></span><span><i><b></b></i></span></div><div class="holds"></div><strong></strong>';
  el.forts=[...el.querySelectorAll('span')];
  for(const node of el.forts)node.prepend(document.createTextNode(''));
  el.holds=el.querySelector('.holds');
  el.statusLine=el.querySelector('strong')
 }
 if(w.contest)updateMarkup(el.holds,bridgeStrip(w.contest));
 const counts=[0,0];let gate;
 for(const q of w.players){
  if(q.kind!==3){counts[q.team===me.team?0:1]++;continue}
  if(q.team!==me.team)gate=q;
  const node=el.forts[q.team===1?0:1];
  if(node.health===q.hp)continue;
  if(node.health>q.hp&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
   node.querySelector('b').animate?.([{filter:'brightness(2.5)'},{filter:'brightness(1)'}],380);
  node.health=q.hp;node.style.setProperty('--ink',teamInk(q.team));
  node.firstChild.data=(q.team===1?'♜ ':'⚑ ')+'\u2068'+words[q.team===1?6:7]+'\u2069 \u2066'+Math.ceil(q.hp*100/q.maxHP)+'%\u2069';
  node.title=fighterName(q)+' · '+gateNumbers.format(q.hp);
  node.querySelector('b').style.width=100*q.hp/q.maxHP+'%'
 }
 const result=words[16]+' · '+words[war.winner===1?6:7]+'　·　'+words[15]+' '+Math.ceil(war.remaining);
 const status=words[me.team===1?6:7]+'　'+counts.join(' ⚔ ')+'　·　'+(protectedKeep(me)?words[21]:fighterName(gate)+' '+Math.round(dist(me,gate))+' m');
 el.hidden=false;
 const burning=!me.dead&&!me.air&&inLava(me.x,me.z);
 el.statusLine.classList.toggle('danger',!!burning||!!war.winner);el.statusLine.style.color=burning?'#ff9855':'';
 el.title=status;updateText(el.statusLine,war.winner?result:burning?'🔥  −20% / s':counts.join(' ⚔ '))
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
 for(const p of w.contest||[]){
  ctx.fillStyle=bridgeInk(p.owner);ctx.strokeStyle='#111';ctx.lineWidth=1;
  ctx.beginPath();ctx.arc(p.x*scale,0,3.6,0,TAU);ctx.fill();ctx.stroke()
 }
 ctx.translate(me.x*scale,me.z*scale);ctx.rotate(-yaw);
 ctx.fillStyle='#fff';ctx.strokeStyle='#0c1219';ctx.beginPath();ctx.moveTo(0,7);ctx.lineTo(-4,-4);ctx.lineTo(4,-4);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()
}

function showSiegeResult(r){
 const copy=({
 tr:'Zafer|Yenilgi|KP kaydediliyor…|Kaydedildi|Lobi',en:'Victory|Defeat|Saving KP…|Saved|Lobby',
 ar:'النصر|الهزيمة|جارٍ الحفظ…|تم الحفظ|الردهة',fr:'Victoire|Défaite|Sauvegarde…|Enregistré|Salon',
 es:'Victoria|Derrota|Guardando…|Guardado|Sala',pt:'Vitória|Derrota|Salvando…|Salvo|Sala',
 zh:'胜利|战败|保存中…|已保存|大厅',ru:'Победа|Поражение|Сохранение…|Сохранено|Лобби',
 hi:'जीत|हार|सहेजा जा रहा है…|सहेजा गया|लॉबी',bn:'জয়|পরাজয়|সংরক্ষণ হচ্ছে…|সংরক্ষিত|লবি',
 ur:'فتح|شکست|محفوظ ہو رہا ہے…|محفوظ ہوگیا|لابی',id:'Menang|Kalah|Menyimpan…|Tersimpan|Lobi'
 })[kaLocale].split('|');
 const pane=document.createElement('section');
 pane.id='warEnd';pane.setAttribute('role','status');
 pane.style.setProperty('--side',teamInk(r.winner));
 pane.innerHTML='<article><small>'+words[3]+'　 /　 '+r.round+'</small><h2>'+copy[r.team===r.winner?0:1]+'</h2><strong>'+words[16]+' · '+words[r.winner===1?6:7]+'</strong><p>'+rankName(wallet.level)+' · '+wallet.level+'</p><div>'+copy[2]+'</div><footer></footer></article>';
 document.body.append(pane);
 const stats=document.createElement('p');
 stats.textContent=r.kills+' '+kpText('son vuruş',r.kills===1?'kill':'kills','قتل')+' · '+(r.assists||0)+' '+kpText('asist',r.assists===1?'assist':'assists','مساعدة')+' · '+r.deaths+' '+kpText('ölüm',r.deaths===1?'death':'deaths','وفاة');
 pane.querySelector('footer').before(stats);
 const roster=document.createElement('nav');
 for(const {tag,name} of r.recent||[]){
  const card=document.createElement('button');card.textContent=name;card.dir='auto';
  card.onclick=()=>{returnCard=tag;returnParty=false;for(const b of pane.querySelectorAll('button'))b.setAttribute('aria-pressed',b===card)};
  roster.append(card)
 }
 if(roster.childElementCount)pane.querySelector('article').append(roster);
 if(society.party){
  const again=document.createElement('button');again.textContent=kpText('Aynı partiyle tekrar gir','Play again with party','العب مجدداً مع الفريق');
  again.onclick=()=>{returnParty=r.team;returnCard='';for(const b of pane.querySelectorAll('button'))b.setAttribute('aria-pressed',b===again)};pane.querySelector('article').append(again)
 }
 summary=true;panel='';keys={};queue=[];drag=false;
 for(const id of ['hud','panel','forge'])$(id).hidden=true;
 if(phone)releasePad();
 tone(r.team===r.winner?330:165,1.6,.08,'triangle',r.team===r.winner?660:82);
 return {
  confirm(np){
   pane.querySelector('div').textContent=copy[3]+' · '+np+' KP';
   return new Promise(resolve=>{
    const end=Date.now()+7000;
    const tick=()=>{
     const left=Math.ceil((end-Date.now())/1000);
     if(!pane.isConnected)return;
     if(left<=0){pane.remove();resolve();return}
     pane.querySelector('footer').textContent=townCopy[3]+'　·　'+left;
     setTimeout(tick,250)
    };tick()
   })
  },
  cancel(){pane.remove()}
 }
}
