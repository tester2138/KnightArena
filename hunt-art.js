// Weapon coordinates follow the animated grip. X along the blade, Y across, Z through it.
const huntColors=['','#ff753d','#70efa6','#83dfff','#ff5422','#ce95ff','#ff335e','#ffdb79'];
const huntSpecial={W08:'#ff9555',W09:'#78aaff',W10:'#ff6026',A08:'#f5a057',A09:'#ff64bc',A10:'#ffbf42',R08:'#ffdea2',R09:'#61ffe2',R10:'#ffaf35',M08:'#e897ff',M09:'#51ffe5',M10:'#acff48',N01:'#cb8bff'};
function huntTint(e){return huntSpecial[e.pair||e.code]||huntColors[e.n]||'#ffe5a4'}
function huntWeapon(e,T,near,power=0){
 const {n,c,grade:g,weight:q,code}=e,ink=huntTint(e),gold=n===3||n===5||code==='W09'?'#bcd5ec':'#dcad5f';
 const metal=n===7?'#eee8cd':n===3?'#568cc0':'#424559',dark='#181725',lit='#fff3d2';
 const v=time*(1.5+q),pulse=.5+.5*Math.sin(v*2),glow=.7+q*1.15+power*.35+pulse*.18;
 const bar=(a,b,r,col,h=0,end=r)=>rod(a,b,r,end,col,h,near?6:4);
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
    for(const face of [-1,1])quad(a,z,T(u,b,face*depth),T(x,y,face*depth),side*face===1?col:gold,.08);
    if(near||side===1)bar(a,z,.005+q*.003,ink,glow)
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
   const w=dagger?.072:.119,bend=[0,0,.23,0,-.09,.16,-.052,.24,.26,0,-.136][n]*(dagger?1:.6);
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
 if(!near)return;
 const core=T(heart,offset,.07*scale);
 halo(core,(.09+q*.21)*scale,ink,.14+q*.32);
 if(!g||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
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
function huntMantle(p,r,detail){
 const P=r.P,code=p.huntSkin,shade='#b98bff';
 if(code.includes('N01')&&(typeof wingsVisible==='undefined'||wingsVisible)){
  for(const h of [-1,1])for(let i=0;i<7;i++){
   const t=i/6,bend=(.04+.025*i)*sin(time*2.4+i*.21);
   const a=P(.08*h,1.48,-.24),b=P(h*(.55-t*.24),1.68-.53*t,-.4);
   const tip=P(h*(1.08-.68*t),1.92-1.55*t+bend,-.58-.12*t);
   triangle(a,b,tip,'#342054');triangle(a,P(h*(.59-.29*t),1.47-.5*t,-.44),tip,'#1c1536');
   rod(b,tip,.018,.002,shade,1.15,3)
  }
  if(detail)halo(P(0,1.46,-.31),.31,shade,.24)
 }
 const pin=code.match(/P0[1-5]/);
 if(pin){
  const e=HuntItems.byCode.get(pin[0]),a=P(-.16,1.46,.17);
  rod(a,P(-.16,1.46,.245),.066,.05,'#d39e50',.23,8);
  rod(P(-.16,1.46,.24),P(-.16,1.46,.267),.036,.008,['','#ff8b44','#95ddff','#73eea2','#cc7dff','#ffd766'][e.n],1.6,6)
 }
}
