'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),os=require('node:os');
const dir=fs.mkdtempSync(os.tmpdir()+'/dagger-guides-')+'/',read=f=>fs.readFileSync(dir+f,'utf8');
const {pages}=require('./build.cjs');
try{
 assert.equal(pages.length,30);
 for(const k of ['title','desc','path','h1','intro'])assert.equal(new Set(pages.map(p=>p[k])).size,30,k);
 for(const preview of [true,false]){
  require('../build.cjs')(dir,preview);
  const map=read('sitemap.xml');
  assert.equal(fs.existsSync(dir+'guide-check.html'),preview);
  if(preview)new Function(read('guide-check.html').split('<script>')[1].split('</script>')[0]);
  new Function(read('landing/guide.js'));
  assert.equal(read('robots.txt').includes('Sitemap:'),!preview);
  for(const slug of ['',...pages.map(p=>p.path)]){
   const html=read((slug?slug+'/':'')+'index.html');
   assert.equal((html.match(/<h1[ >]/g)||[]).length,1);
   assert.equal(html.includes('noindex'),preview);
   const href='https://daggeronline.com/'+slug;
   assert.equal(map.includes('<loc>'+href+'</loc>'),!preview);
   assert(html.includes('rel="canonical" href="'+href+'"'));
   const meta=JSON.parse(html.split('application/ld+json">')[1].split('</script>')[0]);
   assert.equal(meta['@graph'][1].url,href);
   if(slug){
    assert(html.includes('<html lang="en">')&&html.includes('name="description"')&&html.includes('data-lab='));
    assert(!/arenaSocket|\/api\/|\/game\b|undefined|NaN/.test(html),slug);
    for(const [,file] of html.matchAll(/(?:src|poster|href)="\/(landing\/[^"]+)"/g))assert(fs.existsSync(dir+file),file)
   }
   assert.equal(meta['@graph'][2]['@type'],'VideoGame');
   const title=html.split('<title>')[1].split('</title>')[0].replaceAll('&amp;','&');
   assert(title.includes('Dagger Online')&&title.length<=60,title);
   if(!slug){
    assert(html.includes('Dagger</strong> <span>Online'));
    assert(html.includes('href="/landing/media/flame-960.webp"'));
    assert(fs.statSync(dir+'landing/media/flame-960.webp').size<90000);
    assert(!html.includes('poster="/landing/media/flame.jpg"'));
    if(!html.includes('data-market='))assert.equal((html.match(/class="story"/g)||[]).length,9);
   }
   for(const [,asset] of html.matchAll(/srcset="\/(landing\/media\/[^"]+)"/g))assert(fs.existsSync(dir+asset));
   if(slug==='gameplay')assert.equal((html.match(/ download=/g)||[]).length,6);
   const [body,foot]=html.split('<footer>');
   for(const p of pages){
    const link='href="/'+p.path+'"';
    assert(!body.includes(link)&&foot.includes(link),p.path)
   }
  }
 }
 console.log('30 English guides, assets, sitemap, canonical URLs, JSON-LD, footer-only access and staging isolation passed')
}finally{fs.rmSync(dir,{recursive:true,force:true})}
