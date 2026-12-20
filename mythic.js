// Articulated bestiary. All joints are in creature space, looking along +Z.
function mythic(p,d){
 const b=Wilds.get(p.beast),{form,trim,light}=b;
 const S=b.size,X=cos(p.yaw)*S,Z=sin(p.yaw)*S;
 const point=([x,y,z])=>[p.x+x*X+z*Z,y*S,p.z+z*X-x*Z];
 const t=time*(p.hp<p.maxHP/2?1.46:1)+p.id,beat=sin(t*2.2),step=t*6;
 const cast=p.warning?1-max(0,p.warning.end-w.time)/p.warning.span:0;
 const lift=beat*.095+cast*.68-(p.hit||0)*1.4;
 const base=p.hit>.075?'#f2aa8d':b.base,ink='#171424',ivory='#ffe0ab',glow=1.15+cast;
 const pole=(a,b,r,s,c=base,g=0,n=7)=>rod(point(a),point(b),r*S,s*S,c,g,d>65?4:n);
 const fin=(a,b,c,h,g=0)=>triangle(point(a),point(b),point(c),h,g);
 const oval=(x,y,z,u,v,l,col=base,g=0)=>{
  const N=d>55?6:10,K=d>55?4:7;
  const at=(i,j)=>{const a=i*TAU/N,f=(j/K-.5)*Math.PI;return point([x+cos(a)*cos(f)*u,y+sin(f)*v,z+sin(a)*cos(f)*l])};
  let row=Array.from({length:N},(_,i)=>at(i,0));
  for(let j=1;j<=K;j++){
   const next=Array.from({length:N},(_,i)=>at(i,j));
   for(let i=0;i<N;i++){
    const k=(i+1)%N;
    if(j>1)triangle(row[i],next[i],row[k],col,g);
    if(j<K)triangle(row[k],next[i],next[k],col,g)
   }
   row=next
  }
 };
 const sides=[-1,1],gem=(x,y,z,r=.16,c=light)=>{
  pole([x,y-r*1.7,z],[x,y,z],0,r,c,glow,5);
  pole([x,y,z],[x,y+r*1.7,z],r,0,c,glow,5);
  if(d<68)halo(point([x,y,z]),r*S*5,c,.46+cast*.33)
 };
 const horn=(a,m,e,r,c=trim)=>{pole(a,m,r,r*.54,c);pole(m,e,r*.55,0,ivory,.18)};
 const link=(points,r,end,col=base)=>{
  for(let i=1;i<points.length;i++){
   const v=(r-end)/(points.length-1);
   pole(points[i-1],points[i],r-v*(i-1),r-v*i,col);
   if(i<points.length-1)pole(points[i-1].map((n,j)=>n*.14+points[i][j]*.86),points[i],(r-v*i)*1.1,(r-v*i)*1.12,trim,.14)
  }
 };
 const walk=i=>p.run?sin(step+i)*.56:0;
 function head(x,y,z,r=1,beak=false){
  const A=(u,v,h)=>[x+u*r,y+v*r,z+h*r];
  oval(x,y,z,.86*r,.8*r,1*r);
  pole(A(0,-.16,.44),A(0,-.36,1.71),.62*r,beak?0:.36*r,beak?trim:base);
  pole(A(0,-.53,.43),A(0,-.74-cast*.18,1.43),.45*r,.18*r,trim);
  for(const s of sides){
   horn(A(.49*s,.34,-.15),A(.88*s,1.02,-.68),A(.9*s,1.46,-1.42),.27*r);
   pole(A(.12*s,.17,.94),A(.97*s,.51,.27),.14*r,.24*r,trim);
   gem(...A(.51*s,.05,.865),.144*r);
   if(!beak)for(let i=0;i<4;i++){
    const f=1.51-i*.2;
    pole(A(s*(.32+i*.05),-.55,f),A(s*(.32+i*.05),-.89+i*.04,f+.04),.09*r,0,ivory)
   }
   for(let i=0;i<3;i++)pole(A(.63*s,-.17*i,0),A(s*(1.36-.12*i),.37-i*.41,-.73),.25*r,0,i===1?trim:base)
  }
  gem(...A(0,.54,.7),.21*r)
 }
 function paws(y,width,depth,r){
  for(const s of sides)for(const f of sides){
   const v=walk(s*f>0?0:Math.PI),a=width*s,z=depth*f;
   const h=max(0,v),paw=[a*1.33,.31+h,z+v+.23];
   link([[a*.8,y,z],[a*1.4,1.64+h,z-.53*f],paw],r,.26);
   oval(...paw,r*.76,.39,r*.94,base);
   pole([paw[0],paw[1]+.24,paw[2]],[paw[0],paw[1]+.4,paw[2]-.12],r*.63,r*.56,trim,.16);
   oval(a*1.4,1.64+h,z-.53*f,r*.74,r*.73,r*.74,base);
   for(let j=-1;j<=1;j++)pole([paw[0]+j*.19,paw[1],paw[2]+.15],[paw[0]+j*.27,h+.08,paw[2]+.96],.145,0,ivory)
  }
 }
 function wings(y,feather,offset=0){
  for(const s of sides){
   const flap=sin(t*1.8+offset)*1.24+cast;
   const root=[s*.68,y,.23],elbow=[s*2.98,y+1.2+flap*.5,-.2],wrist=[s*4.6,y+3.3+flap,.3];
   link([root,elbow,wrist],.47,.25,trim);
   horn(wrist,[s*4.53,wrist[1]+.67,.52],[s*4.22,wrist[1]+1.11,.76],.21);
   gem(...wrist,.24);
   if(feather){
    for(let i=0;i<14;i++){
     const f=i/13,u=[s*(1+3.77*f),y+3.11*f+flap*f,.16],v=[s*(1.18+7.9*f),y-2.95+5.4*f+flap*2*f,-1.25-1.49*(1-f)];
     const mid=[u[0]*.48+v[0]*.52+s*.47,(u[1]+v[1])*.5-.08,-.06];
     fin(u,mid,v,i%3?trim:light,.67);fin(u,v,[mid[0]-s*.85,mid[1]-.1,-.27],base,.42);
     pole(u,v,.094,0,light,.93);
     pole(u,[mid[0],mid[1]+.36,mid[2]+.48],.34,0,i%2?base:trim,.34)
    }
   }else{
    let last=[s*.55,y-.98,-1.53];
    for(let i=0;i<6;i++){
     const f=i/5,next=[s*(1.84+6.46*f),y-2.51+4.95*f*f+flap*(.5+1.3*f),-4.25+3.56*f];
     const scallop=[(last[0]+next[0])*.5,(last[1]+next[1])*.5+.71,(last[2]+next[2])*.5+.33];
     const ridge=[(last[0]+wrist[0])*.5,(last[1]+wrist[1])*.5,(last[2]+wrist[2])*.5+.47];
     fin(wrist,ridge,scallop,base);fin(ridge,last,scallop,base);
     fin(wrist,scallop,next,trim,.12);pole(wrist,next,.18,.044,ink);pole(ridge,last,.1,.01,light,.7);
     if(!i){fin(root,wrist,last,base);fin(root,elbow,wrist,trim)}
     last=next
    }
   }
  }
 }
 if(form==='stag'){
  const y=3.09+lift;
  oval(0,y,0,1.11,1.16,2.43);paws(y,.82,1.45,.6);
  link([[0,y,1],[0,y+1.42,1.85],[0,y+2.47,2]],1,.62,trim);
  head(0,y+2.61,2.2,.88);
  for(const s of sides){
   const points=[[s*.43,y+3,2],[s*1.43,y+3.52,1.72],[s*2.55,y+3.65,1.51],[s*3.6,y+4.53,1.38],[s*3.82,y+5.65,1.25]];
   link(points,.26,.016,ivory);
   for(let j=1;j<4;j++){
    const [x,v,z]=points[j],tip=[x-s*.53,v+1.62,z+.22];
    horn(points[j],[x-s*.04,v+.78,z+.44],tip,.16,ivory);gem(...tip,.157);
    pole([x,v+.45,z+.23],[x+s*.62,v+1.31,z+.28],.13,0,light,1)
   }
   for(let j=0;j<9;j++){
    const z=1.88-j*.46,h=y+.72+sin(j*.41)*.43;
    pole([s*.53,h,z],[s*1.54,h-1.63,z-.76],.42,0,j%2?trim:base);gem(s*1.13,h-.72,z-.24,.093)
   }
  }
 }else if(['spider','scorpion','scarab'].includes(form)){
  const y=2+lift,bug=form==='scarab',sting=form==='scorpion';
  oval(0,y,-1,bug?2.52:1.96,bug?1.94:1.59,2.76);
  oval(0,y,1.62,1.32,.91,1.32,ink);
  for(const s of sides){
   for(let i=0;i<4;i++){
    const z=i*1.22-2.2,r=4.39-Math.abs(i-1.5)*.48,v=walk(i*3+s);
    const knee=[s*r,y+1.43+v,z*1.61];
    link([[s,y,z],[s*2.7,y+.28,z*1.39],knee,[s*(r+1.45),.06+max(0,v),z*1.97+v]],.43,.04);
    pole(knee,[s*(r+.48),knee[1]+.87,knee[2]],.24,0,trim);
    gem(s*(.27+i*.23),y+.17+.4*sin(i),2.89-.13*i,.15)
   }
   horn([s*.52,y,2.44],[s*.92,y-.51,3.13],[s*.48,y-1.22,3.33],.33,ivory);
   if(sting){
    const u=[s*2.73,y+.4,4.29];
    link([[s,y,1.22],[s*3,y-.6,2.52],u],.43,.64);
    oval(...u,.91,.81,1.07,trim);
    for(const j of sides)horn(u,[u[0]+j*.87,y+.62,5.26],[u[0]+j*.21,y+.57,6.39],.39)
   }
   if(bug){
    const u=[s*.32,y+1.63,-2],v=[s*(3.55+beat*.37),y+3.63,-3.66];
    pole(u,v,.83,.47,trim);
    for(let j=0;j<6;j++)pole([s*.74,y+1.6,-2+j*.42],[s*(3.6+j*.22),y+3.8-j*.65,-4.5+j*.33],.46,0,j%2?base:trim,.2)
   }
  }
  if(sting){
   const a=sin(t)*.88;
   link([[0,y,-2],[0,3,-4],[a,5.45,-4.34],[a,7.06,-2],[a,7.2+lift,.8]],.98,.42);
   horn([a,7.2+lift,.8],[a,6.81+lift,2.14],[a,5.26+lift,2.36],.61,light);
   gem(a,6.83+lift,2.01,.39)
  }else if(bug){
   horn([0,y,2.59],[0,y+1.03,4.25],[0,y+3.33,4.29],.72);
   gem(0,y+2,-.14,.52)
  }else for(let i=0;i<6;i++)gem(0,y+1.58,-2+i*.48,.24)
 }
 else if(form==='smith'||form==='ice'){
  const y=4.74+lift,frost=form==='ice';
  pole([0,y-2,0],[0,y+.68,0],1.24,2.13);
  for(let j=0;j<4;j++)pole([0,y-1.98+j*.44,0],[0,y-1.78+j*.44,0],1.56+j*.14,1.47+j*.14,trim);
  head(0,y+1.58,.44,1.17);
  gem(0,y+.16,1.82,.47);
  for(const s of sides){
   const A=[s*.12,y-.21,1.87],B=[s*1.94,y+.77,.87];
   pole(A,B,.18,.41,trim);pole([s*.29,y-.52,1.86],[s*1.63,y+.1,1.27],.124,.14,light,1)
  }
  for(const s of sides){
   const v=walk(s*1.56),knee=[s*1.23,1.66+max(0,v),.42+v];
   link([[s*.97,y-1.53,0],knee,[s*1.38,.56+max(0,v),v]],.85,.69);
   oval(1.39*s,.43+max(0,v),v+.38,.91,.59,1.16);
   gem(knee[0],knee[1],knee[2]+.76,.22);
   const shoulder=[s*2.03,y+.5,0],hand=[s*3.48,y-2.36+cast*2.8,1.58];
   link([shoulder,[s*3.14,y-1.07,.28],hand],1.08,.66);
   oval(...hand,.86,1,.91,trim);
   oval(...shoulder,1.61,1.18,1.36,trim);
   for(let i=0;i<6;i++){
    const a=i*.46;
    pole([s*(2+.72*cos(a)),y+1,.7*sin(a*3)],[s*(2.51+1.71*cos(a)),y+1.66+(frost?2.29:1)*sin(a),1.51*sin(a*3)],.48,0,i%2?base:light,i%2?.03:.66)
   }
   if(frost)for(let i=0;i<5;i++){
    const a=i*1.35,x=4.47*s+.64*sin(a),v=y+sin(t+a)*1.8;
    gem(x,v,-1+cos(a),.37)
   }
   if(s===1&&!frost){
    const [x,v,z]=hand,Y=v+3.39;
    pole([x,v-1.84,z],[x,Y,z],.23,.24,ivory);
    pole([x-1.52,Y,z],[x+1.64,Y,z],1.19,1.19,base,0,8);
    for(const j of sides)pole([x+j*1.17,Y,z],[x+j*1.67,Y,z],1.27,1.28,trim,.12,8);
    gem(x,Y,z+1.15,.66)
   }
  }
 }else if(form==='phoenix'){
  const y=5+lift+sin(t*1.8)*.61;
  oval(0,y,0,1.34,1.64,2.23);
  wings(y,true);head(0,y+.85,1.47,1.17,true);
  for(let i=-5;i<=5;i++){
   const x=i*.61+sin(t+i*.38)*.6;
   const tip=[x,.58+Math.abs(i)*.61,-5.52+cos(t+i*.22)];
   link([[0,y,-.67],[x*.72,y-1.82,-3.5],tip],.48,.03,i%2?trim:base);gem(...tip,.21)
  }
 }else if(form==='hydra'){
  oval(0,1.7,0,2.7,1.85,3.24);
  for(let j=-1;j<=1;j++){
   const a=j*2.1+t*.94,x=j*3.46+sin(a)*.78,y=7.3+lift+cos(a)*.52-Math.abs(j)*1.15;
   const spine=[[.94*j,2,0],[j*1.87,3.48,-1],[x,4.73,-1.48],[x+.51*sin(a),y,-.28],[x,y,.93]];
   link(spine,1.22,.62);
   head(x,y,.99,1.12);
   for(const [u,h,z] of spine)pole([u,h,z],[u+j*.63,h+1.1,z-1.28],.41,0,trim)
  }
  for(let i=0;i<4;i++)link(Array.from({length:10},(_,k)=>[sin(i*1.57+k*.31)*(1.7+k*.52),.46,cos(i*1.57+k*.31)*(1.7+k*.52)]),.97,.08)
 }else{
  const y=3.26+lift,eclipse=form==='eclipse';
  oval(0,y,0,1.82,1.78,3.24);paws(y,1.21,1.79,1);
  wings(y+1.11,false);
  link([[0,y,1],[0,y+1.47,1.71],[0,y+2.43,2.55],[0,y+2.42,3.41]],1.38,.72);
  head(0,y+2.37,3.55,1.28);
  for(let j=0;j<7;j++){
   const a=y-.98+j*.51,z=2.96+.153*j;
   for(const s of sides){
    const x=s*(1.36-.085*j);
    fin([0,a,z],[x,a+.48,z-.93],[0,a+.64,z+.06],j%2?base:trim);
    pole([0,a+.09,z+.024],[x,a+.49,z-.89],.042,.076,trim,.6)
   }
  }
  link(Array.from({length:11},(_,i)=>[sin(i*.55+t)*i*.36,y*(1-i*.09)+.37*sin(i),-2-i*.81]),1.28,.03);
  for(let i=0;i<11;i++){
   const z=2-i*.62,h=y+1.59+.53*cos(i*.35);
   pole([0,h-.64,z],[0,h+1.29,z-.77],.45,0,i%2?trim:light,i%2?.1:.78)
  }
  if(eclipse){
   const A=a=>[3.12*cos(a),y+3.16+3.12*sin(a),-1.56];
   for(let j=0;j<32;j++){
    const a=j*TAU/32+t*.28;
    pole(A(a),A(a+TAU/32),.1,.1,light,glow,4);if(!(j%4))gem(...A(a),.33)
   }
   for(const s of sides)for(let i=0;i<4;i++){
    const a=[s*1.56,y+.3,1-i*.58],m=[s*(3.01+i*.39),y+1.37,-1.52-i],v=[s*(4.53+i*.7),y+1.19+beat,-6-i*.4];
    horn(a,m,v,.61);gem(...m,.29)
   }
  }
 }
 // A crown of motes becomes a tight, brighter spiral during the wind-up.
 for(let i=0;i<16;i++){
  const a=i*2.41+t*.84,r=(3+sin(i*2))*(1-cast*.4),h=(t*1.6+i*1.26)%6;
  pole([r*cos(a),h,r*sin(a)],[r*cos(a),h+.16+cast*.51,r*sin(a)],.042,0,light,glow)
 }
}
const impacts41=[];
function quake(e){
 const hit=e.hits.find(h=>h[0]===uid);
 if(hit){shaking=.24;trauma=.56;message('−'+hit[1]+' HP',.7)}
 if(e.zones.some(([x,z])=>hypot(me.x-x,me.z-z)<35)){
  impacts41.push({zones:e.zones,at:time});tone(135,.51,.077,'triangle',26)
 }
}
function omenArt(){
 for(const q of w.players){
  if(!q.warning||q.dead||dist(q,me)>74)continue;
  const {zones,span,end}=q.warning,u=min(1,max(0,1-(end-w.time)/span));
  for(const [x,z,r,h] of zones){
   const glow=q.warning.kind===4?Wilds.get(q.beast).light:'#ffbf67';
   const slices=36;
   for(let i=0;i<slices;i++){
    const a=i*TAU/slices,end=(i+1)*TAU/slices;
    const A=(a,r)=>[x+cos(a)*r,.048,z+sin(a)*r];
    quad(A(a,h),A(a,r),A(end,r),A(end,h),'#ff3322',4.38+u*.94)
   }
   ring(x,z,r,'#ff362b',.072,52,.15);
   ring(x,z,h+(r-h)*u,glow,.084,52,.1);
   if(h)ring(x,z,h,q.warning.kind===4?glow:'#5affd9',.081,48,.18);
   for(let i=0;i<20;i++){
    const a=i*TAU/20,P=(v,k)=>[x+v*cos(a+k),.074,z+v*sin(a+k)];
    triangle(P(r,-.044),P(r,.044),P(r-.29-u*.88,0),'#ff5835',1.2)
   }
  }
 }
 for(let i=impacts41.length-1;i>=0;i--){
  const e=impacts41[i],u=(time-e.at)*1.8;
  if(u>=1){impacts41.splice(i,1);continue}
  for(const [x,z,r,h] of e.zones){
   ring(x,z,h+(r-h)*Math.sqrt(u),'#ffcd84',.1,40,.43*(1-u));
   for(let j=0;j<18;j++){
    const a=j*TAU/18,v=h+(r-h)*(.62+.38*sin(j*13)),H=sin(u*Math.PI)*(1.8+sin(j));
    rod([x+v*sin(a),0,z+v*cos(a)],[x+(v+u)*sin(a),H,z+(v+u)*cos(a)],.24*(1-u),0,'#ffa13a',1.4,4)
   }
  }
 }
}
