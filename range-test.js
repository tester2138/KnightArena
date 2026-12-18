// Compare the complete static geometry and verify every culled block against
// the shader's two horizontal clip planes, including the reflected basis.
const fs=require('fs'),crypto=require('crypto'),assert=require('node:assert/strict');
const dir=process.argv[2]||__dirname,read=name=>fs.readFileSync(dir+'/'+name+'.js','utf8');
const r=read('render'),hash=crypto.createHash('sha256');
const make=new Function('assert','hash',[read('arena'),r.slice(r.indexOf('const palette'),r.indexOf('let texture=')),r.slice(r.indexOf('const quad='),r.indexOf('const attrs=')),read('model'),read('cinema'),read('court'),read('grove')].join('\n;\n')+`
let fw,rt,eye,W,F=1020,geometry=new Float32Array(15000000),idx=0,staticBuffer={},staticCount;
let total=0,culled=0,calls=0,cases=0,cursor=0,reflect;
const bindGeometry=()=>{},gl={createBuffer:()=>({}),bindBuffer(){},bufferData(_,vertices){hash.update(vertices)},drawArrays(_,first,n){
 assert(first>=cursor&&n>0&&n%3===0);
 skip(first);cursor=first+n;calls++
}};
function skip(end){
 let left,right;
 for(let j=cursor;j<end;j++){
  const x=geometry[10*j]-eye[0],y=(reflect?-1:1)*geometry[10*j+1]-eye[1],z=geometry[10*j+2]-eye[2];
  const depth=x*fw[0]+y*fw[1]+z*fw[2],clip=2*F/W*(x*rt[0]+z*rt[2]);
  if(j%3===0)left=right=true;
  const limit=depth+.1*(Math.abs(fw[0])+Math.abs(2*F/W*rt[0]));left=left&&-clip>limit;right=right&&clip>limit;if(j%3===2&&!left&&!right)throw Error('visible triangle skipped')
 }
 culled+=end-cursor
}
function check(render,count){
 if(typeof staticRanges==='undefined')return;
 for(let i=0;i<36;i++)for(reflect of [false,true]){
  const a=i*2.4,p=.03+i*.03;
  fw=[sin(a)*cos(p),-sin(p),cos(a)*cos(p)];rt=[-cos(a),0,sin(a)];
  W=[1280,1778,2260][i%3];eye=[45*sin(i*.671),1+i*.17,18*cos(i*.671)];
  cursor=0;render(reflect);skip(count);total+=count;cases++
 }
}
for(let i=0;i<65536;i++)rand();
arena();if(typeof drawArena!=='undefined')check(drawArena,staticCount);
for(const n of [16,32]){
 let count;gl.bufferData=(_,v)=>{hash.update(v);count=v.length/10};
 check(courtGeometry(n===16?24:52,n),count)
}
return {cases,total,culled,calls}
`);
console.log(make(assert,hash),hash.digest('hex'));
