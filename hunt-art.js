const huntAlloys={W01:'#61514a',W02:'#387655',W06:'#6c1b2a',W09:'#4459ae',W10:'#61271e',A02:'#326242',A05:'#775195',A06:'#751d34',A09:'#7b1d4e',A10:'#ab5917',R02:'#376042',R05:'#684480',R06:'#72182e',R09:'#187863',R10:'#ad3816'};
// Weapon coordinates follow the animated grip. X along the blade, Y across, Z through it.
const huntColors=['','#ff753d','#70efa6','#83dfff','#ff5422','#ce95ff','#ff335e','#ffdb79'];
const huntSpecial={W08:'#ff9555',W09:'#78aaff',W10:'#ff6026',A08:'#f5a057',A09:'#ff64bc',A10:'#ffbf42',R08:'#ffdea2',R09:'#61ffe2',R10:'#ffaf35',M08:'#e897ff',M09:'#51ffe5',M10:'#acff48',N01:'#cb8bff'};
function huntTint(e){return huntSpecial[e.pair||e.code]||huntColors[e.n]||'#ffe5a4'}
function huntWeapon(e,T,near,power=0){
 const {n,c,grade:g,weight:q,code}=e,ink=huntTint(e),gold=n===3||n===5||code==='W09'?'#bcd5ec':'#dcad5f';
 const metal=huntAlloys[code]||(n===7?'#eee8cd':n===3?'#568cc0':'#424559'),dark='#181725',lit='#fff3d2';
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const v=(reduced?0:time)*(1.5+q),pulse=.5+.5*Math.sin(v*2),glow=.7+q*1.15+power*.35+pulse*.18;
 const bar=(a,b,r,col,h=0,end=r)=>rod(a,b,r,end,col,col===gold&&h>0?.61+.63*h:h,r>.019?(near?6:4):3,r>.019);
 const gem=(x,y,z,r,col=ink,h=glow)=>{
  const a=T(x-r*1.5,y,z),b=T(x+r*1.5,y,z),m=T(x,y,z);
  bar(a,m,.001,col,h,r);bar(m,b,r,col,h,.001)
 };
 const disc=(x,y,r,col,spin=0,tilt=0,count=near?18:9)=>{
  const point=i=>{const a=spin+TAU*i/count;return T(x+r*Math.cos(a),y+r*Math.sin(a)*Math.cos(tilt),r*Math.sin(a)*Math.sin(tilt))};
  let a=point(0);for(let j=1;j<=count;j++){let b=point(j);bar(a,b,.009,col,col===ink?glow:.35);a=b}
 };
 // A sculpted ridge with two bevels per face and a thin incandescent edge.
 function blade(path,depth,col=metal){
  for(let j=1;j<path.length;j++){
   const [x,y,w]=path[j-1],[u,b,d]=path[j];
   for(const side of [-1,1]){
    const a=T(x,y+side*w),z=T(u,b+side*d);
    const wave=sin(v*2.4-TAU*j/(path.length-1));
    for(const face of [-1,1]){
     const back=T(x,y,face*depth),ridge=T(u,b,face*depth);
     const finish=side*face===1?col:n===7?lit:n===3?'#aacde7':gold;
     if(near)suitQuad(a,back,ridge,z,finish,-33,0,(j-1)/(path.length-1),1,j/(path.length-1));
     else quad(a,back,ridge,z,finish,.08);
     if(near&&path.length>=8){
      // Leaf veins and illuminated runes lie on the two moving bevels.
      const pt=(t,k)=>T(x+(u-x)*t,y+(b-y)*t+side*(w+(d-w)*t)*k,face*(depth*(1-k)+.003));
      triangle(pt(.06,.14),pt(.79,.64),pt(.38,.18),wave>.35?lit:ink,.57+.45*wave+power*.48);
      if(j%2===0)triangle(pt(.82,.65),pt(.4,.49),pt(.48,.81),gold,.46)
     }
    }
    if(near||side===1)bar(a,z,.004+q*.002,ink,glow*(.79+.21*wave))
   }
  }
 }
 const dagger=c===1,L=dagger?.63:1.36;
 let heart=.98,offset=0,scale=1;
 if(c<=1){
  const long=c===0&&[3,4,5,8,9].includes(n);
  bar(T(long?-.33:-.145),T(long?1.18:.16),.032,dark);
  for(let i=0;i<(near?5:2);i++)bar(T(-.115+i*.05),T(-.1+i*.05),.036,gold);
  if(long){
   for(let j=0;j<5;j++)bar(T(.24+j*.16),T(.34+j*.16),.035,metal);
   if(n===4||n===9){
    // Split forge wheel / asymmetric lancet axe.
    for(const h of [-1,1]){
     const reach=n===9&&h<0?.16:.35;
     blade([[.76,h*reach,.002],[.93,h*reach*.68,.105],[1.11,h*reach*.6,.13],[1.31,h*reach,.001]],.055,n===9?'#506ead':metal);
     if(n===9)disc(1.04,h*reach*.54,.08,ink);
    }
    if(n===9)blade([[1.12,0,.04],[1.32,0,.071],[1.57,0,0]],.025);
    disc(1.03,0,.144,gold,v);gem(1.03,0,.055,.059);
    for(let i=0;i<6;i++){
     let a=v+i*TAU/6;bar(T(1.03,0,.072),T(1.03+.135*cos(a),.135*sin(a),.072),.009,ink,glow)
    }
   }else if(n===5){
    blade([[.84,0,.03],[1.18,0,.085],[1.28,.18,.074],[1.2,.37,.047],[1.06,.55,0]],.031);
    disc(1.15,.06,.099,gold);gem(1.15,.06,0,.04);
    if(near)for(let j=0;j<8;j++){
     const tail=i=>T(1.12-i*.083,-.09-.019*i+.04*sin(i*.79-v*3),.03*sin(i*.62+v));
     bar(tail(j),tail(j+1),.023-j*.002,ink,.55)
    }
   }else{
    const bell=n===3;
    for(const h of [-1,1]){
     const b=h*(bell?.29:.32);
     bar(T(1.04,h*.025),T(1.04,b),.13,metal,0,bell?(h<0?.224:.1):.155);
     bar(T(1.04,b*.82),T(1.04,b),.163,gold,.3,bell&&h<0?.24:.168);
     for(let i=-2;i<=2;i++)bar(T(1.04+i*.068,b,.07),T(1.04+i*.069,b+(bell?.093:.012)*h,0),.031,ink,glow,.002)
    }
    disc(1.04,0,.106,ink,v);gem(1.04,0,.125,.057)
   }
  }else{
   const w=dagger?.072:.119,bend=[0,0,.23,0,-.09,.16,-.052,dagger?.21:0,.26,0,-.136][n]*(dagger?1:.6);
   const path=[];
   for(let i=0;i<=10;i++){
    let u=i/10,shape=n===10?sin(u*15)*.032:0;
    let width=n===1?(i===9?.92:.74):n===4?1.15:n===9?.54:n===3?.75:.86;
    if(n===6||n===10||n===2)width+=i%2?.24:-.16;
    if(n===5)width=.42+.72*sin(u*Math.PI);
    path.push([.116+(L-.116)*u,bend*u*u+shape,w*(i===10?0:width*(i===9&&n!==1?.61:1))])
   }
   blade(path,dagger?.019:.032,n===7?lit:metal);
   for(const h of [-1,1]){
    const tip=dagger?.104:.218;
    bar(T(.105),T(.12,h*tip),.041,gold,.12,.018);
    bar(T(.12,h*tip),T(.12+(n%2?.088:-.085),h*tip*1.12),.023,gold,0,0);
    if(near&&[2,5,6,7,9,10].includes(n))for(let j=0;j<3;j++)
     bar(T(.12,h*tip*j*.31),T(.26+j*.02,h*tip*(.4+j*.32)),.032,ink,glow*.7,.001)
   }
   if(n===7||n===8)disc(n===8?-.165:.11,0,dagger?.069:.12,gold);
   gem(.124,0,.037,dagger?.03:.057,n===7?dark:ink,n===7?0:glow);
   heart=L*.72;scale=dagger?.5:1;offset=bend*.52
  }
 }else if(c===2){
  bar(T(-.14),T(.14),.035,dark);
  for(const h of [-1,1]){
   const a=n===7?.21:n===4?.09:.147;
   const bend=t=>a*sin(Math.PI*t*1.64)*(1-t)-.23*t*t;
   let path=[];
   for(let i=0;i<=8;i++){
    const t=i/8,y=bend(t)+(n===4&&i%2?.043:0);
    path.push([.92*h*t,y,.018+.032*sin(t*Math.PI)+(n===8?.018:0)]);
    if(i>1&&i<7&&(i%2===0||n===7||n===10)){
     let length=[0,.06,.12,.165,.1,.125,.19,.25,.08,.16,.21][n];
     const tip=T(.92*h*t+h*length,y+length*(1.2-t),.037*h);
     bar(T(.92*h*t,y),tip,.033,n===8?lit:gold,.32,.001);
     if(n===3||n===5||n===9)gem(.92*h*t,y+.07,0,.022)
    }
   }
   blade(path,.026);if(n===5||n===7)disc(.23*h,.08,.055,ink)
  }
  if(n===7)disc(0,.075,.11,gold);
  gem(0,.066,0,.049);heart=.48;offset=.037
 }else{
  bar(T(-.96),T(.84),.021,metal,0,.033);
  for(let i=0;i<5;i++)bar(T(.35+i*.1),T(.387+i*.1),.039,gold);
  gem(-.946,0,0,.045);
  const radius=[0,.125,.137,.15,.176,.17,.176,.216,.178,.195,.19][n];
  heart=.99;
  if([1,5,7,8,9].includes(n))disc(heart,0,radius,gold,n===5?.5:0,0,n===5?6:14);
  if(n===7||n===8){
   disc(.99,0,radius*.87,ink,v,sin(v)*1.3);
   disc(.99,0,radius*1.13,gold,-v,cos(v)*1.24);
   for(let i=0;i<8;i++){
    let a=i*TAU/8+v*.24;
    bar(T(.99+radius*cos(a),radius*sin(a)),T(.99+radius*1.52*cos(a),radius*1.52*sin(a)),.021,gold,.5,0)
   }
  }else if(n===10){
   for(let j=-1;j<=1;j++){
    let last=T(.71);
    for(let i=1;i<=6;i++){
     let t=i/6,a=T(.71+t*(j?.343:.504),j*(.178*t+.049*sin(TAU*t)),.034*sin(t*6+v));
     bar(last,a,.031,gold);last=a
    }
    gem(j?1.06:1.213,j*.178,0,.047)
   }
  }else{
   for(const h of [-1,1]){
    bar(T(.72),T(.9,h*radius),.033,gold);
    if(n!==3)bar(T(.9,h*radius),T(1.13,h*radius*.77),.034,n===4?dark:gold,.12,.017);
    if(n===1||n===2)bar(T(1.13,h*radius*.77),T(1.21),.021,gold);
    if(n===6||n===9)for(let i=0;i<5;i++)blade([[.83,h*.06,.04],[.86+i*.043,h*.18,.034],[.81+i*.092,h*(.27+.07*sin(i*.84)),0]],.018)
   }
   if(n===3)for(let i=-2;i<=2;i++)gem(1.23-.033*i*i+.015*sin(v+i),.108*i,0,.041)
  }
  if(n!==10)gem(.99+.018*sin(v),0,0,n===7?.084:.065,n===7?dark:ink,n===7?0:glow)
 }
 // Silhouette details also remain visible on first-floor and wilderness drops.
 if(near){
  if(c===2){
   // Recurved vanes flare away from the string, with a split shaft.
   for(const side of [-1,1])for(let j=0;j<6;j++){
    const u=.17+j*.089,reach=n===7||n===10?.34:.18;
    const y=(n===7?.21:n===4?.09:.147)*sin(Math.PI*u*1.64)*(1-u)-.23*u*u;
    const root=T(.92*u*side,y,0),a=T(side*(.92*u+.128),y+.065,.045);
    const tip=T(side*(.92*u+reach),y+.154+.042*sin(v+u*4)+power*.054,.027);
    triangle(root,a,tip,j%2?gold:metal,.24);
    triangle(root,T(side*(.92*u+.085),y+.09,-.027),tip,n===7?lit:gold,.31);
    bar(a,tip,.006,ink,glow,0)
   }
  }
  if(c===3){
   // Braided spine around the shaft, anchored below the focus.
   for(let side of [-1,1]){
    const wrap=i=>T(-.89+i*.101,.035*side*cos(i*.91),.035*side*sin(i*.91));
    for(let i=0;i<16;i++)bar(wrap(i),wrap(i+1),.006,i%4?gold:ink,i%4?.29:glow)
   }
   if(n===7||n===8||n===5)for(let j=0;j<12;j++){
    const a=j*TAU/12+.15*sin(v),R=n===7?.218:.169;
    const ray=(d,b)=>T(.99+d*cos(a+b),d*sin(a+b),.032);
    const tip=ray(R*(j%3===0?1.68:1.22)+power*.067,0);
    triangle(ray(R,-.084),ray(R*.92,.03),tip,gold,.62);
    triangle(ray(R,.094),ray(R*.92,.03),tip,ink,glow)
   }
  }
  if(c<2){
   const radius=dagger?.056:.089,hub=c===0&&[3,4,5,8,9].includes(n)?1.04:.115;
   for(const side of [-1,1]){
    const base=dagger?.035:hub>1?.158:.061;
    for(let j=0;j<10;j++){
     const a=TAU*j/10+v*.17,at=(w,d,z)=>T(hub+radius*w*cos(a+d),radius*w*sin(a+d),side*(base+z));
     triangle(at(.42,-.24,0),at(.71,0,.014),at(1.34,.09,0),gold,.34);
     triangle(at(.42,.24,0),at(.71,0,.014),at(1.34,.09,0),ink,glow)
    }
   }
  }
  if(c===0&&n===2)blade([[.88,.08,.044],[1.08,.23,.076],[1.32,.31,.04],[1.44,.246,0]],.028,'#529675');
  if(c===1&&[2,7,8,10].includes(n)){
   const s=n===10?-1:1;
   blade([[.33,.02*s,.034],[.46,.134*s,.042],[.58,.14*s,.024],[.62,.088*s,0]],.018,n===7?lit:gold)
  }
  if((c===0||c===1)&&n===7){
   const h=c===0?.126:.068;
   for(let j=0;j<12;j++){
    const a=TAU*j/12+.13*sin(v);
    bar(T(.11+h*cos(a),h*sin(a),.04),T(.11+1.58*h*cos(a),1.58*h*sin(a),.04),h*.097,gold,.58,0)
   }
  }
  if(c===2){
   for(let side of [-1,1])for(let j=0;j<3;j++){
    const a=side*(.17+j*.094),w=.05+.012*sin(v+j);
    const root=T(a,.126,.01),tip=T(a+side*(n===10?.28:.14),.21+w,.01);
    triangle(root,tip,T(a+.09*side,.15,.038),j%2?gold:metal);
    bar(root,tip,.008,ink,glow,0)
   }
  }
  if(c===3&&[1,2,4,5,6,9].includes(n)){
   const N=n===1?6:n===2?3:n===9?12:5;
   for(let j=0;j<N;j++){
    const a=j*TAU/N+v*.18,r=n===9?.19:.12;
    const start=T(.99,r*cos(a),r*sin(a));
    if(n===9){
     const b=j*TAU/N;
     bar(T(.99+.16*cos(b),.16*sin(b),.024),T(.99+.225*cos(b),.225*sin(b),.024),.017,gold,.61,0)
    }else{
     bar(T(.803),start,.016,gold,.23,.009);
     bar(start,T(1.18,.06*cos(a+.43),.06*sin(a+.43)),.011,n===4?ink:gold,.53,.003)
    }
   }
  }
 }
 if(!near)return;
 const core=T(heart,offset,.07*scale);
 halo(core,(.09+q*.21)*scale,ink,.14+q*.32);
 if(!g||reduced)return;
 for(let i=0;i<g+1;i++){
  const f=(time*(.78+q*.32)+i*.381)%1,a=i*2.4+v;
  const x=heart+scale*.19*sin(a),y=offset+.087*scale*cos(a),z=.07*scale*sin(a);
  const b=T(x,y,z),tip=plus(b,[.025*sin(a+f*4),1,0],scale*f*(.11+q*.14));
  if(g>=3)rod(b,tip,.025*scale*(1-f),.001,ink,1.24,3);
  gem(x+.04*f,y+.11*f,z,.011*scale*(1.1-f),lit,glow)
 }
 if(g>=4){
  let last=core;
  for(let i=1;i<=8;i++){
   let t=i/8,a=v*4+2*t;
   let next=T(heart+scale*(t-.5)*.65,offset+.12*scale*cos(a)+.036*sin(23*i+17*v),.12*scale*sin(a));
   bar(last,next,.006,lit,1.7);last=next
  }
 }
 if(g===5)for(let i=0;i<3;i++)gem(heart+.21*cos(v+i*2.094),offset+.14*sin(v+i*2.094),.12*cos(i*2.094-v),.026)
}
function huntMantle(p,r,detail,livePose=false){
 const P=r.P,code=p.huntSkin,shade='#b98bff';
 if(code.includes('N01')&&(livePose||typeof wingsVisible==='undefined'||wingsVisible)){
  for(const h of [-1,1])for(let i=0;i<7;i++){
   const t=i/6,bend=(.04+.025*i)*sin(time*2.4+i*.21);
   const a=P(.08*h,1.48,-.24),b=P(h*(.55-t*.24),1.68-.53*t,-.4);
   const tip=P(h*(1.08-.68*t),1.92-1.55*t+bend,-.58-.12*t);
   triangle(a,b,tip,'#342054');triangle(a,P(h*(.59-.29*t),1.47-.5*t,-.44),tip,'#1c1536');
   rod(b,tip,.018,.002,shade,1.15,3)
  }
  if(detail){
   const at=i=>P(.161*sin(i*TAU/22),1.591+.161*cos(i*TAU/22),-.482);
   for(let j=0;j<22;j++){
    rod(at(j),at(j+1),.013,.009,j%2?shade:'#c6a87a',1.21,4);
    if(j%2===0)rod(at(j),P(.23*sin(j*TAU/22),1.591+.23*cos(j*TAU/22),-.45),.013,.001,shade,1.15,4)
   }
   rod(P(0,1.591,-.405),P(0,1.591,-.479),.13,.148,'#130f24',0,16);
   halo(P(0,1.591,-.48),.25,shade,.24)
  }
 }
 const pin=code.match(/P0[1-5]/);
 if(pin){
  const e=HuntItems.byCode.get(pin[0]);
  huntInsignia(e,(x,y,z)=>P(-.148+.081*x,1.451+.081*y,.259+.081*z+.039*x),detail)
 }
}
// Shared geometry for the dropped medallions and the five wearable clasps.
// Local XY is the face of the pin. Z is the relief above the metal backing.
function huntInsignia(e,T,detail){
 const n=e.n,seal=e.slot===-1;
 const hue=seal?huntColors[n]:['','#ff8b44','#95ddff','#73eea2','#cc7dff','#ffd766'][n];
 const gilt=n===2||n===4?'#cbd9ea':'#edbb70',rim='#75482c';
 const t=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches?0:time;
 const glow=1+.32*sin(t*3+n),count=detail?16:8;
 const wire=(a,b,w=.05,col=gilt,g=.18,end=w)=>rod(a,b,w,end,col,g,detail?5:3);
 const polar=(a,r,z=.16)=>T(r*cos(a),r*sin(a),z);
 // Radius is in local units, independent of the world-space size of the wearer.
 const d=T(1,0,0),o=T(0,0,0),k=Math.hypot(...d.map((v,j)=>v-o[j]));
 const line=(a,b,w=.05,col=gilt,g=.18,end=w)=>{
  wire(a,b,w*k,col,g,end*k)
 };
 for(let i=0;i<count;i++){
  const a=i*TAU/count,b=(i+1)*TAU/count;
  triangle(T(0,0,.09),polar(a,1,0),polar(b,1,0),'#211927');
  line(polar(a,1,0),polar(b,1,0),.077,i%2?gilt:rim);
  if(detail)line(polar(a,.84),polar(b,.84),.021,hue,.76)
 }
 if(seal){
  const rays=[0,4,5,6,4,8,3,12][n];
  for(let i=0;i<rays;i++){
   const a=i*TAU/rays+t*.3;
   const mid=polar(a+.23,.48,.29),tip=polar(a,.77);
   triangle(T(0,0,.22),mid,tip,i%2?gilt:hue,.62);
   line(mid,tip,.057,hue,glow,0)
  }
 }else if(n===1){
  line(T(-.68,0,.25),T(.68,0,.25),.085);
  for(let s of [-1,1])for(let i=0;i<3;i++)line(T(0,.08*s,.28),T((i-1)*.29,s*(.78-.2*Math.abs(i-1)),.29),.16,hue,glow,0)
 }else if(n===2){
  for(let i=-1;i<=1;i++){
   const tip=T(.54*i,.85-.26*Math.abs(i),.3);
   line(T(i*.17,-.6,.24),tip,.049);
   line(T(.37*i,.43-.2*Math.abs(i),.31),tip,.136,hue,glow,0)
  }
 }else if(n===3){
  for(let s of [-1,1]){
   line(T(0,-.71,.24),T(.61*s,.36,.24),.071);
   triangle(T(0,-.34,.28),T(.68*s,.49,.26),T(.17*s,.27,.41),hue,glow)
  }
 }else if(n===4){
  for(let s of [-1,1]){
   line(T(-s*.55,-.55,.28),T(s*.63,.63,.28),.09,hue,glow,.018);
   line(T(-s*.53,-.08,.32),T(-s*.08,-.53,.32),.06)
  }
 }else{
  for(let s of [-1,1])for(let i=0;i<4;i++){
   const a=T(0,-i*.11,.3),b=T(s*(.36+i*.11),.84-.21*i,.29);
   triangle(a,b,T(.25*s,.16,.38),i%2?gilt:hue,.58);line(a,b,.06,gilt,.48,.01)
  }
 }
 line(T(0,0,.26),T(0,0,.55),.234,hue,glow,0)
}

