// Preferences affect drawing only. Network sends and simulation retain their own clocks.
const frameRates=[20,30,60],renderWidths=[0,960,1280,1600,1920,2560];
const screenPrefs={rate:30,width:0};
try{
 const saved=JSON.parse(localStorage.getItem('ka.display'));
 if(frameRates.includes(saved?.rate))screenPrefs.rate=saved.rate;
 if(renderWidths.includes(saved?.width))screenPrefs.width=saved.width
}catch{}
let nextDraw=null,previousRefresh=0,refreshInterval=0;
function drawDue(now){
 const period=1000/screenPrefs.rate;
 // Use the same phase-locked clock at all caps. Some 60 Hz refreshes
 // arrive 1–2 ms early. Skipping them creates a visible 33 ms gap.
 const elapsed=now-previousRefresh;
 previousRefresh=now;
 if(nextDraw===null||now-nextDraw>=period){
  nextDraw=now;refreshInterval=0
 }else if(elapsed>0&&elapsed<25){
  refreshInterval=refreshInterval?refreshInterval+(elapsed-refreshInterval)*.25:elapsed
 }
 // A slightly early refresh must not defer a 30 Hz frame by a full screen
 // refresh (50 ms followed by 16.7 ms on a 60 Hz panel). Keep the absolute
 // deadline so the tolerance cannot accumulate or increase the frame cap.
 if(now+Math.min(screenPrefs.rate===60?2.25:4,refreshInterval*.5)<nextDraw)return false;
 nextDraw+=period;
 return true
}
// 1.25 s samples. Ignore isolated stalls and require sustained recovery.
let scaleStreak=0;
function adaptiveScale(scale,fps,target,active){
 if(!active||fps<=2){scaleStreak=0;return scale}
 if(fps<target*.73&&scale>.72){
  scaleStreak=Math.min(0,scaleStreak)-1;
  if(scaleStreak<=-2){scaleStreak=0;return Math.max(.72,scale-.14)}
 }else if(fps>=target*.95&&scale<1){
  scaleStreak=Math.max(0,scaleStreak)+1;
  if(scaleStreak>=8){scaleStreak=0;return Math.min(1,scale+.14)}
 }else scaleStreak=0;
 return scale
}
function renderSize(width){
 const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight);
 const mobileHD=phone&&globalThis.daggerTouch&&!globalThis.daggerCompact;
 // Cap both the long edge and total pixels on tablets and folding screens.
 const mobileScale=mobileHD?Math.min(1.65,1600/Math.max(w,h),Math.sqrt(1450000/(w*h))):Math.min(1.25,1080/w);
 const auto=Math.min(devicePixelRatio||1,phone?mobileScale:Math.min(1.45,2048/w))*qualityScale;
 const scale=Math.min(width?width/Math.max(w,h):auto,renderLimit/Math.max(w,h));
 return [Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale))]
}
const displayText={
 en:'Settings|Frame rate|Resolution|Auto|Full screen|Exit full screen|Done|Full screen unavailable. Try the browser menu or launch from the home screen.',
 tr:'Ayarlar|Kare hızı|Çözünürlük|Otomatik|Tam ekran|Tam ekrandan çık|Tamam|Tam ekran açılamadı. Tarayıcı menüsünü veya ana ekrandan açmayı dene.',
 ar:'الإعدادات|معدل الإطارات|الدقة|تلقائي|ملء الشاشة|الخروج من ملء الشاشة|تم|تعذر ملء الشاشة. جرّب قائمة المتصفح أو التشغيل من الشاشة الرئيسية.',
 zh:'设置|帧率|分辨率|自动|全屏|退出全屏|完成|无法全屏，请使用浏览器菜单或从主屏幕启动。',
 hi:'सेटिंग्स|फ़्रेम दर|रिज़ॉल्यूशन|स्वचालित|फ़ुल स्क्रीन|फ़ुल स्क्रीन से बाहर|हो गया|ब्राउज़र मेन्यू से या होम स्क्रीन से खोलें।',
 es:'Ajustes|Fotogramas por segundo|Resolución|Automática|Pantalla completa|Salir de pantalla completa|Listo|Prueba el menú del navegador o abre el juego desde la pantalla de inicio.',
 fr:'Paramètres|Fréquence d’images|Résolution|Auto|Plein écran|Quitter le plein écran|Terminé|Essayez le menu du navigateur ou lancez le jeu depuis l’écran d’accueil.',
 bn:'সেটিংস|ফ্রেম রেট|রেজোলিউশন|স্বয়ংক্রিয়|পূর্ণ পর্দা|পূর্ণ পর্দা থেকে বের হন|সম্পন্ন|ব্রাউজারের মেনু বা হোম স্ক্রিন থেকে খুলুন।',
 pt:'Configurações|Taxa de quadros|Resolução|Automática|Tela cheia|Sair da tela cheia|Concluir|Tente o menu do navegador ou abra o jogo pela tela inicial.',
 ru:'Настройки|Частота кадров|Разрешение|Авто|На весь экран|Выйти из полноэкранного режима|Готово|Попробуйте меню браузера или запуск с главного экрана.',
 ur:'ترتیبات|فریم ریٹ|ریزولیوشن|خودکار|پوری اسکرین|پوری اسکرین سے نکلیں|مکمل|براؤزر مینو یا ہوم اسکرین سے کھولیں۔',
 id:'Pengaturan|Laju bingkai|Resolusi|Otomatis|Layar penuh|Keluar layar penuh|Selesai|Coba menu browser atau buka dari layar utama.'
};
const displayLabels=displayText[kaLocale]?.split('|')||
 [kaUI.settings,'FPS',kaUI.resolution,'Auto',kaUI.full,kaUI.close+' · '+kaUI.full,kaUI.done,kaUI.retry];
