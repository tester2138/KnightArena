'use strict';
const make=require('./pace'),assert=require('node:assert/strict');
const rows=[];
for(let n=1;n<=5;n++){
 const pace=make(),peers=Array.from({length:n},(_,id)=>pace.bind(id,3,0));
 // One eligible kill every 30 seconds per participant. All kills feed every other participant.
 for(let i=0;i<3600;i++){
  const at=i*1000;
  for(const q of peers){q.input({x:1},at);q.sample('siege',n,at)}
  if(i%30===29)for(let k=0;k<n;k++){
   const rewards=peers.map((_,id)=>({id,amount:k===id?3:1}));
   pace.event({mode:'siege',rewards,at},()=>n)
  }
 }
 const result=pace.take(),r=result.rows[0];assert.equal(r.medianPerHour,(n+2)*120);
 assert.equal(r.kp,n*(n+2)*120);assert.equal(result.first200Count,n);
 rows.push([n,r.kp,r.medianPerHour,r.medianPerHour/60,result.first200Seconds]);
 assert(!pace.take().rows.length)
}
const check=make(),idle=check.bind(1,0,10);
idle.sample('city',1,0);idle.sample('trial',1,200);idle.sample('arena',5,1000);
check.event({at:1000,mode:'arena',rewards:[{id:1,amount:1}]},()=>5);
idle.close();assert.deepEqual(check.take().rows,[{group:'arena/0/5',samples:1,seconds:1,active:0,kp:1,activeKP:0,n:0,medianPerHour:null}]);
console.log('Simulated 120 kills per member per hour, size / total / per hour / per minute / first 200s',rows)
