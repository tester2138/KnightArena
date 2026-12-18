// Leg and arm joints use a two-link solution with a bend preference.
function bend(A,B,pole,a,b){
 const d=plus(B,A,-1),l=max(.001,hypot(...d)),f=norm(d);
 const offset=(l*l+a*a-b*b)/(2*l),h=Math.sqrt(max(0,a*a-offset*offset));
 const dir=norm(plus(pole,f,-dot(pole,f)));
 return plus(plus(A,f,offset),dir,h)
}
const poses=new Map();
function pose(p,act){
 let m=poses.get(p.id);
 if(!m){m={x:p.x,z:p.z,t:time,stride:p.id*2,run:0,yaw:p.yaw,recoil:0};poses.set(p.id,m)}
 let dt=min(.09,time-m.t),travel=hypot(p.x-m.x,p.z-m.z);
 if(travel<1.4)m.stride+=travel*TAU/3.28;
 m.run+=((p.run?1:0)-m.run)*(1-Math.exp(-16*dt));
 m.recoil=p.hit?min(.13*(p.force||1),m.recoil+dt*2.7):max(0,m.recoil-dt*.97);
 m.t=time;m.x=p.x;m.z=p.z;
 let k=act?.k??0,c=p.c,age=act?time-act.t:10;

 const beat=contactDelay(c,k),finish=beat+[.26,.31,.405,.26,.38,.41,.51][k]*(c===1?.79:1);
 const phase=min(1,age/finish),release=beat*(c>=2?.68:1);
 const ease=t=>{t=max(0,min(1,t));return t*t*(3-2*t)};
 const heavy=c===0&&(k===2||k===6);
 const wind=ease(age/(release*(heavy?.73:.64)));
 const strike=ease((age/release-(heavy?.67:c===1?.49:.55))/(heavy?.46:c===1?.74:.83));
 const recover=ease((age-release*1.31)/(finish-release*1.31));
 const power=wind*(1-recover),side=k===1||k===4?-1:1;
 let sweep=(strike*1.85-.85*wind-recover)*side;
 let spin=(k===4||k===6&&c===1)&&c<2?TAU*ease((phase-.05)/.83)*side:0;
 const vertical=c===0&&(k===2||k===6);
 let aim=phase<.7?act.yaw:p.yaw;
 let diff=aim-m.yaw;
 m.yaw+=atan2(sin(diff),cos(diff))*(1-Math.exp(-dt*(power?33:19)));
 let a=m.yaw,step=cos(m.stride)*m.run,gait=sin(m.stride)*m.run;
 let rot=a+spin+(c<2?sweep*(vertical?.29:k===3?.38:.84):c===2?-.94*power:.58*sweep)+gait*.145;
 const drive=power*strike,brace=power*(1-strike);
 const lift=k===6?[.32,.16,.13,.28][c]:k===3?[.08,.14,0,0][c]:k===4&&c===2?.13:0;
 const rise=lift*sin(Math.PI*ease(age/(beat*(c===3?1.53:1.11))));
 const load=c===0&&vertical?power*Math.sin(Math.PI*ease((age-beat+.046)/.205)):0;
 return {load,m,a,k,phase,gait,step,power,rot,sweep,spin,strike,wind,recover,drive,brace,rise,vertical}
}
// Both wrists share a moving handle. Measure each goal relative to the rotating chest.
function swordPose(P,F,m){
 let {strike:t,sweep:s,k,vertical}=m;
 let arc=sin(t*Math.PI);
 let h=P(-.21*s,1.48-.19*s+.085*arc,.394+.146*arc);
 let d=[-.97*s,.32-.86*s,.36+.75*arc];
 if(k===1){
 h=P(-.25*s,1.31+.16*arc,.44+.09*arc);d=[-1.19*s,.16-.21*t,.32+.89*arc]
 }else if(vertical){
 h=P(.082*(1-t),1.992-.866*t,.325+.20*arc);
 d=[.142,1.41-2.63*t,.029+1.32*arc]
 }else if(k===3){
 h=P(.127,1.24+.19*t,.29+.3*t);d=[-.13,.08,1]
 }else if(k===4){h=P(.19,1.385,.43);d=[.85,.03,.71]}
 else if(k===5){h=P(.03,1.21,.433);d=[-.061,1,.21]}
 return {h,axis:norm(offset3([0,0,0],F,...d))}
}
// Use actual blade positions. Expire trails on teleports and on a new strike.
const ribbons=new Map();
function bladeTrail(p,act,s,blade,color,phase){
 let key=p.id*2+(s>0?1:0),r=ribbons.get(key);
 if(!act||phase>=.97){ribbons.delete(key);return}
 if(!r||r.act!==act){r={act,points:[]};ribbons.set(key,r)}
 let A=blade(.32,0),B=blade(1,0),last=r.points.at(-1);
 if(last&&last.t===time)return;
 if(last&&hypot(...plus(B,last.B,-1))>3.7)r.points=[];
 r.points.push({A,B,t:time});r.color=color;
 while(time-r.points[0].t>.19)r.points.shift()
}

