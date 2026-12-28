'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
function edit(source,needle,content){
 if(!source.includes(needle))throw Error('Game integration changed: '+needle);
 return source.replace(needle,()=>content)
}
function game(html){
 return edit(html,'<meta charset="utf-8">','<meta charset="utf-8"><script>'+read('device.js')+'</script>')
}
function training(source){
 // The self-contained application uses local textures and the existing arena simulation.
 let page=edit(source,"if(location.protocol==='file:')location.replace('https://daggeronline.com/')",'');
 page=page.replace(/<link [^>]+>/g,'');
 page=edit(page,'<meta charset="utf-8">',`<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; form-action 'none'; base-uri 'none'"><script>window.daggerTraining=true</script>`);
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
