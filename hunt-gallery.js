// The field guide contains catalog metadata only. Awards and purchases remain
// separate server operations. Tracking never modifies a player's position.
globalThis.lootGuide=(()=>{
 const tr=(a,b)=>kaLocale==='tr'?a:b;
 const title=tr('Eşya rehberi','Item guide'),close=tr('Kapat','Close');
 const jobs=['Warrior','Assassin','Archer','Mage'],common=tr('Ortak','Shared');
 const grades=tr('Başlangıç|Seçkin|Nadir|Destansı|Efsanevi|Kadim','Initiate|Uncommon|Rare|Epic|Legendary|Mythic').split('|');
 const inks=['#b2ced9','#68e5b7','#7abaff','#d79eff','#ff9663','#ffe092'];
 const tags=tr('Tüm türler|Silah|Tam zırh|Aksesuar|Mühür|Zırh parçası','All types|Weapon|Full armor|Accessory|Seal|Armor piece').split('|');
 const parts=tr('Miğfer|Gövde|Omuzlar|Kolluklar|Çizme|Pelerin','Helm|Chest|Shoulders|Bracers|Boots|Cloak').split('|');
 tags.push(...parts.map(p=>p+' · Set'));
 const slotNames=tr('Silah|Zırh|Kanat|Pelerin|Taç|Aura','Weapon|Armor|Wings|Cape|Crown|Aura').split('|');
 const modeNames=['Tower','World PvP','Trial',tr('KP mağazası','KP shop'),tr('Başlangıç','Starter')];
 const classesList=[tr('Tüm sınıflar','All classes'),...jobs,common];
 const root=$('hud'),icon=document.createElement('button');icon.id='lootCompass';
 icon.setAttribute('aria-label',title);icon.title=title;icon.setAttribute('aria-haspopup','dialog');
 icon.innerHTML='<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M3 8Q10 5 18 11Q26 5 33 8V29Q26 26 18 31Q10 26 3 29Z" fill="#151c31" stroke="#f5cc8d" stroke-width="1.7"/><path d="M7 13L13 14M7 17L13 18M7 21L13 22M23 14L29 13M23 18L29 17M23 22L29 21M18 20V30" fill="none" stroke="#b48049" stroke-width="1.6"/><path fill="#ffdc91" d="M18 1L20 10L25 12L20 14L18 23L16 14L11 12L16 10Z"/><path d="M18 7L20 12L18 17L16 12Z" fill="white"/></svg>';
 const pin=document.createElement('button');pin.id='lootPin';pin.hidden=true;
 root.append(icon,pin);
 const d=document.createElement('dialog');d.id='lootGuide';d.dir='ltr';d.setAttribute('aria-label',title);document.body.append(d);
 const options=a=>a.map((v,i)=>'<option value="'+i+'">'+v+'</option>').join('');
 d.innerHTML='<div class="lgPanel"><header><strong>✧　'+title+'</strong><div id="lgJobs">'+classesList.map((label,i)=>'<button data-job="'+i+'">'+label+'</button>').join('')+'</div><small id="lgOwned"></small><button id="lgExit" aria-label="'+close+'">×</button></header>'+
 '<div class="lgTools"><input id="lgSearch" type="search" aria-label="'+tr('Ara','Search')+'" placeholder="'+tr('Eşya veya yaratık ara','Search item or monster')+'">'+
 '<select id="lgType" aria-label="'+tr('Eşya türü','Item type')+'">'+options(tags)+'</select>'+
 '<select id="lgClass" aria-label="'+tr('Sınıf','Class')+'">'+options(classesList)+'</select>'+
 '<select id="lgMode" aria-label="'+tr('Kaynak','Source')+'">'+options([tr('Tüm kaynaklar','All sources'),...modeNames])+'</select>'+
 '<select id="lgRank" aria-label="'+tr('Nadirlik','Rarity')+'">'+options([tr('Tüm nadirlikler','All rarities'),...grades])+'</select>'+
 '<button id="lgMine" aria-pressed="false">'+tr('Bendekiler','Owned')+'</button></div>'+
 '<section id="lgStage"><div id="lgPortrait"></div><div id="lgSpecs" aria-live="polite"></div></section>'+
 '<div class="lgScale"><button id="lgPrev" aria-label="'+tr('Önceki','Previous')+'">‹</button><span>'+grades[0]+'</span><input id="lgSeek" type="range" min="0" value="0" aria-label="'+tr('Eşyalar arasında gez','Browse items')+'"><span>'+grades[5]+'</span><b id="lgIndex"></b><button id="lgNext" aria-label="'+tr('Sonraki','Next')+'">›</button></div>'+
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
  const shop=Atlas.catalog.filter(i=>i.enabled&&(i.tier||i.slot<=1)).flatMap(i=>
   (i.slot<2?[0,1,2,3]:[-1]).map(job=>({
    code:'K'+i.id+(job<0?'':'-'+jobs[job]),id:i.id,store:i,c:job,mode:i.tier?3:4,type:i.slot===0?1:i.slot===1?5:3,
    label:slotNames[i.slot],name:skinTitle(i,job<0?me.c:job),grade:Math.floor(i.tier/2),
    site:houseName(i.tier),enemy:i.tier?'Arven':''
   })));
  return [...collection,...shop].sort((a,b)=>a.grade-b.grade||(a.store?1:0)-(b.store?1:0)||(a.store?a.store.price-b.store.price:a.hp-b.hp))
 }
 const has=e=>e.store?wallet.owned.includes(e.id):!!daggerHunt.owned(e.code);
 let firstOpen=true,rows=[],selected=0,mine=false,tracked=null,dragOrigin=null,lastHint=0,locked=false;
 // Pixel boundaries follow the actual gutters, including nonuniform rows.
 const folios={
  W1:[[0,256,512,768,1024,1280,1536],[0,256,462,712,1024]],
  W2:[[0,280,561,841,1122,1402],[0,280,527,781,1122]],
  T1:[[0,256,512,768,1024,1280,1536],[0,256,512,768,1024]],
  T2:[[0,280,561,841,1122,1402],[0,280,561,841,1122]],
  X1:[[0,283,561,841,1122,1402],[0,263,558,780,1122]],
  X2:[[0,280,561,841,1123,1402],[0,275,561,784,1122]],
  PV1:[[0,229,458,690,916,1145,1374],[0,229,450,670,886,1145]],
  PV2:[[0,229,452,687,916,1145,1374],[0,218,445,658,887,1145]],
  PD1:[[0,229,458,687,916,1145,1374],[0,229,449,670,894,1145]],
  PD2:[[0,229,458,693,916,1145,1374],[0,226,450,673,896,1145]],
  PB1:[[0,229,458,688,916,1145,1374],[0,229,457,679,901,1145]],
  PB2:[[0,229,457,687,916,1145,1374],[0,226,450,669,890,1145]],
  PC1:[[0,229,453,695,916,1145,1374],[0,222,442,662,884,1145]],
  PC2:[[0,229,458,687,916,1145,1374],[0,226,450,668,890,1145]]
 };
 function plate(file,code,left,top,width,height,ratio){
  const x=width===1?0:left/(1-width),y=height===1?0:top/(1-height);
  return '<span class="lgPlate" data-piece="'+code+'" style="--ratio:'+ratio+';background-image:url(hunt-plates/'+file+'.webp);background-size:'+100/width+'% '+100/height+'%;background-position:'+x*100+'% '+y*100+'%"></span>'
 }
 function cell(sheet,col,row){
  const [x,y]=folios[sheet],w=x[col+1]-x[col],h=y[row+1]-y[row];
  return plate('folio'+sheet,'folio-'+sheet+'-'+col+'-'+row,x[col]/x.at(-1),y[row]/y.at(-1),w/x.at(-1),h/y.at(-1),w/h)
 }
 function art(e,part=-1){
  if(e.store){
   const {tier,slot}=e.store,side=tier>5?'2':'1';
   if(slot>=2)return cell('X'+side,(tier-1)%5,slot-2);
   return cell((slot?'T':'W')+side,tier>5?tier-6:tier,e.c)
  }
  if(part>=0&&e.slot===3)return cell('P'+e.code[0]+(e.n>5?'2':'1'),part,(e.n-1)%5);
  const armor=e.slot===3,seal=e.slot===-1,wing=e.slot===1,clasp=e.slot===2;
  const ranger=armor&&e.c===2;
  const file=ranger?'Rangers':wing||seal?'Sig':clasp?'Trial':armor?e.pair[0]+(e.n>5?'2':'1'):e.code[0]+'X';
  // Each source plate has its own row break. Project just the item's rectangle.
  const frame=(...rect)=>plate(file,e.code,...rect);
  const col=(e.n-1)%5,lower=e.n>5;
  if(wing)return frame(0,0,1,.692,2.18);
  if(seal)return frame((e.n-1)/7,.701,1/7,.226,.94);
  if(clasp)return frame(col/5,.09,.2,.77,.78);
  if(armor){
   if(ranger)return lower?frame(col/5,.456,.2,.492,.406):frame(col/5,0,.2,.456,.438);
   const trim=e.code==='C08'?.009:0;
   return frame(col/5+trim,0,.2-2*trim,1,.4-4*trim)
  }
  const split=[.462,.467,.443,.467][e.c],ratio=[1.5,2.5,1.5,1.5][e.c];
  const height=lower?1-split:split;
  return frame(col/5,lower?split:0,.2,height,ratio*.2/height)
 }
 function sourceText(e){
  if(e.mode===4)return [tr('Başlangıç ekipmanı','Starter gear'),tr('Yeni bir ','Create a ')+heroes(e)+tr(' karakteri bu eşyayla başlar.',' to start with this item.')];
  if(e.mode===3)return [tr('Şehir · Arven','City · Arven'),tr('Arven’in mağazasında ','Look for the ')+e.site+tr(' koleksiyonunu aç.',' collection in Arven’s shop.')];
  if(e.mode===0)return [e.enemy+' · Tower',tr('Tower’ın '+e.floor+'. katında '+Spire.floors[e.floor-1].title+' bölgesinde savaş.','Fight on Floor '+e.floor+' of the Tower in '+Spire.floors[e.floor-1].title+'.')];
  if(e.mode===2)return [e.enemy+' · Trial',tr('Düello kapısından gir ve '+(e.id+1)+'. mücadeleyi seç.','Enter the Duel gate and choose challenge '+(e.id+1)+'.')];
  return [e.enemy+' · World PvP',e.id<=10?tr('Av bölgesi · ','Hunting ground · ')+e.site:e.site+tr(' · En yakınını haritada takip et.',' · Track the nearest one.')];
 }
 function destination(e){
  if(e.mode!==1)return bridge(e);
  if(e.id<=10)return w?.war?.lairs?.[e.id-1]||Wilds.get(e.id);
  const local=w?.mode==='siege'?me:{x:0,z:0};
  return Wilds.grounds().filter(p=>p.id===e.id).sort((a,b)=>Math.hypot(a.x-local.x,a.z-local.z)-Math.hypot(b.x-local.x,b.z-local.z))[0]
 }
 const studio=guideStudio();
 let railPart=-1,modelView=false,pairView=false;
 function inspectModel(e,other){
  const job=+$('lgClass').value;
  const c=e.c>=0?e.c:job>0&&job<=4?job-1:me.c;
  portrait.classList.remove('duo');
  const control=(id,label)=>'<button id="'+id+'">'+label+'</button>';
  portrait.innerHTML='<div class="lgOrbit"></div><canvas tabindex="0" id="lgModel" aria-label="'+
   e.name+' · '+jobs[c]+' · '+tr('Döndürmek için sürükle','Drag to rotate')+'"></canvas>'+
   '<div class="lgViewTools">'+control('lgArt',tr('Çizim','Art'))+
   (other?control('lgBoth',tr('Silah + zırh','Weapon + armor')):'')+'</div>'+
   '<div class="lgMotion">'+control('lgFlip',tr('Çevir','Turn'))+control('lgZoom',tr('Yakın','Zoom'))+
   control('lgRun',tr('Koş','Run'))+control('lgSwing',tr('Saldır','Attack'))+'</div>';
  const launch=()=>studio.open($('lgModel'),e,c,pairView);
  launch();
  $('lgArt').onclick=()=>{modelView=false;show(selected,false)};
  if(other){
   $('lgBoth').setAttribute('aria-pressed',pairView);
   $('lgBoth').onclick=()=>{pairView=!pairView;inspectModel(e,other)}
  }
  $('lgFlip').onclick=()=>studio.action('turn');
  $('lgZoom').onclick=()=>studio.action('zoom');
  const run=$('lgRun');
  let running=false;
  run.onclick=()=>{running=!running;run.setAttribute('aria-pressed',running);run.textContent=running?tr('Dur','Stop'):tr('Koş','Run');studio.action(running?1:0)};
  $('lgSwing').onclick=()=>{running=false;run.setAttribute('aria-pressed',false);run.textContent=tr('Koş','Run');studio.action(2)}
 }
 d.onclose=()=>{studio.close();modelView=false;pairView=false};
 function show(i,align=true,part=railPart){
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
  const seek=$('lgSeek');
  seek.max=rows.length-1;seek.value=selected;seek.disabled=rows.length<2;
  seek.setAttribute('aria-valuetext',e.name+' · '+grades[e.grade]);
  const paired=e.pair||(!e.store&&HuntItems.outfits.get(e.source)?.code);
  const other=paired&&HuntItems.byCode.get(paired);
  const switchPair=()=>{
   // Keep the chosen class, rarity and route while crossing the type filter.
   if(+$('lgType').value)$('lgType').value=e.pair?1:2;
   if(mine&&!has(other)){mine=false;$('lgMine').setAttribute('aria-pressed','false')}
   const query=normalize($('lgSearch').value.trim());
   if(!normalize([other.enemy,other.name,e.site,job,modeNames[e.mode]].join(' ')).includes(query))$('lgSearch').value='';
   refresh(paired)
  };
  studio.close();
  const wearable=e.slot!==-1;
  portrait.style.setProperty('--ember',e.store?ink:huntTint(e));
  portrait.classList.toggle('duo',!!other);
  portrait.innerHTML='<div class="lgOrbit"></div><div class="lgStars" aria-hidden="true">'+
   Array.from({length:3+e.grade*2},(_,j)=>'<i style="left:'+(14+j*29%73)+'%;bottom:'+(6+j*17%66)+'%;animation-delay:-'+(j*.67)+'s"></i>').join('')+
   '</div>'+(wearable?'<button id="lgTry">'+tr('3D Dene','Try in 3D')+'</button>':'')+art(e,part)+'<small>'+(part>=0?parts[part]:e.store?e.site:e.code)+'</small>'+
   (other?'<button id="lgMatch" aria-label="'+tr('Eşleşen eşya','Matching item')+' · '+other.name+'"><div>'+art(other)+'</div><span>'+other.name+'</span></button>':'');
  if(other)$('lgMatch').onclick=switchPair;
  if(wearable){
   if(modelView)inspectModel(e,other);
   else $('lgTry').onclick=()=>{modelView=true;pairView=false;inspectModel(e,other)}
  }
  const [route,detail]=sourceText(e);
  const note=e.mode===4?tr('Ücretsiz','Free'):e.mode===3?cost(e.store.price)+tr(' · Yalnızca KP ile alınır',' · KP only'):
   (e.pair?tr('Altı parça tek set olarak düşer','All six pieces drop as one set'):tr('Yalnızca avdan düşer','Hunt only'))+tr(' · Satın alınamaz',' · Not for sale');
  const action=inTown()?(e.store?tr('Arven’e yürü','Walk to Arven'):tr('Kapıya yürü','Walk to gate')):tr('Hedefi işaretle','Track target');
  const pieces=e.pair?'<div class="lgParts" role="group" aria-label="'+tags[2]+'">'+
   [tags[2],...parts].map((label,j)=>'<button data-part="'+(j-1)+'" aria-pressed="'+(part===j-1)+'" title="'+label+'"><div>'+art(e,j-1)+'</div><span>'+label+'</span></button>').join('')+'</div>':'';
  specs.scrollTop=0;
  specs.innerHTML='<div class="lgBadge">'+grades[e.grade]+'　·　'+job+'　/　'+e.label+'</div><h2>'+e.name+'</h2>'+
   '<div class="lgTarget"><b>'+route+'</b><small>'+detail+'</small></div>'+
   pieces+'<div class="lgPrice">'+note+'</div>'+
   '<div class="lgActions">'+(e.mode===4?'':'<button id="lgTrack">'+action+'　↗</button>')+
   (paired?'<button id="lgPair">'+(e.pair?tags[1]:tags[2])+'　⇄</button>':'')+
   (owned?'<span>✓ '+tr('Sende','Owned')+'</span>':'')+'</div>';
  for(const button of specs.querySelectorAll('[data-part]'))button.onclick=()=>{
   const index=+button.dataset.part;
   if(modelView){modelView=false;show(selected,false,index);return}
   portrait.querySelector(':scope > .lgPlate').outerHTML=art(e,index);
   portrait.querySelector('small').textContent=index<0?e.code:parts[index];
   for(const b of specs.querySelectorAll('[data-part]'))b.setAttribute('aria-pressed',b===button)
  };
  if($('lgTrack'))$('lgTrack').onclick=()=>followItem(e);
  if($('lgPair'))$('lgPair').onclick=switchPair;
  if(owned&&!e.store&&e.slot>=0&&(e.c<0||e.c===me.c)&&daggerHunt.canWear()){
   const b=document.createElement('button');b.textContent=daggerHunt.worn(e.code)?tr('Çıkar','Remove'):tr('Kuşan','Equip');
   b.onclick=()=>{b.disabled=true;daggerHunt.wear(e.code);setTimeout(()=>b.disabled=false,1400)};
   specs.querySelector('.lgActions').prepend(b)
  }
 }
 function clearFilters(){
  for(const id of ['lgType','lgClass','lgMode','lgRank'])$(id).value=0;
  $('lgSearch').value='';mine=false;$('lgMine').setAttribute('aria-pressed','false')
 }
 function refresh(prefer){
  const q=normalize($('lgSearch').value.trim()),a=+$('lgClass').value,b=+$('lgMode').value,t=+$('lgType').value;
  const rank=+$('lgRank').value;
  for(const tab of $('lgJobs').children)tab.setAttribute('aria-pressed',+tab.dataset.job===a);
  railPart=t>=6?t-6:!t?parts.findIndex(p=>normalize(p)===q):-1;
  rows=contents().filter(e=>(!a||e.c===-1||e.c===a-1)&&(!b||e.mode===b-1)&&(!t||(t>=6?e.type===2:e.type===t))&&(!rank||e.grade===rank-1)&&(!mine||has(e))&&
   normalize([e.name,e.enemy,e.site,e.code,heroes(e),modeNames[e.mode],e.label,e.pair?parts.join(' '):''].join(' ')).includes(q));
  $('lgOwned').textContent=collection.filter(has).length+' / '+collection.length+'　'+tr('ganimet','drops');
  const cards=a+'|'+railPart+'|'+rows.map(e=>e.code+':'+e.c+':'+Number(has(e))).join(',');
  if(rail.dataset.cards!==cards){
   rail.dataset.cards=cards;
   rail.innerHTML=rows.map((e,i)=>'<button style="--stone:'+inks[e.grade]+'" data-card="'+i+'" aria-label="'+e.code+' · '+e.name+'"><div>'+art(e,railPart)+'</div><span>'+e.name+'</span><small>'+(!a?heroes(e)+' · ':'')+(railPart>=0&&e.pair?parts[railPart]:e.label)+(has(e)?' ✓':'')+'</small></button>').join('');
  }
  if(!rows.length){
   studio.close();selected=0;$('lgSeek').disabled=true;$('lgSeek').value=0;$('lgSeek').removeAttribute('aria-valuetext');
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
   const preview=e.store&&(e.c<0||e.c===me.c)&&online&&!touring;
   const view=preview?{pick:e.id,section:e.store.slot,angle:e.store.looks[me.c].previewPose,whole:false,scroll:0}:null;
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
 function reset(){studio.close();modelView=pairView=false;firstOpen=true;delete rail.dataset.cards;tracked=null;pin.hidden=true;d.close();clearFilters();rail.replaceChildren();portrait.replaceChildren();specs.replaceChildren();rows=[]}
 pin.onclick=()=>{tracked=null;pin.hidden=true;if(inTown()){walkRoute=null;merchantIntent=null}};
 $('lgExit').onclick=()=>d.close();
 icon.onclick=()=>{
  if(!me||panel||d.open||forgeOpen())return;
  keys={};queue=[];stopOrbit();if(phone)releasePad();if(inTown())stopTown();if(marching)setMarch(false);
  if(firstOpen){$('lgClass').value=me.c+1;firstOpen=false}
  root.classList.remove('open','slim');d.showModal();refresh(rows[selected]?.code)
 };
 $('lgPrev').onclick=()=>show(selected-1);$('lgNext').onclick=()=>show(selected+1);
 $('lgSeek').oninput=ev=>show(+ev.target.value);
 $('lgJobs').onclick=ev=>{
  const job=ev.target.closest('[data-job]');
  if(job){$('lgClass').value=job.dataset.job;refresh(rows[selected]?.code)}
 };
 for(const id of ['lgType','lgMode','lgClass','lgRank'])$(id).onchange=()=>refresh(rows[selected]?.code);
 $('lgSearch').oninput=()=>refresh();
 $('lgMine').onclick=()=>{mine=!mine;$('lgMine').setAttribute('aria-pressed',mine);refresh(rows[selected]?.code)};
 d.onkeydown=e=>{
  e.stopPropagation();
  if(['INPUT','SELECT'].includes(e.target.tagName))return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();show(selected+(e.key==='ArrowRight'?1:-1))}
 };
 rail.onclick=ev=>{const b=ev.target.closest('[data-card]');if(b&&!locked)show(+b.dataset.card)};
 rail.onwheel=ev=>{if(Math.abs(ev.deltaY)>Math.abs(ev.deltaX)){ev.preventDefault();rail.scrollLeft+=ev.deltaY}};
 for(const node of [stage,rail]){
  node.onpointerdown=ev=>{
   if(ev.target.closest('#lgSpecs,.lgMotion,.lgViewTools,#lgTry')||ev.button!==0)return;
   locked=false;dragOrigin={x:ev.clientX,y:ev.clientY,pos:rail.scrollLeft,id:ev.pointerId}
  };
  node.onpointermove=ev=>{
   if(!dragOrigin||ev.pointerId!==dragOrigin.id)return;
   const dx=ev.clientX-dragOrigin.x;
   if(Math.abs(dx)>8&&!locked){node.setPointerCapture(ev.pointerId);locked=true}
   if(node===rail&&locked)rail.scrollLeft=dragOrigin.pos-dx
  };
  node.onpointerup=ev=>{
   if(!dragOrigin||ev.pointerId!==dragOrigin.id)return;
   const dx=ev.clientX-dragOrigin.x;
   if(node===stage&&Math.abs(dx)>32)show(selected+(dx<0?1:-1));
   if(node===rail&&locked&&rows.length&&Math.abs(dx)>24){
    const first=rail.children[0],step=rail.children[1]?.offsetLeft-first.offsetLeft||first.offsetWidth;
    const at=Math.round((dragOrigin.x-rail.getBoundingClientRect().left+dragOrigin.pos)/step-.5);
    const index=rail.scrollLeft<=0&&dx>0?0:rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-1&&dx<0?rows.length-1:at-Math.round(dx/step);
    if(rail.scrollWidth>rail.clientWidth)show(index,false)
   }
   dragOrigin=null;setTimeout(()=>locked=false,0)
  };
  node.onpointerleave=ev=>{if(!locked&&ev.pointerType==='mouse')dragOrigin=null};
  node.onpointercancel=()=>{dragOrigin=null;locked=false}
 }
 return {guide,reset,drawModel:studio.render,storeArt(store,c){
  return store.tier||store.slot<2?art({store,c}):''
 },thumbnail(code){
  const item=HuntItems.byCode.get(code);
  return item?art(item):''
 },source(code){
  const e=collection.find(x=>x.code===code);
  return e?[e.enemy,modeNames[e.mode],e.site].join(' · '):''
 },get destination(){return tracked},sync(changed){
  if(!d.open)return;
  refresh(rows[selected]?.code);
  if(changed&&rows[selected]?.code===changed&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
   const target=portrait.querySelector('#lgModel, :scope > .lgPlate');
   target?.animate?.([{filter:'brightness(1)'},{filter:'brightness(1.65) saturate(1.35)',offset:.31},{filter:'brightness(1)'}],560)
  }
 }}
})();

