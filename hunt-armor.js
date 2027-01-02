// Each pattern combines a cut, spine count, crest height, hem and dye. Meshes
// follow the live skeleton, including crouches, recoil and landing compression.
const huntPatterns=(()=>{
 const cuts={
  V:['grate 3 10 62 423939 c69259 581e19','shell 4 24 61 294438 b2bc68 132e25','ice 5 21 81 52709c d8f3ff 273b62','horn 2 31 47 332c35 da7734 641b0f','moon 4 29 77 514573 d8c9ef 392064','dragon 4 21 61 251e31 c98860 751121','sun 6 32 94 e4d9b3 ffe99a d9cda4','grate 2 15 55 26354f e3955c 21263d','spire 5 33 99 294977 bbdfee 1a2d63','dragon 6 31 93 31222a e37931 621f12'],
  D:['veil 1 7 39 39282c c28455 29181c','fang 2 14 51 1d3c33 a7b949 17382c','wolf 2 17 59 b8d4e0 729aaa e6e5de','shard 3 11 47 342835 cd6437 461e19','moth 3 19 73 352540 b499de 371c49','bat 4 16 62 2c1722 c66059 801332','eclipse 3 17 81 cec5ae f4d380 d3c7af','wolf 1 11 45 65402a d89856 51241e','web 4 21 77 32273c b895ca 421737','fang 3 24 53 70502e f4bd53 512c24'],
  B:['veil 2 8 57 483331 b0774c 371a11','fang 3 28 65 145440 c4bf74 102917','ice 5 26 74 699ac0 e0f1fa 253966','shard 4 21 76 322539 ff8140 621b15','moth 5 24 93 483560 c3abe5 352452','horn 3 31 78 562734 daaa92 6a101b','sun 7 29 94 f5e1bd ffd479 b79762','wolf 2 15 58 48382e b19975 332021','stag 4 28 84 175957 d6b775 0b3735','phoenix 6 29 87 832f1f ffc252 701912'],
  C:['bell 2 12 93 543736 b27b44 501d19','shell 3 13 99 205247 c5af65 163732','ice 5 24 92 667e99 e1f8ff 405478','shard 4 23 93 3d2b27 b87735 55251c','moth 5 26 96 4c315f dbaade 361f42','horn 3 33 99 411c28 d2b991 5f0c20','eclipse 7 27 108 eadfc1 ffd476 e8e0d6','web 3 17 85 553c62 e8bedf 301736','scarab 4 21 91 19346a cca74c 101d3b','cobra 3 32 101 254138 d9b456 0c3023']
 };
 const result=new Map();
 for(const e of HuntItems.armor){
  const [cut,count,crown,hem,base,trim,cloth]=cuts[e.code[0]][e.n-1].split(' ');
  const palette=[e.name,huntTint(HuntItems.byCode.get(e.pair)),'#'+base,'#'+trim,'#'+cloth];
  result.set(e.code,{...e,cut,count:+count,crown:+crown/100,hem:+hem/100,palette})
 }
 return result
})();
function huntSuit(p){
 const suit=huntPatterns.get(p.huntSkin.slice(-3));
 return suit?.c===p.c?suit:null
}
function huntCuirass(e,C,f){
 const [,light,base,gold]=huntPatterns.get(e.code).palette;
 const T=(x,y,z=0)=>C(x*cos(f*.47)+z*sin(f*.47),y+.4+.045*sin(f),z*cos(f*.47)-x*sin(f*.47));
 lathe(T(0,-.21),T(0,.17),[[0,.14,.1],[.53,.22,.13],[.87,.23,.12],[1,.085,.07]],base,9,0,plus(T(0,0,1),T(0,0),-1));
 for(const s of [-1,1]){
  rod(T(s*.16,.15),T(s*.31,.07),.097,.053,gold,.16,5);
  rod(T(0,-.07,.15),T(s*.21,.13,.07),.018,.007,light,1.3,4)
 }
 rod(T(0,.15),T(0,.19),.095,.083,gold,.14,8)
}
function huntDress(p,r,e,detail,fitted){
 const {P,chest,neck,head,hands,legs,motion}=r,{c,cut,count,crown,hem,grade:g}=e;
 const [,ink,plate,gold,cloth]=e.palette;
 const dark='#13131e',white='#fff5d9',bulk=c===0?1:c===1?.62:.81;
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const t=reduced?0:time,v=t*(1.5+e.weight)+p.id,pulse=.5+.5*sin(v*2);
 const flare=motion.power*.066;
 const glow=.69+e.weight*.97+.23*pulse+.32*motion.power;
 const H=(x,y,z)=>offset3(neck,head,x,y,z);
 const bar=(a,b,w=.008,col=gold,l=.12,end=w)=>rod(a,b,w,end,col,col===gold&&l>0?.67+.62*l:l,detail&&w>.023?5:3,w>.022);
 const stone=(a,w,col=ink,l=glow)=>{
  const mid=plus(a,chest[1],.14*w);
  bar(plus(a,chest[1],-w*1.6),mid,0,col,l,w);
  bar(mid,plus(a,chest[1],1.38*w),w,col,l,0)
 };
 const ringlet=(F,x,y,z,radius,n,col,turn=0,light=.35)=>{
  const a=i=>F(x+radius*cos(turn+TAU*i/n),y+radius*sin(turn+TAU*i/n),z);
  for(let i=0;i<n;i++)bar(a(i),a(i+1),.009,col,light)
 };
 // A hollow helmet rim and a recessed visor leave room for the face rig.
 const hood=c!==0,wide=hood?.172:.153;
 lathe(H(0,-.021,.004),H(0,.366,.004),[[0,.127,.126],[.48,wide,.171],[.77,wide*.93,.157],[.94,.101,.091],[1,.004,.004]],hood?cloth:plate,detail?14:8,hood?-32:-30,head[2]);
 for(const s of [-1,1]){
  triangle(H(0,.047,.187),H(s*.144,.18,.12),H(0,.248,.184),dark);
  bar(H(0,.237,.188),H(s*.145,.197,.126),.014,gold);
  bar(H(s*.025,.164,.191),H(s*.101,.181,.165),.006,ink,glow,.012);
  bar(H(0,.032,.173),H(s*.146,.19,.125),.009,gold);
  if(cut==='stag'){
   for(let i=0;i<3;i++){
    const a=i*.078,x=.115+a,y=.26+a*1.5;
    bar(H(s*x,y,0),H(s*(x+.078),y+.117,0),.021-i*.004,gold,.5,.012);
    bar(H(s*x,y,0),H(s*(x-.026),y+.14,-.025),.014,ink,glow,0)
   }
  }
  if(['horn','wolf','dragon','fang','bat'].includes(cut)){
   const m=H(s*(cut==='wolf'?.147:.241),.26,-.01);
   bar(H(s*.12,.178,.02),m,.059,gold,.09,.042);
   bar(m,H(s*(cut==='dragon'?.39:.182),.26+crown*.78,-crown*.66),.043,cut==='wolf'?cloth:plate,.12,0)
  }
  if(cut==='grate'||cut==='bell')for(let i=1;i<=3;i++)
   bar(H(s*.026*i,.136,.185-.005*i),H(s*.019*i,.056,.169),.006,gold);
  if(cut==='veil'||cut==='web'||cut==='fang'){
   triangle(H(0,-.029,.188),H(0,.145,.201),H(.128*s,.131,.163),plate);
   bar(H(0,.073,.206),H(s*.111,.14,.177),.006,ink,.88)
  }
 }
 stone(H(0,.263,.17),.024);
 const sun=['sun','eclipse','scarab','moon'].includes(cut);
 if(sun){
  const radius=cut==='moon'?.30:c===1?.313:.395;
  if(detail&&cut!=='scarab'){
   for(let i=0;i<16;i++){
    const a=i*TAU/16+v*.115;
    const ray=(d,b)=>H(d*cos(a+b),.235+d*sin(a+b),-.216);
    const tip=ray(radius+(i%4===0?.213:i%2?.042:.105)+flare,0);
    triangle(ray(radius-.019,-.046),tip,ray(radius+.014,0),gold,.55);
    triangle(ray(radius-.019,.046),tip,ray(radius+.014,0),ink,glow)
   }
  }
  ringlet(H,0,.235,-.215,radius,detail?24:12,gold,v*.09,glow);
  if(detail)ringlet(H,0,.235,-.215,radius-.038,20,ink,-v*.1,glow);
  if(fitted)for(let i=0;i<count*2;i++){
   const a=i*Math.PI/count+v*.22;
   const at=u=>H(u*cos(a),.235+u*sin(a),-.215);
   bar(at(radius),at(radius+(i%2?.068:.159)),.019,ink,glow,0)
  }
 }else if(!['horn','wolf','dragon','bat','veil','stag'].includes(cut)){
  const n=c===1?3:5;
  for(let i=0;i<n;i++){
   const a=i/(n-1)*2-1;
   bar(H(a*.118,.28,.08),H(a*.17,.312+crown*(.83-.31*Math.abs(a)),-.07),.03,cut==='ice'?ink:gold,.35,0)
  }
 }
 if(fitted){
  // Back of the hood stays visible to the chase camera.
  for(const s of [-1,1]){
   const rim=H(.144*s,.178,-.102),keel=H(0,.038,-.189),tip=H(0,.371,-.044);
   const mid=H(.059*s,.205,-.189);
   triangle(rim,mid,keel,plate);triangle(mid,rim,tip,cloth);
   bar(keel,mid,.011,gold,.46);bar(mid,tip,.009,ink,glow)
  }
  stone(H(0,.183,-.193),.031)
 }
 // Fit a unique relief to the chest curvature. Reuse the motif on the cloak,
 // hand guards and greaves rather than drawing through the player's torso.
 if(detail){
  const emblem=(F,scale,flip=1)=>{
   const n=count+3,R=scale*(1+.04*pulse+.12*motion.power);
   const at=(i,d,z)=>F(d*R*sin(i*TAU/n),d*R*cos(i*TAU/n),flip*z*R);
   for(let i=0;i<n;i++){
    const l=at(i-.46,.55,.11),m=at(i,.26,.41),a=at(i+.46,.55,.11);
    const tip=at(i,(i%2?.82:1.14)+(sun?.16:0),.07);
    triangle(l,m,tip,i%2?plate:gold,.17);triangle(a,tip,m,i%2?gold:cloth,.14);
    bar(l,tip,.004,ink,.66+.44*pulse,.001)
   }
   stone(F(0,0,flip*.03),R*.24,sun?white:ink)
  };
  emblem((x,y,z)=>P(x,1.454+y,.285+z),.111);
  const width=c===0?.28:c===3?.253:.226;
  for(let h of [-1,1]){
   // Nested articulated breastplate flanges, or folded leather for the light classes.
   for(let j=0;j<3;j++){
    const y=1.31-.068*j;
    const a=P(.008*h,y,.227-j*.008),b=P(h*width*.62,y+.081,.19-j*.006),d=P(h*width*.98,y+.135,.046);
    const u=P(h*width*.57,y-.013,.197-j*.005);
    triangle(a,b,u,j===1?cloth:plate);triangle(b,d,u,plate);
    bar(a,b,.006,gold,.2);bar(b,d,.006,gold,.2);
    if(!j)bar(a,u,.006,ink,glow,.002)
   }
   if(hood){
    const brow=H(0,.33,.124),cheek=H(.158*h,.17,.15),fold=H(.178*h,-.036,.116);
    triangle(brow,cheek,H(.147*h,.3,.022),plate);
    triangle(cheek,fold,H(.17*h,.108,.012),cloth);
    bar(brow,cheek,.012,gold,.27);bar(cheek,fold,.012,gold,.27,.005)
   }
   if(cut==='moth'||cut==='bat'||cut==='web'){
    for(let j=0;j<3;j++){
     const a=H(h*.102,.214-.042*j,.1);
     const b=H(h*(.283-.047*j),.408-.12*j+.022*sin(v+j),-.015);
     const d=H(h*.159,.092,.066);
     triangle(a,b,d,j===1?gold:plate);bar(a,b,.01,ink,glow,.002)
    }
   }
   if(cut==='ice'||cut==='spire'||cut==='shard')for(let j=0;j<3;j++){
    const A=H(.04*h*(j+1),.29,.099-.042*j);
    const B=H(h*(.07+j*.076),.32+crown*(1-.14*j),.034-.061*j);
    bar(A,B,.045,plate,.37,0);bar(plus(A,head[2],.037),B,.008,ink,glow,.001)
   }
  }
  if(cut==='eclipse'){
   const focus=H(0,.507,-.085);
   bar(plus(focus,head[2],-.018),plus(focus,head[2],.018),.102,dark,0,.102);
   ringlet(H,0,.507,-.059,.107,20,ink,v*.1,glow)
  }
 }
 // Each family has its own silhouette. The articulated panels are sewn to the
 // moving chest, not to world space. The far LOD keeps only the outer shapes.
 const mage=c===3,assassin=c===1,ranger=c===2,heavy=c===0;
 const fur=cut==='wolf'||e.n===3&&c!==2;
 const feather=ranger||cut==='phoenix'||cut==='moth'||cut==='bat'||sun;
 
 const flicker=glow+.26*pulse;
 for(const s of [-1,1]){
  // Folded face guard, split deep cowl, or swept feathered hood.
  const apex=H(0,heavy?.37:mage?.423:.398,heavy?.067:.144);
  const temple=H(s*wide,.203,.143),lip=H(0,heavy?.23:assassin?.269:.307,.221);
  const end=H(s*(heavy?.123:mage?.222:.169),heavy?.007:mage?-.156:-.059,.151);
  const seam=H(s*.109,.303,.142),rear=H(s*.156,.176,-.074);
  triangle(apex,lip,seam,heavy?plate:cloth);
  triangle(lip,seam,temple,heavy?gold:cloth);
  triangle(temple,seam,rear,plate);
  triangle(rear,temple,end,heavy?plate:cloth);
  bar(lip,temple,.009,gold,.37,.013);
  bar(temple,end,.013,heavy?gold:plate,.22,.004);
  if(heavy){
   const jaw=H(s*.098,.03,.162),chin=H(0,-.023,.197);
   triangle(temple,jaw,chin,plate);triangle(temple,chin,H(0,.136,.206),plate);
   for(let k=1;k<=3;k++)bar(H(s*k*.025,.118,.205-k*.008),H(s*k*.023,.018+.008*k,.201-k*.009),.006,dark,0,.003)
  }else if(assassin){
   triangle(temple,H(0,.14,.21),H(0,-.064,.181),cloth);
   triangle(end,temple,H(0,-.064,.181),plate);
   bar(temple,H(0,.119,.213),.006,gold)
  }
  if(!fitted)continue;
  // Tapered, overlapping scales. Shifting the ridge gives a moving specular edge.
  const layers=detail?(fur?8:heavy?5:4):2;
  for(let j=0;j<layers;j++){
   const u=j/layers,h=1.71-u*(fur?.19:.24),x=bulk*.17+.143+(fur?.056*sin(29*j):0);
   const X=(a,y,z)=>P(s*a,y,z);
   const A=X(x-.142,h+.036,.112),B=X(x+.083,h-.026,.093);
   const R=X(x+.023,h+.051,.205);
   const tip=X(x+.16+u*.069+(feather?.14:0)+flare,
    h+(feather?.12-.31*u+.028*sin(v+u*4):fur?-.16-.085*sin(7*j):-.11),-.107+.19*u);
   const col=fur?cloth:feather&&j%2?gold:plate;
   triangle(A,R,B,col);triangle(R,tip,B,j%2?plate:cloth);
   triangle(A,tip,R,col);triangle(A,X(x+.017,h,-.19),tip,plate);
   bar(R,tip,.009,j%2?ink:gold,j%2?flicker:.37,.001);
   if(detail)bar(A,R,.008,gold,.25,.004)
  }
  if(!detail)continue;
  // Winged diadem, split crown or cowl cords. Use head space even in recoil.
  if(sun||cut==='phoenix'||cut==='spire'||cut==='ice'){
   const rays=heavy?5:assassin?2:4;
   for(let j=0;j<rays;j++){
    const u=(j+.5)/rays;
    const root=H(s*.131,.18+u*.081,.129);
    const tip=H(s*(.113+u*(ranger?.238:heavy?.169:.121)),.32+crown*(1-u*.89),.102-u*.19);
    const keel=H(s*(.115+u*.098),.317,.122-u*.119);
    triangle(root,keel,tip,gold,.81);triangle(root,H(s*.173,.231,.019),tip,plate);
    bar(keel,tip,.006,ink,flicker,.001)
   }
  }
  if(mage||assassin){
   const A=H(s*.139,.177,.156),B=P(s*.185,1.58,.217),C=P(s*.126,1.287,.248);
   triangle(A,B,P(s*.26,1.601,.093),cloth);
   triangle(A,B,C,cloth);bar(A,B,.009,gold,.32);bar(B,C,.007,gold,.28,.003);
   stone(C,.016)
  }
  // The ceremonial tabard, the split coat and the archer's leaf skirts.
  const long=mage||cut==='eclipse',rows=long?8:5;
  const length=long?.97:heavy?.68:assassin?.54:.78;
  const swing=motion.m.run;
  const panel=(u,w)=>{
   const fold=sin(5*u-v+s*.86),k=u*u;
   const x=.011+.216*w+u*(long?.054:.116)+k*(.053*fold+.082*swing);
   return P(s*x,1.101-length*u+.16*k*Math.abs(w-.39)+k*(.08*swing+.027*fold),
    .207+.101*u-.113*w*w+.045*sin(Math.PI*w)+.023*fold*u+.079*swing*s*sin(v*3)*k)
  };
  let a=panel(0,0),b=panel(0,.43),d=panel(0,1);
  for(let j=1;j<=rows;j++){
   const u=j/rows,l=(j-1)/rows,A=panel(u,0),B=panel(u,.43),D=panel(u,1);
   suitQuad(a,b,B,A,cloth,-34-c,0,l,.5,u);
   suitQuad(b,d,D,B,heavy?plate:cloth,heavy?-30:-34-c,.5,l,1,u);
   bar(a,A,.007,gold,.34);
   if(j>1){
    const crest=plus(B,chest[2],.019);
    triangle(a,crest,plus(b,chest[2],.006),j%2?plate:cloth);
    bar(a,crest,.006,gold,.31,.002);
    bar(crest,d,.005,gold,.21,.002)
   }
   if(j===rows){bar(A,B,.01,gold);bar(B,D,.01,gold)}
   a=A;b=B;d=D
  }
  if(mage){
   // Open bell sleeves run down from the forearm. Lift the trailing edge on cast.
   const arm=hands[s>0?1:0],axis=chest[0];
   const cuff=(u,w)=>plus(plus(mix3(arm.wrist,arm.elbow,.12+.78*w),axis,s*(.077+.086*u)),[0,-1,-.42],u*(.47-.17*motion.power-.23*w));
   for(let j=0;j<4;j++){
    const u=j/4,b=u+.25;
    suitQuad(cuff(u,0),cuff(u,1),cuff(b,1),cuff(b,0),cloth,-32,0,u,1,b);
    bar(cuff(u,0),cuff(b,0),.009,gold,.3)
   }
  }
  if(sun||cut==='phoenix'||cut==='dragon'||cut==='moth'){
   // Floating shards follow a curved wake behind the shoulders.
   for(let j=0;j<5;j++){
    const a=j*.49+.19*sin(v+j*.37),u=.34+.075*sin(v+a)+flare;
    const petal=(x,y)=>P(s*(.13+(u+x)*sin(a)),1.82+(u+x)*cos(a)+y,-.31-.17*sin(a));
    const A=petal(0,-.042),B=petal(.055,.067),M=petal(.037,.007);
    triangle(A,M,B,gold,.45);triangle(A,petal(-.016,.029),B,ink,flicker);
   }
  }
 }
 // Layered shoulder fans, segmented vambraces and light along the moving limbs.
 for(const {s,shoulder,wrist,elbow} of hands){
  const S=(x,y,z)=>offset3(shoulder,chest,s*x*bulk,y*bulk,z*bulk);
  const long=['dragon','ice','spire','shard'].includes(cut);
  const wing=sun||['moth','bat','scarab','web','phoenix'].includes(cut);
  const fan=fitted?Math.min(count,long||wing?5:2):1;
  for(let j=0;j<fan;j++){
   const a=(j+.5)/fan,beat=wing?.047*sin(3*v+a*2):0;
   const span=wing?.31+.17*sin(a*4):long?.36:.286;
   const tip=S(span+.05*motion.power,.25-.39*a+beat+(long?crown*.74:wing?.15:0),.02-.35*a-(wing?.23:0));
   const A=S(.029,.131,.16-.29*a),B=S(.167,.045-.14*a,.19-.24*a),C=S(.115,.128,-.097-.12*a);
   triangle(A,tip,B,j%2?plate:cloth);triangle(C,B,tip,plate);
   bar(B,tip,.014,gold,.16,.004);
   if(cut==='web'&&j)bar(A,C,.005,ink,.62);
   if(long||wing||cut==='sun')bar(A,tip,.008,ink,glow,.002);
   if(cut==='shell')bar(A,tip,.064,plate,.15,.009);
   if(cut==='bell'||cut==='grate')bar(tip,S(span,.17-.39*a,-.35*a),.019,gold,.31,.038)
  }
  if(cut==='cobra')for(let j=0;j<2;j++){
   if(s===-1&&j)continue;
   let A=S(-.08,.05,-.13);
   for(let i=1;i<=5;i++){
    const u=i/5,B=S(.1+.31*u-.27*j+.072*sin(5*u+v),.53*u-.12*j,-.16+.13*u*u);
    bar(A,B,.03+.013*u,plate);A=B
   }
   stone(A,.067,gold,.2);stone(plus(A,chest[2],.064),.02)
  }
  if(fitted){
   const at=u=>mix3(wrist,elbow,u);
   if(detail){
    const point=(u,out,side)=>plus(plus(at(u),chest[0],s*out),chest[2],side);
    for(let j of [-1,1]){
     const a=point(.08,.084,0),b=point(.54,.077,j*.086),d=point(.91,.128,0);
     triangle(a,b,d,j===1?plate:cloth);
     bar(a,b,.008,gold);bar(b,d,.009,gold,.31,.003)
    }
    stone(point(.57,.133,0),.024)
   }
   lathe(wrist,elbow,[[0,.064],[.19,.081],[.66,.105],[.81,.096]],plate,7,-30,chest[2]);
   for(const u of [.12,.63])bar(at(u),at(u+.05),.104,gold);
   bar(plus(at(.18),chest[0],s*.079),plus(at(.75),chest[0],s*.101),.009,ink,glow)
  }
 }
 if(!fitted)return;
 // Gold mouth and luminous inlay around the archer's existing quiver.
 if(c===2&&!r.far){
  const from=P(-.174,.964,-.431),to=P(.28,1.694,-.35);
  const at=u=>mix3(from,to,u);
  for(const u of [.04,.73,.97])bar(at(u),at(u+.034),u>.9?.123:.101,gold,.34);
  bar(plus(at(.12),chest[2],-.091),plus(at(.91),chest[2],-.112),.009,ink,glow);
  stone(plus(at(.7),chest[2],-.114),.032)
 }
 for(const {foot,knee} of legs){
  const axis=r.pelvis[2];
  lathe(foot,knee,[[.08,.089],[.38,.105],[.88,.119],[1.04,.117]],plate,7,-30,axis);
  stone(plus(knee,axis,.117),.032,gold,.22);
  bar(plus(foot,axis,.1),plus(knee,axis,.121),.009,ink,glow,.004)
 }
 // Raised toe, heel and articulated edge bands follow the ankle.
 if(detail)for(const {foot,knee,s=1} of legs){
  const boot=(x,y,z)=>offset3(foot,r.pelvis,x*s,y,z);
  lathe(boot(0,-.058,-.079),boot(0,-.078,.224),[[0,.069,.064],[.31,.085,.077],[.78,.1,.049],[1,.035,.019]],plate,9,-30,r.pelvis[1]);
  for(let side of [-1,1]){
   const a=boot(side*.091,-.067,.127),b=boot(0,-.043,.226),k=plus(knee,r.pelvis[2],.123);
   bar(a,b,.01,gold);bar(boot(0,.065,.104),a,.013,gold,.12,.006);
   const band=plus(plus(mix3(foot,knee,.65),r.pelvis[0],side*.1),r.pelvis[2],.061);
   bar(k,band,.011,gold);bar(band,boot(0,.082,.105),.006,ink,glow,.002)
  }
 }
 // Split, wind-driven back panels. A shorter mantle leaves equipped wings clear.
 for(const s of [-1,1]){
  const at=(u,w)=>{
   const wave=sin(3*t-4*u+s*.62+p.id);
   return P(s*((detail?.003+w*(.234+u*(assassin?.102:mage?.214:.18))+.019*u*wave*w:.015+.217*w+u*(assassin?.16:.122)+.038*u*wave)),1.55-u*(.49+hem*(c===1?.67:.92))+.12*w*w*u+.11*motion.m.run*u,-.251-.18*u-.11*u*u-.07*u*wave-.36*motion.m.run*u+.04*w*w)
  };
  const rows=detail?9:4;
  for(let i=0;i<rows;i++){
   const a=i/rows,b=(i+1)/rows;
   if(detail){
    const ridge=u=>plus(at(u,.54),chest[2],-.063-.017*sin(u*11-v));
    suitQuad(at(a,0),ridge(a),ridge(b),at(b,0),cloth,-34-c,0,a,.54,b);
    suitQuad(ridge(a),at(a,1),at(b,1),ridge(b),cloth,-34-c,.54,a,1,b);
    const stitch=u=>plus(at(u,.54+.22*sin(u*(count+2)+c)),chest[2],-.079);
    const spine=u=>plus(ridge(u),chest[2],-.009);
    bar(spine(a),spine(b),.006,gold,.27);
    if(i%2===0){
     const point=plus(spine(b),chest[2],-.024);
     triangle(at(a,.05),point,spine(a),plate);
     bar(at(a,.05),point,.008,gold,.25,.002);
     bar(at(a,.98),point,.008,gold,.25,.002)
    }
    bar(stitch(a),stitch(b),.007,gold,.27);
    if(i%3===1)stone(stitch(a),.022)
   }else quad(at(a,0),at(a,1),at(b,1),at(b,0),cloth,-.23);
   bar(at(a,1),at(b,1),.009,gold);
   bar(at(a,.13),at(b,.13),.005,ink,.38+g*.14);
   if(i===rows-1)bar(at(b,0),at(b,1),.012,gold)
  }
  for(const z of [-1,1])for(let j=0;j<3;j++){
   bar(P(s*.226,1.56-j*.087,.148*z),P(0,1.42-j*.08,.269*z),.013,gold,.25);
   if(j===0)bar(P(s*.194,1.552,.192*z),P(0,1.445,.276*z),.006,ink,glow)
  }
 }
 for(const side of [-1,1]){
  const z=side*.29;
  ringlet(P,0,1.45,z,.092,4,gold,.06*sin(v));
  stone(P(0,1.45,z),.049);if(detail)halo(P(0,1.45,z),.148,ink,.24)
 }
 if(reduced)return;
 // A matched pair lights its own constellation across the back as the wearer attacks.
 if(detail&&p.huntSkin.startsWith(e.pair)){
  const cycle=t*(.86+.11*g),r=.125+.047*pulse+.077*motion.power;
  const point=i=>P(r*cos(cycle+i*TAU/4),1.45+r*sin(cycle+i*TAU/4),-.417);
  for(let i=0;i<4;i++){
   bar(point(i),point(i+1),.004,ink,glow);
   stone(point(i),.012+g*.0012,i%2?gold:ink)
  }
  halo(P(0,1.45,-.428),.108+.036*pulse,ink,.35)
 }
 if(cut==='phoenix'&&detail){
  for(const s of [-1,1])for(let i=0;i<6;i++){
   const u=i/6,beat=.099*sin(v*2+.6*i),x=.32+.32*u;
   const tip=P(s*(x+.24+beat),1.69+.47*u+beat,-.36);
   triangle(P(s*.2,1.46+.2*u,-.22),P(s*x,1.53+.25*u,-.33),tip,i%2?ink:gold);
   bar(P(s*x,1.53+.25*u,-.33),tip,.012,ink,glow,0)
  }
 }
 if(!g)return;
 for(let i=0;i<(detail?g*2+2:g);i++){
  const a=i*2.399+v*.66,u=(t*.78+i*.371)%1;
  const A=P(.46*cos(a),1.41+u*.39,.315*sin(a));
  if(g>=3)bar(A,plus(A,[.034*sin(a),1,.027],.12*(1-u)),.022*(1-u),ink,glow,0);
  stone(A,.012*(1-u),i%3?ink:white)
 }
 if(g>=4&&sin(v*3)>.22)for(const s of [-1,1]){
  let q=P(0,1.46,-.304);
  for(let i=1;i<=7;i++){
   const u=i/7,a=P(s*.56*u,1.45+.34*u+.046*sin(i*34+v*11),-.3+.14*u);
   bar(q,a,.005,white,1.7);q=a
  }
 }
 if(g===5)for(let i=0;i<5;i++){
  const a=v*.61+i*TAU/5;
  stone(P(.57*cos(a),1.86+.13*sin(a*2+v),.39*sin(a)),.023)
 }
}
