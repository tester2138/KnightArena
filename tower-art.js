// Spire creatures use local joint coordinates. +Z faces the target.
// Footfall phases alternate per leg pair. Wind-up and recovery use server time.
const spireBursts=[];
let spireOnline=false,spirePractice=null;
function spireBurst(e){
 spireBursts.push({...e,at:time});
 if(spireBursts.length>20)spireBursts.shift();
 if(e.zones.some(([x,z])=>hypot(me.x-x,me.z-z)<5))tone(100+Spire.get(e.beast).floor*17,.28,.044,'triangle',43)
}
// Keep the label and warning over a creature even when it's between camera and player.
let spireLift=0;
function spireView(dt){
 let pack=0;
 for(const p of w.players)if(p.kind===5&&!p.dead)pack+=beastClamp((6-dist(p,me))/3);
 spireLift+=(min(1,pack*.64)-spireLift)*(1-Math.exp(-dt*4.8));
 return spireLift
}
function spireInFront(p){
 const x=p.x-me.x,z=p.z-me.z,back=-x*fw[0]-z*fw[2];
 const reach=(me.x-eye[0])*fw[0]+(me.z-eye[2])*fw[2];
 // A pounce can land exactly on the avatar. The view vector is then zero.
 if(x*x+z*z<.95*.95)return true;
 return back>.12&&back<reach+.25&&Math.abs(x*rt[0]+z*rt[2])<1.04&&
  (eye[1]-1)*back<max(.01,reach)*(Spire.get(p.beast).floor===4?2.1:1.62)
}
function spireNameHeight(p){
 const b=Spire.get(p.beast);
 return (b.floor===2?2.24:b.floor===4?3.23:b.floor===7?3.12:2.62)*(.99+b.rank*.045)
}
function spireModel(p,d,veil=false){
 const b=Spire.get(p.beast),r=b.rig,f=b.floor,k=b.rank,low=d>26||idx>11000000;
 const t=time+p.id*.73,walk=p.run?1:0;
 // A pose follows distance travelled, including blended network snapshots.
 const gait=p.stride??t*8;
 const cast=p.warning?beastClamp(1-(p.warning.end-w.time)/p.warning.span):0;
 const last=spireBursts.find(e=>e.from===p.id),recover=last?beastClamp((time-last.at)/.42):1;
 const swing=(1-recover)**2,wind=cast*cast*(3-2*cast),charge=b.shape===2;
 const hop=charge?beastClamp((cast-.68)/.32):0,air=4*hop*(1-hop);
 const hit=beastClamp(p.hit/.14),recoil=sin(hit*Math.PI);
 const crouch=charge?.4*wind*(1-hop):b.shape===0?.24*wind:.12*wind;
 const sweep=b.shape===4?1.04:b.shape===5?.83:b.shape===0?.46:.18;
 const fall=p.dead?beastClamp((6-p.dead)/.65):0;
 const c=cos(p.yaw),s=sin(p.yaw),size=(.94+k*.054)*(f===4?1.19:1)*(1-fall*.72);
 const P=(x,y,z)=>{
  const weight=beastClamp((y-.4)*.8);
  const angle=weight*((wind-swing)*sweep+.09*walk*sin(gait)+recoil*.14);
  const X=x*cos(angle)+z*sin(angle),Z=z*cos(angle)-x*sin(angle)+weight*(swing*.44-wind*.14-recoil*.29-fall*.86)+air*.64;
  return [p.x+(X*c+Z*s)*size,(y-fall*.44-weight*(swing*.24+fall*.48)+air*.82)*size,p.z+(Z*c-X*s)*size]
 };
 const metals=['#eea463','#77d7aa','#bfdfff','#d96b43','#be91f4','#ef6888','#ffe4a1'];
 const glow=[b.light,'#85f4f3','#ff835f','#e9a3ff','#fff2a6'][k];
 const base=hit>.72?'#fff4d4':b.base,trim=k%2?metals[f-1]:b.trim,bone=f===7?'#fffcdf':'#dfc49d';
 const ornate=!veil&&!low&&d<(phone?10:16);
 const skin=f===2?-22:f===3?-24:f===6?-20:f===5?-27:-23;
 function seg(a,u,h,l,color=base,g=0,n=low?4:6){
  const A=P(...a),B=P(...u),r1=h*size,r2=l*size;
  if(veil){
   const span=max(Math.abs(a[0]),Math.abs(u[0]));
   if(span>.81||min(a[1],u[1])>2.25)return rod(A,B,r1*.75,r2*.75,color,g,5);
   if(max(h,l)<.14||g>.4)return;
   return rod(A,B,.018,.009,glow,.32,3,false)
  }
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
 const y=(quad?.91:insect?.74:1.39)+(hover?.28+.12*sin(t*3):.05*sin(t*3)+walk*.058*cos(2*gait))-crouch+air*.11;
 const broad=f===4||r==='scarab'||r==='shield',width=broad?(r==='bull'?.67:.56):quad?.36:r==='bow'||r==='lantern'?.27:.355;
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
   const z=.52-i*1.12/(n-1),phase=gait+Math.PI*i+(side<0?Math.PI:0)+(insect?i*.38:0);
   const knee=[side*(insect?1.02:.37),y*(insect?1.22:.56),z+(insect?.32:i?.18:-.16)+walk*.22*sin(phase)];
   const foot=[side*(insect?1.36:.41),.055+walk*.33*max(0,cos(phase)),z*1.4+walk*.38*sin(phase)-air*.28];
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
  if(!low)for(const side of sides){
   // Long ear tufts, a split ice mane and jaw tusks read even in silhouette.
   if(r==='wolf'||r==='hound')seg([x+side*.13,h+.1,z+.18],[x+side*.24,h+(r==='wolf'?.74:.38),z-.08],.146,0,trim);
   if(r==='spine'||r==='dragon'||r==='gargoyle')for(let i=0;i<4;i++){
    seg([side*.18,y+.14,.54-.35*i],[side*(.84-.1*i),y+.78+.19*sin(i),-.07-.38*i],.154,0,i%2?trim:glow,.18)
   }
   if(insect)for(let i=0;i<3;i++)gem(x+side*(.086+.072*i),h+.084+.05*i,z+.36-i*.083,.041);
   seg([x+side*.125,h-.11,z+.4],[x+side*.21,h-.34-wind*.11,z+.58],.063,0,bone)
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
   const hand=[side*(width+.28),y-.28+wind*.91-swing*.19,.46-v*.19+swing*.7];
   if(r==='bow'){
    hand[1]=y+.21+wind*.16;hand[0]=side*(.3-.21*wind);
    hand[2]=side===1?.52+wind*.32:.5-wind*.64+swing*.5
   }else if(r==='fist'||r==='mace'||r==='hammer'){
    hand[1]+=wind*.37;hand[2]-=wind*.58
   }else if(r==='bull'){
    hand[0]*=.84;hand[1]-=wind*.43;hand[2]+=wind*.56
   }else if(b.shape===3||b.shape===6){
    hand[0]+=side*.53*wind;hand[1]+=.22*wind
   }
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
   if(r==='fist')for(let i=-1;i<=1;i++)seg([hand[0]+i*.144,hand[1]-.19,hand[2]+.16],[hand[0]+i*.144,hand[1]+.19,hand[2]+.22],.088,.073,glow,.48);
   if(side===1&&!['bull','fist','moth','swarm','seraph','throne','crag'].includes(r)){
    const [x,h,z]=hand,tip=[x,h+1.1-swing*.96,z+.16+swing*.88];
    if(r!=='bow')seg([x,h-.76,z-.16],tip,.055,.046,bone);
    if(r==='mace'){
     gem(...tip,.31,trim,0);
     for(let i=0;i<10;i++)seg(tip,[x+.47*sin(i*TAU/10),tip[1]+.47*cos(i*TAU/10),tip[2]+.16*sin(i*5)],.124,0,bone)
    }else if(['hammer','anvil'].includes(r))seg([x-.36,tip[1],tip[2]],[x+.36,tip[1],tip[2]],.25,.32,trim);
    else if(['staff','lantern','eclipse','crown'].includes(r)){gem(...tip,.19);arc(...tip,.32,.3,t,trim)}
    else if(r==='bow'){
     const nock=[-.3+.21*wind,h,.5-wind*.64+swing*.5];
     for(const j of sides){
      const limb=[x,h+j*.57,z+.085],end=[x,h+j*.94,z-.32];
      seg(hand,limb,.082,.057,trim);seg(limb,end,.057,.012,bone);
      seg(end,nock,.012,.012,glow,.47,3)
     }
     if(cast)seg(nock,[x,h,z+.49],.028,.009,glow,1)
    }
    else if(r==='axe'||r==='scythe')for(const j of sides)seg(tip,[x+j*(r==='axe'?.53:.81),tip[1]-.3,tip[2]+.3],.19,0,bone);
    else seg(tip,[x,tip[1]+.61,tip[2]+.39],.14,0,glow,.7)
   }
  }
  seg([0,y+.23,0],[0,y+.67,.04],.26,.19,base);
  seg([-.19,y+.48,.21],[.19,y+.48,.21],.047,.03,glow,1.6);
  for(const side of sides)seg([side*.146,y+.53,0],[side*(r==='bull'?.58:.29),y+.99,r==='bull'?.61:-.24],.11,0,bone);
  if(r==='bull'){
   for(const side of sides){
    const hook=[side*.78,y+.77,.26];
    seg([side*.16,y+.53,0],hook,.196,.12,bone);seg(hook,[side*.95,y+1.23,.63],.12,0,bone)
   }
   seg([0,y+.46,.11],[0,y+.27,.52],.22,.16,trim)
  }else if(r==='staff'||r==='lantern'||r==='eclipse'){
   seg([0,y+.63,0],[0,y+1.22,-.42],.26,0,trim);
   for(const side of sides)gem(side*.71,y+.79+.12*sin(t*3+side),.1,.105+wind*.046)
  }
  if(r==='crag'||r==='crown')for(let j=-3;j<=3;j++)seg([0,y+.4,-.13],[j*.26,y+1.42-.19*Math.abs(j),-.31],.16,0,glow,.48)
 }
 if(wing)for(const side of sides){
  const beat=t*(f===5?5:3)+k;
  const flap=sin(beat)*.4+wind*.54-swing*.38;
  const feather=u=>[side*(2.1-u*1.12+.24*sin(beat-u)),y+1.36-2.15*u+flap*(1.6-u)+.14*sin(beat-3*u),-.96+.38*sin(beat-2*u)];
  const root=[0,y+.18,-.21],joint=[side*.98,y+1+flap,-.58],n=low?4:9;
  seg(root,joint,.12,.058,trim);
  for(let j=0;j<n;j++){
   const u=j/(n-1),edge=feather(u);
   const a=j<2?joint:[side*(1-u),y+.98-u*.77+flap,-.51];
   seg(a,edge,f===6?.14:.19,0,j%3?trim:f===7?bone:glow,j%3?.05:.52,4);
   if(j>0){
    const prev=feather((j-1)/(n-1));
    if(!veil&&f===6)triangle(P(...root),P(...prev),P(...edge),'#60172d',.22);
    if(!veil&&f!==6){
     const vane=mix3(a,edge,.38);
     seg(vane,[edge[0]+side*.23,edge[1]-.22,edge[2]],.112,0,j%2?bone:trim,.21,4)
    }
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
 geometry=new Float32Array(2650000);idx=0;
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
  // Window tracery changes with the floor. All relief stays outside the walking radius.
  const seal=(u,h,v,H,width=.086,color=trim,g=.22)=>rod(at(u,50.8,h),at(v,50.8,H),width,width*.65,color,g,4,false);
  for(const side of [-1,1]){
   const x=side*.175;
   switch(b.floor){
    case 1: seal(0,5,x,9);seal(x,9,0,12);seal(0,6,0,10,.084,light,.8);break;
    case 2: for(let j=0;j<3;j++){seal(0,4+2*j,x,5+2*j,.14);seal(x,5+2*j,0,8+2*j)}break;
    case 3: for(let j=-1;j<=1;j++){seal(0,9,x,9+3*j,.11);seal(x*.67,9+2*j,x*.72,10+2*j,.07,light,.6)}break;
    case 4: seal(0,4,x,7,.24);seal(x,7,0,10,.24);seal(0,10,x,13,.24);break;
    case 5: for(let j=0;j<4;j++)seal(side*.045*j,6+j,x,12-j*.61,.096);break;
    case 6: seal(0,5,x,13,.18);seal(x,13,x*.69,7,.18);seal(x*.69,7,0,5,.13,light,.66);break;
    case 7: for(let j=0;j<8;j++)seal(x*sin(j*TAU/16),9+2.6*cos(j*TAU/16),x*sin((j+1)*TAU/16),9+2.6*cos((j+1)*TAU/16),.16);break
   }
  }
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
const spireSteps=new Map();
function spireStepPose(p){
 let pose=spireSteps.get(p.id);
 if(!pose){pose={x:p.x,z:p.z,stride:p.id*.73,yaw:p.yaw,at:time};spireSteps.set(p.id,pose)}
 const dt=max(0,time-pose.at),delta=hypot(p.x-pose.x,p.z-pose.z);
 // Ignore jumps and respawns. Take the short path across ±pi.
 if(p.run&&delta<1)pose.stride+=delta*(Spire.get(p.beast).floor===4?1.96:2.7);
 const dy=p.yaw-pose.yaw;
 pose.yaw+=Math.atan2(sin(dy),cos(dy))*(p.warning||delta>1?1:1-Math.exp(-dt*13));
 pose.x=p.x;pose.z=p.z;pose.at=time;
 return {...p,stride:pose.stride,yaw:pose.yaw}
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
  const veil=d<10&&spireInFront(p);
  if(veil&&!p.dead)ring(p.x,p.z,.84,Spire.get(p.beast).light,.064,28,.034);
  spireModel(spireStepPose(p),d,veil)
 }
}
function spireEffects(){
 const b=Spire.floors[w.contest.floor-1];
 for(let j=0;j<72;j++){
  const a=j*2.4,r=2+j%19,x=me.x+sin(a)*r+.23*sin(time+a),z=me.z+cos(a)*r;
  const y=b.floor===3?5-(time*.94+j*.71)%5:(time*.67+j*.71)%5;
  rod([x,y,z],[x+.018,y+.081,z],.021,.003,b.light,1.1,3)
 }
 for(let i=0;i<24;i++){
  const a=i*TAU/24,x=50*sin(a),z=50*cos(a);
  if(hypot(x-me.x,z-me.z)<46)halo([x,4.6,z],4.4,b.light,.8)
 }
 for(const p of w.players){
  if(p.kind!==5)continue;
  if(p.dead){
   const age=(6-p.dead)/.72;
   if(age>=0&&age<1&&dist(me,p)<19){
    for(let i=0;i<8;i++){
     const a=i*2.4+age,r=.4+1.2*age,h=.1+sin(Math.PI*age)*(1.3+.62*sin(i));
     const x=p.x+r*sin(a),z=p.z+r*cos(a);
     rod([x,h,z],[x,h+.34*(1-age),z],.064*(1-age),0,b.light,.78,4)
    }
   }
   continue
  }
  if(!p.warning)continue;
  const u=beastClamp(1-(p.warning.end-w.time)/p.warning.span),shape=Spire.get(p.beast).shape;
  for(const [x,z,r,h] of p.warning.zones){
   const lane=shape===1,n=lane?16:36;
   ring(x,z,r,'#ff4736',.103,n,lane?.067:.095);
   if(h)ring(x,z,h-.08,'#58eac0',.099,n,.08);
   // One timing arc per zone. Its leading edge closes at server contact.
   const pos=(a,l,y)=>[x+l*sin(a),y,z+l*cos(a)];
   if(!lane){
    const radius=r-.14;
    for(let i=0;i<n*u;i++){
     const a=i*TAU/n,A=min(u,(i+1)/n)*TAU;
     quad(pos(a,radius,.116),pos(a,radius-.088,.116),pos(A,radius-.088,.116),pos(A,radius,.116),'#ffe4a2',.89)
    }
    for(let j=0;j<8;j++){
     const a=j*TAU/8;
     triangle(pos(a-.055,r-.29,.107),pos(a+.055,r-.29,.107),pos(a,r-.64+.15*u,.107),'#ff6b43',.55)
    }
   }else{
    const a=p.yaw;
    for(const side of [-1,1])rod(pos(a+side*2.2,.48,.122),pos(a,.28+u*.54,.122),.049,.022,'#ffbe72',.86,3,false)
   }
   if(shape===2){
    const from=[p.x,.17,p.z],to=[x,.17,z];
    for(let i=0;i<6;i++){
     const k=(i+u*2)%6/6;
     const at=q=>{const v=mix3(from,to,q);v[1]+=4*q*(1-q)*1.92;return v};
     rod(at(k),at(k+.063),.046,.016,b.light,.82,4,false)
    }
   }
  }
 }
 for(let j=spireBursts.length-1;j>=0;j--){
  const e=spireBursts[j],u=(time-e.at)/.54;
  if(u>=1){spireBursts.splice(j,1);continue}
  const b=Spire.get(e.beast);
  for(const [x,z,r,h] of e.zones){
   const crest=sin(Math.PI*u),l=h+(r-h)*(1-(1-u)**3);
   ring(x,z,l,b.light,.135,24,.124*(1-u));
   const n=r<1.5?2:phone?6:10;
   for(let i=0;i<n;i++){
    const a=i*TAU/n+u*.51,v=crest*(.55+.22*cos(i*2));
    const y=b.floor===3?v*1.45:b.shape===5?.22:v;
    rod([x+l*sin(a),.12,z+l*cos(a)],[x+(l+.24)*sin(a+.22),.12+y,z+(l+.24)*cos(a+.22)],.089*(1-u),0,b.light,.72,4,false)
   }
  }
 }
}
// The earliest hit at the player's feet takes priority over the selected target.
function spireDanger(world,player){
 if(player.dead||player.peace)return null;
 let first=null;
 for(const p of world.players){
  const a=p.warning;
  if(!a||p.kind!==5||p.dead||a.end<world.time||first&&a.end>=first.warning.end)continue;
  for(const [x,z,r,h] of a.zones){
   const d=hypot(player.x-x,player.z-z);
   if(d>=h&&d<=r){first=p;break}
  }
 }
 return first
}
let spireChain=0,spireUntil=0,spireCount=0;
function resetSpire(){
 spireSteps.clear();spireLift=spireChain=spireUntil=spireCount=0;
 spireBursts.length=0;
 if(spireBuffer&&w?.mode!=='tower'){gl.deleteBuffer(spireBuffer);spireBuffer=null;spireStorey=spireVertices=0}
 $('spireDoor')?.remove();$('spireMeter')?.remove();
 boundsDirty=true;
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
 const next=Spire.floors[b.floor];
 spireCount=w.contest.counts[uid]||0;
 const pips='<i></i>'.repeat(b.rate);
 $('hud').insertAdjacentHTML('beforeend','<section id="spireMeter" dir="ltr" style="--ember:'+b.light+'"><header><strong>♜ '+b.floor+'/7　'+b.title+'</strong><b></b></header><div role="progressbar" aria-label="TOWER" aria-valuemin="0" aria-valuemax="'+b.goal+'"><i></i></div><span></span><aside class="spirePips" aria-hidden="true">'+pips+'</aside><button hidden></button><output hidden></output></section>');
 const button=$('spireMeter').querySelector('button');
 if(next)button.textContent='↑ '+next.floor+' · '+next.title;
 button.onclick=()=>{if(Spire.ready(w,me)&&!crossingGate)(spirePractice||travelTo)?.({mode:'tower'})};
 spireHUD()
}
function spireHUD(){
 if(w.mode!=='tower')return;
 const el=$('spireMeter');
 if(!el)return;
 const {floor,counts}=w.contest,b=Spire.floors[floor-1],n=counts[uid]||0;
 const threat=spireDanger(w,me),output=el.querySelector('output');
 if(output.hidden===!!threat){output.hidden=!threat;boundsDirty=true}
 if(threat)updateText(output,'⚠ '+Spire.get(threat.beast).skill+' · '+(Math.ceil((threat.warning.end-w.time)*10)/10).toFixed(1)+' s');
 if(me.dead||n<spireCount||w.time>=spireUntil)spireChain=0;
 if(n>spireCount&&!me.dead){
  spireChain+=n-spireCount;spireUntil=w.time+8;
  if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)el.querySelector('strong').animate?.([{color:'#fff',textShadow:'0 0 9px var(--ember)'},{color:'var(--ember)'}],{duration:460})
 }
 spireCount=n;
 const key=n+'-'+!!me.dead+'-'+spireChain;
 if(el.dataset.draw===key)return;
 el.dataset.draw=key;
 const bar=el.querySelector('div'),laps=Math.floor(n/b.goal),v=floor===7?n%b.goal:min(n,b.goal);
 bar.setAttribute('aria-valuenow',v);bar.firstChild.style.width=(100*v/b.goal)+'%';
 updateText(el.querySelector('b'),spireChain>=2?'×'+spireChain:'');
 updateText(el.querySelector('span'),(floor===7?'↻ '+laps+'  ':'')+'⚔ '+v+'/'+b.goal+'  ·  '+(b.rate-n%b.rate)+' → 1 KP');
 const pips=el.querySelector('.spirePips').children;
 for(let i=0;i<pips.length;i++)pips[i].classList.toggle('lit',i<n%b.rate);
 const ascent=el.querySelector('button');
 if(ascent.hidden===Spire.ready(w,me)){ascent.hidden=!ascent.hidden;boundsDirty=true}
}
