function fixture(){
const params=new URLSearchParams(location.search),mode=params.get('scene')||'siege',bench=params.has('bench');
const say=data=>fetch('/result',{method:'POST',body:JSON.stringify([location.search,innerWidth,innerHeight,data])});
window.addEventListener('error',e=>say(e.message));
screenPrefs.rate=60;screenPrefs.width=1366;resize();
mute=true;selected=3;cancelDemo();chooseClass(3);
wallet.wallet='1567890';wallet.lifetime='1570000';wallet.level=Atlas.levels.filter(t=>t<=1570000).length;kaReady=true;
game=world(mode);w=game.w;me=game.add(kaLocale==='ar'?'فارسالشمالالعظيم':'KnightofTheNorth',3);uid=me.id;me.team=1;game.spawn(me);me.level=12;me.peace=0;
resetRoom();
if(w.war){prepareValley();$('hud').classList.add('warring')}
if(inTown())prepareTown();
$('menu').hidden=true;$('hud').hidden=false;skillBelt();yaw=me.yaw;
function reportsDemo(){
for(let i=0;i<5;i++)reportDeath({step:i,killId:'d'+i,from:i<3?uid:77,victim:['Suna','Ayla','Flint','Vega','Ember'][i],killer:i<3?me.name:'Aras',assists:i<3?[{id:34,name:'Eren'},{id:10,name:'Khan'}]:[{id:uid,name:me.name}]});
awardReceipts(['d1','d2','d3','d4','d1'].map(killId=>({killId})));me.kills=3;me.assists=2
}
if(inTown()||mode==='city'){if(params.has('shop')){online=true;me.x=townPlan.vendor.x;me.z=townPlan.vendor.z+1;toggle('shop')}if(params.has('rank'))renderCourt({rows:citizens.slice(0,10).map((p,i)=>({...p,kp:1234567-i})),tab:'life',page:0,pages:3,mine:4,total:21,found:4});return}
if(mode==='arena')for(let i=0;i<7;i++)game.add(citizens[i].name,i%4,1);
const squad=w.players.filter(p=>p.kind===1).slice(0,8);
squad.forEach((p,i)=>{p.x=(i%4-1.5)*2.25;p.z=i<4?-3:1;p.team=i<4?-1:1;p.peace=0;p.run=true;p.yaw=i<4?0:Math.PI});
me.z=9;me.x=0;me.hp=94;me.shield=1;me.run=true;yaw=Math.PI;target=squad[1].id;
if(w.war)game.front.gates.forEach((p,i)=>p.hp=p.maxHP*(i?.63:.84));
reportsDemo();if(params.has('history'))$('chronicleBtn').click();
let start,prev,frames=[],iter=0,step=0,stalls=[];
const costs={};
 if(bench&&params.has('profile')){
  const wrap=(name,fn)=>(...args)=>{
   const start=performance.now();
   const result=fn(...args);
   const ms=performance.now()-start;
   const samples=costs[name]??={max:0,above50:0};
   samples.max=Math.max(samples.max,ms);if(ms>50)samples.above50++;
   return result
  };
  hud=wrap('hud',hud);heraldLabels=wrap('labels',heraldLabels);drawBattle=wrap('scene',drawBattle)
 }
if(bench&&PerformanceObserver.supportedEntryTypes.includes('longtask'))new PerformanceObserver(l=>{for(const e of l.getEntries())stalls.push(Math.round(e.duration))}).observe({type:'longtask'});
if(params.has('measure'))setTimeout(()=>{
 const a=[...document.querySelectorAll('#skills button,#swapTarget,#stick,#leap')].map(e=>e.getBoundingClientRect());
 const overlap=a.some((p,i)=>a.slice(i+1).some(q=>q.left<p.right&&p.left<q.right&&q.top<p.bottom&&p.top<q.bottom));
 say({overlap,rects:a.map(p=>[p.x,p.y,p.width,p.height]),ua:navigator.userAgent});
},120);
window.onScene=now=>{
 start??=now+2500;
 const t=(now-start)/1000;
 if(t>=0&&bench&&iter<3){
  if(prev)frames.push(now-prev);
  prev=now;
  if(t>=60){
   const sorted=frames.slice().sort((a,b)=>a-b);
   say({run:++iter,n:frames.length,p95:sorted[Math.ceil(.95*sorted.length)-1],slow:frames.filter(n=>n>50).length,peak:sorted.at(-1),costs,stalls:stalls.splice(0),W,H,hidden:document.hidden});
   for(const name in costs)delete costs[name];
   frames=[];prev=0;start=now
  }
 }
 if(t<0||bench){
  me.x=1.2*Math.sin(t*2);me.air=Math.max(0,.72-(Math.abs(t)%2));
  squad.forEach((p,i)=>{p.z=(i<4?-3:1)+1.3*Math.sin(t*1.8+i);p.hp=(.6+.25*Math.cos(i+t))*classes[p.c][2]});
  if(t>step*.9){
   const k=step%7;target=squad[step%4].id;step++;
   attacks[me.id]={from:uid,k,t:time,windup:true,yaw:Math.PI};
   me.cd[k]=1.6;
   if(w.war)game.front.gates[0].hp-=70;
   if(step%4===1)message(kaText('Menzil dışında'),.7)
  }
  me.cd=me.cd.map(v=>Math.max(0,v-.017))
 }
 if(!bench){message(kaText('Menzil dışında'),.4);me.cd[3]=2.7}
 for(const e of reports)e.at=performance.now()
}
}
