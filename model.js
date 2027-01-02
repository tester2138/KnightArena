// Surface of revolution with elliptical cross sections and interpolated normals.
function vertex(p,n,c,g){
 const j=idx;idx+=10;
 geometry[j]=p[0];geometry[j+1]=p[1];geometry[j+2]=p[2];
 geometry[j+3]=n[0];geometry[j+4]=n[1];geometry[j+5]=n[2];
 geometry[j+6]=c[0];geometry[j+7]=c[1];geometry[j+8]=c[2];geometry[j+9]=g
}
const plus=(a,b,t=1)=>[a[0]+b[0]*t,a[1]+b[1]*t,a[2]+b[2]*t],mix3=(a,b,t)=>plus(a,plus(b,a,-1),t);
// Only two adjacent rings are needed to generate an entire surface.
// A material patch carries a constant RGB555 dye and two coordinates in
// garment space. Reuse the existing ten-float vertex layout for shadows too.
function suitDye(color){
 const c=rgb(color);
 return Math.round(31*c[0])*1024+Math.round(31*c[1])*32+Math.round(31*c[2])
}
function suitQuad(A,B,C,D,color,mat,u,v,x,y){
 const dye=suitDye(color),start=idx;
 quad(A,B,C,D,color,mat);
 for(let i=0,j=start+6;i<6;i++,j+=10){
  geometry[j]=(i===1||i===2||i===4)?x:u;
  geometry[j+1]=(i===2||i>=4)?y:v;
  geometry[j+2]=dye
 }
}
const latheRows=[[],[]];
function lathe(A,B,profile,color,n=10,g=0,side=[0,0,1],beastUV=false){
 const axis=plus(B,A,-1),len=hypot(axis[0],axis[1],axis[2]);if(len<.001)return;
 const d=[axis[0]/len,axis[1]/len,axis[2]/len];
 const u=norm(cross(d,Math.abs(dot(side,d))>.98?[1,0,0]:side)),v=cross(d,u),co=rgb(color),circle=unitCircle(n),marked=beastUV||g< -29.5,dye=marked?suitDye(color):0;
 for(let j=0;j<profile.length;j++){
  const item=profile[j],t=item[0],r=item[1],w=item[2]===undefined?r:item[2];
  const a=profile[max(0,j-1)],b=profile[min(profile.length-1,j+1)],slope=(a[1]-b[1])/max(.001,(b[0]-a[0])*len);
  const center=plus(A,axis,t),row=latheRows[j&1],last=latheRows[1-(j&1)];
  for(let i=0;i<=n;i++){
   const X=circle[i*2],Y=circle[i*2+1],rx=r*X,wy=w*Y,ny=Y*r/max(.001,w);
   const h=row[i]??(row[i]=[[0,0,0],[0,0,0]]),p=h[0],normal=h[1];
   for(let k=0;k<3;k++){
    p[k]=center[k]+u[k]*rx+v[k]*wy;
    normal[k]=0+u[k]*X+v[k]*ny+d[k]*slope
   }
   // Bounded profile normals do not need scaled arbitrary-range hypot.
   const length=Math.sqrt(normal[0]*normal[0]+normal[1]*normal[1]+normal[2]*normal[2])||1;
   normal[0]/=length;normal[1]/=length;normal[2]/=length;
   if(marked){
    const st=h[2]??(h[2]=[0,0,0]);st[0]=beastUV?5*i/n:i/n;st[1]=beastUV?3*t:t;st[2]=dye
   }
   if(i&&j){
    const l=last[i-1],m=last[i],q=row[i-1];
    vertex(l[0],l[1],marked?l[2]:co,g);vertex(m[0],m[1],marked?m[2]:co,g);vertex(q[0],q[1],marked?q[2]:co,g);
    vertex(m[0],m[1],marked?m[2]:co,g);vertex(h[0],h[1],marked?h[2]:co,g);vertex(q[0],q[1],marked?q[2]:co,g)
   }
  }
 }
}
// A fresh budget per near-to-far pass. The selected player always qualifies.
let fittedCount=0,plumeCount=0;
function costumeLOD(p,cameraDistance){
 if(p.kind===2||!me||typeof w==='undefined'||!w)return {near:cameraDistance<12,fitted:cameraDistance<6.5};
 const d=hypot(p.x-me.x,p.z-me.z);
 const chosen=p.id===target||p.id===inspectId;
 const tight=typeof phone!=='undefined'&&phone;
 const fitted=cameraDistance<6.5||d<=(chosen?20:16)&&(chosen||fittedCount<(tight?3:6));
 const near=fitted||cameraDistance<12||d<=20&&(chosen||plumeCount<(tight?6:10));
 if(fitted)fittedCount++;
 if(near)plumeCount++;
 return {near,fitted}
}
function knight(p,unused,hero=false,livePose=false){
 const {x,z,id,c}=p,r=articulate(p,hero,livePose),{hands,legs,neck,root,motion,P,chest,pelvis,act}=r;
 const {power,sweep,k,phase,gait,wind,strike}=motion;
 const detail=hero||p===me,distance=hypot(x-eye[0],z-eye[2]);
 const {near,fitted}=detail?{near:true,fitted:true}:costumeLOD(p,distance);
 if(p.huntSkin&&typeof huntMantle==='function'&&near)huntMantle(p,r,detail,livePose);
 const suit=p.huntSkin&&typeof huntSuit==='function'&&huntSuit(p);
 const rank=suit?1:tierOf(p,1),cape=suit?0:tierOf(p,3),[,color,base,trim,cloth]=suit?suit.palette:houses[rank];
 if(suit&&near)huntDress(p,r,suit,detail,fitted);
 const plate=p.hit?'#8e574c':base,hide='#311e18',iron='#65707b';
 const f=chest[2],N=detail?16:fitted?9:near?7:6;
 const cap=(A,B,prof,col,g=0,n=N)=>{
  const type=!near||g>0?g:col===plate||col===iron?-30:col===hide?-31:col===cloth?-32:g;
  lathe(A,B,prof,col,n,type,f)
 };
 const line=(A,B,w,col,g=0)=>rod(A,B,w,w*.94,col,g,detail?5:3);
 const stud=(A,w,col,g=0)=>cap(plus(A,chest[1],-w),plus(A,chest[1],w),[[0,0],[.42,w,w*.7],[1,0]],col,g,6);
 const loop=(A,B,t,w,col,h=.056)=>cap(mix3(A,B,t),mix3(A,B,t+h),[[0,w*.96],[.32,w],[1,w]],col);
 const female=c===1||c===2;
 let W=female?.83:1,Y=dot(sub(neck,P(0,0,0)),chest[1]);
 const torso=(lo,hi,profile,col,g=0)=>cap(P(0,lo,0),P(0,hi,0),profile.map(([u,w,d])=>[u,w*W,d]),col,g);
 // Keep the cheaper body mesh and weapon effects at distance.
 if(r.far&&!fitted){
 cap(P(0,1,0),P(0,Y,0),[[0,.227*W,.171],[.39,.209*W,.16],[.76,.277*W,.198],[1,.137,.125]],plate);
 torso(1.055,1.106,[[0,.245,.19],[1,.239,.19]],trim);
 torso(.79,1.051,[[0,.315,.251],[1,.222,.16]],cloth,-.25);
 for(let j of [-1,1])line(P(0,1.355,.221),P(j*.219,1.575,.128),.021,trim);
 stud(P(0,1.47,.215),.046,color,1.29);
 for(let {s,shoulder,elbow,wrist,grip} of hands){
 let u=plus(shoulder,chest[1],-.081),v=plus(shoulder,chest[1],.119);
 cap(u,v,[[0,.127],[.5,.132],[1,.043]],plate);
 loop(u,v,.19,.139,trim,.075);line(wrist,elbow,.069,hide);
 if(s===1||c===1)weapon(p,r,grip,s,false,color,trim,plate)
 }
 for(let l of legs)line(l.foot,l.knee,.085,hide);
 if(c===3)torso(.19,1.09,[[0,.411,.37],[1,.235,.17]],cloth,-.2);
 if(p.kind!==2){
 if(cape)quad(P(-.204,1.63,-.18),P(.204,1.63,-.18),P(.383,.45,-.52),P(-.383,.45,-.52),houses[cape][4],-.23);
 if(wingsVisible&&!p.huntSkin?.includes("N01"))plumes(p,P,color,trim,plate,near,false,false,power)
 }
 return
 }
 // Doublet, articulated faulds, ridged cuirass and gorget.
 torso(.965,1.59,[[0,.235,.169],[.17,.219,.168],[.43,.202,.167],[.72,.258,.184],[1,.237,.169]],hide,-.23);
 torso(1.255,Y-.034,[[0,.209,.17],[.18,.229,.193],[.49,.265,.218],[.72,.289,.203],[.9,.226,.158],[1,.103,.115]],plate);
 for(let i=0;i<3;i++){
 let h=1.103+i*.072,w=.222+i*.006;
 torso(h,h+.091,[[0,w,.18],[.15,w+.006,.191],[1,w-.012,.175]],i===1?hide:plate)
 }
 torso(1.023,1.119,[[0,.241,.184],[.12,.247,.191],[.9,.24,.19],[1,.238,.188]],hide,-.21);
 torso(1.067,1.078,[[0,.249,.197],[1,.249,.197]],trim);
 torso(Y-.115,Y+.014,[[0,.217,.162],[.38,.175,.142],[.86,.119,.124],[1,.118,.123]],cloth,-.2);
 torso(Y+.009,Y+.019,[[0,.121,.126],[1,.12,.126]],trim);
 for(let s of [-1,1]){
 let jewel=P(0,1.478,.221);
 for(let i=0;i<(rank?(near?3:1):0);i++){
 let A=P(0,1.349+i*.049,.208+i*.012),B=P(s*W*.151,1.451+i*.045,.188-i*.012),C=P(s*W*.239,1.621+i*.024,.084);
 line(A,B,i===2?.011:.006,trim);line(B,C,.007,trim)
 }
 line(P(0,1.083,.201),P(s*.053,1.066,.2),.011,trim);
 if(rank&&near)for(let i=1;i<=5;i++){
 let u=i*.236;stud(P(s*.252*W*sin(u),1.069,.199*cos(u)),.009,trim)
 }
 for(let j=0;j<(c===3?0:3);j++){
 let a=.49+j*.53;
 let at=(b,t)=>P(s*sin(b)*(.23*W+t*.107),1.047-(.23+j*.036)*t,cos(b)*(.18+t*.134)+s*gait*.12*t);
 let A=at(a,0),B=at(a+.52,0),C=at(a+.52,1),D=at(a,.95);
 quad(A,B,C,D,j===1?plate:hide);line(C,D,.008,trim)
 }
 }
 if(rank){stud(P(0,1.476,.227),.054,trim);stud(P(0,1.477,.254),.034,color,1.19);}
 stud(P(0,1.068,.204),.032,trim);
 for(let {s,knee,foot,hip} of legs){
 cap(foot,knee,[[0,.063],[.21,.061],[.58,.089],[.88,.093],[.97,.104]],hide,-.24);
 loop(foot,knee,.85,.106,trim);loop(foot,knee,.19,.073,plate);
 if(c===0||c===1){
 cap(mix3(foot,knee,.34),mix3(knee,hip,.13),[[0,.079],[.21,.094],[.83,.111],[1,.105]],plate);
 stud(plus(knee,pelvis[2],.098),.044,trim)
 }
 if(near){
 for(let j of [-1,1]){
 let A=offset3(knee,pelvis,.067*j,-.051,.09),B=offset3(foot,pelvis,0,.078,.079);
 line(A,B,.006,trim)
 }
 loop(knee,hip,.39,.116,hide,.11)
 }}
 for(let {s,shoulder,elbow,wrist,grip} of hands){
 const radius=(c===0?.148:c===1?.105:c===3?.115:.109)*(s===1?1:.91);
 let A=plus(shoulder,chest[1],-.085),B=plus(shoulder,chest[1],radius*.91);
 cap(A,B,[[0,radius*.91],[.12,radius*1.05],[.46,radius],[.8,radius*.74],[1,.021]],plate);
 loop(A,B,.075,radius*1.063,trim,.084);
 if(rank&&near){
 for(let j=0;j<(detail?7:3);j++){
 let phi=(j-3)*.49;
 let pt=(u,h)=>offset3(shoulder,chest,s*radius*u*sin(phi),h,radius*u*cos(phi));
 line(pt(.14,.9*radius),pt(.8,.55*radius),.005,trim);
 line(pt(.8,.55*radius),pt(1.045,-.044),.006,trim)
 }
 stud(plus(shoulder,f,radius),.026,trim)
 }
 cap(wrist,elbow,[[0,.049],[.22,.061],[.72,.082],[.89,.081]],plate);
 loop(wrist,elbow,.09,.061,trim);loop(wrist,elbow,.77,.087,trim);
 if(near)loop(wrist,elbow,.5,.077,hide,.085);
 if(c===0||c===3){
 let D=mix3(shoulder,elbow,.37),E=mix3(shoulder,elbow,.07);
 cap(D,E,[[0,.126],[.19,.138],[1,.121]],c===3?cloth:iron);
 loop(D,E,.12,.139,trim,.081)
 }
 if(fitted)gauntlet(hands[s>0?1:0],plate,trim,detail);
 else cap(wrist,grip,[[0,.052],[.64,.06],[1,.049]],hide,-.24,6);
 if(s<0&&c!==1)continue;
 weapon(p,r,grip,s,detail,color,trim,plate)
 }
 if(fitted&&p.kind!==2)tailoring(p,r,detail,rank,plate,trim,cloth);
 if(rank>=2&&near)regalia(p,r,detail,plate,cloth,trim,color,fitted);
 if(rank||c===3)finery(p,r,detail,plate,cloth,trim,color,fitted);
 if(p.kind!==2){
 if(cape)cloak(p,r,houses[cape][4],houses[cape][3],detail);
 if(rank&&near&&!suit)houseArms(p,r,rank,detail);
 ornaments(p,r,detail,suit);
 if((wingsVisible||livePose||hero&&typeof forgeOpen==="function"&&forgeOpen())&&!p.huntSkin?.includes("N01"))plumes(p,P,color,trim,plate,near,detail,hero,power,livePose)
 }
 if(p.shield||p.peace)ring(x,z,.89,p.shield?'#ffe18b':'#5bc8ff',.045,32,.027)
}
function weapon(p,r,G,s,detail,col,gold,steel){
 const relic=typeof HuntItems!=='undefined'&&p.huntSkin&&HuntItems.byCode.get(p.huntSkin.slice(0,3));
 const custom=relic&&relic.slot===0&&relic.c===p.c&&typeof huntWeapon==='function';
 const tier=tierOf(p,0);
 [,col,steel,gold]=houses[tier];
 const shine=tier?.97+.18*tier:0;
 const {c}=p,{motion,chest:F,act}=r,{power,sweep,k,phase,strike,wind}=motion;
 if(act&&phase<1&&s===1){
  const D=r.hands[1].axis;
  if(c===2){
   // Freeze the launch point once the arrow leaves the string.
   if(!act.origin||time-act.t<contactDelay(c,k)*.68)act.origin=plus(G,frameAxes(motion.a)[2],.23)
  }else act.origin=plus(G,D,c===3?(tier?1.11:1):c===0?1.36:.63)
 }
 const line=(A,B,w,color,g=0)=>rod(A,B,w,w,color,g,detail?6:4);
 const gem=(A,w,color,g=0)=>lathe(plus(A,[0,-w,0]),plus(A,[0,w,0]),[[0,0],[.4,w],[.67,w*.82],[1,0]],color,8,g);
 if(c<2){

 let length=c===0?1.36:.632;
 let D=r.hands[s>0?1:0].axis;
 let across=norm(cross(D,F[2])),out=norm(cross(across,D));
 const B=(t,u=0,v=0)=>offset3(G,[D,across,out],length*t,u,v);
 if(custom){
  if(p.id&&!r.far&&k!==3&&k!==5)bladeTrail(p,act,s,B,huntTint(relic),phase);
  return huntWeapon(relic,(x,y=0,z=0)=>B(x/length,y,z),detail&&!r.far,power)
 }
 if(detail&&tier&&typeof forgePulse==='function')forgePulse(c,tier,(x,y,z)=>B(x/length,y,z),power,s);
 if(tier){
  if(p.id&&!r.far&&k!==3&&k!==5)bladeTrail(p,act,s,B,col,phase);
  drawRelic(c,tier,s,detail,(x,y,z=0)=>B(x/length,y,z));return
 }
 if(r.far){
 let w=c===0?.094:.053;
 quad(G,B(.21,w),B(1),B(.21,-w),'#8998b0');if(tier)line(G,B(1),.012,col,shine);line(B(.11,-w*2),B(.11,w*2),.024,gold);return
 }
 if(p.id&&!r.far&&k!==3&&k!==5)bladeTrail(p,act,s,B,tier?col:spellTints[c][k],phase);
 let w=(c===0?.061:.034)*(1+tier*.075);
 let end=c===0?-.19:-.156;
 if(detail){
  for(let sign of [-1,1]){
   for(let j=0;j<9;j++){
    let Q=t=>B(.101+.038*sin(3.8*t),w*sign*2.74*t,.017*cos(4*t));
    rod(Q(j/9),Q((j+1)/9),.021-.01*j/9,.021-.01*(j+1)/9,gold,0,7)
   }
   gem(B(.078,sign*w*2.74,-.012),.019,gold);
   for(let face of [-1,1]){
    let A=B(.145,0,face*.034),C=B(.23,sign*w*.67,face*.017),D=B(.67,0,face*.022);
    triangle(A,C,D,sign*face===1?'#b1bac0':'#525b6c');
    line(A,C,.0038,gold);line(C,D,.0029,gold)
   }
  }
 }
 line(B(end),B(.112),.022,'#321e17');gem(B(end),.036,gold);
 if(detail)for(let j=0;j<10;j++)line(B(-.15+.023*j),B(-.144+.023*j),.024,'#704730');
 for(let j of [-1,1]){
 rod(B(.097),B(.154,w*2.27*j),.046,.012,gold);
 if(tier>=2)for(let i=0;i<tier-1;i++){
  let u=.123+i*.042,tip=B(u+.109,w*j*(2.12+.22*tier-.34*i));
  let foot=B(u,w*j*.51);
  triangle(foot,tip,B(u+.083,w*j*.81),i%2?steel:gold);
  rod(foot,tip,.012,.002,col,shine);
  if(detail)gem(tip,.009,col,shine)
 }
 if(tier)rod(B(.11),B(.237,w*1.09*j),.046,0,gold);
 for(let h of [-1,1]){
 let A=B(.114,0,.032*h),C=B(.238,w*j),E=B(.806,.64*w*j),T=B(1),R=B(.8,0,.018*h);
 suitQuad(A,C,E,R,j*h===1?'#9097a1':steel,-33,1,.114,0,.806);triangle(R,E,T,'#a7bacb');
 line(C,E,.006,'#e4efff',1.08);line(E,T,.005,'#e4efff',1.1);
 if(tier)line(A,R,.003+tier*.0015,col,shine+power);
 if(tier&&detail)for(let i=0;i<7;i++){
 let t=.216+i*.079;
 let A=B(t,.009*j,(.031-.013*t)*h),C=B(t+.039,.34*w*j,(.023-.011*t)*h),E=B(t+.077,.009*j,(.031-.013*t)*h);
 line(A,C,.0035,gold,1.1);line(C,E,.003,i%2?gold:col,1+power)
 }
 }}
 if(tier)gem(B(.114),.035+.005*tier,col,shine);
 if(tier&&detail){halo(B(.114),.1+.043*tier,col,.11*tier+.28*power);halo(B(.76),.12+.032*tier,col,.07*tier+.31*power)}
 }else if(c===2){
 let aim=frameAxes(motion.a);
 let T=(x,y,z)=>plus(offset3(G,aim,x+z*.54*(1-power),0,z*(.84+.16*power)),r.hands[1].axis,y);
 let released=act&&k!==5&&time-act.t>=contactDelay(c,k)*.68&&phase<.83;
 let pull=released?0:r.hands[0].draw;
 let nock=mix3(T(-.04,0,-.245),r.hands[0].grip,min(1,pull*1.24));
 if(custom){
  const point=(x,y=0,z=0)=>T(.034*Math.abs(x)+z,x*(1-.05*pull),y-.062*pull*Math.abs(x));
  huntWeapon(relic,point,detail&&!r.far,power);
  col=huntTint(relic);
  for(let h of [-1,1])line(point(.92*h,-.23),nock,.004,col,1.4)
 }else if(tier){
  const point=(x,y,z=0)=>T(.034*Math.abs(x)+z,x*(1-.05*pull),y-.062*pull*Math.abs(x));
  drawRelic(c,tier,s,detail,point);
  if(detail&&typeof forgePulse==='function')forgePulse(c,tier,point,power,s);
  for(let h of [-1,1])line(point(.921*h,tier===1?-.22:tier===7?-.227:-.23),nock,.003,'#e9dcbe',1.1)
 }else{
 line(T(0,-.094,0),T(0,.094,0),.024,'#472c1c');
 for(let h of [-1,1]){
 let A=G;
 let count=r.far?5:14;for(let i=1;i<=count;i++){
 let u=i/count,B=T(.034*u,h*u*(.924-.046*pull),.139*sin(u*4.62)-(.104+.058*pull)*u);
 rod(A,B,.037-.024*u,.037-.024*u,i%4===0?gold:steel,0,5);
 if(tier)line(plus(A,F[2],.026),plus(B,F[2],.026),.004+.001*tier,col,shine);
 if(i%2===0&&i<=tier*2&&!r.far){
  let tip=plus(plus(B,F[2],.055+.023*tier),r.hands[1].axis,h*.12);
  triangle(A,B,tip,gold);rod(B,tip,.014,.002,col,shine);
  if(detail)halo(tip,.068+.019*tier,col,.08*tier)
 }
 A=B
 }
 line(A,nock,.003,'#e9dcbe',1.1);gem(A,.023,gold);
 if(detail){
  const foot=T(0,h*.105,0),spur=T(.012,h*.257,.143),end=T(.019,h*.4,.106);
  const mid=plus(spur,aim[0],h*.021);
  suitQuad(foot,spur,end,mid,gold,-33,0,0,1,.38);
  rod(foot,spur,.011,.005,gold);rod(spur,end,.006,.002,gold);gem(spur,.016,col,1.1)
 }
 }
 }
 if(!released&&pull>.11){
 let tip=plus(G,norm(sub(G,nock)),.61-.26*pull);
 for(let side of [-1,1])triangle(nock,mix3(nock,tip,.24),plus(mix3(nock,tip,.056),aim[1],side*.032),'#e7d9b6');
 line(nock,tip,.009,'#ac885e');rod(tip,plus(tip,norm(sub(G,nock)),.12),.031,0,col,1.5)
 }
 }else{
 let D=r.hands[1].axis;
 let T=(h,u=0,v=0)=>offset3(G,[D,F[0],F[2]],h,u,v);
 if(custom)return huntWeapon(relic,T,detail&&!r.far,power);
 if(tier){
  if(detail&&typeof forgePulse==='function')forgePulse(c,tier,T,power,s);
  return drawRelic(c,tier,s,detail,T)
 }
 line(T(-.96),T(.94),.022,'#442e23');line(T(.66),T(.93),.038,gold);
 gem(T(1),.071,col,1.12);
 if(!r.far){
  for(let j=0;j<5;j++){
   const a=j*TAU/5,Q=(h,r)=>T(h,r*sin(a),r*cos(a));
   const base=Q(.78,.022),rim=Q(.984,.122),tip=Q(1.138,.064);
   suitQuad(base,rim,tip,Q(1,.086),steel,-33,0,0,1,.45);
   rod(base,rim,.024,.013,gold);rod(rim,tip,.013,.002,gold)
  }
  if(detail)halo(T(1),.14,col,.18)
 }
 }
}
const clothRows=[[],[]];
function fabricGrid(columns,rows,sample,emit){
 let left=clothRows[0],right=clothRows[1];
 for(let j=0;j<=rows;j++)left[j]=sample(0,j);
 for(let i=0;i<columns;i++){
  for(let j=0;j<=rows;j++)right[j]=sample(i+1,j);
  for(let j=0;j<rows;j++)emit(i,j,left[j],right[j],right[j+1],left[j+1]);
  const swap=left;left=right;right=swap
 }
}
function cloak(p,r,cloth,gold,detail){
 const tier=tierOf(p,3),{P,motion}=r,n=detail?20:7,rows=detail?13:5;
 function sample(i,j){
 let t=j/rows,u=i*2/n-1,wave=sin(u*13+time*3.1+p.id+t*3);
 return P(u*(.217+.193*t)+t*t*(.083*sin(time*3+p.id)-.29*motion.sweep),1.682-[1.32,.94,1.12,1.42][p.c]*(.735+min(5,tier)*.054)*t+.107*u*u*t+
 (.12*t*t*t)*[0,1.7*max(0,1-4*Math.abs(u)),.8*cos(10*u),.6*sin(11*u),1.3*Math.abs(u),-cos(5*u)*.55,Math.abs(sin(8*u)),.76*cos(13*u),sin(u*7),u>.04?.83:0,1.35*cos(8*u)][tier]+.039*wave*t,-.24-t*(.266+.62*motion.m.run+.23*motion.power)-.033*wave-.042*cos(u*3.14))
 }
 fabricGrid(n,rows,sample,(i,j,A,B,C,D)=>{
 let border=i===0||i===n-1||j===rows-1;
 if(border)quad(A,B,C,D,gold);
 else suitQuad(A,B,C,D,cloth,-34-p.c,i/n,j/rows,(i+1)/n,(j+1)/rows);
 if(detail&&tier>1&&(j===rows-3||i===2||i===n-3))rod(A,j===rows-3?B:D,.005,.005,gold,0,3);
 })
}
function plumes(p,P,color,trim,plate,near,detail,hero,power,livePose){
 const tier=tierOf(p,2);if(!tier||p.kind===2)return;
 [,color,plate,trim]=houses[tier];
 let flap=.12*sin(time*2.15+p.id)+.28*power,scale=(1-.39*power)*(livePose?.41:hero?.45:p===me?.41-.19*pressure:.38)*[0,.55,.75,.95,1.14,1.34,1.10,1.20,1.25,1.30,1.34][tier];
 for(let s of [-1,1]){
 let at=(x,y,z)=>P(s*x*scale,1.49+(y-1.54)*scale-(p===me?.23*pressure*x:0),z-.32-x*flap-.15*x);
 let base=at(.12,1.53,.09),shoulder=at(.69,2.13,.045),peak=at(1.15,2.47+flap,-.04);
 rod(base,shoulder,.078,.052,trim);rod(shoulder,peak,.061,.021,trim);
 for(let layer=0;layer<(tier===10||near&&tier>1?2:1);layer++){
 let n=detail?[0,10,12,14,16,18,11,5,13,12,16][tier]:near?min(10,6+tier):5,m=detail?7:near?3:2;
 for(let i=0;i<n;i++){
 let t=i/(n-1),r=(1-.38*layer)*(1+.053*sin(i*5.8)),width=(.204-.044*layer)*17/n,
 root=.98-.79*t,rootY=2.337-.859*t+flap*(1-t),
 endX=(tier===4&&i%2?.72:1)*2.12-1.45*t+.18*sin(t*5)+.054*sin(i*4.4),endY=(tier===2?3.55:tier===5?3.39:2.96)-2.67*t+.29*sin(6*t)+flap+.072*sin(i*.83+time*3);
 if(tier===1){endY=2.75-1.66*t;endX*=.84}
 if(tier===5){endX*=i%3===2?.74:1;endY+=i%3===2?-.16:.09}
 if(tier===10){
  if(p.c===0){endX=2.18-1.24*t;endY=3.12-2.62*t+.13*cos(10*t)}
  if(p.c===1){endX*=.7;endY+=.29-.33*t}
  if(p.c===2){endX*=.85;endY+=.37*t}
  if(p.c===3){endX=1.1+sin(t*3.14);width*=.48}
 }
 if(tier===3){endX-=.49*t*t;endY+=.29*sin(11*t)}
 if(tier===6){endX+=i%2?.27:-.26;endY+=.29*(i%2)}
 if(tier===7){endX=.57+1.61*sin(.47+t*2.27);endY=1.56+1.68*cos(t*2.65);width=.39}
 if(tier===8){endX+=.32*cos(i*2.2);endY+=.27*sin(i*1.52)}
 if(tier===9){endX=1.11+1.11*sin(t*3.14);endY=1.75+1.32*cos(t*3.14);width*=.65}
 if(tier===10&&p.c>0){endY=3.56-3.2*t+.28*sin(t*10);endX+=.29*sin(t*7)}
 let sample=(u,d)=>{
 let l=u*r,w=width*Math.pow(max(0,1-u),.65)*d;
 return at(root+(endX-root)*l+.171*sin(l*Math.PI)+w*(.42+t*.48),rootY+(endY-rootY)*l-.146*sin(l*Math.PI)-w*(1.06-t*.5),-.37*l+.064*sin(t*7+l*4+time*2)+.064*layer-.04*Math.abs(d))};
 let A=sample(0,-1),B=sample(0,0),C=sample(0,1),lastEdge=near?sample(0,.9):null,lastVein;
 for(let j=1;j<=m;j++){
 let q=j/m,D=sample(q,-1),E=sample(q,0),F=sample(q,1);
 if(near){
  suitQuad(A,B,E,D,layer?trim:plate,-38,0,(j-1)/m,.5,q);
  suitQuad(B,C,F,E,color,-38,.5,(j-1)/m,1,q)
 }else{
  quad(A,B,E,D,layer?trim:plate);quad(B,C,F,E,color,.11+(.41+.14*min(5,tier))*q*q)
 }
 if(near){let edge=sample(q,.9);quad(C,F,edge,lastEdge,color,1.6);lastEdge=edge}
 if(tier>2&&detail&&j>m*.46){const vein=sample(q,.12);quad(B,E,vein,lastVein||sample((j-1)/m,.12),"#fff5da",1.36);lastVein=vein}
 A=D;B=E;C=F}
 if(!layer&&i%4===0&&near)halo(sample(.82,0),.08+min(tier,5)*.048,color,min(tier,5)*.046);
 if(detail&&tier>=3&&!layer){
 let u=(time*.84+i*.39)%1,pt=plus(sample(.91,0),[s*u*.15,u*.43,0]);
 rod(pt,plus(pt,[.014,.052*(1-u),0]),.013*(1-u),0,edgeSpark,1.6,3)
 }
 }}
 }
}
const edgeSpark="#ffe49f";
function hearth(x,y,z){
 const d=(x-eye[0])*fw[0]+(z-eye[2])*fw[2];
 if(d< -2||d>85)return;
 const k=x*.83+z*.44,gust=sin(time*6.8+k);
 plume([x+.07*gust,y+.47,z],.72,1.06+.18*gust,.96,k,true);
 if(d>42)return;
 plume([x-.085,y+.22,z],.54,.67,.93,k+1.4,true);
 plume([x+.26,y+1.56,z],.66,1.09,.36,k,false,'#534439');
 for(let i=0;i<6;i++){
  const t=(time*.76+Math.abs(k)+i*.618)%1,u=x+sin(i+k+t*4)*(.27+.19*t),w=z+.22*cos(k+i);
  rod([u,y+t*2,w],[u+.03,y+t*2+.072,w],.017*(1-t),0,'#ffab46',1.42,3)
 }
}
function finish(){
 const field=inValley();
 if(field)for(const [x,z,y] of beacons)hearth(x,y,z);
 if(!field&&!showTown()&&w?.mode!=='tower')for(let [x,y,z] of pillars){
 hearth(x,y,z);
 if(!frostActive())halo([x,y+.34,z],2.5,"#ff7826",.88)}
 gl.bindBuffer(gl.ARRAY_BUFFER,dynamic);gl.bufferData(gl.ARRAY_BUFFER,geometry.subarray(0,idx),gl.DYNAMIC_DRAW);
 uploadHumans();
 movingSun?.();mirrorPass?.();
 if(lensPass&&!lensPass.begin())lensPass=null;
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT|gl.STENCIL_BUFFER_BIT);if(showTown())drawTown();else if(field)drawValley();else if(w?.mode==='tower')spireHall();else{drawArena();(inCourt()?cloister:rampart)()}
 if(!movingSun&&hasStencil&&!field){
 let shadow=uniformFor(prog,'castShadow');
 gl.uniform1f(shadow,1);gl.enable(gl.STENCIL_TEST);gl.stencilFunc(gl.EQUAL,0,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.INCR);
 gl.depthMask(false);drawCasters(1);drawHumans();gl.depthMask(true);
 gl.disable(gl.STENCIL_TEST);gl.uniform1f(shadow,0)
 }
 figurePass();drawHumans();humanFloats=humanCount=0;batches.length=0;drawCasters(1);gl.depthMask(false);draw(dynamic,(idx-shadowCount)/10,shadowCount/10);gl.depthMask(true);gl.useProgram(prog);lensPass?.present()}
