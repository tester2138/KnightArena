'use strict';
const fs=require('node:fs');
const read=file=>fs.readFileSync('admin/'+file,'utf8');
new Function(read('panel.js'));
const catalog=require('../atlas').catalog.map(r=>r.looks[0].displayNameKey);
const bosses=require('../wildlands').beasts.map(b=>b.name);
const ui=read('views.js').replace('/*CATALOG*/null',()=>JSON.stringify({catalog,bosses,entry:require('../atlas').catalog[6].price}));
new Function(ui);fs.writeFileSync('dist/views.js',ui);
for(const file of ['panel.css','panel.js','citadel.svg'])fs.copyFileSync('admin/'+file,'dist/'+file);
fs.writeFileSync('dist/admin.html',read('index.html').replace('<!--environment-->',
 process.env.VERCEL_ENV==='preview'?'<span id="demo">TEST · ÖRNEK VERİ</span>':''));
// The host rewrite serves the admin UI. Also guard against static index precedence.
const home='dist/index.html';
fs.writeFileSync(home,fs.readFileSync(home,'utf8').replace('<head>',`<head><script>if(location.hostname==='admin.daggeronline.com')location.replace('/admin')</script>`));
