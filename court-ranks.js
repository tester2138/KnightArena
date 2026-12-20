const titlesTR='Acemi|Er|Şövalye|Kıdemli Şövalye|Öncü|Çavuş|Teğmen|Yüzbaşı|Binbaşı|Albay|Tuğgeneral|General|Başkomutan|Mareşal|Hisar Efsanesi|Yıldız Muhafızı|Gök Fatihi|Ebedî Şövalye|Tahtın Kılıcı|Ölümsüz'.split('|');
const titlesEN='Recruit|Soldier|Knight|Senior Knight|Vanguard|Sergeant|Lieutenant|Captain|Major|Colonel|Brigadier|General|Commander|Marshal|Citadel Legend|Star Warden|Sky Conqueror|Eternal Knight|Blade of the Throne|Immortal'.split('|');
const officesTR='|Kral|Vezir|Serdar|Beylerbeyi|Başmuhafız|Sancaktar|Akıncıbaşı|Kale Beyi|Uç Beyi|Divan Şövalyesi'.split('|');
const officesEN='|King|Vizier|Grand Captain|High Lord|High Warden|Standard Bearer|Raid Leader|Castellan|March Lord|Court Knight'.split('|');
const badges=['','♛','◈','⚔','♜','⛨','⚑','➶','♖','✦','†'];
const rankName=l=>(kaLocale==='tr'?titlesTR:kaLocale==='ar'?arTitles:titlesEN)[(l||1)-1];
const office=n=>n?badges[n]+' '+(kaLocale==='tr'?officesTR:kaLocale==='ar'?arOffices:officesEN)[n]:'';
const townTag=p=>(p.kind?'':(p.seat?office(p.seat)+'　':'')+'〔'+(p.level||1)+'〕')+p.name;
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
function courtSetup(){
 const badge=$('district');
 badge.tabIndex=0;badge.setAttribute('role','button');
 badge.onclick=()=>requestCourt();
 badge.onkeydown=e=>{if(e.code==='Enter'){e.preventDefault();e.stopPropagation();requestCourt()}};
 if($('courtBoard'))return;
 document.body.insertAdjacentHTML('beforeend','<dialog id="courtBoard"></dialog><section id="inspectCard" hidden></section>');
 const dlg=$('courtBoard');
 dlg.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.tab)return requestCourt(b.dataset.tab);
  if(b.id==='myRank')return requestCourt(rankTab,0,true);
  if(b.dataset.step)return requestCourt(rankTab,courtPage+Number(b.dataset.step));
  if(b.id==='rankClose')dlg.close()
 };
 dlg.onchange=e=>{if(e.target.tagName==='SELECT')requestCourt(rankTab,+e.target.value)};
 dlg.onsubmit=e=>{
  e.preventDefault();
  const text=$('lookup').value.trim();
  if(text)requestCourt(rankTab,courtPage,false,text)
 };
 let startX;
 dlg.ontouchstart=e=>startX=e.touches[0].clientX;
 dlg.ontouchend=e=>{let d=startX-e.changedTouches[0].clientX;if(Math.abs(d)>70)requestCourt(rankTab,courtPage+Math.sign(d))};
 $('inspectCard').onclick=()=>inspectId=0
}
function renderCourt({rows,tab,page,pages,mine,found}){
 if(tab!==rankTab||!inTown()||forgeOpen())return;
 const d=$('courtBoard'),t=kpText,l=wallet.level||1,low=Atlas.levels[l-1],high=Atlas.levels[l];
 courtPage=page;
 d.innerHTML='<header><div><small>'+t('DÜNYA SIRALAMASI','WORLD RANKINGS','الترتيب العالمي')+'</small><h2>'+rankName(l)+' · '+l+'</h2></div><button id="rankClose">×</button></header>'+
 '<p>'+cost(wallet.lifetime)+'<b>'+(high?Math.floor((+wallet.lifetime-low)*100/(high-low))+'%　 /　'+cost(high):t('Zirve','Peak','القمة'))+'</b></p>'+
 '<nav>'+['life','day','week'].map((v,i)=>'<button data-tab="'+v+'" aria-pressed="'+(v===tab)+'">'+[t('Tüm zamanlar','All time','كل الأوقات'),t('Bugün','Today','اليوم'),t('Bu hafta','This week','الأسبوع')][i]+'</button>').join('')+'</nav>'+
 '<small>'+(tab==='life'?t('Oyunla kazanılan ve satın alınan KP dahildir','Includes earned and purchased KP','يشمل نقاط اللعب والنقاط المشتراة'):t('Savaşta kazanılan KP','Battle KP','نقاط المعركة')+' · ↺ '+nextReset(tab))+'</small>'+
 (found===undefined?'':'<form class="courtSearch"><input id="lookup" type="search" placeholder="'+kaText('Nick')+'" aria-label="'+kaText('Nick')+'" maxlength="32" autocomplete="off"><button type="submit">'+t('Ara','Search','بحث')+'</button></form>')+
 (found===0?'<div role="status">'+t('Bu listede bulunamadı','No match on this board','لا يوجد تطابق في هذه القائمة')+'</div>':'')+'<main>'+
 (rows.map((r,i)=>'<div class="courtRow" '+(found===page*10+i+1?'aria-current="true"':'')+' style="--rank:'+medal(r.level)+'"><b>'+(page*10+i+1)+'</b>'+cameo(r.c,r.level)+'<span><bdi>'+esc(r.name)+'</bdi><small>'+office(r.seat)+'　'+r.level+' · '+rankName(r.level)+'</small></span><b>'+cost(r.kp)+'</b></div>').join('')||'<h2>'+t('Taht boş','Vacant throne','العرش شاغر')+'</h2>')+
 '</main><footer><button id="myRank">'+t('Sıram','My rank','ترتيبي')+' · '+(mine||'—')+'</button><button data-step="-1" '+(!page?'disabled':'')+'>‹</button><select aria-label="Page">'+Array.from({length:pages},(_,i)=>'<option value="'+i+'" '+(page===i?'selected':'')+'>'+(i+1)+' / '+pages+'</option>').join('')+'</select><button data-step="1" '+(page+1>=pages?'disabled':'')+'>›</button></footer>';
 if(!d.open)d.showModal();
 if(found)d.querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'})
}
function inspectAt(x,y){
 inspectId=0;let best=Infinity;
 for(const q of w.players){
  if(q===me||q.dead||q.kind===3||!inTown()&&(!me.team||q.team!==me.team))continue;
  if(dist(me,q)>24)continue;
  const a=project([q.x,1.45+(inTown()?0:floorY(q))+jumpY(q),q.z]);
  if(!a)continue;
  let dx=x*W/innerWidth-a[0],dy=y*H/innerHeight-a[1];
  if(Math.abs(dx)<Math.max(a[2]*.53,24)&&dy>-1.42*a[2]&&dy<1.4*a[2]&&hypot(dx,dy)<best){
   best=hypot(dx,dy);inspectId=q.id
  }
 }
 return !!inspectId
}
function portraitLine(q){
 const maxHp=q.maxHP||classes[q.c]?.[2],hp=q.dead?0:Math.max(0,Math.ceil(q.hp)),pct=maxHp>0?Math.round(hp*100/maxHp):NaN;
 const icon=q.kind===3?'':cameo(q.c,q.level);
 return icon+'<div class="cardName"><bdi>'+esc(fighterName(q))+'</bdi> <em>'+office(q.seat)+'</em></div>'+
 '<div class="bar"><i style="width:'+Math.max(0,Math.min(100,pct||0))+'%"></i></div><small>'+
 (q.dead?'0 HP · '+kpText('Yenildi','Defeated','هُزم'):Number.isFinite(pct)?hp+' / '+maxHp+' · '+pct+'%':'—')+
 (q.kind===3?'':'　'+(q.level||1)+' · '+rankName(q.level)+' · '+classes[q.c][0])+'　'+Math.round(dist(me,q))+' m</small>'
}
function inspectFrame(){
 const el=$('inspectCard');if(!el)return;
 if(!inTown()&&target)inspectId=0;
 const q=inspectId&&find(inspectId);
 if(!q||forgeOpen()||dist(me,q)>26||q.dead){
  el.hidden=true;inspectId=0;return
 }
 el.hidden=false;updateMarkup(el,portraitLine(q)+'<button aria-label="Close">×</button>')
}
function targetCard(){
 const card=$('victim'),q=find(target);
 if(q){fallenId=q.id;inspectUntil=0}
 const actor=q||fallenId&&find(fallenId);
 if(!actor||!q&&!actor.dead){card.hidden=true;fallenId=0;return}
 if(actor.dead&&!inspectUntil)inspectUntil=time+1.5;
 card.hidden=!!(actor.dead&&time>inspectUntil);
 if(!card.hidden)updateMarkup(card,portraitLine(actor)+'<small>'+statusText(actor)+'</small>')
}
