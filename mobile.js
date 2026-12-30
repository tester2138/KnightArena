// Native iPad and tablet clients also need the touch HUD.
const phone=!!(globalThis.daggerTouch||typeof matchMedia==='function'&&matchMedia('(pointer:coarse) and (max-width:1024px)').matches||navigator.userAgentData?.mobile||/iPhone|iPod|Android.*Mobile/i.test(navigator.userAgent)||
 (navigator.maxTouchPoints>0&&Math.min(screen.width,screen.height)<=600&&!/iPad|Macintosh|Android/i.test(navigator.userAgent)));
const pad={x:0,z:0,attack:false,stick:null,fire:null,look:null};
function releasePad(keepMenu=false){
 Object.assign(pad,{x:0,z:0,attack:false,stick:null,fire:null,look:null});
 drag=false;
 $('stick').firstElementChild.style.transform='';
 if(keepMenu!==true){$('hud').classList.remove('open');$('quickMenu')?.setAttribute?.('aria-expanded','false')}
}
function moveStick(e){
 if(e.pointerId!==pad.stick)return;
 const r=$('stick').getBoundingClientRect(),radius=r.width*.36;
 let x=(e.clientX-r.left-r.width/2)/radius,z=(r.top+r.height/2-e.clientY)/radius;
 const length=Math.hypot(x,z),limit=Math.max(1,length);
 x/=limit;z/=limit;
 pad.x=length<.12?0:x;pad.z=length<.12?0:z;
 $('stick').firstElementChild.style.transform='translate('+x*radius+'px,'+(-z*radius)+'px)'
}
function bindAbility(button,i){
 button.onpointerdown=e=>{
  if(panel||me.dead||duel?.result||pad.look?.id===e.pointerId||pad.stick===e.pointerId)return;
  if(i===0){
   if(pad.fire!==null)return;
   button.setPointerCapture(e.pointerId);
   pad.fire=e.pointerId;pad.attack=true
  }
  enqueue(i)
 }
}
function beginLook(e){
 if($('hud').classList.contains('open')){$('hud').classList.remove('open');return}
 if(pad.look)return;
 $('hud').setPointerCapture(e.pointerId);
 pad.look={id:e.pointerId,x:e.clientX,y:e.clientY}
}
function moveLook(e){
 const a=pad.look;
 if(a?.id!==e.pointerId)return;
 const dx=e.clientX-a.x,dy=e.clientY-a.y;
 if(!drag&&Math.hypot(dx,dy)<6)return;
 if(typeof follow==='function')follow(0);drag=true;yaw-=dx*.006;pitch=Math.max(.06,Math.min(1.12,pitch+dy*.005));
 a.x=e.clientX;a.y=e.clientY
}
function endTouch(e){
 if(e.pointerId===pad.stick){
  pad.x=pad.z=0;pad.stick=null;$('stick').firstElementChild.style.transform='';notifyInput?.()
 }
 if(e.pointerId===pad.fire){pad.fire=null;pad.attack=false}
 if(e.pointerId===pad.look?.id){
  if(!drag&&e.type==='pointerup'&&!panel&&!me.dead)pickUnder(e.clientX,e.clientY);
  drag=false;pad.look=null
 }
}
function setupPhone(){
 document.documentElement.classList.add('phone');
 const rotate={tr:'Telefonunu yatay çevir',en:'Rotate your phone to landscape',ar:'أدِر هاتفك أفقيًا',zh:'请横屏游玩',hi:'फ़ोन को क्षैतिज घुमाएँ',es:'Gira tu teléfono en horizontal',fr:'Tournez le téléphone à l’horizontale',bn:'ফোনটি আড়াআড়ি করুন',pt:'Gire o celular na horizontal',ru:'Поверните телефон горизонтально',ur:'فون کو افقی کریں',id:'Putar ponsel ke posisi mendatar'};
 document.body.insertAdjacentHTML('beforeend','<button id="portrait"><svg viewBox="0 0 80 80" fill="none" stroke="currentColor" stroke-width="3"><rect x="10" y="22" width="60" height="36" rx="6"/><path d="M17 36v8M17 15Q39 -6 63 14h-9M63 14V5M63 65Q41 86 17 66h9M17 66v9"/></svg>Dagger Online<small>'+(rotate[kaLocale]||'↻ 90°')+'</small></button>');
 $('portrait').onclick=()=>$('portrait').remove();
 $('hud').insertAdjacentHTML('beforeend','<button id="quickMenu" aria-label="Menu" aria-expanded="false">☰</button>');
 if(typeof kaUI!=='undefined')$('quickMenu').setAttribute('aria-label',kaUI.menu);
 $('quickMenu').onclick=()=>$('quickMenu').setAttribute('aria-expanded',String($('hud').classList.toggle('open')));
 $('nav').addEventListener('click',()=>{$('hud').classList.remove('open');$('quickMenu').setAttribute('aria-expanded','false')});
 $('hud').insertAdjacentHTML('beforeend','<div id="radarSpot"></div><button id="leap" aria-label="Jump"><svg viewBox="0 0 36 36" stroke="currentColor" fill="none" stroke-width="2.4"><path d="M7 17 18 6l11 11M18 7v18M8 29h20"/></svg></button><div id="stick"><i></i></div><button id="swapTarget" aria-label="Target"><svg viewBox="0 0 40 40" stroke="currentColor" fill="none" stroke-width="2"><circle cx="20" cy="20" r="13"/><circle cx="20" cy="20" r="4"/><path d="M20 1v11m0 16v11M1 20h11m16 0h11"/></svg></button>');
 const more=document.createElement('button');
 more.textContent='•••';more.className='moreTools';more.ariaLabel='Menu';
 $('tools').append(more);
 $('tools').addEventListener('click',e=>{
  if(e.target===more)$('tools').classList.toggle('expanded');
  else if(e.target.closest('button'))$('tools').classList.remove('expanded')
 });
 for(const button of $('nav').children)button.textContent=button.textContent.replace(/^[LBIM] · /,'');
 $('swapTarget').onpointerdown=()=>{if(!panel&&!me.dead&&!duel){choose(true);follow(target)}};
 // Player-card taps are shared with keyboard and mouse in courtSetup.
 $('hunt').onpointerdown=focusHunt;
 $('leap').ariaLabel=({tr:'Zıpla',ar:'اقفز',fr:'Sauter',es:'Saltar',pt:'Pular',zh:'跳跃',ru:'Прыжок',hi:'कूदें',bn:'লাফ',ur:'چھلانگ',id:'Lompat'})[kaLocale]||kaUI.jump||'Jump';
 $('leap').onpointerdown=requestJump;
 $('stick').onpointerdown=e=>{
  if(panel||me.dead||pad.stick!==null)return;
  $('stick').setPointerCapture(e.pointerId);pad.stick=e.pointerId;moveStick(e);notifyInput?.()
 };
 $('stick').onpointermove=e=>{
  if(e.pointerId!==pad.stick)return;
  const idle=!pad.x&&!pad.z;
  moveStick(e);
  if(idle!==(!pad.x&&!pad.z))notifyInput?.()
 };
 $('hud').onpointermove=moveLook;
 $('hud').oncontextmenu=e=>e.preventDefault();
 for(const event of ['pointerup','pointercancel','lostpointercapture'])addEventListener(event,endTouch,true);
 function orient(){
  releasePad(true);queue=[];keys={};jumpQueued=false;notifyInput?.();
  const left=parseFloat(getComputedStyle($('stick')).left)||6;
  const right=parseFloat(getComputedStyle($('quickMenu')).right)||6;
  document.documentElement.classList.toggle('tight',innerWidth-left-right<292)
 }
 for(const event of ['resize','blur','orientationchange'])addEventListener(event,orient);
 requestAnimationFrame(orient);
 document.addEventListener('visibilitychange',releasePad)
}
