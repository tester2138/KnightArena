const assert=require('node:assert/strict'),fs=require('node:fs');
const read=name=>fs.readFileSync(name+'.js','utf8'),r=read('render');
new Function('assert',[read('town'),read('atlas')+'\n;'+read('arena'),r.slice(r.indexOf('const palette'),r.indexOf('let texture=')),r.slice(r.indexOf('const quad='),r.indexOf('function arena()')),r.slice(r.indexOf('function ring('),r.indexOf('const tint=')),read('model'),read('scenery'),read('citadel'),read('town-view')].join('\n;\n')+`
let geometry=new Float32Array(15000000),idx=0,time=1.3,halo=()=>{},baked=0;
const bakeShadows=(buffer,a,b)=>{assert(b>a&&a>0);baked++};
const prog={},uniformFor=()=>0;
const gl={uniform1f(){},createBuffer:()=>({}),bindBuffer(){},bufferData(_,v){
 assert(v.length>0&&v.length%30===0&&v.every(Number.isFinite));
 console.log('Town vertices',v.length/10)
}};
prepareTown();prepareTown();assert.equal(baked,1);
for(time=0;time<10;time+=.23){
 idx=0;townMotion();
 assert(idx&&idx%30===0&&idx<geometry.length&&geometry.subarray(0,idx).every(Number.isFinite))
}
`)(assert)
