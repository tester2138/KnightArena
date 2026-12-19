// Decode both attribute buffers exactly as the GPU does and compare against
// the non-indexed path used for falling actors. Include changes in batch layout.
const fs=require('node:fs'),assert=require('node:assert/strict');
const render=fs.readFileSync(__dirname+'/render.js','utf8');
new Function('assert','rigs',fs.readFileSync(__dirname+'/actors.js','utf8')+`
const hypot=Math.hypot,geometry=new Float32Array(16e6),attrs=[0,1,2,3];
let idx,gl,bound,faces,offsets=[],uploads=0,streams=[],expanded,offset;
const mock={
 ARRAY_BUFFER:1,ELEMENT_ARRAY_BUFFER:2,createBuffer:()=>({}),
 bindBuffer(t,b){if(t===1)bound=b;else faces=b},
 bufferData(t,data){
  if(t===2)faces.data=data.slice();
  else {bound.data=data.slice();if(bound===surfaceBuffer)uploads++}
 },
 vertexAttribPointer(a,n,type,normal,stride,pos){
  assert.equal(stride,a<2?24:16);
  streams[a]=bound.data;offsets[a]=pos/4
 },
 drawElements(mode,count,type,start){
  for(let j=start/2;j<start/2+count;j++){
   const v=faces.data[j];
   for(let a=0;a<4;a++){
    const k=offsets[a]+v*(a<2?6:4);
    for(let l=0;l<(a===3?1:3);l++)expanded[offset++]=streams[a][k+l]
   }
  }
 }
};
gl=mock;
`+render.slice(render.indexOf('const humanData='))+`
initActors(rigs);
const M=jointTransforms;
let last=0;
const crowd=Array.from({length:22},(_,i)=>[i%8,i%4===0,i===0]);
for(const layout of [crowd,crowd,crowd.slice(0,3),[],crowd.slice().reverse(),crowd]){
 for(let i=0;i<M.length;i++)M[i]=Math.cos(i*.09+last*.47);
 idx=0;gl=undefined;
 for(const [c,far,portrait] of layout)skinActor(actors[c],M,c,far,false,portrait);
 expanded=new Float32Array(idx);offset=0;gl=mock;
 for(const [c,far,portrait] of layout)skinActor(actors[c],M,c,far,false,portrait);
 const before=uploads;
 uploadHumans();drawHumans();
 assert.equal(offset,idx);assert(Buffer.from(expanded.buffer).equals(Buffer.from(geometry.buffer,0,idx*4)));
 if(last===1){assert.equal(before,uploads);assert(batches.length>1)}
 last++;humanFloats=humanCount=batches.length=0;
}
console.log('6 exact vertex streams, 8 rigs, near/far, portraits, multi-batch, reorder, shrink, empty and restore passed')
`)(assert,require('./assets/actors/rigs.json'))
