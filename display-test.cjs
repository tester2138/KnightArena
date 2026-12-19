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
 assert.equal(env.renderSize(0)[0],1780)
}
for(const rate of [20,30,60])for(const hz of [60,90,120,144]){
 const env=test(JSON.stringify({rate,width:1280}));
 let n=0;
 for(let i=0;i<hz*10;i++)if(env.drawDue(i*1000/hz))n++;
 assert.equal(n,rate*10);
 assert(env.drawDue(30000));assert(!env.drawDue(30001));
 for(const w of [960,1280,1600,1920])assert.deepEqual([...env.renderSize(w)],[w,w*9/16]);
 env.innerWidth=390;env.innerHeight=844;
 assert.deepEqual([...env.renderSize(1280)],[591,1280]);
 env.renderLimit=1024;assert.equal(env.renderSize(1920)[1],1024)
}
// Replay sub-2ms timestamp wobble around exact multiples of the draw period.
// A skipped vsync followed by a catch-up frame can still pass a count test.
for(const rate of [20,30,60])for(const hz of [60,90,120,144,165,240]){
 const env=test(JSON.stringify({rate,width:0}));
 let count=0,prev=-1,deadline=null;
 for(let i=0;i<hz*15;i++){
  const now=i*1000/hz+[-0.1,0.2,-1.8,0.8,-.4,-.1,1.2][i%7];
  const draw=env.drawDue(now);
  if(rate===60){
   if(deadline===null||now-deadline>=1000/60)deadline=now;
   assert.equal(draw,now+.85>=deadline);
   if(draw)deadline+=1000/60;
  }
  if(!draw)continue;
  if(rate<60&&hz%rate===0&&prev>=0)assert.equal(i-prev,hz/rate);
  prev=i;count++;
 }
 // The original 60/60 gate misses 62 of these artificially early vsyncs.
 // Its decisions are compared above, independently of the low-rate fix.
 assert.equal(count,rate===60&&hz===60?838:rate*15);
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
