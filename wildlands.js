// A shared atlas. Spawn anchors are drawn once per realm, then persisted with the bridges.
const Wilds=(()=>{
 const halfX=492,halfZ=500;
 const beasts=[
 // name, territory, form, health, KP, centre, scale, armour, secondary, emissive
 ['Elarion','Zümrüt Korusu','stag',4200,12,-163,104,1,'#154b47','#bb8642','#75ffcf'],
 ['Nerissa','Dul Geçidi','spider',6400,18,165,-99,1.06,'#331b45','#8e5197','#ff62b7'],
 ['Korvak','Kızıl Dökümhane','smith',9200,26,208,228,1.09,'#392e38','#ad6235','#ff8139'],
 ['Sahrak','Kehribar Çölü','scorpion',13000,36,-204,-219,1.08,'#82401e','#eba44f','#ffda70'],
 ['Iskald','Buz Katedrali','ice',18000,50,7,-388,1.25,'#204075','#7ab8eb','#a1faff'],
 ['Azara','Güneş Terası','phoenix',24000,68,-18,388,1.13,'#aa2034','#fa8537','#ffe981'],
 ['Orun','Kayıp Tapınak','scarab',32000,90,-399,-38,1.3,'#105052','#d39647','#4fffe6'],
 ['Veyra','Yılan Kuyusu','hydra',42000,120,394,32,1.18,'#1f3844','#67ad84','#afff56'],
 ['Rhazgar','Kül Zirvesi','dragon',55000,155,380,-368,1.27,'#75202b','#cc6943','#ffb331'],
 ['Noxar','Tutulma Tahtı','eclipse',72000,205,-381,370,1.44,'#28214b','#8f69c1','#e0a2ff']
 ].map(([name,zone,form,hp,kp,x,z,size,base,trim,light],i)=>Object.freeze({name,zone,form,hp,kp,x,z,size,base,trim,light,id:i+1}));
 const get=id=>beasts[id-1];
 const specials=[
  ['Kök çemberi','Root circle'],['Örümcek ağı','Silk trap'],['Örs darbesi','Anvil strike'],
  ['Zehir kuyruğu','Venom trail'],['Buz duvarı','Glacier wall'],['Güneş patlaması','Solar flare'],
  ['Güneş diski','Sun disc'],['Üçlü tükürük','Triple spit'],['Ejder nefesi','Dragon breath'],['Tutulma','Eclipse']
 ];
 const echoes=[
  ['Diken yağmuru','Thornfall'],['Koza','Cocoon'],['Cüruf seli','Slag tide'],
  ['Çifte kıskaç','Twin pincers'],['Buz kırığı','Shatter'],['Kül fırtınası','Ashstorm'],
  ['Gökyüzü mührü','Sky seal'],['Asit yağmuru','Acid rain'],['Kanat darbesi','Wing buffet'],['Kara yıldız','Black star']
 ];
 const sites=saved=>beasts.map(({id,x,z})=>{
  const a=saved?.[id-1],r=id<=2?20:38;
  const point=(v,k)=>Number.isInteger(a?.[k])&&Math.abs(v-a[k])<=r?a[k]:v+Math.round((Math.random()*2-1)*r);
  return {x:point(x,'x'),z:point(z,'z')}
 });
 // Each creature has a fixed opening that players can learn. Locked areas never
 // follow a dodging player. The only personal effect is the marked soul (5).
 const cycles=[
  [1,4,2,5,3,6,0,4],[2,4,0,5,1,4,6,3],[3,4,1,6,0,5,4,2],
  [1,4,5,2,0,6,4,3],[3,4,0,6,2,4,5,1],[2,4,5,1,6,3,4,0],
  [0,4,3,5,2,6,1,4],[1,4,2,6,5,4,0,3],[2,4,1,5,0,4,6,3],
  [0,4,6,2,5,1,4,3]
 ];
 function pattern(b,focus,turn,hunters=[focus],echo=false){
  const phase=b.hp<=b.maxHP*.23?2:b.hp<=b.maxHP*.5?1:0;
  const rage=phase>0,seq=cycles[b.beast-1];
  let kind=echo?7:seq[turn%seq.length];
  const allies=hunters.filter(p=>p.team===focus.team);
  if(kind===5&&allies.length<2)kind=2;
  const span=1.91-phase*.21-b.beast*.029,meta={phase};
  const angle=Math.atan2(focus.x-b.x,focus.z-b.z);
  const zones=[];
  const add=(x,z,r,hole=0)=>zones.push([Math.round(x*10)/10,Math.round(z*10)/10,r,hole]);
  if(kind===4){
   const ray=(range,r,a=0,origin=b)=>add(origin.x+Math.sin(angle+a)*range,origin.z+Math.cos(angle+a)*range,r);
   switch(b.beast){
    case 1: add(focus.x,focus.z,10.5,3.4);break;
    case 2:
     for(let j=0;j<8;j++)ray(7,3.4,j*Math.PI/4,focus);
     add(focus.x,focus.z,3.2);break;
    case 3: add(focus.x,focus.z,7.2);add(b.x,b.z,7.4);break;
    case 4: for(let j=0;j<7;j++)ray((j-3)*4.4,3.9,Math.PI/2,focus);break;
    case 5:
     for(const s of [-1,1])for(let i=1;i<=5;i++)ray(i*5,3.3,.52*s);
     add(focus.x,focus.z,5);break;
    case 6:
     for(let i=0;i<5;i++)ray(11,5.6,i*Math.PI*.4);
     add(b.x,b.z,6.3);break;
    case 7: add(b.x,b.z,23,12);add(b.x,b.z,7);break;
    case 8:
     for(const a of [-.64,0,.64])for(let j=1;j<=4;j++)ray(j*6.4,3.8,a);
     break;
    case 9:
     for(let i=0;i<5;i++)ray(3.3+i*5.1,3.3+i*.93);break;
    case 10:
     add(b.x,b.z,32,15);add(b.x,b.z,9);
     for(let i=0;i<5;i++)ray(12,3.6,i*Math.PI*.4);
     break
   }
  }else if(kind===0)add(b.x,b.z,14+Math.floor(b.beast/2),5);
  else if(kind===1){
   for(let i=0;i<7;i++)add(b.x+Math.sin(angle)*i*5.6,b.z+Math.cos(angle)*i*5.6,4.4)
  }else if(kind===2){
   // Scatter from other marks. Overlapping blasts do not double hit.
   add(focus.x,focus.z,5.1);
   for(const h of hunters)if(h!==focus&&zones.length<5)add(h.x,h.z,4.65);
   if(zones.length===1)for(let i=0;i<6;i++)add(focus.x+Math.sin(angle+i*Math.PI/3)*10,focus.z+Math.cos(angle+i*Math.PI/3)*10,3.45)
  }else if(kind===3){
   add(b.x,b.z,8+b.beast*.32);
   if(Math.hypot(focus.x-b.x,focus.z-b.z)>9||rage)add(focus.x,focus.z,4.9)
  }else if(kind===5){
   add(focus.x,focus.z,5.4);
   Object.assign(meta,{mark:focus.id,team:focus.team,need:Math.min(allies.length,b.beast>=5?3:2)})
  }else if(kind===6){
   add(b.x,b.z,30+phase*2);
   meta.startHP=b.hp;
   meta.poise=Math.min(Math.ceil(b.hp*.85),Math.round((135+31*b.beast)*(1+.34*(Math.min(5,hunters.length)-1))))
  }else if(kind===7){
   // Echoes close the gaps left by a signature. Never retarget once announced.
   const fan=(a,d,r,origin=b)=>add(origin.x+Math.sin(angle+a)*d,origin.z+Math.cos(angle+a)*d,r);
   switch(b.beast){
    case 1: add(focus.x,focus.z,5.6);break;
    case 2: add(focus.x,focus.z,13.4,6.4);break;
    case 3: add(b.x,b.z,19,9);break;
    case 4: for(const s of [-1,1])fan(s*1.57,6,6.8,focus);break;
    case 5: for(let i=0;i<6;i++)fan(0,i*5,3.65);break;
    case 6: for(let i=0;i<5;i++)fan((i+.5)*Math.PI*.4,12,5.2);break;
    case 7: add(b.x,b.z,14,5.8);break;
    case 8: for(const q of hunters.slice(0,5))add(q.x,q.z,5.35);break;
    case 9: for(const s of [-1,1])for(let i=1;i<=4;i++)fan(s*1.08,i*5.5,4.6);break;
    case 10:
     add(b.x,b.z,18,7);
     for(let i=0;i<4;i++)fan(i*Math.PI/2,22,4.3);
     break
   }
  }
  const duration=kind===7?1.74:kind===6?3.35:kind===5?2.95:kind===4?span+.65:span;
  return {kind,span:duration,zones,...meta}
 }
 const danger=(p,warn)=>warn.zones.some(([x,z,r,h])=>{const d=Math.hypot(x-p.x,z-p.z);return d>=h&&d<=r});
 const inside=(q,a)=>!q.kind&&!q.dead&&!q.peace&&q.team===a.team&&danger(q,a);
 const remaining=(b,a)=>Math.max(0,Math.ceil(a.poise-(a.startHP-b.hp)));
 return {inside,remaining,beasts,get,specials,echoes,halfX,halfZ,sites,pattern,danger}
})();
if(typeof module!=='undefined')module.exports=Wilds;
