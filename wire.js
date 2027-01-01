// The order is shared by server and browser. Quantize positions to centimetres.
const wireKeys='id x z yaw hp run dead shield slow root frozen resist peace hit lock cd score kills deaths name c kind level gear seat skin chain chainLeft primed streak threat threatTime venom blow force team maxHP wonRound guardian air appearanceVersion rankVersion tag assists beast warning huntSkin'.split(' ');
function wireRows(w){
 return w.players.map(p=>wireKeys.map((k,i)=>{
  const v=p[k];
  if(i===1||i===2)return Math.round(v*100);
  if(k==='yaw')return Math.round(v*1000);
  if(k==='cd')return v.map(t=>Math.ceil(t*100));
  if(typeof v==='number'&&!Number.isInteger(v))return Math.round(v*1000)/1000;
  if(k==='gear')return v.slice();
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
if(typeof module!=='undefined'){module.exports=stateFrame;module.exports.unpack=unpackFrame;module.exports.publicWorld=w=>({...w,events:[],players:w.players.map(p=>Object.fromEntries(wireKeys.map(k=>[k,p[k]])))})}

// WebSockets deliver in order. Each connection tracks the last broadcast it actually
// received. After a skipped send, a fresh snapshot replaces the baseline.
// Protocol 2 uses integer differences for the three high-frequency transform
// columns. A cooldown mask transmits only timers whose centiseconds changed.
// The regular patch remains available to tabs opened before the upgrade.
function compactSiege(changes,previous){
 return changes.map(row=>{
  const out=row.slice(),before=previous[row[0]];
  let j=2;
  for(let k=1,mask=row[1];mask&&k<=15;k++,mask=Math.floor(mask/2)){
   if(!(mask%2))continue;
   if(k<=3)out[j]-=before[k];
   if(k===15){
    const timers=out[j],old=before[k],diff=[0];
    for(let t=0;t<timers.length;t++)if(timers[t]!==old[t]){
     diff[0]|=1<<t;diff.push(timers[t]-old[t])
    }
    out[j]=diff
   }
   j++
  }
  return out
 })
}
function siegeStream(){
 let previous=[],base=0,stamp=-1,full,patch,baselineSeq,latest=0;
 let delta,compressed,older,contest;
 function encode(w,seq,version,compact=false){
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
   older=previous;previous=rows;full=patch=compressed=null;
   delta=reset?null:[w.seq,Math.round(stamp*1000),changes,w.events.filter(e=>e.n>baselineSeq),base,w.contest];
   const state=wireString(w.contest);
   if(delta)delta.push(state===contest?0:w.contest);
   contest=state
  }
  if(version===base-1&&seq===baselineSeq&&delta){
   if(!compact)return patch??=wireString(delta.slice(0,6));
   return compressed??=wireString([delta[0],delta[1],compactSiege(delta[2],older),delta[3],-base,delta[6]])
  }
  if(seq!==baselineSeq)return stateFrame(w,seq);
  return full??=wireString([w.seq,Math.round(stamp*1000),previous,w.events.filter(e=>e.n>seq),w.mode,w.war,w.trial,w.contest])
 }
 return {encode,get version(){return base}}
}
function applySiege(packet,prior){
 if(typeof packet[4]!=='number')return unpackFrame(packet);
 const [seq,ms,changes,events]=packet,players=prior.players.slice(),compact=packet[4]<0;
 for(const row of changes){
  const i=row[0],p=players[i]={...players[i]};
  let mask=row[1],j=2;
  for(let k=1;mask;k++,mask=Math.floor(mask/2)){
   if(!(mask%2))continue;
   const v=row[j++],key=wireKeys[k];
   if(compact&&k<=3){
    const scale=k===3?1000:100;
    p[key]=(Math.round(p[key]*scale)+v)/scale
   }else if(compact&&key==='cd'){
    const timers=p.cd=p.cd.slice();
    for(let t=0,next=1;t<timers.length;t++)if(v[0]&(1<<t))timers[t]=(Math.round(timers[t]*100)+v[next++])/100
   }else p[key]=k<=2?v/100:k===3?v/1000:key==='cd'?v.map(n=>n/100):v
  }
 }
 return {...prior,seq,time:ms/1000,players,events,contest:compact&&packet[5]===0?prior.contest:packet[5]}
}
if(typeof module!=='undefined')Object.assign(module.exports,{siegeStream,applySiege});
