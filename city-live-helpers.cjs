// Drive the same paths and send only normal movement and gate choices.
const {townPlan}=require('./town'),fs=require('node:fs'),wait=ms=>new Promise(r=>setTimeout(r,ms));
const route=new Function('townPlan',fs.readFileSync(require.resolve('./town-route.js'),'utf8')+';return townRoute')(townPlan);
async function walk(c,goal){
 const path=route(c.self(),goal);
 for(let i=0;i<700&&path.length;i++){
  const p=c.self(),n=path[0],x=n.x-p.x,z=n.z-p.z,d=Math.hypot(x,z);
  if(goal===townPlan.vendor?townPlan.nearVendor(p):townPlan.gateAt(p)===goal){
   c.send();return
  }
  if(d<.56&&path.length>1){path.shift();continue}
  c.send({x:x/Math.max(1,d),z:z/Math.max(1,d),yaw:Math.atan2(x,z)});
  await wait(75)
 }
 throw Error('Did not reach '+goal.mode)
}
async function travel(c,mode,options={}){
 if(mode!=='city')await walk(c,townPlan.gates.find(g=>g.mode===(mode==='trial'?'duel':mode)));
 c.s.send(JSON.stringify({travel:true,mode,...options,delta:mode==='siege'?1:0}));
 for(let i=0;i<150;i++){
  if(c.w.mode===mode)return;
  await wait(75)
 }
 throw Error('Transfer failed '+mode)
}
module.exports={walk,travel};
