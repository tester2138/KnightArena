'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os');
const build=require('./landing/build.cjs');
const dir=fs.mkdtempSync(os.tmpdir()+'/dagger-landing-')+'/';
const read=file=>fs.readFileSync(dir+file,'utf8');
async function earlyRegister(js,submit){
 const fields={},calls=[],routes=[];
 const $=id=>fields[id]??={id,classList:{toggle(){},remove(){}},setAttribute(){},
  add(){},addEventListener(event,fn){this[event]=fn}};
 const delayed=Promise.withResolvers();
 const context={$,AbortSignal,Option:class{},preview:false,addEventListener(){},
  copy:{classes:[]},location:{assign:path=>routes.push(path)},
  fetch:async(url,{body})=>{
   const {action}=JSON.parse(body);
   calls.push(action);
   return action==='status'?delayed.promise:Response.json({active:true});
  }};
 require('node:vm').runInNewContext(js.slice(js.indexOf('const entry=')),context);
 assert.deepEqual(calls,['status']);
 assert(!$('entry').inert);
 $('register').onclick();
 $('login').onclick();
 assert(!js.includes("$('role')"));
 assert.equal($('again').required,false);
 $('register').onclick();
 assert(!js.includes("$('choice')"));
 assert.equal($('again').required,true);
 $('nick').value='Test';
 $('secret').value=$('again').value='test';
 const send=()=>$('entry').submit({preventDefault(){}});
 if(submit){send();send();assert($('entry').inert)}
 assert.deepEqual(calls,['status']);
 delayed.resolve(Response.json({active:true}));
 await new Promise(resolve=>setImmediate(resolve));
 if(submit){
  assert.deepEqual(calls,['status','register']);
  assert.deepEqual(routes,['/game']);
 }else{
  assert(!$('entry').hidden);
  assert.equal($('again').value,'test');
 }
}
try{
 assert(require('./vercel.json').rewrites.some(r=>r.source==='/game'&&r.destination==='/game.html'));
 for(const test of [false,true]){
  build(dir,test);
  const html=read('index.html'),js=read('landing/home.js');
  const css=read('landing/home.css');
  for(const page of [html,...fs.readdirSync(dir+'lang').map(f=>read('lang/'+f))])
   assert(!/id="tour"|[?&]tour=|data-copy="tour"/.test(page));
  assert(!/as a guest|Hesapsız|#tour/.test(js+css));
  for(const selector of ['#tabs button','.remember']){
   assert(css.split(selector+'{').slice(1).some(rule=>rule.split('}')[0].includes('min-height:44px')),selector);
  }
  assert(html.includes('placeholder="Nickname"')&&html.includes('placeholder="Password"'));
  assert(!js.includes('Voyager')&&!js.includes("value='preview'"));
  assert(!/<input[^>]+\bvalue=/.test(html));
  assert(!html.includes('id="player"')&&!html.includes('id="show"'));
  assert(html.includes('id="remember"')&&html.includes('type="password"'));
  const chapters=Array.from(js.matchAll(/^ \['([a-z-]+)','[a-z]+',/gm),m=>m[1]);
  assert.equal(chapters[0],'rewards');
  assert.equal(chapters[1],'world-pvp');
  assert.equal(chapters.length,9);
  assert.equal(new Set(chapters).size,9);
  assert(html.includes('href="#rewards" id="explore"'));
  assert(js.includes('kripto kazan')&&js.includes('Earn crypto'));
  if(!test){
   Promise.all([earlyRegister(js,false),earlyRegister(js,true)])
    .then(()=>console.log('First Register click and single submit during delayed session restore OK'))
    .catch(error=>{console.error(error);process.exitCode=1});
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
 const city=require('./practice.cjs').city('if(globalThis.arenaSocket && !await requireAccount())return;requestAnimationFrame(frame);if(window.arenaSocket)startSession(true)');
 assert(city.includes('previewEntry')&&!city.includes('startSession')&&!city.includes('location.search'));
 console.log('Account-only landing, game routes, footage and preview isolation OK');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
