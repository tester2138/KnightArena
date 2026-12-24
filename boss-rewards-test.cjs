// Drive the real encounter, then compare the HUD receipt with the server payout.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const Wilds=require('./wildlands'),{world}=require('./arena');
const feed=fs.readFileSync('battle-feed.js','utf8');
function render(uid,events){
 const nodes=new Map(),$=id=>{
  if(!nodes.has(id))nodes.set(id,{replaceChildren(){this.innerHTML=''},querySelector:$});
  return nodes.get(id)
 };
 const env={uid,events,Wilds,assert,performance,kaLocale:'tr',document:{hidden:true},
  $,setTimeout:()=>1,esc:s=>s,kpText:s=>s,huntVictory(){}};
 vm.runInNewContext(feed+`
 for(const e of events){reportDeath(e);reportDeath(e)}
 const out=[];
 while(salutes.length){
  playSalute();
  assert.equal($('sup').hidden,false);
  awardReceipts(activeSalute.list);
  assert.equal($('sup').hidden,true);
  out.push($('salute').innerHTML)
 }
 globalThis.results=out`,env);
 return env.results
}
for(const b of Wilds.beasts){
 const g=world('siege'),q=g.front.wild.hosts[b.id-1];
 const hunter=name=>{
  const p=g.add(name,2);g.bind(p,name);p.team=1;g.spawn(p,true);
  return Object.assign(p,{x:q.x,z:q.z+9,peace:0})
 };
 const finisher=hunter('Finisher'),helper=hunter('Hunter');
 let paid;
 g.onDeath(e=>paid=e);
 g.hit(helper,q,5,0);g.hit(finisher,q,q.hp,0);
 const kill=g.w.events.find(e=>e.killId);
 assert.equal(kill.victim,b.name);assert.equal(kill.hunt,b.kp);
 for(const [person,label,n] of [[finisher,'BOSS SLAYER',b.kp],[helper,'BOSS ASSIST',1]]){
  const rewards=render(person.id,[kill]);
  assert.equal(rewards.length,1);
  const html=rewards[0];
  assert(html.includes(label)&&html.includes('<bdi>'+b.name+'</bdi>'));
  assert(html.includes('--metal:'+b.light));
  assert.equal(paid.rewards.find(r=>r.id===person.name).amount,n);
  assert(html.includes('<em>+'+n+'</em><div>KILL POINTS</div>'))
 }
 assert.equal(render(-1,[kill]).length,0);
 const trail={...kill,hunt:1,killId:'trail'};
 assert.equal(render(finisher.id,[kill,trail,{...kill,killId:'second'}]).length,3);
 assert(!render(finisher.id,[trail])[0].includes('BOSS'))
}
console.log('10 boss names, finisher and assist receipts, duplicates, spectator and wildlife separation OK')
