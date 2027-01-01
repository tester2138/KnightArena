'use strict';
const Analytics=(()=>{
 const {catalog,bosses,entry}=/*CATALOG*/null;
 const modes={tower:'Tower',siege:'World PvP',arena:'Arena',duel:'Düello',city:'Şehir',trial:'Deneme'};
 const devices={web:'Web',ios:'iOS',android:'Android',unknown:'Bilinmeyen'};
 const days=['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'];
 const accents=['#f2c680','#6cd9c4','#a995ee','#77b7ed','#df947a'];
 const titles={home:'Genel bakış',activity:'Oyuncu hareketleri',battle:'Savaşlar ve avlar',shop:'KP ekonomisi',system:'Sistem sağlığı',accounts:'Hesaplar'};
 let tab='home',span=0,period=0,chart='online',data={},live,support,refreshId,pending=false,rev=0,loaded=0,expiryTimer,serverAt=0;
 const f=v=>Number.isFinite(v)?v.toLocaleString('tr-TR',{maximumFractionDigits:1}):'—';
 const ratio=(a,b)=>b?'%'+f(100*a/b):'—';
 const time=t=>t?new Date(t).toLocaleString('tr-TR',{timeZone:'UTC',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}):'—';
 const tile=(title,value,sub='')=>'<div class="tile"><span>'+title+'</span><b>'+value+'</b><small>'+sub+'</small></div>';
 const cards=(...a)=>'<div class="tiles">'+a.join('')+'</div>';
 const box=(title,contents,note='')=>'<section class="block"><h2>'+title+'</h2>'+contents+(note?'<small>'+note+'</small>':'')+'</section>';
 const pair=(a,b)=>'<div class="pair">'+a+b+'</div>';
 const line=(label,val)=>'<div class="line"><span>'+label+'</span><b>'+val+'</b></div>';
 const warn=s=>'<p class="warn">'+s+'</p>';
 const empty='<p class="muted noData">Henüz ölçüm yok.</p>';
 const options=(key,labels,value)=>'<div class="picker">'+labels.map((v,i)=>'<button data-opt="'+key+'" data-choice="'+i+'" aria-pressed="'+(value===i)+'">'+v+'</button>').join('')+'</div>';
 function bars(rows,unit=''){
  if(!rows.length)return empty;
  const max=Math.max(1,...rows.map(row=>row[1]||0));
  return rows.map(([label,v],i)=>'<div class="rate"><span>'+label+'</span><svg width="100%" height="7" aria-hidden="true"><rect height="7" rx="3.5" width="'+(v||0)*100/max+'%" fill="'+accents[i%5]+'"/></svg><b>'+f(v)+unit+'</b></div>').join('')
 }
 function plot(){
  const charts=tab==='shop'?['flow','sales','buyers']:['online','unique','peak'];
  const labels={online:'Bağlı / aktif',unique:'Tekil aktif',peak:'Zirve',flow:'Kazanılan / harcanan',sales:'Fiş',buyers:'Alıcı'};
  const keys={online:['avg','playing'],unique:['unique'],peak:['peak'],flow:['earned','spent'],sales:['sales'],buyers:['buyers']}[chart];
  const rows=data.series?.[span]||[];
  const controls=options('span',['Saatlik','Günlük','Haftalık','Aylık'],span)+options('chart',charts.map(k=>labels[k]),charts.indexOf(chart));
  const title=tab==='shop'?'Mağaza hareketleri':'Oyuncu yoğunluğu';
  const captions={avg:'Ortalama bağlı',playing:'Ortalama aktif',peak:'En yüksek eşzamanlı',unique:'Tekil aktif hesap',earned:'Oyun KP’si',spent:'Harcanan KP',sales:'Fiş sayısı',buyers:'Alıcı hesap'};
  const label=t=>new Date(t).toLocaleString('tr-TR',{timeZone:'UTC',...[{hour:'2-digit',minute:'2-digit'},{day:'2-digit',month:'short'},{day:'2-digit',month:'short'},{month:'short',year:'2-digit'}][span]});
  const value=(v,k)=>v&&v.seconds?v[k]??0:null;
  const high=Math.max(4,...rows.flatMap(({v})=>keys.map(k=>value(v,k)||0)));
  const ceiling=Math.ceil(high/4)*4;
  const W=window.innerWidth<650?420:920;
  const x=i=>65+(W-94)*i/(rows.length-1),y=v=>210-178*v/ceiling;
  let svg='<svg class="trend" viewBox="0 0 '+W+' 253" role="img" aria-label="'+title+'">';
  for(let j=0;j<=4;j++){
   const n=ceiling*j/4;
   svg+='<path stroke="#2c3c4b" stroke-dasharray="4 4" d="M63 '+y(n)+'H'+(W-25)+'"/><text x="54" text-anchor="end" y="'+(y(n)+4)+'">'+f(n)+'</text>'
  }
  for(let k=0;k<keys.length;k++){
   let prev;
   rows.forEach(({t,v},i)=>{
    const n=value(v,keys[k]);if(n===null){prev=null;return}
    const point=x(i)+' '+y(n);
    if(prev)svg+='<path d="M'+prev+' L'+point+'" stroke="'+accents[k]+'" stroke-linecap="round" stroke-width="3"/>';
    svg+='<circle cx="'+x(i)+'" cy="'+y(n)+'" r="4" fill="'+accents[k]+'"><title>'+time(t)+' · '+captions[keys[k]]+' '+f(n)+'</title></circle>';
    prev=point
   })
  }
  const ticks=W<500?4:7;
  for(let j=0;j<ticks;j++){
   const i=Math.round((rows.length-1)*j/(ticks-1));
   if(rows[i])svg+='<text text-anchor="middle" x="'+x(i)+'" y="239">'+label(rows[i].t)+'</text>'
  }
  svg+='</svg>';
  const caption=keys.map((k,i)=>'<span class="legend l'+i+'">'+captions[k]+'</span>').join('');
  const coverage=t=>[3600000,86400000,604800000,Date.UTC(new Date(t).getUTCFullYear(),new Date(t).getUTCMonth()+1,1)-t][span];
  const table='<details><summary>Dönem değerlerini incele</summary>'+rows.slice().reverse().map(({t,v})=>line(span===0?time(t):label(t),keys.map(k=>f(value(v,k))).join(' / ')+(v?.seconds?' · '+f(v.seconds/3600)+' sa. · '+ratio(v.seconds*1000,coverage(t)):''))).join('')+'</details>';
  return box(title,'<div class="switches">'+controls+'</div>'+caption+(rows.some(r=>r.v?.seconds)?svg:empty)+table,
   'UTC · '+['Son 24 saat','Son 30 gün','Son 12 tam hafta','Son 12 tam ay'][span]+(span<2?' · Son aralık devam ediyor.':'')+' Boşluklar ölçülmemiş dönemlerdir.')
 }
 function heat(){
  const cells=data.heat||[],high=Math.max(...cells.flat().filter(Number.isFinite),1);
  let html='<div class="heat"><span></span>'+Array.from({length:24},(_,i)=>'<span>'+(i%3?'':i)+'</span>').join('');
  cells.forEach((row,i)=>{
   html+='<span>'+days[i]+'</span>'+row.map((v,h)=>'<i class="heat'+(v==null?'x':Math.ceil(v/high*5))+'" title="'+days[i]+' '+h+'.00 UTC · '+f(v)+' aktif"></i>').join('')
  });
  return box('Haftalık yoğunluk',html+'</div>','Geçen 28 gün · Ortalama aktif hesap · Açık renk daha yoğun, çizgili alan ölçülmedi.')
 }
 function totals(n,prefix,dict,div=1){
  return bars(Object.entries(dict).map(([k,name])=>[name,n?(n[prefix+k]||0)/div:null]))
 }
 function render(){
  if(tab==='accounts')return;
  const root=$('insights'),p=live,day=data.periods?.[0],week=data.periods?.[1],month=data.periods?.[2];
  const n=data.periods?.[period],get=k=>n?n[k]||0:null;
  const stale=serverAt-(data.at||0)>600000;
  const [cur,prev]=data.comparison?.[period]||[];
  const delta=k=>{
   if(!cur||!prev)return '—';
   const a=cur[k]||0,b=prev[k]||0,d=a-b;
   return f(a)+' / '+f(b)+' · '+(d>0?'+':'')+(b?f(100*d/b)+'%':f(d))
  };
  const compare=keys=>box('Tam dönem karşılaştırması',Object.entries(keys).map(([k,v])=>line(v,delta(k))).join(''),'Dün biten '+[1,7,30][period]+' gün / önceki eşit dönem · İki dönemin verisi tamamlanınca açılır.');
  const choose=options('period',['Bugün','7 gün','30 gün'],period);
  let html='';
  if(!p)html+=warn('Oyun sunucusundan güncel sayım alınamadı. Bağlantı kurulana kadar anlık değerler boş kalır.');
  if(day?.gap)html+=warn('Bugün '+f(day.gap)+' saniyelik örnekleme kesintisi algılandı.');
  if(data.at&&stale)html+='<p class="warn critical">Son kayıt 10 dakikadan eski. Geçmiş veriler eksik olabilir.</p>';
  if(data.checks?.some(({value:v})=>v&&v.closing-v.opening!==(v.net||0)))html+=warn('Gün sonu KP farkı var. KP ekonomisinde kontrol bekliyor.');
  if(data.decline)html+=warn('Son iki tam saatte aktiflik, önceki dört haftanın aynı saatlerine göre %40 ve en az 10 hesap düştü.');
  if(tab==='home'){
   html+=cards(tile('Şu anda bağlı',f(p?.online),'Tekil hesap'),tile('Aktif oynayan',f(p?.active),p?f(p.online-p.active)+' hareketsiz':'Son 60 saniye'),
    tile('Bugün aktif',f(day?.unique),'Günlük tekil hesap'),tile('Bugün harcanan KP',f(day?day.spent||0:null),day?f(day.sales||0)+' mağaza fişi':'Ölçüm bekleniyor'));
   html+=plot();
   html+=pair(box('Canlı mod dağılımı',p?bars(Object.entries(modes).map(([k,t])=>[t,p.modes[k]?.active||0])):empty,'Son 60 saniyede eylem yapan hesaplar'),
     box('Bugünkü KP hareketleri',day?line('Oyun ödülleri',f(day.earned||0))+line('Paket yükleme',f(day.loaded||0))+line('Harcanan',f(day.spent||0))+line('İade edilen yükleme',f(day.refund||0))+line('Net bakiye hareketi',f(day.net||0)):empty,'Yalnızca kalıcı kaydı onaylanan işlemler'));
   html+=pair(box('Aktif hesaplar',line('Bugünkü eşzamanlı zirve',f(day||p?Math.max(day?.peak||0,p?.online||0):null))+line('Son 7 gün',f(week?.unique))+line('Son 30 gün',f(month?.unique))+line('Ölçülen en yüksek eşzamanlı',f(Math.max(data.peak||0,p?.online||0)||((p||data.at)?0:null)))),
    box('Bağlı cihazlar',p?bars(Object.entries(devices).map(([k,t])=>[t,p.devices[k]||0])):empty,'Uygulama ve tarayıcı bilgisine göre'));
  }else if(tab==='activity'){
   html+=cards(tile('Günlük aktif',f(day?.unique),'DAU'),tile('Haftalık aktif',f(week?.unique),'WAU · son 7 gün'),tile('Aylık aktif',f(month?.unique),'MAU · son 30 gün'),
    tile('DAU / MAU',month?.days===30&&day?ratio(day.unique,month.unique):'—','30 günlük veriyle'));
   html+=plot()+heat()+choose+compare({unique:'Tekil aktif',avg:'Ortalama bağlı',peak:'Zirve'});
   html+=pair(box('Oturumlar',line('Başlayan oturum',f(get('sessions')))+line('Yeniden bağlantı',f(get('reconnect')))+line('Bağlı hesap saati',n?f(n.online/3600):'—')+line('Aktif hesap saati',n?f(n.active/3600):'—')+line('Aktif süre payı',n?ratio(n.active,n.online):'—'),'90 saniye içinde dönüş aynı oturum sayılır.'),
    box('Platforma göre bağlı saat',totals(n,'device_',devices,3600),'Aynı hesap birden çok platformda oynayabilir.'));
   html+=pair(box('Geri dönen yeni oyuncular',(data.cohort||[]).map(c=>line(c.lag+'. gün',ratio(c.returned,c.base)+' · '+f(c.returned)+' / '+f(c.base))).join(''),'İlk aktiflikten sonraki tam günler · Uygun yeni hesaplar · Ölçülmeyen günler hariç'),
    box('Oyuncu adımları',line('Dünyaya giriş',f(get('joined')))+line('Savaş alanına giriş',f(get('battle')))+line('Alışveriş',f(get('buyers')))+line('Silah alımı',f(get('weapons'))),'Seçili dönemdeki ayrı hesaplar. Kayıt adımları Hesaplar sekmesindedir.'));
   html+=box('Kayıt tarihi bilinen hesaplar',line('Şehre giren',f(get('newJoin')))+line('Savaş alanına giren',f(get('newBattle'))),'Bu dönemde en az bir kez giriş yapan hesaplar. Eski kayıtlar hariç.');
   html+=box('İlk 200 oyun KP’si',line('Medyan aktif süre',data.median==null?'—':f(data.median/60)+' dk.')+line('Eşiğe ulaşan yeni karakterler',f(data.sampleSize)),'Son 30 günde eşiği geçenler · Kayıttan sonraki ilk 60 gün · Paketler hariç. İlk 200 KP öncesinde ölçülen aktif süreler toplanır.');
  }else if(tab==='battle'){
   html+=choose+cards(tile('Oyuncu öldürme',f(get('pvp')),'İnsan rakip'),tile('Bot öldürme',f(get('bot')),'Yapay rakip'),tile('Asistler',n?f(get('directAssist')+get('partyAssist')):'—',f(get('partyAssist'))+' parti asisti'),tile('Avlar',f(get('hunts')),'Boss ve yaratık'));
   html+=pair(box('Mod girişleri',totals(n,'entries_',modes)),box('Modlara göre verilen KP',totals(n,'earned_',modes)));
   const size=(k,i)=>n?' · '+f((n[k+'Sec'+i]||0)/60)+' dk.':'';
   const rate=(kind,i)=>!n||n[kind+'Sec'+i]<60||!n[kind+'Sec'+i]?null:(n[kind+'KP'+i]||0)*3600/n[kind+'Sec'+i];
   html+=pair(box('Sınıf başına KP / aktif saat',bars(names.map((t,i)=>[t+size('class',i),rate('class',i)])),'En az 60 aktif savaş saniyesi gerekir.'),
    box('Parti boyutuna göre KP / aktif saat',bars([1,2,3,4,5].map(i=>[(i===1?'Tek başına':i+' kişi')+size('party',i),rate('party',i)])),'Parti asistlerinden gelen KP dahildir.'));
   html+=box('World PvP boss’ları',line('Boss','Kesim · ödül payı · KP')+bosses.map((b,i)=>line(b,['','Shares','KP'].map(s=>f(get('boss'+(i+1)+s))).join(' · '))).join(''),'Ödül payı, son vuruş ve asist alan karakterlerin toplamıdır. Ödülsüz karşılaşmalar dahil değildir.');
  }else if(tab==='shop'){
   html+=choose+cards(tile('Brüt işlem hacmi',f(get('spent')),'KP · eşya ve setler'),tile('Satış fişi',f(get('sales')),f(get('buyers'))+' farklı alıcı'),
    tile('Ortalama sepet',n?.sales?f(n.spent/n.sales):'—','KP / fiş'),tile('Harcama / ödül',n?ratio(get('spent')-get('restored'),get('earned')):'—','Net eşya harcaması'));
   html+=plot();
   html+=compare({earned:'Kazanılan KP',spent:'Harcanan KP',sales:'Satış fişi',buyers:'Alıcı'});
   const calc=n?get('earned')+get('loaded')+get('gift')+get('restored')-get('spent')-get('refund'):0;
   html+=pair(box('KP hareketleri',line('Oyunda kazanılan',f(get('earned')))+line('Hediye',f(get('gift')))+line('Geri alınan eşya bedeli',f(get('restored')))+line('Net değişim',f(get('net')))+line('İşlem toplamı farkı',n?f(get('net')-calc):'—')+(n&&get('net')!==calc?warn('Kayıt farkı incelenmeli.'):''),
    'Kayda geçen hareketlerin kontrolü. Tüm hesapların bakiye kontrolü Hesaplar sekmesinde.'),
    box('Doğrulanmış yüklemeler',line('Toplam KP',f(get('loaded')))+line('Apple',f(get('loaded_apple')))+line('Google',f(get('loaded_google')))+line('İade edilen KP',f(get('refund')))+line('Yükleme / iade sayısı',f(get('loads'))+' / '+f(get('refunds'))),'Parasal gelir için mağaza ödeme raporu bekleniyor.'));
   html+=box('Gün sonu kontrolü · KP',line('UTC · Hareket gören karakterler','Açılış / net / kapanış / fark')+(data.checks||[]).map(({date,value:v})=>line(time(date).split(' ').slice(0,2).join(' '),v?[v.opening,v.net||0,v.closing,v.closing-v.opening-(v.net||0)].map(f).join(' / ')+(v.seconds<86300?' · kısmi':''):'—')).join(''),'Yalnızca kaydedilen hareketler. Kapsam dışı hesaplar ve silinen bakiyeler dahil edilmez.');
   const products=catalog.map((t,i)=>[i%6?t:'Silah · Set '+Math.floor(i/6),get('item'+i)]).filter(r=>r[1]).sort((a,b)=>b[1]-a[1]);
   html+=pair(box('En çok satılan eşyalar',bars(products.slice(0,8)),'Eşya adedi · Set parçaları dahil'),box('Set satışları',bars(bosses.map((_,i)=>['Set '+(i+1),get('set'+(i+1))]).filter(r=>r[1]).sort((a,b)=>b[1]-a[1])),'Bir set tek fiş sayılır. Ücretsiz kuşanma hariç.'));
  }else if(tab==='system'){
   const q=support?.pending,del=support?.deletions;
   html+=cards(tile('Oyun adımı · p95',f(p?.step),'ms · son örnekleme'),tile('Atlanan kare',f(p?.skips),'Sunucu açılışından beri'),tile('Bağlantı kaybı',f(day?day.drops||0:null),'Bugün'),tile('Kayıt hatası',f(day?day.errors||0:null),'Bugün · yeniden denemeler'));
   html+=box('Mobil uygulama sürümleri',p?Object.entries(p.builds||{}).map(([v,k])=>line(/^\d+$/.test(v)?'Yapı '+v:'Sürüm göndermeyen',f(k))).join('')||empty:empty,'Uygulama sürüm bilgisi göndermediğinde yapı numarası boş kalır.');
   if(q?.count&&serverAt-q.oldest>300000)html+=warn('Beş dakikadan uzun süredir bekleyen savaş kaydı var.');
   if(p?.lost||p?.failed)html+=warn('Özet gönderiminde sorun yaşandı. Kapsamı kontrol et.');
   html+=pair(box('Ölçüm durumu',line('Son kalıcı özet',time(data.at))+line('Bekleyen özet',f(p?.queue))+line('Başarısız gönderim',f(p?.failed))+line('Kaybolan blok',f(p?.lost))+line('25 ms üstü oyun adımı',f(p?.over))+line('Bekleyen savaş grubu',f(q?.count)),'Sayaçlar sunucu yeniden başladığında sıfırlanır.'),
    box('Destek kayıtları',line('Oyuncu bildirimleri',f(support?.reports.count))+line('Silme talebi',f(del?.count))+line('Son 3 güne giren',f(del?.soon))+line('30 günü geçen',f(del?.overdue)),'Kayıt dosyaları sayılır. Yükleme tarihinden tahmini süre. Kişisel bilgiler gösterilmez.'));
   if(support&&Object.values(support).some(v=>v.limited))html+=warn('Kayıt tarama sınırına ulaşıldı. Sayılar alt sınırdır.');
  }
  root.innerHTML=html+'<footer>UTC · Son kalıcı özet '+time(data.at)+' · Bugün '+f(day?day.seconds/3600:null)+' saat ölçüldü. 30 günde '+f(month?.days)+' gün veri var. Boş değerler ölçüm bekliyor. Botlar ve işaretli test hesapları oyuncu sayısına dahil edilmez.</footer>';
 }

 function audit(rows){
  const chars=rows.flatMap(a=>a.chars),rank=rows.map(r=>r.wallet).sort((a,b)=>a-b);
  const top=rank.slice(-Math.ceil(rank.length/10)).reduce((s,n)=>s+n,0);
  const count=k=>chars.reduce((s,c)=>s+(c[k]||0),0);
  const median=a=>a.length?(a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2:null;
  const times=rows.filter(a=>a.registeredAt).map(a=>Math.min(...a.chars.map(c=>c.first||Infinity))-a.registeredAt).filter(t=>t>=0&&Number.isFinite(t)).sort((a,b)=>a-b);
  const countBy=pred=>rows.filter(pred).length;
  const diff=count('legacy')+count('play')+count('gift')+count('loaded')-count('refunded')-count('spent')-count('wallet');
  const already=rows.filter(a=>a.registeredAt);
  const progression=[['Kayıt',already.length],['Karakter açtı',already.filter(a=>a.chars.length).length],['Dünyaya girdi',already.filter(a=>a.chars.some(c=>c.entered)).length],['Savaş ödülü kazandı',already.filter(a=>a.chars.some(c=>c.battled)).length],['200 oyun KP’si',already.filter(a=>a.chars.some(c=>c.play>=200)).length],['Alışveriş yaptı',already.filter(a=>a.chars.some(c=>c.sales)).length],['Silah aldı',already.filter(a=>a.chars.some(c=>c.weapon)).length]];
  const items={},sets={};
  for(const c of chars)for(const [key,dest] of [['itemsById',items],['setsById',sets]])for(const [i,v] of Object.entries(c[key]||{}))dest[i]=(dest[i]||0)+v;
  const topRows=(items,group)=>Object.entries(items).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([i,v])=>[group?'Set '+i:i%6?catalog[i]:'Silah · Set '+i/6,v]);
  $('extra').innerHTML='<details class="audit"><summary>Hesapların KP ve kayıt analizi · '+f(rows.length)+' hesap</summary>'+
   cards(tile('Harcanabilir KP',f(count('wallet')-count('held'))),tile('Medyan bakiye',f(median(rank))),tile('En yüksek %10 payı',ratio(top,count('wallet'))),tile('Bakiye farkı',f(diff),'KP'))+
   (diff?warn('Hesap kayıtları incelenmeli. Otomatik düzeltme yapılmadı.'):'')+
   pair(box('Yeni hesapların ilerlemesi',bars(progression),'Kayıt tarihi bilinen hesaplar. Adımlar birbirinden bağımsız sayılır.'),
   box('Kalıcı mağaza kayıtları',line('İlk silah',f(entry)+' KP')+line('Brüt harcama',f(count('gross'))+' KP')+line('Fiş / alıcı',f(count('sales'))+' / '+f(countBy(a=>a.chars.some(c=>c.sales))))+line('İlk alışverişe kadar medyan',times.length?f(median(times)/60000)+' dk.':'—')+line('200 oyun KP’sine ulaşan',ratio(countBy(a=>a.chars.some(c=>c.play>=200)),rows.length))+line('İnceleme işaretli karakter',f(chars.filter(c=>c.review).length))))+
   pair(box('Tüm zamanlar · eşya adedi',bars(topRows(items,false))),box('Tüm zamanlar · set adedi',bars(topRows(sets,true)),'Set bilgisi bulunan fişler.'))+'</details>';
 }
 function reset(){
  rev++;clearTimeout(refreshId);clearTimeout(expiryTimer);loaded=0;tab='home';data={};live=support=null;period=span=0;chart='online';pending=false;
  $('insights').replaceChildren();$('extra').replaceChildren();$('direct').reset();$('book').hidden=true;$('directory').hidden=true;
  $('insights').hidden=false;$('reload').hidden=false;$('pageTitle').textContent=titles.home;
  document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===tab)))
 }
 function schedule(){
  clearTimeout(refreshId);
  if(tab!=='accounts'&&!document.hidden&&!$('dashboard').hidden)refreshId=setTimeout(()=>update(false),30000)
 }
 async function update(force=true,initial=false){
  if(pending||tab==='accounts')return;
  const id=rev;pending=true;$('reload').disabled=true;
  try{
   const history=force||Date.now()-loaded>300000;
   const [r,h,s]=await Promise.all([api('pulse'),history?api('history').catch(()=>null):null,
    tab==='system'&&(force||!support)?api('support').catch(()=>null):null]);
   if(rev!==id)return;
   if(r.preview!==!!$('demo'))throw 503;
   serverAt=r.at;
   clearTimeout(expiryTimer);expiryTimer=setTimeout(()=>lock('Oturum süresi doldu.'),Math.max(0,r.until-r.at));
   live=r.pulse;
   if(h){data=h.history;loaded=Date.now()}
   if(s)support=s.support;else if(tab==='system'&&force)support=null;
   $('status').textContent=history&&!h?'Geçmiş okunamadı. Yeniden dene.':'';
   $('gate').hidden=true;$('dashboard').hidden=false;
   $('stamp').textContent=live?'Canlı · '+new Date(live.at).toLocaleTimeString('tr-TR'):'Canlı veri bekleniyor';
   render()
  }catch(code){
   if(rev!==id)return;
   if(code===401||$('dashboard').hidden)return lock(initial&&code===401?'':fail(code));
   live=null;$('stamp').textContent='';$('status').textContent=fail(code);render()
  }finally{if(id===rev){pending=false;$('reload').disabled=false;schedule()}}
 }
 function init(){
  $('nav').onclick=e=>{
   const k=e.target.closest('[data-tab]')?.dataset.tab;if(!k||tab===k)return;
   tab=k;rev++;pending=false;clearTimeout(refreshId);chart=k==='shop'?'flow':'online';$('status').textContent='';
   $('reload').disabled=false;$('pageTitle').textContent=titles[k];$('directory').hidden=k!=='accounts';$('insights').hidden=k==='accounts';
   $('reload').hidden=k==='accounts';$('stamp').textContent='';
   document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(k===b.dataset.tab)));
   if(tab!=='accounts'){render();update(false)}
  };
  $('insights').onclick=e=>{
   const b=e.target.closest('[data-opt]');if(!b)return;
   const i=+b.dataset.choice;
   if(b.dataset.opt==='span')span=i;
   if(b.dataset.opt==='period')period=i;
   if(b.dataset.opt==='chart')chart=(tab==='shop'?['flow','sales','buyers']:['online','unique','peak'])[i];
   render()
  };
  $('direct').onsubmit=e=>{e.preventDefault();refresh(false,$('direct').querySelector('input').value)};
  $('audit').onclick=()=>refresh();
  $('reload').onclick=()=>update();
  document.addEventListener('visibilitychange',()=>{
   clearTimeout(refreshId);
   if(!document.hidden&&!$('dashboard').hidden){if(live&&Date.now()-live.at>90000){live=null;$('stamp').textContent='Güncel değil';render()}update(false)}
  })
 }
 return {init,update,reset,audit}
})();