// Live inlays ride the grip transform, outside the cached forge mesh.
function forgePulse(c,tier,T,power,side){
 const [,ink,,metal]=houses[tier];
 const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const phase=still?0:time*(1.3+tier*.09)+side*.4;
 const u=phase%1<0?phase%1+1:phase%1;
 const glow=.83+tier*.061+.28*sin(phase*4)+power*.51;
 const bolt=(a,b,w=.005,col=ink)=>rod(a,b,w,w*.54,col,glow,4);
 if(c===3||c===0&&tier>=6&&tier<=9){
  const h=c===3?1.11:1.1,R=(c===3?.114:.091)+.005*tier+.038*power;
  const point=a=>T(h+R*cos(a),R*sin(a),.056*sin(phase+a));
  for(let i=0;i<(tier>=5?3:1);i++){
   const a=i*TAU/3+phase;
   for(let j=0;j<5;j++)bolt(point(a+.18*j),point(a+.18*(j+1)),.007,j?ink:metal);
   rod(point(a+.9),point(a+.99),.021,0,ink,glow,5)
  }
  halo(T(h,0,.03),R*1.54,ink,.17+.15*power)
 }else if(c===2){
  for(let h of [-1,1]){
   const pt=a=>T(h*(.09+.28*a),.065+.028*sin(a*TAU+phase),.043);
   for(let j=0;j<6;j++)bolt(pt(j/6),pt((j+1)/6),.006);
   halo(pt(u),.073,ink,.14+power*.28)
  }
 }else{
  const short=c===1,L=short?(side<0?.53:.59):1.27;
  for(const h of [-1,1]){
   const at=v=>T(L*(.19+.7*v),.013*sin(v*8+phase),h*(short?.022:.032));
   for(let j=0;j<5;j++){
    const t=u-j*.037;if(t>.037)bolt(at(t),at(t-.037),.01-.0015*j)
   }
   if(tier>5)halo(at(u),.077,ink,.23+power*.2)
  }
 }
}
