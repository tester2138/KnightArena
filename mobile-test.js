const vm=require('node:vm'),assert=require('node:assert/strict'),fs=require('node:fs');
const {runtime}=require('./locale-build.cjs');
const read=f=>fs.readFileSync(f+'.js','utf8');
const stick={getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),firstElementChild:{style:{}}};
const hud={classList:{remove(){},contains:()=>false},setPointerCapture(){}};
const ctx={document:{documentElement:{}},navigator:{userAgent:'iPhone',languages:['de-DE','ar-AE']},assert,$:id=>id==='stick'?stick:hud};
vm.runInNewContext(runtime+'\n'+read('mobile')+`
assert.equal(kaLocale,'de');
assert.equal(preferredLanguage(null,['ja-JP']),'ja');
assert.equal(preferredLanguage('tr',['en-US']),'tr');
assert.equal(preferredLanguage(null,['pt-BR']),'pt-BR');
assert.equal(phone,true);
let notifyInput=null,drag=false,yaw=0,pitch=.4,panel='',duel=null,me={dead:false},queue=[],enqueue=k=>queue.push(k),picked=false,pickUnder=()=>picked=true;
pad.stick=1;
moveStick({pointerId:1,clientX:50,clientY:-80});
assert.equal(pad.z,1);
const b={setPointerCapture(){}};
bindAbility(b,0);b.onpointerdown({pointerId:2});
beginLook({pointerId:3,clientX:80,clientY:100});
moveLook({pointerId:3,clientX:90,clientY:500});
assert.equal(pitch,1.12);
endTouch({pointerId:3,type:'pointerup'});
assert(!picked&&pad.attack&&pad.z===1&&!drag);
endTouch({pointerId:2,type:'pointercancel'});
assert(!pad.attack&&pad.z===1);
for(let i=1;i<7;i++){bindAbility(b,i);b.onpointerdown({pointerId:4})}
assert.equal(queue.join(''),'0123456');
moveStick({pointerId:1,clientX:100,clientY:100});
assert(Math.abs(Math.hypot(pad.x,pad.z)-1)<.0001);
releasePad();assert(!pad.x&&!pad.z&&!pad.attack&&!drag);
beginLook({pointerId:5,clientX:8,clientY:9});endTouch({pointerId:5,type:'pointerup'});assert(picked);
`,ctx);
for(const userAgent of ['iPad','Macintosh','Android 12 Tablet','Windows NT']){
 assert.equal(vm.runInNewContext(read('mobile')+'\nphone',{navigator:{userAgent,maxTouchPoints:5},screen:{width:1024,height:768}}),false)
}
console.log('OK phone, locale fallback, joystick, seven skills, camera, concurrent touches and cancellation')
