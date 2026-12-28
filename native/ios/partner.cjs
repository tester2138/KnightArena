// CI peer. It has no access to server objects and sends only ordinary client messages.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {unpack}=require('../../wire'),{townPlan}=require('../../town');
const gate=townPlan.gates.find(g=>g.mode==='duel');
const routes=fs.readFileSync(require.resolve('../../town-route.js'),'utf8');
module.exports=function partner(send){
 const navigation={townPlan,hypot:Math.hypot,max:Math.max,atan2:Math.atan2};
 vm.runInNewContext(routes,navigation);
 const result=Promise.withResolvers();
 let phase='idle',id,hit=false;
 return {
  start(){assert.equal(phase,'idle');phase='walk'},
  async finish(detail){
   assert.deepEqual(await result.promise,detail);
   assert(hit&&detail.round>=2&&detail.round<=3);
   const scores=new Map(detail.score);
   assert.equal(scores.size,2);
   assert.equal(Math.max(...scores.values()),2);
   assert.equal(Array.from(scores.values()).reduce((a,b)=>a+b),detail.round);
   phase='done';send({travel:true,mode:'city'})
  },
  receive(packet){
   assert(!packet.declined,'Peer transfer failed: '+packet.declined);
   if(packet.w)id=packet.id;
   if(phase==='idle'||phase==='done'||!Array.isArray(packet))return;
   const w=unpack(packet),me=w.players.find(p=>p.id===id);
   assert.equal(me?.name,'Partner');
   if(w.mode==='city'){
    if(phase==='join')return;
    navigation.me=me;navigation.time=w.time;
    if(phase==='walk'){navigation.walkToGate(gate);phase='approach'}
    if(townPlan.gateAt(me)===gate){phase='join';return send({travel:true,mode:'duel'})}
    const input=navigation.autoWalk();
    assert(input,'No route to duel');
    return send({input})
   }
   assert.equal(w.mode,'duel');
   const {champion,score,round,start,point}=w.contest;
   const pilot=w.players.find(p=>p.name==='Pilot');
   assert(pilot);
   if(champion){
    assert.equal(w.players.find(p=>p.kills===2)?.name,champion);
    return result.resolve({champion,round,score})
   }
   if(point||w.time<start)return;
   if(me.hp<require('../../arena').classes[me.c][2])hit=true;
   const x=pilot.x-me.x,z=pilot.z-me.z,d=Math.hypot(x,z);
   const stride=d>2?1/d:0;
   send({input:{x:x*stride,z:z*stride,yaw:Math.atan2(x,z),id:pilot.id,k:d<3?0:null}})
  }
 }
}
