// Same confirmed 75 ms positions. Introduce late and bunched deliveries without
// changing the simulation clock or giving the renderer any future coordinates.
const assert=require('node:assert/strict'),fs=require('node:fs');
const read=f=>fs.readFileSync(f+'.js','utf8');
new Function('assert',read('atlas')+'\n;'+read('arena')+'\n;'+read('online')+`
function replay(adapt,hz){
 const row=i=>({mode:adapt?'siege':'city',players:[{id:1,c:3,x:0,z:Math.round(i*6.9*7.5)/100,run:true}],time:i*.075,events:[]});
 let current=row(0),view,last,delay=0,previous=0,zero=0,peak=0,error=0,count=0,index=0;
 for(let t=0;t<15000;t+=1000/hz){
  const now=i=>i*75+[0,1,3,0,0,1,43,0,1,5,1,2,48,1,3,0][i%16];
  while(now(index+1)<=t){
   const arrival=now(++index),prior=current;
   current=row(index);
   delay=siegeJitter(delay,arrival,last,75);last=arrival;
   view=walkingSamples(prior,current,arrival,view&&sampleWalk(view,arrival));
   view.ease=true;view.duration=82+(adapt?Math.round(delay):0);
  }
  if(!view)continue;
  const pos=(sampleWalk(view,t)||current).players[0].z;
  assert(pos>=previous-1e-8&&pos<=current.players[0].z);
  const delta=pos-previous;
  if(delta<.01)zero++;
  peak=Math.max(peak,delta);error+=(delta-6.9/hz)**2;count++;
  previous=pos
 }
 return {zero,peak,rms:Math.sqrt(error/count)}
}
for(const hz of [30,60]){
 const baseline=replay(false,hz),tuned=replay(true,hz);
 console.log(hz,baseline,tuned);
 assert(tuned.peak<baseline.peak&&tuned.rms<baseline.rms&&tuned.zero<=baseline.zero)
}
assert.equal(siegeJitter(21,960,0,75),0);
const p={id:1,c:3,run:true,x:0,z:0},old={players:[p],time:0};
for(const change of [{dead:1},{frozen:1},{root:1},{run:false},{z:5}]){
 const q={...p,z:.5,...change},next={time:.075,events:[],players:[q]};
 assert.equal(walkingSamples(old,next,75),null)
}
`)(assert);
const src=read('render');
new Function('assert',read('atlas')+'\n;'+read('arena')+'\n;'+src.slice(src.indexOf('const palette'),src.indexOf('let texture='))+
 src.slice(src.indexOf('function ring('),src.indexOf('const tint='))+`
let geometry=new Float32Array(50000),idx=0;
for(const n of [18,24,32,40,72,144]){
 idx=0;ring(12,-.1,3.45,'#ffe027',.031,n,.04);
 const actual=geometry.slice(0,idx);idx=0;
 for(let i=0;i<n;i++){
  const a=i*TAU/n,b=(i+1)*TAU/n,P=(t,d)=>[12+sin(t)*d,.031,-.1+cos(t)*d];
  triangle(P(a,3.45),P(a,3.45+.04),P(b,3.45),'#ffe027',1.2);
  triangle(P(b,3.45),P(a,3.45+.04),P(b,3.45+.04),'#ffe027',1.2)
 }
 assert.deepEqual(actual,geometry.slice(0,idx))
}
console.log('Identical ring geometry across six tessellation levels')
`)(assert)
