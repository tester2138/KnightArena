const assert=require('node:assert/strict'),fs=require('node:fs');
const read=name=>fs.readFileSync(name+'.js','utf8'),r=read('render');
new Function('assert',[read('town'),read('arena'),r.slice(r.indexOf('const palette'),r.indexOf('let texture=')),r.slice(r.indexOf('const quad='),r.indexOf('function arena()')),r.slice(r.indexOf('function ring('),r.indexOf('const tint=')),read('model'),read('citadel'),read('town-view'),read('arts'),"const kaLocale='tr'",read('herald')].join('\n;\n')+`
const sub=(a,b)=>plus(a,b,-1);
const me={x:0,z:6,guild:'Test',ink:1},w={players:[me]},touring=false,jumpY=()=>0;
charter={king:{ink:0},heroes:[{},{},{}],offers:[{ore:0},{ore:1},{ore:2}]};
assert.equal(season32(13),1);assert.equal(season32(14),2);
let geometry=new Float32Array(15000000),idx=0,time=1.3,halo=()=>{},baked=0;
const bakeShadows=(buffer,a,b)=>{assert(b>a&&a>0);baked++};
const prog={},uniformFor=()=>0;
const gl={uniform1f(){},createBuffer:()=>({}),bindBuffer(){},bufferData(_,v){
 assert(v.length>0&&v.length%30===0&&v.every(Number.isFinite));
 console.log('Town vertices',v.length/10)
}};
prepareTown();prepareTown();assert.equal(baked,1);
for(time=0;time<10;time+=.23){
 idx=0;townMotion();monuments32();
 assert(idx&&idx%30===0&&idx<geometry.length&&geometry.subarray(0,idx).every(Number.isFinite))
}
`)(assert)
