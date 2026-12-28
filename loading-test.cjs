// Exercise out-of-order and failed downloads without a server or browser.
const fs=require('node:fs'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const vm=require('node:vm'),{runtime}=require('./locale-build.cjs'),table=require('./locales.json');
const html=fs.readFileSync(__dirname+'/loading.html','utf8');
const src=html.split('<script>').at(-1).split('</script>')[0];
for(const id of ['loadTitle','loadStage','loadRetry'])assert(html.includes('id="'+id+'"></'));
for(const lang of Object.keys(table)){
 const nodes={},document={documentElement:{},getElementById:id=>nodes[id]??={}};
 vm.runInNewContext(runtime+'\n'+src,{document,navigator:{language:lang}});
 for(const [id,key] of Object.entries({loadTitle:'KÜL HİSARI',loadStage:'Hisarın kapıları açılıyor…',loadRetry:'Yeniden dene'})){
  assert.equal(nodes[id].textContent,table[lang][table.tr.indexOf(key)],lang+' '+id)
 }
}
const actors=[{rig:'actor'.repeat(2100)}],textures={stone:'stone'.repeat(3000)};
const gzip=zlib.gzipSync(';initActors('+JSON.stringify(actors)+');loadMaterials('+JSON.stringify(textures)+');');
const chunks=[];for(let i=0;i<gzip.length;i+=11)chunks.push(gzip.subarray(i,i+11));
async function test(failure){
 const nodes={},arrivals=[];
 const getElementById=id=>nodes[id]??={style:{},hidden:true};
 let ready=0,busy=0,peak=0;
 const download=async path=>{
  const index=+path.slice(1);busy++;peak=Math.max(peak,busy);
  await new Promise(resolve=>setTimeout(resolve,index===0?25:1));busy--;arrivals.push(index);
  return new Response(chunks[index],{status:failure&&index===2?503:200})
 };
 const boot=new Function('document','fetch','initActors','loadMaterials','requestAnimationFrame','console','kaText',src+';return bootArena')(
  {getElementById},download,data=>{assert.deepEqual(data,actors);ready++},data=>{assert.deepEqual(data,textures);ready++},()=>{},{error:()=>{}},s=>'translated '+s);
 assert.equal(nodes.loadStage.textContent,'translated Hisarın kapıları açılıyor…');
 await boot(chunks.map((_,i)=>i));
 assert.equal(peak,5);assert.notEqual(arrivals[0],0);
 assert.equal(nodes.menu.inert,failure);
 if(failure){assert.equal(ready,0);assert.equal(nodes.loadRetry.hidden,false);assert.equal(nodes.loadStage.textContent,'translated Yükleme tamamlanamadı. Bağlantını kontrol et.')}
 else{assert.equal(ready,2);assert.equal(nodes.loadPct.textContent,'100%');assert.equal(nodes.loadStage.textContent,'translated Arena hazır')}
}
(async()=>{await test(false);await test(true);console.log('Ordered gzip decompression, five workers, delayed first chunk and failure UI passed')})()
