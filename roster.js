// One renderer and one selector for desktop, Android WebView and WKWebView.
let rosterVisible=false,loginName='';
const rosterText={
 en:'Your characters|Choose a class|New character|Slot|Create & play|Back|Sign out|Drag to rotate|Tier X gear preview|Class is permanent|Retry|Connection failed. Please retry.|Entering city…|Roster changed. Please reload.',
 tr:'Karakterlerin|Sınıfını seç|Yeni karakter|Yuva|Oluştur ve oyna|Geri|Çıkış yap|Döndürmek için sürükle|10. seviye set önizlemesi|Sınıf seçimi kalıcıdır|Yeniden dene|Bağlantı kurulamadı. Tekrar dene.|Şehre giriliyor…|Karakterler değişti. Yeniden yükle.',
 es:'Tus personajes|Elige una clase|Nuevo personaje|Espacio|Crear y jugar|Volver|Cerrar sesión|Arrastra para girar|Equipo de nivel X|La clase es permanente|Reintentar|Error de conexión.|Entrando…|Recarga la lista.',
 fr:'Personnages|Choisir une classe|Nouveau personnage|Emplacement|Créer et jouer|Retour|Déconnexion|Faire glisser pour pivoter|Aperçu du rang X|Choix définitif|Réessayer|Connexion impossible.|Entrée en ville…|Actualisez la liste.',
 ru:'Персонажи|Выбор класса|Новый персонаж|Ячейка|Создать и играть|Назад|Выйти|Потяните для поворота|Облик X уровня|Класс нельзя сменить|Повторить|Нет связи.|Вход в город…|Обновите список.',
 pt:'Personagens|Escolha a classe|Novo personagem|Espaço|Criar e jogar|Voltar|Sair|Arraste para girar|Prévia do nível X|A classe é permanente|Tentar de novo|Falha na conexão.|Entrando…|Atualize a lista.',
 zh:'我的角色|选择职业|新建角色|位置|创建并进入|返回|退出登录|拖动旋转|十阶装备预览|职业选定后无法更改|重试|连接失败，请重试。|正在进城…|角色已变更，请刷新。',
 hi:'आपके पात्र|वर्ग चुनें|नया पात्र|स्थान|बनाकर खेलें|वापस|लॉग आउट|घुमाने के लिए खींचें|स्तर X की झलक|वर्ग स्थायी है|फिर प्रयास करें|कनेक्शन विफल।|प्रवेश जारी…|सूची फिर लोड करें।',
 bn:'আপনার চরিত্র|শ্রেণি বাছুন|নতুন চরিত্র|স্থান|তৈরি করে খেলুন|ফিরুন|লগ আউট|ঘোরাতে টানুন|স্তর X এর সাজ|শ্রেণি স্থায়ী|আবার চেষ্টা|সংযোগ ব্যর্থ।|প্রবেশ চলছে…|তালিকা আবার লোড করুন।',
 ur:'آپ کے کردار|کلاس منتخب کریں|نیا کردار|جگہ|بنائیں اور کھیلیں|واپس|لاگ آؤٹ|گھمانے کے لیے کھینچیں|درجہ X کی جھلک|کلاس مستقل ہے|دوبارہ کوشش|رابطہ ناکام۔|شہر میں داخلہ…|فہرست دوبارہ لوڈ کریں۔',
 id:'Karaktermu|Pilih kelas|Karakter baru|Slot|Buat dan main|Kembali|Keluar|Geser untuk memutar|Pratinjau tingkat X|Kelas bersifat permanen|Ulangi|Koneksi gagal.|Memasuki kota…|Muat ulang daftar.',
 ar:'شخصياتك|اختر الفئة|شخصية جديدة|خانة|أنشئ والعب|رجوع|خروج|اسحب للتدوير|معاينة العتاد X|اختيار الفئة دائم|إعادة المحاولة|تعذّر الاتصال|دخول المدينة…|أعد التحميل'
};
let entryRoster;
function accountHome(){location.replace(window.daggerTouch?'/mobile.html':'/')}
async function requireAccount(){
 entryRoster=null;
 try{
  const data=await accountRequest({action:'roster'});
  if(data.active===true&&data.account&&Array.isArray(data.slots)){
   entryRoster=data;return true
  }
 }catch(error){
  if(error.status!==401&&error.status!==403)throw error
 }
 accountHome();return false
}
async function openRoster(preview=null){
 const t=kaRow(rosterText,{
  0:kaUI.characters,1:kaUI.choose,2:kaUI.new,3:kaUI.slot,4:kaUI.create,5:kaUI.back,6:kaUI.logout,
  7:kaUI.rotate,8:'✦ X',9:kaUI.permanent,10:kaUI.retry,11:kaUI.error,12:kaUI.loading+'…',13:kaUI.retry
 });
 const home=accountHome;
 if(!entryRoster)return home();
 const menu=$('menu'),root=document.createElement('div');
 root.id='roster';root.dir='ltr';
 root.innerHTML=`<div id="rosterPanel">
 <div class="crest"><img src="/dagger-180.png" alt="">DAGGER ONLINE</div>
 <h2 id="rosterTitle"></h2><div id="rosterSub"></div>
 <div id="rosterList"></div><button id="rosterCreate" hidden></button>
 <div id="rosterStatus" role="status"></div>
 <button id="rosterBack" hidden></button><button id="rosterExit"></button></div>
 <div id="rosterStage"><div id="rosterBadge"></div>
 <div id="rosterCaption"><h2></h2><div id="rosterMoves"></div></div></div>`;
 root.querySelector('#rosterPanel').dir=document.documentElement.dir;
 menu.append(root);menu.classList.add('selecting');rosterVisible=true;
 const list=$('rosterList'),back=$('rosterBack'),leave=$('rosterExit'),create=$('rosterCreate'),note=$('rosterStatus'),moves=$('rosterMoves');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let rows,previousClass,slot=null,busy=false,timer,move=0,automatic=true;
 const name=i=>loginName+(i?'·'+(i+1):'');
 const label=i=>t[3]+' '+(i+1);
 const text=(id,value)=>$(id).textContent=value;
 leave.textContent=t[6];back.textContent='‹  '+t[5];
 text('rosterBadge',t[8]+'   ✦   '+t[7]);
 function perform(k,manual){
  clearTimeout(timer);
  if(busy||!rosterVisible||turning)return;
  if(document.hidden){schedule(1800);return}
  playDemo(k,k===4||k===6,!manual);
  for(const [i,b] of Array.from(moves.children).entries())b.setAttribute('aria-pressed',i===k);
  timer=setTimeout(()=>{
   if(!rosterVisible||busy)return;
   cancelDemo();for(const b of moves.children)b.setAttribute('aria-pressed',false);
   schedule(4100)
  },Math.max(1750,(spellLife(demo)+.42)*2050))
 }
 function schedule(delay){
  clearTimeout(timer);
  if(!reduced&&automatic)timer=setTimeout(()=>perform([[1,4],[1,6],[0,4],[0,2]][selected][move++%2],false),delay)
 }
 function show(c){
  chooseClass(c);turn=.23;move=0;automatic=true;
  fitting=setLook(catalog.at(-1).tier);wingsVisible=true;
  $('rosterCaption').querySelector('h2').textContent=classes[c][0];
  moves.replaceChildren();
  classes[c][5].forEach((title,k)=>{
   const b=document.createElement('button');b.title=title;b.setAttribute('aria-label',title);
   b.innerHTML=skillArt(c,k);
   b.onclick=()=>{automatic=false;perform(k,true)};moves.append(b)
  });
  schedule(1700)
 }
 $('rosterStage').addEventListener('pointerdown',e=>{
  if(e.target.closest('button'))return;
  automatic=false;clearTimeout(timer);cancelDemo();
  for(const b of moves.children)b.setAttribute('aria-pressed',false)
 });
 function paint(){
  const picking=slot!==null;
  back.hidden=create.hidden=!picking;leave.hidden=picking;
  text('rosterTitle',picking?t[1]:t[0]);
  text('rosterSub',picking?label(slot)+'  ·  '+name(slot)+'  /  '+t[9]:loginName+'   ·   '+rows.filter(c=>c!==null).length+' / 3');
  note.textContent='';list.replaceChildren();
  (picking?classes.map((_,i)=>i):rows).forEach((c,i)=>{
   const b=document.createElement('button'),empty=c===null;
   b.dataset[picking?'class':'slot']=i;
   const title=picking?classes[c][0]:empty?t[2]:name(i);
   const sub=picking?classes[c][1]:label(i)+(empty?'':'   /   '+classes[c][0]);
   const mark=empty?'<span class="addMark">+</span>':sigil(c,c===1?1:0,abilityColor(c,0));
   b.innerHTML=mark+'<span><strong dir="auto"></strong><span></span></span><i></i>';
   b.querySelector('strong').textContent=title;b.querySelector('strong + span').textContent=sub;
   if(picking){
    b.setAttribute('aria-pressed',selected===i);
    b.onclick=()=>{
     if(busy)return;
     show(i);
     for(const row of list.children)row.setAttribute('aria-pressed',row===b);
     create.textContent=t[4]+'  ·  '+classes[i][0]
    }
   }else{
    b.onclick=()=>{
     if(busy)return;
     if(!empty)return enter(i,false);
     previousClass=selected;slot=i;show(0);paint();list.firstChild.focus({preventScroll:true})
    };
    const focus=()=>{if(!busy&&!empty&&c!==selected)show(c)};
    b.onfocus=focus;b.onpointerenter=e=>{if(e.pointerType==='mouse')focus()}
   }
   list.append(b)
  });
  create.textContent=t[4]+'  ·  '+classes[selected][0]
 }
 function lock(value){busy=value;root.inert=value;if(value){clearTimeout(timer);cancelDemo()}}
 function failed(message){
  lock(false);note.textContent=message+' ';
  const retry=document.createElement('button');retry.textContent=t[10];retry.onclick=()=>location.reload();
  note.append(retry)
 }
 function finishSelection(){
  clearTimeout(timer);cancelDemo();rosterVisible=false;fitting=wardrobe();
  menu.hidden=true;root.remove();menu.classList.remove('selecting')
 }
 async function enter(i,creating){
  if(busy)return;
  lock(true);note.textContent=t[12];
  if(phone&&!window.daggerTouch)enterWideScreen().catch(()=>{});
  try{audio??=new AudioContext();audio.resume()}catch{}
  const c=creating?selected:rows[i];
  if(preview){
   finishSelection();chooseClass(c);preview();exitWorld=home;return
  }
  try{
   const request={slot:i,account:loginName};
   const data=await accountRequest(creating?{action:'create',...request,c}:{action:'resume',...request});
   if(!data.ticket)return home();
   rows[i]=data.c;slot=null;paint();note.textContent=t[12];
   await joinCharacter(data,request);
   finishSelection();$('hud').hidden=false;$('hud').tabIndex=-1;$('hud').focus({preventScroll:true});skillBelt()
  }catch(e){
   if(e.status===401||e.status===403)return home();
   if((creating&&slot!==null)||e.status===409){create.hidden=true;list.replaceChildren();back.hidden=true;leave.hidden=false}
   failed(e.status===409?t[13]:e.code===4002?e.message:t[11])
  }
 }
 back.onclick=()=>{if(!busy){const i=slot;slot=null;show(previousClass);paint();list.children[i].focus({preventScroll:true})}};
 leave.onclick=async()=>{
  if(busy)return;
  lock(true);
  try{if(!preview)await accountRequest({action:'logout'});home()}catch{failed(t[11])}
 };
 create.onclick=()=>enter(slot,true);
 root.addEventListener('keydown',e=>{
  if(e.code==='Escape'&&!back.hidden)back.click();
  if(/^Digit[1-7]$/.test(e.code)&&!e.repeat)moves.children[Number(e.code[5])-1]?.click();
  e.stopPropagation()
 });
 try{
  const data=entryRoster;entryRoster=null;
  rows=data.slots;loginName=data.account;
  show(rows.find(c=>c!==null)??0);paint()
 }catch{failed(t[11])}
}
