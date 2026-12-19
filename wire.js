// The order is shared by server and browser. Quantize positions to centimetres.
const wireKeys='id x z yaw hp run dead shield slow root frozen resist peace hit lock cd score kills deaths name c kind np gear owned skin chain chainLeft primed streak threat threatTime venom blow force team maxHP wonRound guardian air guild ink fame enchant'.split(' ');
function wireRows(w){
 return w.players.map(p=>wireKeys.map((k,i)=>{
  const v=p[k];
  if(i===1||i===2)return Math.round(v*100);
  if(k==='yaw')return Math.round(v*1000);
  if(k==='cd')return v.map(t=>Math.ceil(t*100));
  if(typeof v==='number'&&!Number.isInteger(v))return Math.round(v*1000)/1000;
  if(k==='gear'||k==='owned')return v.slice();
  if(k==='venom'&&v)return {...v};
  return v
 }));
}
function wireString(data){
 return JSON.stringify(data,(_,v)=>typeof v==='number'&&!Number.isInteger(v)?Math.round(v*1000)/1000:v)
}
function stateFrame(w,seq){
 return wireString([w.seq,Math.round(w.time*1000),wireRows(w),w.events.filter(e=>e.n>seq),w.mode,w.war,w.trial,w.contest])
}
function unpackFrame(packet){
 if(!Array.isArray(packet))return packet;
 const [seq,ms,rows,events,mode,war,trial,contest]=packet;
 const players=rows.map(row=>{
  const p={};wireKeys.forEach((k,i)=>p[k]=row[i]);
  p.x/=100;p.z/=100;p.yaw/=1000;p.cd=p.cd.map(t=>t/100);
  return p
 });
 return {seq,time:ms/1000,players,events,mode,war,trial,contest}
}
if(typeof module!=='undefined'){module.exports=stateFrame;module.exports.unpack=unpackFrame}

// WebSockets deliver in order. Each connection tracks the last broadcast it actually
// received. After a skipped send, a fresh snapshot replaces the baseline.
function siegeStream(){
 let previous=[],base=0,stamp=-1,full,patch,baselineSeq,latest=0;
 function encode(w,seq,version){
  if(stamp!==w.time){
   stamp=w.time;baselineSeq=latest;latest=w.seq;base++;
   const rows=wireRows(w),changes=[];
   // A roster change starts a new baseline so entity indices are unambiguous.
   let reset=!previous.length||rows.length!==previous.length||base%160===0;
   for(let i=0;!reset&&i<rows.length;i++){
    const a=rows[i],b=previous[i];
    if(a[0]!==b[0]){reset=true;break}
    let mask=0;
    const fields=[];
    for(let k=1;k<a.length;k++){
     if(a[k]===b[k])continue;
     if(Array.isArray(a[k])&&a[k].length===b[k]?.length&&a[k].every((v,j)=>v===b[k][j]))continue;
     mask+=2**(k-1);fields.push(a[k])
    }
    if(mask)changes.push([i,mask,...fields])
   }
   previous=rows;full=null;
   patch=reset?null:wireString([w.seq,Math.round(stamp*1000),changes,w.events.filter(e=>e.n>baselineSeq),base,w.contest])
  }
  if(version===base-1&&seq===baselineSeq&&patch)return patch;
  if(seq!==baselineSeq)return stateFrame(w,seq);
  return full??=wireString([w.seq,Math.round(stamp*1000),previous,w.events.filter(e=>e.n>seq),w.mode,w.war,w.trial,w.contest])
 }
 return {encode,get version(){return base}}
}
function applySiege(packet,prior){
 if(typeof packet[4]!=='number')return unpackFrame(packet);
 const [seq,ms,changes,events]=packet,players=prior.players.slice();
 for(const row of changes){
  const i=row[0],p=players[i]={...players[i]};
  let mask=row[1],j=2;
  for(let k=1;mask;k++,mask=Math.floor(mask/2)){
   if(!(mask%2))continue;
   const v=row[j++],key=wireKeys[k];
   p[key]=k<=2?v/100:k===3?v/1000:key==='cd'?v.map(n=>n/100):v
  }
 }
 return {...prior,seq,time:ms/1000,players,events,contest:packet[5]}
}
if(typeof module!=='undefined')Object.assign(module.exports,{siegeStream,applySiege});
