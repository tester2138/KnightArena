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
