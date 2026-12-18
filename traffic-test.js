const {world}=require('./arena'),frame=require('./wire'),z=require('node:zlib');
for(const n of [20,100]){
 const g=world(),ps=Array.from({length:n},(_,i)=>g.add('Gezgin'+i,i%4));ps.forEach(p=>g.spawn(p));
 let seq=0,bytes=0,count=0;
 const def=z.createDeflateRaw();def.on('data',d=>bytes+=d.length);
 for(let t=1;t<=1200;t++){
  const inputs={};
  for(const [i,p] of ps.entries()){
   const a=t/70+i;
   const q=g.w.players.filter(q=>q!==p&&!q.dead&&!q.peace).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];
   inputs[p.id]={x:Math.sin(a),z:Math.cos(a),yaw:a,id:q?.id,k:t%8===i%8?Math.floor(t/8)%7:null}
  }
  g.tick(.025,inputs);
  if(t%3===0){
   def.write(frame(g.w,seq));def.flush(z.constants.Z_SYNC_FLUSH);seq=g.w.seq;count++
  }
 }
 def.on('end',()=>console.log({n,count,bytes,kBps:bytes/30000,GBhr:bytes*n*120/1e9}));def.end()
}