function animateCharacter(p){
 let before=idx;
 if(p.kind===2){
 let key=p.id+':'+!!p.hit+':'+(hypot(p.x-eye[0],p.z-eye[2])>10.7),cached=mannequins.get(key);
 if(!cached||p.dead){let start=humanFloats;knight(p);
 if(!p.dead)mannequins.set(key,{gear:geometry.slice(before,idx),body:humanData.slice(start,humanFloats),indices:lastIndices,surface:lastSurface})}
 else{geometry.set(cached.gear,idx);idx+=cached.gear.length;submitHuman(cached.body,cached.indices,cached.surface)}
 }else knight(p);
 let duration=p.kind===2?2:3;
 if(p.dead){
 const ground=p.team&&typeof floorY==='function'?floorY(p):0;
 let t=min(1,(duration-p.dead)/.74),angle=t*t*1.51,S=sin(angle),C=cos(angle),a=p.yaw;
 for(let i=before;i<idx;i+=10){
 let h=geometry[i+1]-ground,v=(geometry[i]-p.x)*sin(a)+(geometry[i+2]-p.z)*cos(a),dv=v*(C-1)-h*S;
 geometry[i]+=dv*sin(a);geometry[i+1]=ground+max(.025,h*C+v*S+.18*t)-max(0,t-.73)*2.3;
 geometry[i+2]+=dv*cos(a)
 }
 if(t<.94)for(let j=0;j<18;j++){
 let A=[p.x+sin(j*2.4)*t,ground+1.9*t*(1+.28*sin(j)),p.z+cos(j*2.4)*t];
 rod(A,plus(A,[0,.124,0]),.025*(1-t),0,'#ffb055',1.67,3)}
 }
 if(p.peace>1.8&&!p.dead){
 let f=(p.peace-1.8)/.7;
 for(let j=0;j<16;j++){
 let a=j*TAU/16+time,b=[p.x+sin(a)*.75,.025,p.z+.75*cos(a)];
 triangle(b,plus(b,[.13,0,.11]),plus(b,[0,f*4,0]),'#8bdfff',3+f*4)
 }}
}
const mannequins=new Map();
// Raised heraldry, articulated cloth panels and fitted class regalia.
function finery(p,r,detail,plate,cloth,trim,color,fitted=true){
 let {P,motion,neck,head,chest,pelvis,root,variant}=r,{c}=p;
 let W=c===1||c===2?.83:1;
 let H=(x,y,z)=>offset3(neck,head,x,y,z);
 let edge=(A,B,w=.006,col=trim)=>rod(A,B,w,w*.86,col,0,detail?5:3);
 let jewel=(A,w,col=trim,g=0)=>lathe(plus(A,head[1],-w*1.36),plus(A,head[1],w*1.36),[[0,0],[.49,w],[1,0]],col,6,g);
 let Y=dot(sub(neck,P(0,0,0)),chest[1]);
 if(fitted&&tierOf(p,1)&&!(p.huntSkin&&typeof huntSuit==="function"&&huntSuit(p)))for(let s of [-1,1]){
 // The contour follows the breastplate rather than crossing through its front.
 let at=(a,t)=>P(W*s*sin(a)*(.29-.036*t),Y-.073-.169*t+.058*sin(a),cos(a)*(.178+.05*t)+.013);
 for(let i=0;i<(detail?11:5);i++){
 let d=detail?11:5,a=i/d*1.27,b=(i+1)/d*1.27;
 let A=at(a,0),B=at(b,0),C=at(b,.56),D=at(a,.56);
 quad(A,B,C,D,c===0?'#363f4b':cloth);
 edge(A,B,.009);edge(C,D,.004);
 if(detail){
 let M=at((a+b)*.5,.16);edge(D,M,.003);edge(M,C,.003);
 jewel(at(a,.65),.007)
 }}
 for(let j=0;j<4;j++){
 let A=P(s*.026,1.198+.043*j,.197),B=P(s*.154*W,1.238+.048*j,.143);
 edge(A,B,.005,j%2?trim:'#946442')
 }
 if(detail){
 // Gold wire embroidery on the collar and a linked gem setting.
 for(let i=0;i<11;i++){
 let u=i/11,v=(i+1)/11;
 let chain=t=>P(s*W*.211*t,1.33+.221*t*t,.208-.077*t*t);
 edge(chain(u),chain(v),.004);
 jewel(chain(u),.006,i%3?trim:color,i%3?0:1.28)
 }
 for(let i=0;i<3;i++){
 let a=1.187+i*.043;
 edge(P(s*.016,a,.219),P(s*.061,a+.052,.208),.005);
 edge(P(s*.061,a+.052,.208),P(s*.016,a+.086,.219),.004)
 }
 }
 if(c===0){
 // Fluted pauldrons and leather suspender tabs.
 let shoulder=r.hands[s===1?1:0].shoulder;
 for(let i=0;i<3;i++){
 let at=(u,h)=>offset3(shoulder,chest,s*(.054+u*.131),h-.047*i,-.147+.145*i);
 let A=at(0,.055),B=at(1,.081),C=at(.78,-.057);
 triangle(A,B,C,'#4c5561');edge(B,C,.009);edge(A,B,.007)
 }
 }else if(c===1){
 for(let i=0;i<3;i++){
 let A=P(s*.213,Y-.076+i*.013,.119),B=P(s*(.34+i*.036),Y+.032-i*.041,-.068);
 rod(A,B,.036,0,i%2?trim:plate,0,6)
 }
 }
 }
 if(c===2&&!r.far){
 let A=P(-.174,.964,-.431),B=P(.28,1.694,-.35);
 lathe(A,B,[[0,.069],[.91,.099],[1,.119]],'#39221a',10,-31);
 edge(mix3(A,B,.94),B,.118);
 for(let i=0;i<7;i++){
 let E=P(.411+.065*sin(i*3.53),1.979+.062*cos(i*6.8),-.383+.057*cos(i*2.34));
 edge(B,E,.007,'#815433');rod(mix3(B,E,.65),E,.025,.011,i%2?color:'#e6d29b')
 }}
 if(c===3){
 let n=detail?36:18,rows=detail?8:4;
 let point=(i,j)=>{
 let t=j/rows,a=c===0?.73*(i*2/n-1):TAU*i/n,wave=.027*sin(a*9+time*2)*t;
 let R=.255+t*(c===0?.075:.176)+wave;
 let y=1.04-t*(c===0?.52:.887)+.061*t*Math.abs(sin(a));
 return offset3(root,pelvis,sin(a)*R,y-1.05,cos(a)*R*.86+motion.gait*sin(a)*t*.38+.043*t)
 };
 fabricGrid(n,rows,point,(i,j,A,B,C,D)=>{
  suitQuad(A,B,C,D,i%6===0?plate:cloth,i%6===0?-30:-32,i/n,j/rows,(i+1)/n,(j+1)/rows);
  if(j===rows-1||j===rows-2)edge(C,D,j===rows-1?.01:.004);
  if(i===0||i===n-1||i%6===0)edge(A,D,.006)
 })
 }
}

