// Static scenery kit. Build-time meshes share the game's interleaved vertex format.
// -3.2 slate, -3.4 natural rock, -3.6 water, -3.8 glass, -4 portal.
// Deterministic samples keep vegetation stable and leave the simulation RNG alone.
const scenery=(()=>{
 const sample=(j,k=0)=>{
  const f=sin(157.73*j+73.31*k+17.21)*13758.545;
  return f-Math.floor(f)
 };
 const brass='#b68449',ink='#24232a',cedar='#582d21',tusk='#cbb494';
 // Nested contours form buttresses with broken caps and a tilted spine.
 function crag(x,z,r,h,seed,tint='#626269',sides=11){
  const lean=(sample(seed,18)-.5)*r*.82,turn=sample(seed)*TAU;
  const peak=h>6,apex=[x+lean,h,z+.15*r];
  if(peak)sides+=7;
  const flank=j=>{
   const a=turn+TAU*j/sides,t=sample(j,seed),v=.72+.28*sample(seed,j);
   const ridge=(width,y,tilt)=>[x+cos(a+tilt)*r*v*width+lean*y,h*y,z+sin(a+tilt)*r*width*v+.15*r*y];
   if(!peak)return [ridge(1,-.29,0),ridge(.91,.31+.23*t,.12),ridge(.49+.25*t,.73+.21*sample(j+1,seed),.21)];
   const spur=.18*cos(3*a)+.24*(t-.5),cut=sample(seed+3,j);
   return [ridge(1,-.06,0),ridge(.81+spur*.53,.17+.13*t,.02),ridge(.66+spur,.38+.11*cut,.054),
    ridge(.51+spur*.94,.51+.13*cut,.06),ridge(.33+spur*.64,.66+.14*t,.14),
    ridge(.09+.22*t,.84+.15*sample(seed+6,j),.16)]
  };
  // Partially average adjacent normals to round the ridges without erasing creases.
  const rows=Array.from({length:sides},(_,i)=>flank(i)),faces=[],color=rgb(tint);
  function face(a,b,c){
   const n=norm(cross(plus(b,a,-1),plus(c,a,-1)));
   for(const p of [a,b,c])p.sum=p.sum?plus(p.sum,n):n;
   faces.push([a,b,c,n])
  }
  for(let j=0;j<sides;j++){
   const l=rows[j],b=rows[(j+1)%sides],last=l.length-1;
   for(let k=0;k<last;k++){
    face(l[k],l[k+1],b[k+1]);face(l[k],b[k+1],b[k])
   }
   face(l[last],apex,b[last])
  }
  for(const [a,b,c,n] of faces){
   for(const p of [a,b,c])vertex(p,mix3(n,norm(p.sum),peak?.78:.54),color,-3.4)
  }
 }
 function peaks(city){
  const count=city?50:37;
  for(let j=0;j<count;j++){
   const a=TAU*j/count,r=(city?135:108)+18*sample(j,1);
   const h=13+sample(j,2)*22+sin(3*a+.9)**4*37;
   crag(r*sin(a),r*cos(a)+(city?21:0),21+12*sample(j,5),h,j+9,j%4?'#515560':'#605c56')
  }
 }
 // Hipped eaves with a parabolic kick at the corners. Each side has
 // a ridge beam, a contrasting fascia and a row of timber brackets.
 function roof(P,y,w,d,rise,tile='#234650',detail=8){
  for(let face=0;face<4;face++){
   const a=face*TAU/4,u=cos(a),v=sin(a),W=face%2?d:w,D=face%2?w:d;
   const tip=rise*.25;
   const pt=(s,t,dy=0)=>{
    const U=s*W*(1-t*.84),V=D*(1-t*.84);
    return P(u*U-v*V,y+rise*(.38*t+.62*t*t)+tip*Math.pow(s,4)*(1-t)+dy,v*U+u*V)
   };
   for(let i=0;i<detail;i++){
    const l=2*i/detail-1,r=l+2/detail;
    for(let j=0;j<3;j++)quad(pt(l,j/3),pt(r,j/3),pt(r,(j+1)/3),pt(l,(j+1)/3),tile,-3.2);
    quad(pt(l,0,-.27),pt(r,0,-.27),pt(r,0),pt(l,0),cedar,-3);
    quad(pt(l,0,-.03),pt(r,0,-.03),pt(r,0,.032),pt(l,0,.032),brass,-.14);
    quad(pt(l,0,-.27),pt(r,0,-.27),pt(r,.51,-.42),pt(l,.51,-.42),ink,-3);
    if(detail>=8&&i%2===1)rod(pt(l,.36,-1.27),pt(l,.063,-.25),.135,.102,cedar,-3,4)
   }
   for(let j=0;j<3;j++)rod(pt(1,j/3,.012),pt(1,(j+1)/3,.012),.119,.092,brass,-.15,5);
   rod(pt(1,0),pt(1,0,.85),.167,0,brass,-.1,5);
   triangle(pt(-1,1),pt(1,1),P(0,y+rise,0),tile,-3.2)
  }
 }
 function lantern(P,x,y,z,size=1){
  const post=(a,b,r,s,c,m)=>rod(P(x,y+a*size,z),P(x,y+b*size,z),r*size,s*size,c,m,6);
  post(-.62,0,.021,.021,ink,-3);
  post(-.74,-.6,.34,.16,brass,-.15);
  post(-1.24,-.74,.24,.29,'#ffb75f',1.23);
  post(-1.34,-1.24,.17,.3,ink,-3);
  post(-1.65,-1.33,.05,.022,'#8a2c22',-.2)
 }
 function fir(x,z,h,seed,slender=1){
  rod([x,-.16,z],[x,h*.96,z],h*.032,h*.005,'#43352f',-3,6);
  for(let i=0;i<6;i++){
   const t=i/6,a=seed+i*2.4,w=h*(.292-.172*t)*slender,y=h*(.107+.112*i);
   for(let k=0;k<3;k++){
    const b=a+k*1.0472;
    const pt=(u,v)=>vertex([x+w*u*cos(b)+.03*h*t,y+h*.32*v,z+w*u*sin(b)],
     [.75+u*.247,.496-.492*v,.28+.56*t+.16*sample(k,seed)],[1,1,1],-7);
    pt(-1,0);pt(1,0);pt(1,1);pt(1,1);pt(-1,1);pt(-1,0)
   }
  }
 }
 function tuft(x,y,z,w,h,angle,flower=false){
  for(let t=0;t<2;t++){
   const a=angle+t*1.57;
   const pt=(u,v)=>vertex([x+u*w*cos(a),y-.023+h*v,z+u*w*sin(a)],
    [(flower?.75:.25)+u*.244,.995-.49*v,.34+.4*v],[1,1,1],-6);
   pt(-1,0);pt(1,0);pt(1,1);pt(1,1);pt(-1,1);pt(-1,0)
  }
 }
 // Asymmetric, tiered crowns. Irregular fans break the round edge of leaf cards.
 function broadleaf(x,z,h,key,base=0,blossom=false){
  const S=j=>sample(j,key),wood='#543d30';
  const point=(a,r,y)=>[x+h*r*cos(a),base+h*y,z+h*r*sin(a)];
  const trunk=(A,B,r,s)=>rod(A,B,h*r,h*s,wood,-3,5);
  const fork=point(key,.033,.34),top=point(key+1.4,.073,.68);
  trunk(point(0,0,-.025),fork,.056,.033);
  trunk(fork,top,.035,.015);
  for(let j=0;j<5;j++){
   const a=j*2.4+key;
   trunk(point(a,.095,.001),point(a,.01,.12),.012,.037)
  }
  const ink=blossom?[1,.22,.28]:[1,1,1];
  const count=base?13:8;
  for(let j=0;j<count;j++){
   const t=j/count,a=key+j*2.4,r=(.21+.14*S(j))*(1-.79*t),y=.58+.39*t+.13*(S(j+51)-.5);
   const bend=point(a,r*.77,y-.155),tip=point(a+.21,r,y);
   trunk(t>.48?top:fork,bend,.016,.01);trunk(bend,tip,.011,.002);
   for(let k=0;k<(base?6:4);k++){
    const s=S(97+j*13+k),b=a+2.4*k;
    const d=plus(tip,[cos(b),s-.57,sin(b)],h*(.069+.058*s));
    const width=h*(.127+.092*s);
    const W=[width*cos(b),.21*width*sin(a+k),width*sin(b)];
    const H=[.52*width*sin(b),width*(.58+.26*S(k)),.52*width*cos(b)];
    const leaf=(u,v)=>vertex(plus(plus(d,W,u),H,v),[.25+.244*u,.25-.244*v,.21+.59*t+.21*s],ink,-7);
    leaf(-1,-1);leaf(1,-1);leaf(1,1);leaf(1,1);leaf(-1,1);leaf(-1,-1)
   }
  }
 }
 return {broadleaf,crag,peaks,roof,lantern,fir,tuft,sample}
})();
