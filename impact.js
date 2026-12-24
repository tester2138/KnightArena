function illuminate(){
 let e=fx.filter(v=>v.k!==5&&time-v.t<.58).sort((a,b)=>(b.mine-a.mine)*5+(b.k===6)-(a.k===6)||b.t-a.t)[0];
 let pos=me?[me.x,1.2,me.z]:[.7,1.2,1],c=me?tint(me):classes[selected][4],amount=me?.16:.35;
 if(e){pos=[e.tx,.7,e.tz];c=spellHue(e);
 let dt=time-e.t-contactDelay(e.c,e.k);
 if(dt<0)pos=[e.x,1.58,e.z];
 amount=(e.boost?2.2:e.k===6?1.72:1.26)*(dt<0?.49:Math.exp(-6*dt))}
 // Share the existing dynamic light. The player's own skill has priority.
 if(!e&&me&&typeof w!=='undefined'&&w?.war?.open&&typeof impacts41!=='undefined'){
  let best=Infinity;
  for(let j=impacts41.length-1;j>=0;j--){
   const q=impacts41[j],age=time-q.at;
   if(q.interrupted||age<0||age>.57||q.beast>10)continue;
   for(const [x,z,r,h] of q.zones){
    const d=hypot(me.x-x,me.z-z);
    if(d>=best||d>r+9)continue;
    const k=h&&d>0?h/d:0;
    pos=[x+(me.x-x)*k,1.54,z+(me.z-z)*k];c=Wilds.get(q.beast).light;
    best=d;amount=1.96*(1-age/.57)**2
   }
  }
 }
 if(typeof w!=='undefined'&&w?.war?.open)pos[1]+=floorY({x:pos[0],z:pos[2],team:1});
 gl.uniform3fv(uniformFor(prog,'lightPos'),pos);
 const color=rgb(c).map(v=>v*amount);
 gl.uniform3fv(uniformFor(prog,'lightTint'),color);
 return {pos,color}
}
function impact(e,x,z,f,c,U){
 if((e.mine||e.show||e.hurt)&&e.k!==3&&e.k!==5)resonance(e,f,c);
 let scale=U?2.09:1,d=e.rad||1.3,age=f*(U?1.15:.68);
 if(e.rad){
 let r=d*(.07+.93*(1-(1-f)**3)),alpha=3+4.3*(1-f)**2;
 let P=(a,R,h=.066)=>[x+sin(a)*R,h,z+cos(a)*R];
 for(let i=0;i<64;i++){
 let a=i*TAU/64,b=(i+1)*TAU/64;
 quad(P(a,r),P(b,r),P(b,r*.976),P(a,r*.976),c,alpha);
 quad(P(a,r*.973),P(b,r*.973),P(b,r*.86),P(a,r*.86),c,3+(1-f)*1.7);
 if(U&&i%2===0){
 let h=a+age*.8;triangle(P(h,r*.88),P(h+.062,r*.88),P(h+.031,r*.69),c,alpha);
 let p=P(h,r*.93),q=P(h+.07,r*.93);rod(p,q,.023*(1-f),.012,c,1.6,3)
 }}
 if((e.c===1||e.c===2)&&!U){
 for(let i=0;i<14;i++){
 let a=i*2.4+age*.48,R=r*(.82+.18*sin(i*17)),h=1.16*(1-f)*(.79+.21*sin(i*8+age*13));
 let A=P(a,R),B=P(a+.045,R*.91,h*.47),C=P(a+.087,R*1.02,h);
 triangle(A,B,C,c,alpha);triangle(A,P(a-.024,R*.91,h*.45),C,c,max(3,alpha-.2));
 if(i%3===0)halo(B,h*.39,c,.39*(1-f))
 }}
 halo([x,.7,z],d,c,.13*(1-f))
 }
 if(e.k===5)for(let j=0;j<3;j++)ring(e.show?x:find(e.from)?.x??x,e.show?z:find(e.from)?.z??z,.82+.08*sin(f*6),c,(f*2.6+j*.72)%2.6,32,.02);
 if(e.k===3&&e.c<2)for(let j=0;j<6;j++){
 let u=(f+j/6)%1,A=[e.x+(x-e.x)*u,.4+j*.21,e.z+(z-e.z)*u];
 rod(A,plus(A,[(e.x-x)*.25,.12,(e.z-z)*.25]),.03*(1-f),0,c,1.85,4)}
 if(e.k!==5&&e.k!==3&&e.spots.length){
 for(let b of e.spots){
 if(!e.show&&hypot(b.x-me.x,b.z-me.z)>22)continue;
 let t=age/.32;if(t>=1)continue;
 for(let j=0;j<(e.mine?21:7);j++){
 let a=j*2.4+e.n,v=.52+.48*sin(j*13.9),r=t*(.48+v*1.64);
 let x=b.x+cos(a)*r,z=b.z+sin(a)*r,h=1.24+sin(j*3.7)*r-.69*t*t;
 if(h<0)continue;
 rod([x,h,z],[x+cos(a)*.29*(1-t),h+.16*sin(j*3.7),z+sin(a)*.29*(1-t)],.012*(1-t),0,j%3?c:'#fff7d7',1.81,3)
 }
 halo([b.x,1.3,b.z],.78*(1-t),c,.73*(1-t))
 }}
 if(e.k!==5&&(e.rad||!e.spots.length))for(let i=0;i<(U?83:16);i++){
 let a=i*2.399+.2*e.n+.064*sin(i*87),v=(.72+.28*sin(i*3.7)),r=(e.rad||1.4)*v*(.096+Math.sqrt(f)),h=(e.rad?.3:1.23)+(3.61+sin(i*87)*1.85)*scale*f-5.3*scale*f*f;
 if(h<0)continue;
 let B=[x+r*sin(a),h,z+r*cos(a)],A=plus(B,[-.18*sin(a),(.49*f-.195)*v,-.18*cos(a)]);
 rod(B,A,.008*(1-f)*Math.sqrt(scale),0,i%4?c:"#ffedac",1.8,3);
 if(i%6===0)halo(B,.093*scale,c,.21*(1-f))
 }
}
// Curling sheets of flame rise from the shockwave, leaving the centre clear.
function firestorm(x,z,c,t,r,ultimate){
 let life=(1-t)**2,R=r*(.29+.71*Math.sqrt(t)),count=ultimate?43:26;
 for(let i=0;i<count;i++){
 let a=TAU*i/count+.66*t,rad=R*(.69+.27*sin(i*52)),h=(ultimate?2.38:1.6)*life*(.72+.39*sin(i*2.6+t*12));
 function at(v,u){
 let angle=a+.27*v*v+.044*u*(1-v)+.028*sin(i+6*v+t*14);
 let d=rad+v*(.41+.25*sin(6*t+i));
 return [x+sin(angle)*d,.09+v*h,z+cos(angle)*d]
 }
 for(let j=0;j<5;j++){
 let v=j/5,w=(j+1)/5;
 quad(at(v,-1),at(v,1),at(w,1),at(w,-1),j<2?'#ffad31':c,3+life*(6-j*.91));
 if(j<3)quad(at(v,-.32),at(v,.32),at(w,.32),at(w,-.32),'#fff7bb',3+life*(7-j*2))
 }
 if(i%4===0)halo(at(.27,0),h*.32,'#ff721b',.105*life)
 }
}

