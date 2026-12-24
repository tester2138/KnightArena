const fs=require('node:fs'),z=require('node:zlib'),crypto=require('node:crypto');
require('./build');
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
for(const file of fs.readdirSync('identity'))if(/^dagger[-.]/.test(file))fs.copyFileSync('identity/'+file,dir+file);
const parts=[];
for(let i=0;i<pack.length;i+=900000){
 let chunk=pack.subarray(i,i+900000),file=crypto.createHash('sha256').update(chunk).digest('hex').slice(0,20)+'.bin';
 fs.writeFileSync(dir+file,chunk);parts.push(file)
}
fs.writeFileSync(dir+'index.html',html.slice(0,cut).replace('<style>','<script>window.arenaSocket='+JSON.stringify(endpoint)+'</script><style>').replace('<style>',()=>fs.readFileSync('loading.html','utf8').replace('textContent=label','textContent=kaText(label)').replace("textContent='Yükleme tamamlanamadı. Bağlantını kontrol et.'","textContent=kaText('Yükleme tamamlanamadı. Bağlantını kontrol et.')")+'<style>')+'\n;bootArena('+JSON.stringify(parts)+');</script></html>');
fs.writeFileSync(dir+'vercel.json',JSON.stringify({headers:[{source:'/(.*).bin',headers:[{key:'Cache-Control',value:'public,max-age=31536000,immutable'}]}]}));
console.log(JSON.stringify(parts))
// Only non-production deployments get the offline camera review page.
for(const low of [false,true]){
 const file=dir+(low?'landscapes-low':'landscapes')+'.html';
 if(process.env.VERCEL_ENV!=='preview'&&!(process.env.REVIEW_SCENES==='1'&&!process.env.VERCEL)){
  fs.rmSync(file,{force:true});continue
 }
 const review=require('./landscape-review.cjs');
 const page=review(fs.readFileSync(dir+'index.html','utf8'),low);
 for(const match of page.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(match[1]);
 fs.writeFileSync(file,page)
}
