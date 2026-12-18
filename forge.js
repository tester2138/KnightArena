// Local collections belong to a fighter name. Currency is never restored on join.
const profileKey=name=>'ka.forge.1.'+name.normalize('NFC').toLocaleLowerCase('tr-TR');
function loadCollection(name){
 try{return wardrobe(JSON.parse(localStorage.getItem(profileKey(name))||'{}'))}catch{return wardrobe()}
}
let wish=0;
function nextWish(){
 return catalog.find(i=>i.tier&&!me.owned.includes(i.id))?.id||0
}
function startWish(){
 wish=nextWish();
 if(!net)try{
  let value=JSON.parse(localStorage.getItem(profileKey(me.name))||'{}').wish;
  if(Number.isInteger(value)&&catalog[value]&&!me.owned.includes(value))wish=value
 }catch{}
}
function trackWish(){
 if(me.owned.includes(wish))wish=nextWish();
 if(!wish)return '<div class="goal">◆ Beş ocak tamamlandı · 30/30</div>';
 let item=catalog[wish],left=max(0,item.price-me.np);
 return '<div class="goal" style="--goal:'+houses[item.tier][1]+'">◆ '+skinTitle(item)+'　'+(left?me.np+' / '+item.price+' NP':'B · Satın alabilirsin')+'<i style="width:'+min(100,me.np/item.price*100)+'%"></i></div>'
}
function saveCollection(){
 if(net)return;
 try{localStorage.setItem(profileKey(me.name),JSON.stringify({owned:me.owned,gear:me.gear,wish}));return true}
 catch{return false}
}
let fitting=wardrobe(),look=0,section=0,pick=6,whole=false,angle=.23,rotating=false,forgeTime=0,waiting=null,writeFailed=false;
const forgeOpen=()=>panel==='shop'||panel==='bag';
function refreshLook(){
 look=0;
 fitting=net?wardrobe():loadCollection(esc($('nick').value.trim())||'Gezgin');
 $('legend').textContent='Güneş Tahtı’nı dene';
 $('showWings').hidden=!tierOf(fitting,2)
}
function setLook(tier){
 const gear=slots.map((_,j)=>tier*6+j);
 return wardrobe({owned:gear,gear})
}
function skinTitle(i){
 return i.slot?i.name:i.name+' '+['Kılıcı','Hançerleri','Yayı','Asası'][me.c]
}
function forecast(){
 let gear=whole?setLook(catalog[pick].tier).gear:me.gear.slice();
 gear[section]=pick;
 return {gear,skin:catalog[gear[0]].tier}
}
function studio(dt){
 let old=time;forgeTime+=dt;time=forgeTime;
 let p={...forecast(),id:0,x:0,z:0,yaw:angle+.047*sin(time),c:me.c};
 let left=$('ledger').offsetWidth/innerWidth,d=max(3.38+.13*tierOf(p,2),3.71*H/((1-left)*W));
 camera(-(captureFrame?0:left*.49)*W*d/H, .93,0,Math.PI,.048,d);
 knight(p,0,true);shadowCount=idx;atmosphere(true);finish();time=old
}
function forgePanel(){
 let bag=panel==='bag',item=catalog[pick],tier=item.tier,house=houses[tier],owned=me.owned.includes(pick),on=me.gear[section]===pick;
 let count=me.owned.length-6,missing=max(0,item.price-me.np);
 let text=on?'Kuşanıldı':owned?'Kuşan':missing?missing+' NP eksik':'Satın al ve kuşan  ·  '+item.price+' NP';
 let items=catalog.filter(i=>i.slot===section&&(!bag||me.owned.includes(i.id)));
 let key=JSON.stringify([panel,pick,me.gear,me.np,me.owned,whole,waiting,writeFailed,wish]);
 if($('ledger').dataset.key===key)return;
 $('ledger').dataset.key=key;
 $('forge').style.setProperty('--gem',house[1]);
 let tabs=slots.map((slot,j)=>'<button data-slot="'+j+'" aria-pressed="'+(section===j)+'">'+slot+'</button>').join('');
 let list=items.map(i=>{
  let active=me.gear[section]===i.id,got=me.owned.includes(i.id);
  return '<button class="ware" style="--tone:'+houses[i.tier][1]+'" data-id="'+i.id+'" aria-pressed="'+(pick===i.id)+'">'+
   sigil(...[[me.c,0],[0,5],[1,5],[3,3],[0,6],[0,4]][section],houses[i.tier][1])+
   '<span>'+skinTitle(i)+'<small>'+houses[i.tier][0]+'</small></span><b>'+(active?'Kuşanıldı':got?'Sende':i.price+' NP')+'</b></button>'
 }).join('');
 $('ledger').innerHTML='<header><div><small>KÜL HİSARI　/　BEŞ OCAK</small><h2>'+ (bag?'Envanter':'Hisar Çarşısı')+'</h2></div><strong>◆ '+me.np+' NP</strong></header>'+
 '<div class="switch"><button data-tab="shop" aria-pressed="'+(!bag)+'">Mağaza</button><button data-tab="bag" aria-pressed="'+bag+'">Envanter　'+count+'/30</button></div>'+
 '<div class="categories">'+tabs+'</div><div class="shelf">'+list+'</div>'+
 '<div class="account">'+(bag&&items.length===1?'Henüz bu türde bir parça almadın. Mağazada dene.':'Rakip +3 NP　·　Ölüm −1 NP　·　Talim 0 NP')+'</div>'+
 '<button id="acquire" '+(on||waiting!==null||(!owned&&missing)?'disabled':'')+'>'+(waiting!==null?'Bekleniyor…':text)+'</button>'+
 '<div class="account">'+(writeFailed?'Kayıt yapılamadı. Eşyalar yalnız bu oturumda.':net?'Ortak arenada savaş devam ediyor. Alımlar oturumluk.':'Savaş durdu. NP her girişte sıfırlanır, eşyaların kalır.')+'</div>';
 let parts=me.owned.filter(id=>catalog[id].tier===tier).length;
 $('legendary').innerHTML='<small>'+(whole?'SET ÖNİZLEMESİ':on?'KUŞANILDI':'PARÇA ÖNİZLEMESİ')+'　 /　'+(tier?parts+' / 6':'BAŞLANGIÇ')+'</small><h2>'+house[0]+'</h2><p>'+house[5]+'</p>'+
 (!owned?'<button id="track" '+(wish===pick?'disabled':'')+'>'+(wish===pick?'◆ Hedefin':'Hedef seç')+'</button>':'')+
 (tier?'<button data-all="1">'+(whole?'Tek parçaya dön':'Setin tamamını dene')+'</button>':'')+
 '<div>'+(whole?'İşlem yalnız seçilen parçaya uygulanır. ':'')+'Sürükle ve döndür　·　Güç değişmez</div>'
}
function openForge(){
 section=0;whole=false;angle=.23;forgeTime=time;poses.delete(0);
 pick=panel==='bag'?me.gear[section]:wish||6;section=catalog[pick].slot;angle=section===3?Math.PI+.18:.23;
 $('ledger').dataset.key='';forgePanel()
}
function forgeAction(e){
 const b=e.target.closest('button');if(!b)return;
 let a=b.dataset;
 if(b.id==='leaveForge'){toggle(panel);return}
 if(b.id==='track'){
  wish=pick;if(!net)writeFailed=!saveCollection()
 }else if(a.tab){
  panel=a.tab;whole=false;
  pick=panel==='bag'?me.gear[section]:section+6
 }else if(a.slot!==undefined){
  section=+a.slot;pick=panel==='bag'?me.gear[section]:6*catalog[pick].tier+section;
  angle=section===3?Math.PI+.18:.23;whole=false
 }else if(a.id!==undefined){pick=+a.id;if(pick<6)whole=false}
 else if(a.all)whole=!whole;
 else if(b.id==='acquire'&&waiting===null){
  whole=false;
  if(net){pendingBuy=waiting=pick}
  else if(game.buy(me,pick)){
   if(wish===pick)wish=nextWish();writeFailed=!saveCollection();tone(410,.35,.07,'sine',820);
   if(section===2&&pick>=6)wingsVisible=true
  }
 }
 forgePanel()
}
function bindForge(){
 $('nick').addEventListener('input',refreshLook);refreshLook();
 $('legend').onclick=()=>{
  if(look){refreshLook();return}
  look=5;fitting=setLook(5);wingsVisible=true;$('showWings').hidden=false;
  $('showWings').textContent='Kanatları gizle';$('legend').textContent='Kuşanılanlara dön'
 };
 $('forge').onclick=forgeAction;
 $('forge').onpointerdown=e=>{
  if(e.target.closest('button,#ledger'))return;
  rotating=true;$('forge').setPointerCapture(e.pointerId)
 };
 $('forge').onpointermove=e=>{if(rotating)angle+=e.movementX*.012};
 $('forge').onlostpointercapture=()=>rotating=false;
 $('bag').onclick=()=>toggle('bag')
}
