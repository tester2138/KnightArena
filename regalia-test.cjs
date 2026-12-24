'use strict';
// Exercise the shipped handlers with independent pointer IDs, without a browser dependency.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const nodes=new Map(),handlers={},trace=[];
function $(id){
 if(!nodes.has(id))nodes.set(id,{
  classList:{toggle(){},add(){},remove(){},contains(){return false}},
  addEventListener(){},insertAdjacentHTML(){},setAttribute(){},append(){},setPointerCapture(){},
  replaceChildren(){this.innerHTML=""},querySelector:$,children:[],firstElementChild:{style:{}},scrollTop:42,
  getBoundingClientRect:()=>({left:12,top:215,width:92,height:92})
 });
 return nodes.get(id)
}
const env={
 tone(){},$,trace,assert,handlers,kaLocale:'tr',navigator:{userAgent:'iPhone'},
 addEventListener:(k,f)=>handlers[k]=f,document:{documentElement:$('root'),body:$('body'),createElement:$,addEventListener(){}},
 getComputedStyle:()=>({left:'10px',right:'10px'}),requestAnimationFrame:fn=>fn(),
 innerWidth:568,performance,setTimeout:()=>1,focusHunt(){},follow(){},notifyInput(){},
 kpText:s=>s,cost:n=>n+' KP',huntVictory(){},esc:x=>x,
 uid:42,me:{kills:3,assists:2,deaths:0},panel:'',duel:null,queue:[],keys:{},jumpQueued:false,
 pitch:.4,yaw:0,drag:false,target:1,choose(){env.target++},requestJump(){env.jumpQueued=true},
 enqueue:i=>env.queue.push(i),pickUnder(){assert.fail('camera drag targeted a player')}
};
const source=['mobile.js','battle-feed.js'].map(name=>fs.readFileSync(name,'utf8')).join('\n;\n');
vm.runInNewContext(source+`
setupPhone();
const touch=(pointerId,clientX,clientY,type='pointerdown')=>({pointerId,clientX,clientY,type});
$('stick').onpointerdown(touch(1,58,261));
$('stick').onpointermove(touch(1,58,152,'pointermove'));
assert.equal(pad.z,1);
trace.push('stick 1: forward');
beginLook(touch(2,250,208));
$('hud').onpointermove(touch(2,488,238,'pointermove'));
assert(drag&&yaw<0);
for(let i=0;i<7;i++){
 const b=$('skill'+i);
 bindAbility(b,i);
 b.onpointerdown(touch(2,488,238)); // crossing the skill with the look finger
 assert.equal(queue.length,i);
 b.onpointerdown(touch(3,0,0));
 assert(pad.z===1&&drag&&queue.length===i+1);
 handlers.pointerup(touch(3,0,0,'pointerup'));
 trace.push('skill '+(i+1)+' | moving + camera | actions '+queue.length)
}
assert.equal(queue.join(''),'0123456');
handlers.pointerup(touch(2,488,238,'pointerup'));
$('leap').onpointerdown(touch(4,57,182));
$('swapTarget').onpointerdown(touch(5,536,286));
assert(jumpQueued&&target===2&&pad.z===1&&!drag&&!pad.attack);
trace.push('jump + target 2 | moving');
handlers.orientationchange();
assert(!jumpQueued&&!pad.z&&!pad.attack&&pad.stick===null&&target===2&&queue.length===0);
trace.push('rotate | idle | target 2');
const events=Array.from({length:5},(_,i)=>({killId:'test'+i,from:i<3?uid:2,victim:'A',assists:i<3?[]:[{id:uid,name:'K'}]}));
events.forEach(reportDeath);
reportDeath(events[3]);
awardReceipts(events.slice(1));
drawHistory();
assert.equal(reports.length,5);
assert($('section').innerHTML.includes('+8 KP')&&$('section').innerHTML.includes('+3 KP'));
assert.equal($('div').innerHTML.match(/Kaydediliyor/g).length,1);
$('chronicle').open=true;
awardReceipts(events);awardReceipts(events);
assert($('section').innerHTML.includes('+11 KP'));
assert(!$('div').innerHTML.includes('Kaydediliyor'));
assert.equal($('div').scrollTop,42);
assert.equal($('div').innerHTML.match(/<article>/g).length,5);
assert.equal(salutes.length,1);
playSalute();
assert($('salute').innerHTML.includes('+9 KP'));
assert($('salute').innerHTML.includes('<em>+9</em><div>KILL POINTS</div>'));
assert.equal($('sup').hidden,true);
for(let i=1;i<=15;i++){
 const medal=commendation({step:i*5100,pvpStreak:i});
 if(i%3===0)assert.equal(medal.title,['','KILLING SPREE','UNSTOPPABLE','DOMINATING','LEGENDARY','GODLIKE'][i/3])
}
const first=commendation({step:78000,pvpStreak:1});
assert.equal(first.burst,1);
assert.equal(first.title,'SON VURUŞ');
assert(first.personal);
assert.equal(commendation({step:78100,hunt:30}).title,'BOSS SLAYER');
assert.equal(commendation({step:78200,pvpStreak:2}).title,'DOUBLE KILL');
for(let i=1;i<=3;i++)reportDeath({killId:'triple'+i,assists:[],step:90000,pvpStreak:i,from:uid,victim:'Player'+i});
playSalute();
assert($('salute').innerHTML.includes('KILLING SPREE'));
for(let i=1;i<=3;i++)assert($('salute').innerHTML.includes('Player'+i));
assert.equal($('sup').hidden,false);
assert($('salute').innerHTML.includes('TRIPLE KILL'));
reportDeath({killId:'fourth',assists:[],step:95100,pvpStreak:4,from:uid,victim:'Atlas'});
playSalute();
assert($('salute').innerHTML.includes('<strong><bdi>Atlas</bdi></strong>'));
assert($('salute').innerHTML.includes('SERİ ×4'));
assert($('salute').innerHTML.includes('<em>+3</em><div>KILL POINTS</div>'));
assert(!$('sup').hidden);
awardReceipts([{killId:'fourth'}]);assert($('sup').hidden);
assert(!$('salute').innerHTML.includes('KILLING SPREE'));
assert.equal(commendation({step:101000,pvpStreak:5,bounty:2}).title,'KINGSLAYER');
`,env);
console.log(trace.join('\n'));
console.log('OK pending and confirmed awards, duplicate messages, rotation and touch isolation');
const {citizens,world}=require('./arena');
const board=require('./kp-session').standings({});
const city=world('city').w.players,siege=world('siege').w.players;
assert.equal(citizens.length,20);
for(const p of citizens){
 const page=board.page({},{tab:'life',search:p.name.toUpperCase()});
 assert(page.found>0);
 const row=page.rows[page.found-1-page.page*10];
 assert.equal(row.botId,p.botId);
 assert.equal(row.level,p.level);
 assert.equal(city.find(q=>q.botId===p.botId).level,row.level);
 for(const q of siege.filter(q=>q.botId===p.botId))assert.equal(q.level,row.level)
}
console.log('OK 20 rank searches and levels across city, siege and leaderboard');
{
 const g=world('arena'),a=g.add('Dawn',2);
 for(let i=0;i<6;i++){
  g.hit(a,g.w.players[i],20000,0);
  assert.equal(g.w.events.at(-1).pvpStreak,i+1)
 }
 g.hit(g.w.players[7],a,20000,0);
 assert.equal(a.pvpStreak,0)
}
