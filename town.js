// Metres. Rendering, collision, gate prompts and the server use one plan.
const townPlan=(()=>{
 const gates=[
  {mode:'duel',x:-18,z:-24,color:'#80e7ff',cloth:'#145087'},
  {mode:'arena',x:0,z:-27,color:'#ffcc66',cloth:'#9e421c'},
  {mode:'siege',x:18,z:-24,color:'#ff7773',cloth:'#942340'},
  {mode:'tower',x:-31,z:-24,color:'#cd9aff',cloth:'#472167'}
 ];
 const bounds={x:65,north:-30.5,south:75};
 const vendor={mode:'merchant',name:'Arven',x:9,z:4,color:'#8effcb'};
 const nearVendor=(p,extra=0)=>Math.hypot(p.x-vendor.x,p.z-vendor.z)<=2.65+extra+1e-9;
 const houses=[],markets=[],trees=[],lamps=[],walls=[];
 const add=(x,z,a,b)=>walls.push([x,z,a,b]);
 const mills=[],pools=[],gazebos=[];
 // The old plaza opens onto a western garden, an eastern bazaar and a canal district.
 markets.push([vendor.x,1.5]);add(vendor.x,1.5,2.53,1.36);
 add(vendor.x,vendor.z,.28,.28);
 for(const g of gates){
  add(g.x,g.z-3,3.1,3);
  for(const s of [-1,1])add(g.x+4.35*s,g.z-2,1.75,3.4)
 }
 for(const s of [-1,1]){
  for(const [x,z,h] of [[31,-16,8],[31,-7,6],[31,3,9],[31,12,7],[31,21,8],[21,28,6],[11,28,8],[9,-27,7]]){
   if(s<0&&((x===31&&z===-16)||(x===34&&z===-26)))continue;
   houses.push([s*x,z,h]);add(s*x,z,3.25,3.55)
  }
  for(const [x,z] of [[22,2],[22,12],[12,19]]){
   markets.push([s*x,z]);add(s*x,z,2.53,1.36)
  }
  for(const [x,z] of [[8,-16],[24,-10],[16,6],[21,21],[6,21],[20,-3]]){
   trees.push([s*x,z]);add(s*x,z,1.25,1.25)
  }
  for(const [x,z] of [[5,-18],[11,-12],[6,14],[18,17],[24,-5]]){
   lamps.push([s*x,z]);add(s*x,z,.29,.29)
  }
 }
 for(const s of [-1,1]){
  for(const [x,z,h] of [[34,-26,7],[46,-26,9],[60,-24,7],[60,-10,8],[61,4,6],[60,17,9],[60,31,8],[61,50,7],[60,63,8],[50,70,6],[39,70,7],[15,70,9],[6,70,6],[34,37,7],[43,37,6],[27,58,8]]){
   if(s<0&&((x===31&&z===-16)||(x===34&&z===-26)))continue;
   houses.push([s*x,z,h]);add(s*x,z,3.25,3.55)
  }
  for(const [x,z] of [[39,-15],[52,-15],[54,22],[36,29],[53,34],[54,54],[19,52],[8,58],[43,61],[18,36],[8,35]]){
   trees.push([s*x,z]);add(s*x,z,1.25,1.25)
  }
  for(const [x,z] of [[26,32],[40,25],[53,-5],[35,-4],[49,40],[13,41],[13,49],[33,51],[5,26],[5,61]]){
   lamps.push([s*x,z]);add(s*x,z,.29,.29)
  }
  mills.push([s*43,54]);add(s*43,54,3.28,3.28);
  gazebos.push([s*45,-8]);
  for(const u of [-1,1])for(const v of [-1,1])add(s*45+u*3,-8+v*3,.32,.32);
 }
 for(const x of [40,50])for(const z of [3,13,21]){
  markets.push([x,z]);add(x,z,2.53,1.36)
 }
 for(const x of [-53,-37])for(const z of [4,15]){
  trees.push([x,z]);add(x,z,1.25,1.25)
 }
 for(const [x,z,a,b] of [[-45,10,4.9,5.7],[-53,45,12,2.7],[-23,45,18,2.7],[23,45,18,2.7],[53,45,12,2.7]]){
  pools.push([x,z,a,b]);add(x,z,a,b)
 }
 add(-7,3,2.23,2.23);
 // Depth buckets keep collision queries local as the district grows.
 const rows=new Map();
 for(const rect of walls){
  const [,z,,d]=rect;
  for(let i=Math.floor((z-d-2)/6);i<=Math.floor((z+d+2)/6);i++){
   if(!rows.has(i))rows.set(i,[]);
   rows.get(i).push(rect)
  }
 }
 function blocked(x,z,r=.35){
  if(Math.abs(x)>bounds.x-r||z<bounds.north+r||z>bounds.south-r)return true;
  for(const b of rows.get(Math.floor(z/6))||[])if(Math.abs(x-b[0])<b[2]+r&&Math.abs(z-b[1])<b[3]+r)return true;
  return false
 }
 function gateAt(p,margin=0){
  return gates.find(g=>Math.abs(p.x-g.x)<2.58+margin&&p.z>=g.z&&p.z<g.z+1.38+margin)
 }
 return {bounds,vendor,nearVendor,gates,houses,markets,trees,lamps,walls,blocked,gateAt,mills,pools,gazebos}
})();
function townLife(w,add,roster,wear){
 const walks=new Map();
 const homes=[[-2.8,8.6],[3.1,7.2],[-5,6.6],[5.6,5.1],[-2,-4],[4,-7],[-14,-8],[17,-6],[-19,6],[20,9],
 [-42,21],[45,8],[-6,38],[5,53],[-17,-16],[20,-15],[-5,-11],[3,-15],[-9,-3],[12,1]];
 for(const [i,{name,c,gear}] of roster.entries()){
  const p=add(name,c,1,{owned:gear,gear}),[x,z]=homes[i];
  Object.assign(p,{x,z,yaw:Math.atan2(-x,3-z),peace:0});
  walks.set(p,{x,z,wait:Math.random()*12,goal:null})
 }
 function wander(p,dt){
  const path=walks.get(p);
  p.run=false;
  if((path.wait-=dt)>0)return;
  if(!path.goal){
   const spread=p.id<=4?2.2:10;
   const x=path.x+(Math.random()-.5)*spread,z=path.z+(Math.random()-.5)*spread;
   if(townPlan.gateAt({x,z},1.2)||Math.hypot(x,z-13)<2.7)return;
   if(townPlan.blocked(x,z,.8)||w.players.some(q=>q!==p&&Math.hypot(q.x-x,q.z-z)<1.5))return;
   for(let i=1;i<=32;i++)if(townPlan.blocked(p.x+(x-p.x)*i/32,p.z+(z-p.z)*i/32,.42))return;
   path.goal={x,z}
  }
  const dx=path.goal.x-p.x,dz=path.goal.z-p.z,d=Math.hypot(dx,dz);
  if(d<.08){
   path.goal=null;path.wait=5+Math.random()*15;
   const near=w.players.find(q=>q!==p&&Math.hypot(q.x-p.x,q.z-p.z)<3);
   if(near)p.yaw=Math.atan2(near.x-p.x,near.z-p.z);
   return
  }
  const a=Math.atan2(dx,dz),gap=a-p.yaw;
  p.yaw+=Math.atan2(Math.sin(gap),Math.cos(gap))*Math.min(1,dt*8);
  const step=Math.min(1,dt*(1.45+.13*(p.id%5))/d);
  p.x+=dx*step;p.z+=dz*step;p.run=true
 }
 function spawn(p){
  p.x=0;p.z=13;p.yaw=Math.PI;p.peace=0;
  for(let i=0;i<32&&w.players.some(q=>q!==p&&Math.hypot(q.x-p.x,q.z-p.z)<1.3);i++){
   p.x=(Math.random()-.5)*8;p.z=11+Math.random()*6
  }
 }
 function tick(dt,inputs){
  w.time+=dt;
  for(const p of w.players){
   if(p.kind){wander(p,dt);continue}
   const a=inputs[p.id]||{},x=a.x||0,z=a.z||0;
   const speed=5.1*dt/Math.max(1,Math.hypot(x,z));
   if(Number.isFinite(a.yaw))p.yaw=a.yaw;
   p.landDelay=Math.max(0,(p.landDelay||0)-dt);
   if(a.jump&&!p.landDelay){p.air=.72;p.landDelay=1.04}
   a.jump=false;p.air=Math.max(0,p.air-dt);
   const ox=p.x,oz=p.z;
   if(!townPlan.blocked(p.x+x*speed,p.z))p.x+=x*speed;
   if(!townPlan.blocked(p.x,p.z+z*speed))p.z+=z*speed;
   p.run=ox!==p.x||oz!==p.z
  }
 }
 function buy(p,id){
  if(p.kind||!p.owned.includes(id))return false;
  return wear(p,id)
 }
 const disabled=()=>false;
 return {w,add,spawn,tick,cast:disabled,buy,hit:disabled}
}
if(typeof module!=='undefined')module.exports={townPlan,townLife};
