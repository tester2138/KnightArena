// This module runs at build time, exclusively in preview. Reuse the full
// combat simulation with no auth, durable economy or network client.
exports.isolate=(html,version)=>{
 const policy='<meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="connect-src &#39;self&#39;; form-action &#39;none&#39;">';
 return html.replace(/<script>window.arenaSocket=.*?<\/script>/,()=>'<script>'+startTour+'</script>')
  .replace('<meta charset="utf-8">','<meta charset="utf-8">'+policy)
  .replace('<title>','<title>TEST · '+version.slice(0,7)+' · ')
  .replace('<body>',()=>'<body><script>window.addEventListener("error",e=>{const box=document.createElement("pre");box.style="position:fixed;inset:0;z-index:10000000;white-space:pre-wrap;color:white;background:#111";box.textContent=e.error?.stack||e.message;document.body.append(box)})</script>')
};
function startTour(){
 cancelDemo();touring=true;
 game=world('city');w=game.w;me=game.add(kaUI.tour,selected);uid=me.id;
 game.spawn(me);yaw=me.yaw;resetRoom();prepareTown();
 $('menu').hidden=true;$('hud').classList.add('touring');
 $('identity').textContent=kaUI.tour;$('exit').textContent=kaText('Giriş yap')
}
function practice(){
 const query=new URLSearchParams(location.search),b=Wilds.beasts.find(b=>b.name===query.get('boss'))||Wilds.beasts[0];
 const mode=['city','arena','duel','tower'].includes(query.get('mode'))?query.get('mode'):'siege';
 const back='/landscapes.html?boss='+b.name;
 mute=true;selected=2;
 const floor=Math.min(7,Math.max(1,parseInt(query.get('floor'),10)||1));
 spirePractice=({stage})=>{
  query.set('mode','tower');query.set('floor',stage);query.delete('ready');
  location.search=query
 };
 // Isolated fixtures only. No account or persistent writes.
 const highest=Math.max(1,Math.min(7,Number(query.get('unlocked'))||1));
 spirePractice.counts=Spire.floors.map(b=>b.floor<highest?b.goal:b.floor===highest&&query.has('partial')?3:0);
 if(mode==='city'){
  startTour();
  // Only this isolated practice page can synthesize other players. No account, socket or save.
  if(query.has('social')){
   const king=Object.assign(game.add('Solenne',0),{x:1.6,z:9,level:20,seat:1,tag:'A00000000001'});
   const pal=Object.assign(game.add('Kael',1),{x:-1.5,z:8,level:17,seat:2,tag:'A00000000002'});
   const state={you:'A00000000003',people:[],recent:[]};
   const profile=q=>({...q,mode:'city',available:true,invite:!state.party?.members.some(m=>m.tag===q.tag)});
   touring=false;online=true;
   $('hud').hidden=false;$('hud').classList.remove('touring');
   const sync=()=>socialPacket({social:structuredClone(state)});
   marketSend=({social:b})=>{
    if(!b)return;
    const q=[king,pal].find(p=>p.tag===b.tag);
    if(b.op==='card'&&q)return socialPacket({profiles:[{...profile(q),...state.people.find(p=>p.tag===b.tag)}]});
    if(b.op==='request'&&q)state.people.push({...profile(q),pending:'out'});
    if(b.op==='invite'&&q)state.party={id:'demo',leader:state.you,members:[{...me,tag:state.you},profile(q)]};
    if(b.op==='accept'||b.op==='reject')state.people=b.op==='accept'?[{...profile(pal),friend:true}]:[];
    if(b.op==='join')state.party={id:'demo',leader:king.tag,members:[profile(king),{...me,tag:state.you}]};
    if(b.op==='join'||b.op==='decline')state.invite=null;
    queueMicrotask(sync)
   };
   if(query.get('social')==='receive'){
    state.invite={token:'demo-party',leader:profile(king)};
    state.people=[{...profile(pal),pending:'in'}]
   }
   sync()
  }
 }
 else{
  game=world(mode,mode==='tower'?{floor}:undefined);w=game.w;me=game.add('Voyager',2);uid=me.id;me.team=1;
  game.bind(me,'rehearsal');game.spawn(me,true);
  if(mode==='tower')w.contest.counts[uid]=spirePractice.counts[floor-1];
  if(mode==='tower'&&query.has('ready')){
   const remaining=query.get('ready')==='last'?1:0;
   w.contest.counts[uid]=Spire.floors[floor-1].goal-remaining
  }
  resetRoom();
  if(mode==='tower'){
   me.x=0;me.z=17;me.yaw=Math.PI;target=1;
   if(query.has('finish'))w.players[0].hp=1
  }else if(w.war){
   prepareTerritories();prepareValley();$('hud').classList.add('warring');
   const boss=game.front.wild.hosts[b.id-1];
   const a=b.id===8?Math.PI:Math.round(Math.atan2(b.x,b.z)*4/Math.PI)*Math.PI/4;
   me.x=b.x-12*Math.sin(a);me.z=b.z-12*Math.cos(a);
   me.peace=0;target=boss.id;me.yaw=a;
   if(query.has('finish'))boss.hp=1
  }else if(mode==='duel'){
   const peer=game.add('Rival',1);peer.team=-1;game.spawn(peer,true);target=peer.id
  }
  // No network, account or reward writer in the fixture. Production never includes this function.
  if(query.has('treasure')&&mode==='tower'){
   const example=HuntItems.byCode.get(query.get('treasure'))||HuntItems.byCode.get('W04');
   const ui=globalThis.daggerHunt;
   const bag={loot:{},huntLook:['','','','']};
   const item={id:'sample',x:me.x+1.26,z:me.z-2.1,code:example.code,until:Date.now()+90000};
   let taken=false;
   me.c=selected=Math.max(0,example.c);me.hp=classes[me.c][2];me.peace=1000;
   const show=()=>ui.receive({ground:taken?[]:[item],clock:Date.now()});
   ui.join(true,b=>{
    if(b.pickup===item.id&&!taken){
     if(Date.now()>=item.until)return ui.receive({huntStatus:'gone',drop:item.id});
     if(Math.hypot(me.x-item.x,me.z-item.z)>3.5)return ui.receive({huntStatus:'closer',drop:item.id});
     taken=true;bag.loot[item.code]=1;ui.update(bag);show();ui.receive({huntStatus:'taken',item:item.code,drop:item.id})
    }else if(taken&&b.wearHunt===item.code&&example.slot>=0){
     bag.huntLook[example.slot]=bag.huntLook[example.slot]?'':item.code;
     me.huntSkin=bag.huntLook.join('');ui.update(bag);
    }
   });
   ui.update(bag);show();
   const bagButton=document.createElement('button');bagButton.textContent='◆ Loot';
   bagButton.style='position:fixed;z-index:5000;top:30%;left:10px;background:#111c2a;padding:10px;color:wheat';
   bagButton.onclick=()=>ui.open();document.body.append(bagButton)
  }

  yaw=me.yaw;lastEvent=0;
  $('menu').hidden=true;$('hud').hidden=false;skillBelt()
 }
 exitWorld=()=>location.assign(back);
 const home=document.createElement('a');home.href=back;
 home.style='position:fixed;z-index:999999;left:8px;bottom:8px;padding:5px 10px;background:#071122;color:#ffdb8f;border:1px solid #d9ad67;font:600 11px system-ui';
 home.textContent=document.title.split(' · ').slice(0,2).join(' · ')+'   /   GALLERY';
 document.body.append(home);
 window.practiceStep=dt=>{
  if(!dt||touring)return;
  const steps=Math.ceil(dt/.025);
  for(let i=0;i<steps;i++)game.tick(dt/steps,{[uid]:control()});
  const sequence=lastEvent;events();
  if(lastEvent!==sequence){
   const rows=w.events.filter(e=>e.n>sequence&&e.killId&&shareOf(e)>0);
   for(const e of rows)wallet.wallet=String(Number(wallet.wallet)+shareOf(e));
   if(rows.length)awardReceipts(rows)
  }
 };
 requestAnimationFrame(frame)
}
exports.play=page=>{
 const start='requestAnimationFrame(frame);if(window.arenaSocket)startSession(true)';
 const tick="if(w.mode==='city'&&touring)tourTick(dt);";
 if(!page.includes(start)||!page.includes(tick))throw Error('Practice hooks missing');
 return page.replace(start,()=> '('+practice+')()').replace(tick,tick+'else window.practiceStep(dt);')
};
// Only the isolated preview form can start a roster rehearsal.
function previewEntry(){
 let state;
 try{state=sessionStorage.getItem('rosterPreview')}catch{}
 if(!['existing','new'].includes(state)){accountHome();return false}
 entryRoster={account:'Dawn',slots:[state==='new'?null:1,null,null]};
 return true
}
exports.city=page=>{
 const start='requestAnimationFrame(frame);if(window.arenaSocket)startSession(true)';
 const guard='if(globalThis.arenaSocket && !await requireAccount())return;';
 if(!page.includes(start)||!page.includes(guard))throw Error('Preview account hook missing');
 return page.replace(guard,()=>`if(!(${previewEntry})())return;`)
  .replace(start,'requestAnimationFrame(frame);await openRoster(startTour);');
};
