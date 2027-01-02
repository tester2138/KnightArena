'use strict';
// Exercise the shipping rig and compare the exact vertex streams at the same time,
// camera pressure, equipped slots, stride and attack phase. No world / account needed.
const assert=require('node:assert/strict'),fs=require('node:fs');
const read=n=>fs.readFileSync(__dirname+'/'+n+'.js','utf8');
const r=read('render'),gallery=read('hunt-gallery');
const parts=[read('atlas'),read('arena'),read('hunt-items'),r.slice(r.indexOf('const palette'),r.indexOf('let texture=')),
 r.slice(r.indexOf('const quad='),r.indexOf('function arena()')),read('motion'),read('actors'),read('model'),
 read('relics'),read('arts'),read('hunt-art'),read('hunt-armor'),gallery.slice(gallery.indexOf('function guideMannequin('))];
new Function('assert','rigs',parts.join('\n;\n')+`
let time=1,eye=[0,1.2,3],me,attacks={},idx=0,pressure=0,wingsVisible=true,geometry=new Float32Array(2000000);
const forgeOpen=()=>false,inTown=()=>true,halo=()=>{},ring=()=>{};
initActors(rigs);
let body;
const gl={},submitHuman=(data,indices,surface)=>{
 assert(data.length&&indices.length&&surface.length);
 body=Buffer.concat([data,indices,surface].map(v=>Buffer.from(v.buffer,v.byteOffset,v.byteLength)))
};
let comparisons=0,peak=0;
function generate(p,preview,phase){
 body=null;idx=0;time=1+phase*.13;
 me=preview?null:p;
 poses.set(p.id,{x:0,z:0,t:time,stride:1.22,run:phase===1?1:0,yaw:0,recoil:0});
 p.run=phase===1;
 if(phase===2)attacks[p.id]={k:p.c===0?1:0,yaw:0,t:time-.17};else delete attacks[p.id];
 knight(p,0,preview,preview);
 assert(body);
 assert(idx>0&&idx%30===0&&idx<=geometry.length);
 peak=Math.max(peak,idx/10);
 return Buffer.from(geometry.buffer,0,idx*4)
}
function compare(e,c,paired=false){
 const p=guideMannequin(e,c,paired);
 assert.equal(p.c,c);
 const worn={id:0,x:0,z:0,yaw:0,c,gear:[0,1,2,3,4,5],huntSkin:''};
 if(e.store)worn.gear[e.store.slot]=e.store.id;
 else worn.huntSkin=paired?(e.pair?e.pair+e.code:e.code+HuntItems.outfits.get(e.source).code):e.code;
 assert.deepEqual(p.gear,worn.gear);assert.equal(p.huntSkin,worn.huntSkin);
 let last;
 for(let phase=0;phase<3;phase++){
  const mesh=Buffer.from(generate(p,true,phase));
  const previewBody=body;
  if(paired){
   assert(idx/10<55000,e.code+' exceeds paired gear vertex budget');
   let embroidery=0;
   for(let j=9;j<idx;j+=10)if(geometry[j]===-34-c)embroidery++;
   assert(embroidery>=108,e.code+' missing woven panels');
  }
  for(let i=0;i<idx;i++)if(!Number.isFinite(geometry[i]))assert.fail(e.code+' invalid vertex '+i);
  // Test the game lens in a tall panel, including the reverse view of wings.
  const a=(e.store?[2,3].includes(e.store.slot):e.slot===1)?Math.PI+.22:c===2?-.67:.29;
  const eye=[3.04*Math.sin(a),1.21,3.04*Math.cos(a)],fw=[-Math.sin(a),0,-Math.cos(a)],rt=[Math.cos(a),0,-Math.sin(a)];
  const scale=guideLens(geometry,idx,eye,fw,rt,[0,1,0],306,280,300);
  assert(scale>0&&scale<=1);
  for(let j=0;j<idx;j+=10){
   const x=geometry[j]-eye[0],y=geometry[j+1]-eye[1],z=geometry[j+2]-eye[2];
   const depth=fw[0]*x+fw[2]*z;
   if(depth<=.01||Math.abs(rt[0]*x+rt[2]*z)*306*scale>140*depth||Math.abs(y)*306*scale>150*depth)
    assert.fail('Clipped '+e.code+' class '+c+' phase '+phase)
  }
  if(last)assert(!last.equals(mesh),e.code+' static pose');
  last=mesh;
  assert(mesh.equals(generate(worn,false,phase)),e.code+' class '+c+' phase '+phase);
  assert(previewBody.equals(body),e.code+" body mismatch class "+c);
  comparisons++
 }
}
for(let c=0;c<4;c++){
 const local=HuntItems.all.filter(e=>e.c===c||e.c===-1);
 const store=Atlas.catalog.filter(e=>e.enabled&&(e.tier||e.slot<2));
 for(const e of local){
  if(e.slot<0){assert.equal(guideMannequin(e,c),null);continue}
  compare(e,c);
  if(e.slot===3)compare(e,c,true)
 }
 for(const storeItem of store)compare({store:storeItem,c:storeItem.slot<2?c:-1,code:'K'+storeItem.id,id:storeItem.id},c);
 console.log(classes[c][0],local.length+store.length,'entries checked including',local.filter(e=>e.slot<0).length,'non-wearable seals')
}
assert.equal(comparisons,4*98*3);
console.log(comparisons,'preview vs equipped streams match. Peak vertices',peak);
`)(assert,require('./assets/actors/rigs.json'));
