const titlesTR='Acemi|Er|Şövalye|Kıdemli Şövalye|Öncü|Çavuş|Teğmen|Yüzbaşı|Binbaşı|Albay|Tuğgeneral|General|Başkomutan|Mareşal|Hisar Efsanesi|Yıldız Muhafızı|Gök Fatihi|Ebedî Şövalye|Tahtın Kılıcı|Ölümsüz'.split('|');
const titlesEN='Recruit|Soldier|Knight|Senior Knight|Vanguard|Sergeant|Lieutenant|Captain|Major|Colonel|Brigadier|General|Commander|Marshal|Citadel Legend|Star Warden|Sky Conqueror|Eternal Knight|Blade of the Throne|Immortal'.split('|');
const officesTR='|Kral|Vezir|Serdar|Beylerbeyi|Başmuhafız|Sancaktar|Akıncıbaşı|Kale Beyi|Uç Beyi|Divan Şövalyesi'.split('|');
const officesEN='|King|Vizier|Grand Captain|High Lord|High Warden|Standard Bearer|Raid Leader|Castellan|March Lord|Court Knight'.split('|');
const badges=['','♛','◈','⚔','♜','⛨','⚑','➶','♖','✦','†'];
const rankName=l=>(kaLocale==='tr'?titlesTR:kaLocale==='ar'?arTitles:titlesEN)[(l||1)-1];
const office=n=>n?badges[n]+' '+(kaLocale==='tr'?officesTR:kaLocale==='ar'?arOffices:officesEN)[n]:'';
const townTag=p=>(p.seat?office(p.seat)+'　':'')+'〔'+(p.level||1)+'〕'+p.name;
const medal=l=>['#c6c7c8','#f2ae78','#c6e2ff','#fcd879','#efffff','#8cfff5','#ccadff','#fffbc0'][[2,5,8,11,14,17,19,20].findIndex(n=>n>=(l||1))];
let inspectId=0,rankTab='life',courtPage=0,inspectUntil=0,fallenId=0;
function nextReset(tab){
 const t=new Date(),to=new Date(Date.UTC(t.getUTCFullYear(),t.getUTCMonth(),t.getUTCDate()+(tab==='day'?1:7-(t.getUTCDay()+6)%7)));
 return new Intl.DateTimeFormat(kaLocale,{weekday:'short',hour:'2-digit',minute:'2-digit',timeZoneName:'short'}).format(to)
}
function requestCourt(tab=rankTab,page=0,mine=false,search=''){
 if(!inTown()||touring||forgeOpen())return;
 if(!kaReady){message(kpText('Dünya sunucusu güncelleniyor','World server is updating'));return}
 stopTown();rankTab=tab;
 marketSend({ranks:{tab,page,mine,search}})
}
// Allegiance and the legal target are independent in free-for-all and opposing factions.
const plateTones={
 party:{ink:'#aeedff',bar:'#39ceff',mark:'◈'},
 ally:{ink:'#badcff',bar:'#589aff',mark:'⬟'},
 safe:{ink:'#deceff',bar:'#ba97e5',mark:'◇'},
 rival:{ink:'#ffb2a8',bar:'#ff4353',mark:'⚔'},
 town:{ink:'#b4eed8',bar:'#51ceaa',mark:'•'}
};
function partyMate(q){
 return !!q.tag&&q.tag!==society.you&&!!society.party?.members.some(m=>m.tag===q.tag)
}
function plateSide(q,party){
 if(inTown())return party?'party':'town';
 if((w.war||w.mode==='tower')&&me.team&&me.team===q.team)return party?'party':'ally';
 if(q.dead||q.peace||q.evading||w.war&&(w.war.winner||protectedKeep(me)||protectedKeep(q)||w.war.open&&q.kind===3))return 'safe';
 return 'rival'
}
function plateFor(node,q){
 const joined=partyMate(q),side=plateSide(q,joined),clickable=!!(q.tag&&online&&!touring&&!q.dead);
 const token=[q.id,q.tag,joined,side,clickable,q.seat].join('/');
 if(node.plateToken===token)return;
 node.plateToken=token;node.dataset.side=side;node.dataset.party=joined?'yes':'no';
 node.dataset.social=clickable?'yes':'no';node.dataset.actor=String(q.id);
 node.style.setProperty('--ink',plateTones[side].ink);
 node.style.setProperty('--lifeColor',plateTones[side].bar);
 node.dataset.mark=(joined&&side!=='party'?'◈ ':'')+plateTones[side].mark;
 const label=[office(q.seat),fighterName(q),joined?kaUI.party:'',clickable?kpText('Sosyal','Social','اجتماعي'):''].filter(Boolean).join(' · ');
 node.setAttribute('aria-label',label);
 if(clickable)node.setAttribute('aria-haspopup','dialog');else node.removeAttribute('aria-haspopup')
}
function playerActions(q){
 if(!q||q.dead||me.dead||q.id===uid)return false;
 if(q.tag&&online&&!touring){openProfile(q.tag);return true}
 if(touring&&q.gear){previewEquipment(q);return true}
 return false
}
function courtSetup(){
 const badge=$('district');
 badge.tabIndex=0;badge.setAttribute('role','button');
 badge.onclick=()=>requestCourt();
 badge.onkeydown=e=>{if(e.code==='Enter'){e.preventDefault();e.stopPropagation();requestCourt()}};
 if($('courtBoard'))return;
 document.body.insertAdjacentHTML('beforeend','<dialog id="courtBoard"></dialog><section id="inspectCard" hidden></section>');
 const dlg=$('courtBoard');
 dlg.onclick=e=>{
  const row=e.target.closest('[data-profile]');if(row){dlg.close();return openProfile(row.dataset.profile)}
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.tab)return requestCourt(b.dataset.tab);
  if(b.id==='myRank'){dlg.locating=true;return requestCourt(rankTab,0,true)}
  if(b.dataset.step)return requestCourt(rankTab,courtPage+Number(b.dataset.step));
  if(b.id==='rankClose')dlg.close()
 };
 dlg.onkeydown=e=>{if(e.key==='Enter'&&e.target.dataset.profile)e.target.click()};
 dlg.onchange=e=>{if(e.target.tagName==='SELECT')requestCourt(rankTab,+e.target.value)};
 dlg.onsubmit=e=>{
  e.preventDefault();
  const text=$('lookup').value.trim();
  if(text)requestCourt(rankTab,courtPage,false,text)
 };
 let startX;
 dlg.ontouchstart=e=>startX=e.touches[0].clientX;
 dlg.ontouchend=e=>{let d=startX-e.changedTouches[0].clientX;if(Math.abs(d)>70)requestCourt(rankTab,courtPage+Math.sign(d))};
 for(const el of [$('inspectCard'),$('victim')]){
  el.tabIndex=0;el.setAttribute('role','button');
  el.onclick=e=>{
   if(el.hidden||!me||me.dead)return;
   const combat=el.id==='victim',q=find(combat?target:inspectId);
   if(!q||q.dead||String(q.id)!==el.dataset.actor)return;
   if(combat&&e.target.closest('.effigy')){follow(pursuit.id?0:target);return}
   if(!playerActions(q)&&combat)follow(pursuit.id?0:target)
  };
  el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.stopPropagation();e.preventDefault();el.click()}};
  let timer;
  el.addEventListener('pointerdown',()=>{timer=setTimeout(()=>el.classList.add('fullName'),390)});
  for(const k of ['pointerup','pointercancel','pointerleave'])el.addEventListener(k,()=>{
   clearTimeout(timer);el.classList.remove('fullName')
  })
 }
}
function renderCourt({rows,tab,page,pages,mine,found,total,crownRank,crownTotal}){
 if(tab!==rankTab||!inTown()||forgeOpen())return;
 const d=$('courtBoard'),t=kpText,l=wallet.level||1,low=Atlas.levels[l-1],high=Atlas.levels[l];
 courtPage=page;
 const progress=high?Math.min(100,Math.floor((+wallet.lifetime-low)*100/(high-low))):100;
 const next=high?t(rankName(l+1)+' için '+cost(high-wallet.lifetime),cost(high-wallet.lifetime)+' to '+rankName(l+1),cost(high-wallet.lifetime)+' إلى '+rankName(l+1)):t('Zirve','Peak','القمة');
 d.innerHTML='<header><div><small>'+t('DÜNYA SIRALAMASI','WORLD RANKINGS','الترتيب العالمي')+'</small><h2>'+herald(l)+rankName(l)+' · '+t('Sv.','Lv.','م.')+l+'</h2></div><button id="rankClose">×</button></header>'+
 '<p class="rise"><b>'+next+'</b><span>'+progress+'%</span><progress value="'+progress+'" max="100"></progress></p>'+
 '<nav>'+['life','day','week'].map((v,i)=>'<button data-tab="'+v+'" aria-pressed="'+(v===tab)+'">'+[t('Tüm zamanlar','All time','كل الأوقات'),t('Bugün','Today','اليوم'),t('Bu hafta','This week','الأسبوع')][i]+'</button>').join('')+'</nav>'+
 '<small class="rankScope">'+(tab==='life'?t('Kariyer','Career','المسيرة')+' · '+cost(wallet.lifetime)+'　·　'+t('Genel','Overall','العام')+' '+(mine||'—')+' / '+(total||0)+(crownTotal!=null?' · ♛ '+t('Taht sırası','Crown rank','ترتيب التاج')+' '+(crownRank||'—')+' / '+crownTotal:''):t('Savaşta kazanılan KP','Battle KP','نقاط المعركة')+' · ↺ '+nextReset(tab))+' <bdi>'+t('Bakiye','Spendable','الرصيد')+' <bdi dir="ltr">'+cost(wallet.wallet)+'</bdi></bdi></small>'+
 (found===undefined?'':'<form class="courtSearch"><input id="lookup" type="search" placeholder="'+kaText('Nick')+'" aria-label="'+kaText('Nick')+'" maxlength="32" autocomplete="off"><button type="submit">'+t('Ara','Search','بحث')+'</button></form>')+
 (found===0?'<div role="status">'+t('Bu listede bulunamadı','No match on this board','لا يوجد تطابق في هذه القائمة')+'</div>':'')+'<main>'+
 (rows.map((r,i)=>'<div class="courtRow" role="button" tabindex="0" data-profile="'+esc(r.tag||'')+'" '+(found===page*10+i+1?'aria-current="true"':'')+' style="--rank:'+medal(r.level)+'"><b>'+(page*10+i+1)+'</b>'+herald(r.level)+'<span><bdi>'+esc(r.name)+'</bdi>'+'<small>'+(r.seat?office(r.seat)+' · ':'')+rankName(r.level)+'</small></span><b dir="ltr">'+cost(r.kp)+'</b></div>').join('')||'<h2>'+t('Taht boş','Vacant throne','العرش شاغر')+'</h2>')+
 '</main><footer><button id="myRank">'+t('Sıram','My rank','ترتيبي')+' · '+(mine||'—')+'</button><button data-step="-1" '+(!page?'disabled':'')+'>‹</button><select aria-label="Page">'+Array.from({length:pages},(_,i)=>'<option value="'+i+'" '+(page===i?'selected':'')+'>'+(i+1)+' / '+pages+'</option>').join('')+'</select><button data-step="1" '+(page+1>=pages?'disabled':'')+'>›</button></footer>';
 if(!d.open)d.showModal();
 const pos=found||(d.locating?mine:0);d.locating=false;
 if(pos){
  const row=d.querySelectorAll('.courtRow')[pos-page*10-1];
  if(row){row.setAttribute('aria-current','true');row.scrollIntoView({block:'center'});
   setTimeout(()=>row.removeAttribute('aria-current'),2400)}
 }
}
function inspectAt(x,y){
 const selectedId=inspectId||target;
 inspectId=0;let best=Infinity;
 const box=nameBoxes.find(b=>b.id!==uid&&Math.abs(b.x-x*W/innerWidth)<=b.w/2&&b.y>=y*H/innerHeight&&b.y-b.h<=y*H/innerHeight);
 if(box){
  const q=find(box.id);
  if(q&&!q.dead){
   const friendly=inTown()||w.war&&me.team&&q.team===me.team;
   if(friendly){inspectId=q.id;target=0;follow(0)}
   else{target=q.id;follow(target)}
   if(selectedId===q.id)playerActions(q);
   return true
  }
 }
 for(const q of w.players){
  if(q===me||q.dead||q.kind===3||!inTown()&&(!me.team||q.team!==me.team))continue;
  if(dist(me,q)>24||obscured(q))continue;
  const a=project([q.x,1.45+(inTown()?0:floorY(q))+jumpY(q),q.z]);
  if(!a)continue;
  let dx=x*W/innerWidth-a[0],dy=y*H/innerHeight-a[1];
  if(Math.abs(dx)<Math.max(a[2]*.53,24)&&dy>-1.42*a[2]&&dy<1.4*a[2]&&hypot(dx,dy)<best){
   best=hypot(dx,dy);inspectId=q.id
  }
 }
 if(inspectId){target=0;follow(0)}
 return !!inspectId
}
function portraitLine(q){
 const limit=q.maxHP||classes[q.c]?.[2],hp=q.dead?0:Math.max(0,Math.ceil(q.hp));
 const pct=Number.isFinite(hp)&&limit>0?Math.max(0,Math.min(100,Math.round(hp*100/limit))):null;
 const icon=q.kind===3?'<b>♜</b>':cameo(q.c,q.level)+herald(q.level);
 const state=q.dead?kpText('Yenildi','Defeated','هُزم'):statusText(q).split(' · ')[0];
 const title=office(q.seat);
 return '<div class="duelCard"><div class="effigy">'+icon+'</div><div class="vitals"><div class="cardName"><bdi>'+esc(fighterName(q))+'</bdi>'+
 '<b dir="ltr">'+(pct===null?'—':hp+' / '+limit+' <em>'+pct+'%</em>')+'</b></div>'+
 '<div class="gauge"><i style="width:'+(pct||0)+'%"></i></div><div class="status">'+
 [title,'<bdi dir="ltr">'+Math.round(dist(me,q))+' m</bdi>',state].filter(Boolean).join(' · ')+'</div></div></div>'
}
function inspectFrame(){
 const el=$('inspectCard');if(!el)return;
 if(!inTown()&&pursuit.id)inspectId=0;
 const q=inspectId&&find(inspectId);
 if(!q||me.dead||forgeOpen()||dist(me,q)>26||q.dead||obscured(q)){
  el.hidden=true;inspectId=0;return
 }
 el.hidden=false;plateFor(el,q);updateMarkup(el,portraitLine(q)+'<div class="lineage">'+rankName(q.level)+' · '+classes[q.c][0]+'</div>')
}
function targetCard(){
 const card=$('victim'),q=find(target);
 if(inspectId){card.hidden=true;return}
 if(me.dead){card.hidden=true;inspectUntil=fallenId=0;return}
 if(q&&(!q.dead||fallenId!==q.id)){fallenId=q.id;inspectUntil=0}
 const actor=q||fallenId&&find(fallenId);
 if(!actor||!q&&!actor.dead){card.hidden=true;fallenId=0;return}
 if(actor.dead&&!inspectUntil)inspectUntil=performance.now()+1500;
 card.hidden=!!(actor.dead&&performance.now()>=inspectUntil);
 if(!card.hidden){actorPlate(card,actor,false);plateFor(card,actor)}
}
