// All positions are in arena metres, all durations in simulation seconds.
const guardians=[
 ['Varan',0,'Köz Darbesi','Çemberden çık.','İlk ocak sönünce, demirci kılıcını kendi kapısına çevirdi.'],
 ['Meyra',2,'Buz Koridoru','Ok hattından yana kaç.','Kuzey geçidinde yalnızca yayın teli duyuluyor.'],
 ['Saren',3,'Diken Çemberi','İçeri yaklaş ya da dışarı çık.','Kökler hisarı kuşattı. Merkezde bir avuç toprak hâlâ güvenli.'],
 ['Liva',1,'Gölge Haçı','Çapraz yönde kaç.','Gölgeler iki yoldan gelir. Aralarında kalan boşluğu bul.'],
 ['Aren',0,'Güneş Kırılması','Altın işaretleri izle.','Son muhafız düşerse Anka, beş ocağın ateşini göğe taşıyacak.']
];
function dangerZones(type,p,g){
 const {sin,cos}=Math,TAU=Math.PI*2;
 let x=p.x,z=p.z,a=Math.atan2(p.x-g.x,p.z-g.z);
 const disc=(x,z,r,inner=0)=>({x,z,r,inner});
 const line=yaw=>({x,z,yaw,length:18,width:1.62});
 if(type===0)return [disc(x,z,3.15)];
 if(type===1)return [line(a)];
 if(type===2)return [disc(g.x,g.z,9,2.65)];
 if(type===3)return [line(a+.72),line(a+.72+Math.PI/2)];
 return [disc(x,z,2.46),...Array.from({length:6},(_,i)=>disc(x+4.9*sin(i*TAU/6),z+4.9*cos(i*TAU/6),1.8))]
}
function unsafe(zone,p){
 const {sin,cos,hypot}=Math;
 const x=p.x-zone.x,z=p.z-zone.z;
 if(zone.r)return hypot(x,z)<=zone.r&&hypot(x,z)>=zone.inner;
 return Math.abs(x*cos(zone.yaw)-z*sin(zone.yaw))<=zone.width&&Math.abs(x*sin(zone.yaw)+z*cos(zone.yaw))<=zone.length
}
function trial(game,p,index){
 const {sin,cos,hypot,atan2,max,min}=Math,dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
 const [name,c]=guardians[index],gear=Array.from({length:6},(_,i)=>(index+1)*6+i);
 const g=game.add(name,c,1,{gear,owned:gear});
 game.w.players=[p,g];game.spawn(p,true);
 p.z=3;p.peace=0;p.hit=0;p.run=false;
 const health=[1450,1780,2150,2510,3040][index];
 Object.assign(g,{guardian:true,hp:health,maxHP:health,peace:0,z:-2,yaw:0});
 const t={g,index,health,elapsed:0,phase:1,delay:1.24,cycle:0,cast:null,burst:null,cool:0,roll:0,perfect:0,result:'',stun:0,combo:0};
 t.evade=input=>{
  if(p.frozen||p.root||t.cool>0||t.result||p.dead||g.dead)return false;
  let l=hypot(input.x,input.z);
  t.dx=l?input.x/l:cos(p.yaw);t.dz=l?input.z/l:-sin(p.yaw);
  t.roll=.32;t.cool=2.15;t.start={x:p.x,z:p.z};
  t.precise=!!(t.cast&&t.cast.left<=.28&&t.cast.zones.some(q=>unsafe(q,p)));
  return true
 };
 const bound=o=>{let l=hypot(o.x,o.z);if(l>14){o.x*=14/l;o.z*=14/l}};
 t.step=(dt,input)=>{
  if(t.result)return;
  t.elapsed+=dt;
  for(let k of ['cool','stun','combo'])t[k]=max(0,t[k]-dt);
  if(t.burst&&(t.burst.age+=dt)>.58)t.burst=null;
  let rolling=t.roll>0;
  if(rolling){
   let delta=min(dt,t.roll)*15;t.roll=max(0,t.roll-dt);
   p.x+=t.dx*delta;p.z+=t.dz*delta;
   input={...input,k:null,x:0,z:0}
  }
  p.evading=rolling;game.tick(dt,{[p.id]:input});p.evading=false;bound(p);
  if(p.dead){t.result='lost';t.cast=null;return}
  if(g.dead){t.result='won';t.cast=null;return}
  let distance=dist(g,p),a=atan2(p.x-g.x,p.z-g.z);
  g.yaw=a;g.run=false;
  if(t.phase===1&&g.hp<=health*.5){t.phase=2;t.delay=min(t.delay,.86)}
  if(t.cast){
   const cast=t.cast;cast.left-=dt;
   if(cast.left>0)return;
   let perfect=rolling&&t.precise;
   let hit=!rolling&&cast.zones.some(q=>unsafe(q,p));
   let dmg=hit?Math.round((148+index*26)*(t.phase===2?1.22:1)*(p.shield?.3:1)):0;
   if(hit)game.hit(g,p,dmg,0);
   if(perfect){t.perfect++;t.stun=1.25}
   t.burst={...cast,age:0,perfect,dmg};t.cast=null;t.delay=(t.phase===2?1.38:1.9)-index*.1;
   if(p.dead)t.result='lost';
   return
  }
  if(t.stun)return;
  t.delay-=dt;
  if(t.delay<=0){
   let type=index===4?[4,1,3,2][t.cycle%4]:index;
   if(t.phase===2&&index<4&&t.cycle%2)type=(index+1)%4;
   let duration=1.56-index*.105-(t.phase===2?.22:0);
   t.cast={type,zones:dangerZones(type,p,g),left:duration,duration};
   t.cycle++;return
  }
  if(distance>2.35&&!g.root){
   let v=min(distance-2.35,dt*(g.slow?2.2:4.2));
   g.x+=v*sin(a);g.z+=v*cos(a);g.run=true;bound(g)
  }else if(distance<=2.35&&!t.combo&&!rolling){
   game.cast(g,0,p.id);t.combo=1.1;
   if(p.dead)t.result='lost'
  }
 };
 return t
}
function earnSeal(record,i,seconds,perfect){
 let times=record.times.slice();
 times[i]=Math.min(times[i]||Infinity,Math.max(1,Math.round(seconds*10)));
 return {...record,times,pet:i+1,perfect:record.perfect+perfect}
}


if(typeof module!=='undefined')module.exports=trial;
