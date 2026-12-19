const fs=require('node:fs'),assert=require('node:assert/strict'),{townPlan}=require('./town'),{world}=require('./arena');
new Function('assert','townPlan','world',fs.readFileSync('town-route.js','utf8')+`
const {max,atan2,hypot}=Math,g=world('city'),me=g.add('Tour',1);
let time=0,count=0;
const message=m=>assert.fail([me.x,me.z]),townCopy=[];
for(const gate of [...townPlan.gates,townPlan.vendor,{mode:"point",x:0,z:69}])for(const [x,z] of [[-56,69],[56,69],[0,13],[-17,15],[19,14],[3,23],[-25,-15],[12,3],[-21,8],[0,-26],[18,-23],[-18,-23]]){
 assert(!townPlan.blocked(x,z),[x,z]);Object.assign(me,{x,z});walkToGate(gate);
 for(let i=0;i<620&&walkRoute;i++){
  const step=autoWalk();
  if(!step)break;
  for(let j=0;j<3;j++){time+=.025;g.tick(.025,{[me.id]:step})}
 }
 if(gate.mode==="point")assert(hypot(me.x-gate.x,me.z-gate.z)<.5);
 else if(gate.mode==="merchant")assert(townPlan.nearVendor(me));
 else assert.equal(townPlan.gateAt(me),gate,[gate.mode,x,z,me.x,me.z]);count++
}
console.log(count,'auto-walk routes passed')
`)(assert,townPlan,world)
