(()=>{
 const app=/DaggerMobile\/1/.test(navigator.userAgent);
 if(!app&&!window.daggerTraining&&!new URLSearchParams(location.search).has('mobile'))return;
 window.daggerTouch=true;
 const tr=navigator.language.startsWith('tr');
 function recover(){
  if(document.getElementById('gameRecovery'))return;
  const layer=document.createElement('div');
  layer.id='gameRecovery';
  layer.style='position:fixed;inset:0;display:grid;place-content:center;justify-items:center;gap:18px;background:#060c16e8;color:#fbe6bc;font:20px Georgia;z-index:2147483647';
  layer.textContent=tr?'Oyun durakladı':'Game interrupted';
  for(const [label,action] of [[tr?'Yeniden dene':'Retry',()=>location.reload()],[tr?'Geri dön':'Back',()=>location.assign(window.daggerTraining?'https://knightarena.vercel.app/mobile.html#return':'/mobile.html')]]){
   const button=document.createElement('button');
   button.style='color:#ffedca;background:#1c2431;border:1px solid #d4a765;padding:12px 32px;min-height:44px;font:16px system-ui';
   button.textContent=label;button.onclick=action;layer.append(button)
  }
  document.body.append(layer)
 }
 if(window.daggerTraining){
  addEventListener('error',event=>{if(event.error&&document.body)recover()});
  addEventListener('unhandledrejection',()=>{if(document.getElementById('practiceLoading'))recover()});
 }
 document.addEventListener('webglcontextlost',e=>{e.preventDefault();recover()},true);
 addEventListener('DOMContentLoaded',()=>{
  const css=document.createElement('style');
  css.textContent='.phone #hud.peace #quickMenu{right:calc(var(--r) + min(22dvh,92px) + 8px)!important}.phone input,.phone select{font-size:16px!important}.phone .expand,.phone #switchScreen{display:none!important}.phone #hud:not(.open) #nav{display:none!important}.phone #hud.open #nav{display:grid!important;top:calc(var(--t) + 46px)!important;right:var(--r)!important;max-width:68vw!important;max-height:70dvh;overflow:auto}.phone #hud.open #nav button{min-height:40px!important}';
  document.head.append(css);
  const error=document.getElementById('error');
  if(error)new MutationObserver(()=>{
   if(error.textContent&&typeof online!=='undefined'&&!online)recover()
  }).observe(error,{childList:true,subtree:true,characterData:true});
  if(!document.querySelector('canvas#view')?.getContext('webgl'))recover();
  let last=0;
  document.addEventListener('pointerdown',e=>{
   if(!app||!e.isTrusted||!e.target.closest('#skills button,#leap,#swapTarget')||performance.now()-last<95)return;
   last=performance.now();
   if(window.webkit?.messageHandlers?.impact)window.webkit.messageHandlers.impact.postMessage(1);
   else navigator.vibrate?.(12)
  },true);
  document.addEventListener('visibilitychange',()=>{
   if(document.hidden){
    if(typeof releasePad==='function'&&document.getElementById('stick'))releasePad(true);
    if(typeof stopTown==='function')stopTown();
    if(typeof audio!=='undefined')audio?.suspend().catch(()=>{})
   }else if(typeof audio!=='undefined')audio?.resume().catch(()=>{})
  });
 });
})();
