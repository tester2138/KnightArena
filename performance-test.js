// Deterministic CPU benchmark. Hash the expanded draw stream, independent of vertex numbering.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const dir=process.argv[2]||__dirname;
const read=f=>fs.readFileSync(path.join(dir,f+'.js'),'utf8');
const render=read('render');
const code=[read('arena'),render.slice(render.indexOf('const palette'),render.indexOf('let texture=')),render.slice(render.indexOf('const quad='),render.indexOf('function arena()')),read('motion'),read('actors'),read('model'),read('impact'),read('cinema'),read('arts'),read('court')].join('\n;\n');
const bench=new Function('rigs','hash','Math',code+`
let fw=[0,0,-1],rt=[1,0,0],up=[0,1,0],eye=[0,1.6,6],time=0,me,attacks={},geometry=new Float32Array(15000000),idx=0,pressure=.6,wingsVisible=true;
initActors(rigs);const tint=p=>classes[p.c][4],halo=()=>{},ring=()=>{};
let duel=null,wind=false,gl,bytes=0;
const forgeOpen=()=>false,frostActive=()=>wind;
let upload=new Float32Array(2400000),elements=new Uint16Array(1060000),at,ix;
function submitHuman(data,indices){
 upload.set(data,at);at+=data.length;
 for(let j=0;j<indices.length;j++)elements[ix++]=indices[j];
}
const g=world();me=g.add('Hero',0);me.peace=0;
const crowd=[me,...g.w.players.filter(p=>p.kind===1)];
for(const [i,p] of crowd.entries()){
 p.x=i%4*2;p.z=-i*1.52;p.run=1;p.yaw=i*.3;
 Object.assign(p,wardrobe({owned:slots.map((_,j)=>i%6*6+j),gear:slots.map((_,j)=>i%6*6+j)}));
}
function scene(frame,verify){
 time=frame/60;idx=at=ix=0;
 me.c=frame%4;
 for(let i=0;i<crowd.length;i++){
  const p=crowd[i];p.x=i%4*2+Math.sin(time*2+i)*.67;
  attacks[p.id]={k:(frame+i)%7,t:time-.08*(i%7),yaw:p.yaw};
  knight(p);
 }
 drawTrails();wind=frame%2===1;seasons();
 if(verify){
  const e={k:frame%7,c:me.c,show:true,skin:0,tx:1,tz:0,yaw:.18,mine:true,rad:size(me,frame%7),x:0,z:0,n:frame,spots:[{x:1,z:0}]};
  const f=[.07,.29,.63][Math.floor(frame/28)];
  gather(e,f,spellHue(e));signature(e,f,spellHue(e));incoming(e,f,tint(me));aftermath(e,f,tint(me));impact(e,1,0,f,tint(me),e.k===6);
  if(idx>geometry.length)throw Error('overflow');
  hash(geometry.subarray(0,idx))
 }
 return at*4+ix*2+idx*4
}
for(let i=0;i<84;i++)scene(i,true);
gl={};
for(let i=0;i<40;i++)scene(i,false);
let times=[];
for(let i=0;i<160;i++){
 const t=performance.now();bytes+=scene(i,false);times.push(performance.now()-t)
}
times.sort((a,b)=>a-b);
return {medianMs:times[80],p95Ms:times[151],bytesPerFrame:bytes/times.length};
`);
let seed=71,math=Object.create(Math);math.random=()=>((seed=seed*16807%2147483647)/2147483647);
const digest=crypto.createHash('sha256');
const stats=bench(require('./assets/actors/rigs.json'),data=>digest.update(data),math);
const hash=digest.digest('hex');
console.log({hash,...stats});
