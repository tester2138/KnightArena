'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os');
const build=require('./landing/build.cjs');
const dir=fs.mkdtempSync(os.tmpdir()+'/dagger-landing-')+'/';
const read=file=>fs.readFileSync(dir+file,'utf8');
try{
 assert(require('./vercel.json').rewrites.some(r=>r.source==='/game'&&r.destination==='/game.html'));
 for(const test of [false,true]){
  build(dir,test);
  const html=read('index.html'),js=read('landing/home.js');
  assert(!html.includes('id="player"')&&!html.includes('id="show"'));
  assert(html.includes('id="remember"')&&html.includes('type="password"'));
  assert(js.includes('kripto kazan')&&js.includes('Earn crypto'));
  if(!test){
   assert(js.includes("request('status')")&&!js.includes("request('resume')"));
   assert(js.includes('remember:')&&js.includes('landing:true'));
  }
  assert(!/initActors|arenaSocket|bootArena/.test(html+js));
  assert.equal(js.includes('/api/account'),!test);
  assert.equal(html.includes('connect-src'),test);
  assert(js.includes("location.assign('/game')"));
  assert(!/setItem\([^)]*(password|ticket)/.test(js));
  for(const [,id] of js.matchAll(/\$\('([\w-]+)'\)/g))assert(html.includes('id="'+id+'"'),id);
  for(const match of js.matchAll(/^ \['[a-z-]+','([a-z]+)',/gm)){
   const file='landing/media/'+match[1];
   assert(fs.statSync(dir+file+'.jpg').size>1000);
   assert.equal(fs.readFileSync(dir+file+'.mp4').toString('ascii',4,8),'ftyp');
  }
 }
 const city=require('./practice.cjs').city('requestAnimationFrame(frame);if(window.arenaSocket)startSession(true)');
 assert(city.includes('startTour()')&&!city.includes('startSession'));
 console.log('Landing and game routes, tour, footage, preview isolation OK');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
