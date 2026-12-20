// Confirm the real camera integrator and keyboard inputs stay independent of the
// draw ceiling and that display-only interpolation never leaks into targeting.
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(__dirname+'/'+f+'.js','utf8');
const client=read('client');
const extract=(start,end)=>{const a=client.indexOf(start),b=client.indexOf(end,a+1);assert(a>=0&&b>a);return client.slice(a,b)};
new Function('assert','kaLocale','localStorage',[read('frontier'),read('atlas')+'\n;'+read('arena'),read('online'),read('pursuit'),read('targeting'),read('display'),
 extract('const playerIndex','const esc='),extract('function control()', 'function toggle(')].join('\n;\n')+`
const phone=false,online=true,drag=false,queue=[],pad={},duel=null,panel='',time=1;
let target=2,yaw=0,keys={},jumpQueued=false,queuedDodge=false;
let uid=1,me={id:1,x:0,z:0,c:0,cd:Array(7).fill(0)};
const other={id:2,x:1,z:1,c:0,run:true};
const server={players:[me,other,...Array.from({length:98},(_,i)=>({id:i+3,x:i+5,z:0,c:0}))],time:.075,events:[]};
let w=server;
const previous={...server,time:0,players:server.players.map(p=>({...p,x:p.x-.3}))};
const view=walkingSamples(previous,server,0);
w=sampleWalk(view,35);
assert.notEqual(find(2),other);assert(Math.abs(find(2).x-.85)<1e-6);
w=server;assert.equal(find(2),other);
const step=dt=>{${extract('const turnKey=', 'const display=walkView')}}
for(const rate of [20,30,60])for(const hz of [60,75,90,120,144,165]){
 screenPrefs.rate=rate;nextDraw=null;yaw=0;follow(0);
 let prev=0,count=0;
 keys={KeyQ:true,KeyW:true};
 for(let i=0;i<=hz*2;i++){
  const t=i*1000/hz;
  if(!drawDue(t))continue;
  step((t-prev)/1000);prev=t;count++
 }
 assert.equal(count,rate*2+1);assert(Math.abs(yaw-4.9)<1e-9);
 assert(Math.abs(control().x-Math.sin(yaw))<1e-9);
 keys={KeyE:true};for(let i=0;i<rate*2;i++)step(1/rate);
 assert(Math.abs(yaw)<1e-9);
 keys={};follow(2);for(let i=0;i<rate;i++)step(1/rate);
 assert(Math.abs(yaw-Math.PI/4)<1e-6);assert.equal(control().id,2);
}
w={...server,players:server.players.slice(2)};assert.equal(find(2),undefined);
w=server;assert.equal(find(2),other);
console.log('Q/E, walk, lock at 20/30/60 FPS × 6 refresh rates, 100 players and snapshot isolation passed')
`)(assert,'en',{getItem:()=>null})
