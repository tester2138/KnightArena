// All ten creatures use the same streamed WebGL buffer as the actor pass.
// Curved sections carry normals and local UVs across a bending spine. No asset fetches.
const beastRows=[[],[]],beastDyes=new Map(),beastFeet=new Map(),beastSockets=new Map();
const beastClamp=x=>Math.max(0,Math.min(1,x));
function beastDye(c){
 if(!beastDyes.has(c)){
  const [r,g,b]=rgb(c).map(x=>Math.round(31*x));
  beastDyes.set(c,r*1024+g*32+b)
 }
 return beastDyes.get(c)
}
// Fill the short gap between snapshots only while a cast is in progress.
function castFraction(q){
 const a=q.warning;
 if(!a)return 0;
 const state=beastFeet.get(q.id);
 const t=typeof time==='number'?time:0;
 if(state&&state.sample!==w.time){state.stamp=t;state.sample=w.time}
 return beastClamp(1-(a.end-w.time-min(.088,max(0,t-(state?.stamp??t))))/a.span)
}
function mythic(p,d){
 const b=Wilds.get(p.beast),{form,light}=b,sides=[-1,1],S=b.size;
 const low=d>55||idx>12300000,mid=low||d>32||typeof phone!=='undefined'&&phone;
 const skin=-20,fur=-21,shell=-22,iron=-23,ice=-24,hide=-25,horn=-26,plume=-27;
 const base=b.base,trim=b.trim,ivory='#edd4a0',brass='#d89f4b',black='#1a1322',coal='#2b2331',golden='#ffde88';
 const rage=p.hp<=p.maxHP*.5,wind=p.warning;
 const clock=typeof time==='number'?time:0;
 const t=clock+p.id*1.32,breath=sin(t*2.12)*.094+(rage ? 0.048*sin(t*4.24):0);
 const cast=castFraction(p);
 const death=p.dead?beastClamp(((p.kind===5?48:50+16*p.beast)-p.dead)/1.55):0;
 let gait=beastFeet.get(p.id);
 if(!gait||gait.time>clock||clock-gait.time>.8){
  gait={x:p.x,z:p.z,time:clock,stride:0,move:0,hit:0};beastFeet.set(p.id,gait)
 }
 const dt=min(.12,clock-gait.time);
 const travel=hypot(p.x-gait.x,p.z-gait.z);
 gait.move+=(+!!p.run-gait.move)*min(1,dt*10);
 gait.stride+=min(travel,.6)*1.77/S;
 gait.time=clock;gait.x=p.x;gait.z=p.z;
 const step=gait.stride,move=gait.move;
 const foot=phase=>sin(step+phase)*move;
 const recoil=(p.hit||0)*.88;
 const recent=typeof impacts41==='undefined'?null:impacts41.find(e=>e.from===p.id&&clock-e.at<.75);
 const swing=recent?beastClamp((clock-recent.at-.085)/.635):1;
 const attack=wind?.kind??recent?.kind??-1;
 const load=wind?Math.sin(Math.PI*beastClamp(cast*.64))*(1-beastClamp((cast-.78)*5)):0;
 const interrupted=recent?.interrupted;
 const strike=wind?beastClamp((cast-.78)/.22)**2:recent&&!interrupted?1-swing*swing*(3-2*swing):0;
 const open=wind?min(1,cast*1.85):recent?1-swing:0;
 const dazed=beastClamp((p.lock||0)*3.2);
 const raised=attack===2||attack===6,slam=attack===3||attack===7;
 const air=slam?1.31*load:raised ? 0.38*load:0;
 const Y=breath+move*.094*sin(step*2)+load*(raised ? 0.71:slam?-.63:.31)-strike*.44-recoil-dazed*.86;
 // A torso twist for sweeps, a planted charge for a cleave and a brief
 // suspension before the slam. Grounded feet keep their own gait.
 const twist=attack===0||attack===7 ? 0.77*(load-strike*1.23):attack===1?-.25*load:0;
 const drive=(strike*(attack===1?1.38:.36)-load*.29)+dazed*.4;
 const lean=(raised ? 0.09*load:0)-dazed*.16;
 const drop=death*death,ca=cos(p.yaw),sa=sin(p.yaw);
 const pose=(V,x,y,z)=>{
  const m=beastClamp((y-.32)*.32);
  const X=x+m*(twist*z*.43+(interrupted ? 0.22*(1-swing):0));
  const Z=z+drop*y*.38+m*(drive-twist*x*.41-lean*y);
  V[0]=p.x+S*(X*ca+Z*sa);V[1]=S*((y+air+lean*z*m)*(1-drop*.78)-drop*2.85);V[2]=p.z+S*(Z*ca-X*sa);
  return V
 };
 const point=([x,y,z])=>pose([],x,y,z);
 const sockets=[];beastSockets.set(p.id,sockets);
 const socket=a=>sockets.push(point(a));
 const P=(a,x=0,y=0,z=0)=>[a[0]+x,a[1]+y,a[2]+z];
 const ornate=!mid&&(typeof qualityScale==='undefined'||qualityScale>=.75);
 const etched=!low&&d<44;
 // Tapered, folded plates on a moving joint. The raised spine catches
 // directional light even on hardware with no screen derivatives.
 // Parallel transport prevents a sudden twist as a neck or tail bends past the vertical.
 function loft(path,c=base,m=skin,n=10,side=[1,0,0],flute=0){
  const count=low?max(4,n>>1):mid?max(5,Math.round(n*.74)):n;
  const table=unitCircle(count),tint=beastDye(c);
  let u=side,v=0,rx=0;
  for(let j=0;j<path.length;j++){
   const row=path[j],a=path[max(0,j-1)],e=path[min(path.length-1,j+1)];
   const line=plus(e,a,-1),len=max(.0001,Math.sqrt(dot(line,line))),axis=norm(line);
   const A=max(.002,row[3]),B=max(.002,row[4]??A);
   if(!j)rx=max(4,Math.round(A*26),Math.round(path[path.length>>1][3]*26));
   if(j){const f=plus(row,a,-1);v+=Math.sqrt(dot(f,f))*4.25}
   if(Math.abs(dot(axis,u))>.985)u=Math.abs(axis[1])<.92?[0,1,0]:[0,0,1];
   const h=norm(cross(axis,u));u=cross(h,axis);
   const slopeX=(a[3]-e[3])/len,slopeY=((a[4]??a[3])-(e[4]??e[3]))/len;
   const dst=beastRows[j&1],last=beastRows[1-(j&1)];
   for(let i=0;i<=count;i++){
    const X=table[i*2],Z=table[i*2+1],ridge=flute&&(i&1)?1-flute:1;
    const ax=X*A*ridge,az=Z*B*ridge;
    const localX=row[0]+ax*u[0]+az*h[0],localY=row[1]+ax*u[1]+az*h[1],localZ=row[2]+ax*u[2]+az*h[2];
    const R=dst[i]??(dst[i]=[[0,0,0],[0,0,0],[0,0,0]]);
    const V=R[0],N=R[1],D=R[2];
    pose(V,localX,localY,localZ);
    const nx=X/A,nz=Z/B,ny=nx*X*slopeX+nz*Z*slopeY;
    const k=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);
    const x=(u[0]*nx+h[0]*nz+axis[0]*ny)*k,l=(u[2]*nx+h[2]*nz+axis[2]*ny)*k;
    N[0]=ca*x+sa*l;N[1]=(u[1]*nx+h[1]*nz+axis[1]*ny)*k;N[2]=ca*l-sa*x;
    D[0]=i/count*rx;D[1]=v;D[2]=tint;
    if(i&&j){
     const L=last[i-1],M=last[i],Q=dst[i-1];
     vertex(L[0],L[1],L[2],m);vertex(M[0],M[1],M[2],m);vertex(Q[0],Q[1],Q[2],m);
     vertex(M[0],M[1],M[2],m);vertex(V,N,D,m);vertex(Q[0],Q[1],Q[2],m)
    }
   }
  }
 }
 const R=(p,r,s=r)=>[...p,r,s];
 function mass(pos,x,y,z,c=base,m=skin,n=12){
  const rows=[],K=n>=12&&!mid?8:low?4:6;
  for(let i=0;i<=K;i++){
   const a=(i/K-.5)*Math.PI;
   rows.push(R(P(pos,0,y*sin(a)),x*cos(a),z*cos(a)))
  }
  loft(rows,c,m,n)
 }
 function curve(path,r,end=0,c=base,m=skin,n=8){
  loft(path.map((v,i)=>R(v,r+(end-r)*i/(path.length-1))),c,m,n)
 }
 const fang=(a,v,e,r,c=ivory,m=horn)=>loft([R(a,r),R(v,r*.63),R(e,.002)],c,m,8,[1,0,0],.14);
 const cut=(a,z,r,c=trim,m=iron)=>loft([R(a,.004),R(mix3(a,z,.23),r,r*.62),R(z,.004)],c,m,7);
 const beam=(a,z,r,s,c=light,g=1.38,n=7)=>rod(point(a),point(z),r*S,s*S,c,g,n);
 function gem(a,r,c=light,amp=.52){
  const g=1.18+.71*open+.32*sin(t*3.5+a[0]);
  beam(P(a,0,-r*1.29),a,0,r,c,g,7);beam(a,P(a,0,r*1.54),r,0,c,g,7);
  if(!mid&&amp)halo(point(a),S*r*4.2,c,amp)
 }
 function vane(a,b,c,width,col,material,edge=light){
  loft([R(a,width*.18,.04),R(mix3(a,b,.62),width,.155),R(b,.87*width,.117),R(c,.004)],col,material,ornate?8:6,[0,1,0],.12);
  if(ornate){
   const h=P(b,0,0,.15);
   beam(a,h,.021,.037,edge,.96+.43*open,4);
   beam(h,c,.037,.004,edge,1.22,4)
  }
 }
 function eyelet(a,s,r,tilt=.04){
  const outer=P(a,s*r*1.16,tilt,-.046);
  beam(P(a,-s*r,-tilt),outer,r*.54,r*.34,light,2.26);
  beam(P(a,0,-r*.43,.041),P(a,0,r*.64,.041),r*.13,.005,black,.39);
  if(!low)halo(point(a),r*S*4.5,light,.67)
 }
 function band(a,z,r,c=brass){
  loft([R(a,r*.89),R(mix3(a,z,.18),r),R(mix3(a,z,.78),r),R(z,r*.89)],c,iron,12)
 }
 function claw(a,s,r){
  for(let i=-1;i<=1;i++){
   const toe=P(a,i*.26*r,.12*r,.19*r);
   fang(toe,P(toe,i*.06*r,.12*r,.38*r),P(toe,(.12*i+s*.06)*r,-.21*r,(.82-.16*Math.abs(i))*r),.17*r)
  }
 }
 // Four-stage gait: shoulder, elbow, lifted heel and grounded toes.
 function legs(y,r,spread,depth,deer=false){
  for(const s of sides)for(const f of sides){
   const phase=(s*f<0?Math.PI:0)+(f<0 ? 0.43:0),lift=max(0,foot(phase)),stride=foot(phase+1.57);
   const a=[s*spread,y,f*depth],knee=P(a,s*r*.48,-y*.37+lift*.22,-f*.54+stride*.24);
   const heel=[s*(spread+r*.25),.86+lift*.58,f*depth+stride*.87-.27];
   const toes=P(heel,0,-.58+lift*.11,.27);
   const thin=deer ? 0.37:.6;
   loft([R(P(a,0,r*.53),.04),R(a,r,r*1.18),R(mix3(a,knee,.6),r*.9),R(knee,r*thin),R(mix3(knee,heel,.47),r*thin*.86),R(heel,r*thin*.61),R(toes,r*thin*.8)],base,deer?fur:skin,12);
   if(!deer){
    mass(toes,r*.66,.31,r*.88,base,skin,10);
    claw(toes,s,r*1.32);
    cut(P(knee,0,.21),P(knee,s*.6,.52,-1.08),.36,trim);
   }else{
    for(const j of sides)loft([R(P(toes,j*.095,-.25,.08),.13,.32),R(P(toes,j*.095,-.055,.09),.13,.25),R(P(toes,0,.13,-.07),.12)],'#292422',horn);
    band(P(heel,0,-.13,.05),P(heel,0,.04),.18)
   }
  }
 }
 // Sculpted lower jaw and maxilla are independent. Teeth stay attached as the mouth opens.
 function reptile(a,yaw,r,part=0){
  const A=(x,y,z)=>P(a,r*(x*cos(yaw)+z*sin(yaw)),y*r,r*(z*cos(yaw)-x*sin(yaw)));
  const jaw=.12+open*.66+.04*sin(t*3+part);
  loft([R(A(0,0,-1),.32*r),R(A(0,0,-.5),.82*r,.84*r),R(A(0,.07,.1),.86*r,.76*r),
   R(A(0,.04,.57),.68*r,.47*r),R(A(0,-.06,1.17),.43*r,.29*r),R(A(0,-.09,1.64),.49*r,.33*r),
   R(A(0,-.19,1.94),.32*r,.19*r),R(A(0,-.28,2.04),.046*r)],base,skin,16);
  const J=(x,y,z)=>A(x,y-.42-jaw*(z+.1)*.58,z);
  loft([R(J(0,0,-.52),.52*r),R(J(0,-.02,.21),.69*r,.39*r),R(J(0,0,1.17),.47*r,.21*r),R(J(0,.04,1.77),.32*r,.13*r),R(J(0,.07,1.92),.011)],trim,skin);
  beam(J(0,.15,.09),J(0,.17,1.6),.29*r,.17*r,open>.46?light:'#812342',.77+open);
  for(const s of sides){
   const top=A(s*.53,.4,-.32),bend=A(s*1.11,1.31,-1.14);
   // A hydra flares three separate, ribbed hoods. The dragon has a
   // serrated ember frill, the eclipse beast carries a split ivory mask.
   if(etched&&form==='hydra'){
    for(let j=0;j<6;j++){
     const k=j/5,f=sin(k*Math.PI),span=1.39+f*(.58+.47*open);
     vane(A(.54*s,.39-k*1.3,-.42),A(s*span*.82,.85-k*2.23,-.69),
      A(s*span,1.09-k*3.16,-1.15),.31*r,j%2?'#316f58':'#496759',shell);
     if(ornate&&j===2)gem(A(s*span*.82,.85-k*2.23,-.52),r*.143)
    }
   }else if(etched&&form==='dragon'){
    for(let j=0;j<4;j++){
     const h=.61-j*.39;
     vane(A(.69*s,h*.58,-.27),A(s*1.48,h*1.21,-.72),A(s*(2.36-j*.21),h*2.34,-1.8),.29*r,j%2?'#ac3423':'#62202a',shell,'#ff9c33')
    }
    fang(J(.21*s,-.14,.88),J(.51*s,-.63,.74),J(.29*s,-1.26,.19),.18*r,ivory)
   }else if(etched&&form==='eclipse'){
    const crest=A(s*.35,1.07,.68);
    vane(A(s*.13,.09,1.66),A(s*.25,.58,.85),crest,.21*r,'#d9c599',iron);
    fang(crest,A(s*.67,1.92,.37),A(s*1.28,2.52,-.34),.253*r,'#d3bfff',ice);
    for(let i=0;i<3;i++)cut(A(.64*s,-.08,.58),A(s*(1.04+.31*i),-.83+.32*i,-.064*i),.16*r,'#bd9867',iron)
   }
   loft([R(top,r*.39),R(A(s*.84,.92,-.57),.29*r),R(bend,.21*r),R(A(s*1.32,1.68,-1.95),.12*r),R(A(s*1.14,1.97,-2.57),0)],ivory,horn,10,[1,0,0],.19);
   band(top,mix3(top,bend,.27),.37*r);
   cut(A(s*.15,.28,.94),A(s*1.15,.71,-.59),.33*r,trim,skin);
   // Keep a dark orbit between the cheek plates and the luminous iris.
   const socket=A(s*.514,.202,.723);
   mass(socket,.245*r,.154*r,.167*r,black,shell,10);
   eyelet(A(s*.508,.211,.88),s,.185*r,.069*r);
   loft([R(A(s*.196,.163,1.03),.039),R(A(s*.53,.387,.78),.134*r,.107*r),
    R(A(s*.782,.534,.31),.191*r,.145*r),R(A(s*1.06,.662,-.33),.009)],trim,horn,9);
   fang(A(s*.63,-.07,.38),A(s*.94,-.28,.26),A(s*1.13,-.52,-.17),.183*r,trim,shell);
   if(form==='eclipse'){
    fang(A(s*.42,.58,.23),A(s*.76,1.37,.16),A(s*.68,1.83,-.57),.21*r,'#e5b173',iron);
    band(A(s*.42,.58,.23),A(s*.54,.86,.21),.234*r,brass)
   }else if(form==='dragon'){
    fang(A(s*.36,.067,1.53),A(s*.6,.36,1.61),A(s*.43,.67,1.42),.156*r)
   }
   mass(A(s*.224,.133,1.72),.1*r,.073*r,.14*r,black,horn,6);
   for(let i=0;i<(mid?3:7);i++){
    const z=1.72-i*.184,x=s*(.34+(1.72-z)*.19);
    fang(A(x,-.286,z),A(x,-.45,z+.017),A(x*.87,-.53-(i%3===0 ? 0.18:0),z-.024),r*.077);
    if(!mid&&i%2)fang(J(x,.1,z),J(x,.264,z),J(x*.9,.37,z+.02),r*.073)
   }
   for(let i=0;i<4;i++)fang(A(s*.57,.34-i*.23,-.15),A(s*(1+i*.053),.58-i*.33,-.46),A(s*(1.61-i*.13),1-i*.54,-1.34),.22*r,trim,shell)
  }
  for(let i=0;i<3;i++)cut(A(0,.68-i*.067,.14-i*.45),A(0,1.38-i*.07,-.73-i*.68),.24*r,trim);
  for(let j=0;j<3;j++)cut(A(0,.27+.15*j,1.67-j*.41),A(0,.42+.21*j,1.37-j*.42),.131*r,trim,horn);
  gem(A(0,.57,.586),.136*r);
  socket(A(0,-.45,1.85))
 }

 function membrane(a,b,c,s){
  // Bow the sail between two fingers. Veins fan out from the wrist.
  const at=(u,v)=>{
   const m=mix3(b,c,v),sag=sin(Math.PI*v);
   return P(mix3(a,m,u),s*sag*u*.11,sag*(u*u*.58+sin(u*Math.PI)*.26),sag*(.41*u-.67*sin(u*Math.PI)))
  };
  const M=mid?3:7,K=mid?3:6,cloth=beastDye(form==='eclipse'?'#694389':'#a43c2e');
  const patch=(x,y,z,i,j,k)=>{
   const n=norm(cross(plus(y,x,-1),plus(z,x,-1)));
   vertex(point(x),nLocal(n),[i[0],i[1],cloth],hide);vertex(point(y),nLocal(n),[j[0],j[1],cloth],hide);vertex(point(z),nLocal(n),[k[0],k[1],cloth],hide)
  };
  function nLocal(n){return [n[0]*ca+n[2]*sa,n[1],n[2]*ca-n[0]*sa]}
  for(let i=0;i<M;i++)for(let j=0;j<K;j++){
   const x=i/M,h=(i+1)/M,y=j/K,v=(j+1)/K;
   const A=at(x,y),B=at(h,y),C=at(h,v),D=at(x,v);
   patch(A,B,C,[y*4,8*x],[y*4,8*h],[v*4,8*h]);
   if(i)patch(A,C,D,[y*4,8*x],[v*4,8*h],[v*4,8*x])
  }
  if(!mid)for(const f of [.22,.58,.81]){
   const path=[];for(let k=0;k<=6;k++)path.push(at(.16+k*.123,f));
   curve(path,.037,.004,trim,skin,4)
  }
 }
 function sails(y){
  for(const s of sides){
   const flare=sin(t*1.5)*.34*(1-open)+load*1.21-strike*1.44,back=cos(t*1.5)*.32;
   const shoulder=[s*.91,y,.42],elbow=[s*2.48,y+.93+flare*.41,-1.67],wrist=[s*4.05,y+3.71+flare,.45+back];
   const end=[s*9.38,y+1.78+flare*1.82,-3.43];
   loft([R(shoulder,.67),R(elbow,.45),R(mix3(elbow,wrist,.18),.37),R(wrist,.24),R(P(wrist,s*1.03,.25+flare*.22,-.31),.18),R(end,0)],base,skin,12);
   fang(wrist,P(wrist,-s*.05,.73,.26),P(wrist,-s*.39,1.16,.68),.24);
   membrane(wrist,shoulder,elbow,s);
   let last=elbow;
   for(let k=0;k<=5;k++){
    const u=k/5;
    const tip=[s*(1.95+u*7.43),y-1.81-1.03*sin(u*2.8)+u*u*3.92+flare*(.36+1.46*u),-5.4+u*1.97];
    membrane(wrist,last,tip,s);
    if(etched){
     // Separate moving, scalloped trailing edges from the main sail.
     const a=mix3(last,tip,.54),f=sin(t*3+k*.73);
     const end=P(a,s*.51,-.72+.16*f,-.76-.44*open);
     vane(last,a,end,.31,form==='dragon'?'#8e2118':'#4b2969',hide);
     if(ornate)cut(P(a,0,.01,.03),P(end,0,-.29,-.12),.093,trim,iron)
    }
    curve([wrist,mix3(wrist,tip,.53),tip],.14,.029,base,skin);
    fang(mix3(wrist,tip,.92),tip,P(tip,s*.086,-.27,-.31),.069);
    if(!mid)cut(P(wrist,s*.22,0,0),mix3(wrist,tip,.52),.087,trim);
    last=tip
   }
  }
 }
 if(form==='dragon'||form==='eclipse'){
  const darklord=form==='eclipse',y=3.17+Y,crest=load*.66-strike*.85;
  loft([R([0,y,-3.63],.4),R([0,y,-2.23],1.33,1.19),R([0,y-.13,-1],1.54,1.42),R([0,y,.35],1.77,1.57),R([0,y+.16,1.59],1.37,1.69),R([0,y+.41,2.11],.98)],base,skin,20);
  legs(y,1.06,1.27,1.66);
  sails(y+1.04);
  const tail=[];
  for(let i=0;i<=16;i++){
   const f=i/16,r=.99*(1-f)+.026;
   const a=[sin(i*.24-t*1.55)*4.3*f,y*(1-f)**2+.48+f*f*(.96+sin(i*.34-t*1.68)*.75),-2.38-f*8.46];
   tail.push(R(a,r));if(i%2===0)fang(a,P(a,0,r+.14,-.26),P(a,0,r*1.6+.29,-.62),.19*r,trim)
  }
  loft(tail,base,skin,12);
  const neck=[],high=darklord?1.06:0;
  for(let i=0;i<=9;i++){
   const u=i/9,f=sin(Math.PI*u);
   const a=[sin(t*1.32-u)*.32*u,y+.23+u*(2.16+high+crest)+f*(.68+load*.62),1.28+u*(2.38-.58*load+.77*strike)-.42*f];
   neck.push(R(a,1.21-.52*u));
   const v=1.12-.47*u;
   if(i<7){
    const gut=P(a,0,-v*.56,v*.754);
    for(const s of sides){
     cut(gut,P(gut,s*v, .42,-.56),.285-u*.09,darklord?'#b9a1dc':'#e7a15a',horn);
     if(!mid)beam(gut,P(gut,s*v*.57,.24,-.15),.03,.008,light,.79)
    }
    fang(P(a,0,v*.5,-v*.51),P(a,0,v,-v),P(a,0,v+.66,-v*1.52),.31,trim)
   }
  }
  loft(neck,base,skin,16);
  reptile(neck.at(-1).slice(0,3),sin(t*.91)*.17,1.18);
  for(const s of sides)for(let j=0;j<7;j++){
   const a=[s*1.01,y+.95,1.43-j*.64];
   fang(a,P(a,.49*s,.48,-.6),P(a,s*(darklord?1.62:.88),1.01,-1.45),.43,trim,shell);
   if(!mid)cut(P(a,.51*s,-.26),P(a,s*.95,-.48,-1.42),.28,brass)
  }
  if(darklord){
   // Broken astrolabe rotating independently behind the horns.
   const A=(a,r)=>[r*cos(a),y+3.11+r*sin(a),-1.43];
   for(let i=0;i<12;i++){
    const a=i*TAU/12+t*.18,r=3.47+open*.56;
    curve([A(a-.19,r),A(a,r),A(a+.19,r)],.09,.09,'#cba7ff',iron);
    beam(A(a-.18,r-.21),A(a+.18,r-.21),.023,.023,light,1.45);
    cut(A(a,r-.56),A(a,r+.71),.16,ivory,ice);
    gem(A(a,r),.144)
   }
   for(const s of sides)for(let i=0;i<3;i++){
    const a=[s*1.44,y+.28,-i*.55];
    fang(a,P(a,s*(1.2+i*.28),1,-1.9),P(a,s*(3.55+i*.49),.47+sin(t+i)*.27,-4.32),.59,'#8e6bbe',ice)
   }
  }
 }else if(form==='hydra'){
  const y=1.79+Y;
  for(let i=0;i<3;i++){
   const tail=[];
   for(let j=0;j<=15;j++){
    const a=i*2.095+j*.32+.11*sin(t+j*.34),r=2.16+.29*j;
    tail.push(R([cos(a)*r,.84+.28*sin(j*.65)+.12*sin(t+j),sin(a)*r],1.12-j*.066))
   }
   loft(tail,base,skin,12)
  }
  mass([0,y,0],2.58,1.77,2.8,base,skin,18);
  for(let s=-1;s<=1;s++){
   const spine=[],a=t*1.33+s*2.36,forward=wind&&attack===4?sin(cast*8+s*1.4):0;
   for(let j=0;j<=12;j++){
    const u=j/12,v=sin(u*Math.PI),r=1.21-u*.61;
    const k=[s*(1.17+2.43*u+.57*v)+.66*sin(a+u)*u,y+u*(5.74-Math.abs(s)*1.14+.44*cos(a)+Y)+.4*v,1.19*u-1.98*v+u*(strike*1.33+forward*.46)];
    spine.push(R(k,r));
    if(j%2===0)fang(k,P(k,s*.5,.34,-r),P(k,s*.92,1.09,-r-.63),r*.33,trim,shell);
    if(j<10)for(const side of sides)cut(P(k,0,-.12,r*1.03),P(k,side*r,.49,.42),r*.24,'#bfad73',horn)
   }
   loft(spine,base,skin,14);
   reptile(spine.at(-1).slice(0,3),-.21*s+sin(a)*.21,s?1:1.22,s)
  }
 }else if(form==='wolf'||form==='boar'){
  const boar=form==='boar',y=1.88+Y,head=[.13*sin(t),y+(boar?.26:.81)+load*.36-strike*.41,1.94+strike*.84];
  loft([R([0,y,-2.32],.04),R([0,y,-1.48],.79,.82),R([0,y-.03,-.23],boar?1.02:.72,.94),R([0,y+.16,1.02],.96,1.07),R(head,.61,.71)],base,fur,14);
  legs(y,.59,.59,1.32);
  const A=(x,v,z)=>P(head,x,v-z*(boar?.36:.19),z);
  mass(head,.74,.81,.85,base,fur);
  loft([R(A(0,.07,.26),.55,.44),R(A(0,0,.95),.41,.32),R(A(0,-.02,1.44),.36,.27)],trim,fur,10);
  mass(A(0,.075,1.45),.39,.248,.173,black,shell);
  const jaw=A(0,-.35-open*.38,1.21);
  curve([A(0,-.39,.12),jaw],.36,.22,base,fur);
  socket(A(0,-.26,1.27));
  for(const s of sides){
   fang(A(s*.43,.32,-.22),A(s*.65,.99,-.31),A(s*.78,1.39,-.36),.32,base,fur);
   eyelet(A(s*.421,.25,.61),s,.132,.058);
   if(boar)fang(P(jaw,s*.25,.02),P(jaw,s*.78,.15,.29),P(jaw,s*.86,1.13,.18),.18);
   else for(let i=0;i<3;i++)fang(A(s*.31,-.17,1.23-i*.18),A(s*.31,-.33,1.25-i*.18),A(s*.25,-.5,1.29-i*.18),.086);
   for(let n=0;n<7;n++){
    const a=[s*(.54+.17*sin(n)),y+.62+sin(n)*.22,1.58-.41*n];
    fang(a,P(a,s*.34,.34,-.43),P(a,s*.63,.33,-1.04),.31,n%2?trim:base,fur)
   }
  }
  const sway=.68*sin(t*2.4);
  curve([[0,y,-1.72],[sway*.49,y+.16,-2.56],[sway,y-.35,-3.19],[sway*1.46,y-.61,-3.72]],boar?.127:.42,.06,trim,fur)
 }else if(form==='stag'){
  const y=3.35+Y;
  loft([R([0,y,-2.3],.05),R([0,y,-1.71],.86,1),R([0,y-.21,-.4],.97,1.03),R([0,y,.87],1,1.26),R([0,y,1.52],.89,1.31),R([0,y+.2,2],.51)],base,fur,18);
  legs(y,.68,.68,1.33,true);
  const head=[.13*sin(t),y+2.58+load*.47-strike*1.72,2.18+strike*.88];
  loft([R([0,y-.42,1.21],1.07),R([0,y+.75,1.45],.87,.98),R([0,y+1.64-strike,1.67+strike*.43],.63,.71),R(head,.48)],base,fur,16);
  const A=(x,h,z)=>P(head,x,h-z*(.55+strike*.36),z);
  loft([R(A(0,0,-.68),.33),R(A(0,0,0),.66,.69),R(A(0,0,.52),.48,.46),R(A(0,0,1.32),.34,.32),R(A(0,.03,1.48),.18)],'#936441',fur,14);
  mass(A(0,.13,1.35),.34,.19,.22,coal,shell);socket(A(0,0,1.46));
  for(const s of sides){
   eyelet(A(s*.436,.131,.53),s,.123);
   cut(A(s*.35,.22,-.09),A(s*1.31,.69,-.41),.236,'#996d52',fur);
   const tree=[A(s*.32,.51,-.24),A(s*.72,1.27,-.43),A(s*1.68,1.61,-.76),A(s*2.6,1.82,-1.12),A(s*3.46,2.32,-1.33),A(s*3.87,3.23,-1.44),A(s*3.55,4.31,-1.67)];
   socket(tree[5]);
   if(etched){
    for(let j=1;j<6;j++){
     const a=tree[j],h=.37+.34*sin(j*2+t*.87),b=P(a,.31*s,-.49,.34);
     const end=P(b,s*(.26+h*.41),-.4-h+.13*sin(j+t*2.17),.09);
     vane(a,b,end,.205,j%2?'#277853':'#89ba69',plume);
     if(ornate){
      const tip=P(end,.14*sin(t*2+j),-.42,.01);
      curve([end,tip],.028,.016,brass,iron,4);gem(tip,.086,light,0)
     }
    }
    for(let j=0;j<4;j++){
     const a=A(s*.71,-2.12+j*.32,.11);
     vane(a,P(a,-s*.39,-.32,.38),P(a,-s*.69,-.66,.46),.17,j%2?brass:trim,iron)
    }
   }
   curve(tree,.245,.016,'#dec087',horn,10);
   for(let i=1;i<6;i++){
    const k=tree[i],b=P(k,s*.13,.77,.27),e=P(k,-s*(i%2 ? 0.64:.24),1.44+.27*sin(i),.43);
    fang(k,b,e,.14);
    fang(b,P(b,s*.39,.32,0),P(b,s*.62,.81,-.36),.071,light);
    gem(e,.117)
   }
   for(let i=0;i<10;i++){
    const u=i*.095,a=mix3([0,y,1.39],head,u);
    fang(P(a,s*.46,.12,.16),P(a,s*(.93-u*.34),-.17,.61),P(a,s*(1.18-u*.32),-.86,.52),.29,i%2?'#b98644':'#f3cf86',fur)
   }
   for(let i=0;i<9;i++){
    const a=[s*.86,y+.72,1.72-i*.4];
    cut(a,P(a,s*.31,-.95,-.62),.26,i%2?'#195447':'#478a76',shell);
    gem(P(a,.26*s,-.63,-.41),.078)
   }
  }
  gem(A(0,.48,.42),.19)

 }else if(form==='phoenix'){
  const flap=sin(t*2.42+cast*2.2)*(1-open*.63),y=5.13+Y-.38*flap+load*.79-strike*1.21;
  loft([R([0,y-.31,-2.4],.27),R([0,y,-1.26],1.11,1.09),R([0,y,.37],1.36,1.62),R([0,y+.11,1.46],.66,.91)],base,plume,16);
  const head=[sin(t)*.23,y+1.26+load*.51-strike*.41,2.13+strike*.87];
  curve([[0,y,.86],[0,y+.69,1.28],head],.91,.56,trim,plume,12);
  mass(head,.76,.76,.87,'#e68928',plume);
  fang(P(head,0,-.13,.32),P(head,0,-.14,1.09),P(head,0,-.71,1.38),.38,ivory);
  fang(P(head,0,-.46,.42),P(head,0,-.54-.37*open,.96),P(head,0,-.48-.31*open,1.21),.246,brass);
  socket(P(head,0,-.33,1.14));
  const quill=(a,m,z,r,c)=>{
   const w=mid?6:8;
   loft([R(a,.043),R(mix3(a,m,.73),r*.93,.134),R(m,r,.13),R(mix3(m,z,.65),r*.51,.084),R(z,.004)],c,plume,w,[0,1,0]);
   if(!mid){beam(P(a,0,0,.076),P(m,0,0,.156),.042,.021,golden,.93);beam(P(m,0,0,.156),z,.021,.005,light,1.14)}
  };
  for(const s of sides){
   eyelet(P(head,s*.494,.077,.64),s,.155);
   for(let i=0;i<5;i++)cut(P(head,s*.19,i*.093),P(head,s*(1.16-i*.2),.84+i*.26,-1.11-i*.42),.25,i%2?base:golden,plume);
   const wrist=[s*4.01,y+2.09+flap*1.38+load,-.7];
   if(etched){
    // A second flight-feather fan with sun eyes. Each tip lags its wrist.
    for(let j=0;j<7;j++){
     const f=j/6,h=flap*(1+f)+load-.93*strike;
     const root=mix3([s*.86,y+.62,.62],wrist,.23+.72*f);
     const tip=[s*(2.39+f*5.64),y+.5+sin(f*2.05)*3.71+h+.27*sin(t*4-j*.5),-.42-f*.99];
     const elbow=P(mix3(root,tip,.54),s*.16,.18,.52);
     quill(root,elbow,tip,.39,j%2?'#c9391e':'#ffd666');
     if(ornate){const v=mix3(elbow,tip,.42);gem(P(v,0,0,.17),.112,'#fff6b7',0)}
    }
   }
   curve([[s*.84,y+.39,.16],[s*2.82,y+1+flap*.58,-1],wrist],.76,.41,base,plume,12);
   for(let i=0;i<19;i++){
    const f=i/18,a=mix3([s*.62,y+.13,.1],wrist,f),arc=sin(f*Math.PI);
    const v=y-2.15+f*5.65+flap*(.37+2.85*f)+load*1.69-strike*2.73;
    const z=[s*(1.14+f*8.55+arc*1.11),v-arc*1.7,-4.37+f*2.67+sin(f*7-t)*.49];
    const m=P(mix3(a,z,.52),s*.46,.56,.17);
    quill(a,m,z,.506-arc*.092,i%4===0?'#ffe180':i%2?'#df5022':'#942032');
    if(!low)quill(P(a,0,.12,.35),P(mix3(a,m,.67),0,.31,.44),P(m,0,-.31,.53),.42,i%3?trim:golden);
    if(i%3===0)gem(z,.095)
   }
   for(let i=0;i<6;i++){
    const q=P(head,s*.49,-.24-i*.27,-i*.21);
    cut(q,P(q,.44*s,-.89,-.68),.34,i%2?base:golden,plume)
   }
   const foot=[s*.59,y-2.29,.06];curve([[s*.69,y-.71,0],P(foot,0,.77,-.46),foot],.36,.12,brass,horn);claw(foot,s,.76)
  }
  for(let i=-6;i<=6;i++){
   const a=i*.49,z=[i*.62+sin(t+a)*1.19,.71+.49*Math.abs(i)+sin(t+a)*.54,-7.39+cos(a+t)*1.13];
   quill([0,y,-.58],[i*.53+sin(t+a),y-2.8,-4.47],z,.49,i%2?base:trim);
   gem(z,.166)
  }
 }else if(form==='smith'||form==='ice'){
  const frost=form==='ice',m=frost?ice:iron,steel=frost?'#4386b2':'#4b3941';
  const y=4.78+Y+load*.42-strike*.82;
  loft([R([0,y-2.07,0],1.06,.89),R([0,y-1.49,0],1.22,.93),R([0,y-.78,.12],1.49,1.07),R([0,y+.37,.12],2.31,1.29),R([0,y+1,.04],1.86,.93),R([0,y+1.4,0],.87)],steel,m,18,[1,0,0],.11);
  const head=[0,y+1.82+load*.18,.69+strike*.81];
  mass(head,.87,1.07,.86,coal,shell);
  for(const s of sides){
   const shift=s<0?0:Math.PI,v=max(0,foot(shift));
   const hip=[.81*s,y-1.58,0],knee=[1.39*s,1.87+v*.47,.38+foot(shift+1.57)*.61],heel=[1.48*s,.43+.66*v,foot(shift+1.57)*.91];
   loft([R(hip,.85),R(mix3(hip,knee,.33),.91),R(knee,.59),R(mix3(knee,heel,.28),.81),R(heel,.57)],steel,m,12,[1,0,0],.09);
   mass(P(heel,0,-.051,.26),.81,.478,1.24,base,m);
   cut(P(knee,0,.64,.42),P(knee,0,-1.2,.93),.77,trim,m);
   for(let i=0;i<4;i++){
    const a=P(hip,i*s*.25,.32,1.12-i*.17);
    cut(a,P(a,.21*s,-1.49+.16*i,.2),.39,i%2?steel:trim,m)
   }
   for(let i=0;i<4;i++){
    const u=y+.71-i*.47;
    const a=[.06*s,u-.47,1.47-i*.045];
    const v=[s*(2.14-.22*i),u+.35,.41];
    loft([R(a,.085),R(P(a,.57*s,.21,-.04),.51,.36),R(mix3(a,v,.76),.33,.56),R(v,.04)],i%2?base:steel,m,10,[0,1,0]);
    beam(a,P(a,s*.67,.27,-.09),.035,.061,light,.97)
   }
   const arm=s===1||frost?1:.37;
   const root=[s*2.09,y+.64,0],elbow=[s*(3.04+load*.54),y-.81+arm*2.18*load,-.23+strike*1.74];
   const hand=[s*(3.16-.76*strike),y-2.18+load*arm*5.45-strike*.22,1.68-load*1.27+arm*strike*2.3];
   loft([R(root,.91),R(mix3(root,elbow,.41),1.03),R(elbow,.71),R(mix3(elbow,hand,.37),.95),R(hand,.62)],base,m,12);
   band(mix3(elbow,hand,.3),mix3(elbow,hand,.46),1,trim);
   band(mix3(elbow,hand,.72),mix3(elbow,hand,.79),.82,brass);
   mass(root,1.48,1.01,1.34,trim,m,14);
   if(etched){
    for(let j=0;j<5;j++){
     const k=j*.56-.99,a=P(root,s*1.18*sin(k),.42,1.17*cos(k));
     if(frost){
      const q=P(a,s*.44,-.71,.43);
      vane(a,q,P(q,s*.13,-1.1-.41*cos(j*4),.31),.29,j%2?'#bdffff':'#619fde',ice);
      if(ornate)fang(a,P(a,-.33*s,-.39,.14),P(a,-.2*s,-1.13,.76),.17,'#8abcef',ice)
     }else{
      // Overlapping furnace louvres and heated rivets on the pauldrons.
      const end=P(a,s*.31,-1.29+.39*sin(k),.11);
      vane(a,P(a,s*.39,-.72,.32),end,.38,j%2?'#80513b':'#3a3035',iron,'#ff5c18');
      gem(P(a,0,-.27,.27),.104,light,0)
     }
    }
    if(frost)for(let i=1;i<=3;i++){
     const a=P(head,s*i*.23,.72,.37);
     fang(a,P(a,s*i*.14,.79,.22),P(a,s*i*.21,2.23-i*.36,-.02),.19,'#93daff',ice)
    }
   }
   for(let j=0;j<6;j++){
    const a=j*1.09,k=P(root,.89*s*cos(a),.56,.73*sin(a));
    fang(k,P(k,s*.41,.66,.26),P(k,s*(.78+cos(a)),(frost?2.14:1.11)+.62*sin(a),sin(a)*.75),.38,frost?'#abedff':coal,m)
   }
   mass(hand,.76,.81,.74,steel,m);
   for(let i=0;i<4;i++){
    const a=P(hand,s*(i-1.5)*.28,.23,.58);
    curve([a,P(a,0,-.37,.21),P(a,0,-.86,.086)],.21,.134,trim,m,7)
   }
   if(s>0&&!frost){
    // Weapon leans over the shoulder, then swings down past the clenched fist.
    const angle=.33-load*.72+strike*1.33,bank=.48*(1-strike);
    const A=(x,h,z)=>P(hand,x*cos(bank)+h*sin(bank),cos(angle)*(h*cos(bank)-x*sin(bank))-sin(angle)*z,sin(angle)*(h*cos(bank)-x*sin(bank))+cos(angle)*z);
    curve([A(0,-1.23,0),A(0,3.76,0)],.22,.18,brass,iron);
    const hammer=(x,r)=>R(A(x,3.25,0),r);
    loft([hammer(-1.61,.01),hammer(-1.59,1.28),hammer(-1.28,1.35),hammer(-.93,1.09),hammer(.93,1.09),hammer(1.28,1.35),hammer(1.59,1.28),hammer(1.61,.01)],steel,iron,8,[0,1,0],.06);
    for(const j of sides)band(A(j*1.02,3.25,0),A(j*1.29,3.25,0),1.38,trim);
    if(etched)for(let i=0;i<8;i++){
     const a=i*TAU/8;
     const bar=r=>A(sin(a)*r,3.25+cos(a)*r,1.07);
     cut(bar(.4),bar(1.02),.128,brass,iron);
     beam(bar(.47),bar(.9),.06,.025,light,1.22+open)
    }
    gem(A(0,3.25,1.05),.45);socket(A(0,3.25,1.05))
   }else{
    gem(P(hand,0,.19,.87),.26+open*.19);
    if(frost)socket(hand)
   }
   const A=(x,v,z)=>P(head,x*s,v,z);
   eyelet(A(.36,.06,.824),s,.203,.063);
   cut(A(.02,.22,.83),A(1.16,.62,.08),.25,trim,m);
   fang(A(.48,.59,.016),A(1.11,.92,-.26),A(1.34,1.97,-.59),.32,frost?'#aeefff':ivory,horn);
   for(let j=0;j<4;j++){
    const a=A(.151+j*.17,-.24,.854-.083*j);
    fang(a,P(a,.07*s,-.44,.17),P(a,-.214*s,-1.57+.23*j,.07),.19,frost?'#beecff':'#97603f',frost?ice:fur)
   }
  }
  cut(P(head,0,1,.32),P(head,0,-.53,1.16),.33,trim,m);
  gem([0,y+.14,1.62],.43);
  if(frost)for(let j=0;j<12;j++){
   const a=TAU*j/12+t*.27;
   const k=[4.9*cos(a),y+1.2+3.83*sin(a),-2.11+.47*cos(a*2)];
   cut(P(k,0,-.25),P(k,cos(a)*1.49,sin(a)*1.49),.47,'#95eeff',ice);gem(k,.13)
  }
 }else{
  const sc=form==='scorpion',bug=form==='scarab';
  const y=1.79+Y+.14*sin(step*2)*move;
  const rear=[0,y+(bug ? 0.72:sc ? 0.21:.86),-1.56];
  mass(rear,bug?2.43:1.87,bug?1.9:1.57,2.43,base,shell,18);
  mass([0,y,.95],1.49,1.14,1.86,coal,shell,16);
  for(const s of sides){
   for(let i=0;i<(bug?3:4);i++){
    const a=i*.93-1.4,phase=i*Math.PI+(s===1?0:Math.PI),lift=max(0,foot(phase));
    const v=foot(phase+1.57),reach=4.33-.27*Math.abs(a);
    const hip=[s,y,a+.29],joint=[2.26*s,y+.25+lift*.41,a*1.53],knee=[s*reach,y+1.4+lift*.56+.24*sin(t+i),a*2.02+.35*v];
    const ankle=[s*(reach+1.39),.76+.69*lift,a*2.53+v],toe=P(ankle,.29*s,-.72,.26);
    loft([R(hip,.41),R(joint,.32),R(mix3(joint,knee,.69),.37),R(knee,.27),R(mix3(knee,ankle,.24),.26),R(ankle,.114),R(toe,.005)],base,shell,9);
    fang(knee,P(knee,.29*s,.38,.08),P(knee,.53*s,.85,-.22),.27,trim,shell);
    band(mix3(joint,knee,.54),mix3(joint,knee,.61),.41,trim);
    if(!mid)for(let j=1;j<=4;j++){
     const k=mix3(knee,ankle,j*.158);
     cut(k,P(k,.51*s,-.19,-.22),.093,trim,horn)
    }
   }
   if(bug){
    const orb=[s*.84,y+.11,2.32];
    if(etched){
     // Hinged lapis inlay on the scarab wing cases.
     for(let j=0;j<6;j++){
      const h=(j-2.5)*.38,v=[s*.39,y+1.13+h,.71];
      const middle=P(v,s*1.52,1.09+.25*cos(h*2)+open,.08);
      const end=P(v,s*(2.48+open*1.29),2.27-.24*j+open*1.72,-.72);
      vane(v,middle,end,.29,j%2?'#006f73':'#205052',shell,golden);
      if(ornate)gem(P(middle,0,0,.16),.121,j%2?golden:light,0)
     }
    }
    mass(orb,.38,.58,.39,'#084247',shell);
    for(let i=0;i<5;i++)eyelet(P(orb,.029*s,i*.155-.31,.364-.028*(i-2)**2),s,.129,.044);
    fang(P(orb,-.45*s,.22),P(orb,.56*s,.83,-.16),P(orb,1.07*s,.69,-1.22),.34,brass,iron)
   }else if(sc){
    const orb=[s*.49,y+.33,2.61];
    eyelet(orb,s,.23,.115);
    fang(P(orb,-.39*s,.07),P(orb,.42*s,.47,-.19),P(orb,1.27*s,.64,-1.11),.244,trim,shell);
    for(let j=0;j<4;j++){
     const v=[0,y+1.05-j*.06,.94-j*.8];
     loft([R(v,.21),R(P(v,s*.84,-.14),.49,.43),R(P(v,s*1.54,-.53),.41,.36),R(P(v,s*1.7,-1.19),.04)],trim,shell,10)
    }
   }else for(let j=0;j<4;j++){
    const x=.224+j*.27,v=y+.063+.42*sin(j*1.09),z=2.84-.43*x*x;
    const a=[s*x,v,z],r=j===0 ? 0.23:.127;
    mass(a,r,r*1.09,r,black,shell);
    gem(P(a,0,0,r*.81),r*.65,light,.38);
    if(!mid)for(let i=-2;i<3;i++)fang(P(a,s*.07*i,.17,-.26),P(a,s*.15*i,.49,-.37),P(a,s*.14*i,.63,-.84),.059,trim,fur)
   }
   const tusk=[s*.69,y-.19,2.19];
   fang(tusk,P(tusk,.46*s,-.26,1),P(tusk,-.31*s,-1.39+strike*.5,1.46+strike*.84),.46,ivory);
   if(sc){
    const h=[s*(3.29-.93*strike),y+.37+load,4.33+.47*strike];
    curve([[s*1.08,y,1.57],[s*2.76,y-.53,2.87],h],.45,.56,base,shell);
    mass(h,.89,.67,1.13,trim,shell);
    if(etched)for(let j=0;j<5;j++){
     const a=P(h,s*(.24+.62*sin(j*.72)),.48,.77-j*.39);
     fang(a,P(a,s*.27,.31,.06),P(a,s*.43,.73+.36*sin(j*.72),.23),.18,ivory);
     if(ornate)for(const side of sides){
      const v=P(h,side*(.5+.33*sin(j*.63)+.39*load),.026,1+j*.19);
      fang(v,P(v,-side*.22,.05,.07),P(v,-side*.37,.045,.22),.091,'#d89b47',horn)
     }
    }
    for(const j of sides)fang(P(h,j*.39,0,.38),P(h,j*(.94+.39*load),0,1.43),P(h,j*(.11+.38*load),0,2.29),.46,base,shell)
   }else if(bug){
    const a=P(rear,.4*s,1.22,.7),end=P(a,s*(2.73+open*1.73),1.11+open*2.07,-2.33);
    loft([R(a,.21),R(mix3(a,end,.24),.7,1.76),R(mix3(a,end,.78),.57,1.69),R(end,.02)],trim,shell,14,[0,1,0]);
    for(let k=0;k<7;k++)cut(P(a,0,0,-.29*k),P(end,s*(.76+k*.32),.32*sin(k+t*8)-k*.27,-.47*k),.36,k%2?light:base,hide)
   }else{
    if(etched){
     // The widow carries a crown of silk spun between hooked spines.
     let last=null;
     for(let i=0;i<6;i++){
      const f=i/5,k=[s*(.26+f*1.37),y+1.71-.34*f,-.19-f*.52];
      const tip=P(k,s*(.31+1.27*f),1.53+.86*cos(f*3)+open,-.23+.59*f);
      fang(k,P(k,s*.94,.98,.29),tip,.245,'#76436e',shell);
      if(last)for(const u of [.54,.78,.95]){
       const a=mix3(last.k,last.tip,u),b=mix3(k,tip,u);
       const bend=P(mix3(a,b,.5),0,-.18,.086*sin(t*2+u));
       curve([a,bend,b],.029,.023,'#f9c6ec',hide,4)
      }
      last={k,tip};gem(tip,.101,light,0)
     }
    }
    for(let i=0;i<6;i++){
     const z=-3.27+i*.64,h=y+2.35-.31*(z+1.54)**2;
     cut([0,h,z],[1.69*s,h-.77,z+.52],.22,i%2?trim:base,shell);
     gem([s*.74,h-.11,z+.18],.099)
    }
   }
  }
  if(sc){
   const tail=[],reach=load*.69-strike*1.56;
   for(let i=0;i<=10;i++){
    const a=i*.384,u=i/10,r=.76-u*.43;
    const v=[sin(t+i*.22)*.46,3.87-2.86*cos(a)+u*reach,-1.04-3.91*sin(a)+u*strike*2.16];
    if(i)band(mix3(tail[i-1].slice(0,3),v,.7),v,r*1.17,trim);
    tail.push(R(v,r))
   }
   loft(tail,base,shell,10);
   const q=tail.at(-1),tip=P(q,0,-2.2,2.24);
   fang(q,P(q,0,-.32,1.67),tip,.62,ivory);gem(P(q,0,-.32,1.57),.34);socket(tip)
  }else if(bug){
   fang([0,y+.32,2.37],[0,y+1.63,3.88],[0,y+3.63+load,3.54],.72,brass,shell);
   const k=[0,y+2.67,-.73];gem(k,.58);socket(k)
  }else socket([0,y,2.78])
 }
}

