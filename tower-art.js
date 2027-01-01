// Spire creatures use local joint coordinates. +Z faces the target.
// Footfall phases alternate per leg pair. Wind-up and recovery use server time.
const spireBursts=[];
const spireMotion=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
// Each row has an independent silhouette, dye and luminous signature.
const spireHeights=[
 1.17,.99,1.09,1.04,1.13, 1.08,.98,1.12,1.04,1.16, 1.09,1.17,1.03,1.14,1.06,
 1.21,1.25,1.29,1.17,1.3, 1.09,.99,1.17,1.07,1.16, 1.08,1.05,1.17,1.11,1.14,
 1.12,1.15,1.06,1.12,1.21
];
const spireDyes=[
 '#81391f','#35505e','#4e2836','#52256a','#772438',
 '#1e5c58','#491f49','#286134','#563224','#154954',
 '#36577d','#354689','#265661','#253961','#594685',
 '#76291e','#562233','#57424c','#492064','#672225',
 '#3f306e','#422048','#19505f','#32214e','#46315c',
 '#412330','#512339','#682c1f','#480f29','#351c55',
 '#42355c','#624461','#25466c','#584663','#24143a'
];
const spireLights=[
 '#ff8b38','#88ecff','#ff5631','#ff8ff4','#ffcf76',
 '#a2ffb9','#fc80ff','#dbff62','#ff9857','#69f5ef',
 '#96ebff','#a3aaff','#55fffa','#679fff','#eed4ff',
 '#ff7728','#ff4855','#ffd273','#df79ff','#ff5126',
 '#d396ff','#ff83e4','#52ffe9','#c889ff','#fff0b6',
 '#ff6273','#f585ff','#ff702b','#ff325b','#d29dff',
 '#ffda63','#ffb968','#86eeff','#fff9b0','#da8aff'
];
const spireScale=b=>spireHeights[b.id-101]*(.94+b.rank*.054);
let spireOnline=false,spirePractice=null;
function spireBurst(e){
 const source=w.players.find(m=>m.id===e.from);
 spireBursts.push({...e,at:time,yaw:source?.yaw||0});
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
 const beast=['wolf','spine','hound','drake','dragon','wyrm','gargoyle'].includes(b.rig);
 return (beast?(b.rig==='wyrm'?3.11:2.25):b.floor===2?2.25:b.floor>=5?3.24:2.77)*spireScale(b)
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
 const c=cos(p.yaw),s=sin(p.yaw),size=spireScale(b)*(1-fall*.72);
 const twist=(wind-swing)*sweep+.09*walk*sin(gait)+recoil*.14;
 const bend=(wind*.26-.42*swing)*(charge?1:b.shape===0?.73:.32);
 const lean=sin(bend),brace=cos(bend);
 const P=(x,y,z)=>{
  const weight=beastClamp((y-.4)*.8);
  const angle=weight*twist,ca=cos(angle),sa=sin(angle);
  const Y=y+weight*((y-1)*(brace-1)+z*lean-swing*.24-fall*.48);
  const X=x*ca+z*sa,Z=z*ca-x*sa+weight*(swing*.44-wind*.14-recoil*.29-fall*.86-(y-1)*lean)+air*.64;
  return [p.x+(X*c+Z*s)*size,(Y-fall*.44+air*.82)*size,p.z+(Z*c-X*s)*size]
 };
 const metals=['#eea463','#77d7aa','#bfdfff','#d96b43','#be91f4','#ef6888','#ffe4a1'];
 const glow=spireLights[b.id-101];
 const base=hit>.72?'#fff4d4':spireDyes[b.id-101],trim=k%2?metals[f-1]:b.trim,bone=f===7?'#fffcdf':'#dfc49d';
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
  const m=color===bone?-26:color===trim&&f!==2?-23:skin;
  const profile=l===0?[[0,r1*.61],[.16,r1],[.48,r1*.77],[1,.001]]:
   [[0,r1*.76],[.15,r1],[.56,(r1+r2)*.55],[.89,r2],[1,r2*.7]];
  // Emit the final UVs and material once per profile sample, not per triangle.
  lathe(A,B,profile,color,ornate?10:6,m,undefined,true)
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
 // Two tapered edges and a spine catch the light at opposite angles.
 const blade=(a,b,c,d,edge=bone)=>{
  const A=P(...a),B=P(...b),C=P(...c),D=P(...d);
  triangle(A,B,C,trim,.08);triangle(A,C,D,edge,.28);
  rod(B,C,.032*size,.008*size,glow,.77,4,false)
 };
 const insect=f===2,quad=['wolf','spine','hound','drake','dragon','wyrm','gargoyle'].includes(r);
 const wing=f===5&&r!=='lantern'||f===6||r==='angel'||r==='throne';
 const hover=f===5||f===7;
 const y=(quad?.91:insect?.74:1.39)+(hover?.28+.12*sin(t*3):.05*sin(t*3)+walk*.058*cos(2*gait))-crouch+air*.11;
 const broad=f===4||r==='scarab'||r==='shield',width=broad?(r==='bull'?.67:.56):quad?.36:r==='bow'||r==='lantern'?.27:.355;
 const sides=[-1,1];
 if(r==='orrery'){
  gem(0,y,0,.55,trim,.35);gem(0,y,.44,.19);
  for(let i=0;i<8;i++){
   const a=t*.72+i*TAU/8,d=1.2+.34*wind;
   seg([d*cos(a),y+d*sin(a),0],[(d+.45)*cos(a),y+(d+.45)*sin(a),0],.088,0,i%2?bone:glow,.37)
  }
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
  if(!veil)for(const side of sides){
   const v=side;
   if(insect){
    // Folded carapace, eye fan, hinged mandibles and a split iridescent shell.
    const shell=r==='scarab'?.84:r==='spider'?.44:.56;
    for(let j=0;j<3;j++){
     const z0=.33-.4*j;
     blade([0,y+.38,z0],[v*shell,y+.28,z0+.13],[v*(shell+.15),y+.08,z0-.52],[0,y+.42,z0-.58],j===1?glow:base)
    }
    const jaw=[x+v*(.37+.25*wind),h-.16,z+.51];
    seg([x+v*.16,h-.09,z+.25],jaw,.087,.093,trim);
    seg(jaw,[x+v*.17,h-.2,z+.96+swing*.27],.094,0,bone)
   }else{
    const drake=f===6,fan=drake?5:3;
    for(let j=0;j<fan;j++){
     const u=j/fan,root=[x+v*.16,h+.12-u*.35,z-.16*u];
     const tip=[x+v*(.58+.18*u),h+.67-.88*u+.12*sin(t*3+j)+wind*.22,z-.62-u*.16];
     blade(root,[x+v*.31,h+.24-u*.41,z+.04],tip,[x+v*.35,h-.18-u*.4,z-.3],j%2?base:glow)
    }
    if(drake){
     seg([x+v*.19,h+.11,z],[x+v*.46,h+.37,z-.31],.12,.088,trim);
     seg([x+v*.46,h+.37,z-.31],[x+v*.35,h+.71,z-.87],.1,0,bone);
     seg([x,h-.15,z+.12],[x,h-.24-wind*.32,z+.63],.109,.066,base)
    }
   }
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
  gem(0,y+.08,width,.14+.042*wind);
  if(!veil)for(const side of sides){
   const v=side,heavy=f===4||r==='shield'||r==='mace';
   const reach=heavy?.55:.31;
   // A visor, two cheek plates and a layered spaulder replace the plain cone.
   const brow=[v*.251,y+.59,.187];
   blade([0,y+.55,.241],brow,[v*.175,y+.32,.228],[v*.061,y+.38,.278],base);
   seg([v*.065,y+.526,.244],brow,.026,.058,trim,.23);
   if(heavy||f===7){
    for(let j=0;j<3;j++){
     const H=y+.44-j*.132,X=width+.13*j;
     blade([v*(X-.22),H,.07],[v*X,H+.13,.29],[v*(X+reach),H+.11-j*.09,.016],[v*X,H-.11,-.32],j===1?glow:bone)
    }
   }
   if(f===7||r==='crown'){
    const a=[v*.12,y+.65,.08],tip=[v*(.55+.14*wind),y+1.14+wind*.18,-.26];
    blade(a,[v*.34,y+.68,.17],tip,[v*.21,y+.91,-.25]);
    gem(v*.24,y+.75,.13,.062)
   }
   if(r==='moth'||r==='swarm')seg([v*.07,y+.61,.08],[v*(.33+.11*sin(t*3)),y+1.32,.33],.035,.012,glow,.87)
  }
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
   if(side===-1&&r==='shield'){
    const [x,h,z]=hand;
    for(let j=0;j<8;j++){
     const point=(a,d)=>[x+.57*d*cos(a),h+.8*d*sin(a),z+.31-.14*d];
     const a=j*TAU/8;
     blade(point(a,0),point(a,1),point(a+.39,1.1),point(a+.785,1),j%2?bone:base)
    }
    gem(x,h,z+.34,.196)
   }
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
    else if(r==='axe'||r==='scythe'||r==='sunblade'){
     for(const j of r==='scythe'?[1]:sides){
      const length=r==='scythe'?1.24:r==='sunblade'?.68:.54;
      const point=(a,m)=>[x+j*length*sin(a),tip[1]+length*(cos(a)-.9)+m,tip[2]+.3*sin(a)];
      for(let i=0;i<5;i++){
       const a=i*.285,A=a+.285;
       blade(point(a,0),point(a,.22),point(A,.22),point(A,.04*i))
      }
     }
     if(r==='sunblade')arc(...tip,.34,.35,t,glow)
    }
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
    if(!veil&&f===6){
     const A=mix3(root,prev,.69),B=mix3(root,edge,.69);
     const scallop=mix3(A,B,.5);scallop[2]+=.23*sin(beat-u);
     triangle(P(...root),P(...prev),P(...scallop),base,.17);
     triangle(P(...root),P(...scallop),P(...edge),'#892039',.22);
     seg(scallop,edge,.031,.009,glow,.51)
    }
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
// Wall panels are contiguous in the existing static buffer. Cull only when
// every corner lies outside one clip plane, then combine adjacent draws.
// Floor, roof and long cross braces always render. Never cull a visible reflection.
const spireWalls=[];
function spireWallVisible(wall,mirror){
 const x=wall.x-eye[0],y=mirror*wall.y-eye[1],z=wall.z-eye[2];
 for(const axis of [rt,up]){
  const slope=(axis===rt?W:H)/(2*F);
  for(let sign=-1;sign<=1;sign+=2){
   const a=fw[0]*slope+sign*axis[0],b=fw[1]*slope+sign*axis[1],c=fw[2]*slope+sign*axis[2];
   if(a*x+b*y+c*z+Math.abs(a)*wall.rx+Math.abs(b)*wall.ry+Math.abs(c)*wall.rz<-.01)return false
  }
 }
 return true
}
function spireDrawHall(mirror){
 let start=0;
 for(const panel of spireWalls){
  if(spireWallVisible(panel,mirror))continue;
  if(panel.start>start)draw(spireBuffer,panel.start-start,start);
  start=panel.end
 }
 draw(spireBuffer,spireVertices-start,start)
}
function spireHall(mirror=1){
 const b=Spire.floors[w.contest.floor-1];
 if(spireBuffer&&spireStorey===b.floor)return spireDrawHall(mirror);
 const saved=geometry,prior=idx;
 geometry=new Float32Array(2780000);idx=0;
 const start=idx;
 const block=['#564149','#27433c','#365472','#4a3439','#403150','#382638','#736455'][b.floor-1];
 const slab=['#887371','#588077','#83a3b9','#82625e','#6f6084','#835568','#b9aca3'][b.floor-1];
 const {base,trim,light}=b;
 const P=(a,r,y)=>[r*sin(a),y,r*cos(a)];
 const line=(a,r,R,y,width,c,g)=>rod(P(a,r,y),P(a,R,y),width,width,c,g,4);
 const n=24,step=TAU/n;
 spireWalls.length=0;
 for(let i=0;i<n;i++){
  const a=i*step;
  const at=(v,r,y)=>P(a+step*v,r,y);
  const face=(u,v,r,y,Y,c,g)=>quad(at(u,r,y),at(u,r,Y),at(v,r,Y),at(v,r,y),c,g);
  const first=idx;
  // Colonnade with a recessed luminous window, pointed archivolts and hanging finials.
  face(-.5,.5,55,-1,31,block,-2);
  const glass=(v,h)=>vertex(at(v*.285,53.86,10.5+h*7.5),[v,h,i*.573],rgb(light),-4.43);
  glass(-1,-1);glass(-1,1);glass(1,1);glass(-1,-1);glass(1,1);glass(1,-1);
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
  }
  for(const h of [2,18,19.5,23]){
   rod(at(-.5,52.4,h),at(.5,52.4,h),.48,.48,trim,-2,7)
  }
  rod(at(0,50.5,15.6),at(0,50.5,13.4),.75,0,light,.89);
  rod(at(0,50.5,15.6),at(0,50.5,16.7),.75,0,trim);
  face(-.5,.5,51,-1,1.9,block,-2);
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
  // Cache the chalices, feet and spurs with the architecture.
  const post=(y,Y,u,v,dye,g)=>rod(at(0,50,y),at(0,50,Y),u,v,dye,g,9);
  post(0,3.2,.89,.44,base,-2);post(3.2,3.8,.56,1.14,trim,0);
  post(3.8,3.99,1.14,1.11,light,.56);
  post(.52,.78,.94,.87,trim,0);
  for(const side of [-1,1])rod(at(side*.08,50,3.52),at(side*.124,50,5.49),.2,.009,trim,0,6);
  let l=Infinity,r=-Infinity,d=Infinity,u=-Infinity,near=Infinity,far=-Infinity;
  for(let j=first;j<idx;j+=10){
   const x=geometry[j],y=geometry[j+1],z=geometry[j+2];
   l=min(l,x);r=max(r,x);d=min(d,y);u=max(u,y);near=min(near,z);far=max(far,z)
  }
  spireWalls.push({start:first/10,end:idx/10,x:(l+r)/2,y:(d+u)/2,z:(near+far)/2,
   rx:(r-l)/2,ry:(u-d)/2,rz:(far-near)/2})
 }
 for(let i=0;i<n;i++){
  const a=i*step;
  const at=(v,r,y)=>P(a+step*v,r,y);
  for(const s of [-1,1])rod(at(.5*s,52,17),at(.15*s,27,28),1.1,.48,block,-2)
  triangle(at(-.5,56,25),[0,40,0],at(.5,56,25),base,-2);
  triangle(at(-.5,56,-.028),at(.5,56,-.028),[0,-.028,0],block,-2);
  // Alternating radial masonry. The play plane is exactly y=0.
  for(let j=0;j<18;j++){
   const r=3*j,R=r+3,m=1+Math.floor(j/3);
   for(let t=0;t<m;t++){
    const l=(t+(j%2)*.5)/m,h=l+1/m;
    const tile=(i+t+j)%4===0?block:slab;
    quad(at(l,r,0),at(l,R,0),at(h,R,0),at(h,r,0),tile,-2-(1+b.floor)*.05);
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
 if(idx>geometry.length)throw Error('Tower hall exceeds its vertex budget');
 spireVertices=(idx-start)/10;geometry=saved;idx=prior;spireStorey=b.floor;
 spireDrawHall(mirror)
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
// Only omit meshes wholly outside the side planes. Include the full wing span,
// weapon arc and the projected shadow; targeting and warning zones stay independent.
function spireOnScreen(x,z,h,r){
 const dx=x-eye[0],dz=z-eye[2],depth=dx*fw[0]+dz*fw[2]+(h-eye[1])*fw[1];
 const slope=W/(2*F);
 return depth>=-r&&Math.abs(dx*rt[0]+dz*rt[2])<=depth*slope+r*Math.sqrt(1+slope*slope)
}
function drawSpire(){
 for(const p of w.players){
  if(p.kind!==5||p.dead&&p.dead<5.35)continue;
  const d=dist(me,p);
  if(!p.dead)visibleOrder.push(p);
  if(d>62||idx>13100000)continue;
  const pose=spireStepPose(p);
  if(!spireOnScreen(p.x,p.z,1.7,5.6)&&!spireOnScreen(p.x+2.3,p.z+1.6,0,5.7))continue;
  const veil=d<10&&spireInFront(p);
  if(veil&&!p.dead)ring(p.x,p.z,.84,Spire.get(p.beast).light,.064,28,.034);
  spireModel(pose,d,veil)
 }
}
// Ribbons and fire use the depth-tested translucent pass. A bolt shares a
// fixed set of bends throughout its lifetime and never flashes the screen.
function spireBolt(A,B,seed,c,life,width=.056){
 if(life<.035||spireMotion?.matches)return;
 let prev=A;
 for(let i=1;i<=12;i++){
  const t=i/12,P=mix3(A,B,t),wave=sin(t*Math.PI),v=seed*37+i*13.9;
  P[0]+=wave*(.66*sin(v*1.3)+.24*cos(v*3));P[2]+=.51*wave*cos(v);P[1]+=.38*wave*sin(v*4);
  const thick=width*life*(1-.55*t);
  rod(prev,P,thick,thick*.84,c,.94,3,false);
  if(i===4||i===8){
   const dx=i===4?-1:1,Q=plus(P,rt,dx*.93),end=plus(P,rt,dx*1.68);
   Q[1]-=.16;end[1]-=1.34;
   rod(P,Q,thick*.65,thick*.41,c,.78,3,false);rod(Q,end,thick*.41,0,c,.74,3,false)
  }
  if(i%3===0)gleam(P,width*19,c,life*.51);
  prev=P
 }
}
function spireWeather(b){
 const f=b.floor,quiet=spireMotion?.matches,hot=f===1||f===4||f===6;
 const dye=b.light,storm=['#ffe3a1','#80ffdc','#b1efff','#ffba79','#c393ff','#ff658a','#fff2b8'][f-1];
 const t=time*(quiet?.21:1),arc=TAU/24;
 for(let i=0;i<24;i++){
  const a=i*arc,x=50*sin(a),z=50*cos(a);
  if(!spireOnScreen(x,z,7,10.5))continue;
  const k=t*2.4+7*i,u=sin(k),H=(i%3?2.7:4.25)*(1+.09*u);
  const at=(side,y,r=50)=>[r*sin(a)+side*cos(a),y,r*cos(a)-side*sin(a)];
  // A core, a wind-bent plume and two orbiting tongues per brazier.
  gleam(at(0,4.6,49.45),4.9,dye,.94+.16*u);
  breathCloud(at(.24*u,4.25+.42*H),1.57,H,dye,1,hot,i);
  for(const side of [-1,1]){
   const j=side*.65;
   streamer((q,l)=>at(j*(1-q)+.52*q*sin(k+3*q)+(l-.33)*(1-q),3.96+q*H*1.26,49.68+.23*q*cos(k+side)),.61,dye,.83,7)
  }
  if(f===3){
   for(let j=-1;j<=1;j++)glacierLance(at(j*.3,3.83),at(j*1.23,8.26-1.58*Math.abs(j)+.31*u),.37,.87,k*.23)
  }
  if(f===2||f===5)breathCloud(at(.75*cos(k*.63),1.5,47.75),3.8,2.3,dye,.56,false,i+7);
  if(i%3===0){
   const C=at(0,8.7+.33*sin(k*.54),48.5),r=f===7?2.7:1.98;
   if(f===7){
    rod(plus(C,[sin(a),0,cos(a)],-.1),C,2.24,2.24,'#180f28',0,28)
   }
   // Suspended rings and rays form a moving, floor-specific crest.
   for(const side of [-1,1]){
    const orbit=(v,l)=>{
     const angle=v*TAU+t*.35*side,rad=(r+.26*side+l+.21*cos(angle*(f+3)-t*side));
     return at(rad*sin(angle),C[1]+rad*cos(angle),48.29+.49*side*sin(angle+t*.53))
    };
    streamer(orbit,.22,dye,.93,32)
   }
   for(let j=0;j<6;j++){
    const v=j*TAU/6+t*.35;
    const point=l=>at(l*sin(v),C[1]+l*cos(v),47.86);
    shard(point(r+.28),point(r+1.07+.16*sin(k)),.145,dye,.92,v)
   }
   gleam(C,r*2.24,dye,.61);
   const cycle=t*.48+i/24*2.0,phase=cycle%1;
   if(phase<.38)spireBolt(at(-4,18,48),C,i+Math.floor(cycle),storm,sin(phase/.38*Math.PI),.107)
  }
 }
 // A pair of travelling filigree bands in the central mosaic.
 if(hypot(me.x,me.z)<43){
  for(const side of [-1,1]){
   streamer((u,v)=>{
    const a=TAU*u+side*.16*t,r=5.41+.46*side+.45*sin((f+4)*u*TAU)+v;
    return [r*sin(a),.055,r*cos(a)]
   },.31,dye,.76,80)
  }
 }
}
function spireAtmosphere(b){
 const f=b.floor,quiet=spireMotion?.matches,t=time*(quiet?.25:1);
 for(let j=0;j<72;j++){
  const a=j*2.4,r=2+j%19,x=me.x+sin(a)*r+.28*sin(t+a),z=me.z+cos(a)*r;
  const y=f===3?5-(t*.94+j*.71)%5:(t*.67+j*.71)%5;
  if(!spireOnScreen(x,z,y,.29))continue;
  const point=[x,y,z],size=.062+.043*(.5+.5*sin(3*t+a));
  if(f===5||f===2){
   const side=[.07*sin(t*3+a),.14,.065*cos(a+t*2)];
   triangle(plus(point,side,-1),plus(point,rt,.083),plus(point,side),b.light,.62)
  }else rod(point,[x+.018,y+(f===3?-.054:.095),z],.021,.003,b.light,1.1,3);
  gleam(point,size*1.9,b.light,.52)
 }
}
// Draw the skill source before impact. World-space hit volumes never follow
// a target after wind-up. Every trajectory ends on the server's coordinates.
function spireCharge(p,b,u){
 const zones=p.warning.zones,dye=spireLights[b.id-101],s=b.shape,quiet=spireMotion?.matches;
 const lift=(b.floor===2?1.28:b.floor===6?1.7:1.96)*spireScale(b);
 const source=[p.x+.48*sin(p.yaw),lift,p.z+.48*cos(p.yaw)];
 const energy=u*u,life=.25+.65*u;
 if(!spireOnScreen(p.x,p.z,1.6,b.reach+6))return;
 gleam(source,.57+energy*.96,dye,.48+energy*.73);
 if(s===1){
  const [x,z]=zones[zones.length-1],to=[x,.43,z],k=beastClamp((u-.57)/.43);
  const P=mix3(source,to,k);
  if(k>0){
   huntTrail(mix3(source,to,max(0,k-.35)),P,.066,.19,dye,.9,0,.089,9);
   shard(mix3(source,to,max(0,k-.077)),P,.11,dye,.96);gleam(P,.71,dye,.83)
  }
 }else if(s===3||s===6){
  for(const [x,z,r] of zones){
   const B=[x,.27,z],top=[x,5.61,z],Q=mix3(top,B,energy);
   if(b.floor===3)glacierLance(plus(Q,[0,.99,0]),Q,.235,.94,u*TAU);
   else{
    shard(plus(Q,[0,.93,0]),Q,.22,dye,life,u*TAU);
    gleam(Q,.73,dye,life)
   }
   if(!quiet&&s===3)huntTrail(source,Q,1.21,.12,dye,.41*u,time,.11,12);
   if(u>.64&&s===6)spireBolt(Q,B,p.id,dye,energy,.043)
  }
 }else if(s===4||s===5){
  const ring=s===5,angle=ring?u*TAU:p.yaw-1.12+2.24*energy;
  const path=(q,l)=>{
   const a=angle-(1-q)*(ring?3.12:1.05),r=(ring?1.65:1.49)+l;
   return [p.x+sin(a)*r,1.23+.41*sin(a*2+u),p.z+cos(a)*r]
  };
  streamer(path,.33,dye,life,17);
  gleam(path(1,.23),.5,dye,.75)
 }else if(s===0){
  for(const side of [-1,1]){
   const v=p.yaw+side*1.34;
   const A=[p.x+.81*sin(v),lift-.54+1.31*energy,p.z+.81*cos(v)];
   breathCloud(A,.34+.18*u,.47+.38*u,dye,life,true,p.id);
   if(u>.63)spireBolt(A,source,p.id,dye,energy,.039)
  }
 }else if(s===2){
  const [x,z]=zones[0],hop=beastClamp((u-.69)/.31);
  if(hop>0){
   const B=mix3(source,[x,.22,z],hop);B[1]+=5*hop*(1-hop);
   huntTrail(source,B,.29,.23,dye,.78,time,.18,12);
   gleam(B,.64,dye,.76)
  }
 }
}
function spireStrike(e,b,u){
 const dye=spireLights[b.id-101],life=(1-u)**2,s=b.shape,f=b.floor,theta=e.yaw||0;
 const rise=sin(Math.PI*u),hot=f===1||f===4||f===6;
 if(s===1){
  const [x,z]=e.zones[0],[X,Z]=e.zones.at(-1);
  const A=[x,.52,z],B=[X,.21,Z];
  huntTrail(A,B,.06,.33,dye,.96*life,u*3,.13,19);
  if(f===3||f===7)spireBolt(A,B,e.beast,dye,life);
  return
 }
 for(let j=0;j<e.zones.length;j++){
  const [x,z,r,h]=e.zones[j];
  if(!spireOnScreen(x,z,1,r+4))continue;
  const point=(a,d,y)=>[x+d*sin(a),y,z+d*cos(a)];
  const spread=h+(r-h)*(1-(1-u)**3);
  const N=s===6?4:s===4?3:8;
  if(s===3||s===6){
   spireBolt([x,6.7,z],[x,.16,z],b.id+j,dye,life,.088);
   breathCloud([x,.62+u,z],r*.52,1.64,dye,.82*life,hot,j)
  }
  if(s===0||s===2)gleam([x,.29,z],2.32,dye,.72*life);
  if(s===4||s===5){
   const sweep=s===4?theta-1.24+j*.79+1.2*u:TAU*u;
   streamer((q,v)=>point(sweep+(q-.5)*(s===4?2.36:TAU),spread+v,.23+rise*(.41+.26*sin(6.28*q))),.31,dye,.91*(1-u),s===4?16:39)
  }
  for(let i=0;i<N;i++){
   const a=i*TAU/N+b.id+.22*u,V=.72+.42*sin(i*1.7);
   const A=point(a,spread*.91+h*.09,.126),B=point(a+.09,spread,.12+rise*V);
   if(f===3)glacierLance(A,B,.125*rise,.92*(1-u),a);
   else if(f===2||f===5)breathCloud(B,.47,.49,dye,.74*life,false,i);
   else if(hot&&i%2===0)breathCloud(B,.5,.98,dye,.94*life,true,i);
   else shard(A,B,.122*rise,dye,life,a);
   if(i%2)gleam(B,.48,dye,life*.87)
  }
 }
}

function spireEffects(){
 const b=Spire.floors[w.contest.floor-1];
 // Allocate warning geometry first. The cosmetic layer has a separate limit.
 const effectsStart=idx;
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
  }
  if(idx-effectsStart<440000&&idx<13900000)spireStrike(e,b,u)
 }
 for(const p of w.players){
  if(p.kind===5&&!p.dead&&p.warning&&idx-effectsStart<560000&&idx<14000000){
   spireCharge(p,Spire.get(p.beast),beastClamp(1-(p.warning.end-w.time)/p.warning.span))
  }
 }
 if(idx<14000000){spireWeather(b);spireAtmosphere(b)}
 spireFXFrames++
}
let spireFXFrames=0;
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
// Each card is a small view through an arch, tinted from its actual level.
function spireVista(b){
 const f=b.floor,key='vista'+f;
 const sky=['#fc6434','#48df94','#64c7fc','#ff4222','#ae75ff','#fc2d60','#ffcd61'][f-1];
 const symbols=[
  'M60 19L74 44L66 42L69 55L50 55L45 42L56 27L54 44Z',
  'M60 55Q31 51 32 30Q52 30 60 55Q61 31 88 24Q88 55 60 55M60 42L53 26L60 14L67 26Z',
  'M60 13V58M40 25L80 48M40 48L80 25M52 20L60 27L68 20M41 34L51 31L49 21M79 34L69 31L71 21',
  'M64 13L43 38H56L49 60L78 29H63Z',
  'M70 15A23 23 0 1 0 80 48A20 20 0 0 1 70 15M72 23L75 32L84 35L75 37L72 46L69 37L60 35L69 32Z',
  'M60 52L35 36L27 17L52 28L60 41L68 28L93 17L85 36ZM60 16L65 25L60 34L55 25Z',
  'M60 9V20M60 51V62M33 35H44M76 35H87M41 16L49 24M71 46L79 54M41 54L49 46M71 24L79 16'
 ];
 const peaks=[19,37,60,83,101].map((x,i)=>{
  const y=(i===2?64:80)+((f*7+i*11)%17),r=i===2?11:6;
  return '<path d="M'+(x-r)+' 134V'+y+'l'+r+' -18 '+r+' 18V134Z" fill="#0b0d1b" stroke="'+b.trim+'" stroke-width=".8"/>'+
   [0,1,2].map(k=>'<path d="M'+(x-2)+' '+(y+4+9*k)+'q2 -5 4 0v4h-4Z" fill="'+b.light+'"/>').join('')
 }).join('');
 return '<svg aria-hidden="true" viewBox="0 0 120 132" preserveAspectRatio="xMidYMid slice"><defs>'+
  '<radialGradient id="'+key+'" cy=".58" r=".67"><stop stop-color="'+b.light+'"/><stop offset=".46" stop-color="'+sky+'"/><stop offset="1" stop-color="#0d1024"/></radialGradient></defs>'+
  '<path fill="url(#'+key+')" d="M0 0H120V132H0Z"/>'+
  '<path fill="#151125" opacity=".48" d="M0 40L14 69L31 56L59 94L85 61L97 72L120 34V132H0Z"/>'+
  '<circle cx="60" cy="35" r="26" fill="#17132f" fill-opacity=".56" stroke="'+b.light+'"/>'+
  (f===7?'<circle cx="60" cy="35" r="15" fill="#0a0e20" stroke="#fff3af" stroke-width="3"/>':'')+
  '<path stroke-linejoin="round" stroke-linecap="round" d="'+symbols[f-1]+'" fill="'+([3,7].includes(f)?'none':b.light)+'" stroke="#fff3d1" stroke-width="1.9"/>'+
  peaks+'<path d="M0 102L25 88L60 105L95 88L120 102V132H0Z" fill="#0c0c1a"/>'+
  '<path d="M3 134V56Q3 25 60 3Q117 25 117 56V134M28 132L60 98L92 132" fill="none" stroke="'+b.light+'" opacity=".75"/></svg>'
}
function spireGate(){
 const d=$('passage');
 if(d.open||crossingGate)return;
 const labels=kaRow({
  tr:'Yankı Kulesi|Kat|Kilitli|Açık|Her av|Kat seç|Son vuruşlar karakterine kaydedilir.',
  en:'Echo Tower|Floor|Locked|Open|Per kill|Choose a floor|Final blows are saved for this character.',
  de:'Echoturm|Etage|Gesperrt|Offen|Pro Kill|Etage wählen|Letzte Treffer zählen für diesen Charakter.',
  es:'Torre del Eco|Piso|Bloqueado|Abierto|Por baja|Elige un piso|Los golpes finales se guardan para este personaje.',
  fr:'Tour des Échos|Étage|Verrouillé|Ouvert|Par monstre|Choisir un étage|Les coups fatals sont enregistrés pour ce personnage.',
  pt:'Torre dos Ecos|Andar|Bloqueado|Aberto|Por abate|Escolha um andar|Os golpes finais ficam salvos neste personagem.',
  ru:'Башня эха|Этаж|Закрыт|Открыт|За убийство|Выберите этаж|Последние удары сохраняются для персонажа.',
  zh:'回声塔|层|未解锁|已解锁|每次击杀|选择楼层|最后一击计入当前角色的进度。',
  ja:'残響の塔|階|未解放|解放済み|討伐ごと|階を選択|とどめを刺したキャラクターに進捗が保存されます。',
  ko:'메아리의 탑|층|잠김|열림|처치당|층 선택|마지막 일격을 가한 캐릭터에 진행도가 저장됩니다.',
  ar:'برج الصدى|الطابق|مغلق|مفتوح|لكل قتل|اختر طابقًا|تُحفظ الضربات القاضية لهذه الشخصية.',
  pl:'Wieża Echa|Piętro|Zamknięte|Otwarte|Za zabicie|Wybierz piętro|Ostatnie ciosy są zapisywane dla tej postaci.',
  it:'Torre degli Echi|Piano|Bloccato|Aperto|Per uccisione|Scegli il piano|I colpi di grazia sono salvati per il personaggio.',
  id:'Menara Gema|Lantai|Terkunci|Terbuka|Tiap monster|Pilih lantai|Pukulan terakhir tersimpan untuk karakter ini.'
 });
 const counts=spirePractice?spirePractice.counts:wallet.towerKills;
 const top=Spire.unlocked(counts);
 let chosen=top;
 const cards=Spire.floors.map((b,i)=>{
  const locked=b.floor>top,n=counts?.[i]||0,done=n>=b.goal;
  const score=b.floor===7?n%b.goal:min(n,b.goal);
  const lock='<i aria-hidden="true" class="gateLock"></i>';
  return '<button type="button" data-floor="'+b.floor+'" style="--tone:'+b.light+'" aria-label="'+labels[1]+' '+b.floor+' · '+b.title+' · '+labels[locked?2:3]+' · '+b.kp+' KP" '+(locked?'disabled':'')+'>'+
   '<span class="vista">'+spireVista(b)+'</span><span class="storey">'+labels[1]+' '+b.floor+'</span>'+
   '<strong>'+b.title+'</strong><span class="yield">+'+b.kp+' KP</span><span class="stageCount">'+
   (locked?lock+labels[2]:(done&&b.floor<7?'✓ ':'')+score+'/'+b.goal)+'</span>'+
   '<i class="stageRail" style="--completed:'+100*score/b.goal+'%"></i></button>'
 }).join('');
 d.style.setProperty('--ink','#e2ba79');
 d.innerHTML='<div class="spireSelect"><header><small>'+labels[5]+'　·　PvPvE</small><h2 id="gateTitle">'+labels[0]+'</h2></header>'+
  '<div dir="ltr" class="storeys">'+cards+'</div><div class="floorFacts" aria-live="polite"></div>'+
  '<footer><button id="stay">'+townCopy[7]+'</button><button id="joinGate"></button></footer></div>';
 const pick=floor=>{
  if(floor>top)return;
  chosen=floor;
  const b=Spire.floors[floor-1],hp=Spire.roster.slice((floor-1)*5,floor*5);
  d.querySelectorAll('[data-floor]').forEach(el=>el.setAttribute('aria-pressed',+el.dataset.floor===floor));
  d.querySelector('.floorFacts').innerHTML='<b dir="ltr" style="color:'+b.light+'">'+b.title+'　·　'+hp[0].hp+'–'+hp[4].hp+' HP　·　+'+b.kp+' KP</b> <span>'+labels[4]+'</span><br>'+
   (spirePractice?'':labels[6]);
  $('joinGate').textContent=(touring&&!spirePractice?kaText('Giriş yap'):words[11])+'　·　'+labels[1]+' '+floor
 };
 d.querySelectorAll('[data-floor]').forEach(el=>el.onclick=()=>pick(+el.dataset.floor));
 const goal=globalThis.lootGuide?.destination;
 pick(goal?.mode===0&&goal.floor<=top?goal.floor:top);
 $('stay').onclick=()=>d.close();
 $('joinGate').onclick=()=>{
  if(chosen>top||townPlan.gateAt(me,.55)?.mode!=='tower'||crossingGate)return;
  d.close();
  if(touring&&!spirePractice)return exitWorld();
  (spirePractice||travelTo)?.({mode:'tower',stage:chosen})
 };
 $('say').blur();stopTown();d.showModal();tone(392,.53,.045,'sine',784)
}
function resetSpire(){
 spireFXFrames=0;spireSteps.clear();spireLift=spireChain=spireUntil=spireCount=0;
 spireBursts.length=0;
 if(spireBuffer&&w?.mode!=='tower'){gl.deleteBuffer(spireBuffer);spireBuffer=null;spireStorey=spireVertices=0}
 $('spireMeter')?.remove();
 boundsDirty=true;
 if(w?.mode!=='tower')return;
 const b=Spire.floors[w.contest.floor-1];
 const next=Spire.floors[b.floor];
 spireCount=w.contest.counts[uid]||0;
 const pips='<i></i>'.repeat(min(b.goal,18));
 $('hud').insertAdjacentHTML('beforeend','<section id="spireMeter" dir="ltr" style="--ember:'+b.light+'"><header><strong>♜ '+b.floor+'/7　'+b.title+'</strong><b></b></header><div role="progressbar" aria-label="TOWER" aria-valuemin="0" aria-valuemax="'+b.goal+'"><i></i></div><span></span><aside class="spirePips" aria-hidden="true">'+pips+'</aside><button hidden></button><output hidden></output></section>');
 const button=$('spireMeter').querySelector('button');
 if(next)button.textContent='↑ '+next.floor+' · '+next.title;
 button.onclick=()=>{if(Spire.ready(w,me)&&!crossingGate)(spirePractice||travelTo)?.({mode:'tower',stage:b.floor+1})};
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
 updateText(el.querySelector('span'),(floor===7?'↻ '+laps+'  ':'')+'⚔ '+v+'/'+b.goal+'  ·  +'+b.kp+' KP');
 const pips=el.querySelector('.spirePips').children;
 for(let i=0;i<pips.length;i++)pips[i].classList.toggle('lit',i<Math.floor(v*pips.length/b.goal));
 const ascent=el.querySelector('button');
 if(ascent.hidden===Spire.ready(w,me)){ascent.hidden=!ascent.hidden;boundsDirty=true}
}
