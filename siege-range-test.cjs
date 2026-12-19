// Check the actual valley triangles against the four clip planes including wind and grass sink.
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/'+name+'.js','utf8');
const r=read('render');
new Function('assert',[read('frontier'),read('arena'),r.slice(r.indexOf('const palette'),r.indexOf('let texture=')),r.slice(r.indexOf('const quad='),r.indexOf('function arena()')),read('model'),read('citadel')].join('\n;\n')+`
let geometry=new Float32Array(15000000),idx=0,time=1,prog,uniformFor=()=>{},bakeShadows=()=>{},arenaShadow;
let fw,up,rt,eye,W,H=720,F=H*1.02,count,cursor,batched=false,submissions=0;
const bindGeometry=()=>{},multi={multiDrawArraysWEBGL(m,s,a,n,b,k){
 for(let i=0;i<k;i++)gl.drawArrays(m,s[i+a],n[i+b])
}},gl={createBuffer:()=>({}),bindBuffer(){},activeTexture(){},bindTexture(){},uniform1f(){},
 getExtension:name=>batched&&name==='WEBGL_multi_draw'?multi:null,
 bufferData(_,v){count=v.length/10},drawArrays(_,start,n){
 assert(start>=cursor&&n%3===0&&start+n<=count);
 skip(start);cursor=start+n;submissions+=n
}};
function skip(end){
 const planes=[1,-1,2,-2].map(k=>{
  const axis=Math.abs(k)===1?rt:up,m=Math.sign(k)*2*F/(axis===rt?W:H);
  return fw.map((v,i)=>v+m*axis[i])
 });
 for(let j=cursor;j<end;j+=3){
  let mask=15;
  for(let k=j*10;k<j*10+30;k+=10){
   const x=geometry[k]-eye[0],y=geometry[k+1]-eye[1],z=geometry[k+2]-eye[2];
   assert.notEqual(geometry[k+9],-5);
   for(let i=0;i<4;i++){
    const p=planes[i],margin=.1*Math.abs(p[0])+(i===3?2*F/H*.56:0);
    if(p[0]*x+p[1]*y+p[2]*z+margin>=0)mask&=~(1<<i)
   }
  }
  assert(mask,'Potentially visible triangle lost at '+j)
 }
}
const totals=[];
for(batched of [false,true]){
 drawValley=null;standards.length=beacons.length=mills.length=0;
 prepareValley();submissions=0;
 for(let i=0;i<24;i++){
  const a=i*1.5,p=.05+i*.046;
  fw=[sin(a)*cos(p),-sin(p),cos(a)*cos(p)];rt=[-cos(a),0,sin(a)];up=cross(rt,fw);
  eye=[68*sin(a),4+sin(i),134*cos(i*.51)];
  for(W of [1280,1280,1872]){cursor=0;drawValley();skip(count)}
 }
 totals.push(submissions)
}
assert.equal(totals[0],totals[1]);console.log('144 valley views passed',totals)
`)(assert)
