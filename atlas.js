// One source for the world, client, thumbnails and the receipt calculator.
const Atlas=(()=>{
 // Pricing is independent of the ka3 storage protocol.
 const reduced=true;
 const version=reduced?'ka4':'ka4-classic',capacity=100,levels=[0,50,150,350,650,1000,2000,4000,7500,12500,20000,35000,55000,85000,130000,200000,300000,450000,700000,1000000];
 const level=n=>levels.filter(t=>n>=t).length;
 const totals=reduced?[0,1000,1600,2500,4000,6300,10000,16000,25000,40000,63000]:[0,6000,12000,24000,40000,70000,110000,175000,275000,500000,1000000];
 const names=[[["Ocak Nöbetçisi","Köz Kılıcı"],["Buz Kıran","Kırağı Kılıcı"],["Kök Bekçisi","Diken Kılıcı"],["Ay Celladı","Hilal Kılıcı"],["Gün Siperi","Şafak Kılıcı"],["Bulut Yaran","Fırtına Çekici"],["Resif Kalkanı","Dalgakıran"],["Yörünge Bekçisi","Ufuk Mızrağı"],["Çağ Bekçisi","Akrep Tırpanı"],["Ezelin Kılıcı","Son Hüküm"]],[["Kül İzi","Köz Hançerleri"],["Sessiz Kırağı","Kırağı Hançerleri"],["Diken Pençesi","Diken Hançerleri"],["Kuzgun Dişi","Hilal Hançerleri"],["Şafak İkizi","Şafak Hançerleri"],["Çifte Çakım","Kıvılcım İkizleri"],["Dip Avcısı","Kan Mercanı İkizleri"],["İkiz Kuyruklu","İkiz Meteor"],["Saniye Hırsızı","An ve Sonsuzluk"],["Gecenin Varisi","Gece ve Gündüz"]],[["Kızıl Tüy","Köz Yayı"],["Kutup İzcisi","Kırağı Yayı"],["Koru Gözcüsü","Diken Yayı"],["Gece Avcısı","Hilal Yayı"],["Güneş Gözü","Şafak Yayı"],["Yel Avcısı","Poyraz Yayı"],["Gelgit Gözcüsü","Akıntı Yayı"],["Takımyıldız Avcısı","Yedi Yıldız Yayı"],["Vakit Avcısı","Yelkovan Yayı"],["Ufkun Vârisi","İlk Işık Yayı"]],[["Kor Taşıyıcısı","Köz Asası"],["Ay Gözlemcisi","Kırağı Asası"],["Filiz Bilgesi","Diken Asası"],["Mühür Ustası","Hilal Asası"],["Tan Kâhini","Şafak Asası"],["Fırtına Çağıran","Yıldırım Asası"],["Derinlik Sözcüsü","Abis İncisi"],["Gökküre Ustası","Gökküre Asası"],["Zaman Bükücü","Kum Saati"],["Sonsuzluk Bilgesi","Ebediyet Ekseni"]]];
 const parts=[
 'Çelik|Sefer Zırhı|Kanatsız|Pelerinsiz|Taçsız|Aurasız',
 'Köz|Bakır Nöbet|Kırlangıç|Kızıl Sancak|Kıvılcım|İlk Ateş',
 'Kırağı|Buz Siperi|Kar Şahini|Kuzey Sisi|Ay Tacı|Kutup Işığı',
 'Diken|Kök Zırhı|Orman Ruhu|Sarmaşık|Defne|Kadim Nefes',
 'Hilal|Gece Örtüsü|Kuzgun|Alacakaranlık|Tutulma|Mor Yörünge',
 'Şafak|İmparator|Anka|Hanedan|Gün Yıldızı|Tan Vakti',
 'Fırtına|Gök Gürültüsü|Yelkenkıran|Sağanak|Şimşek Alnacı|Fırtına Gözü',
 'Mercan|Mercan Hisarı|Gelgit|Derin Akıntı|İnci Çemberi|Kızıl Medcezir',
 'Yıldız|Göğün Atlası|Samanyolu|Gece Haritası|Kutup Yıldızı|Yedi Işık',
 'Zaman|Saat Kulesi|Çift Ufuk|Unutulmuş Çağ|Akrep ve Yelkovan|Son Saniye',
 'Ezel|Ezel Zırhı|Sonsuz Şafak|İlk Hanedan|Ezel Çelengi|Sessiz Güneş'].map(s=>s.split('|'));
 const catalog=parts.flatMap((row,tier)=>row.map((name,slot)=>{
  const id=tier*6+slot,price=!reduced&&tier===1?[1000,1500,1000,500,500,1500][slot]:totals[tier]*[20,24,22,10,10,14][slot]/100;
  const looks=names.map((rows,classId)=>{
   const [house,weapon]=rows[tier-1]||['Nöbetçi',['Çelik Kılıç','Çelik Hançerler','Sefer Yayı','Sefer Asası'][classId]];
   const key=classId+'-'+id;
   return {classId,classSetNameKey:house,displayNameKey:slot?name:weapon,meshKey:key,materialKey:tier+'-'+slot,iconKey:key,previewPose:slot===3?3.3:.23,lodKey:key}
  });
  return {id,itemId:id,tier,setNo:tier,slot,name,nameKey:name,price,priceKp:price,enabled:true,catalogVersion:version,looks}
 }));
 function selection(id,set){return set?catalog.slice(id-id%6,id-id%6+6).map(i=>i.id):[id]}
 function offer(a,id,set,useLegacy=false){
  const ids=selection(id,set),missing=ids.filter(k=>!a.owned.includes(k));
  const legacy=missing.map(k=>k>=6&&k<36?[3,6,9,4,5,7][k%6]*[0,1,2,4,7,11][Math.floor(k/6)]:Infinity);
  let best;
  for(let m=0;m<(useLegacy?1<<missing.length:1);m++){
   let old=0,key='',total=0;
   const costs=missing.map((k,i)=>{
    let value=catalog[k].price;
    if(m>>i&1){value=legacy[i];old+=value;key+=String(k).padStart(2,'0')}
    total+=value;return value
   });
   if(old>(a.remaining||0))continue;
   if(!best||total<best.total||total===best.total&&(old<best.old||old===best.old&&key<best.key))
    best={ids,missing,costs,old,total,key}
  }
  const extra=missing.length?Math.max(0,a.owned.length+missing.length-capacity):0;
  const free=Math.max(0,Number(a.wallet||0)-Number(a.remaining||0));
  const burn=Math.min(Number(a.remaining||0),Math.max(best.old,best.total-free));
  return {...best,extra,burn,useLegacy,list:missing.map(k=>catalog[k].price)}
 }
 return {version,reduced,capacity,levels,level,totals,catalog,offer,selection}
})();
if(typeof module!=='undefined')module.exports=Atlas;
