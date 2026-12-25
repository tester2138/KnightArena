// This module runs at build time, exclusively in preview. Reuse the full
// combat simulation with no auth, durable economy or network client.
exports.isolate=(html,version)=>{
 const policy='<meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="connect-src &#39;self&#39;; form-action &#39;none&#39;">';
 return html.replace(/<script>window.arenaSocket=.*?<\/script>/,'')
  .replace('<meta charset="utf-8">','<meta charset="utf-8">'+policy)
  .replace('<title>','<title>TEST · '+version.slice(0,7)+' · ')
  .replace('<body>',()=>'<body><script>window.addEventListener("error",e=>{const box=document.createElement("pre");box.style="position:fixed;inset:0;z-index:10000000;white-space:pre-wrap;color:white;background:#111";box.textContent=e.error?.stack||e.message;document.body.append(box)})</script>')
};
function practice(){
 const query=new URLSearchParams(location.search),b=Wilds.beasts.find(b=>b.name===query.get('boss'))||Wilds.beasts[0];
 const mode=['city','arena','duel'].includes(query.get('mode'))?query.get('mode'):'siege';
 const back='/landscapes.html?boss='+b.name;
 mute=true;selected=2;
 if(mode==='city'){startTour()}
 else{
  game=world(mode);w=game.w;me=game.add('Voyager',2);uid=me.id;me.team=1;
  game.bind(me,'rehearsal');game.spawn(me,true);resetRoom();
  if(w.war){
   prepareTerritories();prepareValley();$('hud').classList.add('warring');
   const boss=game.front.wild.hosts[b.id-1];
   const a=b.id===8?Math.PI:Math.round(Math.atan2(b.x,b.z)*4/Math.PI)*Math.PI/4;
   me.x=b.x-12*Math.sin(a);me.z=b.z-12*Math.cos(a);
   me.peace=0;target=boss.id;me.yaw=a;
   if(query.has('finish'))boss.hp=1
  }else if(mode==='duel'){
   const peer=game.add('Rival',1);peer.team=-1;game.spawn(peer,true);target=peer.id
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
// Preview /game is the same offline tour offered on the sign-in page.
exports.city=page=>{
 const start='requestAnimationFrame(frame);if(window.arenaSocket)startSession(true)';
 if(!page.includes(start))throw Error('Tour hook missing');
 return page.replace(start,()=>`
  let choice=2;  try{choice=Number(sessionStorage.getItem('demoClass')??2)}catch{}
  if(Number.isInteger(choice)&&choice>=0&&choice<4)selected=choice;
  startTour();
  exitWorld=()=>location.assign('/');
  requestAnimationFrame(frame);`);
};
