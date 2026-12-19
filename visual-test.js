// Exercise the CPU mesh generation independently of WebGL and the browser.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/'+name+'.js','utf8');
const render=read('render');
const source=[read('arena'),render.slice(render.indexOf('const palette'),render.indexOf('let texture=')),render.slice(render.indexOf('const quad='),render.indexOf('function arena()')),read('motion'),read('actors'),read('model'),read('impact'),read('cinema'),read('arts'),read('court')].join('\n;\n');
vm.runInNewContext(source+`
let fw=[0,0,-1],rt=[1,0,0],up=[0,1,0],eye=[0,1.6,6],time=0,me,attacks={},geometry=new Float32Array(15000000),idx=0,pressure=.6,wingsVisible=true;
initActors(rigs);const tint=p=>classes[p.c][4],halo=()=>{},ring=()=>{};
let duel=null,wind=false;
let gl={createBuffer:()=>({}),bindBuffer(){}, bufferData(_,data){assert(data.length>0&&data.length%30===0&&data.every(Number.isFinite))}};
const forgeOpen=()=>false,frostActive=()=>wind;
courtGeometry(24,16);courtGeometry(52,32);gl=undefined;
for(wind of [false,true]){
 idx=0;seasons();assert(idx>0&&idx%30===0&&geometry.subarray(0,idx).every(Number.isFinite));
}
const used=new Set();
const population=world().w.players;
for(let actor of population){
 for(let range of [5,28]){
 idx=0;eye=[actor.x,1.6,actor.z+range];actor.run=actor.kind===1;
 knight(actor);used.add(geometry[8]);
 assert(idx>0&&idx%30===0);
 for(let j=0;j<idx;j++)assert(Number.isFinite(geometry[j]));
 }
}
assert.equal(used.size,8);
assert.equal(groundKind(0,0),'stone');
assert.equal(groundKind(0,24),'soil');
assert.equal(groundKind(14,14),'grass');
for(let rig of actors){
 const {data,indices}=portraitMesh(rig);
 assert(data.length>rig.cache.length && data.length/6<65536);
 assert(indices.length>rig.indices.length && indices.every(i=>i<data.length/6));
 assert(data.every(Number.isFinite));assert.equal(rig.portrait.surface.length,data.length/6*4);assert(rig.portrait.surface.every(Number.isFinite))
}
for(let [tx,tz] of [[0,0],[0,24],[14,14]])for(let t of [0,.25,.51,.95,1]){
 idx=0;groundBurst({tx,tz,rad:3,k:6,c:0},t);
 assert(geometry.subarray(0,idx).every(Number.isFinite))
}
eye=[0,1.6,6];
for(let c=0;c<4;c++){
 const g=world();me=g.add("Hero",c);me.peace=0;
 for(let tier=0;tier<6;tier++){
  let gear=slots.map((_,j)=>tier*6+j);
  Object.assign(me,wardrobe({owned:gear,gear}));
  for(let yaw of [0,1.57,3.14,4.71]){
   me.yaw=yaw;poses.delete(me.id);idx=0;knight(me,0,true);
   assert(idx>0&&idx<=geometry.length&&idx%30===0);
   assert(geometry.subarray(0,idx).every(Number.isFinite))
  }
 }
 for(let k=0;k<7;k++){
 let act=attacks[me.id]={k,t:time,yaw:.18};
 for(let f of [0,.06,.12,.22,.35,.56,.82]){
 idx=0;time=act.t+f;me.run=f<.21;me.x+=.18;
 knight(me);drawTrails();
 const e={k,c,show:true,skin:0,tx:1,tz:0,yaw:.18,mine:true,rad:size(me,k),x:0,z:0,n:k,spots:[{x:1,z:0}]};
 e.boost=k===6||k===4;
 gather(e,f,spellHue(e));signature(e,f,spellHue(e));incoming(e,f,tint(me));aftermath(e,f,tint(me));impact(e,1,0,f,tint(me),k===6);
 if(c===3&&k===6)firestorm(1,0,tint(me),f,10,true);
 assert(idx>0&&idx%30===0&&idx<=geometry.length);
 for(let i=0;i<idx;i++)if(!Number.isFinite(geometry[i]))throw Error([c,k,f,i]);
 }
 }
}
`,{assert,atob,rigs:require('./assets/actors/rigs.json'),Number});
console.log('OK: both courts, spring and snow, all 8 human rigs near and far, 4 classes × 7 skills × 7 motion samples, finite vertex data');
