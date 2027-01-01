const fs=require('fs'),assert=require('node:assert/strict');
const online=fs.readFileSync('online.js','utf8');
new Function('assert',online+`
let now=0,interval,scheduled,stopped=false;
const performance={now:()=>now},setInterval=(f,t)=>{assert.equal(t,40);interval=f},
 clearInterval=()=>stopped=true,setTimeout=(f,t)=>{scheduled={f,t};return 1},clearTimeout=()=>scheduled=null;
let input={id:1,x:0,z:0,yaw:1,k:null},controls=0;
function control(){controls++;const result={...input};input.k=null;return result}
const frames=[],s={bufferedAmount:0,readyState:1,send:x=>frames.push(JSON.parse(x))};
const close=inputSender(s);
notifyInput();
for(now=40;now<=1200;now+=40)interval();
assert.equal(frames.length,11);
now=1230;input.x=1;notifyInput();assert.equal(frames.at(-1).input.x,1);
now=1233;input.k=2;notifyInput();assert.equal(scheduled.t,15);
now=1248;scheduled.f();assert.equal(frames.at(-1).input.k,2);
now=1288;s.bufferedAmount=4000;input.k=5;let previous=controls;
interval();assert.equal(controls,previous);
s.bufferedAmount=0;interval();assert.equal(frames.at(-1).input.k,5);
assert.deepEqual(Object.keys(frames.at(-1)),['input']);
close();assert(stopped&&!notifyInput&&!scheduled);
// Mobile transport stall while moving between rooms. Never drain a queued cast
// into a blocked buffer, then send the latest direction as soon as it clears.
let snapshot=now;
const end=inputSender(s,()=>snapshot);
const first=frames.length;
for(let i=0;i<125;i++){
 now+=40;input.x=-input.x;interval()
}
assert(frames.length-first<=27&&frames.length-first>=18);
let before=frames.length;
s.bufferedAmount=450;now+=1100;input.k=6;input.x=-1;interval();
assert.equal(frames.length,before);assert.equal(input.k,6);
snapshot=now;input.x=1;s.bufferedAmount=0;interval();
assert.equal(frames.length,before+1);
assert.equal(frames.at(-1).input.k,6);
assert.equal(frames.at(-1).input.x,1);
now+=40;input.x=-1;interval();
assert.equal(frames.at(-1).input.k,null);
assert.equal(frames.length,before+2);
// Shield inputs must not wait behind a periodic update on a stalled network.
now+=2000;interval();
now+=3;input.k=5;notifyInput();assert.equal(scheduled.t,15);
now+=15;scheduled.f();assert.equal(frames.at(-1).input.k,5);
end()
`)(assert);
const render=fs.readFileSync('render.js','utf8');
new Function('assert',`
let uploads=0,uploaded;
const gl={ARRAY_BUFFER:1,ELEMENT_ARRAY_BUFFER:2,createBuffer(){return {}},bindBuffer(){},
 bufferData(target,data){if(target===2){uploads++;uploaded=data.slice()}}};
`+render.slice(render.indexOf('const humanData='),render.indexOf('function drawHumans()'))+`
const a=new Uint16Array([2,1,0]),b=new Uint16Array([1,2,0]);
const surfaces=new Map();
function test(groups,expected,count){
 humanFloats=humanCount=0;batches.length=0;
 for(const [size,ix] of groups){if(!surfaces.has(ix+":"+size))surfaces.set(ix+":"+size,new Float32Array(size*4));submitHuman(new Float32Array(size*6),ix,surfaces.get(ix+":"+size))}
 uploadHumans();
 assert.equal(uploads,count);
 assert.deepEqual(Array.from(uploaded.subarray(0,humanCount)),expected)
}
test([[4,a],[4,b]],[2,1,0,5,6,4],1);
test([[4,a],[4,b]],[2,1,0,5,6,4],1);
test([[4,a]],[2,1,0],1);
test([[65534,a],[4,b]],[2,1,0,1,2,0],2);
test([[3,b],[4,a]],[1,2,0,5,4,3],3);
test([],[],3);
test([[4,a]],[2,1,0],4);
`)(assert);
console.log('OK immediate sends, throttling, queue retention, idle heartbeat, index reuse, mesh swaps and 16-bit boundary');
new Function('assert',online+`
const classes=[[0,0,0,6.5]];
const first={id:2,c:0,x:0,z:0,run:true},last={...first,x:.48};
function test(old={},fresh={},time=.075,events=[]){
 return walkingSamples({time:0,players:[{...first,...old}]},{time,events,players:[{...last,...fresh}]},100)
}
const v=test();
assert.equal(sampleWalk(v,135).players[0].x,.24);
assert.equal(v.moves[0].p.x,.48);
assert.equal(sampleWalk(v,171),null);
for(const change of [{x:7},{run:false},{dead:1},{root:1},{frozen:1},{id:3}])assert.equal(test({},change),null);
assert.equal(test({run:false}),null);assert.equal(test({},{},.21),null);
assert.equal(test({},{},.075,[{from:2,windup:true,k:3}]),null)
`)(assert);
console.log('OK confirmed walk samples, unchanged simulation, snap on interruption, dash, join or stale frame')
