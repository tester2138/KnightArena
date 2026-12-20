const assert=require('node:assert/strict'),z=require('node:zlib'),frame=require('./wire'),{world}=require('./arena');
let seed=2307;Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
function meter(){
 const zip=z.createDeflateRaw();let bytes=0,raw=0;
 zip.on('data',d=>bytes+=d.length);
 return {write(s){raw+=Buffer.byteLength(s);zip.write(s);zip.flush(z.constants.Z_SYNC_FLUSH)},
 finish:()=>new Promise(resolve=>{zip.on('end',()=>resolve({raw,bytes}));zip.end()})}
}
async function battle(n,skip){
 const g=world('siege'),stream=frame.siegeStream(),a=meter(),b=meter(),c=meter(),ps=[];
 for(let i=0;i<n;i++){
  const p=g.add('Scout'+i,i%4);p.team=i%2?1:-1;g.spawn(p);ps.push(p)
 }
 let prev,modern,seq=0,v=-1,lag,lv=-1,ls=0,count=0,extra;
 for(let t=1;t<=1800;t++){
  const inputs={};
  for(const p of ps){
   const target=g.w.players.find(q=>!q.dead&&q.team!==p.team&&Math.hypot(p.x-q.x,p.z-q.z)<15);
   inputs[p.id]={x:Math.sin(p.id+t/70)*.15,z:Math.abs(p.z)<7?Math.sin(t/45):-p.team,yaw:p.team===1?Math.PI:0,id:target?.id,k:t%9?null:(t/9)%7}
  }
  if(t===390){ps[0].np=45;g.buy(ps[0],6)}
  if(t===490){extra=g.add('Late',2);extra.team=1;g.spawn(extra)}
  if(t===702)g.w.players=g.w.players.filter(p=>p!==extra);
  g.tick(.025,inputs);
  if(t%3)continue;
  const data=stream.encode(g.w,seq,v),baseline=frame(g.w,seq);
  const compact=stream.encode(g.w,seq,v,true);
  a.write(baseline);b.write(data);c.write(compact);
  modern=frame.applySiege(JSON.parse(compact),modern);
  prev=frame.applySiege(JSON.parse(data),prev);v=stream.version;seq=g.w.seq;
  assert.deepEqual(prev,frame.unpack(JSON.parse(baseline)));assert.deepEqual(modern,prev);
  if((t/3)%skip>=2){
   const wire=stream.encode(g.w,ls,lv,true);
   lag=frame.applySiege(JSON.parse(wire),lag);
   assert.deepEqual(lag,frame.unpack(JSON.parse(frame(g.w,ls))));
   lv=v;ls=seq;count++
  }
 }
 const old=await a.finish(),now=await b.finish(),compact=await c.finish();
 assert(compact.bytes<now.bytes);
 console.log({n,skip,count,old,now,compact,savedVsDeltaPct:Math.round(100*(1-compact.bytes/now.bytes))})
}
(async()=>{for(const pair of [[2,17],[20,9],[100,5]])await battle(...pair)})()
