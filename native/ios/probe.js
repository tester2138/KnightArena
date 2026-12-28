// Served only by the simulator fixture. Exercise the compiled page and real socket handlers.
(async()=>{
 const el=id=>document.getElementById(id);
 const step=(step,detail)=>fetch('/probe',{method:'POST',body:JSON.stringify({step,detail})});
 const pause=ms=>new Promise(ok=>setTimeout(ok,ms));
 async function until(label,fn){
  const end=Date.now()+60000;
  while(!fn()){
   if(Date.now()>end)throw Error(label+' '+[el('error'),el('mode'),el('loadStage')].map(x=>x?.textContent?.slice(0,100)).join(' '));
   await pause(100)
  }
 }
 try{
  if(location.pathname==='/mobile.html'){
   await restore;
   if(!el('known').hidden){el('resume').click();return}
   if(!el('auth').hidden)await step('logout');
   return
  }
  const city=()=>online&&kaReady&&w?.mode==='city'&&!touring&&me?.name==='Pilot'&&
    w.players.some(p=>p.name==='Partner')&&!el('hud').hidden&&!el('arrival')&&!gl.isContextLost();
  await until('city',city);
  if(sessionStorage.getItem('rejoin')){
   await step('returned');
   el('quickMenu').click();el('exit').click();return
  }
  await until('touch HUD',()=>el('stick').getBoundingClientRect().width>60&&innerWidth>innerHeight);
  await step('city',innerWidth+'x'+innerHeight);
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
  form.closest('dialog').close();el('company').close();
  await step('report');
  for(const [gate,mode] of [[1,'arena'],[2,'siege'],[0,'duel']]){
   el('way'+gate).click();
   await until(mode+' gate',()=>el('passage').open&&el('joinGate'));
   if(mode==='siege')document.querySelector('[data-team="1"]').click();
   el('joinGate').click();
   await until(mode+' entry',()=>online&&w.mode===mode&&document.querySelectorAll('#skills button').length===7);
   if(mode==='arena'){
    document.querySelectorAll('#skills button')[5].dispatchEvent(new PointerEvent('pointerdown',{pointerId:7}));
    await until('shield',()=>me.shield>0||me.cd[5]>0)
   }
   const timeAtEntry=w.time;
   // A duel with one entrant waits for the opponent and does not advance time.
   await until(mode+' simulation',()=>!gl.isContextLost()&&(mode==='duel'?w.players.length===1:w.time>timeAtEntry+.25));
   await step(mode);
   el('quickMenu').click();el('exit').click();await until('city after '+mode,city)
  }
  sessionStorage.setItem('rejoin','1');
  await step('drop');
  await until('retry button',()=>!online&&el('gameRecovery')?.querySelector('button'));
  await step('retry');
  el('gameRecovery').querySelector('button').click()
 }catch(e){await step('failure',String(e).slice(0,300))}
})();
