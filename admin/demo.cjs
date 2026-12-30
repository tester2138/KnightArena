'use strict';
// Only the staging hostname can reach this branch. No Blob or game connection.
module.exports=cursor=>{
 const names=['Astra','Rüzgar','Vega','Kuzey','Alev','Zümrüt','Sirius','Luna','Raven','Orion','Poyraz','Duman','Deniz','Ayla','Göktürk','Ayaz','Test'];
 const rows=names.map((name,i)=>({name,registeredAt:Date.now()-i*86400000,test:i===16,chars:Array.from({length:i===8?0:i%5===0?3:1},(_,j)=>{
  const kills=(i*47+j*41+519)%641,assists=(i*37+320)%480,hunts=i*2;
  const play=kills*3+assists+hunts*10,paid=i%4===0?1000:0,spent=i%2?200:0;
  return {entered:true,battled:true,first:spent?Date.now()-i*86400000+3600000:null,weapon:spent?Date.now()-i*86400000+3600000:null,sales:spent?1:0,gross:spent,loaded:paid,refunded:0,itemsById:spent?{6:1}:{},slot:j+1,c:(i+j)%4,level:require('../atlas').level(play+paid),wallet:play+paid-spent,
   play,paid,spent,legacy:0,gift:0,held:0,today:i*3,week:i*11,kills,assists,hunts,items:spent?7:6};
 })}));
 return cursor?{rows:rows.slice(10),cursor:null}:{rows:rows.slice(0,10),cursor:'next'};
};
