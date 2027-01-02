// Served only by the simulator fixture. Exercise the compiled page and real socket handlers.
(async()=>{
 const el=id=>document.getElementById(id);
 const step=(step,detail)=>fetch('/probe',{method:'POST',body:JSON.stringify({step,detail})});
 const pause=ms=>new Promise(ok=>setTimeout(ok,ms));
 let last=performance.now(),maxPause=0;
 const monitor=setInterval(()=>{
  const now=performance.now();
  maxPause=Math.max(maxPause,Math.round(now-last));last=now
 },250);
 async function until(label,fn){
  // On software-rendered simulators a long walk can take over a minute.
  // Limit simulated travel too, so stalled navigation cannot pass.
  const walking=label.endsWith(' gate');
  const end=Date.now()+(walking?120000:60000),started=walking?w.time:0;
  while(!fn()){
   if(label.includes(' gate')&&!online){
    throw Error(label+' disconnected, max timer gap '+maxPause+' ms, visible '+document.visibilityState+', context lost '+gl.isContextLost())
   }
   if(Date.now()>end||walking&&w.time-started>45)throw Error(label+' '+[el('error'),el('mode'),el('loadStage')].map(x=>x?.textContent?.slice(0,100)).join(' '));
   await pause(100)
  }
 }
 try{
  if(location.pathname==='/mobile.html'){
   await restore;
   const picker=el('lang');
   if(picker.options.length!==51||!picker.options[0].text.includes(' · '))throw Error('Missing locale choices');
   if(!sessionStorage.getItem('localeProbe')){
    sessionStorage.setItem('localeProbe','ja');
    picker.value='ja';picker.dispatchEvent(new Event('change'));return
   }
   if(document.documentElement.lang!=='ja'||picker.value!=='ja'||el('login').textContent!=='ログイン')throw Error('Language not saved');
   if(!el('known').hidden){
    if(!sessionStorage.getItem('rejoin')){
     const sheet=el('sheet'),title=el('title');
     const atStart=()=>sheet.open&&sheet.scrollTop===0&&document.activeElement===title&&
      title.getBoundingClientRect().top>=sheet.getBoundingClientRect().top;
     el('help').click();await pause(200);
     if(!atStart())throw Error('Support text scrolled off screen');
     sheet.scrollTop=sheet.scrollHeight;
     el('choices').querySelector('button').click();await pause(200);
     if(!atStart()||!sheet.querySelector('form input[type=email]'))throw Error('Missing deletion notice');
     el('close').click();await step('support')
    }
    el('resume').click();return
   }
   if(!el('auth').hidden)await step('logout');
   return
  }
  const city=()=>online&&kaReady&&w?.mode==='city'&&!touring&&me?.name==='Pilot'&&
    w.players.some(p=>p.name==='Partner')&&!el('hud').hidden&&!el('arrival')&&!gl.isContextLost();
  await until('three slots',()=>document.querySelectorAll('#rosterList [data-slot]').length===3&&!el('arrival'));
  if(document.documentElement.lang!=='ja'||el('settingsLanguage').value!=='ja'||el('rosterTitle').textContent!=='キャラクター一覧')throw Error('Game language');
  document.querySelector('#rosterList [data-slot="2"]').click();
  const choices=document.querySelectorAll('#rosterList [data-class]');
  if(choices.length!==4)throw Error('Class list');
  for(let i=0;i<4;i++){
   choices[i].click();await pause(250);
   if(selected!==i||!wingsVisible||fitting.gear.some(id=>id<60)||el('rosterMoves').children.length!==7)throw Error('Showcase');
   const box=choices[i].getBoundingClientRect();
   if(box.width<=0||box.bottom>innerHeight)throw Error('Class clipped')
  }
  el('rosterMoves').firstChild.click();await pause(250);
  if(!demo||demo.c!==3)throw Error('Skill');
  el('rosterBack').click();
  if(selected!==1)throw Error('Saved class not restored');
  document.querySelector('#rosterList [data-slot="0"]').click();
  await pause(350);
  if(!el('roster')?.inert||!el('hud').hidden)throw Error('Connection controls');
  await step('covered');
  await until('city',city);
  if(sessionStorage.getItem('rejoin')){
   await step('returned');
   el('quickMenu').click();el('exit').click();return
  }
  await until('touch HUD',()=>el('stick').getBoundingClientRect().width>60&&innerWidth>innerHeight);
  await step('city',innerWidth+'x'+innerHeight);
  // Both CI emulators load this fixture. Exercise the packaged guide on actual WebViews.
  el('lootCompass').click();
  const guide=el('lootGuide');
  if(!guide.open||!phone||!window.daggerTouch)throw Error('Mobile guide inaccessible');
  const filter=el('lgClass'),original=filter.value;
  for(const job of ['1','2','3','4',original]){
   filter.value=job;filter.dispatchEvent(new Event('change'));
   const plate=guide.querySelector('#lgPortrait .lgPlate');
   if(!plate||!plate.getBoundingClientRect().width||!el('lgRail').childElementCount)throw Error('Empty guide '+job);
   const img=new Image();
   img.src=getComputedStyle(plate).backgroundImage.slice(4,-1).replace(/["']/g,'');
   await img.decode();
   if(!img.naturalWidth)throw Error('Missing gear art '+job)
  }
  el('lgExit').click();
  await until('guide closed',()=>!guide.open);
  // An empty button has an intrinsic width before townRadar places it on the first frame.
  await until('city map',()=>el('hud').classList.contains('peace')&&
   el('townMap')?.style.left&&el('townMap').style.width&&el('townMap').getBoundingClientRect().width>0);
  const [kpBox,menuBox,mapBox]=['kpOpen','quickMenu','townMap'].map(id=>el(id).getBoundingClientRect());
  if(!kpBox.width||!menuBox.width||kpBox.right>menuBox.left||menuBox.right>mapBox.left)
   throw Error('City HUD overlap '+JSON.stringify([kpBox,menuBox,mapBox].map(b=>[b.left,b.right])));
  const store=el('kpStore');
  el('kpOpen').click();
  if(!store.open||el('kpPacks').children.length!==8||store.querySelector('#kpPacks button:enabled'))throw Error('Unverified checkout');
  store.close();
  await pause(300);
  const say=value=>{el('say').value=value;el('talk').requestSubmit()};
  say('https://example.invalid');await pause(1100);say('Ready');
  await until('peer chat',()=>el('talkLog').textContent.includes('Confirmed'));
  await step('chat');
  el('socialBtn').click();
  el('peopleTerm').value='Partner';el('peopleTerm').form.requestSubmit();
  await until('search',()=>document.querySelector('#companyBody .profileRow'));
  document.querySelector('#companyBody .profileRow').click();
  await until('report player',()=>document.querySelector('[data-op=report]'));
  document.querySelector('[data-op=report]').click();
  const form=document.querySelector('dialog[open] textarea').form;
  form.querySelector('select').value='spam';form.querySelector('textarea').value='fixture';form.requestSubmit();
  await until('receipt',()=>form.querySelector('output').textContent.includes('test-receipt'));
  const report=form.closest('dialog'),company=el('company');
  // Wait for native focus restoration and close handlers before walking.
  const closed=d=>new Promise(resolve=>d.addEventListener('close',resolve,{once:true}));
  const settled=Promise.all([closed(report),closed(company)]);
  report.close();company.close();await settled;
  await until('return to HUD',()=>!document.querySelector('dialog[open]')&&!el('hud').hidden&&document.visibilityState==='visible');
  await step('report');
  const partner=w.players.find(p=>p.name==='Partner');
  if(!partner.tag||!society.you)throw Error('Missing player identities');
  inspectId=partner.id;
  await until('target portrait',()=>!el('inspectCard').hidden&&el('inspectCard').dataset.actor===String(partner.id));
  el('inspectCard').querySelector('.gauge').click();
  await until('target social actions',()=>company.open&&company.querySelector('[data-op=invite]')&&company.querySelector('[data-op=request]'));
  const closeProfile=closed(company);company.close();await closeProfile;
  await step('invitations',society.you);
  for(let i=0;i<2;i++){
   const prompt=el('summons');
   await until('invitation '+i,()=>!prompt.hidden&&prompt.querySelector('bdi').textContent==='Partner');
   const r=prompt.getBoundingClientRect();
   if(Math.abs(r.left+r.width/2-innerWidth/2)>2||Math.abs(r.top+r.height/2-innerHeight/2)>2)throw Error('Invitation off center '+JSON.stringify([r.left,r.top,r.width,r.height,innerWidth,innerHeight]));
   prompt.querySelector('[data-reply=yes]').click()
  }
  await until('party and friend',()=>society.people.some(m=>m.friend&&m.tag===partner.tag)&&partyMate(partner)&&el('inspectCard').dataset.side==='party');
  await step('social');
  socialSend('leave');
  await until('party left',()=>!society.party);
  for(const [gate,mode] of [[4,'tower'],[1,'arena'],[2,'siege'],[0,'duel'],[1,'arena']]){
   el('way'+gate).click();
   let trace=0;
   await until(mode+' gate',()=>{
    if(el('passage').open&&el('joinGate'))return true;
    if(Date.now()>trace){
     trace=Date.now()+10000;
     fetch('/walk',{method:'POST',body:JSON.stringify({mode,x:me.x,z:me.z,route:walkRoute?.gate?.mode,
      goal:walkRoute?.points[0],focus:document.activeElement?.id,hidden:document.hidden,gameTime:w.time,frames:time,maxPause})})
    }
    return false
   });
   if(mode==='tower'){
    const floors=el('passage').querySelectorAll('[data-floor]');
    if(townPlan.gateAt(me,.55)?.mode!=='tower'||floors.length!==7||floors[0].disabled||
     floors[0].getAttribute('aria-pressed')!=='true'||[...floors].slice(1).some(b=>!b.disabled))throw Error('Tower gate or locks');
    if(el('joinGate').getBoundingClientRect().bottom>innerHeight)throw Error('Tower entry clipped')
   }
   if(mode==='siege')document.querySelector('[data-team="1"]').click();
   el('joinGate').click();
   await until(mode+' entry',()=>online&&w.mode===mode&&document.querySelectorAll('#skills button').length===7);
   if(!el('kpOpen').getBoundingClientRect().width)throw Error('Missing KP on '+mode);
   if(mode==='siege'){
    await until('capture points',()=>el('wildHolds')?.querySelectorAll('span').length===5);
    if(el('wildLine')||el('chartBtn')||el('front').getBoundingClientRect().left<innerWidth*.5)throw Error('World viewport blocked');
    el('wildHolds').click();
    if(!el('worldBook').open)throw Error('Atlas inaccessible');
    const atlasClosed=closed(el('worldBook'));
    el('worldBook').close();await atlasClosed
   }
   if(mode==='arena'||mode==='tower'){
    // Wait for the first live snapshot in the new room. A transfer packet
    // alone is not sufficient evidence that the new input stream is ready.
    const stamp=w.time;
    await until(mode+' fresh frame',()=>w.time>stamp+.12&&!me.dead&&!me.lock&&!me.frozen&&!me.cd[5]&&!panel)
   }
   if(mode==='tower'){
    await until('tower render',()=>{
     const meter=el('spireMeter');
     return meter?.offsetWidth>0&&meter.querySelector('[role=progressbar]')?.getAttribute('aria-valuemax')==='18'&&
      meter.querySelector('.spirePips')?.childElementCount===18&&meter.querySelector('b')?.textContent===''&&
      w.contest.floor===1&&spireVertices>0&&spireWalls.length===24&&spireStorey===1&&spireFXFrames>=2&&new Set(w.players.filter(p=>p.kind===5).map(p=>p.beast)).size===5
    });
    if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('Tower WebGL error');
    document.querySelectorAll('#skills button')[5].dispatchEvent(new PointerEvent('pointerdown',{pointerId:7}));
    await until('tower guard',()=>me.shield>0||me.cd[5]>0)
   }
   if(mode==='arena'){
    document.querySelectorAll('#skills button')[5].dispatchEvent(new PointerEvent('pointerdown',{pointerId:7}));
    await until('shield',()=>me.shield>0||me.cd[5]>0)
   }
   const timeAtEntry=w.time;
   // A duel with one entrant waits for the opponent and does not advance time.
   await until(mode+' simulation',()=>!gl.isContextLost()&&(mode==='duel'?w.players.length===1:w.time>timeAtEntry+.25));
   await step(mode,{maxTimerGapMs:maxPause});
   if(mode==='duel'){
    await until('opponent',()=>w.players.some(p=>p.name==='Partner'));
    const hp=me.hp;
    let hit=false;
    await until('two-player match',()=>{
     if(!online||gl.isContextLost())throw Error('Disconnected during duel');
     const match=w.contest;
     if(me.hp<hp)hit=true;
     if(match.champion)return true;
     if(match.point||w.time<match.start||me.lock||me.dead)return false;
     const rival=w.players.find(p=>p.name==='Partner');
     if(!rival||Math.hypot(me.x-rival.x,me.z-rival.z)>3.6)return false;
     const k=[6,2,1,4].find(i=>!me.cd[i]);
     if(k!==undefined)document.querySelectorAll('#skills button')[k].dispatchEvent(new PointerEvent('pointerdown',{pointerId:7}));
     return false
    });
    const {champion,round,score}=w.contest;
    if(!hit||w.players.find(p=>p.kills===2)?.name!==champion)throw Error('Combat or score mismatch');
    await until('visible duel result',()=>!el('front').hidden&&el('front').querySelector('.duelScore strong')?.textContent.includes(champion));
    await step('match',{champion,round,score})
   }
   el('quickMenu').click();el('exit').click();await until('city after '+mode,city)
  }
  sessionStorage.setItem('rejoin','1');
  await step('drop');
  await until('retry button',()=>!online&&el('gameRecovery')?.querySelector('button'));
  await step('retry');
  el('gameRecovery').querySelector('button').click()
 }catch(e){await step('failure',String(e).slice(0,300))}
 finally{clearInterval(monitor)}
})();