function gauntlet(hand,plate,trim,detail){
 if(!hand.at)return;
 let {at,fingers,wrist,grip,back}=hand;
 let leather='#392823';
 lathe(wrist,at(0,.023,.031),[[0,.044,.035],[.46,.058,.035],[1,.056,.022]],leather,10,-31,back);
 for(let i=0;i<5;i++){
 let [a,b,c,d]=fingers[i];
 let r=i===4?.016:.013;
 rod(a,b,r,r,leather,-.24,6);rod(b,c,r,r*.91,leather,-.24,6);rod(c,d,r*.94,.01,leather,-.24,6);
 if(detail&&i<4){
 let A=plus(a,back,.006),B=plus(b,back,.006);
 rod(A,B,.014,.012,plate,0,7);
 rod(A,mix3(A,B,.16),.015,.015,trim,0,7);
 const axis=norm(sub(c,b)),pad=plus(b,back,.003);
 lathe(plus(pad,axis,-.012),plus(pad,axis,.013),[[0,.012],[.45,.016],[1,.013]],plate,10,0,back);
 lathe(mix3(b,c,.24),mix3(b,c,.87),[[0,.014],[.69,.013],[1,.012]],plate,9,0,back);
 rod(mix3(b,c,.78),mix3(b,c,.88),.013,.013,trim,0,9)
 }
 }
 for(let i=0;i<3;i++){
 let v=-.064+i*.024;
 lathe(at(0,v,.044),at(0,v+.025,.043),[[0,.049,.019],[.78,.056,.024],[1,.055,.022]],plate,12,-30,back)
 }
}

