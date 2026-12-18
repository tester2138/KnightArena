const assert=require('node:assert/strict');
require('vm').runInNewContext(require('fs').readFileSync('targeting.js','utf8')+`
let uid=1,time=0,target=0,pursuit={id:0},me={id:1,threat:4,threatTime:4},w={players:[me,{id:2,x:1},{id:3,x:2},{id:4,x:3},{id:5,x:30},{id:6,x:0,kind:2}]},dist=(a,b)=>b.x;
function tab(){choose(true);pursuit.id=target;return target}
assert.deepEqual([tab(),tab(),tab(),tab()],[4,2,3,4]);
w.players[2].x=.5;
assert.deepEqual([tab(),tab(),tab()],[2,3,4]);
time+=3;me.threat=5;assert.equal(tab(),3);
w.players[1].dead=1;w.players[3].peace=2;
assert.equal(tab(),5);choose();assert.equal(target,3);
w.players[2].dead=w.players[4].dead=1;assert.equal(tab(),0)
`,{assert});
console.log('OK: three nearest, attacker priority, changing distances, expiry, dead and protected')
