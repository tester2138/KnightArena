const townCopy=kaRow({
 tr:'Gündoğumu|ŞEHRE GİR|Şehri keşfet ve savaşa katılmak için bir kapıya yürü.|Şehre dön|Şehir sohbeti|Mesaj yaz…|Gönder|Şehirde kal|Geçiş yapılıyor…|Biraz yavaşla|Kapıya tekrar yaklaş|Yürü|Zıpla|Sohbet|Kamerayı çevir',
 en:'Dawnwatch|ENTER CITY|Explore the city and walk to a gate to join a battle.|Return to city|City chat|Write a message…|Send|Stay in town|Travelling…|Slow down a moment|Approach the gate again|Walk|Jump|Chat|Rotate camera',
 es:'Alborada|ENTRAR|Explora la ciudad y camina a una puerta para luchar.|Volver a la ciudad|Chat local|Escribe un mensaje…|Enviar|Quedarme|Viajando…|Espera un momento|Vuelve a la puerta|Andar|Saltar|Chat|Girar cámara',
 fr:'Aurore|ENTRER EN VILLE|Explore la ville et approche une porte pour combattre.|Retour en ville|Discussion|Écris un message…|Envoyer|Rester ici|Voyage…|Patiente un instant|Retourne à la porte|Marcher|Sauter|Discussion|Caméra',
 pt:'Alvorada|ENTRAR NA CIDADE|Explore a cidade e vá até um portão para lutar.|Voltar à cidade|Chat da cidade|Escreva uma mensagem…|Enviar|Ficar aqui|Viajando…|Espere um pouco|Volte ao portão|Andar|Pular|Chat|Girar câmera',
 ru:'Рассвет|ВОЙТИ В ГОРОД|Исследуй город и подойди к воротам для боя.|В город|Чат города|Напиши сообщение…|Отправить|Остаться|Переход…|Подожди немного|Подойди к воротам|Идти|Прыжок|Чат|Камера',
 ar:'الفجر|دخول المدينة|استكشف المدينة واقترب من بوابة للقتال.|العودة إلى المدينة|دردشة المدينة|اكتب رسالة…|إرسال|البقاء|انتقال…|تمهل قليلاً|اقترب من البوابة|المشي|القفز|دردشة|الكاميرا',
 zh:'黎明城|进城|探索城市，走近城门加入战斗。|返回城市|城市聊天|输入消息…|发送|留在城里|前往中…|请稍候|请重新靠近城门|步行|跳跃|聊天|转动视角',
 hi:'प्रभात|शहर में जाएँ|शहर घूमें और युद्ध के लिए किसी द्वार तक जाएँ।|शहर लौटें|शहर की चैट|संदेश लिखें…|भेजें|यहीं रहें|यात्रा…|थोड़ा रुकें|द्वार के पास जाएँ|चलें|कूदें|चैट|कैमरा',
 bn:'ভোর|শহরে প্রবেশ|শহর ঘুরুন এবং লড়াইয়ের জন্য ফটকে যান।|শহরে ফিরুন|শহরের চ্যাট|বার্তা লিখুন…|পাঠান|এখানে থাকুন|যাত্রা…|একটু অপেক্ষা করুন|ফটকে ফিরে যান|হাঁটুন|লাফান|চ্যাট|ক্যামেরা',
 ur:'سحر|شہر میں داخل ہوں|شہر گھومیں اور جنگ کے لیے دروازے پر جائیں۔|شہر واپسی|شہر کی چیٹ|پیغام لکھیں…|بھیجیں|یہیں رہیں|سفر…|کچھ دیر رکیں|دروازے کے قریب جائیں|چلیں|چھلانگ|چیٹ|کیمرہ',
 id:'Fajar|MASUK KOTA|Jelajahi kota dan dekati gerbang untuk bertarung.|Kembali ke kota|Obrolan kota|Tulis pesan…|Kirim|Tetap di kota|Berpindah…|Tunggu sebentar|Dekati gerbang lagi|Jalan|Lompat|Obrolan|Putar kamera'
},{1:kaUI.tour,2:kaUI.tour+' · '+kaUI.join,3:kaUI.city,4:kaUI.chat,5:kaUI.chat+'…',
 6:kaUI.send,7:kaUI.stay,8:kaUI.loading+'…',11:kaUI.walk,12:kaUI.jump,13:kaUI.chat,14:kaUI.rotate});
