// Preview-only visual regression fixture. Uses the shipping renderer and asset pack.
// Never opens a socket, signs in or submits a match result.
function landscapeReview(){
 // Keep the review framebuffer fixed even when the browser chrome changes.
 // Live play and practice retain the game's normal adaptive resize handler.
 removeEventListener('resize',resize);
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
  const t=name==='Veyra'?Math.PI:Math.round(Math.atan2(x,z)*4/Math.PI)*Math.PI/4,d=12;
  points[name]=['siege',x-d*Math.sin(t),z-d*Math.cos(t),t,-.12]
 }
 const box=document.createElement('nav'),stats=document.createElement('span');
 document.body.append(box);
 box.id='qa';
 const sheet=document.createElement('style');
 sheet.textContent=`
 #qa{position:fixed;inset:0 0 auto;z-index:9999999;background:linear-gradient(#060c14ee,#060c14ba);padding:6px 1vw;border-bottom:1px solid #d1ae7059;font:12px system-ui;color:#f1d89b;direction:ltr;display:flex;align-items:center;gap:6px;overflow-x:auto;scrollbar-width:thin}
 #qa>*{flex:none}#qa button,#qa select{color:#ffe6bc;background:#111b27;border:1px solid #685535;border-radius:3px;padding:5px 8px;font:600 12px system-ui;min-width:auto;min-height:0;height:30px}
 #qa button:hover,#qa button:focus,#qa button[aria-pressed=true]{color:#0c1826;background:#f6d89f}
 #qa span{font:11px system-ui;color:#9febd9}#qa b{letter-spacing:.08em}
 #qaScenes{position:fixed;bottom:0;left:0;right:0;z-index:9999999;display:flex;justify-content:safe center;gap:4px;background:#070e1bd6;overflow-x:auto;padding:6px}
 @media(max-height:500px){#qa,#qaScenes{padding:2px}#qa button,#qa select{height:25px;font-size:11px}}
 `;
 document.head.append(sheet);
 const badge=document.createElement('b'),scenes=document.createElement('div');
 badge.textContent=document.title.split(' · ').slice(0,2).join(' · ');
 scenes.id='qaScenes';box.append(badge,scenes);
 const button=(txt,fn,parent=box)=>{
  const b=document.createElement('button');b.textContent=txt;b.onclick=fn;parent.append(b);return b
 };
 const pick=document.createElement('select');pick.setAttribute('aria-label','Scene');
 for(const k in points)pick.add(new Option(k,k));
 pick.onchange=()=>review(pick.value);box.append(pick);
 const requested=new URLSearchParams(location.search).get('boss');
 let season=1,point=Object.hasOwn(points,requested)?requested:'Noxar',offset=0,loop=0;
 const species=()=>Wilds.beasts.find(v=>v.name===point);
 function review(key,phase=''){
  cancelAnimationFrame(loop);impacts41.length=0;beastFeet.clear();beastSockets.clear();
  clearTimeout(saluteTimer);beastZoom=beastLift=0;boomReach=Infinity;
  pick.value=key;
  for(const b of scenes.children)b.setAttribute('aria-pressed',b.textContent===key);
  try{
   const [mode,x,z,ay,ap]=points[key];point=key;
   game=world(mode);w=game.w;me=game.add('Voyager',2);uid=me.id;me.team=1;if(mode!=='city')game.bind(me,'rehearsal');game.spawn(me,true);resetRoom();
   if(mode==='city')prepareTown();
   if(w.war){prepareTerritories();prepareValley()}
   mute=true;time=w.time=3.22+offset;me.peace=0;me.x=x;me.z=z;me.yaw=yaw=ay;pitch=ap;skyMode=season;
   $('menu').hidden=true;$('hud').hidden=true;
   W=canvas.width=overlay.width=1280;H=canvas.height=overlay.height=720;gl.viewport(0,0,W,H);
   canvas.style='position:fixed;inset:0;margin:auto;width:min(100vw,177.7778vh);height:min(56.25vw,100vh);z-index:999999';
   overlay.style.display='none';
   const b=species(),q=b&&game.front.wild.hosts[b.id-1];
   if(q){
    q.yaw=ay+Math.PI+.32;
    target=q.id;beastZoom=1;
    beastLift=[0,.59,.07,.57,.22,.79,.64,.27,.81,.84,1][b.id]*.62;
    pitch=.094;zoom=[0,5.2,3,4,4,5.3,6.8,4.2,5.1,6.9,8][b.id];
    if(phase==='Cast'||phase==='Impact'||phase==='Echo'){
     if(phase!=='Cast')pitch=.29;
     q.hp=.45*q.maxHP;
     const echo=phase==='Echo',i=Array.from({length:8},(_,k)=>k).find(k=>Wilds.pattern(q,me,k).kind===4);
     const a=Wilds.pattern(q,me,i,[me],echo);
     q.warning={...a,end:w.time+a.span*.28};
     if(phase!=='Cast'){
      drawBattle(1/60);q.warning=null;
      quake({...a,from:q.id,hits:[]});time+=.215;w.time=time
     }
    }
   }
   drawBattle(1/60);
   const p=new Uint8Array(4);gl.readPixels(4,4,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);
   const active=mirrorPass&&gl.getUniform(prog,uniformFor(prog,'screenSize'))[0]>0;
   stats.textContent=key+' '+phase+' · GL '+gl.getError()+' · '+(active?'Reflection':mirrorPass?'Culled':'Fallback');
   return stats.textContent.includes('GL 0')
  }catch(e){stats.textContent=e.stack?.slice(0,380);document.title=e.message;return false}
 }
 for(const b of Wilds.beasts)button(b.name,()=>review(b.name),scenes);
 const bossView=()=>species()?point:'Noxar';
 for(const action of ['Cast','Impact','Echo'])button(action,()=>review(bossView(),action));
 function trophy(assist){
  review(bossView());
  const q=game.front.wild.hosts[species().id-1];
  const ally=assist?game.add('Ranger',2):me;
  if(assist){ally.team=1;game.bind(ally,'ranger');game.spawn(ally,true);Object.assign(ally,{peace:0,x:me.x+1,z:me.z});game.hit(me,q,1,0)}
  game.hit(ally,q,q.hp,0);
  const e=w.events.find(v=>v.killId&&v.to===q.id);
  if(!e)throw Error('Missing kill event');
  q.dead-=.62;time+=.62;drawBattle(1/60);
  showMedal();reportDeath(e);clearTimeout(saluteTimer);playSalute();clearTimeout(saluteTimer);
  awardReceipts([e]);stats.textContent=point+' · +'+shareOf(e)+' KP · GL '+gl.getError()
 }
 button('Victory',()=>trophy(false));button('Assist',()=>trophy(true));
 button('Play',()=>{
  review(point);
  let previous=performance.now();
  function animate(now){
   const dt=Math.min(.08,(now-previous)*.001);previous=now;time+=dt;w.time=time;
   drawBattle(dt);loop=requestAnimationFrame(animate)
  }
  loop=requestAnimationFrame(animate)
 });
 button('Pause',()=>cancelAnimationFrame(loop));
 button('Fight',()=>location.assign('/practice.html?boss='+bossView()+'&mode='+points[point][0]));
 button('Finisher',()=>location.assign('/practice.html?boss='+bossView()+'&finish=1'));
 box.append(stats);
  // Identical fixed-length orbit on every build. Count actual frame intervals
 // after warmup and drain the final GPU frame before reporting the result.
 let running=false;
 button('Check all',async()=>{
  if(running)return;
  running=true;box.inert=true;
  let checks=0,label='';
  try{
   const next=()=>new Promise(done=>requestAnimationFrame(done));
   for(const key in points){
    label=key;
    if(!review(key))throw Error(stats.textContent);
    checks++;await next();
    const b=species();
    if(!b)continue;
    for(const phase of ['Cast','Impact','Echo']){
     label=key+' '+phase;
     if(!review(key,phase))throw Error(stats.textContent);
     checks++;await next()
    }
    for(const assist of [false,true]){
     label=key+(assist?' assist':' victory');
     trophy(assist);
     const reward='+'+(assist?1:b.kp);
     const bar=$('salute');
     if(!stats.textContent.includes('GL 0')||bar.querySelector('strong bdi')?.textContent!==b.name||
       bar.querySelector('em')?.textContent!==reward||bar.querySelector('.edict')?.textContent!==(assist?'BOSS ASSIST':'BOSS SLAYER'))
      throw Error('Expected '+reward+' KP');
     checks++;await next()
    }
   }
   stats.textContent='Passed · '+checks+' checks · GL 0'
  }catch(e){stats.textContent='Failed · '+label+' · '+e.message}
  finally{box.inert=false;running=false}
 });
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
 function showMedal(){
  const hud=$('hud');hud.hidden=false;hud.classList.remove('peace');hud.style.zIndex='1000000';
  let style=$('reviewMedal');
  if(!style){
   style=document.createElement('style');style.id='reviewMedal';
   style.textContent='#hud>:not(#salute){display:none!important}#salute *{animation-play-state:paused!important;animation-delay:-630ms!important}';
   document.head.append(style)
  }
  clearReports()
 }
 function prize(two,paid){
  review('Arena');showMedal();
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
 button('+1s',()=>{offset++;review(point)});
 if(new URLSearchParams(location.search).has('heroes')){
  review('Arena');
  box.replaceChildren(badge,scenes);scenes.replaceChildren();
  const menu=(name,titles,initial,change,parent=box)=>{
   const el=document.createElement('select');el.setAttribute('aria-label',name);
   titles.forEach((title,i)=>el.add(new Option(title,i)));
   el.value=initial;el.onchange=()=>{change(+el.value);show()};parent.append(el);return el
  };
  let c=0,tier=5,k=-1,view=0,angle=.47,phase=.49;
  menu('Class',classes.map(row=>row[0]),c,v=>{c=v;skills()});
  menu('Set',houses.map((h,j)=>j+' · '+h[0]),tier,v=>tier=v);
  menu('Lens',['Portrait','Full','Close','Crowd'],view,v=>view=v);
  const ability=menu('Ability',[],0,v=>k=v-1);
  function skills(){ability.replaceChildren();['Idle',...classes[c][5]].forEach((name,i)=>ability.add(new Option(name,i)));ability.value=k+1}
  skills();
  const equip=(actor,t)=>{actor.gear=slots.map((_,i)=>6*t+i)};
  const crowd=w.players.filter(p=>p.kind===1);
  crowd.forEach((p,i)=>{p.x=(i%4-1.5)*2.26;p.z=-2-Math.floor(i/4)*3;p.yaw=i*.32;equip(p,1+i%10)});
  function render(role,t,skill,lens,age,rotation){
   const battle=skill>=0;
   selected=me.c=role;me.x=me.z=0;me.yaw=battle?-1.16:rotation;
   equip(me,t);fx.length=0;delete attacks[uid];
   if(battle){
    const x=skill===5?0:role<2?-1.19:-1.91;
    const e={c:role,k:skill,from:uid,x:0,z:0,tx:x,tz:.32,yaw:me.yaw,mine:true,show:true,n:1,spots:[],hits:[],boost:skill===6,rad:min(2.52,size(me,skill)),fired:true};
    e.t=time-age*spellLife(e);attacks[uid]=e;fx.push(e)
   }
   const d=lens===3?8:battle?5.8:[1.27,3.12,.61][lens];
   camera(battle?-.57:0,lens===3?1.35:battle?1.37:[1.59,1.14,1.91][lens],0,Math.PI,lens===3?.17:battle?.135:.035,d);
   knight(me,0,true);
   if(lens===3)for(const peer of crowd)knight(peer);
   shadowCount=idx;if(battle)effects();finish()
  }
  const sample=new Uint8Array(4*W);
  function contrast(){
   gl.readPixels(0,H/2,W,1,gl.RGBA,gl.UNSIGNED_BYTE,sample);
   let lo=255,hi=0;
   for(let i=0;i<sample.length;i+=4){
    const level=max(sample[i],sample[i+1],sample[i+2]);
    lo=min(lo,level);hi=max(hi,level)
   }
   return hi-lo
  }
  function show(){
   cancelAnimationFrame(loop);poses.clear();ribbons.clear();time=5.2;
   render(c,tier,k,view,phase,angle);
   stats.textContent='GL '+gl.getError()+' · '+classes[c][0]+' · '+(classes[c][5][k]||houses[tier][0])+' · Δ '+contrast()
  }
  button('Turn',()=>{angle+=.84;k=-1;skills();show()});
  button('Play',()=>{
   cancelAnimationFrame(loop);
   poses.clear();ribbons.clear();
   const start=performance.now(),step=now=>{
    const t=(now-start)*.001;time=5.2+t;
    render(c,tier,k,view,(t*.71)%1,angle+t*.61);loop=requestAnimationFrame(step)
   };loop=requestAnimationFrame(step)
  });
  button('Stop',show);
  const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  const drain=()=>gl.readPixels(1,1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
  function run(label,fn){
   button(label,async()=>{
    cancelAnimationFrame(loop);box.inert=true;stats.textContent='Running…';
    try{await fn()}catch(e){stats.textContent='Failed · '+e.message}finally{box.inert=false}
   })
  }
  run('Hero test',async()=>{
   let n=0;
   const check=async(...args)=>{
    time+=.04;poses.clear();ribbons.clear();render(...args);
    if(contrast()<24||gl.getError()||gl.isContextLost()||idx>geometry.length||!geometry.subarray(0,idx).every(Number.isFinite))throw Error(args.join('/'));
    stats.textContent='Checking '+(++n);await next()
   };
   for(let role=0;role<4;role++){
    for(let level=0;level<=10;level++){
     await check(role,level,-1,1,.5,.32);
     await check(role,level,-1,0,.5,.26)
    }
    for(let skill=0;skill<7;skill++)for(const age of [.12,.51,.81])await check(role,8,skill,1,age,0)
   }
   drain();stats.textContent='Heroes passed · '+n+' · GL '+gl.getError()
  });
  run('Hero FPS',async()=>{
   const results=[];
   if(W!==1280||H!==720||gl.drawingBufferWidth!==W||gl.drawingBufferHeight!==H)throw Error('Viewport changed');
   for(const lens of [0,1,3]){
    poses.clear();ribbons.clear();
    let begin;const samples=[];
    for(let i=-16;i<80;i++){
     await next();
     if(i===0){drain();begin=performance.now()}
     time=7+i/60;
     const cpu=performance.now();
     render(Math.floor((i+16)/12)%4,8,lens===0?-1:6,lens,((i+16)%24)/24,.33+i*.008);
     if(i>=0)samples.push(performance.now()-cpu)
    }
    drain();samples.sort((a,b)=>a-b);
    results.push(Math.round(80000/(performance.now()-begin))+' fps '+samples[40].toFixed(1)+' ms');
    stats.textContent=results.join(' / ')
   }
   stats.textContent='Hero benchmark · '+W+'×'+H+' · '+results.join(' / ')+' · GL '+gl.getError()
  });
  box.append(stats);
  button('Maps',()=>location.assign('/landscapes.html'),scenes);
  for(const [i,title] of ['Windup','Strike','Fade'].entries())button(title,()=>{phase=[.12,.51,.81][i];show()},scenes);
  loop=requestAnimationFrame(show);return
 }
 button('Heroes',()=>location.assign('/landscapes.html?heroes=1'));
 review(point)
}
module.exports=function reviewBuild(page,low=false){
 if(low)page=page.replace(/const (gradients|sunCapable|mirrorCapable)=.*?;/g,'const $1=false;');
 const start='requestAnimationFrame(frame);if(window.arenaSocket)startSession(true)';
 if(!page.includes(start))throw Error('Review hook missing');
 return page.replace(/<script>window.arenaSocket=.*?<\/script>/,'')
  .replace('getContext("webgl",{alpha:true','getContext("webgl",{preserveDrawingBuffer:true,alpha:true')
  .replace(start,()=>`requestAnimationFrame(${landscapeReview})`)
}
