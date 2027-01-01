// Spire creatures use local joint coordinates. +Z faces the target.
// Footfall phases alternate per leg pair. Wind-up and recovery use server time.
const spireBursts=[];
let spireOnline=false,spirePractice=null;
function spireBurst(e){
 spireBursts.push({...e,at:time});
 if(spireBursts.length>20)spireBursts.shift();
 if(e.zones.some(([x,z])=>hypot(me.x-x,me.z-z)<5))tone(100+Spire.get(e.beast).floor*17,.28,.044,'triangle',43)
}
function spireModel(p,d){
 const b=Spire.get(p.beast),r=b.rig,f=b.floor,k=b.rank,low=d>26||idx>11000000;
 const t=time+p.id*.73,gait=t*8,walk=p.run?1:0;
 const cast=p.warning?beastClamp(1-(p.warning.end-w.time)/p.warning.span):0;
 const last=spireBursts.find(e=>e.from===p.id),swing=last?max(0,1-(time-last.at)*3):0;
 const fall=p.dead?beastClamp((6-p.dead)/.65):0;
 const c=cos(p.yaw),s=sin(p.yaw),size=(.94+k*.054)*(f===4?1.19:1)*(1-fall*.72);
 const P=(x,y,z)=>[p.x+(x*c+z*s)*size,(y-fall*.44)*size,p.z+(z*c-x*s)*size];
 const base=p.hit?'#fff4d4':b.base,trim=b.trim,glow=b.light,bone=f===7?'#fffcdf':'#dfc49d';
 const seg=(a,u,h,l,color=base,g=0,n=low?4:6)=>rod(P(...a),P(...u),h*size,l*size,color,g,n);
 const gem=(x,y,z,h,color=glow,g=1.3)=>{
  seg([x,y-h*1.35,z],[x,y,z],0,h,color,g);
  seg([x,y,z],[x,y+h*1.35,z],h,0,color,g)
 };
 const arc=(x,y,z,radius,tilt,rot,color)=>{
  const n=low?10:22;
  const at=a=>[x+radius*cos(a),y+radius*sin(a)*cos(tilt),z+radius*sin(a)*sin(tilt)];
  for(let i=0;i<n;i++)seg(at(rot+TAU*i/n),at(rot+TAU*(i+.93)/n),.026,.02,color,.75,3)
 };
 const insect=f===2,quad=['wolf','spine','hound','drake','dragon','wyrm','gargoyle'].includes(r);
 const wing=f===5&&r!=='lantern'||f===6||r==='angel'||r==='throne';
 const hover=f===5||f===7;
 const y=(quad?.91:insect?.74:1.39)+(hover?.28+.12*sin(t*3):.05*sin(t*3)+walk*.08*cos(2*gait))-cast*.18;
 const broad=f===4||r==='scarab'||r==='shield',width=broad?.6:quad?.36:.33;
 const sides=[-1,1];
 if(r==='orrery'){
  gem(0,y,0,.55,trim,.35);gem(0,y,.44,.19);
  for(let j=0;j<3;j++)arc(0,y,0,.85+j*.16,t*.8+j*1.15,t,glow);
  for(let j=0;j<6;j++)gem(cos(t+j*TAU/6),y+sin(2*t+j)*.47,sin(t+j*TAU/6),.11);
  return
 }
 if(quad||insect){
  seg([0,y,-.88],[0,y,.54],width*.8,width*1.2,base);
  seg([0,y,.12],[0,y+.12,.72],width*1.36,width*.9,trim);
  for(const side of sides)for(let i=0,n=insect?(r==='spider'?4:3):2;i<n;i++){
   const z=.52-i*1.12/(n-1),phase=gait+Math.PI*i+(side<0?Math.PI:0);
   const knee=[side*(insect?1.02:.37),y*(insect?1.22:.56),z+(insect?.32:i?.18:-.16)+walk*.22*sin(phase)];
   const foot=[side*(insect?1.36:.41),.055+walk*.33*max(0,cos(phase)),z*1.4+walk*.38*sin(phase)];
   seg([side*.16,y,z],knee,.18,.125,trim);seg(knee,foot,.126,insect?0:.09,base);
   if(!low){gem(...knee,.072);if(quad)seg(foot,[foot[0],foot[1],foot[2]+.29],.114,0,bone)}
  }
  const neck=r==='wyrm'?6:3;
  let joint=[0,y,.44];
  for(let j=1;j<=neck;j++){
   const point=[.12*sin(t*2+j*.58),y+j*(r==='wyrm'?.23:.113)+cast*.33,joint[2]+.18];
   seg(joint,point,.27,.22,j%2?trim:base);joint=point
  }
  const [x,h,z]=joint;
  seg(joint,[x,h-.1,z+.55],.28,.117,base);
  for(const side of sides){
   gem(x+side*.155,h+.05,z+.26,.057);
   seg([x+side*.14,h+.12,z],[x+side*.31,h+.53,z-.26],.13,0,bone);
   if(insect){
    const joint=[side*.93,y+.21+cast*.48,.94];
    seg([side*.21,y,.32],joint,.15,.24,trim);
    for(const j of sides)seg(joint,[side*(.85+j*.19),y+(r==='mantis'?1.2:.14),1.66+swing*.48],.18,0,j===1?glow:base,.24)
   }
  }
  let tail=[0,y,-.77];
  for(let j=0;j<6;j++){
   const high=r==='scorpion',v=[.34*sin(t*3-j*.56),y+(high?.34*(j+1):.18*sin(j*.93+t)),tail[2]+(high?-.43*cos(j*.63):-.23)];
   seg(tail,v,.17-j*.021,.15-j*.021,j%2?trim:base);tail=v
  }
  if(r==='scorpion')seg(tail,[tail[0],tail[1]-.31,tail[2]+.57],.19,0,glow,.8);
  if(r==='spider')gem(0,y+.45,-.37,.49,glow,.5);
  for(let i=0;i<(low?3:8);i++)seg([0,y+.16,.6-i*.2],[.16*sin(i*3),y+(r==='spine'?1.1:.6)+.21*cos(i*1.6),.19-i*.2],.16,0,f===3?glow:trim,.28);
  if(r==='scarab'||r==='beetle')for(const side of sides)seg([side*.2,y,.36],[side*(r==='scarab'?.72:.41),y+.44,-.98],.39,.04,trim)
 }else{
  const waist=[0,y-.48,0];
  seg(waist,[0,y+.21,0],width*.63,width,base);
  seg([0,y-.11,0],[0,y+.25,0],width*.81,width*1.1,trim);
  gem(0,y+.08,width,.14);
  for(const side of sides){
   const v=side*sin(gait)*walk;
   const knee=[side*.23,y*.4,.12+v*.24],foot=[side*.27,.1+max(0,side*cos(gait))*walk*.26,.48*v];
   if(hover||r==='staff'){
    for(let i=0;i<3;i++)seg([side*.15,y-.17,0],[side*(.33+i*.13),y-1.36+.15*sin(t*3+i),-.16-i*.25],.25,.012,i===1?trim:base)
   }else{
    seg(waist,knee,.19,.145,base);seg(knee,foot,.176,.11,trim);
    seg(foot,[foot[0],foot[1],foot[2]+.34],.124,.06,base)
   }
   const shoulder=[side*width,y+.19,0],elbow=[side*(width+.19),y-.14+cast*.44,-.17-v*.22];
   const hand=[side*(width+.28),y-.28+cast*.91-swing*.19,.46+v*.09+swing*.7];
   seg(shoulder,elbow,.158,.122);seg(elbow,hand,.17,.094,trim);
   gem(...shoulder,broad?.325:.2,base,0);gem(...hand,r==='fist'?.31:.116,trim,.1);
   if(!low)for(let i=0;i<3;i++)seg(shoulder,[side*(width+.31+i*.08),y+.61-i*.11,-i*.12],.128,0,i===0?glow:trim,.18);
   if(side===-1&&r==='shield'){seg([-.49,y-.69,.56],[-.49,y+.46,.56],.32,.53,trim);gem(-.49,y,.99,.23)}
   if(side===1&&!['fist','moth','swarm','seraph','throne','crag'].includes(r)){
    const [x,h,z]=hand,tip=[x,h+1.1-swing*.96,z+.16+swing*.88];
    seg([x,h-.76,z-.16],tip,.055,.046,bone);
    if(['hammer','mace','anvil'].includes(r))seg([x-.36,tip[1],tip[2]],[x+.36,tip[1],tip[2]],.25,.32,trim);
    else if(['staff','lantern','eclipse','crown'].includes(r)){gem(...tip,.19);arc(...tip,.32,.3,t,trim)}
    else if(r==='bow')for(const j of sides)seg(hand,[x,h+j*.94,z-.39],.078,.02,trim);
    else if(r==='axe'||r==='scythe')for(const j of sides)seg(tip,[x+j*(r==='axe'?.53:.81),tip[1]-.3,tip[2]+.3],.19,0,bone);
    else seg(tip,[x,tip[1]+.61,tip[2]+.39],.14,0,glow,.7)
   }
  }
  seg([0,y+.23,0],[0,y+.67,.04],.26,.19,base);
  seg([-.19,y+.48,.21],[.19,y+.48,.21],.047,.03,glow,1.6);
  for(const side of sides)seg([side*.146,y+.53,0],[side*(r==='bull'?.58:.29),y+.99,r==='bull'?.61:-.24],.11,0,bone);
  if(r==='crag'||r==='crown')for(let j=-3;j<=3;j++)seg([0,y+.4,-.13],[j*.26,y+1.42-.19*Math.abs(j),-.31],.16,0,glow,.48)
 }
 if(wing)for(const side of sides){
  const flap=sin(t*(f===5?5:3)+k)*.42+cast*.63;
  const root=[0,y+.18,-.21],joint=[side*.98,y+1+flap,-.58],n=low?4:9;
  seg(root,joint,.12,.058,trim);
  for(let j=0;j<n;j++){
   const u=j/(n-1),edge=[side*(2.14-u*1.15),y+1.35-2.25*u+flap*(1.6-u),-.96+.36*sin(t*3+u)];
   const a=j<2?joint:[side*(1-u),y+.98-u*.77+flap,-.51];
   seg(a,edge,f===6?.14:.19,0,j%3?trim:f===7?bone:glow,j%3?.05:.52,4);
   if(f===6)triangle(P(...root),P(...a),P(...edge),base,.09)
  }
  if(r==='seraph'||r==='throne')for(let i=0;i<2;i++)seg(root,[side*(1.4+i*.5),y+2-i*3+flap,-.81],.22,0,bone)
 }
 if(r==='swarm')for(let i=0;i<5;i++)gem(1.3*cos(t*2+i),y+.5+sin(t*4+i),sin(t*2+i),.105);
 if(f===7){
  if(r==='eclipse')seg([0,y+1,-.56],[0,y+1,-.5],.75,.75,'#100c20',0,22);
  arc(0,y+1,-.47,r==='eclipse'?.8:.56,r==='throne'?t:0,t,glow)
 }
}
function drawSpire(){
 const b=Spire.floors[w.contest.floor-1];
 // Concentric buttresses beyond the playable radius leave every path clear.
 for(let j=0;j<20;j++){
  const a=TAU*j/20,x=50*sin(a),z=50*cos(a),h=12+b.floor*1.4;
  if((x-eye[0])*fw[0]+(z-eye[2])*fw[2]<-5)continue;
  const at=(u,y)=>[50*sin(a+u),y,50*cos(a+u)];
  rod(at(0,0),at(0,h),1.85,1,b.base,0,8);
  for(const v of [-1,1])rod(at(0,h*.65),at(v*TAU/40,h+.2),1.29,.46,b.trim);
  rod(at(0,h),at(0,h+5),.93,0,b.light,.6);
  rod([x*.96,2,z*.96],[x*.96,h*.73,z*.96],.14,.05,b.light,.91)
 }
 for(const r of [8,23,40,48])ring(0,0,r,b.trim,.064,84,.073);
 for(const p of w.players){
  if(p.kind!==5||p.dead&&p.dead<5.35)continue;
  const d=dist(me,p);
  if(!p.dead)visibleOrder.push(p);
  if((p.x-eye[0])*fw[0]+(p.z-eye[2])*fw[2]<-3||d>62||idx>13100000)continue;
  spireModel(p,d)
 }
}
function spireEffects(){
 for(const p of w.players){
  if(!p.warning)continue;
  const u=beastClamp(1-(p.warning.end-w.time)/p.warning.span);
  for(const [x,z,r,h] of p.warning.zones){
   ring(x,z,r,'#ff4836',.103,24,.095);
   if(h)ring(x,z,h,'#ffcc69',.099,24,.08);
   ring(x,z,h+(r-h)*u,'#fff2b4',.11,24,.083)
  }
 }
 for(let j=spireBursts.length-1;j>=0;j--){
  const e=spireBursts[j],u=(time-e.at)/.54;
  if(u>=1){spireBursts.splice(j,1);continue}
  const b=Spire.get(e.beast);
  for(const [x,z,r,h] of e.zones){
   ring(x,z,h+(r-h)*u,b.light,.18,18,.24*(1-u));
   const n=r<1.5?3:9;
   for(let i=0;i<n;i++){
    const a=i*TAU/n+u*.51,l=r*(.5+u*.5),v=sin(Math.PI*u)*(1.78+.48*cos(i*2));
    rod([x+l*sin(a),.12,z+l*cos(a)],[x+1.22*l*sin(a),.12+v,z+1.22*l*cos(a)],.17*(1-u),0,b.light,1.6,4)
   }
  }
 }
}
function resetSpire(){
 spireBursts.length=0;
 $('spireDoor')?.remove();$('spireMeter')?.remove();
 if(w?.mode==='city'&&(spireOnline||spirePractice)){
  $('hud').insertAdjacentHTML('beforeend','<button id="spireDoor" dir="ltr">♜　TOWER</button>');
  $('spireDoor').onclick=()=>{
   const dlg=$('passage');
   if(dlg.open||crossingGate)return;
   stopTown();
   dlg.innerHTML='<small>♜　 TOWER　 /　 PvPvE</small><h2 id="gateTitle">Cinder Watch</h2><p>7 × 5　 ·　 ⚔ 18 = 1 KP</p><p>'+kpText('Son vuruşla ilerle. Ölünce katın korunur. Şehre dönüş veya kopma sayacı sıfırlar.','Land the last hit to climb. Death keeps your floor. Leaving or disconnecting resets your run.','تقدم بالضربة الأخيرة. تحتفظ بطابقك بعد الموت. تنتهي الجولة بالمغادرة أو انقطاع الاتصال.')+'</p><button id="joinGate">'+kaUI.join+'</button><button id="stay">'+townCopy[7]+'</button>';
   $('stay').onclick=()=>dlg.close();
   $('joinGate').onclick=()=>{dlg.close();(spirePractice||travelTo)?.({mode:'tower'})};
   dlg.showModal()
  }
 }
 if(w?.mode!=='tower')return;
 const b=Spire.floors[w.contest.floor-1];
 $('hud').insertAdjacentHTML('beforeend','<section id="spireMeter" dir="ltr" style="--ember:'+b.light+'"><strong>♜ '+b.floor+'/7　'+b.title+'</strong><div role="progressbar" aria-label="TOWER" aria-valuemin="0" aria-valuemax="'+b.goal+'"><i></i></div><span></span><button hidden>↑　'+(b.floor+1)+'/7</button></section>');
 const button=$('spireMeter').querySelector('button');
 button.onclick=()=>{if(Spire.ready(w,me)&&!crossingGate)(spirePractice||travelTo)?.({mode:'tower'})};
 spireHUD()
}
function spireHUD(){
 if(w.mode!=='tower')return;
 const el=$('spireMeter');
 if(!el)return;
 const {floor,counts}=w.contest,b=Spire.floors[floor-1],n=counts[uid]||0;
 const key=n+'-'+!!me.dead;
 if(el.dataset.draw===key)return;
 el.dataset.draw=key;
 const bar=el.querySelector('div'),laps=Math.floor(n/b.goal),v=floor===7?n%b.goal:min(n,b.goal);
 bar.setAttribute('aria-valuenow',v);bar.firstChild.style.width=(100*v/b.goal)+'%';
 updateText(el.querySelector('span'),(floor===7?'↻ '+laps+'  ':'')+'⚔ '+v+'/'+b.goal+'　 ·　'+n%b.rate+'/'+b.rate+' KP');
 el.querySelector('button').hidden=!Spire.ready(w,me)
}
