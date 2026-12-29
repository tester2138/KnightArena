// All identity and gear data come from a server projection. Never send a local loadout.
let society={},companyTab='friends',matches=[],visiting,tryingProfile,portraitSlot=0,tryMine=false;
let partyHealth=[],partyLog=[],rallyMark,profileRequest='',draft='',returnCard="",returnParty=false;
const socialSend=(op,more={})=>marketSend?.({social:{op,...more}});
const socialLabel=(tr,en,ar)=>kpText(tr,en,ar);
let pinnedGear=new Set(),pinOwner;
function readPins(owner){
 if(pinOwner===owner)return;
 pinOwner=owner;pinnedGear=new Set();
 try{
  const ids=JSON.parse(localStorage.getItem('dagger.pins.'+owner)||'[]');
  if(Array.isArray(ids))for(const id of ids)if(Number.isInteger(id)&&id>=6&&catalog[id])pinnedGear.add(id)
 }catch{}
}
function socialSetup(){
 setupKP();
 const t=socialLabel;
 $('nav').insertAdjacentHTML('beforeend','<button hidden id="socialBtn">♢ '+t('Sosyal','Social','اجتماعي')+'</button>');
 $('hud').insertAdjacentHTML('beforeend','<button id="band" hidden></button><button id="slimMenu" aria-label="Menu">☰</button>');
 document.body.insertAdjacentHTML('beforeend','<dialog id="company" aria-label="'+t('Sosyal','Social','اجتماعي')+'"><div id="figure"></div><section><header><img src="/dagger-32.png" alt=""><strong>Dagger Online</strong><button data-op="close" aria-label="'+t('Kapat','Close','إغلاق')+'">×</button></header><nav></nav><div id="companyBody"></div><output role="status"></output></section></dialog>');
 const d=$('company');
 $('slimMenu').onclick=()=>$('hud').classList.toggle('slim');
 $('nav').addEventListener('click',()=>$('hud').classList.remove('slim'));
 $('socialBtn').onclick=()=>showCompany(society.invite||society.party?.check?'party':'friends');
 $('band').onclick=()=>showCompany('party');
 d.onkeydown=e=>e.stopPropagation();
 d.onclose=()=>{stopFitting();keys={};queue=[];if(phone)releasePad()};
 d.onclick=e=>{
  if(e.target===d&&d.classList.contains('playerActions'))return d.close();
  const b=e.target.closest('button');if(!b)return;
  const {op,tag,tab,slot}=b.dataset;
  if(op==='report')return reportPlayer(tag);
  if(op==='close')return d.close();
  if(tab)return showCompany(tab);
  if(op==='profile')return openProfile(tag);
  if(op==='pin'){
   const id=visiting.gear[portraitSlot];
   if(id<6)return;
   if(pinnedGear.has(id))pinnedGear.delete(id);else pinnedGear.add(id);
   try{localStorage.setItem('dagger.pins.'+pinOwner,JSON.stringify([...pinnedGear]))}catch{
    d.querySelector('output').textContent=t('Yalnız bu oturumda','Only this session','هذه الجلسة فقط')
   }
   return companyDraw()
  }
  if(op==='try'){tryMine=!tryMine;return showGear()}
  if(op==='inspect'||slot!=null){portraitSlot=Number(slot||0);tryMine=false;return showGear()}
  if(op==='store'||op==='pinned'){
   const item=op==='pinned'?Number(b.dataset.item):visiting.gear[portraitSlot];
   if(!inTown()||!catalog[item])return;d.close();stopFitting();toggle('bag');
   panel='shop';section=item%6;pick=item;whole=false;angle=catalog[item].looks[me.c].previewPose;studioBounds=null;forgePanel();
   if(!townPlan.nearVendor(me)){
    const view=snapshotLook();toggle('shop');walkToGate(townPlan.vendor);merchantIntent=walkRoute?view:null;notifyInput?.()
   }
   return
  }
  if(op==='disband'&&!confirm(t('Parti dağıtılsın mı?','Disband the party?','حل الفريق؟')))return;
  if(op==='disband')return socialSend(op,{confirm:true});
  if(op==='rally')return socialSend(op,{mode:b.dataset.mode,team:+b.dataset.team});
  if(op==='join'||op==='decline')return socialSend(op,{token:society.invite?.token});
  if(op==='ready'||op==='stay')return socialSend(op,{token:society.party?.check?.token});
  if(op==='ping'){socialSend('ping');d.close();return}
  if(op){socialSend(op,{tag});if(op==='invite')showCompany('party')}
 };
 d.onsubmit=e=>{
  e.preventDefault();const field=e.target.querySelector('input'),text=field.value.trim();
  if(!text)return;
  if(field.id==='partyText'){socialSend('chat',{text});field.value='';draft=''}
  else {profileRequest='';socialSend('search',{name:text})}
 };
 d.oninput=e=>{if(e.target.id==='partyText')draft=e.target.value};
 let startX;
 $('figure').onpointerdown=e=>{startX=e.clientX;e.currentTarget.setPointerCapture(e.pointerId)};
 $('figure').onpointermove=e=>{if(e.currentTarget.hasPointerCapture(e.pointerId)){angle+=(e.clientX-startX)*.012;startX=e.clientX}};
 addEventListener('resize',()=>{if(tryingProfile)studioBounds=null});
}
function stopFitting(){
 if(tryingProfile){tryingProfile=null;studioBounds=null;poses.delete(0);$('hud').hidden=false}
 $('company').classList.remove('fitting')
}
function resetCompany(){
 $('company')?.close();stopFitting();$('hud').classList.remove('slim');
 $('socialBtn').hidden=!online||touring;rallyMark=null;matches=[];visiting=null;
 if(returnCard&&inTown()){const tag=returnCard;returnCard='';requestAnimationFrame(()=>openProfile(tag))}
}
function previewEquipment(q){
 if(!touring||!Array.isArray(q.gear)||q.gear.length!==6)return;
 visiting={name:q.name,c:q.c,gear:q.gear,level:q.level||1,tag:'',mode:w.mode,self:true};
 companyTab='profile';companyDraw();$('company').showModal()
}
function openProfile(tag){
 if(!tag||!online||touring)return;
 profileRequest=tag;socialSend('card',{tag})
}
function showCompany(tab){
 if(!me||!online||touring||forgeOpen())return;
 const d=$('company');companyTab=tab;
 stopFitting();if(tab!=='profile')visiting=null;
 keys={};queue=[];jumpQueued=false;stopOrbit();if(phone)releasePad();
 if(inTown())stopTown();notifyInput?.();
 $('hud').classList.remove('open','slim');
 d.querySelector('output').textContent='';
 if(!d.open)d.showModal();
 companyDraw();$('companyBody').scrollTop=0
}
function showGear(){
 if(!visiting||!inTown()){companyTab='inspect';return companyDraw()}
 const gear=tryMine?me.gear.slice():visiting.gear.slice();
 gear[portraitSlot]=visiting.gear[portraitSlot];
 const c=tryMine?me.c:visiting.c;
 tryingProfile={gear,skin:Math.floor(gear[0]/6),c};companyTab='inspect';
 angle=portraitSlot===3?3.3:.23;studioBounds=null;forgeTime=time;rehearsal=null;poses.delete(0);
 $('hud').hidden=true;$('company').classList.add('fitting');companyDraw()
}
function socialPacket(data){
 const t=socialLabel,d=$('company');
 if(data.socialError){
  const text=({full:t('Parti dolu','Party full','الفريق مكتمل'),expired:t('Süre doldu','Expired','انتهت المهلة'),pending:t('Davet bekliyor','Invite pending','الدعوة معلقة'),city:t('Önce şehre dön','Return to the city first','عد إلى المدينة أولاً'),slow:t('Biraz bekle','Please wait','انتظر قليلاً'),storage:t('Kayıt yapılamadı','Unable to save','تعذر الحفظ')})[data.socialError]||t('Şu anda davet edilemiyor','Currently unavailable','غير متاح الآن');
  if(d.open)d.querySelector('output').textContent=text;else message(text,3);
  return
 }
 if(data.profiles){
  if(!profileRequest&&visiting&&data.profiles[0]?.tag===visiting.tag){
   visiting=data.profiles[0];if(d.open)companyDraw();return
  }
  if(profileRequest&&data.profiles.length&&data.profiles[0].tag!==profileRequest)return;
  matches=data.profiles;
  if(profileRequest&&matches[0]?.tag===profileRequest){
   visiting=matches[0];profileRequest='';return showCompany('profile')
  }
  if(profileRequest&&!matches.length){profileRequest='';message(t('Oyuncu bulunamadı','Player unavailable','اللاعب غير متاح'));return}
  if(!d.open)showCompany('friends');
  if(!matches.length)d.querySelector('output').textContent=t('Oyuncu bulunamadı','Player not found','لم يتم العثور على اللاعب')
 }
 if(data.partyHealth){partyHealth=data.partyHealth;paintBand();return}
 if(data.partyEvent){
  const e=data.partyEvent;
  if(e.text){
   if(w?.war?.open)townMessage({id:-1,name:'♢ '+e.name,text:e.text});
   partyLog.push(e);if(partyLog.length>40)partyLog.shift();
   if(companyTab==='party'&&d.open){paintPartyChat();return}
   message('♢ '+e.name+' · '+e.text,4)
  }else{rallyMark={...e,end:performance.now()+5000};message('⚐ '+e.name,3)}
  return
 }
 if(data.social){
  const before=society,old=society.party?.id;
  society=data.social;readPins(society.you);
  if(returnParty&&inTown()){
   const team=returnParty;returnParty=false;
   if(society.party?.leader===society.you&&!society.party.check) socialSend('rally',{mode:'siege',team});
   showCompany('party')
  }
  if(old!==society.party?.id){partyLog=[];partyHealth=[];draft='';rallyMark=null}
  const n=society.people.filter(p=>p.pending==='in').length+Number(!!society.invite)+Number(!!society.party?.check);
  $('socialBtn').textContent='♢ '+t('Sosyal','Social','اجتماعي')+(n?' · '+n:'');
  $('socialBtn').classList.toggle('waiting',!!n);
  if(society.invite&&before.invite?.token!==society.invite.token)message(society.invite.leader.name+' · '+t('Parti daveti','Party invitation','دعوة فريق'),5);
  if(visiting&&d.open){
   const updated=[...society.people,...(society.party?.members||[])].find(p=>p.tag===visiting.tag);
   if(updated)visiting=updated;
   else if(companyTab==='profile'||companyTab==='inspect')socialSend('card',{tag:visiting.tag})
  }
  paintBand()
 }
 if(d.open)companyDraw()
}
function drawRally(){
 const p=rallyMark;
 if(!p||performance.now()>p.end)return;
 const a=project([p.x,2.9,p.z]);if(!a)return;
 ctx.save();ctx.textAlign='center';ctx.font='bold '+Math.round(24*W/innerWidth)+'px system-ui';ctx.fillStyle='#70ffe0';ctx.fillText('⚑',a[0],a[1]);ctx.restore()
}
function region(m){
 const tr=['Şehir','Arena','PvP','Düello','Sefer','Köprü','Kapı','Vadi','Yeniden doğuyor','Çevrimdışı'];
 const en=['City','Arena','PvP','Duel','Trial','Bridge','Gate','Valley','Respawning','Offline'];
 const ar=['المدينة','الحلبة','PvP','مبارزة','حملة','الجسر','البوابة','الوادي','عودة','غير متصل'];
 const i=['city','arena','siege','duel','trial','bridge','gate','valley','dead','away'].indexOf(m);
 return i<0?'—':socialLabel(tr[i],en[i],ar[i])
}
function paintBand(){
 const b=$('band'),p=society.party;
 b.hidden=!p;if(!p)return;
 const t=socialLabel;
 b.innerHTML='<strong>'+t('Parti','Party','فريق')+' '+p.members.length+'/5</strong>'+p.members.map(m=>{
  const [,hp,zone]=partyHealth.find(r=>r[0]===m.tag)||[null,0,m.mode||'away'];
  return '<span><bdi>'+(p.leader===m.tag?'♛ ':'')+esc(m.name)+'</bdi><small>'+region(zone)+' · '+hp+'%</small><i style="--life:'+hp+'%"></i></span>'
 }).join('')
}
function paintPartyChat(){
 const body=$('partyLines');if(!body)return;
 body.innerHTML=partyLog.map(e=>'<p><bdi>'+esc(e.name)+'</bdi> '+esc(e.text)+'</p>').join('');
 body.scrollTop=body.scrollHeight
}

