const fs=require('node:fs'),z=require('node:zlib'),crypto=require('node:crypto');
require('./build');
const {VERCEL,VERCEL_ENV,VERCEL_GIT_COMMIT_REF:branch,VERCEL_GIT_COMMIT_SHA:commit}=process.env;
if(VERCEL&&VERCEL_ENV==='production'&&branch!=='main')throw Error('Only main may serve daggeronline.com');
const testing=VERCEL_ENV==='preview'||(VERCEL&&VERCEL_ENV!=='production')||(!VERCEL&&VERCEL_ENV!=='production'&&process.env.REVIEW_SCENES==='1');
const endpoint=process.env.ARENA_SOCKET??'wss://knightarena-kul-hisari.onrender.com';
if(!/^wss:\/\/[a-z0-9.-]+$/.test(endpoint))throw Error('Invalid ARENA_SOCKET');
const html=fs.readFileSync('KnightArena.html','utf8');
const cut=html.lastIndexOf(';initActors(');
if(cut<0)throw Error('Asset boundary');
// Abort publishing if the concatenated browser program cannot be parsed.
for(const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(match[1]);
const pack=z.gzipSync(html.slice(cut,html.lastIndexOf('</script>')),{level:6});
const dir='dist/';
fs.mkdirSync(dir,{recursive:true});
fs.cpSync('hunt-plates',dir+'hunt-plates',{recursive:true});
for(const file of fs.readdirSync('identity'))if(/^dagger[-.]/.test(file))fs.copyFileSync('identity/'+file,dir+file);
const parts=[];
for(let i=0;i<pack.length;i+=900000){
 let chunk=pack.subarray(i,i+900000),file=crypto.createHash('sha256').update(chunk).digest('hex').slice(0,20)+'.bin';
 fs.writeFileSync(dir+file,chunk);parts.push(file)
}
const native=require('./native/pack.cjs');
const loader=fs.readFileSync('loading.html','utf8');
const client=native.game(html.slice(0,cut),testing).replace('<style>',()=>'<script>window.arenaSocket='+JSON.stringify(endpoint)+'</script>'+loader+'<style>')+'\n;bootArena('+JSON.stringify(parts)+');</script></html>';
if(client.indexOf('function kaText(')<0||client.indexOf('function kaText(')>=client.indexOf(loader))throw Error('Locale must precede the loading screen');
const version=/^[a-f0-9]{40}$/.test(commit)?commit:'local';
const environment=testing?'staging':'production';
fs.writeFileSync(dir+'release.json',JSON.stringify({environment,commit:version,branch:branch||'local'}));
function writePage(file,page){
 if(testing&&page.includes(endpoint))throw Error('Live socket in preview');
 for(const match of page.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(match[1]);
 fs.writeFileSync(dir+file,page)
}
require('./landing/build.cjs')(dir,!!testing);
native.online(dir,testing,html);
const practice=testing?require('./practice.cjs'):null;
for(const file of ['landscapes.html','landscapes-low.html','practice.html'])fs.rmSync(dir+file,{force:true});
if(testing){
 const review=require('./landscape-review.cjs');
 const sandbox=practice.isolate(client,version);
 writePage('game.html',practice.city(sandbox));
 writePage('landscapes.html',review(sandbox));
 writePage('landscapes-low.html',review(sandbox,true));
 writePage('practice.html',practice.play(sandbox))
}else writePage('game.html',client);
fs.writeFileSync(dir+'vercel.json',JSON.stringify({headers:[{source:'/(.*).bin',headers:[{key:'Cache-Control',value:'public,max-age=31536000,immutable'}]}]}));
console.log(JSON.stringify(parts))
