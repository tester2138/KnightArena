const profileKey=name=>'ka.forge.1.'+name.normalize('NFC').toLocaleLowerCase('tr-TR');
let fitting=wardrobe(),look=0,section=0,pick=6,whole=false,angle=.23,rotating=false,forgeTime=0;
let wallet={wallet:'0',lifetime:'0',owned:[0,1,2,3,4,5],remaining:'0'},marketSend,kaReady=false;
let singleView,buySet=false,useLegacy=false;
let saving='',asking='',confirmation,returnBag,merchantIntent,soloAngle=.23,shopNote='',studioBounds;
const forgeOpen=()=>panel==='shop'||panel==='bag';
const kpText=(tr,en,ar)=>kaLocale==='tr'?tr:kaLocale==='ar'&&ar?ar:marketWords.get(en)||kaTerm(en)||en;
const kpNumber=new Intl.NumberFormat(typeof kaMarket==='undefined'?kaLocale:kaMarket,{maximumFractionDigits:0});
const cost=n=>kpNumber.format(n)+' KP';
function refreshLook(){
 look=0;fitting=wardrobe();
 $('legend').textContent=kaText('Güneş Tahtı’nı dene');
 $('showWings').hidden=true
}
function setLook(tier){
 const gear=slots.map((_,j)=>tier*6+j);return wardrobe({owned:gear,gear})
}
const enRelics=[
 'Steel sword|Ember Sword|Rime Sword|Thorn Sword|Crescent Sword|Dawn Sword|Storm Hammer|Breakwater|Horizon Spear|Scorpion Scythe|Final Judgment',
 'Steel daggers|Ember Daggers|Rime Daggers|Thorn Daggers|Crescent Daggers|Dawn Daggers|Twin Sparks|Blood Coral Twins|Twin Meteors|Moment & Eternity|Night & Day',
 'Field bow|Ember Bow|Rime Bow|Thorn Bow|Crescent Bow|Dawn Bow|Northwind Bow|Tide Bow|Seven Stars|Minute Hand|First Light',
 'Field staff|Ember Staff|Rime Staff|Thorn Staff|Crescent Staff|Dawn Staff|Lightning Staff|Abyssal Pearl|Celestial Sphere|Hourglass|Axis of Eternity'
].map(s=>s.split('|'));
const enParts=['Field Armour|No wings|No cape|No crown|No aura','Copper Watch|Swallow|Crimson Banner|Spark|First Fire','Iceguard|Snow Falcon|Northern Mist|Moon Crown|Aurora','Rootplate|Wood Spirit|Ivy|Laurel|Ancient Breath','Night Veil|Raven|Twilight|Eclipse|Violet Orbit','Emperor|Phoenix|Dynasty|Daystar|First Light','Thunder|Sailbreaker|Downpour|Lightning Crest|Eye of the Storm','Coral Citadel|Tide|Undercurrent|Pearl Circlet|Crimson Tide','Sky Atlas|Milky Way|Night Chart|North Star|Seven Lights','Clock Tower|Twin Horizons|Forgotten Age|Clock Hands|Last Second','Eternal Plate|Endless Dawn|First Dynasty|Eternal Laurel|Silent Sun'].map(s=>s.split('|'));
const enHouse='Sentinel|Ember Forge|Frost|Emerald Oath|Seal of Night|Sun Throne|Storm Pact|Red Coral|Starweave|Time Rift|Eternal Crown'.split('|');
function houseName(t){if(kaLocale==='ar')return arHouses[t];return kaLocale==='tr'?houses[t][0]:t<6&&kaLocale!=='en'?kaText(houses[t][0]):enHouse[t]}
function skinTitle(i,c=me.c){
 return kpText(i.looks[c].displayNameKey,i.slot?enParts[i.tier][i.slot-1]:enRelics[c][i.tier],i.slot?arParts[i.tier][i.slot-1]:arRelics[c][i.tier])
}
function forecast(){
 const gear=whole?setLook(catalog[pick].tier).gear:me.gear.slice();
 gear[section]=pick;return {gear,skin:catalog[gear[0]].tier}
}
const coinArt=new Map();
function engraving(i,c){
 const t=i.tier,key=c+'-'+i.id;
 if(coinArt.has(key))return coinArt.get(key);
 const plate=globalThis.lootGuide?.storeArt?.(i,c);
 if(plate){
  const icon='<i class="gearPrint" aria-hidden="true">'+plate+'</i>';
  coinArt.set(key,icon);return icon
 }
 const [,gem,ink,gold]=houses[t];
 let art='';
 if(i.slot===0&&t){
  let paths='';
  for(const s of c===1?[-1,1]:[1]){
   const {facets,seams,stones}=relic(c,t,s,false);
   const pos=([x,y])=>[c===3&&x<.8?80+(x-.8)*24:x*100,y*(c===3?115:100)+(c===1?13*s:0)].map(n=>n.toFixed(1)).join(',');
   for(let [a,b,d,e,col] of facets)paths+='<polygon points="'+[a,b,d,e].map(pos).join(' ')+'" fill="'+col+'"/>';
   for(let [a,b,w,col] of seams)paths+='<path d="M'+pos(a)+' L'+pos(b)+'" stroke="'+col+'" stroke-width="'+max(c===3?1.7:c===2?2.8:2,200*w)+'"/>';
   for(let [a,w,col] of stones)paths+='<circle cx="'+pos(a).split(',')[0]+'" cy="'+pos(a).split(',')[1]+'" r="'+max(w*100,3)+'" fill="'+col+'"/>';
  }
  if(c===2)paths+='<path d="M-92 -23H92" stroke="#ecdcb8" stroke-width="2"/>';
  const box=['-33 -88 180 180','-17 -50 100 100','-112 -112 224 224','35 -55 111 110'][c];
  art='<svg viewBox="'+box+'" style="transform:rotate(-44deg);filter:drop-shadow(0 1px 1px #000) drop-shadow(0 0 1px '+gold+')" aria-hidden="true">'+paths+'</svg>'
 }else if(t){
  let detail='';
  for(let s of [-1,1]){
   detail+='<g transform="scale('+s+' 1)" stroke="'+gold+'" stroke-width="1.4" fill="'+ink+'">';
   if(i.slot===2)for(let j=0;j<(t===1?3:t===10?9:6);j++){
    const end=(t===1?18:t===10?27:22)+(t===5?6*(j%2):4*cos(j*t));
    detail+='<path d="M1 9 Q4 -15 '+end+' '+((t===1?-11:-23)+j*(t===10?4:5))+' Q18 '+(j*(t===10?4:6)-4)+' 2 11" fill="'+(j%2?ink:gem)+'"/>'
   }
   if(i.slot===1&&t>=5)for(let j=0;j<(t===10?3:2);j++)detail+='<path d="M8 -11L'+(c===0?27:17)+' '+(-17+5*j)+'L17 '+(3+6*j)+'Z" fill="'+(j%2?gem:ink)+'"/>';
   if(i.slot===1)detail+='<path d="M0 -10L10 -19L23 -11L16 -4L11 15L0 21"/><path fill="'+gem+'" d="M0 8L14 '+(-6-t%4*3)+'L0 2"/>';
   if(i.slot===3)detail+='<path d="M0 -17L9 -19L20 18L0 '+(13+t%5*2)+'Z"/><path d="M6 -10L12 14"/>';
   if(i.slot===3&&t>1)detail+='<path d="M1 -9L10 8L1 3M0 12L17 16" fill="'+gem+'"/>';
   if(i.slot===4&&t>4)detail+='<path d="M8 1L15 -23L16 8Z" fill="'+gem+'"/>';
   if(i.slot===4)detail+='<path d="M0 -19L10 -2L22 '+(-9-t%4*3)+'L16 10L0 14Z"/>';
   if(i.slot===5)for(let j=0;j<1+t%5;j++)detail+='<path d="M0 -22l2 -4 2 4 -2 4Z" transform="rotate('+(j*35)+' 0 0)" fill="'+gem+'"/>';
   if(i.slot===5)detail+='<ellipse rx="'+(6+t)+'" ry="22" transform="rotate(35)" fill="none"/><circle cx="11" cy="-13" r="3" fill="'+gem+'"/>';
   detail+='</g>'
  }
  art='<svg viewBox="-32 -32 64 64">'+detail+'<path fill="'+gem+'" stroke="'+gold+'" d="M0 -7L5 0L0 7L-5 0Z"/></svg>'
 }else art=sigil(c,0,gold);
 coinArt.set(key,art);return art
}
// The studio double has no network id. This choreography never casts a real skill.
let rehearsal=null;
function setRehearsal(active){
 rehearsal=active?{start:forgeTime}:null;poses.delete(0);
 const btn=$('rehearse');
 btn.setAttribute('aria-pressed',String(active));
 btn.textContent=active?'Ⅱ '+kpText('Durdur','Stop','إيقاف'):'▶ '+kpText('Savaş provası','Battle preview','معاينة القتال')
}
function studio(dt){
 const old=time;forgeTime+=dt;time=forgeTime;
 const p={c:me.c,...(tryingProfile||forecast()),id:0,x:0,z:0,yaw:angle};
 const rect=$(tryingProfile?'figure':'plinth').getBoundingClientRect(),cw=rect.width/innerWidth*W,ch=rect.height/innerHeight*H;
 const cx=(rect.left+rect.width/2)/innerWidth,cy=(rect.top+rect.height/2)/innerHeight;
 const f=H*1.02,dx=(.5-cx)*W/f,dy=(cy-.5)*H/f;
 // Aim through the clear area. In portrait, moving the eye alone puts it under the floor.
 const tilt=Math.max(.042,Math.atan(-dy)+.045),sn=sin(tilt),cs=cos(tilt);
 const k=f/max(1,.434*ch),h=f/max(1,.433*cw);
 const frame=studioBounds?.frame===W+'x'+H?studioBounds:null;
 let d=frame?.d||Math.max(3.4,1.56*h,1.43*k),center=frame?.center||1.21;
 if(rehearsal&&frame){
  const t=time-rehearsal.start;
  if(t>=6.6)setRehearsal(false);
  else{
   const ease=x=>.5-.5*cos(Math.PI*min(1,max(0,x)));
   const turn=ease((t-.35)/5.68),space=ease(t/.46)*ease((6.6-t)/.57);
   p.yaw=angle+TAU*turn;
   p.run=t>.5&&t<2.17;
   const pose=poses.get(0);
   if(pose&&p.run)pose.stride+=dt*10.8;
   if(t>1.16&&t<1.88)p.air=1.88-t;
   for(const [at,k] of [[2.26,0],[3.12,1],[4.49,6]])if(t>=at){
    attacks[0]={k,t:rehearsal.start+at,yaw:p.yaw}
   }
   d+=space*(Math.max(d*1.1,2.14*k,2.04*h)-d);center+=space*.48
  }
 }
 camera(dx*d,center+dy*d*cs,-dy*d*sn,Math.PI,tilt,d);
 try{knight(p,0,true)}finally{delete attacks[0]}
 if(!frame){
  // Each horizontal slice sweeps a circle over a full turn. Solve both vertical planes
  // independently, then the side planes, including the off-axis projection.
  let top=-Infinity,bottom=-Infinity,side=0;
  const ky=1/k,high=ky+dy,low=ky-dy;
  for(let j=0;j<idx;j+=10){
   const radius=hypot(geometry[j],geometry[j+2])+.047,y=geometry[j+1];
   top=max(top,y*(cs+sn*high)+radius*Math.abs(cs*high-sn));
   bottom=max(bottom,-y*(cs-sn*low)+radius*Math.abs(cs*low+sn))
  }
  const height=(top+bottom)*k/2;
  const mid=(top-height/k)/(cs+sn*dy);
  const factor=hypot(h,(1+Math.abs(dx)*h)*cs);
  for(let j=0;j<idx;j+=10){
   const radius=hypot(geometry[j],geometry[j+2])+.055;
   side=max(side,radius*factor+Math.abs(geometry[j+1]-mid)*sn*(1+Math.abs(dx)*h))
  }
  studioBounds={frame:W+'x'+H,d:max(2.4,side,height-mid*sn)+.09,center:mid}
 }
 if(!tryingProfile)globalThis.daggerHunt?.drawEffects?.(performance.now(),p);
 shadowCount=idx;atmosphere(true);finish();time=old
}
const planNow=()=>Atlas.offer(wallet,pick,buySet,useLegacy);
const pendingKey=()=>'ka3.pending.'+me.name;
function syncWallet(a){
 const last=wallet;
 wallet=a;globalThis.daggerHunt?.update(a);
 if(a.recent)awardReceipts(a.recent);
 if(me&&online&&a.level>last.level&&a.publicId===last.publicId&&!matchMedia('(prefers-reduced-motion: reduce)').matches)for(const id of ['stats','identity'])$(id)?.animate([{filter:'brightness(1)'},{filter:'brightness(2.4)'},{filter:'brightness(1)'}],600);
 if(me&&online&&+a.play>0&&last.play==='0')message(kpText('Savaşarak KP (Kill Points) kazanırsın','Earn KP (Kill Points) in battle','اكسب KP في القتال'),3);
 if(me&&+last.wallet<500&&+a.wallet>=500&&!localStorage.getItem('ka3.seen.'+me.name))$('bag').classList.add('available')
}
function validOffer(q){
 const plan=planNow();
 return q?.near&&q.version===wallet.version&&q.catalogVersion===Atlas.version&&q.expires>Date.now()&&
  q.useLegacy===useLegacy&&q.burn===plan.burn&&
  (buySet?q.scope==='SET'&&q.setNo===catalog[pick].tier&&!('itemId'in q):q.scope==='ITEM'&&q.itemId===pick&&!('setNo'in q))&&
  +q.total===plan.total&&+q.after===Number(wallet.wallet)-plan.total&&
  ['ids','costs','missing'].every(k=>Array.isArray(q[k])&&q[k].length===plan[k].length&&q[k].every((v,j)=>String(v)===String(plan[k][j])))
}
function shopReply({status,request,self,...data}){
 if(self)syncWallet(self);
 if(status==='quote'){
  if(request!==asking||!forgeOpen())return;
  asking='';
  if(validOffer(data)){
   confirmation=Object.freeze({...data,missing:Object.freeze(data.missing),costs:Object.freeze(data.costs),ids:Object.freeze(data.ids)})
  }else shopNote=kpText('Teklif değişti','Offer changed','تغيّر العرض')
 }else if(request===saving){
  if(status==='pending'||status==='unknown'){
   shopNote=kpText('İşlem kontrol ediliyor','Checking receipt','جارٍ التحقق من الإيصال');
   if(status==='pending')setTimeout(()=>recoverSale(),1500);
   else {saving='';sessionStorage.removeItem(pendingKey());shopNote=kpText('Kayıt bulunamadı. Yeniden kontrol et.','Receipt not found. Check your inventory.')}
  }else{
   saving='';sessionStorage.removeItem(pendingKey());
   if(status==='applied'){
    if(self.gear[2]>2)wingsVisible=true;
    shopNote=(buySet?houseName(catalog[pick].tier):skinTitle(catalog[pick]))+' · '+kaText('Kuşanıldı');
    useLegacy=false; tone(410,.35,.07,'sine',820)
   }else shopNote=kpText('Teklif yenilendi. Tekrar kontrol et.','Offer refreshed. Review again.')
  }
 }else if(request===asking){asking='';shopNote=kpText('Teklif yenilendi','Offer refreshed')}
 if(forgeOpen())forgePanel()
}
function recoverSale(){
 const id=sessionStorage.getItem(pendingKey());if(!id||!kaReady)return;
 saving=id;marketSend({shop:{op:'status',requestId:id}})
}
function shopRequest(op){
 const requestId=crypto.randomUUID(),item=catalog[pick];
 let scope=buySet?{scope:'SET',setNo:item.tier}:{scope:'ITEM',itemId:pick};
 if(op==='commit'){
  if(!validOffer(confirmation)){confirmation=null;shopNote=kpText('Teklifi tekrar al','Request a new quote','اطلب عرضاً جديداً');return}
  const q=confirmation;
  scope={scope:q.scope,...(q.scope==='SET'?{setNo:q.setNo}:{itemId:q.itemId}),expectedVersion:q.version,catalogVersion:q.catalogVersion,quoteId:q.quoteId}
 }
 if(op==='quote')asking=requestId;
 else{saving=requestId;sessionStorage.setItem(pendingKey(),requestId)}
 marketSend({shop:{op,requestId,useLegacy,useBalance:op==='commit'&&!!$('spendCarry')?.checked,catalogVersion:Atlas.version,expectedVersion:wallet.version,...scope,quoteId:confirmation?.quoteId}});
 confirmation=null
}
function forgePanel(){
 const ledger=$('ledger'),bag=panel==='bag',item=catalog[pick],tier=item.tier;
 if(confirmation&&!validOffer(confirmation)){confirmation=null;shopNote=kpText('Teklifi tekrar al','Request a new quote','اطلب عرضاً جديداً')}
 const key=[useLegacy,buySet,panel,pick,whole,wallet.version,asking,saving,shopNote,confirmation?.quoteId,kaReady,townPlan.nearVendor(me),me.gear.join('.')].join('/');
 if(ledger.dataset.key===key)return;
 const same=ledger.dataset.slot===panel+section,scroll=same?ledger.querySelector('.shelf')?.scrollTop:0;
 ledger.dataset.key=key;ledger.dataset.slot=panel+section;
 const regular=Atlas.offer(wallet,pick,buySet),discount=Atlas.offer(wallet,pick,buySet,true);
 if(!discount.old)useLegacy=false;
 const {ids,missing,total,old,extra}=planNow(),on=ids.every(id=>me.gear[id%6]===id),lack=total-Number(wallet.wallet)+Number(wallet.held||0);
 const preview=bag&&(!tier&&wallet.owned.filter(id=>id%6===section).length===1||!!missing.length);
 const unavailable=!kaReady&&!bag;
 const t=kpText,go=t('Şehre dön','Return to city','العودة إلى المدينة'),trying=t('Mağazada dene','Try in shop','جرّب في المتجر');
 let action=saving?t('Kaydediliyor…','Saving…','جارٍ الحفظ'):asking?t('Teklif alınıyor…','Checking…','جارٍ التحقق…'):preview?trying:unavailable?t('Güncellemek için yenile','Reload to update','أعد التحميل للتحديث'):
 on?kaText('Kuşanıldı'):!missing.length?buySet?t('Seti kuşan','Equip set','تجهيز الطقم'):!tier&&section>=2?t('Çıkar','Remove','إزالة'):kaText('Kuşan'):
 extra?t('Envanter dolu','Inventory full','الحقيبة ممتلئة'):lack>0?t('Yetersiz bakiye','Insufficient KP','رصيد غير كافٍ'):!townPlan.nearVendor(me)?t('Arven’e git','Walk to Arven','اذهب إلى آرفن'):buySet?t('Seti tamamla ve kuşan','Complete & equip','إكمال وتجهيز'):t('Al ve kuşan','Buy & equip','شراء وتجهيز');
 const part=t('Parça','Piece','قطعة'),set=t('Set','Set','طقم'),scope=buySet?set:part;
 const parts=wallet.owned.filter(id=>catalog[id].tier===tier).length;
 const tabs=slots.map((slot,j)=>'<button data-slot="'+j+'" aria-pressed="'+(section===j)+'">'+slot+'</button>').join('');
 const items=catalog.filter(i=>i.enabled&&i.slot===section&&(bag?wallet.owned.includes(i.id):i.tier));
 const list=items.map(i=>{
  const active=me.gear[section]===i.id,got=wallet.owned.includes(i.id);
  const offer=Atlas.offer(wallet,i.id,false),price=i.price;
  const label=!offer.missing.length?(active?kaText('Kuşanıldı'):kaText('Sende')):cost(price);
  return '<button class="ware" style="--tone:'+houses[i.tier][1]+'" data-id="'+i.id+'" aria-pressed="'+(pick===i.id)+'">'+
   engraving(i,me.c)+'<span><span class="piece">'+(typeof pinnedGear!=='undefined'&&pinnedGear.has(i.id)?'★ ':'')+skinTitle(i)+'</span><small>'+houseName(i.tier)+'</small></span><b>'+
   (bag?active?kaText('Kuşanıldı'):'':label)+'</b></button>'
 }).join('');
 $('forge').style.setProperty('--gem',houses[tier][1]);
 const note=extra?extra+t(' yer daha gerekiyor',' more slots needed',' أماكن إضافية'):shopNote||(!bag&&lack>0?cost(lack)+t(' eksik',' short',' مطلوبة'):preview?t('Görünümü karakterinde dene','Preview on your character','عاين على شخصيتك'):t('Yalnız görünüm değişir','Cosmetic only','مظهر فقط'));
 const amount=bag||!missing.length?'':' · '+cost(total);
 const count=parts===6?t('Set tamamlandı','Set complete','اكتمل الطقم'):t(parts+' parça sende · '+(6-parts)+' parça eksik',parts+' owned · '+(6-parts)+' missing',parts+' لديك · '+(6-parts)+' متبقية');
 const options=bag?'':'<div class="purchaseMode"><button data-buy="piece" aria-pressed="'+!buySet+'">'+t('Parça al','Piece','قطعة')+'</button><button data-buy="set" aria-pressed="'+buySet+'">'+t('Eksik seti tamamla','Complete set','إكمال الطقم')+'</button></div>';
 const legacy=discount.old&&!bag?'<button id="legacyInfo" aria-pressed="'+useLegacy+'">'+(useLegacy?'✓ ':'')+t('Devir hakkı','Legacy price','حق سابق')+' · '+cost(discount.total)+'</button>':'';
 const charge=!bag&&kaReady&&missing.length&&lack<=0&&townPlan.nearVendor(me)&&!saving&&!asking;
 ledger.innerHTML='<header><div><small>ARVEN　 /　'+String(tier).padStart(2,'0')+'</small><h2>'+kaText(bag?'Envanter':'Hisar Çarşısı')+'</h2></div><strong>'+t('Bakiye','Balance','الرصيد')+' ◆ '+cost(wallet.wallet)+'<span class="capacity" dir="ltr">'+wallet.owned.length+' / '+Atlas.capacity+'</span></strong></header>'+
 '<div class="categories">'+tabs+'</div><div class="shelf">'+list+'</div>'+
 options+legacy+'<div class="tradeLine"><span>'+note+'</span>'+(bag?'<button id="details">◇ '+t('Koleksiyon','Collection','المجموعة')+'</button>':'<b>'+(missing.length?(old?'<s>'+cost(regular.total)+'</s> ':scope+' ')+cost(total):kaText('Sende'))+'</b>')+'</div>'+
 '<button id="acquire" '+(saving||asking||!preview&&!unavailable&&(on||extra||lack>0)?'disabled':'')+'>'+action+'</button>';
 $('legendary').innerHTML='<div class="inscription"><small>'+(whole?set:part)+'　 /　'+(tier?count:houseName(0))+'</small><h2>'+(whole?kpText(item.looks[me.c].classSetNameKey,outfitNames[me.c][tier-1],arHouses[tier]):skinTitle(item))+'</h2></div>'+
 (tier?'<button data-all="1">'+(whole?t('Parçaya dön','Back to piece','الرجوع للقطعة'):t('Seti dene','Try set','جرّب الطقم'))+'</button>':'')+
 (returnBag?'<button id="backBag">'+kaText('Envanter')+'</button>':'');
 const shelf=ledger.querySelector('.shelf'),row=shelf.querySelector('[aria-pressed=true]');
 shelf.scrollTop=scroll||0;
 shelf.onscroll=()=>{if(!shelf.resizing)shelf.savedOffset=shelf.scrollTop};
 revealWare(shelf);
 ledger.querySelector('.categories [aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
 const dlg=$('confirmSale');
 if(confirmation){
  const q=confirmation;
  const spend=q.burn-q.old;
  dlg.innerHTML='<small>'+scope+'　 /　'+q.missing.length+(q.old?' · '+t('Devir fiyatı','Legacy price','سعر التحويل'):'')+'</small><h2>'+(q.scope==='SET'?houseName(q.setNo):skinTitle(catalog[q.itemId]))+'</h2><div class="bill">'+
  q.missing.map((id,j)=>'<p>'+skinTitle(catalog[id])+'<b dir="ltr">'+cost(q.list[j])+(q.list[j]>+q.costs[j]?' − '+cost(q.list[j]-q.costs[j])+' = '+cost(q.costs[j]):'')+'</b></p>').join('')+
  (q.old&&buySet?'<small>'+t('Tek ürün teklifleri birlikte kullanılamaz.','Individual offers cannot be combined.','لا يمكن جمع العروض الفردية.')+'</small>':'')+
  (+wallet.remaining?'<p>'+t('Kalan devir hakkı','Legacy balance left','الرصيد السابق المتبقي')+'<b>'+cost(Number(wallet.remaining)-q.burn)+'</b></p>':'')+
  (spend?'<label><input id="spendCarry" type="checkbox"> '+cost(spend)+t(' devir hakkını normal fiyatta kullan',' of legacy balance at standard price',' من الرصيد السابق بالسعر العادي')+'</label>':'')+
  '</div><p>'+t('Toplam','Total','المجموع')+'<b>'+cost(q.total)+'</b></p><p>'+t('Kalan','Remaining','المتبقي')+'<b>'+cost(confirmation.after)+'</b></p>'+
  '<footer><button id="cancelSale">'+t('Vazgeç','Cancel','إلغاء')+'</button><button id="signSale">'+t('Onayla','Confirm','تأكيد')+'</button></footer>';
  if(spend){$('signSale').disabled=true;$('spendCarry').onchange=e=>$('signSale').disabled=!e.target.checked}
  if(!dlg.open)dlg.showModal()
 }else dlg.close()
}
function snapshotLook(){return {pick,section,angle,whole,soloAngle,singleView,useLegacy,buySet,scroll:$('ledger').querySelector('.shelf')?.scrollTop||0}}
function restoreLook(view){
 ({pick,section,angle,whole,soloAngle,singleView,useLegacy=false,buySet=false}=view);studioBounds=null;shopNote='';forgePanel();
 $('ledger').querySelector('.shelf').scrollTop=view.scroll
}
function openForge(){
 setRehearsal(false);
 section=0;whole=false;singleView=null;useLegacy=buySet=false;angle=.23;forgeTime=time;poses.delete(0);shopNote='';studioBounds=null;returnBag=null;
 pick=panel==='bag'?me.gear[section]:6;
 if(panel==='bag'&&+wallet.wallet>=500){$('bag').classList.remove('available');localStorage.setItem('ka3.seen.'+me.name,'1')}
 $('ledger').dataset.key='';forgePanel()
}
function forgeBack(){
 if(rehearsal){setRehearsal(false);return}
 if(confirmation){confirmation=null;forgePanel();return}
 if(whole&&singleView){restoreLook(singleView);return}
 if(returnBag){panel='bag';let v=returnBag;returnBag=null;restoreLook(v);return}
 asking='';toggle(panel)
}
function atArven(){
 if(!merchantIntent)return false;
 const view=merchantIntent;merchantIntent=null;atGate=townPlan.vendor;toggle('shop');restoreLook(view);

 return true
}
function forgeAction(e){
 const b=e.target.closest('button');if(!b)return;
 let a=b.dataset;
 if(b.id==='rehearse'){setRehearsal(!rehearsal);return}
 if(rehearsal)setRehearsal(false);
 if(b.id==='leaveForge'){confirmation=null;asking='';$('confirmSale').close();toggle(panel);return}
 if(b.id==='cancelSale'){forgeBack();return}
 if(saving||asking)return;
 shopNote='';studioBounds=null;
 if(b.id==='legacyInfo'){useLegacy=!useLegacy;forgePanel();return}
 if(a.buy){buySet=a.buy==='set';useLegacy=false;forgePanel();return}
 if(a.id!==undefined||a.slot!==undefined||b.id==='backBag')useLegacy=buySet=false;
 if(b.id==='signSale'&&confirmation){shopRequest('commit')}
 else if(b.id==='backBag'){whole=false;forgeBack();return}
 else if(b.id==='details'){if(globalThis.daggerHunt?.open())return;shopNote=(wallet.owned.length-6)+' / 60 · '+classes[me.c][0]}
 else if(a.slot!==undefined){
  section=+a.slot;pick=panel==='bag'?me.gear[section]:6*catalog[pick].tier+section;
  angle=catalog[pick].looks[me.c].previewPose;whole=false;singleView=null
 }else if(a.id!==undefined){pick=+a.id;if(pick<6)whole=false}
 else if(a.all){
  if(whole){forgeBack();return}
  singleView=snapshotLook();soloAngle=angle;angle=.23;whole=true
 }else if(b.id==='acquire'){
  const plan=planNow();
  if(panel==='bag'&&(plan.missing.length||pick<6&&wallet.owned.filter(id=>id%6===section).length===1)){
   returnBag=snapshotLook();panel='shop';if(pick<6)pick+=6
  }else if(!kaReady){location.reload();return}
  else if(!plan.missing.length)shopRequest('equip');
  else if(plan.extra||plan.total>Number(wallet.wallet)-Number(wallet.held||0))return;
  else if(!townPlan.nearVendor(me)){
   const view=snapshotLook();toggle(panel);walkToGate(townPlan.vendor);merchantIntent=walkRoute?view:null;notifyInput?.();return
  }else shopRequest('quote')
 }
 forgePanel()
}
function revealWare(shelf){
 requestAnimationFrame(()=>{
  if(!shelf?.isConnected)return;
  const row=shelf.querySelector('[aria-pressed=true]');if(!row)return;
  const a=shelf.getBoundingClientRect(),b=row.getBoundingClientRect();
  if(b.top<a.top)shelf.scrollTop+=b.top-a.top;
  else if(b.bottom>a.bottom)shelf.scrollTop+=b.bottom-a.bottom
 })
}
function bindForge(){
 if(typeof ResizeObserver==='function'){
  const resize=new ResizeObserver(()=>revealWare($('ledger').querySelector('.shelf')));
  resize.observe($('ledger'))
 }
 addEventListener('resize',()=>{
  if(!forgeOpen())return;
  rotating=false;
  const shelf=$('ledger').querySelector('.shelf');
  if(shelf)shelf.resizing=true;
  requestAnimationFrame(()=>{
   studioBounds=null;
   if(shelf){shelf.scrollTop=shelf.savedOffset??shelf.scrollTop;shelf.resizing=false;revealWare(shelf)}
   $('ledger').querySelector('.categories [aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})
  })
 });
 $('nick').addEventListener('input',refreshLook);refreshLook();
 $('legend').onclick=()=>{
  if(look){refreshLook();return}
  look=5;fitting=setLook(5);wingsVisible=true;$('showWings').hidden=false;
  $('showWings').textContent=kaText('Kanatları gizle');$('legend').textContent=kaText('Kuşanılanlara dön')
 };
 $('forge').insertAdjacentHTML('afterbegin','<button id="rehearse" type="button"></button><div id="plinth"></div><dialog id="confirmSale"></dialog>');
 $('confirmSale').oncancel=e=>{e.preventDefault();forgeBack()};
 $('forge').onclick=forgeAction;
 let lastX;
 $('forge').onpointerdown=e=>{
  if(e.target.closest('button,#ledger,dialog'))return;
  if(rehearsal){angle=poses.get(0)?.yaw??angle;setRehearsal(false)}
  lastX=e.clientX;rotating=true;$('forge').setPointerCapture(e.pointerId)
 };
 $('forge').onpointermove=e=>{if(rotating){angle+=(e.clientX-lastX)*.012;lastX=e.clientX}};
 $('forge').onlostpointercapture=()=>rotating=false;
 $('bag').onclick=()=>toggle('bag')
}
