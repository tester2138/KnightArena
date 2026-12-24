const assert=require('node:assert/strict'),fs=require('node:fs');
const staging='knightarena.vercel.app',live='daggeronline.com';
const {world}=require('./arena');
const source=fs.readFileSync('landscape-review.cjs','utf8');
const init=source.slice(source.indexOf('game=world(mode)'),source.indexOf('resetRoom();'));
assert(init.includes('game.spawn('));
for(const mode of ['city','duel','arena','siege']){
 const start=new Function('world','mode','let game,w,me,uid;'+init+'return me');
 assert.equal(start(world,mode).name,'Voyager')
}
const {isolate,play}=require('./practice.cjs'),review=require('./landscape-review.cjs');
const socket='wss://knightarena-kul-hisari.onrender.com';
const input='<meta charset="utf-8"><title>Game</title><script>window.arenaSocket="'+socket+'"</script><body><script>if(w.mode===\'city\'&&touring)tourTick(dt);requestAnimationFrame(frame);if(window.arenaSocket)startSession(true)</script>';
const sandbox=isolate(input,'1234567');
for(const result of [review(sandbox),review(sandbox,true),play(sandbox)]){
 assert(!result.includes(socket)&&!result.includes('startSession(true)'));
 assert(result.includes('connect-src')&&result.includes('TEST · 1234567'));
 for(const [,script] of result.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(script)
}
assert(!require('./vercel.json').redirects);
process.env.PROGRESS_ORIGIN='https://'+staging;
assert.throws(()=>require('./progress').remoteStore(),/Progress origin/);
(async()=>{
 for(const [env,host] of [['preview',staging],['preview','preview.vercel.app'],['production',staging]]){
  process.env.VERCEL_ENV=env;
  for(const file of ['account','progress']){
   let code;
   const req={method:'POST',headers:{host},body:{action:'resume',sig:'a'.repeat(88),data:'{}'}};
   if(file==='account')Object.assign(req.headers,{origin:'https://'+live,'content-type':'application/json'});
   await require('./api/'+file)(req,{setHeader(){},status(s){code=s;return this},json(){}});
   assert.equal(code,403)
  }
 }
 console.log('Preview client independent from live socket, account handlers and progress storage')
})()
const verify=require('./release-gate.cjs');
(async()=>{
 const sha='7'.repeat(40),stage={branch:'staging',environment:'staging',commit:sha};
 const ok=value=>async()=>Response.json(value);
 await verify(sha,ok(stage));
 for(const invalid of [{...stage,environment:'production'},{...stage,commit:'0'.repeat(40)},{...stage,branch:'main'}])
  await assert.rejects(verify(sha,ok(invalid)),/not serving/);
 await assert.rejects(verify(sha,async()=>Response.redirect('https://daggeronline.com',307)),/manifest HTTP/);
 const row=(id,state)=>({creator:{login:'vercel[bot]'},context:'Vercel – knightarena',
  target_url:'https://vercel.com/kerem-projects/knightarena/'+id,state});
 const protectedStage=(rows,ref=sha)=>async url=>url.includes('vercel.app')?new Response('',{status:401}):url.includes('git/ref')?
  Response.json({object:{sha:ref}}):Response.json(rows);
 const current=row('production','pending'),passed=row('preview','success');
 await verify(sha,protectedStage([current,passed]));
 for(const rows of [[current],[current,row('preview','failure'),passed],
  [{...passed,context:'Vercel – another'}],[{...passed,creator:{login:'someone'}}]])
  await assert.rejects(verify(sha,protectedStage(rows)),/not passed/);
 await assert.rejects(verify(sha,protectedStage([passed],'8'.repeat(40))),/not passed/);
 console.log('Release gate rejects stale, unverified and production redirects')
})()
