// Local, offline deterministic siege replay. node replay-bench.cjs <old index.html>
// Both builds must use the same asset pack. Never ship instrumentation in the client.
const fs=require('node:fs'),http=require('node:http');
async function replay(){
 const ui=document.createElement('pre');
 ui.style='position:fixed;top:0;background:black;color:white;z-index:1000000;white-space:pre-wrap';
 document.body.append(ui);
 const log=async data=>{
  ui.textContent=JSON.stringify(data);
  await fetch('/result',{method:'POST',body:ui.textContent})
 };
 try{
 const boot=performance.now(),route=location.pathname.slice(1);
 mute=true;prepareValley();game=world('siege');w=game.w;
 me=game.add('Scout',3);me.team=1;uid=me.id;game.spawn(me);
 $('menu').hidden=true;$('hud').hidden=false;startWish();skillBelt();
 const opts=new URLSearchParams(location.search),long=opts.has('long'),rate=Number(opts.get('rate'))||60;
 const auto=opts.has('auto'),timing=opts.has('timing');screenPrefs.rate=rate;screenPrefs.width=0;
 if(auto){qualityScale=1;resize()}else{W=canvas.width=overlay.width=1282;H=canvas.height=overlay.height=647}
 gl.viewport(0,0,W,H);
 const timer=gl.getExtension('EXT_disjoint_timer_query'),pending=[];
 let row,current,readback=false,hashes={},capture;
 const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve));
 const hash=data=>{let h=0;for(let i=0;i<data.length;i++)h=Math.imul(h,31)+data[i]|0;return h};
 const save=(k,width,height)=>{
  const bytes=new Uint8Array(width*height*4);
  gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,bytes);hashes[k]=hash(bytes);if(k==="final")capture=bytes
 };
 function poll(){
  if(!timer||!pending.length)return;
  const bad=gl.getParameter(timer.GPU_DISJOINT_EXT);
  while(pending.length&&(bad||timer.getQueryObjectEXT(pending[0].q,timer.QUERY_RESULT_AVAILABLE_EXT))){
   const {q,k,r}=pending.shift();
   if(!bad)r[k]=timer.getQueryObjectEXT(q,timer.QUERY_RESULT_EXT)/1e6;
   timer.deleteQueryEXT(q)
  }
 }
 window.phase=k=>{
  if(current){timer.endQueryEXT(timer.TIME_ELAPSED_EXT);pending.push(current);current=null}
  if(readback&&k==='scene'&&movingSun)save('shadow',1536,1536);
  if(readback&&k==='post'&&lensPass)save('scene',W,H);
  if(!readback&&timer&&k&&pending.length<30){
   const q=timer.createQueryEXT();timer.beginQueryEXT(timer.TIME_ELAPSED_EXT,q);
   current={q,k,r:row}
  }
 };
 const patch=gl.bufferSubData;
 gl.bufferSubData=function(t,offset,data){row.bytes+=data.byteLength;if(t===gl.ELEMENT_ARRAY_BUFFER){row.indices+=data.byteLength;row.indexWrites++}return patch.call(gl,t,offset,data)};
 const original=gl.bufferData;
 gl.bufferData=function(t,data,h){row.bytes+=data.byteLength||0;if(t===gl.ELEMENT_ARRAY_BUFFER&&data.byteLength){row.indices+=data.byteLength;row.indexWrites++}return original.call(gl,t,data,h)};
 for(const [fn,key] of [['animateCharacter','actors'],['warDetails','flags'],['labels','hud'],['finish','finish']]){
  const f=window[fn];if(!f)continue;
  window[fn]=function(...args){const t=performance.now();const result=f(...args);row[key]+=performance.now()-t;return result}
 }
 const cases=[[0,128,'castle'],[32,13,'bridge'],[0,13,'combat'],[1,-111,'turn'],[0,13,'bag']];
 const bots=w.players.filter(p=>p.kind===1);
 const start=performance.now();let rounds=0;
 const tasks=[];if(PerformanceObserver.supportedEntryTypes.includes('longtask'))new PerformanceObserver(list=>{for(const e of list.getEntries())tasks.push(e.duration)}).observe({type:'longtask'});
 await log({route,auto,timing,long,rotate:opts.has('rotate'),boot,prepare:start-boot,rate,sun:!!movingSun,lens:!!lensPass,timer:!!timer,W,H,bots:bots.length});
 do{
 for(const [x,z,name] of cases){
  Object.assign(me,{x,z,dead:0});skyMode=1;w.events=[];lastEvent=w.seq;
  bots.forEach((p,k)=>Object.assign(p,{dead:0,run:true,x:k%5*3-6,z:8-4*Math.floor(k/5)}));
  panel=name==='bag'?'bag':'';$('forge').hidden=!panel;
  if(panel)forgePanel();
  const samples=[],check=[],sizes=[];
  let prev;nextDraw=null;
  const count=long?100:Math.min(360,Number(opts.get('n'))||(timing?120:48));
  for(let j=timing?-30:-10;j<count;j++){
   let stamp;do{stamp=await tick()}while(!drawDue(stamp));
   poll();
   if(auto){profile(stamp);const size=W+'x'+H;if(sizes.at(-1)!==size)sizes.push(size)}
   row={bytes:0,indices:0,indexWrites:0,actors:0,flags:0,hud:0,finish:0};
   time=12+(rounds*cases.length+cases.findIndex(c=>c[2]===name))*(count+10)/rate+j/rate;forgeTime=time;
   yaw=Math.PI+(name==='turn'?2.45*j/rate:name==='combat'?.42*Math.sin(j*.09):0);
   fx=name==='combat'?[{k:6,c:3,show:true,skin:0,tx:1,tz:0,yaw:.18,mine:true,rad:5,x:0,z:0,n:1,t:time-.6,spots:[{x:1,z:0}]}]:[];
   readback=!long&&!timing&&(j===-9||j===-8);hashes={};
   const t=performance.now();
   if(panel)studio(1/rate);else drawBattle(1/rate);
   phase(null);
   row.cpu=performance.now()-t;row.ms=stamp-prev;prev=stamp;
   if(readback){save('final',W,H);hashes.ui=hash(ctx.getImageData(0,0,W,H).data);if(opts.has("diff"))hashes.diff=await (await fetch("/pixels/"+name+(j+9),{method:"POST",body:capture})).json();check.push(hashes)}
   if(j>=0)samples.push(row)
  }
  const stat={};
  for(const key of ['ms','cpu','bytes','indices','indexWrites','actors','flags','finish','hud','shadow','scene','post']){
   const a=samples.map(s=>s[key]).filter(Number.isFinite).sort((a,b)=>a-b);
   if(a.length)stat[key]=[.5,.95,.99].map(f=>+a[Math.ceil(f*a.length)-1].toFixed(3))
  }
  await log({route,name,rounds,sizes,longTasks:tasks.splice(0).length,stat,slow:samples.filter(s=>s.ms>50).length,n:samples.length,intervals:samples.map(s=>+s.ms.toFixed(2)),check,error:gl.getError(),seconds:Math.round((performance.now()-start)/1000),heap:performance.memory?.usedJSHeapSize})
 }
 rounds++
 }while(long&&performance.now()-start<600000);
 await log({route,done:true,rounds})
 }catch(e){await log({error:String(e),trace:String(e.stack).slice(0,500)})}
}
const refs=new Map();
const origin='http://127.0.0.1:4187';
http.createServer((req,res)=>{
 const path=req.url.split('?')[0];
 if(req.method==='POST'&&req.headers.origin===origin&&/^\/pixels\/(castle|bridge|combat|turn|bag)[01]$/.test(path)&&Number(req.headers['content-length'])===1282*647*4){
  const chunks=[];req.on('data',b=>chunks.push(b));req.on('end',()=>{
   const rgba=Buffer.concat(chunks);if(!refs.has(path))refs.set(path,rgba);
   const old=refs.get(path);let changed=0,peak=0,total=0;
   for(let i=0;i<old.length;i+=4){
    const d=Math.max(Math.abs(old[i]-rgba[i]),Math.abs(old[i+1]-rgba[i+1]),Math.abs(old[i+2]-rgba[i+2]));
    if(d)changed++;peak=Math.max(peak,d);total+=d
   }
   res.end(JSON.stringify({changed,peak,total}))
  });return
 }
 if(req.method==='POST'&&req.headers.origin===origin&&path==='/result'&&Number(req.headers['content-length'])<4096){
  let s='';req.on('data',b=>s+=b);req.on('end',()=>{try{console.log(JSON.stringify(JSON.parse(s)))}catch{}res.end('ok')});return
 }
 if(/^\/[a-f0-9]{20}\.bin$/.test(path)&&fs.existsSync('dist'+path))return fs.createReadStream('dist'+path).pipe(res);
 if(!['/before','/after'].includes(path)){res.writeHead(404);return res.end()}
 let html=fs.readFileSync(path==='/before'?process.argv[2]:'dist/index.html','utf8')
 .replace('<script>',()=>'<script>let replaySeed=37;Math.random=()=>((replaySeed=replaySeed*16807%2147483647)/2147483647);')
 .replace('function frame(now){',()=>replay.toString()+'\nfunction frame(now){')
 .replace('mirrorPass=makeMirror();',()=> 'mirrorPass=makeMirror();queueMicrotask(replay);')
 .replaceAll('requestAnimationFrame(frame)','void 0')
 .replace('wss://knightarena-kul-hisari.onrender.com','')
 .replace('movingSun?.();mirrorPass?.();','phase("shadow");movingSun?.();mirrorPass?.();')
 .replace('gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);\n gl.bindTexture(gl.TEXTURE_2D,map)','phase("scene");gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);\n gl.bindTexture(gl.TEXTURE_2D,map)')
 .replace('lensPass?.present()','phase("post");lensPass?.present()');
 // Prototype a two-buffer rotation in the harness only. Warm both before timing.
 if(new URL(req.url,origin).searchParams.has('rotate')){
  html=html.replace('function finish(){',()=>`
   const rotatingStream=[dynamic,gl.createBuffer()],capacity=[0,0];
   let streamSlot=0;
   function finish(){
    streamSlot^=1;
    dynamic=rotatingStream[streamSlot];
  `).replace('gl.bufferData(gl.ARRAY_BUFFER,geometry.subarray(0,idx),gl.DYNAMIC_DRAW);',()=>`
   if(idx>capacity[streamSlot]){
    capacity[streamSlot]=Math.ceil(idx*1.2);
    gl.bufferData(gl.ARRAY_BUFFER,capacity[streamSlot]*4,gl.DYNAMIC_DRAW)
   }
   gl.bufferSubData(gl.ARRAY_BUFFER,0,geometry.subarray(0,idx));
  `)
 }
 res.setHeader('Content-Type','text/html;charset=utf-8');res.end(html)
}).listen(4187,'127.0.0.1',()=>console.log(origin+'/before and /after, ?rate=30 or ?long or ?diff or ?rotate or ?auto'))
