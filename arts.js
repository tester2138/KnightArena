// Kül Hisarı: the weapon, the sound, and the ground effect use a single contact clock.
const spellTints=[
 ['#ffb45d','#ffe492','#ff742a','#ff9648','#ffbd59','#ffda88','#ff8129'],
 ['#e094ff','#e179ff','#ff527f','#9a6aff','#bb76ff','#b693ff','#c452ff'],
 ['#50ffc7','#9efff6','#bcff38','#9fe839','#27eba0','#a0ffd7','#47ffd6'],
 ['#ff7131','#67ddff','#bca3ff','#4ed0ff','#ff5123','#60baff','#ff5321']
];
const spellHue=e=>spellTints[e.c][e.k];
const spellLife=e=>contactDelay(e.c,e.k)+[.39,.47,.59,.45,.74,.92,1.12][e.k];
const smooth01=v=>(v=max(0,min(1,v)),v*v*(3-2*v));
const circlePoint=(x,z,a,r,y)=>[x+sin(a)*r,y,z+cos(a)*r];
function gleam(center,r,col,power){
 if(power<.02||r<=.001)return;
 const color=rgb(col);
 for(let [u,v] of [[-1,-1],[1,-1],[1,1],[1,1],[-1,1],[-1,-1]])
  vertex(plus(plus(center,rt,u*r),up,v*r),[u,v,power],color,27)
}
function streamer(curve,width,col,alpha,n=24){
 for(let i=0;i<n;i++){
  let a=i/n,b=(i+1)/n;
  energyStrip(curve,a,b,0,width,col,alpha*Math.sqrt(sin((a+b)*Math.PI/2)))
 }
}
// Convex faceted shard. A dark facet on the unlit side keeps the core legible in snow.
function shard(A,B,w,col,life,roll=0){
 const dir=norm(sub(B,A)),side=norm(cross(dir,Math.abs(dir[1])>.92?[0,0,1]:[0,1,0])),upward=cross(side,dir);
 const g=3+min(9.9,life*11),P=a=>plus(plus(mix3(A,B,.29),side,w*sin(a+roll)),upward,w*.63*cos(a+roll));
 for(let j=0;j<4;j++){
  let a=j*TAU/4,F=P(a),H=P(a+TAU/4);
  triangle(A,F,H,j%2?col:'#ffe6ab',g);
  triangle(B,F,H,[col,'#fff6e2',col,'#282039'][j],g);
 }
}
// Spend detail on the local cast and nearby threats only. Keep the ground
// indicator independent of the camera-facing flash and secondary particles.
function skillLight(e,A,t,col,charge){
 if(!(e.show||e.mine||e.hurt)||idx+2400>geometry.length||t<=0&&charge)return;
 const {c,k}=e,range=hypot(eye[0]-A[0],eye[2]-A[2]);
 if(range>22)return;
 const power=k===6?1.35:k===5?.83:1;
 const radius=(charge?.19+.39*t:.39+.61*Math.sqrt(t))*power;
 const hue=rgb(col),tag=34+c*7+k;
 for(const [u,v] of [[-1,-1],[1,-1],[1,1],[1,1],[-1,1],[-1,-1]])
  vertex(plus(plus(A,rt,u*radius),up,v*radius),[u,v,charge?-t:t],hue,tag);
 if(charge||range>13)return;
 const count=k===6?17:k===5?6:9;
 const frost=c===3&&(k===1||k===3),drift=c===1||k===5;
 for(let i=0;i<count;i++){
  const phase=i*2.39996+k*.61,side=sin(phase);
  const reach=power*(.42+.66*cos(i*7.89)**2);
  const path=u=>{
   const a=phase+u*(drift?2.68:c===2?-.57:.17);
   const height=(drift?.62*u:(.78+side*.43)*u-1.48*u*u)*reach;
   const r=reach*(1-(1-u)**3);
   return [A[0]+r*sin(a),A[1]+height,A[2]+r*cos(a)]
  };
  const B=path(t),tail=path(max(0,t-(frost?.148:.061)));
  if(B[1]<.055)continue;
  const tint=i%3?col:['#fff1bc','#ffcafa','#d9fff6','#fff6dc'][c];
  if(frost)shard(tail,B,.027*(1-t),tint,1-t,phase);
  else triangle(tail,B,plus(B,rt,(1-t)*.019),tint,3.2+8.6*(1-t));
  if(i%3===1)gleam(B,.084*(1-t),tint,1.46*(1-t))
 }
}
function gather(e,u,col){
 const {x,z,c,k,yaw:a}=e;
 skillLight(e,e.origin||circlePoint(x,z,a,c===2?.7:.56,1.44),u,col,true);
 if(k===3&&c<2){passage(e,u,1,col);return}
 if(k===3)controlField(e,u,0,col);
 const high=k===6,important=e.show||e.mine||e.hurt;
 if(!important&&!high)return;
 if(e.rad){
  // A readable perimeter on the exact ground that will take damage.
  const R=e.rad;
  const point=(v,r)=>circlePoint(e.tx,e.tz,v,r,.069);
  for(let i=0;i<64;i++){
   const a=i*TAU/64,b=a+TAU/64;
   if(i%4!==3)quad(point(a,R),point(b,R),point(b,R-.069),point(a,R-.069),col,6+u*5);
   if(i%4===0)triangle(point(a-.034,R),point(a+.034,R),point(a,R*(.82+.15*u)),col,8)
  }
 }
 if(!important)return;
 let core=e.origin||circlePoint(x,z,a,c===2?.7:.56,1.44);
 gleam(core,(high?1.24:.62)*u,col,u*1.33);
 if(k===5||high||e.boost||c===3){
  for(let i=0;i<(high?24:10);i++){
   let f=(i*.618+u)%1,b=i*2.4+f*1.52;
   let at=t=>mix3(circlePoint(x,z,b+t*.31,high?2.27:1.08,.19+(i%7)*.36),core,t);
   rod(at(f),at(min(1,f+.13)),.003,.017*f,col,4+f*7,3)
  }
 }
 if(high&&c===0)judgement(e,-1+u,col);
 if(high&&c===1)eclipseKnives(e,-1+u,col);
 if(high&&c===2)falcon(e,-1+u,col);
 if(c===3&&k===2){
  for(let i=0;i<3;i++){
   const A=circlePoint(e.tx,e.tz,i*2.09,u*.66,3.3-u);
   gleam(A,.62,col,u)
  }
 }
}
// The four traversal skills have different takeoffs and trails that span the actual path.
function passage(e,u,life,col){
 const {x,z,tx,tz,c,yaw}=e;
 const side=[cos(yaw),0,-sin(yaw)],forward=[sin(yaw),0,cos(yaw)];
 if(c===3){
  for(let p of [[x,1.11,z],[tx,1.11,tz]]){
   const curve=(s,v)=>plus(plus(p,side,(.65+v)*cos(s*TAU+life*3)),[0,(.95+v)*sin(s*TAU+life*3),0]);
   streamer(curve,.23*life,col,life,40);gleam(p,1.45,col,.47*life);
   for(let j=0;j<9;j++)shard(curve(j/9,0),curve(j/9,.167*life),.036*life,col,life)
  }
 }else{
  for(let j=0;j<(c===1?6:3);j++){
   const curve=(s,v)=>{
    const f=s*u,sideways=cos(j*2.4)*(.34+v)+.16*sin(f*6+j);
    return plus([x+(tx-x)*f,.24+j*.23+(c===2?.92:.12)*sin(Math.PI*f)+v,z+(tz-z)*f],side,sideways)
   };
   streamer(curve,c===1?.16:.25,col,life,13);
   if(c===1)plume(curve(.76,.12),.45,.83,.67*life,j,false,'#291138')
  }
  if(c===0)for(let j of [-1,1]){
   let A=plus([tx,.13,tz],side,j*.44);
   plume(A,.62,.81,.61*life,j,false,'#d59972');rod(A,plus(A,forward,-.81),.072*life,0,col,7,5)
  }
 }
}
function sanctuary(e,f,col){
 const q=e.show?e:find(e.from);if(!q)return;
 let life=(1-f)**.62,D=.78+.24*sin(f*2.9),n=[6,9,4,8][e.c];
 const P=(a,r,y)=>circlePoint(q.x,q.z,a,r,y);
 for(let i=0;i<n;i++){
  let a=TAU*i/n+f*[1.1,2.4,3.2,-1.7][e.c],h=.93+.21*sin(i*2.4+f*TAU);
  if(e.c===0){
   let A=P(a,D+.08,h-.51*life),B=P(a-.38,D,h+.29*life),C=P(a+.38,D,h+.29*life),E=P(a,D+.12,h+.48*life);
   quad(A,B,E,C,'#d38839',3+2*life);
   for(let b of [B,C]){rod(A,b,.019*life,.012*life,col,1.48,4);rod(b,E,.012*life,.018*life,col,1.46,4)}
   shard(mix3(A,E,.36),mix3(A,E,.78),.074*life,col,life)
  }else if(e.c===1){
   let A=P(a,D,h+.69*f);
   plume(A,.65,.88,.66*life,i,false,'#291946');
   shard(A,P(a+.25,D*.87,h+.47*life+.69*f),.084*life,col,life,f*11)
  }else if(e.c===2){
   streamer((s,v)=>P(a+s*3.1,D+v,.12+1.89*s+v),.21,col,life);
   for(let j=0;j<4;j++){
    let s=j*.23,B=P(a+s*3.1,D,.15+1.89*s);
    shard(B,P(a+s*3.1+.19,D,.26+1.89*s),.052*life,'#cbffa2',life)
   }
  }else{
   let V=(da,dy)=>P(a+da,D*(1.11-.32*Math.abs(dy)),1.12+dy*life);
   for(let j of [-1,1]){
    let A=V(0,j),B=V(-.34,0),C=V(.34,0);
    triangle(A,B,C,col,3+1.31*life);
    for(let b of [B,C])rod(b,A,.013*life,.004,col,1.48,4)
   }
   gleam(V(0,0),.23,col,life)
  }
 }
 for(let i=0;i<17;i++){
  let A=P(i*2.4,.68,.17+2.1*((i*.37+f)%1));gleam(A,.12,'#ffefab',life)
 }
}


