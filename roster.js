// One renderer and one selector for desktop, Android WebView and WKWebView.
let rosterVisible=false,loginName='';
const rosterText={
 en:'Your characters|Choose a class|New character|Slot|Create & play|Back|Sign out|Drag to rotate|Showcase|Class is permanent|Retry|Connection failed. Please retry.|Entering city…|Roster changed. Please reload.|Preview only',
 tr:'Karakterlerin|Sınıfını seç|Yeni karakter|Yuva|Oluştur ve oyna|Geri|Çıkış yap|Döndürmek için sürükle|Önizleme|Sınıf seçimi kalıcıdır|Yeniden dene|Bağlantı kurulamadı. Tekrar dene.|Şehre giriliyor…|Karakterler değişti. Yeniden yükle.|Yalnızca önizleme',
 ar:'شخصياتك|اختر الفئة|شخصية جديدة|خانة|أنشئ والعب|رجوع|خروج|اسحب للتدوير|معاينة|اختيار الفئة دائم|إعادة المحاولة|تعذّر الاتصال|دخول المدينة…|أعد التحميل|معاينة فقط'
};
async function openRoster(preview=false){
 const t=(rosterText[kaLocale]||rosterText.en).split('|');
 const home=()=>location.replace(window.daggerTouch?'/mobile.html':'/');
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
 menu.append(root);menu.classList.add('selecting');rosterVisible=true;
 const list=$('rosterList'),back=$('rosterBack'),leave=$('rosterExit'),create=$('rosterCreate'),note=$('rosterStatus'),moves=$('rosterMoves');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let rows,slot=null,busy=false,timer,move=0,automatic=true;
 const name=i=>loginName+(i?'·'+(i+1):'');
 const label=i=>t[3]+' '+(i+1);
 const text=(id,value)=>$(id).textContent=value;
 leave.textContent=t[6];back.textContent='‹  '+t[5];
 text('rosterBadge',t[8]+'  ✦  X   /   '+t[7]);
 function perform(k,manual){
  clearTimeout(timer);
  if(busy||!rosterVisible||turning)return;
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
  text('rosterSub',picking?label(slot)+'  ·  '+name(slot)+'  /  '+t[9]:loginName+'   /   '+rows.filter(c=>c!==null).length+'  ·  3');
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
     slot=i;show(0);paint();list.firstChild.focus({preventScroll:true})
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
  if(phone)enterWideScreen().catch(()=>{});
  try{audio??=new AudioContext();audio.resume()}catch{}
  const c=creating?selected:rows[i];
  if(preview){
   finishSelection();chooseClass(c);startTour();exitWorld=home;return
  }
  try{
   const request={slot:i,account:loginName};
   let data=await accountRequest(creating?{action:'create',...request,c}:{action:'resume',...request});
   if(!data.ticket)return home();
   rows[i]=data.c;slot=null;paint();note.textContent=t[12];
   await joinCharacter(data,request);
   finishSelection();$('hud').hidden=false;$('hud').tabIndex=-1;$('hud').focus({preventScroll:true});skillBelt()
  }catch(e){
   if(creating||e.status===409){create.hidden=true;list.replaceChildren();back.hidden=true;leave.hidden=false}
   failed(e.status===409?t[13]:e.code===4002?kaText('Hesap açık'):t[11])
  }
 }
 back.onclick=()=>{if(!busy){const i=slot;slot=null;paint();list.children[i].focus({preventScroll:true})}};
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
  let data;
  if(preview){
   let fresh=false;try{fresh=sessionStorage.getItem('rosterPreview')==='new'}catch{}
   data={active:true,account:'Dawn',slots:[fresh?null:1,null,null]}
  }else data=await accountRequest({action:'roster'});
  if(!data.active)return home();
  rows=data.slots;loginName=data.account;
  show(rows.find(c=>c!==null)??0);paint()
 }catch{failed(t[11])}
}
