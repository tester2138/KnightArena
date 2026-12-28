'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
function edit(source,needle,content){
 if(!source.includes(needle))throw Error('Game integration changed: '+needle);
 return source.replace(needle,()=>content)
}
function game(html,testing){
 // In the app, keep the loader above the desktop login until the existing
 // session settles. Preview replaces this hook with its own offline tour.
 if(!testing)html=edit(html,'if(window.arenaSocket)startSession(true)',`if(window.arenaSocket){
  const connecting=startSession(true);
  if(window.daggerTouch){
   $('loadStage').textContent=townCopy[8];
   await connecting
  }
 }`);
 return edit(html,'<meta charset="utf-8">','<meta charset="utf-8"><script>'+read('device.js')+'</script>')
}
function training(source){
 // The self-contained application uses local textures and the existing arena simulation.
 let page=edit(source,"if(location.protocol==='file:')location.replace('https://daggeronline.com/')",'');
 page=page.replace(/<link [^>]+>/g,'');
 page=edit(page,'<meta charset="utf-8">',`<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; form-action 'none'; base-uri 'none'"><script>window.daggerTraining=true</script>`);
 const icon=fs.readFileSync(path.join(root,'identity/dagger-180.png')).toString('base64');
 page=page.replaceAll(/src="\/dagger-\d+.png"/g,'src="data:image/png;base64,'+icon+'"')
  .replace('value="Murat"','value=""').replace(/<meta property="og:image"[^>]+>/,'');
 const loader=`<div id="practiceLoading" role="status" style="position:fixed;inset:0;z-index:2000000;display:grid;place-content:center;text-align:center;gap:16px;color:#ffedbf;background:radial-gradient(ellipse at 50% 110%,#49291e,#0b141d 55%,#060910);font:28px Georgia"><img src="data:image/png;base64,${icon}" style="width:96px;margin:auto;border-radius:20px" alt="">Dagger Online<progress aria-label="Loading" style="width:180px;accent-color:#d9af67"></progress></div>`;
 page=edit(page,'<canvas id="view">',loader+'<canvas id="view">');
 page=edit(page,'function shareOf(e){','function shareOf(e){return 0;');
 page=edit(page,'+label+reward+', '+label+');
 page=edit(page,'requestAnimationFrame(frame);if(window.arenaSocket)startSession(true)',read('training.js'));
 const step="if(w.mode==='city'&&touring)tourTick(dt);";
 page=edit(page,step,step+'else window.trainingTick(dt);');
 page=edit(page,"const signIn=accountMenu();","const signIn=async()=>false;");
 page=edit(page,"const socket=new WebSocket(url);","throw Error('Offline');");
 page=edit(page,"fetch('/api/account',","Promise.reject(");
 page=edit(page,'window.daggerTraining=true','window.daggerTraining=true;'+read('device.js'));
 if(/wss:\/\/|\/api\/account|startSession\(true\)|new WebSocket\(/.test(page))throw Error('Training network path');
 for(const [,script] of page.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(script);
 return page
}
function online(dir,testing,source){
 const policy=testing?`<meta name="robots" content="noindex"><meta http-equiv="Content-Security-Policy" content="connect-src 'none'; form-action 'none'">`:'';
 const front=read('mobile.html').replace('<!--policy-->',policy).replace('/*preview*/true',String(!!testing));
 fs.writeFileSync(dir+'mobile.html',front);
 if(testing)fs.writeFileSync(dir+'training.html',training(source));
 else fs.rmSync(dir+'training.html',{force:true})
}
module.exports={training,online,game};
if(require.main===module){
 process.chdir(root);
 require('../build.js');
 const name=fs.readFileSync('build.js','utf8').includes('/KnightArena.html')?'KnightArena.html':'Dagger Online (Knight Arena).html';
 const out=path.join(__dirname,'generated');
 fs.mkdirSync(out,{recursive:true});
 fs.writeFileSync(path.join(out,'training.html'),training(fs.readFileSync(name,'utf8')));
 console.log('Offline arena built')
}