// The first half of each ultimate starts before contact. f=0 is always the hit.
function judgement(e,f,col){
 const {tx:x,tz:z,yaw:a}=e,life=smooth01((.76-f)*2.1)*smooth01((1+f)*3);
 if(!life)return;
 const h=4.3*max(0,-f)**2;
 const center=circlePoint(x,z,a,1.32,h+.07);
 const P=(s,y)=>plus(plus(center,[0,y,0]),[cos(a+.73),0,-sin(a+.73)],s);
 const glow=3+life*8;
 for(let j of [-1,1]){
  let A=P(0,0),B=P(j*.24,1.85),C=P(j*.19,2.48),D=P(0,2.36);
  quad(A,B,C,D,j===1?'#ffd06e':col,glow);
  rod(A,B,.026*life,.044*life,'#fff8c5',1.55,4);
  rod(C,P(j*.91,2.91),.095*life,.006,col,1.43,5);
  rod(P(j*.09,2.34),P(j*.65,2.59),.048*life,.008,'#fffac6',1.49,4);
  for(let i=0;i<4;i++)triangle(P(0,1+i*.3),P(j*.121,1.21+i*.3),P(0,1.13+i*.3),'#fff9cd',glow)
 }
 rod(P(0,2.35),P(0,3.19),.06*life,.04*life,'#ffb936',1.35,6);
 shard(P(0,3.08),P(0,3.55),.119*life,'#ffc762',life);
 gleam(P(0,2.48),.81,col,1.75*life);
 gleam(center,1.94,col,life*1.57);
 if(f<0)return;
 for(let i=0;i<9;i++){
  let a=i*2.4,g=max(0,f-i*.019),r=e.rad*(1-(1-min(1,g*2.47))**3)*.82;
  if(!g)continue;
  let height=1.82*sin(min(1,g*2.34)*Math.PI)*(.72+.28*cos(i));
  if(height>.026)shard(circlePoint(x,z,a,r,.012),circlePoint(x,z,a,r+height*.43,height),height*.16,col,life,a)
 }
}
function eclipseKnives(e,f,col){
 const {tx:x,tz:z}=e;
 const life=smooth01((1+f)*3)*smooth01((.85-f)*2.6);
 if(!life)return;
 const C=[x,2.77+f*.22,z-.53],R=.44+.19*life;
 let P=(a,r)=>plus(plus(C,rt,r*sin(a)),up,r*cos(a));
 for(let j=0;j<48;j++){
  let a=j*TAU/48,b=a+TAU/48;
  triangle(C,P(a,R),P(b,R),'#120d23',3+life*8);
  quad(P(a,R*.98),P(b,R*.98),P(b,R*1.026),P(a,R*1.026),'#fbbcff',3+life*10)
 }
 for(let i=0;i<3;i++){
  streamer((s,v)=>P(2.09*i+s*2.65-f*3,R*(.91+.14*s)+v),.172,col,life);
 }
 for(let i=0;i<12;i++){
  let a=i*TAU/12+f*1.52;
  let q=smooth01((f+.17-i%3*.059)*2.71),d=(e.show?2.17:3.21)*(1-.61*q);
  let A=circlePoint(x,z,a,d,.74+sin(i*4)*.41+.23*q);
  let B=circlePoint(x,z,a-.16,d+.58,A[1]+.31);
  shard(B,A,.089,col,life,i);
  gleam(A,.31,col,life);
  streamer((s,v)=>circlePoint(x,z,a-s*.93,d+.51+s*.49,A[1]+.28+s*.34+v),.11,col,life,12)
 }
}
function falcon(e,f,col){
 const life=smooth01((f+1)*2.4)*smooth01((.84-f)*2.1);
 if(!life)return;
 const origin=mix3([e.x,1.91,e.z],[e.tx,2.15,e.tz],smooth01((f+.84)*1.05));
 const F=frameAxes(e.show?e.yaw+.78:e.yaw),P=(s,y,d)=>offset3(origin,F,s,y+.26*cos(f*6)+.45*f,d+f*.94);
 const flap=.3+.55*cos(f*7.3),span=e.show?1.87:2.89;
 for(let s of [-1,1]){
  const wing=(u,v)=>P(s*u*span,.13+sin(u*2.7)*.54+flap*u*u-.21*v,.39-.93*u*u-v);
  for(let j=0;j<15;j++){
   const u=j/15,h=(j+1)/15;
   const B=wing(u,0),T=wing(u+.132,.34+.53*sin(2.94*u));
   triangle(B,wing(h,0),T,j%2?'#b9fffa':col,3+life*6.4);
   rod(B,T,.021*life,0,'#eaffcd',1.36,3);
   rod(B,wing(h,0),.031*life,.023*life,col,1.48,4);
   if(j%3===1)gleam(T,.21,col,life)
  }
  streamer((u,v)=>wing(u,v),.29,col,life);
  for(let j=0;j<3;j++){
   streamer((u,v)=>P(s*(.15+j*.14)*u,.082+v-.38*u+.19*sin(u*6+f*10+j),-u*(1.7+j*.39)),.18,col,life)
  }
 }
 shard(P(0,.09,.48),P(0,.07,-.68),.21,col,life);
 shard(P(0,.17,.44),P(0,.105,.87),.105,'#ffe7a7',life);
 gleam(P(0,.12,.39),.56,'#d9ffeb',1.4*life)
}
function solarCore(e,f,col){
 const {tx:x,tz:z}=e,life=(1-f)**1.6;
 for(let j=0;j<14;j++){
  let a=j*2.4,v=.51+.49*sin(j*27)**2,g=f*(1+v*.56);
  let r=(e.show?2.45:5.9)*v*g,h=.15+g*(7.1*v-6.4*g);
  if(h<.05)continue;
  let B=circlePoint(x,z,a,r,h);
  plume(B,.27*v,.53*v,life,j,true);
  gleam(B,.61,col,life);
  if(j%3===1)plume(plus(B,[0,.42,0]),.57,.65,.58*life,j,false,'#493746')
 }
 for(let j=0;j<5;j++){
  const curve=(u,v)=>circlePoint(x,z,j*1.257+u*1.52+3*f,.25+u*1.66+v,.14+life*(u*2.41+v));
  streamer(curve,.36,col,life,20)
 }
 gleam([x,.46,z],2.43,'#ff9d3f',1.46*life)
}
function signature(e,f,col){
 const {tx:x,tz:z,c,k,yaw}=e,life=1-f;
 if(f<.63){
  const self=k===5,ground=k===4||k===6||k===3&&c>=2;
  const point=[self?e.x:x,ground?.21:1.13,self?e.z:z];
  skillLight(e,point,f/.63,col,false)
 }
 for(const b of e.spots)if(b.blocked&&f<.48){
  const t=f/.48,D=[sin(yaw),0,cos(yaw)],S=[cos(yaw),0,-sin(yaw)];
  const A=plus([b.x,1.24,b.z],D,-.47);
  const curve=(s,v)=>plus(A,plus([0,cos(TAU*s),0],S,sin(TAU*s)),.13+.67*t+v);
  streamer(curve,.15,'#ffe4a7',1-t);gleam(A,.85,'#fff7bc',(1-t)*1.64)
 }
 if(k===5){sanctuary(e,f,col);return}
 if(k===3){if(c<2)passage(e,1,life,col);else controlField(e,1,f,col);return}
 if(!e.mine&&!e.hurt&&!e.show&&k!==6)return;
 if(k===6)[judgement,eclipseKnives,falcon,solarCore][c](e,f,col);
 if(e.boost){
  for(let j=0;j<12;j++){
   const a=TAU*j/12-f*.83,r=e.rad*(.5+.47*smooth01(f*3.2));
   let P=(b,y)=>circlePoint(x,z,a+b,r,y);
   const h=(.51+.39*sin(j*4.3)**2)*life;
   shard(P(-.042,.084),P(.042,h+.14),.059*life,'#ffcf54',life,j);
   gleam(P(0,.11),.54,'#ffc96b',life)
  }
 }
 if(k===4){
  for(let j=0;j<4;j++){
   const a=j*TAU/4,r=e.rad*(.47+.53*smooth01(2*f));
   if(c===0)plume(circlePoint(x,z,a+f*5,r,.22),.74,.43,.52*life,j,false,'#b49270');
   if(c===1)plume(circlePoint(x,z,a-f*3,r*.68,.54),.83,1.24,.74*life,j,false,'#31203d');
   if(c===2)streamer((u,v)=>circlePoint(x,z,a+u*1.42+f*1.77,r+v,.14+v+u*.37),.24,col,life);
   if(c===3)plume(circlePoint(x,z,a+f*2,r*.81,.57),.54,.94,life,j,true)
  }
 }
 const center=e.show&&c<2&&k<3?circlePoint(e.x,e.z,yaw,1.24,1.26):[x,1.17,z];
 if(k<3){
  // Impact responses differ for a cut, a piercing point, and an element.
  const D=[sin(yaw),0,cos(yaw)],S=[cos(yaw),0,-sin(yaw)];
  if(c<2){
   const count=c===1&&k===1?2:1;
   for(let j=0;j<count;j++){
    const u=f-j*.12;if(u<0)continue;
    const P=t=>plus(plus(center,S,(j?-1:1)*t*.73),[0,(k===1&&c===0?.05:.73)*t,0]);
    let w=(1-u)**3;
    rod(P(-w),P(w),.036*w,.003,col,1.8,4);
    gleam(P(0),.72,col,w*1.77)
   }
   if(c===1&&k===2){
    for(let s of [-1,1])streamer((u,v)=>plus(plus(center,S,u*1.72-.86),[0,s*(sin(u*Math.PI)*.37+v),0]),.116,col,life);
    shard(plus(center,[0,.28,0]),plus(center,[0,-.29,0]),.083,col,life)
   }
  }
  if(c===2){
   if(k===1)for(let i=0;i<2;i++)streamer((u,v)=>plus(plus(center,D,(f-i*.13)*2),plus([0,cos(TAU*u),0],S,sin(TAU*u)),.17+v+.64*f),.16,col,life);
   if(k===2)for(let j=0;j<9;j++){
    let a=j*2.4,A=circlePoint(x,z,a,.4,.13);
    shard(A,circlePoint(x,z,a+.23,.84,.49+.46*sin(j)**2),.069,col,life,a);
    plume(A,.36,.55,.43*life,j,false,'#94bf2f')
   }
   gleam(center,k===0?.72:1.06,col,life*1.17)
  }
  if(c===3&&k===0)for(let j=0;j<6;j++){
   let B=circlePoint(x,z,j*2.4,.59*f,.97+f*(.78+sin(j)));
   plume(B,.38,.64,life,j,true);gleam(B,.38,col,life)
  }
  if(c===3&&k===1)for(let i=0;i<7;i++){
   const a=i*2.4,h=(.61+.97*sin(i*5)**2)*smooth01(f*6)*smooth01(life*2);
   shard(circlePoint(x,z,a,.27,.03),circlePoint(x,z,a,.29+h*.47,h),.106*life,col,life,i)
  }
  if(c===3&&k===2)for(let j=0;j<3;j++){
   let a=j*2.09+f;
   gleam(circlePoint(x,z,a,.53,.57),1.68,col,life*life*(1+sin(f*34))*.62)
  }
 }
 // A short fan of ballistic fragments bouncing off the first contact.
 for(let spot of e.spots){
  if(!spot.crit&&!e.boost)continue;
  for(let i=0;i<12;i++){
   const a=i*2.4,speed=1.22+.54*cos(i*3.1);
   const P=t=>circlePoint(spot.x,spot.z,a,speed*t,Math.abs(1.28+2.1*sin(i)*t-5.31*t*t)*(t>.72?.27:1)+.03);
   rod(P(f),P(f+.044),.014*life,.002,'#fff4cc',1.72,3)
  }
 }
}