function companyDraw(){
 const t=socialLabel,d=$('company'),body=$('companyBody'),p=society.party,self=society.you;
 d.classList.toggle('playerActions',companyTab==='profile');
 const scroll=body.scrollTop,focused=d.querySelector('input:focus')?.id,term=$('peopleTerm')?.value||'';
 const btn=(op,label,tag='',attrs='')=>'<button type="button" data-op="'+op+'" data-tag="'+tag+'" '+attrs+'>'+label+'</button>';
 const tabs={friends:t('Arkadaşlar','Friends','الأصدقاء'),party:t('Parti','Party','الفريق')+(p?' '+p.members.length+'/5':''),recent:t('Son oyuncular','Recent','مؤخراً')};
 d.querySelector('nav').innerHTML=Object.entries(tabs).map(([k,v])=>btn('',v,'','data-tab="'+k+'" aria-pressed="'+(companyTab===k)+'"')).join('');
 const identity=m=>herald(m.level)+'<span><bdi>'+esc(m.name)+'</bdi><small>'+classes[m.c][0]+' · '+(m.mode?region(m.mode):m.friend?region('away'):'#'+m.tag)+'</small></span>';
 const row=m=>btn('profile',identity(m)+'<em>'+(m.pending==='in'?t('İstek','Request','طلب'):m.pending==='out'?t('Gönderildi','Sent','أرسل'):'›')+'</em>',m.tag,'class="profileRow"');
 let html='';
 if(companyTab==='friends'){
  html='<form><input type="search" autocomplete="off" id="peopleTerm" maxlength="32" placeholder="'+t('İsim veya kısa kimlik','Name or short ID','الاسم أو المعرّف')+'"><button>'+t('Ara','Search','بحث')+'</button></form>';
  if(matches.length)html+=matches.map(row).join('')+'<hr>';
  const people=society.people||[];
  html+='<h3>'+tabs.friends+' · '+people.filter(v=>v.friend).length+'</h3>'+people.map(row).join('');
  if(!people.length)html+='<p>'+t('Şehirde bir isme dokun ya da yukarıdan ara.','Select a name in town or search above.','اختر اسماً في المدينة أو ابحث أعلاه.')+'</p>';
  html+=btn('privacy',(society.only?'✓ ':'○ ')+t('Davetler yalnız arkadaşlardan','Invitations from friends only','دعوات من الأصدقاء فقط'));
  if(pinnedGear.size&&inTown()){
   html+='<h3>'+t('Favorilerim','Saved items','المفضلة')+'</h3>';
   for(const id of pinnedGear)html+=btn('pinned',engraving(catalog[id],me.c)+'<span>'+skinTitle(catalog[id],me.c)+'<small>'+houseName(catalog[id].tier)+'</small></span>','','class="gearSlot" data-item="'+id+'"')
  }
  if(self)html+='<p dir="ltr">#'+self+'</p>'
 }else if(companyTab==='recent'){
  html=(society.recent||[]).map(m=>'<div class="member">'+row(m)+(m.invite&&(!p||p.leader===self)?btn('invite',t('Davet et','Invite','دعوة'),m.tag):'')+'</div>').join('')||'<p>'+t('Son 20 savaş arkadaşın burada görünür.','Your last 20 fellow players appear here.','يظهر هنا آخر 20 لاعباً.')+'</p>'
 }else if(companyTab==='party'){
  const i=society.invite;
  if(i)html+='<h3>'+esc(i.leader.name)+' · '+t('Parti daveti','Invitation','دعوة')+'</h3>'+btn('join',t('Katıl','Join','انضم'))+btn('decline',t('Reddet','Decline','رفض'));
  if(!p)html+='<p>'+t('Aynı savaşa katıl. Aynı savaşta her geçerli parti öldürmesinden mesafe sınırı olmadan +1 KP asist kazan.','Fight together. Each eligible party kill earns +1 KP anywhere in the same battle.','قاتلوا معاً واحصلوا على نقطة مساعدة في المعركة نفسها.')+'</p>'+btn('create',t('Parti kur','Create party','إنشاء فريق'),'','class="primary"');
  else{
   const lead=p.leader===self,c=p.check;
   if(c){
    html+='<h3>'+region(c.mode)+(c.mode==='siege'?' · '+(c.team===1?t('Mavi','Blue','أزرق'):t('Kırmızı','Red','أحمر')):'')+' · '+(c.waiting?c.waiting+t(' yer bekleniyor',' seats needed',' مقاعد مطلوبة'):c.ready.length+'/'+p.members.length)+'</h3>';
    if(!c.ready.includes(self)&&!c.no.includes(self))html+=btn('ready',t('Hazırım','Ready','جاهز'))+btn('stay',t('Şehirde kal','Stay in city','البقاء في المدينة'));
    if(lead)html+=btn('abort',t('İptal','Cancel','إلغاء'))
   }else if(lead&&inTown()){
    html+='<h3>'+t('Birlikte gir','Enter together','دخول معاً')+'</h3>'+btn('rally','Arena','','data-mode="arena"')+btn('rally',t('Mavi Kale','Blue keep','الحصن الأزرق'),'','data-mode="siege" data-team="1"')+btn('rally',t('Kırmızı Kale','Red keep','الحصن الأحمر'),'','data-mode="siege" data-team="-1"')
   }
   html+='<h3>'+tabs.party+'</h3>'+p.members.map(m=>'<div class="member">'+row(m)+(m.tag===p.leader?'♛':lead?btn('transfer',t('Lider yap','Lead','قيادة'),m.tag)+btn('kick',t('Çıkar','Kick','إزالة'),m.tag):'')+'</div>').join('');
   html+=btn('ping','⚐ '+t('Konumumu işaretle','Mark my position','حدد موقعي'))+'<div id="partyLines"></div><form><input id="partyText" maxlength="160" autocomplete="off" placeholder="'+t('Parti sohbeti','Party chat','دردشة الفريق')+'"><button>'+t('Gönder','Send','أرسل')+'</button></form>';
   html+=btn('leave',t('Partiden ayrıl','Leave party','مغادرة'))+(lead?btn('disband',t('Partiyi dağıt','Disband','حل الفريق')):'')
  }
 }else if(visiting){
  const m=visiting,id=m.tag;
  html='<div class="heroCard">'+identity(m)+(id&&m.mode?'<small dir="ltr">#'+id+'</small>':'')+'</div>';
  if(companyTab==='profile'){
   html+=btn('inspect',t('Ekipmanı incele','Inspect equipment','فحص المعدات'),'','class="primary"');
   if(!m.self){
    html+=btn('report',t('Oyuncuyu bildir','Report player','إبلاغ'),id);
    if(m.blocked)html+=btn('unblock',t('Engeli kaldır','Unblock','رفع الحظر'),id);
    else{
     if(m.friend)html+=btn('unfriend',t('Arkadaşlıktan çıkar','Remove friend','إزالة الصديق'),id);
     else if(m.pending==='in')html+=btn('accept',t('Kabul et','Accept','قبول'),id)+btn('reject',t('Reddet','Decline','رفض'),id);
     else if(m.pending==='out')html+=btn('cancel',t('Gönderildi · Geri al','Sent · Cancel','إلغاء الطلب'),id);
     else if(m.available)html+=btn('request',t('Arkadaş ekle','Add friend','إضافة صديق'),id);
     if(m.invite&&(!p||p.leader===self))html+=btn('invite',t('Partiye davet et','Invite to party','دعوة للفريق'),id);
     html+=btn(m.muted?'unmute':'mute',m.muted?t('Sesi aç','Unmute','إلغاء الكتم'):t('Sessize al','Mute','كتم'),id)+btn('block',t('Engelle','Block','حظر'),id)
    }
   }
  }else{
   const active=m.gear[portraitSlot];
   html+=m.gear.map((id,i)=>{
    const item=catalog[id];
    return btn('slot',engraving(item,m.c)+'<span>'+slots[i]+' · '+(id<6&&i>=2?t('Kuşanılmadı','Empty','فارغ'):skinTitle(item,m.c))+'<small>'+houseName(item.tier)+'</small></span>','','class="gearSlot" data-slot="'+i+'" aria-pressed="'+(portraitSlot===i)+'"')
   }).join('');
   if(active>=6)html+=btn('pin',pinnedGear.has(active)?t('★ Favorilerden çıkar','★ Unpin','★ إزالة'):t('☆ Favorilere ekle','☆ Pin item','☆ حفظ القطعة'));
   if(!m.mode)html+='<p>'+t('Son kaydedilen görünüm','Last saved appearance','آخر مظهر محفوظ')+'</p>';
   if(inTown())html+=btn('try',tryMine?t('Geri dön','Back','عودة'):t('Bende dene','Try on me','جرّب عليّ'))+(active>=6?btn('store',t('Arven’e git','Visit Arven','زيارة التاجر')):'')
  }
 }
 body.innerHTML=html;
 if($('peopleTerm'))$('peopleTerm').value=term;
 if($('partyText'))$('partyText').value=draft;
 paintPartyChat();if(focused)$(focused)?.focus({preventScroll:true});body.scrollTop=scroll
}

