// The order is shared by server and browser. Quantize positions to centimetres.
const wireKeys='id x z yaw hp run dead shield slow root frozen resist peace hit lock cd score kills deaths name c kind np gear owned skin chain chainLeft primed streak threat threatTime venom blow force team maxHP wonRound guardian'.split(' ');
function stateFrame(w,seq){
 const rows=w.players.map(p=>wireKeys.map((k,i)=>{
  const v=p[k];
  if(i===1||i===2)return Math.round(v*100);
  if(k==='yaw')return Math.round(v*1000);
  if(k==='cd')return v.map(t=>Math.ceil(t*100));
  if(typeof v==='number'&&!Number.isInteger(v))return Math.round(v*1000)/1000;
  return v
 }));
 return JSON.stringify([w.seq,Math.round(w.time*1000),rows,w.events.filter(e=>e.n>seq),w.mode,w.war,w.trial],(_,v)=>typeof v==='number'&&!Number.isInteger(v)?Math.round(v*1000)/1000:v)
}
function unpackFrame(packet){
 if(!Array.isArray(packet))return packet;
 const [seq,ms,rows,events,mode,war,trial]=packet;
 const players=rows.map(row=>{
  const p={};wireKeys.forEach((k,i)=>p[k]=row[i]);
  p.x/=100;p.z/=100;p.yaw/=1000;p.cd=p.cd.map(t=>t/100);
  return p
 });
 return {seq,time:ms/1000,players,events,mode,war,trial}
}
if(typeof module!=='undefined'){module.exports=stateFrame;module.exports.unpack=unpackFrame}
