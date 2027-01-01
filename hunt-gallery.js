// The field guide contains catalog metadata only. Awards and purchases remain
// separate server operations. Tracking never modifies a player's position.
globalThis.lootGuide=(()=>{
 const tr=(a,b)=>kaLocale==='tr'?a:b;
 const title=tr('Eşya rehberi','Item guide'),close=tr('Kapat','Close');
 const jobs=['Warrior','Assassin','Archer','Mage'],common=tr('Ortak','Shared');
 const grades=tr('Başlangıç|Seçkin|Nadir|Destansı|Efsanevi|Kadim','Initiate|Uncommon|Rare|Epic|Legendary|Mythic').split('|');
 const inks=['#b2ced9','#68e5b7','#7abaff','#d79eff','#ff9663','#ffe092'];
 const tags=tr('Tüm türler|Silah|Tam zırh|Aksesuar|Mühür|Zırh parçası','All types|Weapon|Full armor|Accessory|Seal|Armor piece').split('|');
 const slotNames=tr('Silah|Zırh|Kanat|Pelerin|Taç|Aura','Weapon|Armor|Wings|Cape|Crown|Aura').split('|');
 const modeNames=['Tower','World PvP','Trial',tr('KP mağazası','KP shop'),tr('Başlangıç','Starter')];
 const root=$('hud'),icon=document.createElement('button');icon.id='lootCompass';
 icon.setAttribute('aria-label',title);icon.title=title;icon.setAttribute('aria-haspopup','dialog');
 icon.innerHTML='<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M3 8Q10 5 18 11Q26 5 33 8V29Q26 26 18 31Q10 26 3 29Z" fill="#151c31" stroke="#f5cc8d" stroke-width="1.7"/><path d="M7 13L13 14M7 17L13 18M7 21L13 22M23 14L29 13M23 18L29 17M23 22L29 21M18 20V30" fill="none" stroke="#b48049" stroke-width="1.6"/><path fill="#ffdc91" d="M18 1L20 10L25 12L20 14L18 23L16 14L11 12L16 10Z"/><path d="M18 7L20 12L18 17L16 12Z" fill="white"/></svg>';
 const pin=document.createElement('button');pin.id='lootPin';pin.hidden=true;
 root.append(icon,pin);
 const d=document.createElement('dialog');d.id='lootGuide';d.dir='ltr';d.setAttribute('aria-label',title);document.body.append(d);
 const options=a=>a.map((v,i)=>'<option value="'+i+'">'+v+'</option>').join('');
 d.innerHTML='<div class="lgPanel"><header><strong>✧　'+title+'</strong><small id="lgOwned"></small><button id="lgExit" aria-label="'+close+'">×</button></header>'+
 '<div class="lgTools"><input id="lgSearch" type="search" aria-label="'+tr('Ara','Search')+'" placeholder="'+tr('Eşya veya yaratık ara','Search item or monster')+'">'+
 '<select id="lgType" aria-label="'+tr('Eşya türü','Item type')+'">'+options(tags)+'</select>'+
 '<select id="lgClass" aria-label="'+tr('Sınıf','Class')+'">'+options([tr('Tüm sınıflar','All classes'),...jobs,common])+'</select>'+
 '<select id="lgMode" aria-label="'+tr('Kaynak','Source')+'">'+options([tr('Tüm kaynaklar','All sources'),...modeNames])+'</select>'+
 '<button id="lgMine" aria-pressed="false">'+tr('Bendekiler','Owned')+'</button></div>'+
 '<section id="lgStage"><div id="lgPortrait"></div><div id="lgSpecs" aria-live="polite"></div></section>'+
 '<div class="lgScale"><button id="lgPrev" aria-label="'+tr('Önceki','Previous')+'">‹</button><span>'+grades[0]+'</span><i></i><b id="lgIndex"></b><i></i><span>'+grades[5]+'</span><button id="lgNext" aria-label="'+tr('Sonraki','Next')+'">›</button></div>'+
 '<div id="lgRail"></div></div>';
 const rail=$('lgRail'),stage=$('lgStage'),specs=$('lgSpecs'),portrait=$('lgPortrait');
 const normalize=s=>s.toLowerCase().replaceAll('ı','i').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const floorTag=n=>tr('Kat ','Floor ')+n;
 const bridge=e=>e.mode===0?townPlan.gates[3]:e.mode===1?townPlan.gates[2]:e.mode===2?townPlan.gates[0]:townPlan.vendor;
 const heroes=e=>e.c<0?common:jobs[e.c];
 const collection=HuntItems.all.map(e=>{
  const [zone,num]=e.source.split('-'),id=+num;
  const mode=zone==='tower'?0:zone==='trial'?2:1,floor=Math.floor((id-101)/5)+1;
  const type=e.slot===3?2:e.slot===0?1:e.slot===-1?4:3;
  const site=mode===0?floorTag(floor)+' · '+Spire.floors[floor-1].title:mode===2?tr('Düello kapısı','Duel gate')+' · '+(id+1):id<=10?Wilds.get(id).zone:Wilds.grounds().filter(p=>p.id===id).length+tr(' av noktası',' hunting grounds');
  return {...e,id,mode,type,floor,site,label:e.slot===1?slotNames[3]:e.slot===2?tr('Toka','Brooch'):tags[type]}
 });
 function contents(){
  // KP purchases use one item ID with four class-specific meshes.
  const cls=+$('lgClass').value,job=cls>0&&cls<=4?cls-1:me.c;
  const shop=Atlas.catalog.filter(i=>i.enabled&&(i.tier||i.slot<=1)).map(i=>({
   code:'K'+i.id,id:i.id,store:i,c:job,mode:i.tier?3:4,type:i.slot===0?1:i.slot===1?5:3,
   label:slotNames[i.slot],name:skinTitle(i,job),grade:Math.floor(i.tier/2),
   site:houseName(i.tier),enemy:'',hp:0
  }));
  return [...collection,...shop].sort((a,b)=>a.grade-b.grade||(a.store?1:0)-(b.store?1:0)||(a.store?a.store.price-b.store.price:a.hp-b.hp))
 }
 const has=e=>e.store?wallet.owned.includes(e.id):!!daggerHunt.owned(e.code);
 let rows=[],selected=0,mine=false,tracked=null,dragOrigin=null,lastHint=0,locked=false;
 function art(e){
  if(e.store)return '<div class="lgCoin">'+engraving(e.store,e.c)+'</div>';
  const armor=e.slot===3,seal=e.slot===-1,wing=e.slot===1,clasp=e.slot===2;
  const file=wing||seal?'Sig':clasp?'Trial':armor?e.pair[0]+(e.n>5?'2':'1'):e.code[0]+'X';
  const w=wing?1:seal?7:5,h=wing?1.48:seal?4.38:armor||clasp?1:2;
  const x=wing?0:((e.n-1)%w)/(w-1),y=wing||armor||clasp?0:seal?.923:e.n>5?1:0;
  const ratio=wing?2.21:seal?.94:clasp?.60:armor?.4:e.c===1?1:.60;
  return '<span class="lgPlate" style="--ratio:'+ratio+';background-image:url(hunt-plates/'+file+'.webp);background-size:'+w*100+'% '+h*100+'%;background-position:'+x*100+'% '+y*100+'%"></span>'
 }
 function address(e){
  if(e.mode===1){
   const p=destination(e);
   return e.site+'　·　X '+Math.round(p.x)+'　Z '+Math.round(p.z)
  }
  return e.site
 }
 function destination(e){
  if(e.mode!==1)return bridge(e);
  if(e.id<=10)return w?.war?.lairs?.[e.id-1]||Wilds.get(e.id);
  const local=w?.mode==='siege'?me:{x:0,z:0};
  return Wilds.grounds().filter(p=>p.id===e.id).sort((a,b)=>Math.hypot(a.x-local.x,a.z-local.z)-Math.hypot(b.x-local.x,b.z-local.z))[0]
 }
 function show(i,align=true){
  if(!rows.length)return;
  selected=Math.max(0,Math.min(rows.length-1,i));
  const e=rows[selected],owned=has(e),job=heroes(e),ink=inks[e.grade];
  d.style.setProperty('--light',ink);
  const old=rail.querySelector('[aria-pressed="true"]');
  if(old)old.setAttribute('aria-pressed','false');
  rail.children[selected].setAttribute('aria-pressed','true');
  const active=rail.children[selected];
  if(align)rail.scrollLeft=active.offsetLeft-rail.clientWidth/2+active.offsetWidth/2;
  $('lgPrev').disabled=selected===0;$('lgNext').disabled=selected===rows.length-1;
  $('lgIndex').textContent=(selected+1)+' / '+rows.length;
  portrait.innerHTML='<div class="lgOrbit"></div>'+art(e)+'<small>'+e.code+'</small>';
  const note=e.store?(e.mode===4?tr('Karakterle birlikte gelir','Included at creation'):tr('Arven · KP ile alınır','Arven · Buy with KP')+'　·　'+cost(e.store.price)):
   tr('Yalnızca avdan düşer · Satın alınamaz','Hunt only · Not for sale');
  const route=e.store?e.mode===4?tr('Başlangıç ekipmanı','Starter gear'):tr('Şehir · Arven','City · Arven'):modeNames[e.mode];
  const action=inTown()?(e.store?tr('Arven’e yürü','Walk to Arven'):tr('Kapıya yürü','Walk to gate')):tr('Hedefi işaretle','Track target');
  const lockedFloor=e.mode===0&&e.floor>Spire.unlocked(typeof spirePractice!=='undefined'&&spirePractice?spirePractice.counts:wallet.towerKills);
  const extra=e.slot===3?tr('Miğfer, gövde, omuzlar, kolluklar, çizme ve pelerin','Helm, chest, shoulders, bracers, boots and mantle'):e.mode===3?tr('Doğrudan para ile satılmaz. KP gerekir.','No direct cash purchase. Requires KP.'):e.slot===-1?tr('Koleksiyon mührü','Collection seal'):e.store?'':tr('Yerdeki eşyaya yaklaş ve ilk sen dokun.','Get close and tap the drop first.');
  const paired=e.pair||(!e.store&&HuntItems.outfits.get(e.source)?.code);
  specs.innerHTML='<div class="lgBadge">'+grades[e.grade]+'　·　'+job+'　/　'+e.label+'</div><h2>'+e.name+'</h2>'+
   '<div class="lgTarget"><b>'+route+(e.enemy?'　·　'+e.enemy:'')+'</b><small>'+(e.hp?e.hp.toLocaleString(kaLocale)+' HP　·　':'')+address(e)+(lockedFloor?tr(' · Kilitli',' · Locked'):'')+'</small></div>'+
   '<div class="lgPrice">'+note+'</div><small class="lgExtra">'+extra+'</small>'+
   '<div class="lgActions">'+(e.mode===4?'':'<button id="lgTrack">'+action+'　↗</button>')+
   (paired?'<button id="lgPair">'+(e.pair?tags[1]:tags[2])+'　⇄</button>':'')+
   (owned?'<span>✓ '+tr('Sende','Owned')+'</span>':'')+'</div>';
  if($('lgTrack'))$('lgTrack').onclick=()=>followItem(e);
  if($('lgPair'))$('lgPair').onclick=()=>{clearFilters();refresh(paired)};
  if(owned&&!e.store&&e.slot>=0&&(e.c<0||e.c===me.c)&&daggerHunt.canWear()){
   const b=document.createElement('button');b.textContent=daggerHunt.worn(e.code)?tr('Çıkar','Remove'):tr('Kuşan','Equip');
   b.onclick=()=>{b.disabled=true;daggerHunt.wear(e.code);setTimeout(()=>b.disabled=false,1400)};
   specs.querySelector('.lgActions').prepend(b)
  }
 }
 function clearFilters(){
  for(const id of ['lgType','lgClass','lgMode'])$(id).value=0;
  $('lgSearch').value='';mine=false;$('lgMine').setAttribute('aria-pressed','false')
 }
 function refresh(prefer){
  const q=normalize($('lgSearch').value.trim()),a=+$('lgClass').value,b=+$('lgMode').value,t=+$('lgType').value;
  rows=contents().filter(e=>(!a||(a===5?e.c===-1:e.c===a-1))&&(!b||e.mode===b-1)&&(!t||e.type===t)&&(!mine||has(e))&&
   normalize([e.name,e.enemy,e.site,e.code,heroes(e),modeNames[e.mode],e.label].join(' ')).includes(q));
  $('lgOwned').textContent=collection.filter(has).length+' / '+collection.length+'　'+tr('ganimet','drops');
  rail.innerHTML=rows.map((e,i)=>'<button style="--stone:'+inks[e.grade]+'" data-card="'+i+'" aria-label="'+e.code+' · '+e.name+'"><div>'+art(e)+'</div><span>'+e.name+'</span><small>'+heroes(e)+(has(e)?' ✓':'')+'</small></button>').join('');
  if(!rows.length){
   selected=0;
   portrait.innerHTML='';specs.innerHTML='<h2>'+tr('Eşya bulunamadı','No matches')+'</h2><button id="lgClear">'+tr('Filtreleri temizle','Clear filters')+'</button>';
   $('lgClear').onclick=()=>{clearFilters();refresh()};$('lgIndex').textContent='0 / 0';
   $('lgPrev').disabled=$('lgNext').disabled=true;return
  }
  show(Math.max(0,rows.findIndex(e=>e.code===prefer)))
 }
 function followItem(e){
  d.close();tracked=e;lastHint=0;
  if(inTown()&&!crossingGate){
   stopTown();atGate=null;
   const g=bridge(e);
   const preview=e.store&&e.c===me.c&&online&&!touring;
   const view=preview?{pick:e.id,section:e.store.slot,angle:e.store.looks[e.c].previewPose,whole:false,scroll:0}:null;
   if(e.store&&townPlan.nearVendor(me)){merchantIntent=view;openMerchant();return}
   walkToGate(g);if(walkRoute)merchantIntent=view;notifyInput?.()
  }
  guide()
 }
 function guide(){
  const e=tracked;
  if(!e||!me||!w){pin.hidden=true;return}
  if(performance.now()-lastHint<160)return;
  lastHint=performance.now();
  let goal=null,caption=e.enemy||'Arven';
  if(inTown()){goal=bridge(e);caption=e.store?'Arven':e.mode===2?tr('Düello','Duel'):modeNames[e.mode]+(e.mode===0?' · '+floorTag(e.floor):'')}
  else if(w.mode==='siege'&&e.mode===1||w.mode==='tower'&&e.mode===0&&w.contest.floor===e.floor){
   const candidates=w.players.filter(q=>q.beast===e.id&&!q.dead).sort((a,b)=>dist(me,a)-dist(me,b));
   goal=candidates[0]||(e.mode===1?destination(e):null);
   if(!goal)caption+=' · '+tr('Yeniden doğuyor','Respawning')
  }else if(w.mode!=='trial'||e.mode!==2||w.trial?.index!==e.id){
   caption=tr('Şehre dön','Return to city')+' · '+modeNames[e.mode]+(e.mode===0?' '+floorTag(e.floor):'')
  }
  let arrow='';
  if(goal){
   const x=goal.x-me.x,z=goal.z-me.z;
   const angle=Math.atan2(x,z)-yaw;
   arrow='<i style="transform:rotate('+(-angle)+'rad)">↑</i> ';
   caption+=' · '+Math.round(Math.hypot(x,z))+' m'
  }
  const value=arrow+caption+'　×';
  if(pin.innerHTML!==value)pin.innerHTML=value;
  pin.hidden=false
 }
 function reset(){tracked=null;pin.hidden=true;d.close();clearFilters();rail.replaceChildren();portrait.replaceChildren();specs.replaceChildren();rows=[]}
 pin.onclick=()=>{tracked=null;pin.hidden=true;if(inTown()){walkRoute=null;merchantIntent=null}};
 $('lgExit').onclick=()=>d.close();
 icon.onclick=()=>{
  if(!me||panel||d.open||forgeOpen())return;
  keys={};queue=[];stopOrbit();if(phone)releasePad();if(inTown())stopTown();if(marching)setMarch(false);
  root.classList.remove('open','slim');d.showModal();refresh(rows[selected]?.code)
 };
 $('lgPrev').onclick=()=>show(selected-1);$('lgNext').onclick=()=>show(selected+1);
 for(const id of ['lgType','lgMode','lgClass'])$(id).onchange=()=>refresh();
 $('lgSearch').oninput=()=>refresh();
 $('lgMine').onclick=()=>{mine=!mine;$('lgMine').setAttribute('aria-pressed',mine);refresh()};
 d.onkeydown=e=>{
  e.stopPropagation();
  if(['INPUT','SELECT'].includes(e.target.tagName))return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();show(selected+(e.key==='ArrowRight'?1:-1))}
 };
 rail.onclick=ev=>{const b=ev.target.closest('[data-card]');if(b&&!locked)show(+b.dataset.card)};
 rail.onwheel=ev=>{if(Math.abs(ev.deltaY)>Math.abs(ev.deltaX)){ev.preventDefault();rail.scrollLeft+=ev.deltaY}};
 for(const node of [stage,rail]){
  node.onpointerdown=ev=>{
   if(ev.target.closest('#lgSpecs')||ev.button!==0)return;
   locked=false;dragOrigin={x:ev.clientX,y:ev.clientY,pos:rail.scrollLeft,id:ev.pointerId}
  };
  node.onpointermove=ev=>{
   if(!dragOrigin||ev.pointerId!==dragOrigin.id)return;
   const dx=ev.clientX-dragOrigin.x;
   if(Math.abs(dx)>8&&!locked){node.setPointerCapture(ev.pointerId);locked=true}
   if(node===rail&&locked)rail.scrollLeft=dragOrigin.pos-dx
  };
  node.onpointerup=ev=>{
   if(!dragOrigin)return;
   const dx=ev.clientX-dragOrigin.x;
   if(node===stage&&Math.abs(dx)>32)show(selected+(dx<0?1:-1));
   dragOrigin=null;setTimeout(()=>locked=false,0)
  };
  node.onpointercancel=()=>{dragOrigin=null;locked=false}
 }
 return {guide,reset,get destination(){return tracked},sync(){if(d.open)refresh(rows[selected]?.code)}}
})();