function reportPlayer(tag){
 if(!online||touring)return;
 const tr=kaLocale==='tr',d=document.createElement('dialog');
 d.style='background:#101927;color:#ffe9bf;border:1px solid #a17b4b;width:min(92vw,440px);max-height:85dvh;padding:20px';
 d.innerHTML='<form style="display:grid;gap:10px;font:16px system-ui"><strong></strong><select style="min-height:44px"></select><textarea rows="3" maxlength="500"></textarea><output role="status"></output><button type="submit" style="min-height:44px"></button><button type="button" style="min-height:44px"></button></form>';
 const select=d.querySelector('select'),details=d.querySelector('textarea'),note=d.querySelector('output'),[send,close]=d.querySelectorAll('button');
 d.querySelector('strong').textContent=(tr?'Oyuncuyu bildir':'Report player')+' #'+tag;
 ['abuse','spam','other'].forEach((reason,i)=>select.add(new Option((tr?['Taciz','Spam','Diğer']:['Abuse','Spam','Other'])[i],reason)));
 details.placeholder=tr?'Mesaj veya açıklama. Kişisel bilgi paylaşma.':'Message or details. Omit private information.';
 send.textContent=tr?'Bildir':'Report';close.textContent=tr?'Kapat':'Close';close.onclick=()=>d.close();
 d.onkeydown=d.onkeyup=e=>e.stopPropagation();
 d.onclose=()=>d.remove();
 d.onsubmit=async e=>{
  e.preventDefault();if(send.disabled)return;
  send.disabled=true;note.textContent='…';
  try{
   const {receipt}=await accountRequest({action:'report',tag,reason:select.value,details:details.value.trim()});
   if(!receipt)throw Error();
   note.textContent=(tr?'Bildirim alındı. ':'Report received. ')+receipt;
   select.disabled=details.disabled=true
  }catch{send.disabled=false;note.textContent=tr?'Gönderilemedi. Tekrar dene.':'Could not send. Try again.'}
 };
 document.body.append(d);d.showModal()
}
