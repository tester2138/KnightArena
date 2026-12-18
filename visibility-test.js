// Verify indexed and cached visibility using the original uploaded vertices.
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/'+name+'.js','utf8');
const r=read('render');
new Function('assert',[read('arena'),r.slice(r.indexOf('const palette'),r.indexOf('let texture=')),r.slice(r.indexOf('const quad='),r.indexOf('const attrs=')),read('model'),read('cinema'),read('court'),read('grove')].join('\n;\n')+`
let geometry=new Float32Array(15000000),idx=0,staticBuffer={},staticCount;
let fw,rt,up,eye,W,H=720,F=H*1.02,buffer,indices,uploads=0;
const faceBuffer={},gl={
 getExtension:name=>name==='OES_element_index_uint',createBuffer:()=>({}),
 bindBuffer(_,b){buffer=b},bufferData(_,a){if(a instanceof Uint32Array){buffer.data=a.slice();uploads++}},
 drawElements(_,n){indices=buffer.data;assert.equal(n,indices.length)}
};
for(let i=0;i<65536;i++)rand();
arena();
const render=meadowDraw(sceneryEnd,staticCount);
assert(render);
let tested=0,submitted=0,samples=0,hidden=0,passes=0;
function verify(){
 indices=[];render();passes++;assert.equal(buffer,faceBuffer);
 let k=0;
 for(let base=sceneryEnd;base<staticCount;base+=12){
  tested++;
  if(indices[k]===base){
   for(let i=0;i<12;i++)assert.equal(indices[k++],base+i);
   submitted++;continue
  }
  // Every excluded tuft must lie entirely past a single clip plane.
  // Allow full wind in either direction, both reflections and max sink.
  let planes=15;
  for(let j=base*10;j<(base+12)*10;j+=10){
   for(const sign of [-1,1]){
    const x=geometry[j]-eye[0],y=sign*geometry[j+1]-eye[1],z=geometry[j+2]-eye[2];
    const d=x*fw[0]+y*fw[1]+z*fw[2],u=2*F/W*(x*rt[0]+z*rt[2]),v=2*F/H*(x*up[0]+y*up[1]+z*up[2]);
    const mx=.065*(Math.abs(fw[0])+2*F/W*Math.abs(rt[0])),my=.065*(Math.abs(fw[0])+2*F/H*Math.abs(up[0]));
    if(d+u>=-mx)planes&=14;if(d-u>=-mx)planes&=13;
    if(d+v>=-my)planes&=11;if(d-v>=-my-.56*2*F/H)planes&=7
   }
  }
  if(!planes)throw Error('Visible tuft rejected at '+base)
 }
 assert.equal(indices.length,k)
}
for(let i=0;i<48;i++){
 const yaw=i*2.39,pitch=-.14+(i%12)*.115;
 fw=[sin(yaw)*cos(pitch),-sin(pitch),cos(yaw)*cos(pitch)];rt=[-cos(yaw),0,sin(yaw)];up=cross(rt,fw);
 W=[700,1280,1600,2000][i%4];eye=[44*sin(i*.71),.9+i*.16,18*cos(i*.67)];
 verify();const before=uploads;
 eye[0]+=.1;verify();assert.equal(uploads,before);
 eye=[19*sin(i*.58),1+i*.06,14*cos(i*.69)];
 const rect=polishBounds(768,448);if(!rect)hidden++;
 for(let j=0;j<128;j++)for(let l=0;l<=20;l++){
  const x=sin(j*TAU/128)*9.68*l/20-eye[0],y=-eye[1],z=cos(j*TAU/128)*9.68*l/20-eye[2];
  const d=x*fw[0]+y*fw[1]+z*fw[2];
  if(d<.0849)continue;
  const u=.5+F/W*(x*rt[0]+z*rt[2])/d,v=.5+F/H*(x*up[0]+y*up[1]+z*up[2])/d;
  if(u<0||u>1||v<0||v>1)continue;
  samples++;assert(rect);
  for(let a of [-.014,.014]){
   const px=max(0,min(767,(u+a)*768)),py=max(0,min(447,(v+a)*448));
   assert(px>=rect[0]&&px<rect[0]+rect[2]&&py>=rect[1]&&py<rect[1]+rect[3])
  }
 }
}
assert(samples>0&&hidden>0&&submitted<tested&&submitted>0);
gl.getExtension=()=>null;assert.equal(meadowDraw(sceneryEnd,staticCount),null);
console.log({passes,uploads,tested,submitted,samples,hidden})
`)(assert)
