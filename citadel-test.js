const fs=require('node:fs'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/'+name+'.js','utf8');
const r=read('render');
new Function('assert',[read('wildlands'),read('wardens'),read('frontier'),read('atlas')+'\n;'+read('arena'),r.slice(r.indexOf('const palette'),r.indexOf('let texture=')),r.slice(r.indexOf('const quad='),r.indexOf('function arena()')),r.slice(r.indexOf('function ring('),r.indexOf('const tint=')),read('model'),read('scenery'),read('citadel'),read('horizon'),read('mythic'),read('impact').slice(read('impact').indexOf('function energyStrip'),read('impact').indexOf('function resonance')),read('arts').split('function gather')[0]].join('\n;\n')+`
let geometry=new Float32Array(15000000),idx=0,time=1.3,halo=()=>{},prog,uniformFor=()=>{},arenaShadow;
let baked=0;
const draw=(buffer,n)=>{assert(buffer&&n>0&&n%3===0);baked++};
const bakeShadows=(buffer,start,end,extra)=>{assert(end>start);extra()};
const faceBuffer={},bindGeometry=()=>{};
const gl={drawElements(_,count){assert.equal(count,204*204*6)},createBuffer:()=>({}),bindBuffer(){},activeTexture(){},bindTexture(){},uniform1f(){},bufferData(_,v){
 assert(v.length>0&&v.every(Number.isFinite));
 if(v instanceof Uint16Array){assert(v.every(i=>i<205*205));return}
 if(v.length===205*205*10){
  for(let k=0;k<v.length;k+=10)assert(Math.abs(Wilds.rise(v[k],v[k+2])-v[k+1])<.00001);
  return
 }
 assert.equal(v.length%30,0);
 if(v.length>1000000)console.log('Valley vertices',v.length/10)
}};
const w=world('siege').w;
prepareTerritories();
prepareValley();assert(standards.length&&beacons.length);
assert(baked>1&&realmDraw.cacheSize()===36);
const passes=baked;prepareValley();assert.equal(baked,passes);
for(const t of [-1,1]){
 const ray=(x,z,dx,dz)=>cameraClearance(t*x,t*z,t*dx,t*dz,9,1.65,.21,t);
 assert(ray(174,161,1,0)<.5);
 assert.equal(ray(146,149,0,1),9);
 assert(ray(146,172,0,1)<4);
 assert(ray(0,0,1,0)<7);
 assert.equal(Wilds.rise(80*t,47*t),3.2);
 assert.equal(Wilds.rise(95*t,47*t),0);
 for(let u=80;u<95;u+=.1)assert(Math.abs(Wilds.rise(t*u,t*47)-Wilds.rise(t*(u+.1),t*47))<.045);
}
for(const [x,z] of Wilds.woods)assert(cameraClearance(x-4,z,1,0,8,1.6,0,1)<4);
for(const p of Wilds.grounds())for(const q of [...Wilds.grounds(),...Wilds.beasts])
 if(p!==q)assert(Math.hypot(p.x-q.x,p.z-q.z)>34);

for(const [x,z] of [[146,152],[0,0],[200,200],[-200,200],[-200,-200],[200,-200],[-146,-152]]){
 const prior=geometry;idx=123;
 for(let i=0;i<26;i++)realmDraw.stream(x,z);
 assert.equal(realmDraw.cacheSize(),36);assert.equal(geometry,prior);assert.equal(idx,123)
}
for(const b of Wilds.trails)for(const d of [12,83]){
 const q={id:600+b.id,kind:5,beast:b.id,hp:60,maxHP:b.hp,run:true,x:160,z:640,yaw:1.8,warning:{kind:3,span:1.15,end:1}};
 idx=0;mythic(q,d);
 assert(idx>0&&idx%30===0&&idx<1500000&&geometry.subarray(0,idx).every(Number.isFinite),b.name)
}
console.log('36-cell terrain cache, forts, center, four edges and 3 hunt meshes OK');
for(const q of w.players.filter(q=>q.beast)){
 for(const d of [16,85]){
  idx=0;q.run=true;q.warning={end:1,span:2};q.hp=1;
  mythic(q,d);
  assert(idx>0&&idx<1500000&&idx%30===0&&geometry.subarray(0,idx).every(Number.isFinite),q.name)
 }
}
for(const q of w.players)if(q.beast)q.warning=null;
console.log("All 10 articulated meshes, two distances and enraged poses valid");
const sub=(a,b)=>plus(a,b,-1),rt=[1,0,0],up=[0,1,0],tone=()=>{},uid=788;
const me={id:uid,team:1,kind:0};
let peak=0,cases=0;
for(const q of w.players.filter(q=>q.beast)){
 me.x=q.x+4;me.z=q.z+15;
 w.players.push(me);
 q.hp=q.maxHP*.21;
 for(let i=0;i<=8;i++){
  const a=Wilds.pattern(q,me,i,[me,{...me,id:789}],i===8);
  q.warning={...a,end:w.time+a.span*.18};
  const frame=()=>{
   idx=0;mythic(q,16);omenArt();
   assert(idx>0&&idx%30===0&&idx<1500000&&geometry.subarray(0,idx).every(Number.isFinite),q.name+' · '+a.kind);
   peak=Math.max(peak,idx/10);
   assert(beastSockets.get(q.id).length>0)
  };
  frame();q.warning=null;
  quake({...a,from:q.id,hits:[]});
  time+=.18;frame();time+=1;frame();cases++
 }
 q.dead=50+16*q.beast-.93;
 idx=0;mythic(q,16);omenArt();
 assert(geometry.subarray(0,idx).every(Number.isFinite));
 q.dead=0;w.players.pop()
}
console.log('Animated casts, impacts, recovery and deaths OK ·',cases,'casts · peak vertices',peak);
for(const side of [0,1,-1])for(const ratio of [1,.41,0]){
 idx=0;
 for(const q of w.players)if(q.kind===3)q.hp=ratio*q.maxHP;
 warDetails(side);
 assert(idx&&idx%30===0&&idx<geometry.length&&geometry.subarray(0,idx).every(Number.isFinite))
}
console.log('Both sides, preview, damaged and broken gates, flags and braziers passed')
`)(assert)
