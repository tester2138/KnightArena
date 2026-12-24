// Preview-only visual regression fixture. Uses the shipping renderer and asset pack.
// Never opens a socket, signs in or submits a match result.
function landscapeReview(){
 const points={
  City:['city',0,13,Math.PI,.153],Gate:['city',0,-11,Math.PI,.1],Market:['city',34,11,1.98,.17],
  Canal:['city',8,40,1.01,.21],Garden:['city',-45,19,3.21,.24],
  Arena:['arena',0,15,Math.PI,.208],Duel:['duel',0,6,3.4,.15],
  Bridge:['siege',0,12,Math.PI,.135],Bank:['siege',16,11,-2.16,.15],
  Lake:['siege',87,61,.13,.143],Road:['siege',15,65,3,.14],
  Ridge:['siege',8,38,.48,.085],Heath:['siege',-49,89,-1.24,.09],
  Fort:['siege',154,141,.08,-.13],Moor:['siege',-130,86,2.81,.085],
  Trail:['siege',0,72,Math.PI,.136],Ring:['arena',-18,12,2.15,.146],
  Keep:['siege',137,125,.26,.09],North:['siege',-43,-67,3,.12],
  Frost:['siege',-5,-138,Math.PI,.1],Dragon:['siege',158,-76,2.35,.09],
  West:['siege',-163,70,-.55,.13],Spawn:['siege',146,165,Math.PI,.15]
 };
 for(const {name,x,z} of Wilds.beasts){
  const t=Math.atan2(x,z);
  points[name]=['siege',x-27*Math.sin(t),z-27*Math.cos(t),t,.063]
 }
 const box=document.createElement('nav'),stats=document.createElement('span');
 document.body.append(box);
 box.style='max-width:100%;position:fixed;top:0;left:0;z-index:9999999;background:#141619;color:white;font:12px sans-serif';
 const button=(txt,fn)=>{
  const b=document.createElement('button');b.textContent=txt;b.onclick=fn;box.append(b);
  b.style='padding:3px 5px;font:12px sans-serif;color:#fff;border:1px solid #887;background:#112;display:inline-block;min-width:0;height:23px'
 };
 let season=1,point='City',offset=0;
 function review(key){
  try{
   const [mode,x,z,ay,ap]=points[key];point=key;
   game=world(mode);w=game.w;me=game.add('Voyager',0);uid=me.id;me.team=1;game.spawn(me,true);resetRoom();
   if(mode==='city')prepareTown();
   if(w.war){prepareTerritories();prepareValley()}
   mute=true;time=w.time=3.22+offset;me.peace=0;me.x=x;me.z=z;me.yaw=yaw=ay;pitch=ap;skyMode=season;
   $('menu').hidden=true;$('hud').hidden=true;
   W=canvas.width=overlay.width=1280;H=canvas.height=overlay.height=720;gl.viewport(0,0,W,H);
   canvas.style='position:fixed;inset:0;margin:auto;width:min(100vw,177.7778vh);height:min(56.25vw,100vh);z-index:999999';
   overlay.style.display='none';
   drawBattle(1/60);
   const p=new Uint8Array(4);gl.readPixels(4,4,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);
   const active=mirrorPass&&gl.getUniform(prog,uniformFor(prog,'screenSize'))[0]>0;
   stats.textContent=key+' · GL '+gl.getError()+' · '+(active?'Reflection':mirrorPass?'Culled':'Fallback');
  }catch(e){stats.textContent=e.stack?.slice(0,380);document.title=e.message}
 }
 for(const k in points)button(k,()=>review(k));
  // Identical fixed-length orbit on every build. Count actual frame intervals
 // after warmup and drain the final GPU frame before reporting the result.
 let running=false;
 button('Benchmark',async()=>{
  if(running)return;running=true;
  const results=[];
  try{
   for(const name of ['Arena','Bridge','Ridge','Lake']){
    review(name);
    const next=()=>new Promise(resolve=>requestAnimationFrame(resolve)),base=yaw;
    let start;
    for(let i=-8;i<48;i++){
     await next();
     if(i===0)start=performance.now();
     time=w.time=4+i/60;me.yaw=yaw=base+.26*sin(i*.11);
     drawBattle(1/60)
    }
    gl.readPixels(8,8,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
    results.push(name+' '+Math.round(48000/(performance.now()-start))+' fps · GL '+gl.getError());
    stats.textContent=results.join(' / ')
   }
   stats.textContent='Done · '+results.join(' / ')
  }catch(e){stats.textContent=e.stack?.slice(0,380)}
  finally{running=false}
 });
 function prize(two,paid){
  review('Arena');
  const hud=$('hud');hud.hidden=false;hud.classList.remove('peace');hud.style.zIndex='1000000';
  let style=$('reviewMedal');
  if(!style){
   style=document.createElement('style');style.id='reviewMedal';
   style.textContent='#hud>:not(#salute){display:none!important}#salute *{animation-play-state:paused!important;animation-delay:-630ms!important}';
   document.head.append(style)
  }
  clearReports();
  const e={from:uid,step:2300,pvpStreak:two?5:1,victim:'Dara',killId:'review',assists:[]};
  if(two)commendation({...e,step:1020,pvpStreak:4});
  const medal=commendation(e);
  salutes.push({step:e.step,medal,list:[e]});
  playSalute();clearTimeout(saluteTimer);
  if(paid)awardReceipts([e])
 }
 button('Single',()=>prize(false,false));
 button('Double',()=>prize(true,true));
 button('Season',()=>{season=season%3+1;review(point)});
 button('+1s',()=>{offset++;review(point)});box.append(stats);
 review(point)
}
module.exports=function reviewBuild(page,low=false){
 if(low)page=page.replace(/const (gradients|sunCapable|mirrorCapable)=.*?;/g,'const $1=false;');
 const start='requestAnimationFrame(frame);if(window.arenaSocket)startSession(true)';
 if(!page.includes(start))throw Error('Review hook missing');
 return page.replace(/<script>window.arenaSocket=.*?<\/script>/,'')
  .replace('getContext("webgl",{alpha:true','getContext("webgl",{preserveDrawingBuffer:true,alpha:true')
  .replace('<head>',`<head><script>window.onerror=m=>alertError(m);window.onunhandledrejection=e=>alertError(e.reason);function alertError(m){const p=document.createElement('pre');p.style='position:fixed;inset:0;white-space:pre-wrap;z-index:99999999;background:black;color:white';p.textContent=m;document.body.append(p)}</script>`)
  .replace(start,()=>`requestAnimationFrame(${landscapeReview})`)
}
