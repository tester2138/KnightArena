const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=n=>fs.readFileSync(__dirname+'/'+n+'.js','utf8');
const render=read('render');
const code=[read('atlas')+'\n;'+read('arena'),render.slice(render.indexOf('const cross='),render.indexOf('function rod(')),read('motion'),read('actors'),read('model')].join('\n;\n');
vm.runInNewContext(code+`
let time=0,attacks={},eye=[0,0,3],me,samples=0,extension=0,lowest=2;
actors=rigs;skinActor=()=>{};
for(let c=0;c<4;c++)for(let k=0;k<7;k++)for(let kind of [0,1]){
 let p=me={id:c+1,c,kind,x:0,z:0,skin:0,yaw:.18,run:kind===1};
 let a=attacks[p.id]={k,t:time,yaw:.18};
 for(let i=0;i<55;i++){
 time=a.t+i/60;p.x+=kind*.074;
 let r=articulate(p,!kind),[left,right]=r.hands;
 for(let hand of r.hands){
 let {grip,axis,shoulder,wrist,l1,l2,forward,back}=hand;
 extension=max(extension,length3(sub(wrist,shoulder))-l1-l2);
 if(!axis)continue;
 assert(Math.abs(length3(axis)-1)<.00001);
 assert(Math.abs(dot(axis,forward))<.0001);
 assert(length3(sub(hand.at(0,0,0),grip))<1e-6);
 assert(length3(sub(plus(plus(wrist,forward,.083),back,-.034),grip))<1e-6);
 for(let chain of hand.fingers)for(let v of chain)assert(v.every(Number.isFinite));
 }
 if(!c){
 assert(length3(sub(plus(left.grip,right.axis,.146),right.grip))<1e-6);
 lowest=min(lowest,right.grip[1]+1.36*right.axis[1])
 }
 samples++
 }}
console.log({samples,extension,lowest});assert(extension<.003);assert(lowest>=.01)
`,{rigs:require('./assets/actors/rigs.json'),assert,console});
