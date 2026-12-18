// Local A/B harness only. No diagnostics or GPU readbacks in the release build.
// Run node web-build.js first, then node render-bench.cjs and visit the printed URL.
const fs=require('node:fs');
async function compareFrames(){
 const report=document.createElement('pre');
 report.style='position:fixed;z-index:1000000;top:0;background:black;color:white;white-space:pre-wrap';
 document.body.append(report);
 try{
  const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  mute=true;game=world();w=game.w;me=game.add('Benchmark',0);uid=me.id;game.spawn(me,true);
  $('menu').hidden=true;$('hud').hidden=false;startWish();skillBelt();
  W=canvas.width=overlay.width=1280;H=canvas.height=overlay.height=720;
  gl.viewport(0,0,W,H);previous=0;
  me.x=me.z=0;
  const a=new Uint8Array(W*H*4),b=new Uint8Array(a.length);
  const stats={changes:[],maxDelta:0,old:[],new:[],error:0};
  // Render twice using identical submitted meshes and uniforms. Read back
  // only in the correctness phase, outside the timed samples.
  window.checkFrame=draw=>{
   for(const pixels of [a,b]){
    window.reference=pixels===a;
    draw();
    gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
   }
   let changed=0;
   for(let i=0;i<a.length;i++)if(a[i]!==b[i]){
    changed++;stats.maxDelta=Math.max(stats.maxDelta,Math.abs(a[i]-b[i]))
   }
   stats.changes.push(changed)
  };
  window.compare=true;
  for(let i=0;i<12;i++){
   await tick();me.x=[0,13,19,-5][i%4];yaw=i*1.7;pitch=.09+(i%3)*.32;
   skyMode=i%4;realFrame((i+1)*1000/60)
  }
  window.compare=false;me.x=me.z=0;pitch=.208;yaw=Math.PI;skyMode=0;
  const block=40;
  for(const mode of ['warmup','old','new','new','old','new','old','old','new']){
   report.textContent=JSON.stringify(stats)+' '+mode;
   window.reference=mode==='old';
   for(let i=0;i<4;i++){await tick();realFrame(1000)}
   await tick();
   const start=performance.now();
   for(let i=0;i<block;i++){realFrame(1000);await tick()}
   if(mode!=='warmup')stats[mode].push(+((performance.now()-start)/block).toFixed(2))
  }
  stats.error=gl.getError();
  report.textContent='DONE '+JSON.stringify(stats)
 }catch(e){report.textContent='FAILED '+e.stack}
}
function instrument(html){
 const sub=(from,to)=>{
  if(!html.includes(from))throw Error('Missing benchmark hook '+from);
  html=html.replace(from,()=>to)
 };
 sub('function frame(now){',compareFrames.toString()+'\nfunction realFrame(now){');
 sub('profile(now);let dt=', 'let dt=');
 sub('mirrorPass=makeMirror();','mirrorPass=makeMirror();queueMicrotask(compareFrames);');
 html=html.replaceAll('requestAnimationFrame(frame)','void 0');
 sub('movingSun?.();mirrorPass?.();','function renderPasses(){movingSun?.();mirrorPass?.();');
 sub('humanFloats=humanCount=0;batches.length=0;','');
 sub('lensPass?.present()','lensPass?.present()} if(window.compare)window.checkFrame(renderPasses);else renderPasses();humanFloats=humanCount=0;batches.length=0');
 sub('if(first<stop)','if(window.reference){if(first<count)gl.drawArrays(gl.TRIANGLES,first,count-first);return} if(first<stop)');
 sub('const rect=center&&polishBounds(width,height);','const rect=center&&(window.reference?[0,0,width,height]:polishBounds(width,height));');
 sub('gl.enable(gl.SCISSOR_TEST);','if(!window.reference)gl.enable(gl.SCISSOR_TEST);');
 html=html.replaceAll('if(heightOnly)','if(heightOnly&&!window.reference)');
 return html
}
const html=instrument(fs.readFileSync(__dirname+'/dist/index.html','utf8'));
require('node:http').createServer((req,res)=>{
 const path=req.url;
 if(/^\/[0-9a-f]{20}\.bin$/.test(path)&&html.includes(path.slice(1))&&fs.existsSync(__dirname+'/dist'+path))
  return fs.createReadStream(__dirname+'/dist'+path).pipe(res);
 if(path!=='/'){res.writeHead(404);return res.end()}
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(html)
}).listen(4179,'127.0.0.1',()=>console.log('http://127.0.0.1:4179/'))
