// The Twin Waters atlas is shared by rendering, physics, navigation and the server.
const Wilds=(()=>{
 const halfX=200,halfZ=200,gate=152,keepX=146;
 const bridges=[-146,-32,0,32,146];
 const starPeriod=100;
 const starAt=time=>[0,-146,32,146,-32][Math.floor(time/starPeriod)%5];
 const huntBonus=(points,team)=>points.reduce((sum,b)=>sum+(b.owner===team?(b.star?9:3):0),0);
 const lakes=[[-90,-84,28,20],[90,84,28,20],[-95,49,21,14],[95,-49,21,14]];
 const bank=x=>7.8+1.24*Math.sin(x*.17)+.58*Math.cos(x*.39);
 const paths=[];
 for(const t of [-1,1]){
  paths.push([[146*t,gate*t],[146*t,120*t],[-146*t,120*t],[-146*t,0]],[[146*t,120*t],[146*t,0]],[[0,120*t],[0,0]]);
  for(const s of [-1,1])paths.push([[0,120*t],[32*s,76*t],[32*s,0]])
 }
 const outposts=[];
 for(const t of [-1,1])for(const [x,z] of [[126,109],[-109,107],[16,133],[-126,23]])outposts.push({x:x*t,z:z*t});
 const water=(x,z)=>Math.abs(z)<bank(x)+.36||lakes.some(([a,b,u,v])=>((x-a)/(u+.4))**2+((z-b)/(v+.4))**2<1);
 const trails=[
  {name:'Kızıl Yele',form:'wolf',hp:410,kp:1,base:'#613b31',trim:'#cb8253',light:'#ffb154',size:.57},
  {name:'Gece Örümceği',form:'spider',hp:530,kp:1,base:'#374052',trim:'#ad6393',light:'#f171ac',size:.29},
  {name:'Boz Diş',form:'boar',hp:760,kp:2,base:'#443737',trim:'#c8986d',light:'#ffe490',size:.63}
 ].map((a,i)=>({...a,id:11+i}));
 // Open hunting lanes outside each fort, then irregular shore and woodland ranges.
 const dens=[
  [121,128,11],[66,129,12],[-76,108,13],[19,73,11],[114,42,12],
  [-128,71,13],[-151,165,11],[181,113,13],[51,87,11],[-45,179,12],
  [-119,-130,11],[-69,-125,12],[73,-108,13],[-18,-62,11],[-113,-34,12],
  [127,-72,13],[156,-176,11],[-182,-121,13],[-55,-91,11],[47,-177,12]
 ].map(([x,z,id])=>({x,z,id}));
 const grounds=()=>dens;
 const overlooks=[{x:80,z:47},{x:-80,z:-47}];
 // The original two lookouts determine the historic tree footprints. Keep
 // that placement stable for clients and servers with different art builds.
 function lookout(x,z){
  if(x*z<=0||Math.abs(Math.abs(x)-80)>=15)return 0;
  const t=Math.max(0,Math.min(1,(15-Math.hypot(Math.abs(x)-80,Math.abs(z)-47))/11));
  return 3.2*t*t*(3-2*t)
 }
 // A two-metre lattice is built once on demand, never in the simulation tick.
 // The client, vegetation and camera sample the same triangle as the renderer.
 const pitch=2,edge=204,stride=1+2*edge/pitch;
 let heights;
 function relief(){
  if(heights)return heights;
  const grid=new Float64Array(stride*stride);
  const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
  // Long terraces flank the roads. Each pair is rotated 180 degrees so that
  // both factions get equivalent approaches and comparable sightlines.
  const ridges=[
   [18,56,17,35,4.9,-.16],[-19,82,21,31,5.2,.24],[50,92,28,23,6.4,.37],
   [-68,94,38,23,7.7,-.15],[91,132,33,17,4.3,.12],[-48,145,26,30,5.7,-.44],
   [-134,74,26,42,7.4,.19],[123,37,23,32,6.3,.6],[174,113,27,30,7.2,-.4],
   [-168,153,40,35,9.2,.52],[54,185,49,24,6.4,-.36],[-133,181,32,24,7.5,.75],
   [181,21,25,23,5.8,.54],[-79,24,35,18,5.3,.13],[28,139,21,19,4.2,.46]
  ].map(([x,z,a,b,h,t])=>[x,z,1/a,1/b,h,Math.cos(t),Math.sin(t)]);
  const level=[...beasts.map(p=>[p.x,p.z,22,16]),...outposts.map(p=>[p.x,p.z,5,13]),
   [51,49,7,12],[51,-49,7,12],[-50,49,15,12],[-50,-49,15,12],
   [80,47,17,10],[-80,-47,17,10]];
  function sample(x,z){
   const s=z<0?-1:1,u=x*s,v=z*s;
   if(v<=14||v>=edge||Math.abs(x)>=edge)return 0;
   const tower=lookout(x,z);
   if(tower){
    const dx=Math.abs(x)-80,dz=v-47;
    return tower*ease((14-Math.sqrt(dx*dx+dz*dz))/2)
   }
   let fade=ease((v-14)/18)*ease((edge-Math.max(v,Math.abs(x)))/21);
   // Dry, level thresholds for gates, bridge approaches, water and boss courts.
   fade*=ease(Math.max(Math.abs(u-146)-40,139-v)/17);
   if(v<38)for(const b of bridges)fade=Math.min(fade,ease(Math.max(Math.abs(x-b)-10,v-24)/11));
   for(const [a,b,r,d] of level){
    const dx=x-a,dz=z-b;
    if(Math.abs(dx)<r+d&&Math.abs(dz)<r+d)fade=Math.min(fade,ease((Math.sqrt(dx*dx+dz*dz)-r)/d))
   }
   for(const [a,b,w,h] of lakes){
    const dist=Math.sqrt(((x-a)/w)**2+((z-b)/h)**2);
    fade=Math.min(fade,ease(((dist-1)*h-4)/15))
   }
   if(!fade)return 0;
   const X=u+1.74*Math.sin(v*.121+u*.034),Z=v+1.64*Math.cos(u*.107);
   let y=.57+.38*Math.sin(.073*X+.048*Z)+.16*Math.cos(.14*Z-.21*X);
   for(const [a,b,iw,ih,H,c,t] of ridges){
    const dx=X-a,dz=Z-b;
    const f=1-((dx*c-dz*t)*iw)**2-((dx*t+dz*c)*ih)**2;
    if(f>0)y+=H*f*f
   }
   const path=Math.min(Math.abs(v-120),Math.abs(u),Math.abs(Math.abs(u)-146),
    Math.abs(Math.abs(u)-Math.max(0,Math.min(32,(120-v)*.72727)))+Math.max(0,v-120));
   return y*fade*(.24+.76*ease((path-1)/14))
  }
  for(let j=0;j<stride;j++)for(let i=0;i<stride;i++)grid[i+j*stride]=sample(i*pitch-edge,j*pitch-edge);
  // Limit the grade at narrow passes without moving the protected flat areas.
  for(const step of [1,-1]){
   for(let j=1;j<stride-1;j++)for(let i=1;i<stride-1;i++){
    const k=step===1?j*stride+i:grid.length-1-j*stride-i;
    grid[k]=Math.min(grid[k],.72+Math.min(grid[k-step],grid[k-step*stride]))
   }
  }
  heights=grid;return grid
 }
 function rise(x,z){
  if(Math.abs(z)<=14||Math.abs(z)>=edge||Math.abs(x)>=edge)return 0;
  const g=relief(),a=(x+edge)/pitch,b=(z+edge)/pitch,i=a|0,j=b|0,k=i+stride*j;
  const u=a-i,v=b-j,A=g[k],D=g[k+stride+1];
  return u>=v?A+(g[k+1]-A)*(u-v)+(D-A)*v:A+(g[k+stride]-A)*(v-u)+(D-A)*u
 }
 const terrain={pitch,edge,stride,relief};
 const beasts=[
 // name, territory, form, health, KP, centre, scale, armour, secondary, emissive
 ['Elarion','Zümrüt Korusu','stag',4200,12,75,165,1,'#154b47','#bb8642','#75ffcf'],
 ['Nerissa','Dul Geçidi','spider',6400,18,-75,-165,1.06,'#331b45','#8e5197','#ff62b7'],
 ['Korvak','Kızıl Dökümhane','smith',9200,26,172,56,1.09,'#392e38','#ad6235','#ff8139'],
 ['Sahrak','Kehribar Çölü','scorpion',13000,36,-172,-56,1.08,'#82401e','#eba44f','#ffda70'],
 ['Iskald','Buz Katedrali','ice',18000,50,-4,-166,1.25,'#204075','#7ab8eb','#a1faff'],
 ['Azara','Güneş Terası','phoenix',24000,68,4,166,1.13,'#aa2034','#fa8537','#ffe981'],
 ['Orun','Kayıp Tapınak','scarab',32000,90,-89,155,1.3,'#105052','#d39647','#4fffe6'],
 ['Veyra','Yılan Kuyusu','hydra',42000,120,89,-155,1.18,'#1f3844','#67ad84','#afff56'],
 ['Rhazgar','Kül Zirvesi','dragon',55000,155,177,-92,1.27,'#75202b','#cc6943','#ffb331'],
 ['Noxar','Tutulma Tahtı','eclipse',72000,205,-177,92,1.44,'#28214b','#8f69c1','#e0a2ff']
 ].map(([name,zone,form,hp,kp,x,z,size,base,trim,light],i)=>Object.freeze({name,zone,form,hp,kp,x,z,size,base,trim,light,id:i+1}));
 const get=id=>id>10?trails[id-11]:beasts[id-1];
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
 const sites=()=>beasts.map(({x,z})=>({x,z}));
 const pillars=(x,z)=>Array.from({length:8},(_,i)=>{
  const a=(i+.5)*Math.PI/4;return [x+18*Math.cos(a),z+18*Math.sin(a),a]
 });
 // Static vegetation has matching trunk footprints in both simulations.
 const woods=[];
 for(let i=-12;i<=12;i++)for(let j=-12;j<=12;j++){
  const x=i*15+4*Math.sin(71*i+j*13),z=j*15+4*Math.cos(17*i+j*31);
  if(Math.abs(z)<30||Math.abs(x)<57||Math.abs(Math.abs(x)-146)<9||Math.abs(Math.abs(z)-120)<10||water(x,z)||lookout(x,z)>0||
   Math.abs(x)>103&&Math.abs(z)>135&&x*z>0||
   beasts.some(b=>Math.hypot(x-b.x,z-b.z)<27)||outposts.some(b=>Math.hypot(x-b.x,z-b.z)<9)||
   dens.some(b=>Math.hypot(x-b.x,z-b.z)<6))continue;
  woods.push([x,z,6+5*(1+Math.cos(i+2*j))])
 }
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
 return {keepX,bridges,starPeriod,starAt,huntBonus,lakes,bank,water,paths,pillars,woods,rise,terrain,overlooks,trails,grounds,outposts,gate,inside,remaining,beasts,get,specials,echoes,halfX,halfZ,sites,pattern,danger}
})();
if(typeof module!=='undefined')module.exports=Wilds;
