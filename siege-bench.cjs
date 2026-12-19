// Loopback-only replay. Supply a saved index.html as argv[2] for baseline comparison.
const fs=require('fs');
async function measurePass(){
 const report=document.createElement('pre');
 report.style='position:fixed;z-index:999999;top:0;background:#000;color:white;white-space:pre-wrap';
 document.body.append(report);
 try{
  const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  mute=true;prepareValley();game=world('siege');w=game.w;
  me=game.add('Scout',3);me.team=1;uid=me.id;game.spawn(me);
  $('menu').hidden=true;$('hud').hidden=false;startWish();skillBelt();
  W=canvas.width=overlay.width=1280;H=canvas.height=overlay.height=720;
  gl.viewport(0,0,W,H);
  const rgba=new Uint8Array(W*H*4),results=[];
  const hash=bytes=>{let v=0;for(let j=0;j<bytes.length;j++)v=Math.imul(31,v)+bytes[j]|0;return v};
  for(const [x,z,angle] of [[0,128,Math.PI],[32,27,Math.PI],[0,6,Math.PI],[1,-111,Math.PI],[0,13,Math.PI]]){
   for(let i=0;i<270;i++)game.tick(.025,{});
   me.x=x;me.z=z;me.dead=0;yaw=angle;skyMode=1;w.events=[];lastEvent=w.seq;
   const cpu=[],wall=[];
   if(z===13)w.players.filter(p=>p.kind===1).forEach((p,k)=>Object.assign(p,{dead:0,run:true,x:k%5*3-6,z:8-4*Math.floor(k/5)}));
   let submitted=0,calls=0;
   const multi=gl.getExtension('WEBGL_multi_draw'),batch=multi?.multiDrawArraysWEBGL;
   if(batch)multi.multiDrawArraysWEBGL=function(m,s,a,n,b,k){
    for(let i=0;i<k;i++)submitted+=n[b+i];
    calls++;batch.call(multi,m,s,a,n,b,k)
   };
   const original=gl.drawArrays;
   gl.drawArrays=function(m,b,n){submitted+=n;calls++;original.call(gl,m,b,n)};
   for(let j=0;j<72;j++){
    await tick();
    if(z===13)yaw=angle+.42*Math.sin(j*.09);time=w.time+j/60;
    let start=performance.now();drawBattle(1/60);
    if(j===4){
     gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
     const overlay=hash(ctx.getImageData(0,0,W,H).data);
     const diff=await (await fetch('/pixels/'+results.length,{method:'POST',body:rgba})).json();
     results.push({z,overlay,...diff})
    }
    if(j>=8){cpu.push(performance.now()-start);wall.push(start)}
   }
   if(batch)multi.multiDrawArraysWEBGL=batch;gl.drawArrays=original;const rec=results.at(-1);
   cpu.sort((a,b)=>a-b);
   Object.assign(rec,{cpu:cpu[32].toFixed(2),p95:cpu[60].toFixed(2),verts:Math.round(submitted/72),calls:Math.round(calls/72),ms:((wall.at(-1)-wall[0])/63).toFixed(2)});
   report.textContent=JSON.stringify(results)
  }
  report.textContent='DONE '+gl.getError()+' '+JSON.stringify(results)
 }catch(e){report.textContent='FAIL '+e.stack}
}
const refs=new Map();
require('http').createServer((req,res)=>{
 const url=req.url;
 if(/^\/pixels\/[0-4]$/.test(url)&&req.method==='POST'&&req.headers.origin==='http://127.0.0.1:4183'&&+req.headers['content-length']===1280*720*4){
  const chunks=[];req.on('data',d=>chunks.push(d));req.on('end',()=>{
   const b=Buffer.concat(chunks);if(!refs.has(url))refs.set(url,b);
   const a=refs.get(url);let changed=0,max=0;
   for(let i=0;i<b.length;i+=4){
    const d=Math.max(Math.abs(b[i]-a[i]),Math.abs(b[i+1]-a[i+1]),Math.abs(b[i+2]-a[i+2]),Math.abs(b[i+3]-a[i+3]));
    if(d)changed++;if(d>max)max=d
   }
   res.end(JSON.stringify({changed,max}))
  });return
 }
 if(/^\/[a-f0-9]{20}\.bin$/.test(url)&&fs.existsSync('dist'+url))return fs.createReadStream('dist'+url).pipe(res);
 if(!['/before','/after'].includes(url)){res.writeHead(404);return res.end()}
 let html=fs.readFileSync(url==='/before'?process.argv[2]:'dist/index.html','utf8')
 .replace('<script>',()=>'<script>let replaySeed=37;Math.random=()=>((replaySeed=replaySeed*16807%2147483647)/2147483647);')
 .replace('function frame(now){',()=>measurePass.toString()+'\nfunction frame(now){')
 .replace('mirrorPass=makeMirror();',()=> 'mirrorPass=makeMirror();queueMicrotask(measurePass);')
 .replaceAll('requestAnimationFrame(frame)','void 0')
 .replace('wss://knightarena-kul-hisari.onrender.com','');
 res.setHeader('Content-Type','text/html;charset=utf-8');res.end(html)
}).listen(4183,'127.0.0.1',()=>console.log('http://127.0.0.1:4183/before and /after'))