// Mantle, overlapping lames and field gear are anchored to the articulated body.
function regalia(p,r,detail,plate,cloth,gold,color,fitted=true){
 const {P,chest,neck,hands}=r,c=p.c;
 const height=dot(sub(neck,P(0,0,0)),chest[1]);
 const wire=(a,b,w,col=gold,g=0)=>rod(a,b,w,w,col,g,detail?5:3);
 const pin=(a,w,col=gold)=>lathe(plus(a,chest[2],-.006),plus(a,chest[2],w*.63),[[0,w],[.5,w*.93],[1,.001]],col,detail?9:5,0,chest[1]);
 const scale=c===1||c===2?.86:1;
 // Curved surfaces wrap a padded collar. A class-specific facing peeks through.
 let rows=detail?12:fitted?6:4,n=detail?52:fitted?24:16;
 function fold(i,j){
 let a=i*TAU/n,t=j/rows,f=cos(a),flute=sin(t*17+2*sin(a*2)+.4*cos(7*a));
 let h=height+.067-t*(.16+.104*max(0,f)**4)+.023*sin(a*3+t*2)+.009*flute;
 let rad=.141+.128*t+.018*flute+.023*sin(t*3.14);
 return P(scale*rad*sin(a),h,rad*f*(1-.1*t))
 }
 fabricGrid(n,rows,fold,(i,j,a,b,e,d)=>{
 suitQuad(a,b,e,d,j===rows-1?'#644932':cloth,-32,i/n,j/rows,(i+1)/n,(j+1)/rows);
 if(j===rows-1)wire(d,e,.004)
 })
 for(let {s,shoulder,elbow} of hands){
 let heavy=c===0||c===3,front=chest[2],wide=heavy?.18:.139;
 let origin=mix3(shoulder,elbow,.13);
 const at=(x,y,z)=>offset3(origin,chest,x*s,y,z);
 // Each shell has a rolled lower lip, dark undercut and central raised rib.
 for(let k=0;k<(heavy?3:2);k++){
 let S=(t,v)=>{
 let a=t*3.68-1.84,R=wide*(.94+.095*k+.096*v+.045*cos(4*a));
 return at(R*cos(a)+.024*k,.147-.079*k-.087*v-.055*Math.abs(sin(a))+.02*cos(3*a),R*sin(a))
 };
 let steps=detail?26:fitted?10:7;
 for(let j=0;j<steps;j++){
 let t=j/steps,u=(j+1)/steps,A=S(t,0),B=S(u,0),C=S(u,1),D=S(t,1);
 suitQuad(A,B,C,D,k===1?'#363738':plate,-30,t,0,u,1);
 if(!k)triangle(at(0,.165,0),A,B,plate);
 wire(C,D,.007,k===1?'#92816b':gold);
 if(detail&&j%5===2)pin(S(t,.74),.008)
 }
 }
 // Layered short fur follows the collar around to the back.
 if(c===0||c===2){
 let count=detail?570:fitted?93:36;
 for(let i=0;i<count;i++){
 let a=.56+(i*.618034%1)*2.57,t=(i*.754877%1),u=sin(a),v=cos(a);
 let R=.139+.145*t,L=(.033+.061*(i*.3383%1))*(c===0?1:.72);
 let base=P(s*u*R*scale,height+.025-.105*t+.052*u-.09*max(0,v),v*R*.88);
 let tip=offset3(base,chest,s*L*u,L*(.38-1.3*t)-.013*sin(i),L*v+.018*cos(i));
 let side=offset3([0,0,0],chest,v*.013,.004,-s*u*.013);
 let col=(c===0?['#4c3b31','#786450','#a28c70','#635141','#443835']:['#433627','#61513a','#92754e','#514030','#674c35'])[i%5];
 triangle(plus(base,side),plus(base,side,-1),tip,col,-.24);
 if(detail)triangle(plus(base,side,.38),plus(base,side,-.38),plus(tip,chest[1],.009),i%3?'#7b6956':'#b49b78',-.23)
 }
 }
 // Belt pouches and bronze clasps.
 let belt=(u,y,v)=>P(s*scale*(.224+u),1.041+y,.079+v);
 for(let [lo,hi,d,col] of [[-.115,.032,.083,'#40251b'],[-.042,.043,.092,'#5a3727']]){
 let A=belt(-.049,lo,d),B=belt(.058,lo,d),C=belt(.058,hi,d),D=belt(-.049,hi,d);
 quad(A,B,C,D,col,-.22);quad(B,belt(.058,lo,-.069),belt(.058,hi,-.069),C,col,-.22);
 quad(D,C,belt(.058,hi,-.069),belt(-.049,hi,-.069),col,-.22);
 wire(A,B,.003,'#ac8052')
 }
 pin(belt(.004,-.025,.096),.012);
 if(detail){
 let A=P(s*.12*scale,height-.105,.223);
 pin(A,.042);pin(plus(A,front,.021),.027,plate);
 for(let i=0;i<14;i++){
 let t=i/14,u=(i+1)/14;
 let link=v=>P(s*.123*scale*(1-v),height-.105-.071*sin(v*1.57),.233+.042*v);
 wire(link(t),link(u),.0036);pin(link(t),.0047)
 }
 }
 }
}