// One authoritative impact, one recovery pose. Retain release sockets so
// a retreating jaw or stinger cannot drag a projectile off its server mark.
const impacts41=[];
function quake(e){
 const hit=e.hits.find(h=>h[0]===uid);
 if(hit){shaking=hit[3] ? 0.09:.21;trauma=hit[3] ? 0.18:.46;message('−'+hit[1]+' HP',.7)}
 const q=w.players.find(q=>q.id===e.from);
 if(!q||dist(me,q)>76)return;
 const b=Wilds.get(q.beast);
 impacts41.push({...e,beast:q.beast,at:time,mouths:beastSockets.get(e.from)||[[q.x,4,q.z]]});
 const gain=.064*beastClamp(1-dist(me,q)/60);
 if(e.interrupted){
  tone(415,.45,gain,'sine',880);tone(625,.6,gain*.73,'triangle',1290);return
 }
 tone(127+q.beast*6,.51,gain,'triangle',27);
 tone(q.beast===3?490:56+q.beast,.74,gain*.83,'sine',32);
 if(e.kind===4)tone(338-q.beast*17,.86,gain*.59,'triangle',b.id%2?59:77)
}
function huntDisc([x,z,r,h],col,u){
 const c=rgb(col);
 const emit=(a,b)=>vertex([x+r*a,.083,z+r*b],[a,b,h/r],c,28+u);
 emit(-1,-1);emit(-1,1);emit(1,1);emit(1,1);emit(1,-1);emit(-1,-1)
}
// A ribbon laid over an arcing spine. Width runs perpendicular to travel.
function huntTrail(A,B,lift,r,c,strength,phase=0,swirl=0,n=17){
 const dir=norm(plus(B,A,-1)),R=norm(cross(dir,Math.abs(dir[1])>.94?[0,0,1]:[0,1,0])),U=cross(dir,R);
 streamer((f,k)=>{
  const a=phase+f*9.4,v=sin(f*Math.PI),D=mix3(A,B,f);
  D[1]+=v*lift;
  return plus(plus(D,U,swirl*v*cos(a)),R,swirl*v*sin(a)+(k-.76*r)*(.33+v*.92))
 },r,c,strength,n)
}
function glacierLance(A,B,r,alpha,angle){
 const axis=norm(sub(B,A)),X=norm(cross(axis,[1,0,0])),Z=cross(axis,X);
 const mid=mix3(A,B,.46);
 const side=a=>plus(plus(mid,X,r*cos(a)),Z,r*sin(a));
 const n=typeof phone!=='undefined'&&phone?4:6;
 for(let j=0;j<n;j++){
  const a=angle+j*TAU/n,b=a+TAU/n,U=side(a),V=side(b);
  const face=[.52+.42*cos((a+b)*.5),j*2.47,0];
  const put=(p,u,v)=>vertex(p,[u,v,alpha],face,32);
  put(A,.5,0);put(U,0,.46);put(V,1,.46);
  put(V,1,.46);put(U,0,.46);put(B,.5,1)
 }
}
function breathCloud(A,r,height,c,power,fire=false,seed=0){
 if(r<=.025||power<.025)return;
 const dye=rgb(c);
 const emit=(u,v)=>vertex(plus(plus(A,rt,u*r),up,v*height),[u,v,power],dye,(fire?31:30)+.39*(seed%17)/17);
 emit(-1,-1);emit(1,-1);emit(1,1);emit(1,1);emit(-1,1);emit(-1,-1)
}
// Inscribe each signature once, above the caster. Even the fifteen-circle
// attacks use a single seal. All collision outlines still come from zones.
function invocation(q,b,u,echo){
 const n=[0,7,8,4,5,6,12,8,3,9,10][b.id];
 const height=[0,7.4,4.6,5.5,4.4,6.3,5.9,4.9,5.2,5.1,6.1][b.id]*b.size;
 const c=b.light,grow=beastClamp(u*4),alpha=grow*beastClamp((1-u)*4);
 if(alpha<.02)return;
 const radius=(echo?3.2:4.12)*b.size*grow,spin=(echo?-1:1)*(.25*time+u*u*.51);
 const xy=(a,r,h=0)=>[q.x+r*cos(a)*cos(q.yaw)-sin(q.yaw)*1.6,
  height+r*sin(a)+h,q.z-r*cos(a)*sin(q.yaw)-cos(q.yaw)*1.6];
 const s=TAU/n;
 for(let j=0;j<n;j++){
  const a=j*s+spin;
  const A=xy(a,radius*.89),B=xy(a,radius*(1.11+.12*u));
  shard(A,B,radius*.045,c,alpha*.77,a);
  streamer((f,v)=>xy(a+s*(f-.5)*.89,radius*(.962+.038*cos(f*TAU))+v),.095,c,.81*alpha,6);
  if(j%2===0)gleam(B,1.52,c,.73*alpha);
  if(echo||n<9)huntTrail(A,xy(a+s*(echo?2:1),radius*.89),0,.112,b.trim,.78*alpha,a,0,5)
 }
}
// A secondary arc follows the hit. Radial positions stay between the
// server's inner and outer radii. Travel is reversed for the echo.
function signatureAftermath(e,b,u){
 const fade=(1-u)**2,echo=e.kind===7;
 if(fade<.03)return;
 const arc=4*u*(1-u),c=b.light,roll=(echo?-1:1)*u;
 const n=Math.max(2,Math.floor((typeof phone!=='undefined'&&phone?16:31)/e.zones.length));
 for(let j=0;j<e.zones.length;j++){
  const [x,z,r,h]=e.zones[j];
  for(let i=0;i<n;i++){
   const a=TAU*i/n+2.397*j,seed=sin(i*117.3+j*4.2),H=arc*(3.6+1.37*seed);
   const P=(v,f,y)=>circlePoint(x,z,a+v,h+(r-h)*f,y+.09);
   const f=.6+.21*seed;
   const core=P(0,f,.1);
   switch(b.id){
    case 1:{ // leaf pairs tumble clear of the roots
     const leaf=P(roll,f,H+.11),tip=P(roll+.08,f+.13,H+.62);
     shard(leaf,tip,.21,'#83ffb6',fade,a+time*6);
     shard(leaf,P(roll-.063,f-.11,H+.35),.13,'#f4d870',fade,-a);break
    }
    case 2:{ // rising silk lattice
     const A=P(roll*.43,.71,H*.68);
     huntTrail(P(0,.96,0),A,.3,.088,'#ffd4fb',fade,a,0,6);
     huntTrail(A,P(TAU/n,.38,.21),.24,.109,c,fade,a,0,6);break
    }
    case 3:{ // stress cracks and ballistic slag
     const mid=P(.07,.46,.04);
     huntTrail(P(0,.06,.03),mid,0,.24,'#ffdf8a',fade,a,0,4);
     huntTrail(mid,P(-.034,.96,.04),0,.28,'#ff4b12',fade,a,0,4);
     const ember=P(0,f+.12*u,H);shard(ember,plus(ember,[.13,.32,.16]),.18,b.trim,fade,a+time*6);break
    }
    case 4:{ // pairs of hooked stings
     for(const s of [-1,1]){
      const p=P(s*.24,.68,H*.78);
      shard(core,p,.31,b.trim,fade,a);
      shard(p,P(s*.08,.47,H),.19,'#ebff65',fade,a)
     }break
    }
    case 5:{ // branched ice lances
     const p=P(0,.82,H*1.45);
     for(const s of [-1,1])glacierLance(mix3(core,p,.49),P(s*.23,.91,H*1.13),.25,fade,a);
     huntTrail(core,p,.12,.28,'#77beff',fade,a,0,6);break
    }
    case 6:{ // ember pinions curling into a second wing
     const tail=P(.51*roll,.44,H*.43),tip=P(.96*roll,.88,H*1.73);
     huntTrail(core,tail,.1,.56,'#ff4813',fade,a,.12,6);
     shard(tail,tip,.39,'#ffba27',fade,a+roll);gleam(tip,1.25,c,fade);break
    }
    case 7:{ // gilt solar teeth, aligned along both boundaries
     const t=echo?.26:.73;
     const tip=P(roll*.21,t,arc*3.31);
     shard(P(roll*.21,.48,.16),tip,.42,'#ffc968',fade,a);
     huntTrail(tip,P(roll*.21+TAU/n,t,arc*3.31),0,.21,c,fade,a,0,5);break
    }
    case 8:{ // two-tone venom droplets
     const droplet=P(roll*.32,f,H*.71);
     huntTrail(core,droplet,.69,.19,i%2?c:'#31b976',fade,a,.22,6);
     gleam(droplet,1.13,c,fade);break
    }
    case 9:{ // ribbons of updraft in the breath corridor
     const tip=P(roll*.76,.81,H*1.31);
     huntTrail(core,tip,.39,.54,'#ff6018',fade,a,.56,7);
     shard(tip,plus(tip,[.21,.51,.07]),.11,'#ffeb98',fade,a);break
    }
    case 10:{ // violet fragments spiral back into the singularity
     const tip=P(roll*1.77,.84-.79*u,arc*4.8);
     huntTrail(P(roll*.88,.92,H*.41),tip,.73,.27,'#ac66ff',fade,a,.16,8);
     shard(tip,plus(tip,[.13,.67,-.13]),.26,c,fade,a+time*4);break
    }
   }
  }
 }
}
function windSign(q,b,a,u,sockets){
 if((a.kind===4||a.kind===7)&&b.id<=10&&dist(q,me)<46&&idx<12600000)invocation(q,b,u,a.kind===7);
 const stack=a.kind===5,breakable=a.kind===6;
 const col=stack?(a.team===me.team?'#38ffe5':'#7898ab'):breakable?'#b855ff':'#ff321d';
 const glow=stack||breakable?col:b.light;
 for(const v of a.zones)huntDisc(v,col,u);
 const [x,z,r]=a.zones[0],charge=beastClamp(u*2.8);
 if(stack){
  const mark=w.players.find(p=>p.id===a.mark);
  if(mark&&!mark.dead){
   const spot=[mark.x,2.9+.18*sin(time*7),mark.z];
   shard(plus(spot,[0,1,0],1),spot,.31,col,.93,time*4);gleam(spot,1.8,col,.92);
   huntTrail(spot,[x,.36,z],.73,.36,col,.94,time,.13)
  }
  for(let i=0;i<6;i++){
   const h=i*TAU/6+.11*time,R=r+.88-1.89*((time*1.35)%1);
   const P=(k,d)=>circlePoint(x,z,h+k,d,.14);
   triangle(P(-.106,R),P(.106,R),P(0,R-1.1),col,1.42)
  }
 }
 for(let j=0;j<sockets.length;j++){
  const A=sockets[j],v=charge*(.9+.095*sin(time*16));
  gleam(A,(1.94+u*2.6)*v,glow,v);
  for(let i=0;i<6;i++){
   const angle=i*2.4+tumble(j),f=(time*1.7+i*.367)%1;
   const point=k=>circlePoint(A[0],A[2],angle+1.8*k,.16+(1-k)*2.43,A[1]+(1-k)*(1.39*sin(i*4.2+time)));
   shard(point(f-.09),point(f),.059,glow,charge*f,angle)
  }
 }
 function tumble(k){return time*2.3+k*1.66}
 if(breakable){
  const center=[q.x,7.9*b.size+1.36*u,q.z],v=Wilds.remaining(q,a)/a.poise;
  gleam(center,5.6,glow,1.39);
  for(let i=0;i<9;i++){
   const h=i*TAU/9+time*1.6;
   const A=circlePoint(q.x,q.z,h,2.12,center[1]+.5*sin(h*3));
   if(i<v*9)shard(A,center,.64,glow,.98,h);
   if(!(i%3))huntTrail(circlePoint(q.x,q.z,h,5.7,.22),center,0,.54,glow,.9,h,.77)
  }
 }else if(a.kind===2){
  for(const [X,Z] of a.zones){
   const y=.26+16*(1-u**3);
   const H=[X,y,Z];
   if(u>.42){
    shard(plus(H,[-.94,4.22,.2]),H,.51,glow,charge,time);
    gleam(H,3.3,glow,u);
    huntTrail([X-3,y+10,Z+.64],H,0,1.4,glow,u,time,.2)
   }
  }
 }else if(u>.61&&(a.kind===1||a.kind===4||stack)){
  const flight=beastClamp((u-.61)/.39);
  for(const [j,A] of sockets.entries()){
   const zone=stack?a.zones[0]:a.kind===1?a.zones.at(-1):b.id===8?a.zones[j*4+3]||a.zones[0]:b.id===9?a.zones.at(-1):a.zones[j%a.zones.length];
   const B=[zone[0],.28,zone[1]],head=mix3(A,B,flight);
   head[1]+=sin(flight*Math.PI)*(b.id>=8 ? 0.82:3.7);
   const f=b.id===9?2.36:.75;
   huntTrail(A,head,1.61*flight,f,glow,flight,time*8,.34*flight);
   if(b.id===9&&a.kind===4){
    for(let m=0;m<9;m++){
     const F=m/9,at=mix3(A,head,F);
     at[1]+=sin(F*Math.PI)*1.61*flight;
     breathCloud(at,.52+F*1.23,.78+F*1.52,'#ff6917',flight*.62,true,m)
    }
   }
   gleam(head,f*2.56,glow,flight)
  }
 }
}
function impactSign(e,u,b){
 const fade=1-u,burst=sin(Math.PI*Math.sqrt(u)),arc=4*u*fade;
 const {mouths,kind,zones}=e,c=e.interrupted?'#95ffe4':kind===6?'#de9aff':kind===5?'#88fff3':b.light;
 const special=kind===4||kind===7;
 if(e.interrupted){
  for(const A of mouths){
   gleam(A,6*fade,c,fade);
   for(let i=0;i<23;i++){
    const P=k=>circlePoint(A[0],A[2],i*2.4,k*(2.5+sin(i)*2),A[1]+arc*(1.5+cos(i*9))-4*k*k);
    shard(P(u),P(u+.15),.2*fade,c,fade,time+i)
   }
  }
  return
 }
 if(special&&b.id<=10&&idx<12600000&&zones.some(v=>hypot(v[0]-me.x,v[1]-me.z)<43))signatureAftermath(e,b,u);
 const count=max(5,Math.floor(36/zones.length));
 for(const [j,[x,z,r,h]] of zones.entries()){
  const pt=(a,d,y)=>circlePoint(x,z,a,d,y);
  const radius=h+(r-h)*Math.sqrt(u);
  if(special){
   const fire=b.id===3||b.id===6||b.id===9;
   const dye=fire?'#ff4312':b.id===4?'#adff33':b.id===10?'#8f3ce8':c;
   const n=zones.length>4?3:8;
   for(let k=0;k<n;k++){
    const h0=1.4+.52*sin(k*3.71+j)+burst;
    const p=pt(k*TAU/n+j,radius*.89,h0*.16+u);
    breathCloud(p,h0,h0*(fire?1.39:.79),dye,(fire ? .69:.56)*fade,fire,j+k)
   }
  }
  if(h===0)gleam([x,.58,z],min(10,r*1.42)*fade,c,1.37*fade);
  streamer((f,k)=>pt(f*TAU,radius+.38*k,.11+(.16+.6*k)*fade),min(2,r*.23),c,fade,28);
  for(let i=0;i<count;i++){
   const a=i*2.39996+j*1.47,R=h+(r-h)*(.66+.27*sin(i*47+j*7));
   const H=burst*(1.82+sin(i*9));
   const A=pt(a,R*.96,H*.63),B=pt(a,R+.74*arc,H+.09);
   shard(A,B,.1+.07*arc,c,fade,a);
   if(i%3===0)gleam(B,1.62*fade,c,fade);
   if(!special||i%2)continue;
   const D=pt(a,R,.04);
   if(b.id===1){
    const bend=pt(a+.13,R+.73,H*1.26),end=pt(a+.22,R-.67,H*1.88);
    const root=(t)=>{const p=mix3(D,bend,t),q=mix3(bend,end,t);return mix3(p,q,t)};
    let prev=D;
    for(let k=1;k<=7;k++){
     const f=k/7,next=root(f);
     rod(prev,next,(1.16-f)*.48*burst,(1-f)*.49*burst,'#744329',1.04,7);
     if(k===3||k===5){
      const side=pt(a+(k===3?-.04:.29),R+.89,next[1]+.96*burst);
      rod(next,side,.17*burst,.015,'#88602c',1.05,6);
      shard(side,plus(side,[.43,.37,.19]),.22,c,fade,a);
      gleam(side,1.81,c,fade)
     }
     prev=next
    }
    huntTrail(D,end,.39,.36,c,fade,a,.28,10)
   }else if(b.id===3||b.id===5){
    const frost=b.id===5;
    if(frost)glacierLance(D,pt(a+.09,R+.67,H*2.72),.69*burst,min(1,fade*1.67),a);
    else shard(D,pt(a+.09,R+.67,H*1.82),1.2*burst,'#e55417',fade*1.7,a);
    if(!frost)gleam(pt(a,R,H),3,c,fade)
   }else if(b.id===6||b.id===7){
    const end=pt(a+.25,R+1.39,burst*(6.2+sin(i)*2));
    huntTrail(D,end,0,1.44,c,fade,a,b.id===6 ? 0.67:0,10)
   }else if(b.id===4||b.id===8||b.id===9){
    const end=pt(a,R+.59,burst*(b.id===9?4.7:1.8));
    gleam(end,3.12,c,fade);
    huntTrail(D,end,.3,1.27,b.id===9?'#ff511a':b.id===4?'#b9ff36':c,fade*.6,time*11,.28,8)
   }
  }
  if(special&&b.id===2){
   const core=[x,1.34*burst,z];
   huntTrail(mouths[0],core,1,.48,c,fade,time,.16);
   for(let i=0;i<6;i++){
    const k=i*TAU/6;
    huntTrail(core,pt(k,r,.2),.31,.24,'#ffd3f9',fade,k,.13,7);
    huntTrail(pt(k,r,.2),pt(k+TAU/6,r,.2),.46*burst,.24,c,fade,k,0,6)
   }
  }
  if(special&&b.id===10){
   for(let k=0;k<3;k++){
    streamer((v,w)=>pt(v*TAU+k*2.09+time*2,h+(r-h)*(1-v),.14+v*(w+burst*6)),1.44,c,fade,27)
   }
  }
 }
 if(kind===4&&(b.id===8||b.id===9)){
  for(const [i,A] of mouths.entries()){
   const zone=b.id===8?zones[4*i+3]:zones.at(-1);
   if(!zone)continue;
   const B=[zone[0],.36,zone[1]];
   const fire=b.id===9;
   for(let j=0;j<2;j++)huntTrail(A,B,.3+j*.39,(fire?2.13:1.57)*fade,j%2?c:fire?'#ff4613':'#6cff39',fade*.52,time*9+j*1.57,.32+j*.27);
   if(fire)for(let k=0;k<4;k++){
    const a=k*1.57+time*4;
    const end=circlePoint(B[0],B[2],a,1.46,B[1]+.57);
    huntTrail(A,end,.64+.42*sin(a),.39*fade,k%2?'#ffcf55':'#ff7621',.78*fade,a,.56,16)
   }
   for(let k=0;k<(fire?14:11);k++){
    const t=k/(fire?14:11),P=mix3(A,B,t),r=(fire ? 0.72+2.41*t:.59+1.09*t)*(.4+.6*fade);
    P[1]+=sin(t*Math.PI)*(.84+.35*cos(11*t-time*21));
    breathCloud(P,r,1.23*r,fire?'#ff6012':'#9aea31',fade*(fire?.57:.78),fire,k);
    if(fire){
     const end=circlePoint(P[0],P[2],k*2.4,r*.73,P[1]+sin(k)*r*.7);
     shard(end,plus(end,[.06,.27,.21]),.066,'#ffc04c',fade,k)
    }
   }
  }
 }
}
function omenArt(){
 for(const q of w.players){
  if(q.kind<4||dist(q,me)>76)continue;
  const b=Wilds.get(q.beast),sockets=beastSockets.get(q.id);
  if(!sockets?.length)continue;
  if(q.dead){
   const u=((q.kind===5?48:50+16*q.beast)-q.dead)/1.55;
   if(q.kind===4&&u>0&&u<1&&idx<12600000&&dist(q,me)<45){
    const fade=sin(Math.PI*u),R=b.size*(1+6*u);
    streamer((f,v)=>circlePoint(q.x,q.z,f*TAU,R+v,.17),.54,b.light,fade,38);
    for(let j=0;j<7;j++){
     const a=j*TAU/7+u*2;
     const A=circlePoint(q.x,q.z,a,4.8*(1-u),.36+u*2);
     const B=circlePoint(q.x,q.z,a+1.2,.38+u*.49,2.4+u*10);
     huntTrail(A,B,.76,.47,b.light,fade*.59,a+u*6,.52,11)
    }
   }
   if(u>=0&&u<1)for(let i=0;i<36;i++){
    const a=i*2.4,p=circlePoint(q.x,q.z,a,3+sin(i*8)*2,1.31+u*(5+sin(i)*3.6));
    gleam(p,(1-u)*2.03,b.light,1-u);
    shard(p,plus(p,[0,.68,0]),.094,b.light,1-u,a)
   }
   continue
  }
  if(q.hp<=q.maxHP*.5&&!q.lock){
   const end=q.hp<=q.maxHP*.23;
   for(const A of sockets){
    breathCloud(A,1.04,.97,b.light,.42);
    for(let j=0;j<(end?12:6);j++){
     const v=(time*(end?1.42:.85)+j*.167)%1;
     const pos=t=>circlePoint(A[0],A[2],2.39*j+t, .55+t*.98,A[1]+2.74*t);
     shard(pos(v),pos(v+.119),.056,b.light,sin(v*Math.PI),j)
    }
   }
  }
  if(q.warning){
   const a=q.warning,u=castFraction(q);
   windSign(q,b,a,u,sockets)
  }else if(q.lock||q.hp<q.maxHP*.5){
   for(const A of sockets)gleam(A,1.9+.4*sin(time*7),q.lock?'#9affdc':b.light,.67)
  }
 }
 for(let i=impacts41.length-1;i>=0;i--){
  const e=impacts41[i],u=beastClamp((time-e.at)/.86);
  if(u>=1){impacts41.splice(i,1);continue}
  impactSign(e,u,Wilds.get(e.beast))
 }
}
