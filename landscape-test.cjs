'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const slice=(file,start,end)=>{
 const s=fs.readFileSync(file+'.js','utf8'),i=s.indexOf(start),j=s.indexOf(end,i+1);
 assert(i>=0&&j>i);return s.slice(i,j)
};
const bounds=slice('court','function waterBounds','function makeMirror');
const light=slice('grove','function landscapeLight','let arenaShadow');
const town=fs.readFileSync('town.js','utf8');
new Function('assert','Wilds',town+'\n;'+bounds+'\n;'+light+`
const {hypot,min,max}=Math,W=1280,H=720,F=770,worldLand=Wilds,up=[0,1,0];
let qualityScale=1,eye=[0,3,15],fw=[0,0,-1],rt=[1,0,0];
const water=(city=false)=>waterBounds(city,768,448);
function valid(rect){
 assert(rect);
 const [x,y,w,h,f]=rect;
 assert([x,y,w,h].every(Number.isInteger)&&x>=0&&y>=0&&w>0&&h>0&&x+w<=768&&y+h<=448);
 assert(f>0&&f<=1);
}
valid(water());
qualityScale=.8;assert.equal(water(),null);
qualityScale=1;eye[1]=.01;assert.equal(water(),null);
eye=[0,3,15];assert.equal(water(true),null);
eye=[0,3,145];assert.equal(water(),null);
eye=[0,3,60];assert(water()[4]<1);
for(const [x,z,a,b] of Wilds.lakes){
 eye=[x,3,z+b+8];valid(water())
}
for(const x of Wilds.bridges){eye=[x,3,18];valid(water())}
for(const [x,z,a,b] of townPlan.pools){
 eye=[x,3,z+b+5];valid(water(true))
}
// A pair of disconnected canals strictly outside opposite edges of the view.
eye=[0,3,48];assert.equal(water(true),null);
const texture={},noisePixels=Uint8Array.from({length:65536},(_,i)=>i%256);
let page;
const gl={activeTexture(){},bindTexture(){},generateMipmap(){},texImage2D(...args){page=args.at(-1)}};
landscapeLight();
assert.equal(page.length,256*256*4);
for(let k=0;k<noisePixels.length;k++)assert.equal(page[k*4],noisePixels[k]);
for(const ch of [1,2,3])assert(page.some((v,k)=>k%4===ch&&v>128));
const prior=page;landscapeLight();assert.deepEqual(page,prior);
console.log('Lake, river and canal reflection bounds, quality gate and baked light channels OK')
`)(assert,require('./wildlands'));

// Verify both halves of the terrain triangles (including the shared diagonal),
// the gradient cap, shorelines and all the existing combat footprints.
{
 const {terrain,woods,rise,bridges,beasts,lakes,outposts,overlooks}=require('./wildlands');
 const {stride:n,edge,pitch}=terrain,g=terrain.relief();
 assert.equal(g,terrain.relief());assert.equal(n*n,g.length);
 let peak=0,raised=0;
 for(let i=0;i<n-1;i++)for(let j=0;j<n-1;j++){
  const k=i+n*j,x=i*pitch-edge,z=j*pitch-edge;
  const A=g[k],B=g[k+1],C=g[k+n],D=g[k+n+1];
  assert(A>=0&&Math.max(Math.abs(A-B),Math.abs(A-C))<=.720001);
  assert(Math.abs(rise(x+.5,z+1.5)-(.25*A+.5*C+.25*D))<1e-6);
  assert(Math.abs(rise(x+1.5,z+.5)-(.25*A+.5*B+.25*D))<1e-6);
  assert(Math.abs(rise(x+1,z+1)-.5*(A+D))<1e-6);
  if(A>1)raised++;
  peak=Math.max(peak,A)
 }
 assert(peak>7&&raised>6500);
 for(const x of bridges)for(let z=-22;z<=22;z++)for(const offset of [-7,0,7])assert.equal(rise(x+offset,z),0);
 for(const [x,z,a,b] of lakes)for(let i=0;i<360;i++)assert.equal(rise(x+(a+1)*Math.cos(i),z+(b+1)*Math.sin(i)),0);
 for(const {x,z} of beasts)for(let i=0;i<72;i++)assert.equal(rise(x+19*Math.cos(i),z+19*Math.sin(i)),0);
 for(const {x,z} of outposts)assert.equal(rise(x,z),0);
 for(const {x,z} of overlooks)assert.equal(rise(x,z),3.2);
 for(const team of [1,-1])for(let x=113;x<=179;x++)for(let z=148;z<=194;z++)assert.equal(rise(x*team,z*team),0);
 for(const [x,z] of woods)assert(Number.isFinite(rise(x,z)));
 console.log('Relief, thresholds and all sanctuary floors OK', {peak,raised})
}