// Each ornament follows its anchor. None of these vertices enter the combat simulation.
function ornaments(p,r,detail,suit){
 const crown=tierOf(p,4),aura=tierOf(p,5),rank=suit?0:tierOf(p,1);
 if(crown){
  const [,light,metal,gold]=houses[crown],H=(a,h,d=0)=>offset3(r.neck,r.head,(.123+d)*sin(a),[.255,.249,.276,.252][p.c]+h+.023*(1-cos(a)),.032+(.135+d)*cos(a));
  for(let i=-12;i<12;i++){
   let a=i*TAU/24,b=(i+1)*TAU/24;
   quad(H(a,0),H(b,0),H(b,.022),H(a,.022),gold);
   if(Math.abs(i)<=[0,1,4,6,3,5,4,6,4,5,6][crown]&&(!(i%2)||![2,5,8,10].includes(crown))){
    let height=.043+.012*min(5,crown)*(1-Math.abs(i)/(crown+1))+.038*sin(crown*i+.45);
    if(crown===3||crown===7)height=.042+.007*Math.abs(i);
    if(crown===9||crown===4)height+=i===-3?.067:0;
    let tip=H(a+sin(i*crown)*.16,height,.016+.007*Math.abs(i));
    triangle(H(a-.145,.011),H(a+.145,.011),tip,metal);
    rod(H(a,.012,.005),tip,.009,.001,i%2?gold:light,i%2?0:1+.12*crown,5)
   }
  }
  if(detail)halo(H(0,.034,.019),.035+.014*crown,light,.07*crown)
 }
 if(rank>=1){
  const [,light,metal,gold]=houses[rank];
  for(let {shoulder,s} of r.hands)for(let i=0;i<[0,1,2,3,1,3,2,3,2,2,3][rank];i++){
   let Q=(x,y,z)=>offset3(shoulder,r.chest,s*x,y,z-.08*i);
   let tip=Q([.239,.158,.182,.207][p.c]+i*.029+.036*cos(rank*1.74+i),.102+.046*i+.071*sin(rank*2.51+s*i),.042),A=Q(.024,.128,.098),B=Q(.15,.005,.105),C=Q(.139,.102,.143);
   if(rank===10&&p.c===0){
    const D=Q(.246-i*.018,.135,.11),E=Q(.262-i*.018,.001,.09);
    quad(A,D,E,B,metal);rod(A,D,.013,.013,gold);rod(D,E,.013,.01,gold);
    triangle(C,D,B,gold);tip=D
   }else if(rank===10&&p.c===3){
    const Qn=a=>Q(.105+.146*cos(a),.045+.081*sin(a),.065*sin(a));
    for(let j=0;j<14;j++)rod(Qn(j*TAU/14),Qn((j+1)*TAU/14),.005,.005,i?gold:light,1,4);continue
   }else{
    if(rank===10&&p.c===1)tip=Q(.115,.16+i*.026,.04);
    if(rank===10&&p.c===2)tip=Q(.16,.16+.068*i,-.086);
    triangle(A,B,C,metal);triangle(B,tip,C,gold);triangle(A,C,tip,metal)
   }
   rod(C,tip,.008,.002,light,1.38,4);if(detail)halo(C,.091,light,.22)
  }
 }
 if(detail&&rank&&p.gear.every((v,j)=>v===rank*6+j)&&(inTown()||forgeOpen())){
  const spin=time*TAU/20,phase=time%6;
  const loop=(a,j)=>r.P(.32*cos(a)*cos(spin*j),1.55+.32*sin(a),-.32+.14*cos(a)*sin(spin*j));
  if(rank>=8)for(let j of [1,2])for(let i=0;i<28;i++)if(i%7!==0)rod(loop(i*TAU/28,j),loop((i+1)*TAU/28,j),.006,.005,houses[rank][3],1.24,4);
  if(phase<1.4)halo(r.P(0,1.1+phase*.39,.235),.17,houses[rank][1],.48*sin(phase*2.24))
 }
 if(!aura)return;
 const subtle=typeof inTown==='function'&&!inTown()&&!forgeOpen()&&!!p.id;
 const light=houses[aura][1],N=subtle?5:detail?8+min(aura,5)*6:4+min(aura,5)*2;
 for(let i=0;i<N;i++){
  let h=(time*(.28+.08*sin(i*4))+i*.618)%1,a=time*.67+i*2.4+h+(aura>5?.52*sin(aura*h+i):0);
  const point=t=>[p.x+sin(a+t)*(.53+.18*cos(h*6+i)),.06+(h+t)*(.61+.235*min(aura,5)),p.z+cos(a+t)*.46];
  let v=sin(Math.PI*h);
  rod(point(0),point(.026*v),.009*v,0,light,1.62,3);
  if(detail&&!subtle)halo(point(0),.068+.014*min(5,aura),light,v*.067*min(aura,5))
 }
 if(!subtle&&aura>=4)for(let i=0;i<24;i++){
  let a=i*TAU/24+time*.26,Q=(t,h)=>{
   let d=.405+.042*cos(aura*t);
   return r.P(d*cos(t),1.67+d*sin(t)+h,-.404+.041*sin(t*p.c))
  };
  rod(Q(a,0),Q(a+.19,0),.005,.005,light,1.51,4);
  if(i%3===0)rod(Q(a,-.018),Q(a,.018),.01,0,light,1.74,4)
 }
}

