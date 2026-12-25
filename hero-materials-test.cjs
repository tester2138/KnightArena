// Check the shipping builders with a CPU buffer, including the two halves
// of a flexed bow and both grips of every paired weapon.
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/'+name+'.js','utf8');
const r=read('render');
const source=[read('atlas'),read('arena'),r.slice(r.indexOf('const palette'),r.indexOf('let texture=')),
 r.slice(r.indexOf('const quad='),r.indexOf('function arena()')),read('actors'),read('model'),read('relics'),read('arts')];
new Function('assert',source.join('\n;\n')+`
let idx=0,geometry=new Float32Array(1500000),eye=[0,1,3],up=[0,1,0],rt=[1,0,0];
const halo=()=>{};
let count=0;
idx=geometry.length-10;
drawRelic(0,1,1,true,(x,y,z)=>[x,y,z]);
assert.equal(idx,geometry.length-10);
assert(!forgedParts.has(relic(0,1,1,true)));
for(let c=0;c<4;c++)for(let t=1;t<=10;t++)for(const s of c===1?[1,-1]:[1])for(const detail of [false,true]){
 const shape=relic(c,t,s,detail);
 const T=(x,y,z=0)=>[.62+y+.4*z,1.2+x*.97,-.4+z-(c===2?.054*Math.abs(x):0)];
 idx=0;drawRelic(c,t,s,detail,T);
 const data=geometry.slice(0,idx);
 assert(data.length&&data.length%30===0&&data.every(Number.isFinite));
 const cache=forgedParts.get(shape);
 idx=0;drawRelic(c,t,s,detail,T);
 assert.equal(forgedParts.get(shape),cache);
 assert.deepEqual(data,geometry.subarray(0,idx));
 let i=0;
 for(const [a,b,d,e,col] of shape.facets)for(const point of [a,b,d,a,d,e]){
  const expected=T(...point);
  for(let j=0;j<3;j++)assert(Math.abs(data[i+j]-expected[j])<1e-5);
  assert.equal(data[i+8],suitDye(col));assert.equal(data[i+9],-33);i+=10
 }
 count++
}
for(let c=0;c<4;c++)for(let k=0;k<7;k++)for(const charge of [true,false]){
 const e={c,k,mine:true};
 idx=0;skillLight(e,[0,1,0],.31,spellHue(e),charge);
 assert(idx>=60&&idx<=2400&&geometry.subarray(0,idx).every(Number.isFinite));
 assert.equal(geometry[9],34+7*c+k);
 assert.equal(geometry[5]<0,charge);
 idx=0;skillLight(e,[0,0,40],.31,spellHue(e),charge);assert.equal(idx,0)
}
console.log(count,'weapon variants, dye packing, grip transforms, 28 charge and strike pairs, distance culling OK')
`)(assert)