// A continuous animated cross section shared by the sword edge, arrow wake and spell crests.
function energyStrip(P,a,b,lo,hi,col,alpha){
 const color=rgb(col),emit=(u,v)=>vertex(P(u,lo+(hi-lo)*v),[u,v,alpha],color,25);
 emit(a,0);emit(a,1);emit(b,1);emit(b,1);emit(b,0);emit(a,0)
}
function resonance(e,f,col){
 const {c,k,tx:x,tz:z}=e,ultimate=k===6;
 const R=(e.rad||.96)*(.24+.76*(1-(1-f)**3)),life=1-f;
 const polar=(a,r,y)=>[x+r*sin(a),y,z+r*cos(a)];
 if(c===3){
  // The two circles rotate in opposition. Each sigil has a split tip and a jewel.
  const n=ultimate?16:8;
  for(let j=0;j<2;j++){
   let h=.11+j*(.12+f*(ultimate?1.73:.66)),D=R*(.96-.19*j);
   let P=(s,r)=>polar(s*TAU,D*r,h);
   for(let i=0;i<64;i++)energyStrip(P,i/64,(i+1)/64,.84,1.02,col,life*.88);
   for(let i=0;i<n;i++){
    let a=TAU*i/n+(j?1:-1)*f*.78;
    let A=polar(a,D,h+.045),B=polar(a,D,h+D*.127);
    for(let s of [-1,1]){
     let C=polar(a+.063*s,D,h+.073*D);
     rod(A,C,.012*life,.019*life,col,1.63,3);rod(C,B,.019*life,.006*life,'#ffefcd',1.41,3)
    }
    halo(B,.18*life,col,.28*life)
   }
  }
  return
 }
 if(!e.rad&&!ultimate&&k!==2)return;
 let n=c===0?8:c===1?3:4;
 for(let i=0;i<n;i++){
  let a=TAU*i/n+f*(c===1?-4:2);
  const curve=(s,r)=>{
   let wave=sin(s*Math.PI);
   if(c===0)return polar(a+s*.74,R*(.92+.1*s),.06+r*wave*(.67+.21*cos(i*4))*life);
   if(c===1)return polar(a-s*2.48,R*(.36+.63*s),.085+life*(s*1.74+r*wave));
   return polar(a+s*2.8,R*(1-.71*s),.07+life*(s*s*(ultimate?4.9:2.1)+r*wave))
  };
  for(let j=0;j<26;j++){
   let s=j/26;
   energyStrip(curve,s,(j+1)/26,0,ultimate?.77:.39,col,life*Math.sqrt(sin(s*Math.PI)));
   if(j%6===3)halo(curve(s,.33),.23*life,col,.34*life)
  }
 }
}
