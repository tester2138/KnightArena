// Gündoğumu district. The buildings and their sun map are uploaded once.
let drawTown,townShadow;
const inTown=()=>typeof w!=='undefined'&&w?.mode==='city';
const showTown=()=>inTown()&&!forgeOpen();
function prepareTown(){
 if(drawTown)return;
 const buffer=gl.createBuffer(),lime='#d0bfa1',rock='#87858a',base='#4c5161',oak='#593527',brass='#d6a051',slate='#284362',glass='#ffc476';
 const post=(x,z,y,h,r,s,c,m=-2,n=12)=>rod([x,y,z],[x,y+h,z],r,s,c,m,n);
 const bar=(a,b,d,c=oak,m=-3)=>rod(a,b,d,d,c,m,5);
 function tower(x,z,h,r,roof=slate){
  post(x,z,0,h,r,r*.92,rock);
  for(const [y,k,b,c] of [[0,1.09,1,base],[1,1.08,.22,lime],[h*.51,1,.28,lime],[h-1,1.05,.76,base],[h-.24,1.12,.46,lime]])
   post(x,z,y,b,r*k,r*k,c);
  for(let j=0;j<12;j++){
   const a=j*TAU/12,X=sin(a),Z=cos(a);
   if(!roof)block(x+X*r,h,z+Z*r,.29,.9,.29,lime);
   for(const y of [h*.27,h*.67]){
    const P=(u,v)=>[x+X*r*.97+Z*u,y+v,z+Z*r*.97-X*u];
    quad(P(-.17,0),P(.17,0),P(.17,1.3),P(-.17,1.3),j%3?base:glass,j%3?-.3:1.25)
   }
  }
  if(!roof)return;
  const H=h+r*2.7;
  post(x,z,h+.22,r*2.7,r*1.16,.04,roof,-3.2);
  for(let j=0;j<4;j++)post(x,z,h+.23+j*.56*r,.13,r*(1.19-.23*j),r*(1.15-.23*j),brass,-.1);
  post(x,z,H,1.83,.08,.05,brass,1,6);
  triangle([x,H+1.73,z],[x+1.9,H+1.38,z+.3],[x,H+.95,z],'#a02f37',-.2)
 }
 function gate({x,z,color,cloth,mode}){
  const spire=mode==='tower',duel=mode==='duel',war=mode==='siege',h=spire?5.7:duel?4.8:war?4.6:3.7;
  const P=(u,v,d=0)=>[x+u,v,z+d];
  const arc=(i,r,d)=>{
   const a=Math.PI*i/32;
   return P(r*cos(a),h+r*sin(a)*(duel?1.45:war?.52:1),d)
  };
  const stone=spire?'#665581':duel?'#d9e6e1':war?'#535569':'#c99860';
  // Recessed entrance with a luminous vault and two carved archivolts.
  quad(P(-2.8,0),P(2.8,0),P(2.8,h),P(-2.8,h),color,-4);
  for(let i=0;i<32;i++){
   triangle(P(0,h),arc(i,2.85,0),arc(i+1,2.85,0),color,-4);
   quad(arc(i,2.72,.02),arc(i+1,2.72,.02),arc(i+1,2.72,.86),arc(i,2.72,.86),base,-2);
   for(const [r,s,d,c,m] of [[2.68,2.78,.9,color,1.17],[2.79,3.47,.76,stone,-2],[3.48,3.6,.85,brass,1],[2.22,2.27,.04,color,1.3]]){
    const depth=d+(m===-2&&i%2?.06:0);
    quad(arc(i,r,depth),arc(i+1,r,depth),arc(i+1,s,depth),arc(i,s,depth),c,m)
   }
  }
  for(const s of [-1,1]){
   const u=x+s*4.35;
   if(war){
    block(u,0,z-1.5,1.6,9,2.7,stone);
    for(let j=-1;j<=1;j++)block(u+j*1.22,9,z-1.5,.35,1,2.65,lime);
    for(const y of [1,6.8,8.6])block(u,y,z-1.5,1.72,.32,2.86,rock)
   }else tower(u,z-1,spire?11:duel?10:7,1.55,spire?'#392452':duel?slate:null);
   block(x+3.07*s,0,z+.4,.36,h,.43,stone);
   for(const [r,d] of [[2.71,.91],[2.24,.04]])bar(P(r*s,0,d),P(r*s,h,d),.062,color,1.14);
   const face=war?1.48:.92;
   block(u,2.9,z+face,.69,3.85,.05,cloth,-3);
   triangle(P(4.35*s-.7,2.94,face+.06),P(4.35*s+.7,2.94,face+.06),P(4.35*s,2.08,face+.06),cloth,-3);
   for(const dir of [-1,1])for(const end of [-1,1])
    bar(P(4.35*s+dir*.43,4.83,face+.12),P(4.35*s,4.83+end*1.14,face+.12),.055,color,1.4);
   post(u,z+1.8,0,1.65,.37,.19,base);
   post(u,z+1.8,1.65,.38,.21,.52,brass,-.2);
   post(u,z+1.8,2.03,.72,.33,.01,color,2)
  }
  if(war){
   for(let i=-4;i<=4;i++)post(x+i*.51,z+.45,6.05, -1.28+.026*i*i,.095,0,'#201829',-.2,6);
   block(x,6.4,z,3.3,1.35,.52,stone);
   for(let i=-3;i<=3;i++)block(x+i*.9,7.75,z,.26,.67,.55,lime);
   for(const s of [-1,1])block(x+s*.74,2.4,z+.22,.22,1.55,.1,color,1.6);
   block(x,2.43,z+.22,.68,.83,.1,color,1.6);
   block(x,3,z+.22,.24,1.25,.1,color,1.6)
  }else if(duel){
   for(const s of [-1,1]){
    bar(P(-s,2.3,.24),P(s*1.26,4.71,.24),.105,color,1.7);
    bar(P(-s*1.17,3.34,.26),P(-s*.11,2.31,.26),.096,brass,1.4)
   }
  }else{
   for(let j=0;j<16;j++){
    const q=(k,r)=>P(r*sin(k*TAU/16),3.55+r*cos(k*TAU/16),.35);
    bar(q(j,.8),q(j+1,.8),.06,color,1.65);
    triangle(q(j-.42,.98),q(j+.42,.98),q(j,j%2?1.33:1.77),color,1.6)
   }
  }
  if(spire){
   tower(x,z-2,14,2.46,'#382349');
   for(let i=0;i<7;i++){
    const y=8.53+.74*i;
    post(x,z-2,y,.16,2.63,2.48,i%2?brass:color,1.26,12);
    const point=(side,v)=>P(side,3.5+i*.45+v,.32);
    for(const s of [-1,1])bar(point(0,.46),point(s*.67,0),.064,brass,1.6)
   }
   for(let i=0;i<5;i++){
    const r=1.1+i*.14;
    for(const s of [-1,1])bar(P(r*s,.05,2+i*1.4),P(0,.05,1+i*1.4),.044,color,1)
   }
  }else if(!war&&!duel){
   scenery.roof(P,7.01,5.96,2.94,2.35,'#224954');
   for(const side of [-1,1])scenery.lantern(P,side*2.86,6.92,1.42,1.28);
   for(let j=0;j<3;j++)post(x,z,9.2+j*.45,.55,.61-.15*j,.36-.15*j,brass,-.2,8)
  }else if(duel){
   for(const side of [-1,1])for(let j=0;j<4;j++){
    const b=side*(3.27+j*.64);
    bar(P(b,8.06,0),P(b+.52*side,10.53+sin(j)*1.3,.15),.085,brass,-.1)
   }
  }else{
   for(const side of [-1,1]){
    block(x+side*4.35,9.2,z-1.4,1.87,.36,3.04,rock);
    for(let j=-2;j<=2;j++)rod(P(side*4.35+j*.63,9.48,1.28),P(side*4.35+j*.72,11.3-.35*Math.abs(j),1.47),.26,0,brass,-.12,6)
   }
  }
  for(const r of [1.6,2.1,2.2])ring(x,z+.4,r,color,.037,40,.056)
 }
 function house(x,z,h,i){
  const tint=['#d6ae81','#dbcaac','#c09a75'][i%3],tile=['#5e3850','#8f3f2c',slate,'#256166'][i%4];
  block(x,0,z,3.2,h,3.5,tint);block(x,0,z,3.26,1,3.56,rock);
  for(const y of [1,3.35,h-.27])block(x,y,z,3.32,.23,3.61,oak,-3);
  for(const s of [-1,1]){
   const A=(u,y)=>[x+u,y,z+3.52*s];
   triangle(A(-3.2,h),A(3.2,h),A(0,h+3.26),tint,-2);
   bar(A(-3.2,h),A(0,h+3.26),.17);bar(A(3.2,h),A(0,h+3.26),.17);
   bar(A(0,h),A(0,h+3.26),.12);
   quad([x,h+3.37,z-3.94],[x+3.72*s,h-.19,z-3.94],[x+3.72*s,h-.19,z+3.94],[x,h+3.37,z+3.94],tile,-3.2);
   for(let k=0;k<=9;k++)bar([x+s*k*.41,h+3.38-k*.394,z-3.95],[x+s*k*.41,h+3.38-k*.394,z+3.95],.065,tile);
   for(const swap of [true,false]){
    const P=(u,v,t=.05)=>swap?[x+s*(3.2+t),v,z+u]:[x+u,v,z+s*(3.5+t)];
    for(const u of [-3.08,-1.02,1.02,3.08])bar(P(u,.3),P(u,h),.126);
    for(const u of [-2.07,0,2.07]){
     for(const y of [1.36,4.1]){
      const door=u===0&&y<2,b=door?0:y,t=y+1.32;
      quad(P(u-.54,b,.1),P(u+.54,b,.1),P(u+.54,t,.1),P(u-.54,t,.1),door?oak:glass,door?-3:-3.8);
      if(!door&&y>3.6){
       for(const side of [-1,1]){
        const X=u+side*.56;
        const stain=i%3?'#3b594f':'#78422f';
        quad(P(X,b,.15),P(X+.39*side,b,.32),P(X+.39*side,t,.32),P(X,t,.15),stain,-3);
        for(const H of [b+.21,t-.21])bar(P(X,H,.17),P(X+.39*side,H,.34),.037,oak,-3)
       }
      }
      bar(P(u-.68,t,.16),P(u+.68,t,.16),.089);
      bar(P(u,b,.16),P(u,t,.16),.06);
      bar(P(u-.66,b,.16),P(u+.66,b,.16),.085);
      if(!door)bar(P(u-.56,b+.68,.16),P(u+.56,b+.68,.16),.045)
     }
     if(h>6.5)bar(P(u-.98,5.64),P(u+.98,h-.25),.088)
    }
   }
  }
  // Cantilevered timber bays, braced from below. Never extend the footprint
  // at player height. Avoid detailing all four sides of every house identically.
  if(i%3!==1){
   const k=x>0?-1:1,P=(u,y,v)=>[x+k*(3.2+v),y,z+u];
   block(x+k*3.76,3.51,z, .61,.2,2.76,oak,-3);
   for(let j=-4;j<=4;j++){
    const u=j*.653;
    bar(P(u,3.66,1.08),P(u,4.42,1.08),.045);
    if(j%2===0)bar(P(u,2.91,.09),P(u,3.57,1.09),.085)
   }
   bar(P(-2.7,4.46,1.08),P(2.7,4.46,1.08),.082);
   for(let j=0;j<7;j++){
    const u=j*.8-2.8;
    quad(P(u,5.87,.02),P(u+.8,5.87,.02),P(u+.8,5.36,1.32),P(u,5.36,1.32),tile,-3.2)
   }
   scenery.lantern(P,2.48,5.34,1.23,.82)
  }
  block(x+1.72,h+.5,z+1,.4,2.47,.44,rock);block(x+1.72,h+2.86,z+1,.49,.27,.52,lime)
 }
 function stall(x,z,i){
  const tint=['#b3383f','#187871','#c47923'][i%3];
  block(x,0,z,2.4,.93,.96,oak,-3);
  for(const s of [-1,1]){
   for(const f of [-1,1])post(x+s*2.35,z+f,0,2.65,.082,.082,oak,-3,6);
   for(let j=0;j<10;j++){
    const a=x-2.6+j*.52,c=j%2?tint:'#fce1aa';
    quad([a,3.5,z],[a+.52,3.5,z],[a+.52,2.65,z+1.51*s],[a,2.65,z+1.51*s],c,-.23);
    triangle([a,2.65,z+1.51*s],[a+.52,2.65,z+1.51*s],[a+.26,2.29,z+1.51*s],c,-.23)
   }
   block(x,.87,z+s*.94,2.42,.18,.05,brass,-3)
  }
  for(const side of [-1,1]){
   const P=(u,y,v)=>[x+u,y,z+v];
   scenery.lantern(P,side*2.34,2.62,1.16,.61);
   for(let k=-2;k<=2;k++)bar(P(k*.91,.15,side*.97),P(k*.91,.94,side*.97),.064,oak)
  }
  // Slatted trays, fruit in two layers, and a potter's display.
  for(let j=0;j<4;j++){
   const u=x+(j-1.5)*1.09;
   for(const f of [-1,1]){
    block(u+f*.51,.94,z,.038,.22,.82,'#a56c3a',-3);
    block(u,.94,z+f*.79,.49,.2,.035,'#916038',-3)
   }
   if((i+j)%4===1){
    for(let k=-1;k<=1;k++){
     const v=z+k*.49,h=k?.55:.78;
     lathe([u,.94,v],[u,.94+h,v],[[0,.14],[.39,.26],[.64,.235],[.83,.112],[.96,.129],[1,.108]],k?'#b1603d':'#318789',9,-.21);
     post(u,v,.94+h*.94,.04,.142,.14,brass,-.21,9)
    }
    continue
   }
   for(let k=0;k<11;k++){
    const r=.125+.038*scenery.sample(j,k),v=z+k%4*.35-(k>=8?.35:.51);
    const a=u+(k>=8?0:k>=4?.19:-.19)+.067*sin(k*6+j);
    const y=k>=8?1.147:.96;
    lathe([a,y,v],[a,y+2*r,v],[[0,.025],[.36,r],[.73,r*.94],[1,.023]],
     ['#f1a332','#b13624','#91a536','#71395e'][(j+i)%4],6,-.21)
   }
  }
 }
 function tree(x,z,i){
  for(let j=0;j<18;j++){
   const a=j*2.4,q=.79+.24*cos(15*j);
   scenery.tuft(x+q*cos(a),.64,z+q*sin(a),.41,.36+.24*sin(16*j),a,j%3===0)
  }
  post(x,z,0,.52,1.22,1.14,rock);post(x,z,.5,.15,1.25,1.25,lime);
  scenery.broadleaf(x,z,4.9+1.63*scenery.sample(i,4),i+.3,.65,i%3===0);
 }
 idx=0;
 for(let i=0;i<4;i++){
  const P=(k,y)=>[160*sin(k*Math.PI/2+.785),y,160*cos(k*Math.PI/2+.785)];
  quad(P(i,-50),P(i+1,-50),P(i+1,90),P(i,90),dark,-5);
  triangle(P(i,90),P(i+1,90),[0,90,0],dark,-5)
 }
 for(let x=-72;x<72;x+=8)for(let z=-40;z<80;z+=8)quad([x,0,z],[x+8,0,z],[x+8,0,z+8],[x,0,z+8],dark,-1);
 scenery.peaks(true);
 const first=idx/10;
 // The royal district rises beyond the existing city walls. The high nave
 // forms a backdrop to the sun gate while the two wings step down to the bazaar.
 for(const side of [-1,1]){
  for(let j=0;j<4;j++){
   const x=side*(13.5+j*13),z=-46-j%2*5,h=21-j*3.34;
   block(x,-1,z,6.52,h,5.2,'#9d907c');
   const P=(u,v,d)=>[x+u,v,z+d];
   scenery.roof(P,h,7.93,6.32,4.61,'#29434e',6);
   for(let k=-2;k<=2;k++){
    const X=k*2.32;
    block(x+X,h*.36,z+5.25,.12,h*.59,.51,lime);
    const U=X+1.14;
    if(k<2)for(let t=0;t<2;t++){
     const v=h-4.87-t*4.21;
     quad(P(U-.44,v,5.25),P(U+.44,v,5.25),P(U+.44,v+2.5,5.25),P(U-.44,v+2.5,5.25),glass,-3.8);
     triangle(P(U-.44,v+2.5,5.25),P(U+.44,v+2.5,5.25),P(U,v+3.38,5.25),glass,-3.8)
    }
   }
   if(j%2===0)tower(x+side*5.4,z+1,h+5,2.3,slate)
  }
  for(let j=0;j<18;j++){
   const x=side*(11+j*2.97);
   scenery.fir(x,-35.5-1.32*sin(j*31),8+7.5*scenery.sample(j,52),j,.64)
  }
 }
 // Suspended festival lights across streets, well above the follow camera.
 for(const [x,z,w,bend] of [[0,-16,8,1.23],[0,21,6,1.12],[22,7,6,1.46],[-22,7,6,1.46],[0,36,8,1.48]]){
  const P=(u,y,d)=>[x+u,6.42+y-bend*(1-(u/w)**2),z+d+.15*sin(u*.74)];
  for(let j=-8;j<8;j++){
   const u=j*w/8;
   bar(P(u,0,0),P(u+w/8,0,0),.018,oak);
   if(j%2===0&&Math.abs(j)<8)scenery.lantern(P,u,0,0,.66);
   else if(j%2)triangle(P(u-.28,0,0),P(u+.28,0,0),P(u,-.67,.13),j%3?'#922f26':'#b98e48',-.22)
  }
  for(const side of [-1,1])bar(P(w*side,-2.56,0),P(w*side,.31,0),.075)
 }
 for(const s of [-1,1]){
  for(const y of [0,7.5,8.4]){
   const a=y?1.46:1,h=y?.41:8.45;
   block(66.5*s,y,22,a,h,55,y?lime:rock);block(0,y,22+54*s,67,h,a,y?lime:rock)
  }
  for(let j=-33;j<=33;j++){
   if(Math.abs(j)<=27)block(66.5*s,8.75,22+j*2,.98,1.1,.58,lime);
   block(j*2,8.75,22+s*54,.61,1.1,1,lime)
  }
  for(let j=-3;j<=3;j++){
   tower(69*s,22+j*17,13+2*(j%2),3.4);
   tower(j*20,22+s*57,14+2*(j%2),3.3,j?slate:null)
  }
  tower(7*s,-42,20,3.72)
 }
 // Lantern walks, a lotus pond, canals and three level stone crossings.
 for(const [x,z,a,b] of townPlan.pools){
  block(x,.012,z,a,.036,b,'#287e95',-3.6);
  for(const side of [-1,1]){
   block(x,.02,z+side*b,a,.46,.15,rock);
   block(x,.46,z+side*b,a,.13,.19,lime);
   block(x+side*a,.02,z,.16,.57,b,lime);
   for(let u=-a;u<=a;u+=4){
    post(x+u,z+side*b,.54,.24,.18,.16,brass,0,6);
    post(x+u,z+side*b,.78,.24,.12,.08,glass,1.52,6)
   }
  }
  for(let j=0;j<Math.floor(a*3);j++){
   const u=x+sin(j*7.56)*(a-.8),v=z+cos(j*3.27)*(b-.6);
   post(u,v,.053,.012,.37,.36,'#539365',-.21,9);
   if(j%3===0)post(u,v,.067,.17,.057,.16,'#ffabb9',1.1,7)
  }
 }
 for(const x of [-37,0,37])for(const side of [-1,1]){
  const u=x+side*(x?3.87:4.87);
  block(u,0,45,.14,1,3.1,rock);block(u,1,45,.19,.16,3.14,lime);
  for(const z of [42,45,48])post(u,z,1.14,.35,.21,.04,brass,0,7)
 }
 for(const [x,z] of townPlan.gazebos){
  for(const u of [-3,3])for(const v of [-3,3]){
   post(x+u,z+v,0,4.35,.33,.19,lime);post(x+u,z+v,3.8,.45,.26,.43,brass,0);
   post(x+u,z+v,0,.47,.46,.45,rock)
  }
  block(x,4.25,z,3.86,.32,3.86,oak,-3);
  post(x,z,4.53,3.28,5.64,0,x>0?'#ae5637':'#137067',-3,4);
  post(x,z,7.62,1.14,.18,0,brass,1,7);
  for(const side of [-1,1])for(let j=-2;j<=2;j++){
   const u=x+j*1.23,v=z+side*3.09;
   bar([u,4.3,v],[u,3.81,v],.032);
   post(u,v,3.35,.48,.19,.19,glass,1.42,7)
  }
 }
 for(const [x,z] of townPlan.mills){
  post(x,z,0,10,3.31,2.04,lime);post(x,z,9.72,.43,2.55,2.5,oak,-3);
  post(x,z,10.15,3.8,2.62,0,'#964332',-3);
  for(let j=1;j<5;j++)post(x,z,j*1.9,.14,3.44-j*.25,3.44-j*.25,oak,-3);
  bar([x,7.6,z],[x,7.6,z-3.51],.26)
 }
 tower(0,-46,25,5.2,'#226077');
 townPlan.houses.forEach((v,i)=>house(...v,i));
 townPlan.markets.forEach((v,i)=>stall(...v,i));
 townPlan.trees.forEach((v,i)=>tree(...v,i));
 townPlan.gates.forEach(gate);
 for(const [x,z] of townPlan.lamps){
  post(x,z,0,.46,.34,.29,base);post(x,z,.45,2.5,.123,.079,brass,0);
  post(x,z,2.9,.21,.15,.36,oak);post(x,z,3.1,.58,.29,.33,glass,-4.15,6);
  // Hexagonal mullions share the glass profile and are baked with the town.
  post(x,z,3.07,.078,.34,.32,brass,0,6);
  post(x,z,3.64,.07,.36,.39,brass,0,6);
  for(let j=0;j<6;j++){
   const a=(j+.5)*TAU/6,edge=(r,y)=>[x+r*cos(a),y,z+r*sin(a)];
   rod(edge(.293,3.12),edge(.334,3.67),.024,.018,base,-.21,4,false)
  }
  post(x,z,4.03,.18,.081,.023,brass,0,6);
  post(x,z,3.68,.39,.47,0,slate,0,6)
 }
 for(const [y,h,r,s,c,m] of [[0,.32,2.28,2.2,rock,-2],[.32,.25,2.24,2.3,lime,-2],[.57,.025,2.07,2.07,'#338eae',-3.6],[.6,1.05,.51,.27,lime,-2],[1.65,.36,.34,1.23,brass,-.2],[2,.06,1.23,1.23,'#7dd8e8',-3.6],[2.06,1.36,.13,.065,brass,0]])
  post(-7,3,y,h,r,s,c,m,24);
 for(let j=0;j<24;j++){
  const a=TAU*j/24;
  const at=(d,h,w=0)=>[-7+cos(a)*d-sin(a)*w,h,3+sin(a)*d+cos(a)*w];
  const leaf=(r,y,w)=>triangle(at(r,y,-w),at(r,y,w),at(r+.23,y+.28),brass,-.21);
  leaf(1.09,1.93,.14);
  if(j%2===0)leaf(.1,3.08,.07);
  bar(at(2.32,.36,-.18),at(2.32,.36,.18),.041,brass,-.21)
 }
 // Keep low planting in its own batch, away from the portal thresholds.
 const gardenStart=idx/10;
 for(const [x,z] of townPlan.trees){
  for(let j=0;j<33;j++){
   const a=j*2.4,r=1.22+1.97*scenery.sample(j,x+z);
   const u=x+cos(a)*r,v=z+sin(a)*r;
   if(hypot(u,v)<10||Math.abs(u)<2.8||Math.abs(v-8)<2.5||
     townPlan.pools.some(([a,b,w,d])=>Math.abs(a-u)<w+.48&&Math.abs(b-v)<d+.48))continue;
   scenery.tuft(u,0,v,.31+.24*scenery.sample(j,z),.15+.28*scenery.sample(j,x),a,j%3===1)
  }
 }
 if(idx>geometry.length)throw Error('City geometry overflow');
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,geometry.subarray(0,idx),gl.STATIC_DRAW);
 drawTown=staticRanges(buffer,idx/10,gardenStart,64);
 gl.uniform1f(uniformFor(prog,'cityPass'),1);
 townShadow=bakeShadows(buffer,first,gardenStart);
 gl.uniform1f(uniformFor(prog,'cityPass'),0);
 idx=0
}
function townMotion(){
 for(const [x,z] of townPlan.mills)for(let i=0;i<4;i++){
  const a=i*TAU/4+time*.52,blade=(r,u)=>[x+r*cos(a)+u*sin(a),7.6+r*sin(a)-u*cos(a),z-3.46];
  rod(blade(0,0),blade(5.91,0),.131,.065,'#553724',-3,6);
  quad(blade(1.3,0),blade(5.84,0),blade(5.84,1.08),blade(1.3,.37),'#f6dfac',-.21);
  quad(blade(5.1,0),blade(5.52,0),blade(5.52,1),blade(5.1,.95),'#b23726',-.2)
 }
 for(const [x,z] of townPlan.lamps)halo([x,3.4,z],1.46,'#ffb156',.36);
 for(const {x,z,color,mode} of townPlan.gates){
  if(mode==='tower'){
   for(let j=0;j<7;j++){
    const a=time*1.2+TAU*j/7,y=9+j*.7+.18*sin(a);
    halo([x+2.72*cos(a),y,z-2+2.72*sin(a)],1.84,color,.84)
   }
  }
  for(const s of [-1,1])halo([x+4.35*s,2.34,z+1.82],1.68,color,.56);
  for(let i=0;i<33;i++){
   const t=(time*.27+i*.618)%1,u=x+sin(i*31.3+t*.67)*2.45,v=t*4.89,d=z+.38+(i%4)*.22;
   triangle([u-.034,v,d],[u+.034,v,d],[u,v+.17,d],color,1.9)
  }
 }
 for(let j=0;j<12;j++){
  const a=j*TAU/12;
  for(let k=0;k<10;k++){
   const t=k/10;
   const point=u=>[-7+cos(a)*(.16+1.79*u),3.36+.78*u-3.55*u*u,3+sin(a)*(.16+1.79*u)];
   const width=.028+.003*sin(k*1.68-time*8+j);
   rod(point(t),point(t+.101),width,width*.9,'#91c8cf',.87,4);
   if(k%2===0){
    const u=t+((time*2.4+j*.31)%1)*.2;
    rod(point(u),point(u+.017),.028,.026,'#cdebf1',.94,4)
   }
  }
 }
 for(let j=0;j<7;j++){
  const a=time*.17+j*.34,b=sin(time*5+j*4)*.38;
  const p=[24*sin(a),14+.51*j,17*cos(a)-6];
  for(const s of [-1,1])triangle(p,plus(p,[s*.68*sin(a),b,s*.68*cos(a)]),plus(p,[-.32*cos(a),-.08,.32*sin(a)]),'#473935',-.23)
 }
}

