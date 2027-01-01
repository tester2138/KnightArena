// Shared rarity scale. Never trust an item, roll, or coordinate from a client.
const HuntItems=(()=>{
 const entries=[
  ["wild-11", "A08", "Kızıl Yele", "Yele Pençesi", 410],
  ["tower-101", "W01", "Orvath", "Hüküm Çentiği", 420],
  ["tower-102", "R01", "Selkir", "İs Teli", 466],
  ["tower-103", "A01", "Varkesh", "Çifte Kıymık", 512],
  ["wild-12", "M08", "Gece Örümceği", "Opal Tuzak", 530],
  ["tower-104", "M01", "Neruva", "Son Köz", 558],
  ["tower-105", "S01", "Draughal", "Kırık Yemin", 604],
  ["wild-13", "R08", "Boz Diş", "Boz Boynuz", 760],
  ["tower-106", "W02", "Kethra", "Yeşim Kıskaç", 840],
  ["tower-107", "M02", "Ossuva", "Uyuyan Filiz", 932],
  ["tower-108", "R02", "Zirrax", "Mantis Kirişi", 1024],
  ["tower-109", "A02", "Velkith", "Akrep Dikişi", 1116],
  ["tower-110", "S02", "Morghul", "Yeşim Kabuğu", 1208],
  ["trial-0", "P01", "Varan", "İlk Kıvılcım", 1450],
  ["tower-111", "A03", "Iskarn", "Sessiz Azılar", 1680],
  ["trial-1", "P02", "Meyra", "Üç Buz Oku", 1780],
  ["tower-112", "R03", "Vaelys", "Kırağı Yelpazesi", 1864],
  ["tower-113", "S03", "Rhyven", "Kutup Çanı", 2048],
  ["trial-2", "P03", "Saren", "Diken Kalbi", 2150],
  ["tower-114", "W03", "Torgard", "Kırık Çan", 2232],
  ["tower-115", "M03", "Eirvoss", "Beş Ses", 2416],
  ["trial-3", "P04", "Liva", "Çapraz Gece", 2510],
  ["trial-4", "P05", "Aren", "Anka Gözü", 3040],
  ["tower-116", "R04", "Dromek", "Yerkabuğu", 3360],
  ["tower-117", "A04", "Balthor", "Yarık İkizler", 3728],
  ["tower-118", "W04", "Kharum", "Örs Çarkı", 4096],
  ["warden-1", "R09", "Elarion", "Korunun Dalları", 4200],
  ["tower-119", "M04", "Skarvex", "Kaldera Kalbi", 4464],
  ["tower-120", "S04", "Volgrin", "Kor Örsü", 4832],
  ["warden-2", "A09", "Nerissa", "İpek İğneleri", 6400],
  ["tower-121", "S05", "Nymera", "Düş Kanadı", 6720],
  ["tower-122", "A05", "Lythene", "Güve Makası", 7456],
  ["tower-123", "M05", "Orielith", "Aynalı Fener", 8192],
  ["tower-124", "W05", "Vespara", "Uykusuz Hilal", 8928],
  ["warden-3", "W08", "Korvak", "İki Örs Arası", 9200],
  ["tower-125", "R05", "Maelora", "Yıldız Eğrisi", 9664],
  ["warden-4", "A10", "Sahrak", "Kehribar Çifte Çengel", 13000],
  ["tower-126", "A06", "Gharvek", "Yakut Sızı", 13440],
  ["tower-127", "R06", "Rezakar", "Omurga Yayı", 14912],
  ["tower-128", "M06", "Noxwyr", "Kızıl Nabız", 16384],
  ["tower-129", "W06", "Vyrkhan", "Ejderin Alt Çenesi", 17856],
  ["warden-5", "W09", "Iskald", "Mavi Nef", 18000],
  ["tower-130", "S06", "Azrakar", "Kızıl Sarmal", 19328],
  ["warden-6", "R10", "Azara", "Küllerden Uçan", 24000],
  ["tower-131", "W07", "Aurelith", "Yedinci Hüküm", 26880],
  ["tower-132", "A07", "Caelion", "İki Yarım Güneş", 29824],
  ["warden-7", "M09", "Orun", "Mabet Diski", 32000],
  ["tower-133", "R07", "Ilyrion", "Ufuk Tacı", 32768],
  ["tower-134", "S07", "Thaeriel", "Taç Güneşi", 35712],
  ["tower-135", "M07", "Solvane", "Güneşin Yokluğu", 38656],
  ["warden-8", "M10", "Veyra", "Engerek Divanı", 42000],
  ["warden-9", "W10", "Rhazgar", "Dağyaran", 55000],
  ["warden-10", "N01", "Noxar", "Gecenin İki Kanadı", 72000],
 ];
 const levels=[...new Set(entries.map(e=>e[4]))].sort((a,b)=>a-b);
 const primary=entries.map(([source,code,enemy,name,hp])=>{
  const weight=levels.indexOf(hp)/(levels.length-1);
  const grade=Math.min(5,Math.floor(weight*6));
  const c='WARM'.indexOf(code[0]);
  const slot=c>=0?0:code[0]==='N'?1:code[0]==='P'?2:-1;
  return Object.freeze({code,source,enemy,name,hp,weight,grade,c,slot,n:Number(code.slice(1))})
 });
 // Complete outfits occupy a fourth cosmetic slot. Three-character codes keep
 // the previous wire shape and can be stacked with a weapon, brooch and wings.
 const sets={
  "W01": "Kül Yargıcı",
  "W02": "Bataklık Şövalyesi",
  "W03": "Ayaz Başmuhafızı",
  "W04": "Volkanın Demircisi",
  "W05": "Güve Süvarisi",
  "W06": "Kızıl Soy",
  "W07": "Taçsız Güneş",
  "W08": "Lacivert Dökümcü",
  "W09": "Buz Bazilikası",
  "W10": "Kül Dağının Varisi",
  "A01": "Kömür İzci",
  "A02": "Zehir Terzisi",
  "A03": "Kar Kurdu",
  "A04": "Bazalt Kasabı",
  "A05": "Gece İpeği",
  "A06": "Kan Tüneği",
  "A07": "Işığın Hırsızı",
  "A08": "Yaban Pususu",
  "A09": "Dulun Çırağı",
  "A10": "Kum Zehri",
  "R01": "İs Gözcüsü",
  "R02": "Yeşim Mantis",
  "R03": "Ayaz Şahini",
  "R04": "Köz Gezgini",
  "R05": "Alacakaranlık Güvesi",
  "R06": "Kızıl Omurga",
  "R07": "Güneşin Mirasçısı",
  "R08": "Bozkır Kurdu",
  "R09": "Kadim Dal Bekçisi",
  "R10": "Anka Kanadı",
  "M01": "Kül Çancısı",
  "M02": "Koza Dokuyucusu",
  "M03": "Sessiz Koro",
  "M04": "Lav Başrahibi",
  "M05": "Alacakaranlık Elçisi",
  "M06": "Ejder Ayini",
  "M07": "Kara Şafak",
  "M08": "Gece Ağcısı",
  "M09": "Gömülü Hanedan",
  "M10": "Üç Zehir Kâhini"
};
 const armor=primary.filter(e=>sets[e.code]).map(e=>Object.freeze({...e,
  code:['V','D','B','C'][e.c]+e.code.slice(1),slot:3,name:sets[e.code],pair:e.code}));
 const all=[...primary,...armor].sort((a,b)=>a.hp-b.hp||a.slot-b.slot);
 const byCode=new Map(all.map(e=>[e.code,e])),bySource=new Map(primary.map(e=>[e.source,e]));
 const outfits=new Map(armor.map(e=>[e.source,e]));

 const valid=a=>{
  const counts=a.loot??{},look=a.huntLook??['','',''];
  return !!counts&&typeof counts==='object'&&!Array.isArray(counts)&&Object.entries(counts).every(([k,v])=>byCode.has(k)&&Number.isSafeInteger(v)&&v>0)&&
   Array.isArray(look)&&(look.length===3||look.length===4)&&look.every((k,i)=>{
    if(k==='')return true;
    const e=byCode.get(k);
    return e?.slot===i&&counts[k]>0&&(e.c<0||a.c===e.c)
   })
 };
 return {all,primary,armor,byCode,bySource,outfits,valid}
})();
if(typeof module!=='undefined')module.exports=HuntItems;