// A fitted travelling harness, separate from the armour and cape unlocks.
function tailoring(p,r,detail,rank,metal,trim,cloth){
 const {P,chest,neck,root,pelvis,hands,motion}=r,c=p.c;
 const Y=dot(sub(neck,P(0,0,0)),chest[1]),W=c===1||c===2?.84:1;
 let fabric=rank?cloth:['#691e21','#30213d','#114138','#1c3655'][c];
 let leather='#452a1f',edge=rank?trim:'#a18156',steel=rank?metal:'#455160';
 const seam=(A,B,w,col=edge)=>rod(A,B,w,w*.96,col,0,detail?5:3);
 const rivet=(p,w,col=edge)=>lathe(plus(p,chest[2],-.004),plus(p,chest[2],w*.88),[[0,w],[.47,w*.9],[1,0]],col,7);
 if(rank<2){
  // Bias-cut scarf with overlapping folds and a wind-driven free end.
  const fold=(a,t)=>{
   let q=.011*sin(21*t+1.5*sin(2*a))+.006*sin(6*a+7*t);
   let radius=.139+.117*t+q;
   return P(W*sin(a)*radius,Y+.051-.187*t-.054*t*cos(a)+q+.031*sin(a+t),radius*cos(a)*.94)
  };
  const steps=detail?42:16,rows=detail?10:4;
  fabricGrid(steps,rows,(i,j)=>fold(i*TAU/steps,j/rows),(i,j,A,B,C,D)=>{
   suitQuad(A,B,C,D,fabric,-32,i/steps,j/rows,(i+1)/steps,(j+1)/rows);
   if(j===rows-1)seam(C,D,.004,edge)
  })
  let back=(t,x)=>{
   let wave=sin(time*2.7-6*t+p.id),length=c===3?1.23:c===0?.93:.72;
   return P(.12*W+t*(.184+.08*wave)+x*(.071+.036*t),Y-.051-t*length+.052*x*t+.069*wave*t+.29*motion.m.run*t,-.131-.35*t-.055*wave-.44*motion.m.run*t+.041*x*x)
  };
  fabricGrid(12,4,(i,j)=>back(i/12,j*.5-1),(i,j,A,B,C,D)=>{
   suitQuad(A,D,C,B,fabric,-32,j/4,i/12,(j+1)/4,(i+1)/12);
   if(j===0)seam(A,B,.003)
  })
  // Stitch the diagonal strap to the chest, not the hand holding the weapon.
  function strap(t,x){
   let q=(.76-1.48*t)+x*.119;
   return P(.262*q*W,1.148+.514*t+.022*x,.022+(.178+.042*sin(Math.PI*t))*Math.sqrt(max(0,1-q*q)))
  }
  for(let j=0;j<19;j++){
   let a=j/19,b=(j+1)/19;
   suitQuad(strap(a,-1),strap(b,-1),strap(b,1),strap(a,1),leather,-31,a,0,b,1);
   for(let s of [-1,1]){
    seam(strap(a,s),strap(b,s),.004,'#70422a');
    if(detail)seam(strap(a,s*.76),strap(a+.022,s*.76),.0019,'#c8aa78')
   }
   if(j%4===2)rivet(strap(a,0),.009)
  }
  for(let s of [-1,1]){
   seam(strap(.47,s),strap(.62,s),.008);
   seam(strap(.545+.075*s,-1),strap(.545+.075*s,1),.008)
  }
  for(let {shoulder,s,elbow} of hands){
   const count=c===0?3:c===3?1:2,width=c===0?.176:.137;
   for(let k=0;k<count;k++){
    let center=mix3(shoulder,elbow,.013+.167*k);
    const shell=(a,v)=>offset3(center,chest,s*(.015+(.83+.2*v)*width*cos(a)),.126-.057*v-.057*Math.abs(sin(a))-.043*k+.019*cos(a*4),.015+width*sin(a));
    for(let i=0;i<14;i++){
     let a=i*.248-1.736,b=a+.248,A=shell(a,0),B=shell(b,0),C=shell(b,1),D=shell(a,1);
     suitQuad(A,B,C,D,k%2?'#303538':steel,-30,i/14,0,(i+1)/14,1);
     if(!k)triangle(A,B,plus(center,chest[1],.138),steel);
     seam(C,D,.006,i%4?'#88837a':edge);
     if(i%4===1&&detail)rivet(C,.008)
    }
   }
  }
 }
 // Riveted belt, buckle, hanging split cloth and a side purse.
 let belt=(a,h,w=.253)=>offset3(root,pelvis,w*sin(a),h,.212*cos(a));
 for(let i=0;i<28;i++){
  let a=TAU*i/28,b=TAU*(i+1)/28;
  suitQuad(belt(a,-.065),belt(b,-.065),belt(b,.009),belt(a,.009),leather,-31,i/28,0,(i+1)/28,1);
  if(i%2===0)rivet(belt(a,-.026),.012)
 }
 for(let s of [-1,1]){
  seam(belt(.21*s,-.066),belt(.21*s,.009),.009);
  seam(belt(-.21,-.028+.039*s),belt(.21,-.028+.039*s),.009);
  if(c!==3)for(let j=0;j<9;j++)for(let i=0;i<6;i++){
   const hem=(u,t)=>{
    let a=s*(.08+.83*u+.094*sin(3*t+time)*t);
    let R=.259+t*(.138+.021*cos(12*u)+.044*sin(4*t+time*2));
    return offset3(root,pelvis,sin(a)*R,-.05-t*([.52,.32,.43][c]-.14*u)+.033*t*sin(9*u+time),cos(a)*R*.88+.046+t*(s*motion.gait*.33+.044*sin(time*3+u)))
   };
   let a=i/6,b=(i+1)/6,u=j/9,v=(j+1)/9,A=hem(a,u),B=hem(b,u),C=hem(b,v),D=hem(a,v);
   suitQuad(A,B,C,D,fabric,-32,a,u,b,v);
   if(j===8)seam(C,D,.005);
   if(!i)seam(A,D,.004)
  }
 }
 if(detail){
  let pocket=(y,z=0)=>offset3(root,pelvis,-.249,y,.064+z);
  lathe(pocket(-.212),pocket(-.014),[[0,.051,.036],[.17,.088,.056],[.68,.089,.059],[1,.068,.044]],leather,12,-31,pelvis[2]);
  seam(pocket(-.098,.064),pocket(.011,.048),.019,'#714b34');rivet(pocket(-.086,.078),.014)
 }
}
