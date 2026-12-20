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
 const sites=saved=>beasts.map(({id,x,z})=>{
  const a=saved?.[id-1],r=id<=2?20:38;
  const point=(v,k)=>Number.isInteger(a?.[k])&&Math.abs(v-a[k])<=r?a[k]:v+Math.round((Math.random()*2-1)*r);
  return {x:point(x,'x'),z:point(z,'z')}
 });
 function pattern(b,focus,turn){
  const rage=b.hp<=b.maxHP*.5,kind=turn%3===1?4:(turn+b.beast)%4,span=(rage?1.55:1.95)-b.beast*.024;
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
  }else if(kind===0)add(b.x,b.z,12+Math.floor(b.beast/2),5);
  else if(kind===1){
   for(let i=0;i<5;i++)add(b.x+Math.sin(angle)*i*6,b.z+Math.cos(angle)*i*6,4.6)
  }else if(kind===2){
   add(focus.x,focus.z,5.1);
   for(let i=0;i<6;i++)add(focus.x+Math.sin(angle+i*Math.PI/3)*10,focus.z+Math.cos(angle+i*Math.PI/3)*10,3.8)
  }else add(b.x,b.z,8+b.beast*.32);
  if(rage&&kind!==2&&kind!==0&&kind!==4)add(focus.x,focus.z,4.2);
  return {kind,span:kind===4?span+.54:span,zones}
 }
 const danger=(p,warn)=>warn.zones.some(([x,z,r,h])=>{const d=Math.hypot(x-p.x,z-p.z);return d>=h&&d<=r});
 return {beasts,get,specials,halfX,halfZ,sites,pattern,danger}
})();
if(typeof module!=='undefined')module.exports=Wilds;