function drawTrails(){
 for(let [key,r] of ribbons){
 let p=r.points;
 if(time-p.at(-1).t>.19){ribbons.delete(key);continue}
 for(let i=1;i<p.length;i++){
 let a=p[i-1],b=p[i],u=max(0,1-(time-a.t)/.19);
 if(!u||length3(sub(a.B,b.B))<.006)continue;
 let prev=p[max(0,i-2)],next=p[min(p.length-1,i+1)];
 function sample(t){
 let A=mix3(a.A,b.A,t),B=mix3(a.B,b.B,t);
 B=plus(B,sub(b.B,prev.B),t*(1-t)**2*.38);
 B=plus(B,sub(next.B,a.B),-t*t*(1-t)*.38);
 let d=norm(sub(B,A));
 return v=>plus(A,d,length3(sub(a.B,a.A))*v)
 }
 let S=sample(0);
 for(let j=1;j<=4;j++){
 let T=sample(j/4);
 for(let [lo,hi,col,g] of [[.06,.68,r.color,1.9],[.68,.96,r.color,4.7],[.96,1,'#fff4d8',8],[1.07,1.084,r.color,5],[.52,.531,'#ffdcb6',5]])
 quad(S(lo),S(hi),T(hi),T(lo),col,3+g*u*u);
 S=T
 }
 }}
}

// Solve the prop first. Both wrists constrain the same rigid sword, including idle and recovery.
function fitHands(c,P,F,m,arms){
 const {power,sweep,strike,gait,wind,k}=m;
 const vec=(x,y,z)=>norm(offset3([0,0,0],F,x,y,z));
 let sword;
 if(c===0){
 let a=swordPose(P,F,m);
 sword={h:mix3(P(.063,1.185+.038*gait,.484),a.h,power),
 axis:norm(mix3(vec(.72,.61+.046*gait,.29),a.axis,power))};
 }
 for(let arm of arms){
 let {s}=arm;
 if(sword){arm.axis=sword.axis;continue}
 if(c===1){
 let raised=s<0;
 let idle=raised?vec(.4,.72,.63):vec(.59,-.71,.38);
 arm.axis=norm(mix3(idle,vec(.45*s-.95*sweep,.52-.94*strike*s,1.07),power));
 arm.goal=mix3(P(s*(raised?.321:.364),raised?1.31:1.035,(raised?.416:.244)-gait*s*.12),arm.goal,power)
 }
 if(c===2){
 let draw=k!==5?wind*(1-strike**3):0;
 arm.draw=draw;
 if(s>0){
 let aim=frameAxes(m.a);
 arm.axis=norm(plus(aim[1],aim[0],.24-.21*power));
 arm.goal=mix3(P(.373,1.24,.326),offset3(arm.shoulder,aim,.02,.003,.727),power);
 }else{
 arm.goal=mix3(P(-.271,1.156,.266),P(-.083,1.694,.216),draw);
 if(draw>.08)arm.axis=F[1]
 }
 }
 if(c===3&&s>0){
 arm.axis=vec(.142+.22*sweep,1,.065+.75*sweep);
 arm.goal=mix3(P(.455,1.101,.35),arm.goal,power)
 }
 }
 function wristFrame(arm){
 let {axis:D,s,grip:G,shoulder}=arm;
 let reach=norm(sub(G,shoulder));
 let dir=plus(reach,D,-dot(D,reach));
 // Bias toward the forearm to stabilize roll when thrusting.
 let f=norm(plus(dir,plus(F[1],D,-dot(D,F[1])),-.29));
 if(length3(f)<.01)f=norm(cross(D,F[0]));
 let back=norm(cross(D,f)).map(v=>v*s);
 arm.back=back;arm.forward=f;
 return plus(plus(G,f,-.083),back,.034)
 }
 for(let iter=0;iter<10;iter++){
 // Apply floor clearance to the shared prop before solving either hand.
 if(sword){
 let d=sword.axis,y=(.042-sword.h[1])/(1.36+.073);
 if(d[1]<y){
 let scale=Math.sqrt(max(0,1-y*y))/max(.00001,hypot(d[0],d[2]));
 d[0]*=scale;d[1]=y;d[2]*=scale
 }
 }
 for(let arm of arms){
 let {s,shoulder,l1,l2}=arm;
 arm.grip=sword?plus(sword.h,sword.axis,s*.073):arm.goal;
 let w=arm.axis?wristFrame(arm):arm.goal;
 let delta=sub(w,shoulder),length=length3(delta);
 let correction=plus([0,0,0],norm(delta),min(0,l1+l2-.005-length));
 if(iter<9){
 if(sword)sword.h=plus(sword.h,correction);
 else arm.goal=plus(arm.goal,correction)
 }
 arm.wrist=w
 }
 }
 return sword
}

// Rotate the bind pose across the knuckles. Digit order in the imported skeleton
// is index, middle, little, ring, thumb. Finger pads close on opposite sides.
function wrapGrip(arm,J,point){
 let {j,axis:D,wrist,back:B,forward:F,grip:G,draw,s}=arm;
 let bind=norm(sub(J[j+3],J[j+9])),f=sub(J[j+6],J[j+2]);
 f=norm(plus(f,bind,-dot(f,bind)));
 const normal=cross(bind,f),out=cross(D,F);
 const axes=[0,1,2].map(i=>offset3([0,0,0],[D,F,out],bind[i],f[i],normal[i]));
 point(j+2,wrist,axes);
 let at=(u,v,w)=>offset3(G,[D,F,B],u,v,w);
 arm.at=at;arm.fingers=[];
 for(let n=0;n<5;n++){
 let h=[.037,.012,-.037,-.013,.047][n];
 let R=draw&&s<0?.023:.037;
 let chain=n===4?[at(.041,-.057,.009),at(.052,-.025,-.03),at(.034,.006,-.043),at(.018,.018,-.038)]:
 [at(h,.014,R+.006),at(h,R,.014),at(h,R*.79,-.021),at(h,-.002,-R)];
 arm.fingers.push(chain);
 for(let a=0;a<3;a++){
 let i=j+3+n*3+a;
 point(i,chain[a],swing(axes,sub(J[i+(a===2?0:1)],J[i-(a===2?1:0)]),sub(chain[a+1],chain[a])))
 }
 }
}
