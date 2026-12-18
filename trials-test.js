const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=['arena','trials'].map(s=>fs.readFileSync(__dirname+'/'+s+'.js','utf8')).join('\n;\n');
vm.runInNewContext(source+`
let record={times:[0,0,0,0,0],pet:0,perfect:0};
const stay={x:0,z:0,yaw:Math.PI};
for(let i=0;i<5;i++){
 let game=world(),p=game.add('hero',0),t=trial(game,p,i);
 assert.equal(game.w.players.length,2);
 for(let j=0;j<100&&!t.cast;j++)t.step(.04,stay);
 assert.equal(t.cast.type,i);
 let q=t.cast.zones[0];
 p.x=q.x;p.z=q.z+(q.inner?5:0);
 assert(t.cast.zones.some(z=>unsafe(z,p)));
 const hp=p.hp;
 while(t.cast.left>.23)t.step(.04,stay);
 assert(t.evade(stay));assert(!t.evade(stay));
 while(t.cast)t.step(.04,stay);
 assert.equal(t.perfect,1);assert(t.stun>0);assert.equal(p.hp,hp);
 for(let j=0;j<200&&!t.cast;j++)t.step(.04,stay);
 assert(t.cast);
 q=t.cast.zones[0];p.x=q.x;p.z=q.z+(q.inner?5:0);
 while(t.cast)t.step(.04,stay);
 assert(p.hp<hp);
 for(let j=0;j<3000&&!t.result;j++)t.step(.04,stay);
 assert.equal(t.result,'lost',[i,p.hp,t.g.hp,t.cycle,t.g.lock,t.g.cd[0],dist(t.g,p)].join(' '));assert.equal(p.np,0);
 for(let c=0;c<4;c++){
  let g=world(),hero=g.add('test',c),battle=trial(g,hero,i);
  for(let j=0;j<1800&&!battle.result;j++){
   let enemy=battle.g,d=dist(hero,enemy),yaw=atan2(enemy.x-hero.x,enemy.z-hero.z);
   let input={yaw,x:d>2.4?sin(yaw):0,z:d>2.4?cos(yaw):0,id:enemy.id};
   if(battle.cast&&battle.cast.left<.19)battle.evade({x:1,z:0});
   if(!hero.lock)input.k=[7,6,5,3,2,1].map(v=>v-1).find(k=>!hero.cd[k]&&d<range(hero,k)+.01);
   battle.step(.04,input);
   assert(hypot(hero.x,hero.z)<=14.001)
  }
  assert.equal(battle.result,'won',i+' '+c);
  assert.equal(hero.np,3);battle.step(.09,stay);assert.equal(hero.np,3)
 }
 record=earnSeal(record,i,14.25,1);
 record=earnSeal(record,i,18.11,0);
 assert.equal(record.times[i],143);assert.equal(record.pet,i+1)
}
assert.equal(record.perfect,5);
`,{assert});
console.log('OK: 5 guardians × 4 classes, 5 warning shapes, perfect evasion, damage, defeat, 3 NP, seals, personal records');