const tourName=({tr:'Şehri keşfet',en:'Explore the city',de:'Stadt erkunden',ar:'استكشف المدينة',zh:'探索城市',hi:'शहर देखें',es:'Explorar la ciudad',fr:'Explorer la ville',bn:'শহর দেখুন',pt:'Explorar a cidade',ru:'Осмотреть город',ur:'شہر دیکھیں',id:'Jelajahi kota'})[kaLocale]||kaUI.tour;
let touring=false;
function startTour(){
 cancelDemo();touring=true;
 game=world('city');w=game.w;me=game.add(tourName,selected);uid=me.id;
 game.spawn(me);yaw=me.yaw;resetRoom();prepareTown();
 $('menu').hidden=true;$('hud').classList.add('touring');
 $('identity').textContent=tourName;$('exit').textContent=kaText('Giriş yap');
 exitWorld=()=>{
  $('passage').close();stopTown();touring=false;exitWorld=null;
  $('hud').hidden=true;$('hud').classList.remove('peace','touring');
  me=w=uid=game=null;poses.clear();ribbons.clear();pitch=.208;zoom=6.78;
  $('menu').hidden=false
 }
}
function tourTick(dt){
 const steps=Math.max(1,Math.ceil(dt/.025)),input={[uid]:townControl()};
 for(let i=0;i<steps;i++)game.tick(dt/steps,input)
}
const cityLabels=kaRow({
 tr:'Hesaptan çık|Satıcı|Gül Bahçesi|İpek Pazarı|Üç Köprü|Yel Değirmenleri|Haritada bir yer seç ve oraya yürü.',
 en:'Sign out|Merchant|Rose Gardens|Silk Market|Three Bridges|Windmills|Pick a spot on the map to walk there.',
 es:'Cerrar sesión|Mercader|Rosaleda|Mercado de seda|Tres puentes|Molinos|Elige un destino en el mapa.',
 fr:'Déconnexion|Marchand|Roseraie|Marché de la soie|Trois ponts|Moulins|Choisis une destination sur la carte.',
 pt:'Sair da conta|Mercador|Roseiral|Mercado da seda|Três pontes|Moinhos|Escolha um destino no mapa.',
 ru:'Выйти из аккаунта|Купец|Розарий|Шёлковый рынок|Три моста|Мельницы|Выбери место на карте.',
 zh:'退出登录|商人|玫瑰园|丝绸市场|三桥|风车|点击地图前往目的地。',
 ar:'تسجيل الخروج|تاجر|حديقة الورد|سوق الحرير|الجسور الثلاثة|الطواحين|اختر وجهة على الخريطة.',
 hi:'लॉग आउट|व्यापारी|गुलाब बाग|रेशम बाज़ार|तीन पुल|पवनचक्की|नक्शे पर जगह चुनें।',
 bn:'লগ আউট|বণিক|গোলাপ বাগান|রেশম বাজার|তিন সেতু|বায়ুকল|মানচিত্রে গন্তব্য বাছুন।',
 ur:'لاگ آؤٹ|تاجر|گلستان|ریشم بازار|تین پل|پن چکیاں|نقشے پر منزل چنیں۔',
 id:'Keluar akun|Pedagang|Taman Mawar|Pasar Sutra|Tiga Jembatan|Kincir Angin|Pilih tujuan di peta.'
},{0:kaUI.logout,1:kaUI.shop});
const destinations=[...townPlan.gates,townPlan.vendor];
const trader={...townPlan.vendor,id:-29,kind:0,c:3,yaw:-.66,...wardrobe({gear:[30,31,2,33,34,5],owned:[30,31,33,34]})};
const townNames=[words[4],words[2],words[3],trader.name+' · '+cityLabels[1]],bubbles=new Map();
let travelTo,sendTown,atGate,crossingGate=false;
function townIcon(i){
 const paths=['M5 3L25 23M27 3L7 23M5 3L6 8 22 24M27 3L26 8 10 24M18 26L26 18M6 18L14 26M23 22L29 28M9 22L3 28','M16 2L20 10 30 16 20 21 16 30 12 21 2 16 12 10ZM16 10L21 16 16 22 11 16Z','M3 28V8H7V12H11V5H15V9H18V5H22V12H26V8H29V28H20V22A4 4 0 0 0 12 22V28Z','M6 11H26L28 28H4ZM11 14V8A5 5 0 0 1 21 8V14M12 20L16 24L20 20L16 16Z'];
 return '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+paths[i]+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>'
}
function townSetup(){
 const layer=document.createElement('div');layer.id='town';
 layer.innerHTML='<div id="district">'+townIcon(2)+'<div><strong id="districtName">'+townCopy[0]+'</strong><div id="identity"></div></div></div>'+
 destinations.map((g,i)=>'<button type="button" class="waymark" id="way'+i+'" style="--ink:'+g.color+'">'+townIcon(i)+'<b>'+townNames[i]+'</b><span></span></button>').join('')+
 '<form id="talk"><button type="button" id="fold">'+townCopy[4]+'　<span>−</span></button><div id="talkLog" role="log" aria-live="polite"></div><div id="compose"><input id="say" dir="auto" maxlength="160" autocomplete="off" aria-label="'+townCopy[4]+'" placeholder="'+townCopy[5]+'"><button aria-label="'+townCopy[6]+'">➤</button></div></form>'+
 '<div id="townKeys">WASD　'+townCopy[11]+'　 ·　 Space　'+townCopy[12]+'<span>　 ·　 Enter　'+townCopy[13]+'</span>'+'　 ·　 Q / E　'+townCopy[14]+'</div>';
 layer.insertAdjacentHTML('beforeend','<button type="button" id="townMap" aria-label="'+cityLabels[6]+'" title="'+cityLabels[6]+'"></button>');
 layer.insertAdjacentHTML('beforeend','<button id="challenge" hidden></button>');
 $('hud').append(layer);
 $('challenge').onclick=()=>{if(townPlan.gateAt(me)===townPlan.gates[0])openGate(townPlan.gates[0]);else $('way0').click()};
 $('townMap').onclick=walkMap;
 document.body.insertAdjacentHTML('beforeend','<dialog id="passage" aria-labelledby="gateTitle"></dialog><div id="travelling" hidden>'+townCopy[8]+'</div>');
 for(const [i,g] of destinations.entries()){
  const marker=$('way'+i);
  marker.title=townCopy[11]+' · '+townNames[i];
  marker.onclick=()=>{
   marker.blur();
   if(!inTown()||crossingGate)return;
   const cancel=walkRoute?.gate===g;
   stopTown();atGate=null;
   if(g===townPlan.vendor&&townPlan.nearVendor(me)){openMerchant();return}
   if(!cancel){walkToGate(g);notifyInput?.()}
  }
 }
 addEventListener('blur',()=>{walkRoute=null;merchantIntent=null});
 const input=$('say'),form=$('talk');
 $('fold').onclick=()=>{
  const folded=form.classList.toggle('folded');
  $('fold').querySelector('span').textContent=folded?'+':'−';
  if(!folded)$('talkLog').scrollTop=$('talkLog').scrollHeight
 };
 input.onfocus=stopTown;
 const viewport=window.visualViewport;
 function liftChat(){
  const bottom=viewport&&document.activeElement===input?Math.max(0,innerHeight-viewport.height-viewport.offsetTop):0;
  form.style.setProperty('--keyboard',bottom+'px')
 }
 for(const event of ['resize','scroll'])viewport?.addEventListener(event,liftChat);
 input.addEventListener('focus',liftChat);input.addEventListener('blur',liftChat);
 input.onkeydown=e=>{
  e.stopPropagation();
  if(e.key==='Escape'){input.blur();e.preventDefault()}
 };
 form.onsubmit=e=>{
  e.preventDefault();
  const text=input.value.trim();
  if(text&&(inTown()||w?.war?.open)&&sendTown){
   if(w?.war?.open&&$('channel43').value==='party'){
    if(!society.party){message(kpText('Partin yok','No active party','لا يوجد فريق'));return}
    socialSend('chat',{text})
   }else sendTown(text);
   input.value=''
  }
  input.blur()
 };
 $('passage').onkeydown=e=>e.stopPropagation();
 $('passage').onclose=stopTown
}
function stopTown(){
 walkRoute=null;merchantIntent=null;
 keys={};queue=[];jumpQueued=false;stopOrbit();
 if(phone)releasePad();
 notifyInput?.()
}
function townBusy(on){
 crossingGate=on;$('travelling').hidden=!on;
 if(on)stopTown()
}
function resetRoom(){
 resetCompany();clearReports();resetAtlas();$('guideBook')?.close();
 if(!$('town'))townSetup();
 clearFight();stopOrbit();townBusy(false);if(phone)releasePad();
 duel=null;panel='';atGate=walkRoute=null;walkView=radarBounds=null;inspectId=fallenId=0;merchantIntent=null;courtSetup();
 $('channel43')?.remove();
 const field=!!w?.war?.open,talk=$('talk');
 if(field){
  $('hud').append(talk);talk.classList.add('trailTalk');
  $('fold').firstChild.textContent=kpText('Sohbet','Chat','محادثة')+(phone?'':'　↵');
  const channel=document.createElement('select');channel.id='channel43';channel.setAttribute('aria-label',kpText('Sohbet kanalı','Channel','قناة'));
  channel.innerHTML='<option value="near">'+kpText('Yakın','Nearby','محلي')+'</option><option value="party">'+kpText('Parti','Party','فريق')+'</option>';
  channel.onkeydown=e=>e.stopPropagation();channel.onchange=()=>$('say').focus();
  $('compose').prepend(channel);
 }else{
  $('town').append(talk);talk.classList.remove('trailTalk');$('fold').firstChild.textContent=townCopy[4]+'　'
 }
 $('say').setAttribute('aria-label',field?kpText('Sohbet','Chat','محادثة'):townCopy[4]);
 if(phone&&!$('talk').classList.contains('folded'))$('fold').click();
 $('inspectCard').hidden=true;$('courtBoard').close();
 jumpQueued=false;pressure=pursuit.blend=pursuit.distance=0;pitch=inTown()?.153:.208;zoom=inTown()?7.45:6.78;
 for(const id of ['front','panel','forge','duelUI','victim','hunt'])$(id).hidden=true;
 $('hud').classList.remove('warring','duelling','open');
 $('hud').classList.toggle('peace',inTown());
 $('exit').textContent=inTown()?cityLabels[0]:townCopy[3];
 $('passage').close();$('say').blur();$('say').value='';bubbles.clear();$('talkLog').replaceChildren();
 if(inTown()){
  $('identity').textContent=me.name+'　·　'+cost(wallet.wallet);
  const tip=document.createElement('div');tip.className='arrival';tip.textContent=townCopy[2]+' '+cityLabels[6];$('talkLog').append(tip);
  for(let i=0;i<destinations.length;i++)$('way'+i).hidden=true
 }
}
function townKey(e){
 if(crossingGate||$('passage').open||e.target===$('say')||$('confirmSale').open)return;
 const k=e.code;
 if(forgeOpen()){
  if(!e.repeat&&k==='Escape'){e.preventDefault();forgeBack()}
  return
 }
 if(!e.repeat&&k==='KeyI'&&!touring){toggle('bag');return}
 if(!e.repeat&&k==='KeyR'&&townPlan.nearVendor(me)){openMerchant();return}
 if(walkRoute&&k==='Escape'){stopTown();return}
 if(touring&&k==='Escape'){exitWorld();return}
 if(!touring&&k==='Enter'&&e.target.tagName!=='BUTTON'){
  e.preventDefault();if($('talk').classList.contains('folded'))$('fold').click();$('say').focus();return
 }
 if(k==='Space'){e.preventDefault();if(!e.repeat)requestJump();return}
 if(e.repeat)return;
 if(k==='KeyF')$('meter').hidden=!$('meter').hidden;
 if(k==='KeyM')mute=!mute;
 if(/^Key[WASDQE]$/.test(k)){keys[k]=true;notifyInput?.()}
}
function townControl(){
 const paused=$('company')?.open||$('courtBoard')?.open||displayDialog?.open||forgeOpen()||crossingGate||$('passage').open||document.activeElement===$('say');
 const x=paused?0:+!!keys.KeyD-!!keys.KeyA+pad.x,z=paused?0:+!!keys.KeyW-!!keys.KeyS+pad.z;
 const jump=!paused&&jumpQueued;jumpQueued=false;
 if(paused||x||z||keys.KeyQ||keys.KeyE||drag){walkRoute=null;merchantIntent=null}
 if(walkRoute){
  const step=autoWalk();
  if(step)return {...step,jump}
 }
 return {x:z*sin(yaw)-x*cos(yaw),z:z*cos(yaw)+x*sin(yaw),yaw,jump}
}
function townMessage({id,name,text}){
 const log=$('talkLog'),nearEnd=log.scrollHeight-log.scrollTop-log.clientHeight<25;
 const row=document.createElement('div'),speaker=document.createElement('bdi'),body=document.createElement('bdi');
 speaker.textContent=name;body.textContent=text;
 row.append(speaker,'  ',body);log.append(row);
 while(log.childElementCount>60)log.firstChild.remove();
 if(nearEnd||id===uid)log.scrollTop=log.scrollHeight;
 bubbles.set(id,{text,end:performance.now()+5600})
}
function openGate(g){
 const d=$('passage'),i=townPlan.gates.indexOf(g);
 const options=i===0?'<select aria-label="'+words[4]+'"><option value="-1">PvP · '+words[17]+'</option>'+guardians.map(([name],j)=>'<option value="'+j+'">'+words[18]+' '+(j+1)+' · '+name+'</option>').join('')+'</select>':
 i===1?'<p>'+words[5]+'</p>':'<p>'+words[8]+'</p><div id="townTeams">'+[1,-1].map((t,j)=>'<button data-team="'+t+'" style="--side:'+teamInk(t)+'">'+words[6+j]+'</button>').join('')+'</div>';
 d.style.setProperty('--ink',g.color);
 d.innerHTML=townIcon(i)+'<small>'+townCopy[0]+'</small><h2 id="gateTitle">'+townNames[i]+'</h2>'+options+'<button id="joinGate">'+words[11]+'</button><button id="stay">'+townCopy[7]+'</button>';
 if(i===1&&!touring)d.querySelector('p').textContent='♛　'+siegeCopy[1]+'　·　'+siegeCopy[2];
 if(i===2&&!touring){
  const status=document.createElement('div');status.id='warBrief';
  d.querySelector('#townTeams').before(status);updateBrief()
 }
 if(i===0&&!touring){
  const tip=document.createElement('p');
  tip.textContent='PvP　·　'+clashText[0]+'　·　'+clashText[1];
  d.querySelector('select').after(tip);
  d.querySelector('select').onchange=e=>tip.hidden=e.target.value!=='-1'
 }
 let team=0;const submit=$('joinGate');submit.disabled=i===2&&!touring;
 if(touring){
  d.querySelector('select')?.remove();d.querySelector('#townTeams')?.remove();
  if(i===2)d.querySelector('p').textContent=words[9];
  submit.textContent=kaText('Giriş yap')
 }
 for(const b of d.querySelectorAll('[data-team]'))b.onclick=()=>{
  team=+b.dataset.team;submit.disabled=false;
  for(const el of d.querySelectorAll('[data-team]'))el.setAttribute('aria-pressed',el===b)
 };
 if(i>0&&!touring&&society.party?.leader===society.you&&society.party){
  const together=document.createElement('button');together.textContent=kpText('Partiyle gir','Enter with party','دخول مع الفريق');
  together.onclick=()=>{if(i===2&&!team)return;d.close();socialSend('rally',{mode:g.mode,team});showCompany('party')};
  submit.after(together)
 }
 $('stay').onclick=()=>d.close();
 submit.onclick=()=>{
  if(touring){exitWorld();return}
  const stage=Number(d.querySelector('select')?.value??-1);
  d.close();travelTo?.({mode:stage>=0?'trial':g.mode,stage,team})
 };
 $('say').blur();stopTown();d.showModal();tone(392,.53,.045,'sine',784)
}
function openMerchant(){
 if(atArven())return;
 const d=$('passage');
 atGate=townPlan.vendor;
 d.style.setProperty('--ink',trader.color);
 d.innerHTML=townIcon(3)+'<small>'+cityLabels[1]+'</small><h2 id="gateTitle">'+trader.name+'</h2><p>'+kaText('Hisar Çarşısı')+'　·　'+cost(wallet.wallet)+'</p><button id="joinGate">'+(touring?kaText('Giriş yap'):kaText('Mağaza'))+'</button><button id="stay">'+townCopy[7]+'</button>';
 $('stay').onclick=()=>d.close();
 $('joinGate').onclick=()=>{d.close();if(touring)exitWorld();else toggle('shop')};
 $('say').blur();stopTown();d.showModal();tone(523,.4,.045,'sine',784)
}
function updateBrief(){
 const f=w.contest?.frontline;
 const points=(f?.bridges||[0,0,0,0,0]).map((owner,i)=>({owner,star:i===(f?.star??2)}));
 const hp='<div class="gateLife"><b>'+words[6]+' · '+(f?.counts?.[0]??10)+'</b><b>'+words[7]+' · '+(f?.counts?.[1]??10)+'</b></div>';
 updateMarkup($('warBrief'),hp+bridgeStrip(points)+'<p>'+siegeCopy[0]+'</p>')
}
function townHud(){
 if($('passage').open&&$('warBrief'))updateBrief();
 if(time>noticeEnd)updateText($('notice'),'');
 const call=w.contest?.waiting;
 $('challenge').hidden=!call;
 if(call)updateText($('challenge'),'⚔　'+call+'　·　'+words[12]+'　›');
 const zone=me.z>51?5:me.z>38?4:me.x>32?3:me.x< -32?2:0;
 updateText($('districtName'),zone?cityLabels[zone]:townCopy[0]);
 if(!touring)updateText($('identity'),(isLaureate(me)?'⚔ ':'')+townTag(me)+'　·　'+cost(wallet.wallet));
 if(atGate===townPlan.vendor?!townPlan.nearVendor(me,.65):!townPlan.gateAt(me,.65))atGate=null;
 if($('company')?.open||crossingGate||forgeOpen()||$('passage').open||displayDialog?.open)return;
 const g=townPlan.gateAt(me);
 if(g&&atGate!==g&&(!walkRoute||walkRoute.gate===g)){
  atGate=g;openGate(g)
 }else if(townPlan.nearVendor(me)&&atGate!==townPlan.vendor&&(!walkRoute||walkRoute.gate===townPlan.vendor))openMerchant()
}
const isLaureate=p=>!p.kind&&w.contest?.champion===p.name;
function townFrame(dt){
 if(walkRoute?.heading!=null){
  const gap=walkRoute.heading-yaw;
  yaw+=atan2(sin(gap),cos(gap))*(1-Math.exp(-dt*6))
 }
 // Shorten the camera boom at solid walls, then raise it above the shoulder.
 let boom=zoom;
 for(let d=.12;d<zoom;d+=.16){
  if(townPlan.blocked(me.x-sin(yaw)*d*cos(pitch),me.z-cos(yaw)*d*cos(pitch),.14)){
   boom=max(.18,d-.18);break
  }
 }
 const close=max(0,1-boom/3);
 camera(me.x,1.68+jumpY(me)*.5+.48*close,me.z,yaw,pitch+.12*close,boom);
 if(dist(trader,me)<48){
  animateCharacter(trader);
  ring(trader.x,trader.z,.94,trader.color,.045,32,.027)
 }
 for(const p of fighterOrder()){
  if(p===me&&boom<1.68)continue;
  const a=project([p.x,1.32+jumpY(p),p.z]);
  if(!a||p!==me&&a[2]>F/1.8||a[0]<-2*a[2]||a[0]>W+2*a[2]||a[1]<-3*a[2]||a[1]>H+3*a[2])continue;
  if(!distantFighter(p))animateCharacter(p)
 }
 shadowCount=idx;festival();
 const winner=w.contest?.champion&&w.players.find(isLaureate);
 if(winner&&dist(winner,me)<30){
  const a=time*1.4;
  firebird(winner.x+1.4*cos(a),2.56+.18*sin(a*2),winner.z+1.4*sin(a),1,5,-a)
 }
 townMotion();atmosphere(false);finish();
 placeWaymarks();townLabels();townRadar()
}
const signBounds=[];
function placeWaymarks(){
 signBounds.length=0;
 const compact=phone||innerWidth<850,margin=compact?6:16;
 const row=compact?34:42,items=[];
 for(const [i,g] of destinations.entries()){
  const mark=$('way'+i),a=project([g.x,i===3?3.05:7.8,g.z]),distance=dist(g,me);
  const active=walkRoute?.gate===g;
  mark.classList.toggle('walking',active);
  const hide=!a||a[0]<0||a[0]>W||(i!==3&&(me.z<g.z||distance<2.1));
  if(mark.hidden!==hide)mark.hidden=hide;
  if(hide)continue;
  items.push({i,g,mark,distance,active,a})
 }
 items.sort((a,b)=>Number(b.active)-Number(a.active)||Number(b.i===3)-Number(a.i===3)||Math.floor(a.distance/5)-Math.floor(b.distance/5)||a.i-b.i);
 const narrow=innerWidth<475;
 const top=compact?(narrow?101:94):106;
 const scale=W/innerWidth;
 for(const {i,mark,distance,active,a} of items){
  const full=active||distance<18||i===3||!compact;
  mark.classList.toggle('nearby',full);
  updateText(mark.lastChild,full?Math.ceil(distance)+' m':'');
  const width=Math.min(innerWidth-2*margin,compact?(full?166:126):218);
  const x=Math.round(max(width/2+margin,min(innerWidth-width/2-margin,a[0]/scale)));
  let y=Math.round(max(top,min(innerHeight*.6,a[1]*innerHeight/H)));
  for(let n=0;n<items.length;n++){
   const other=signBounds.find(b=>Math.abs(b.x/scale-x)<(width+b.w/scale)*.5+3&&Math.abs(b.y/scale-y)<row);
   if(!other)break;
   y=Math.round(other.y/scale)+row+2
  }
  signBounds.push({x:x*scale,y:y*scale,w:width*scale,h:row*scale});
  if(Math.abs(x-mark.lastX)<2&&Math.abs(y-mark.lastY)<2)continue;
  mark.lastX=x;mark.lastY=y;mark.style.transform='translate(-50%,-100%) translate('+x+'px,'+y+'px)'
 }
}
function townLabels(){
 const now=performance.now();
 for(const [id,b] of bubbles)if(now>b.end||!find(id))bubbles.delete(id);
 heraldLabels(true);drawRally()
}
let radarHit;
function walkMap(e){
 if(!radarHit||!inTown()||crossingGate)return;
 const {x,y,k}=radarHit;
 const u=e.clientX*W/innerWidth-x,v=e.clientY*H/innerHeight-y;
 const a=Math.round(u/k),b=Math.round(v/k+22);
 let goal=destinations.find(g=>hypot(g.x-a,g.z-b)<8);
 if(!goal){
  // Snap clicks on roofs and water to a nearby street.
  let best=8;
  for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++){
   const d=hypot(i,j);
   if(d<best&&!townPlan.blocked(a+i,b+j,.78)){goal={mode:'point',x:a+i,z:b+j};best=d}
  }
 }
 e.currentTarget.blur();stopTown();
 if(goal){walkToGate(goal);notifyInput?.()}
}
function townRadar(){
 const r=phone?min(H*.098,42*W/innerWidth):min(W*.071,H*.104),k=r/86;
 const x=W-r-(phone?12:30)*W/innerWidth,y=phone?r+13*W/innerWidth:H-r-28*W/innerWidth;
 if(!radarHit||radarHit.x!==x||radarHit.y!==y||radarHit.k!==k||radarHit.width!==innerWidth){
  radarHit={x,y,k,width:innerWidth};
  Object.assign($('townMap').style,{left:(x-r)*innerWidth/W+'px',top:(y-r)*innerHeight/H+'px',width:2*r*innerWidth/W+'px',height:2*r*innerHeight/H+'px'})
 }
 ctx.save();ctx.translate(x,y);
 ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fillStyle='#09151cdd';ctx.fill();ctx.strokeStyle='#edc68a';ctx.lineWidth=1.5;ctx.stroke();ctx.clip();
 ctx.scale(k,k);ctx.translate(0,-22);
 ctx.strokeStyle='#e7bd803a';ctx.lineWidth=2.1;
 for(const g of townPlan.gates){ctx.beginPath();ctx.moveTo(0,13);ctx.lineTo(g.x,g.z);ctx.stroke()}
 ctx.strokeStyle='#dec39888';ctx.lineWidth=.8;ctx.strokeRect(-65,-30.5,130,105.5);
 ctx.fillStyle='#e3c58744';
 for(const [u,v,a,b] of townPlan.walls)ctx.fillRect(u-a,v-b,a*2,b*2);
 ctx.fillStyle='#60bcda';
 for(const [u,v,a,b] of townPlan.pools)ctx.fillRect(u-a,v-b,a*2,b*2);
 if(walkRoute){
  ctx.beginPath();ctx.moveTo(me.x,me.z);for(const p of walkRoute.points)ctx.lineTo(p.x,p.z);
  ctx.strokeStyle='#fff4bc';ctx.lineWidth=1.8;ctx.stroke()
 }
 for(const g of destinations){
  ctx.save();ctx.translate(g.x,g.z);ctx.rotate(Math.PI*.25);ctx.fillStyle=g.color;ctx.fillRect(-2.65,-2.65,5.3,5.3);ctx.restore()
 }
 for(const p of w.players)if(p.id!==uid){
  ctx.fillStyle='#eacb94';ctx.beginPath();ctx.arc(p.x,p.z,1.24,0,TAU);ctx.fill()
 }
 ctx.translate(me.x,me.z);ctx.rotate(-yaw);ctx.fillStyle='#9effea';ctx.strokeStyle='#092123';
 ctx.beginPath();ctx.moveTo(0,5);ctx.lineTo(-3,-3);ctx.lineTo(0,-2);ctx.lineTo(3,-3);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()
}