let displayDialog;
function fullMode(){return !!(document.fullscreenElement||document.webkitFullscreenElement||document.webkitIsFullScreen)}
async function enterWideScreen(){
 const root=document.documentElement;
 if(!fullMode()){
  const request=root.requestFullscreen||root.webkitRequestFullscreen||root.webkitRequestFullScreen;
  if(!request)throw Error('fullscreen');
  await request.call(root)
 }
 if(phone)try{await screen.orientation?.lock?.('landscape')}catch{}
}
function screenHint(platform,touch){
 if(touch)return '';
 if(/Mac/i.test(platform))return ' · ⌃ Control + ⌘ Command + F';
 return /Win|Linux|X11/i.test(platform)?' · F11':''
}
function setupDisplay(){
 const [title,rate,pixels,auto,enter,leave,done,unsupported]=displayLabels;
 const dialog=displayDialog=document.createElement('dialog');
 dialog.id='displayOptions';dialog.setAttribute('aria-labelledby','displayTitle');
 dialog.innerHTML=`<header><h2 id="displayTitle">${title}</h2><output dir="ltr"></output></header>
 <fieldset><legend>${rate}</legend><div dir="ltr">${frameRates.map(n=>'<button type="button" data-rate="'+n+'">'+n+' FPS</button>').join('')}</div></fieldset>
 <label>${pixels}<select id="renderSize" dir="ltr"></select></label>
 <label class="displayLanguage"><span></span><select id="settingsLanguage"></select></label>
 <button id="applyLanguage" hidden type="button"></button>
 <footer><button id="switchScreen"></button><button id="displayDone">${done}</button></footer>
 <p role="status" hidden></p>`;
 document.body.append(dialog);
 const select=$('renderSize'),status=dialog.querySelector('p'),switcher=$('switchScreen');
 const languageSelect=$('settingsLanguage'),applyLanguage=$('applyLanguage');
 dialog.querySelector('.displayLanguage span').textContent=kaUI.language;
 const canRestart=()=>!me||(inTown()&&!crossingGate&&!saving&&!asking&&!billingWait&&!pendingKP.size);
 kaPicker(languageSelect,code=>{
  applyLanguage.hidden=code===(savedLocale||'');
  applyLanguage.disabled=!canRestart();
  applyLanguage.textContent=canRestart()?'↻ '+kaUI.restart:townCopy[3];
 });
 applyLanguage.onclick=()=>{
  if(!canRestart())return;
  if(!kaSave(languageSelect.value)){status.hidden=false;status.textContent=kaUI.retry;return}
  location.reload()
 };
 const icons={gear:'M10 2h4l.7 3 2 .9 2.6-1.5 2.1 3.4-2.2 2.1v4.2l2.2 2.1-2.1 3.4-2.6-1.5-2 .9-.7 3h-4l-.7-3-2-.9-2.6 1.5-2.1-3.4 2.2-2.1V9.9L2.6 7.8l2.1-3.4 2.6 1.5 2-.9z M15.4 12a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 1 1 6.8 0',enter:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',leave:'M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6'};
 const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
 const wideButtons=[];
 function open(){
  if(dialog.open)return;
  keys={};queue=[];queuedDodge=false;jumpQueued=false;stopOrbit();turning=false;
  if(phone)releasePad();
  if(me&&inTown())stopTown();else if(me)notifyInput?.();
  status.hidden=true;refresh();
  languageSelect.value=savedLocale||'';applyLanguage.hidden=true;
  passwordButton.hidden=!online||!me||!inTown()||touring;
  dialog.showModal();
  dialog.querySelector('[aria-pressed=true]').focus()
 }
 async function toggleFull(){
  status.hidden=true;
  try{
   if(fullMode()){
    const exit=document.exitFullscreen||document.webkitExitFullscreen||document.webkitCancelFullScreen;
    await exit.call(document)
   }else await enterWideScreen()
  }catch(err){console.warn('Fullscreen',err?.name,err?.message);unavailable()}
 }
 function unavailable(){open();status.textContent=unsupported+screenHint(navigator.platform,phone);status.hidden=false}
 for(const host of [$('tools'),$('nav')]){
  const pair=document.createElement('div');pair.className='displayTools';
  pair.innerHTML='<button type="button" class="wide gear">'+icon(icons.gear)+'</button><button type="button" class="wide expand"></button>';
  const [gear,wide]=pair.children;
  gear.title=gear.ariaLabel=title;gear.onclick=open;
  wideButtons.push(wide);wide.onclick=toggleFull;host.append(pair)
 }
 function syncScreen(){
  const full=fullMode(),label=full?leave:enter;
  switcher.textContent=label;
  for(const b of wideButtons){b.innerHTML=icon(full?icons.leave:icons.enter);b.ariaLabel=b.title=label}
  status.hidden=true
 }
 function refresh(){
  for(const b of dialog.querySelectorAll('[data-rate]'))b.setAttribute('aria-pressed',+b.dataset.rate===screenPrefs.rate);
  select.replaceChildren(...renderWidths.map(width=>new Option(width?renderSize(width).join(' × '):auto,width)));
  select.value=screenPrefs.width;
  dialog.querySelector('output').textContent=W+' × '+H
 }
 function change(){
  try{localStorage.setItem('ka.display',JSON.stringify(screenPrefs))}catch{}
  scaleStreak=0;qualityScale=1;nextDraw=null;frames=0;sampleStart=performance.now();resize();refresh()
 }
 for(const b of dialog.querySelectorAll('[data-rate]'))b.onclick=()=>{screenPrefs.rate=+b.dataset.rate;change()};
 select.onchange=()=>{screenPrefs.width=+select.value;change()};
 switcher.onclick=toggleFull;
 $('displayDone').onclick=()=>dialog.close();
 const passwordButton=document.createElement('button');
 passwordButton.type='button';passwordButton.hidden=true;
 passwordButton.textContent=kpText('Şifreyi değiştir','Change password','تغيير كلمة المرور');
 passwordButton.onclick=()=>{dialog.close();changeGamePassword()};
 dialog.append(passwordButton);
 dialog.addEventListener('keydown',e=>e.stopPropagation());
 for(const evt of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(evt,syncScreen);
 for(const evt of ['fullscreenerror','webkitfullscreenerror'])document.addEventListener(evt,unavailable);
 addEventListener('resize',refresh);
 document.addEventListener('visibilitychange',()=>{nextDraw=null;frames=0;sampleStart=performance.now()});
 // Never suppress pointerdown or touchend. Combat supports several fingers at once.
 const gameSurface=e=>e.target.closest?.('#hud,#menu,#forge,#displayOptions')&&!e.target.closest('input,select,textarea');
 for(const type of ['dblclick','gesturestart','gesturechange'])document.addEventListener(type,e=>{
  if(gameSurface(e)&&e.cancelable)e.preventDefault()
 },{passive:false});
 syncScreen();refresh()
}
