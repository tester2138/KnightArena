// CPU-side visibility oracle. Compare expanded indexed draws and all triangles
// capable of reaching the camera or the sun map, independently of frame timing.
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/'+name+'.js','utf8');
const r=read('render');
new Function('assert',[read('frontier'),read('arena'),r.slice(r.indexOf('const palette'),r.indexOf('let texture=')),r.slice(r.indexOf('const quad='),r.indexOf('function arena()')),read('model'),read('citadel')].join('\n;\n')+`
let geometry=new Float32Array(15000000),idx=0,time=0,prog,uniformFor=()=>{},bakeShadows=()=>{},arenaShadow;
let eye,fw,rt,up,me,W,H=647,F=H*1.02,movingSun,shadowCount;
const halo=()=>{},forgeOpen=()=>false,dynamic={},faceBuffer={},hasStencil=true;
let bound,bytes=0,out,enabled=false,grassFirst;
const gl={createBuffer:()=>({}),deleteBuffer(){},bindBuffer(_,b){bound=b},activeTexture(){},bindTexture(){},uniform1f(){},
 getExtension:name=>enabled&&name==='OES_element_index_uint',
 bufferData(_,v){if(typeof v==='number')bound.data=new Uint32Array(v/4);else{bound.data=v.slice();bytes+=v.byteLength}},
 bufferSubData(_,offset,v){bound.data.set(v,offset/4);bytes+=v.byteLength},
 drawElements(_,n){out=bound.data.subarray(0,n)}
};
const build=wilds;wilds=()=>grassFirst=build();prepareValley();enabled=true;
const staticCopy=bound.data,total=staticCopy.length/10;
const direct=meadowDraw(grassFirst,total,111);
assert(direct);
const w=world('siege').w;
let full=0,partial=0;
let pos=0;const submitted=new Float32Array(1200000);
function draw(buffer,n,offset=0){
 const src=buffer===dynamic?geometry:buffer.data;
 submitted.set(src.subarray(offset*10,(offset+n)*10),pos);pos+=n*10
}
const a=new Float32Array(1200000),b=new Float32Array(a.length);
function keep(src,count,dst,planes){
 let written=0;
 next:for(let j=0;j<count;j+=30){
  for(const [x,y,z,c] of planes){
   if(x*src[j]+y*src[j+1]+z*src[j+2]+c<0&&
      x*src[j+10]+y*src[j+11]+z*src[j+12]+c<0&&
      x*src[j+20]+y*src[j+21]+z*src[j+22]+c<0)continue next
  }
  for(let k=0;k<30;k++)dst[written++]=src[j+k]
 }
 return Buffer.from(dst.buffer,0,written*4)
}
for(let i=0;i<144;i++){
 const yaw=i*.371,pitch=.05+i%7*.18,t=[1,-1,0][i%3];
 time=i*.32;
 fw=[sin(yaw)*cos(pitch),-sin(pitch),cos(yaw)*cos(pitch)];rt=[-cos(yaw),0,sin(yaw)];up=cross(rt,fw);
 eye=[69*sin(i*.28),1+i%11,133*cos(i*.17)];W=[1282,1780,960][i%3];
 me=t?{x:eye[0]+fw[0]*5,z:eye[2]+fw[2]*5}:null;
 const camera=[rt,rt,up,up].map((axis,j)=>{
  const p=fw.map((v,k)=>v+axis[k]*(j%2?-2:2)*F/(j<2?W:H));return [...p,-dot(p,eye)]
 });
 // Recompute individual tuft eligibility with original wind and sink padding.
 let cursor=0;out=[];bytes=0;direct();partial+=bytes;
 for(let v=grassFirst;v<total;v+=12){
  const u=v*10,x=Math.fround((geometry[u]+geometry[u+10])*.5),z=Math.fround((geometry[u+2]+geometry[u+12])*.5);
  if(camera.some(([l,h,r,c],j)=>l*x+r*z+c+Math.abs(l)+Math.abs(h)+Math.abs(r)+(j===3?.56*2*F/H:0)<-1))continue;
  for(let k=0;k<12;k++)if(out[cursor++]!==v+k)throw Error('Grass order '+i+' / '+v)
 }
 assert.equal(cursor,out.length);full+=out.length*4;
 bytes=0;direct();assert.equal(bytes,0);
 for(const q of w.players)if(q.kind===3)q.hp=q.maxHP*[1,.26,0][Math.floor(i/3)%3];
 const half=me?9:2.325,snap=v=>Math.round(v*768/half)*half/768;
 const X=snap(me?me.x+.78:1),Z=snap(me?me.z+.55:.7);
 const sun=[[1,.88,0,half-X],[-1,-.88,0,half+X],[0,.64,1,half-Z],[0,-.64,-1,half+Z]];
 // Generate unculled details in the scratch portion after the static scene.
 idx=total*10;movingSun=undefined;warDetails(t);
 const original=geometry.slice(total*10,idx);
 idx=0;movingSun=true;warDetails(t);shadowCount=idx;
 for(const pass of [1,2]){
  pos=0;drawCasters(pass);
  const planes=pass===1?camera:sun;
  assert(keep(original,original.length,a,planes).equals(keep(submitted,pos,b,planes)),'Pass '+pass+' at '+i)
 }
 geometry.set(staticCopy)
}
console.log({views:144,full,partial})
`)(assert)