// Try-on is a read-only outfit. Never borrow the player's gear or submit a wear action.
function guideMannequin(e,job,paired=false){
 const c=e.c<0?job:e.c,gear=[0,1,2,3,4,5];
 let huntSkin='';
 if(e.store)gear[e.store.slot]=e.id;
 else if(e.slot===3)huntSkin=(paired?e.pair:'')+e.code;
 else if(e.slot===0)huntSkin=e.code+(paired?HuntItems.outfits.get(e.source)?.code||'':'');
 else if(e.slot>0)huntSkin=e.code;
 else return null; // Collection seals have no wearable counterpart.
 return {id:0,x:0,z:0,c,gear,huntSkin,skin:tierOf({gear},0),yaw:0,run:false}
}

// Reuse the game's rig, materials, lighting shader, dynamic buffers and FX.
// This pass runs just before the normal world draw, never in a second WebGL context.
function guideStudio(){
 let frame=null;
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 function open(view,e,c,paired){
  const p=guideMannequin(e,c,paired);
  const back=e.store?[2,3].includes(e.store.slot):e.slot===1;
  frame={view,p,angle:back?Math.PI+.22:p.c===2?-.67:.29,last:-Infinity,start:0,pose:null,
   zoom:1,mode:0,grab:null,t:0,focus:e.slot===2&&!e.store?'pin':e.store?.slot===4?'crown':''};
  const f=frame;
  view.onpointerdown=ev=>{
   if(ev.button!==0)return;
   ev.stopPropagation();view.setPointerCapture(ev.pointerId);
   f.grab={id:ev.pointerId,x:ev.clientX,a:f.angle}
  };
  view.onpointermove=ev=>{
   if(f.grab?.id!==ev.pointerId)return;
   f.angle=f.grab.a+(ev.clientX-f.grab.x)*.016;f.last=-Infinity
  };
  view.onlostpointercapture=()=>{f.grab=null};
  view.onkeydown=ev=>{
   if(!['ArrowRight','ArrowLeft'].includes(ev.key))return;
   ev.stopPropagation();ev.preventDefault();f.angle+=ev.key==='ArrowRight'?.3:-.3;f.last=-Infinity
  };
 }
 function action(mode){
  if(!frame)return;
  const f=frame;
  if(mode==='zoom')f.zoom=f.zoom===1?1.55:1;
  else if(mode==='turn')f.angle+=Math.PI;
  else{f.mode=mode;f.start=f.t;f.pose=null}
  f.last=-Infinity
 }
 function render(now){
  const f=frame;
  if(!f||!f.view.isConnected||!f.view.closest('dialog')?.open){frame=null;return}
  if(now-f.last<(phone?50:33)||!f.view.clientHeight)return;
  const p=f.p,view=f.view,ratio=min(2,devicePixelRatio, W/view.clientWidth,H/view.clientHeight,640/max(view.clientWidth,view.clientHeight));
  const width=Math.round(view.clientWidth*ratio),height=Math.round(view.clientHeight*ratio);
  if(width<2||height<2)return;
  if(view.width!==width||view.height!==height){view.width=width;view.height=height}
  const dt=Number.isFinite(f.last)?min(.08,(now-f.last)*.001):0;
  f.last=now;
  if(!reduced||f.mode)f.t+=dt;
  const age=f.t-f.start,old=[W,H,time,F,eye,fw,rt,up,lightFrame,idx,detailActive],oldPose=poses.get(0),oldAttack=attacks[0];
  try{
   W=width;H=height;time=f.t;
   p.run=f.mode===1;
   if(f.pose){
    f.pose.run=p.run?1:0;
    if(p.run)f.pose.stride+=dt*10;
    poses.set(0,f.pose)
   }else poses.delete(0);
   if(f.mode===2)attacks[0]={k:p.c===0?1:0,t:f.start,yaw:0};
   else delete attacks[0];
   const moving=f.mode===2,focus=!moving&&f.focus;
   const distance=focus?1.32:moving?4.4:3.04;
   const center=focus==='pin'?1.45:focus?1.89:moving?1.29:f.zoom>1?1.45:p.gear[2]>5?1.53:1.21;
   const drift=reduced||f.grab?0:.065*sin(time*.85);
   gl.viewport(0,0,W,H);
   camera(0,center,0,Math.PI+f.angle+drift,.055,distance*max(1,(focus?.85:moving?1.17:.93)*H/W)/(moving?1:f.zoom));
   lightFrame.pos=[1.5,2.9,1.9];lightFrame.color=[.54,.48,.42];
   knight(p,0,true,true);
   const limit=focus||f.zoom>1&&!moving?1:guideLens(geometry,idx,eye,fw,rt,up,F,W,H);
   const scale=f.scale=focus||f.zoom>1&&!moving?1:min(limit,(f.scale??1)+dt*.22);
   F*=scale;
   f.pose=poses.get(0);
   if(moving&&age>1.1)f.mode=0;
   gl.bindBuffer(gl.ARRAY_BUFFER,dynamic);
   gl.bufferData(gl.ARRAY_BUFFER,geometry.subarray(0,idx),gl.STREAM_DRAW);
   uploadHumans();
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT|gl.STENCIL_BUFFER_BIT);
   figurePass();gl.uniform3f(uniformFor(figures,'sunBox'),0,0,0);
   // The previous frame's postprocessing pass disables the actor attributes.
   // Unlike the world pass, the studio has no terrain draw to restore them.
   for(const a of attrs)gl.enableVertexAttribArray(a);
   drawHumans();draw(dynamic,idx/10);
   const dest=view.getContext('2d');
   dest.clearRect(0,0,W,H);
   dest.drawImage(canvas,0,canvas.height-H,W,H,0,0,W,H);
   dest.drawImage(overlay,0,0,W,H,W*(1-scale)/2,H*(1-scale)/2,W*scale,H*scale)
  }finally{
   [W,H,time,F,eye,fw,rt,up,lightFrame,idx,detailActive]=old;
   if(oldPose)poses.set(0,oldPose);else poses.delete(0);
   if(oldAttack)attacks[0]=oldAttack;else delete attacks[0];
   batches.length=0;humanFloats=humanCount=layoutSize=0;
   gl.useProgram(prog);gl.viewport(0,0,W,H)
  }
 }
 return {open,action,render,close(){frame=null}}
}
// The perspective silhouette, including moving tips, must fit even after a turn.
// The eye and body center stay fixed, so the same lens correction applies to halos.
function guideLens(buffer,end,eye,forward,right,up,focal,width,height){
 let limit=1;
 const kx=width*.47/focal,ky=height*.47/focal;
 for(let i=0;i<end;i+=10){
  const x=buffer[i]-eye[0],y=buffer[i+1]-eye[1],z=buffer[i+2]-eye[2];
  const depth=x*forward[0]+y*forward[1]+z*forward[2];
  if(depth<=.01)continue;
  const h=Math.abs(x*right[0]+y*right[1]+z*right[2]);
  const v=Math.abs(x*up[0]+y*up[1]+z*up[2]);
  if(h*limit>depth*kx)limit=depth*kx/h;
  if(v*limit>depth*ky)limit=depth*ky/v
 }
 return limit
}