// Layered transients: damped partials, bowstring twang, a delayed low thunder tail.
// Keep the attack local to the player, with a limited stereo spread on headphones.
function timbre(e,hit){
 const start=audio.currentTime,{k,c}=e;
 const view=e.show?Math.PI:yaw;
 const pan=audio.createStereoPanner?.();
 if(pan){
  pan.pan.value=.5*sin(e.yaw-view)*(e.hurt?-1:1);
  pan.connect(audio.destination)
 }
 const notes=(freq,end,len,volume,delay=0,type='sine')=>{
  const osc=audio.createOscillator(),gain=audio.createGain(),t=start+delay;
  osc.type=type;osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(end,t+len);
  gain.gain.setValueAtTime(.00001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.006);
  gain.gain.exponentialRampToValueAtTime(.00001,t+len);
  osc.connect(gain);gain.connect(pan||audio.destination);osc.start(t);osc.stop(t+len+.01)
 };
 if(!hit){
  const d=contactDelay(c,k);
  if(k===6||e.boost)notes(49,186,d,.075,0,'triangle');
  if(c===2)notes(240,495,d*.81,.047,0,'triangle');
  if(c===3)notes(255,880+k*73,d,.031);
  if(k===3)notes(440,91,d+.06,.054);
  return
 }
 if(k===5){
  for(let i=0;i<3;i++){
   const f=[261.63,329.63,392,493.88][c]*[1,1.5,2][i];
   notes(f,f*1.005,.74,.042,i*.061)
  }
  return
 }
 if(e.spots?.some(s=>s.blocked)){
  notes(529,454,.34,.061);notes(1268,1163,.46,.039);notes(1950,1820,.32,.024);
  return
 }
 if(e.spots?.some(s=>s.crit)||e.boost){
  notes(1824,1810,.44,.035);notes(2723,2681,.36,.024,.021);
  notes(122,38,.41,.091)
 }
 if(k===3){
  if(c===3)for(let j=0;j<6;j++)notes(923+j*309,782+j*302,.54,.021,.031*j);
  else if(c===2)for(let j=0;j<4;j++)notes(490+j*112,94,.175,.034,.026*j,'triangle');
  else notes(176,44,.24,.045);
  return
 }
 const pitch=[1,1.16,.74,1,.91,1,.68][k];
 if(c===0){
  for(let h of [741,1498,2165,3401])notes(h*pitch,h*pitch*.973,.38,.022);
  notes(143,47,.25,.08,.024,'triangle')
 }else if(c===1){
  for(let delay of (k===1?[0,.076]:k===4||k===6?[0,.064,.129,.19]:[0])){
   notes(2408*pitch,932,.119,.025,delay);notes(556,172,.106,.052,delay,'triangle')
  }
 }else if(c===2){
  notes(644*pitch,129,.126,.069,0,'triangle');
  for(let i=0;i<(k===6?9:k===4?5:1);i++)notes(219+i*13,72,.135,.036,.038+i*.052,'triangle')
 }else if(k===1){
  for(let i=0;i<7;i++)notes(847+i*312,809+i*312,.412,.022,i*.022)
 }else if(k===2){
  notes(1220,46,.092,.081,0,'triangle');notes(93,32,.92,.096,.094)
 }else{
  notes(233*pitch,39,.49,.075,0,'triangle');
  if(k===4||k===6)for(let i=0;i<5;i++)notes(143+i*19,47,.41,.041,i*.068)
 }
 if(k===6){notes(75,31,.96,.094);notes(118,48,.63,.052,.21)}
}