// A shared orbit, independent of frame rate. Motion between snapshots is cosmetic.
function festival(){
 const t=w.time,a=t*.135,x=19*sin(a),z=-7+10*sin(2*a);
 if(hypot(me.x-x,me.z-z)<58){
  const h=9.4+2.55*cos(a*3);
  firebird(x,h,z,3.25,5,atan2(19*cos(a),20*cos(2*a)));
  for(let j=1;j<=24;j++){
   const u=a-.011*j;
   gleam([19*sin(u)+.26*sin(j*43),9.4+2.55*cos(3*u)-j*.053,-7+10*sin(2*u)],.09*(1-j/26),'#ffd485',1.8)
  }
 }
 const night=skyStage()[3];
 if(night>.38)for(let j=0;j<36;j++){
  const f=(t/48+j*.618)%1,s=(min(1,(night-.38)*3)*sin(f*Math.PI))**.5;
  if(s<.1)continue;
  const u=sin(j*73)*50+sin(t*.4+j)*1.7,v=16+cos(j*11)*43+f*7,y=5+f*17;
  if(hypot(me.x-u,me.z-v)>55)continue;
  rod([u,y,v],[u,y+s*.62,v],s*.21,s*.29,j%2?'#ff9655':'#ffcb78',1.5,6);
  rod([u,y,v],[u,y+s*.08,v],s*.23,s*.24,'#653831',-.2,6);
  halo([u,y+s*.28,v],1.14*s,'#ff9c42',.55)
 }
 for(const [u,v] of townPlan.trees){
  if(hypot(me.x-u,me.z-v)>19)continue;
  for(let j=0;j<13;j++){
   const f=(t*.153+j*.618+.1*sin(v))%1,b=j*21+f*6;
   const X=u+2*sin(j*27)+f*3+sin(b),Z=v+1.8*cos(j*41)+.54*sin(b*2),Y=5.6*(1-f);
   const d=.064*sin(f*Math.PI);
   triangle([X-d,Y,Z],[X,Y+d*cos(b*4),Z+d],[X+d,Y+.052,Z-d],'#ffc4c6',.37)
  }
 }
}
