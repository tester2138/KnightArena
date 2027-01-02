const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync('display.js','utf8');
function test(saved){
 const env={innerWidth:1600,innerHeight:900,phone:false,renderLimit:4096,qualityScale:1,devicePixelRatio:2,kaLocale:'en',localStorage:{getItem:()=>saved},document:{documentElement:{}}};
 vm.runInNewContext(src+';this.p=screenPrefs',env);
 return env
}
for(const invalid of [null,'{','{"rate":25,"width":30000}']){
 const env=test(invalid);
 assert.equal(env.p.rate,30);assert.equal(env.p.width,0);
 assert.equal(env.renderSize(0)[0],2048)
}
for(const rate of [20,30,60])for(const hz of [60,90,120,144]){
 const env=test(JSON.stringify({rate,width:1280}));
 let n=0;
 for(let i=0;i<hz*10;i++)if(env.drawDue(i*1000/hz))n++;
 assert.equal(n,rate*10);
 assert(env.drawDue(30000));assert(!env.drawDue(30001));
 for(const w of [960,1280,1600,1920,2560])assert.deepEqual([...env.renderSize(w)],[w,w*9/16]);
 env.innerWidth=390;env.innerHeight=844;
 assert.deepEqual([...env.renderSize(1280)],[591,1280]);
 env.renderLimit=1024;assert.equal(env.renderSize(1920)[1],1024)
}
// Replay sub-2ms timestamp wobble around exact multiples of the draw period.
// A skipped vsync followed by a catch-up frame can still pass a count test.
for(const rate of [20,30,60])for(const hz of [60,90,120,144,165,240]){
 const env=test(JSON.stringify({rate,width:0}));
 let count=0,prev=-1;
 for(let i=0;i<hz*15;i++){
  const now=i*1000/hz+[-0.1,0.2,-1.8,0.8,-.4,-.1,1.2][i%7];
  const draw=env.drawDue(now);
  if(!draw)continue;
  if(hz%rate===0&&prev>=0)assert.equal(i-prev,hz/rate);
  prev=i;count++;
 }
 assert.equal(count,rate*15);
 assert(env.drawDue(22000));assert(!env.drawDue(22001));
}
(async()=>{
 const env=test(null),doc=env.document;
 assert.match(env.screenHint('MacIntel',false),/Command/);
 assert.match(env.screenHint('Win32',false),/F11/);
 assert.equal(env.screenHint('MacIntel',true),'');
 await assert.rejects(env.enterWideScreen());
 for(const name of ['requestFullscreen','webkitRequestFullscreen']){
  doc.documentElement={[name](){doc.fullscreenElement=this}};
  await env.enterWideScreen();assert(env.fullMode());doc.fullscreenElement=null;assert(!env.fullMode())
 }
 console.log('Display tests passed')
})()

{
 const env=test(null);
 let scale=1;
 const sample=(fps,n,active=true)=>{while(n--)scale=env.adaptiveScale(scale,fps,30,active);return scale};
 assert.equal(sample(12,1),1);
 assert.equal(sample(30,1),1);
 assert.equal(sample(12,2),.86);
 assert.equal(sample(12,6),.72);
 assert.equal(sample(30,7),.72);
 assert.equal(sample(30,2,false),.72);
 assert.equal(sample(30,8),.86);
 assert.equal(sample(30,8),1);
 assert.equal(sample(10,6,false),1);
 env.phone=true;
 assert.equal(env.renderSize(0)[0],1080);
}

for(const [innerWidth,innerHeight] of [[844,390],[932,430],[1366,1024],[1024,1366]]){
 const env=test(null);
 Object.assign(env,{innerWidth,innerHeight,phone:true,daggerTouch:true,devicePixelRatio:3});
 const [w,h]=env.renderSize(0);
 assert(Math.max(w,h)<=1600&&w*h<1452000);
 assert(w>innerWidth||w>=1300||innerHeight>innerWidth);
 env.qualityScale=.72;
 assert(env.renderSize(0)[0]<w);
 env.qualityScale=1;env.daggerCompact=true;
 assert(env.renderSize(0)[0]<=1080);
 assert.equal(Math.max(...env.renderSize(1920)),1920);
}
