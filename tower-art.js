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
 const P=(x,y,z)=>{
  const weight=beastClamp((y-.4)*.8);
  const angle=weight*(cast*.3-swing*.6)*([0,4].includes(b.shape)?1:.32);
  const X=x*cos(angle)+z*sin(angle),Z=z*cos(angle)-x*sin(angle)+weight*(swing*.44-cast*.14-p.hit*.78);
  return [p.x+(X*c+Z*s)*size,(y-fall*.44-weight*swing*.24)*size,p.z+(Z*c-X*s)*size]
 };
 const base=p.hit?'#fff4d4':b.base,trim=b.trim,glow=b.light,bone=f===7?'#fffcdf':'#dfc49d';
 const ornate=!low&&d<(phone?10:16);
 const skin=f===2?-22:f===3?-24:f===6?-20:f===5?-27:-23;
 function seg(a,u,h,l,color=base,g=0,n=low?4:6){
  const A=P(...a),B=P(...u),r1=h*size,r2=l*size;
  if(low||g>.4||max(h,l)<.08)return rod(A,B,r1,r2,color,g,n);
  const start=idx,m=color===bone?-26:color===trim&&f!==2?-23:skin;
  const profile=l===0?[[0,r1*.61],[.16,r1],[.48,r1*.77],[1,.001]]:
   [[0,r1*.76],[.15,r1],[.56,(r1+r2)*.55],[.89,r2],[1,r2*.7]];
  lathe(A,B,profile,color,ornate?10:6,-30);
  for(let j=start;j<idx;j+=10){
   geometry[j+6]*=5;geometry[j+7]*=3;geometry[j+9]=m
  }
 }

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
  if(ornate)for(const side of sides){
   // Paired fluted ribs, hinged jaw and swept cheek fins.
   for(let j=0;j<6;j++){
    const z0=.37-j*.18;
    seg([side*.17,y+.28,z0],[side*.39,y-.1,z0-.27],.135,.052,j%2?trim:base);
    seg([side*.24,y+.22,z0],[side*.33,y+.52,z0-.47],.087,0,bone)
   }
   seg([x+side*.11,h-.16,z],[x+side*.095,h-.16-.1*cast,z+.48],.1,.04,trim);
   seg([x+side*.17,h+.08,z+.22],[x+side*.47,h+.27,z-.3],.099,0,trim);
   for(let j=0;j<4;j++)seg([x+side*.125,h-.07,z+j*.08+.16],[x+side*.12,h-.21,z+j*.08+.21],.038,0,bone)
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
   if(ornate){
    // Follow the forearm with a scalloped vambrace. Collar and skirt plates overlap the gait.
    for(let j=0;j<4;j++){
     const A=mix3(elbow,hand,.14+j*.18),B=mix3(elbow,hand,.35+j*.18);
     seg(A,B,.178-j*.009,.157-j*.009,j%2?base:trim);
     seg([side*.04,y+.11-j*.14,width-.012],[side*width*.94,y+.25-j*.14,width*.49],.08,.11,j%2?trim:base);
     seg([side*.09,y+.64,-.1],[side*(.36+j*.046),y+.74+j*.08,-.38],.091,0,j%2?trim:base)
    }
    seg([side*.21,y+.52,.05],[side*.08,y+.29,.23],.126,.038,trim);
    seg([side*.09,y+.64,.096],[side*.23,y+.52,.22],.071,.033,trim);
    seg([0,y+.66,.14],[0,y+.32,.26],.054,.029,bone);
    for(let j=0;j<4;j++){
     const a=side*(.36+j*.68),l=.42+.11*cos(t*3+j);
     const A=[.21*sin(a),y-.31,.21*cos(a)],B=[l*sin(a),y-.84-.07*sin(j),l*cos(a)-walk*.12];
     seg(A,B,.094,.145,j%2?base:trim);
     gem(B[0],B[1],B[2],.044,glow,.51)
    }
    for(let j=0;j<5;j++){
     const h=y+.23-j*.13;
     seg([side*(width+.04),h,-.17],[side*(.52+j*.049),.24+sin(t*2+j)*.12,-.43-j*.11-walk*.24],.14,.024,j%2?base:trim)
    }
   }
   if(side===-1&&r==='shield'){seg([-.49,y-.69,.56],[-.49,y+.46,.56],.32,.53,trim);gem(-.49,y,.99,.23)}
   if(side===1&&!['fist','moth','swarm','seraph','throne','crag'].includes(r)){
    const [x,h,z]=hand,tip=[x,h+1.1-swing*.96,z+.16+swing*.88];
    seg([x,h-.76,z-.16],tip,.055,.046,bone);
    if(r==='mace'){
     gem(...tip,.31,trim,0);
     for(let i=0;i<10;i++)seg(tip,[x+.47*sin(i*TAU/10),tip[1]+.47*cos(i*TAU/10),tip[2]+.16*sin(i*5)],.124,0,bone)
    }else if(['hammer','anvil'].includes(r))seg([x-.36,tip[1],tip[2]],[x+.36,tip[1],tip[2]],.25,.32,trim);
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
   if(j>0){
    const v=(j-1)/(n-1),prev=[side*(2.14-v*1.15),y+1.35-2.25*v+flap*(1.6-v),-.96+.36*sin(t*3+v)];
    triangle(P(...root),P(...prev),P(...edge),f===6?'#60172d':trim,.03);
    if(ornate){
     seg(root,edge,.058,.013,f===7?bone:trim);
     seg(mix3(root,edge,.46),edge,.074,.003,j%2?glow:bone,.16);
     if(f===5&&j%3===0)gem(...mix3(root,edge,.75),.08)
    }
   }
  }
  if(r==='seraph'||r==='throne')for(let i=0;i<2;i++)seg(root,[side*(1.4+i*.5),y+2-i*3+flap,-.81],.22,0,bone)
 }
 if(r==='swarm')for(let i=0;i<5;i++)gem(1.3*cos(t*2+i),y+.5+sin(t*4+i),sin(t*2+i),.105);
 if(f===7){
  if(r==='eclipse')seg([0,y+1,-.56],[0,y+1,-.5],.75,.75,'#100c20',0,22);
  arc(0,y+1,-.47,r==='eclipse'?.8:.56,r==='throne'?t:0,t,glow)
 }
}
// Only one storey resides on the GPU at a time. The hall is not a shadow caster:
// its enclosing roof would otherwise darken every character.
let spireBuffer,spireVertices=0,spireStorey=0;
function spireHall(){
 const b=Spire.floors[w.contest.floor-1];
 if(spireBuffer&&spireStorey===b.floor)return draw(spireBuffer,spireVertices);
 const saved=geometry,prior=idx;
 geometry=new Float32Array(2300000);idx=0;
 const start=idx;
 const block=['#564149','#27433c','#365472','#4a3439','#403150','#382638','#736455'][b.floor-1];
 const slab=['#887371','#588077','#83a3b9','#82625e','#6f6084','#835568','#b9aca3'][b.floor-1];
 const {base,trim,light}=b;
 const P=(a,r,y)=>[r*sin(a),y,r*cos(a)];
 const line=(a,r,R,y,width,c,g)=>rod(P(a,r,y),P(a,R,y),width,width,c,g,4);
 const n=24,step=TAU/n;
 for(let i=0;i<n;i++){
  const a=i*step;
  const at=(v,r,y)=>P(a+step*v,r,y);
  const face=(u,v,r,y,Y,c,g)=>quad(at(u,r,y),at(u,r,Y),at(v,r,Y),at(v,r,y),c,g);
  // Colonnade with a recessed luminous window, pointed archivolts and hanging finials.
  face(-.5,.5,55,-1,31,block,-2);
  face(-.23,.23,54,3,18,light,-3.8);
  for(const s of [-1,1]){
   for(const u of [.07,.22,.36]){
    rod(at(u*s,53,0),at(u*s,53,19),u===.36?.76:.18,.16,trim,-2,7)
   }
   for(const r of [51.6,52.3]){
    const X=(v,h)=>at(s*v,r,h);
    rod(X(.49,0),X(.49,10),1,.69,block,-2,9);
    for(const h of [1,1.7,8.5,9.7,10.2])rod(X(.49,h),X(.49,h+.31),1.06,.99,trim,0,9);
    for(let j=0;j<8;j++){
     const arc=t=>X(.49*(1-t*t),10+9*t);
     rod(arc(j/8),arc((j+1)/8),.58,.56,r<52?trim:block,-2,8)
    }
    rod(X(.48,11.2),X(.42,17.1),.44,.012,trim)
   }
   rod(at(.2*s,51,19),at(0,50.5,15),.09,.09,trim);
   rod(at(.5*s,52,17),at(.15*s,27,28),1.1,.48,block,-2)
  }
  for(const h of [2,18,19.5,23]){
   rod(at(-.5,52.4,h),at(.5,52.4,h),.48,.48,trim,-2,7)
  }
  rod(at(0,50.5,15.6),at(0,50.5,13.4),.75,0,light,.89);
  rod(at(0,50.5,15.6),at(0,50.5,16.7),.75,0,trim);
  face(-.5,.5,51,-1,1.9,block,-2);
  triangle(at(-.5,56,25),[0,40,0],at(.5,56,25),base,-2);
  triangle(at(-.5,56,-.028),at(.5,56,-.028),[0,-.028,0],block,-2);
  // Alternating radial masonry. The play plane is exactly y=0.
  for(let j=0;j<18;j++){
   const r=3*j,R=r+3,m=1+Math.floor(j/3);
   for(let t=0;t<m;t++){
    const l=(t+(j%2)*.5)/m,h=l+1/m;
    const tile=(i+t+j)%4===0?block:slab;
    quad(at(l,r,0),at(l,R,0),at(h,R,0),at(h,r,0),tile,-2);
    line(a+l*step,r,R,.005,.017,base,0)
   }
  }
  for(const size of [8,22,38]){
   const point=(x,z)=>at(x,z,.024);
   const A=point(0,size-2.4),B=point(-.24,size),C=point(0,size+2.4),D=point(.24,size);
   triangle(A,B,C,trim,0);triangle(A,C,D,base,0);
   rod(A,C,.037,.022,light,.56,4);
   line(a,size+2.4,size+4,.035,.048,trim,.32)
  }
  for(let j=0;j<b.floor;j++){
   const radius=14+j*4;
   line(a,radius,radius+.48,.05,.055,light,.78)
  }
 }
 for(let r=3;r<52;r+=3)ring(0,0,r,base,.014,144,.045);
 for(const r of [4,8,22,38,48]){
  ring(0,0,r+.16,trim,.035,144,.084);ring(0,0,r,light,.043,144,.031);
  ring(0,0,r-.16,trim,.033,144,.07)
 }
 spireBuffer??=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,spireBuffer);
 gl.bufferData(gl.ARRAY_BUFFER,geometry.subarray(start,idx),gl.STATIC_DRAW);
 spireVertices=(idx-start)/10;geometry=saved;idx=prior;spireStorey=b.floor;
 draw(spireBuffer,spireVertices)
}
function drawSpire(){
 const b=Spire.floors[w.contest.floor-1];
 for(let i=0;i<24;i++){
  const a=i*TAU/24,x=50*sin(a),z=50*cos(a);
  if((x-eye[0])*fw[0]+(z-eye[2])*fw[2]<-4)continue;
  rod([x,0,z],[x,3.2,z],.89,.44,b.base,-2,7);
  rod([x,3.2,z],[x,3.8,z],.56,1.14,b.trim,0,9);
  for(let j=-2;j<=2;j++){
   const h=time*4+i*31+j*5;
   rod([x+j*.21,3.8,z],[x+.26*sin(h),6.1-.63*Math.abs(j)+.5*sin(h),z+.23*cos(h)],.48,.003,j?b.light:'#fff6d0',1,6)
  }
 }
 for(const p of w.players){
  if(p.kind!==5||p.dead&&p.dead<5.35)continue;
  const d=dist(me,p);
  if(!p.dead)visibleOrder.push(p);
  if((p.x-eye[0])*fw[0]+(p.z-eye[2])*fw[2]<-3||d>62||idx>13100000)continue;
  spireModel(p,d)
 }
}
function spireEffects(){
 const b=Spire.floors[w.contest.floor-1];
 for(let j=0;j<72;j++){
  const a=j*2.4,r=2+j%19,x=me.x+sin(a)*r+.23*sin(time+a),z=me.z+cos(a)*r;
  const y=(time*.67+j*.71)%5;
  rod([x,y,z],[x+.018,y+.081,z],.021,.003,b.light,1.1,3)
 }
 for(let i=0;i<24;i++){
  const a=i*TAU/24,x=50*sin(a),z=50*cos(a);
  if(hypot(x-me.x,z-me.z)<46)halo([x,4.6,z],4.4,b.light,.8)
 }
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
 if(spireBuffer&&w?.mode!=='tower'){gl.deleteBuffer(spireBuffer);spireBuffer=null;spireStorey=spireVertices=0}
 $('spireDoor')?.remove();$('spireMeter')?.remove();
 if(w?.mode==='city'&&(spireOnline||spirePractice)){
  $('hud').insertAdjacentHTML('beforeend','<button id="spireDoor" dir="ltr">♜　TOWER</button>');
  $('spireDoor').onclick=()=>{
   const dlg=$('passage');
   if(dlg.open||crossingGate)return;
   stopTown();
   dlg.innerHTML='<small>♜　 TOWER　 /　 PvPvE</small><h2 id="gateTitle">Cinder Watch</h2><p>1 / 7　 ·　 ⚔ 18 → 1 KP</p><p>'+kpText('Son vuruşla ilerle. Ölünce katın korunur. Şehre dönüş veya kopma sayacı sıfırlar.','Land the last hit to climb. Death keeps your floor. Leaving or disconnecting resets your run.','تقدم بالضربة الأخيرة. تحتفظ بطابقك بعد الموت. تنتهي الجولة بالمغادرة أو انقطاع الاتصال.')+'</p><button id="joinGate">'+kaUI.join+'</button><button id="stay">'+townCopy[7]+'</button>';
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
 updateText(el.querySelector('span'),(floor===7?'↻ '+laps+'  ':'')+'⚔ '+v+'/'+b.goal+'  ·  '+n%b.rate+'/'+b.rate+' → 1 KP');
 el.querySelector('button').hidden=!Spire.ready(w,me)
}
