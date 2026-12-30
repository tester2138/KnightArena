'use strict';
const fs=require('node:fs');
const read=name=>fs.readFileSync(__dirname+'/'+name,'utf8');
function edit(source,needle,content){
 if(!source.includes(needle))throw Error('Game integration changed: '+needle);
 return source.replace(needle,()=>content)
}
function game(html,testing){
 if(!testing)html=edit(html,'if(window.arenaSocket)startSession(true)','if(window.arenaSocket)await openRoster()');
 return edit(html,'<meta charset="utf-8">','<meta charset="utf-8"><script>'+read('device.js')+'</script>')
}
function online(dir,testing){
 const policy=testing?`<meta name="robots" content="noindex"><meta http-equiv="Content-Security-Policy" content="connect-src 'none'; form-action 'none'">`:'';
 const front=read('mobile.html').replace('/*LANGUAGE*/',()=>require('../i18n/build.cjs').core(true)).replace('<!--policy-->',policy).replace('/*preview*/true',String(!!testing));
 fs.writeFileSync(dir+'mobile.html',front);
 fs.rmSync(dir+'training.html',{force:true})
}
module.exports={online,game};
