// Metres. Rendering, collision, gate prompts and the server use one plan.
const townPlan=(()=>{
 const gates=[
  {mode:'duel',x:-18,z:-24,color:'#80e7ff',cloth:'#145087'},
  {mode:'arena',x:0,z:-27,color:'#ffcc66',cloth:'#9e421c'},
  {mode:'siege',x:18,z:-24,color:'#ff7773',cloth:'#942340'}
 ];
 const houses=[],markets=[],trees=[],lamps=[],walls=[];
 const add=(x,z,a,b)=>walls.push([x,z,a,b]);
 for(const g of gates){
  add(g.x,g.z-3,3.1,3);
  for(const s of [-1,1])add(g.x+4.35*s,g.z-2,1.75,3.4)
 }
 for(const s of [-1,1]){
  for(const [x,z,h] of [[31,-16,8],[31,-7,6],[31,3,9],[31,12,7],[31,21,8],[21,28,6],[11,28,8],[4,28,7],[9,-27,7]]){
   houses.push([s*x,z,h]);add(s*x,z,3.25,3.55)
  }
  for(const [x,z] of [[22,2],[22,12],[12,19]]){
   markets.push([s*x,z]);add(s*x,z,2.53,1.36)
  }
  for(const [x,z] of [[9,-16],[24,-10],[16,6],[21,21],[6,21],[12,-3]]){
   trees.push([s*x,z]);add(s*x,z,1.25,1.25)
  }
  for(const [x,z] of [[5,-18],[13,-12],[6,14],[18,17],[24,-5]]){
   lamps.push([s*x,z]);add(s*x,z,.29,.29)
  }
 }
 add(-7,3,2.23,2.23);
 function blocked(x,z,r=.35){
  if(Math.abs(x)>33.6-r||z< -30.5+r||z>31-r)return true;
  for(const b of walls)if(Math.abs(x-b[0])<b[2]+r&&Math.abs(z-b[1])<b[3]+r)return true;
  return false
 }
 function gateAt(p,margin=0){
  return gates.find(g=>Math.abs(p.x-g.x)<2.58+margin&&p.z>=g.z&&p.z<g.z+1.38+margin)
 }
 return {gates,houses,markets,trees,lamps,walls,blocked,gateAt}
})();
function townLife(w,add,roster){
 const walks=new Map();
 const homes=[[-3,9],[5,6],[-10,8],[10,9],[-2,-4],[4,-7],[-14,-8],[17,-6],[-19,6],[20,9],
 [-4,16],[8,15],[-12,14],[15,15],[-17,-16],[20,-15],[-5,-11],[3,-15],[-9,-3],[8,1]];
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
   const x=path.x+(Math.random()-.5)*10,z=path.z+(Math.random()-.5)*9;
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
 const disabled=()=>false;
 return {w,add,spawn,tick,cast:disabled,buy:disabled,hit:disabled}
}
if(typeof module!=='undefined')module.exports={townPlan,townLife};