// The perimeter remains fixed from telegraph to impact. Only the teeth travel.
function controlField(e,u,f,col){
 const {tx:x,tz:z,rad:r,c}=e,ice=c===3,life=1-f;
 const P=(a,d,h)=>circlePoint(x,z,a,d,h);
 if(u<1){
  let A=e.origin||[e.x,1.45,e.z],B=[x,.06,z];
  let arc=t=>plus(mix3(A,B,t),[0,1.7*sin(Math.PI*t),0]);
  const t=smooth01((u-.42)/.58);
  if(t>0){
   const point=arc(t),dir=norm(sub(point,arc(max(0,t-.04))));
   if(!ice)missile(point,dir,col);else shard(plus(point,dir,-.67),point,.111,col,1);
   gleam(point,.52,col,1.7)
  }
 }
 for(let i=0;i<16;i++){
  const a=i*TAU/16,open=u<1?u:life;
  const d=r*(.94-.54*smooth01(f*4));
  let h=u<1?.13*u:(.64+.29*cos(i*7))*(ice?1.82:1)*life;
  let A=P(a,d,.06),B=P(a+.045,d*(ice?1.12:.65),h+.07);
  shard(A,B,.118*open,col,open,a);
  if(!ice){
   let V=(s,v)=>P(a+s*.42,d+v,.08+.12*sin(s*Math.PI)*life);
   streamer(V,.12,col,open,6);
   if(f>0&&i%3===0)plume(B,.58,.65,.58*life,i,false,'#74b42f')
  }else{
   let C=P(a+Math.PI,.08,.06);
   rod(C,A,.022*open,.006,col,1.54,3);
   if(f>0&&i%2===0)gleam(A,.55,col,life)
  }
 }
}
