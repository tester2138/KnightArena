const fs=require('node:fs'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/'+name+'.js','utf8');
const r=read('render');
new Function('assert',[read('wildlands'),read('wardens'),read('frontier'),read('atlas')+'\n;'+read('arena'),r.slice(r.indexOf('const palette'),r.indexOf('let texture=')),r.slice(r.indexOf('const quad='),r.indexOf('function arena()')),r.slice(r.indexOf('function ring('),r.indexOf('const tint=')),read('model'),read('citadel'),read('horizon'),read('mythic')].join('\n;\n')+`
let geometry=new Float32Array(15000000),idx=0,time=1.3,halo=()=>{},prog,uniformFor=()=>{},bakeShadows=()=>{},arenaShadow;
const gl={createBuffer:()=>({}),bindBuffer(){},activeTexture(){},bindTexture(){},uniform1f(){},bufferData(_,v){
 assert(v.length>0&&v.length%30===0&&v.every(Number.isFinite));
 console.log('Valley vertices',v.length/10)
}};
prepareValley();assert(standards.length&&beacons.length);
const w=world('siege').w;
prepareTerritories();
for(const q of w.players.filter(q=>q.beast)){
 for(const d of [16,85]){
  idx=0;q.run=true;q.warning={end:1,span:2};q.hp=1;
  mythic(q,d);
  assert(idx>0&&idx<1500000&&idx%30===0&&geometry.subarray(0,idx).every(Number.isFinite),q.name)
 }
}
console.log("All 10 articulated meshes, two distances and enraged poses valid");
for(const side of [0,1,-1])for(const ratio of [1,.41,0]){
 idx=0;
 for(const q of w.players)if(q.kind===3)q.hp=ratio*q.maxHP;
 warDetails(side);
 assert(idx&&idx%30===0&&idx<geometry.length&&geometry.subarray(0,idx).every(Number.isFinite))
}
console.log('Both sides, preview, damaged and broken gates, flags and braziers passed')
`)(assert)
