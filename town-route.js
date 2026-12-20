// Cardinal streets on a 1 m grid, smoothed only across unobstructed segments.
// The client still sends ordinary walking input. No positions are sent.
let townGrid,walkRoute=null;
function townRoute(start,gate){
 const mid=Math.ceil(Math.max(townPlan.bounds.x,townPlan.bounds.south,-townPlan.bounds.north))+2,size=mid*2+1,at=(x,z)=>x+mid+(z+mid)*size;
 const point=i=>({x:i%size-mid,z:Math.floor(i/size)-mid});
 const end={x:gate.x,z:gate.z+(gate.mode==='merchant'?2:gate.mode==='point'?0:1)};
 function visible(a,b,pad){
  const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)*6);
  for(let i=1;i<=n;i++){
   if(townPlan.blocked(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,pad))return false
  }
  return true
 }
 if(visible(start,end,.65))return [end];
 if(!townGrid)townGrid=Uint8Array.from({length:size*size},(_,i)=>{
  const {x,z}=point(i);return +!townPlan.blocked(x,z,.74)
 });
 const from=new Int16Array(size*size).fill(-1),todo=[at(end.x,end.z)];
 from[todo[0]]=todo[0];
 for(let i=0;i<todo.length;i++){
  let n=todo[i],p=point(n);
  if(Math.hypot(p.x-start.x,p.z-start.z)<2.4&&visible(start,p,.35)){
   const path=[p];
   while(n!==from[n]){n=from[n];path.push(point(n))}
   const route=[];
   let prev=start;
   for(let j=0;j<path.length;){
    let k=path.length-1;
    while(k>j&&!visible(prev,path[k],.63))k--;
    route.push(prev=path[k]);j=k+1
   }
   return route
  }
  for(const u of [n-1,n+1,n-size,n+size])if(townGrid[u]&&from[u]===-1){
   from[u]=n;todo.push(u)
  }
 }
 return []
}
function walkToGate(gate){
 const points=townRoute(me,gate);
 walkRoute=points.length?{points,gate,until:time+65}:null;
 if(!walkRoute)message(townCopy[10])
}
function autoWalk(){
 if(time>walkRoute.until){walkRoute=null;merchantIntent=null;return}
 const {points,gate}=walkRoute;
 while(points.length){
  const next=points[0],x=next.x-me.x,z=next.z-me.z,d=hypot(x,z);
  if(d<.56&&points.length>1){points.shift();continue}
  if(gate.mode==='merchant'?townPlan.nearVendor(me):gate.mode==='point'?d<.42:townPlan.gateAt(me)===gate){walkRoute=null;return}
  const angle=atan2(x,z);
  walkRoute.heading=angle;
  return {x:x/max(d,.85),z:z/max(d,.85),yaw:angle}
 }
}
