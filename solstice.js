const frostActive=()=>skyMode===3&&!duel&&!mapOpen&&!forgeOpen();
function setSeason(next){
 skyMode=next;
 $('winter').setAttribute('aria-pressed',String(next===3));
 $('winter').textContent=next===3?'☀　Bahara dön':'❄　Kuzey Işıkları'
}
$('winter').onclick=()=>setSeason(skyMode===3?0:3);
function skyStage(){
 if(frostActive())return [.14,.79,.98,1];
 if(me&&w?.mode==='duel'&&skyMode===0){
  const round=w.contest?.round||1;
  return round===1?[.19,.65,.98,.61]:round===2?[1,.38,.14,.87]:[.73,.21,1,1]
 }
 if(me&&!duel&&!forgeOpen()){
  const night=skyMode===0?.94*(.5-.5*cos(w.time*TAU/180)):skyMode===1?0:.94;
  return [.67,.42,.91,night]
 }
 const t=duel?duel.index+1:mapOpen?chapter+1:0;
 return t&&!forgeOpen()?[...rgb(houses[t][1]),duel?.phase===2?1:.85]:[0,0,0,0]
}
// A bird built around a shoulder, wrist and spread primaries, with a trailing fan.
function firebird(x,y,z,scale,tier,yaw){
 const [,fire,body,metal]=houses[tier],F=frameAxes(yaw);
 const wave=time*5.3,flap=sin(wave),P=(u,h,v)=>offset3([x,y+.074*flap*scale,z],F,u*scale,h*scale,v*scale);
 lathe(P(0,0,-.21),P(0,.033,.16),[[0,.014],[.44,.079],[.76,.067],[1,.03]],body,9,0,F[1]);
 rod(P(0,.022,.07),P(0,.093,.158),.068*scale,.044*scale,metal,0,8);
 rod(P(0,.096,.15),P(0,.063,.262),.048*scale,0,fire,1.6,6);
 for(let s of [-1,1]){
  let root=P(.029*s,0,.082),elbow=P(.218*s,.088+.141*flap,.117),wrist=P(.396*s,.104+.268*flap,.078);
  rod(root,elbow,.049*scale,.027*scale,metal);
  rod(elbow,wrist,.029*scale,.008*scale,fire,1.27);
  triangle(root,wrist,P(s*.185,.14*flap,-.187),metal);
  for(let i=0;i<12;i++){
   let t=i/11,base=mix3(root,wrist,t),v=t*t;
   let tip=P(s*(.134+.548*t),.033+.195*flap*t+.26*v*sin(wave-.7)-.092*(1-t),-.311+.342*v);
   let rib=plus(mix3(base,tip,.32),F[0],s*.038*scale);
   let inner=plus(mix3(base,tip,.39),F[0],-s*.048*scale);
   triangle(base,rib,tip,i%2?metal:fire,1.36);
   triangle(base,inner,tip,i%2?fire:metal,.91);
   if(i%4===3)halo(tip,.094*scale,fire,.39)
  }
  for(let j=0;j<4;j++){
   let t=(time*.83+j*.25)%1;
   const tail=u=>P(s*(.027+j*.042)*u+.062*sin(5*u+time*3)*u,-.32*u*u+.065*sin(5*u+wave)*u,-.14-u*(.55-.088*j));
   for(let k=0;k<7;k++)rod(tail(k/7),tail((k+1)/7),(.021-.002*k)*scale,.015*scale,j%2?fire:metal,1.38,4);
   halo(tail(t),.125*scale,fire,.32)
  }
 }
 halo(P(0,.09,.12),.3*scale,fire,.36)
}
function escort(p){
 if(net||!journal.pet||p.dead)return;
 let a=p.yaw+.27*sin(time*.97),r=1.17+.12*cos(time*2);
 firebird(p.x+r*cos(a),2.04+.136*sin(time*2),p.z-r*sin(a),.69,journal.pet,p.yaw)
}
function shrineField(index){
 const [,light,plate,trim]=houses[index+1];
 ring(0,0,14,light,.025,96,.066);ring(0,0,14.26,trim,.032,96,.024);
 for(let j=0;j<10;j++){
  const a=TAU*(j+.5)/10,u=sin(a),v=cos(a),P=(r,h,w=0)=>[u*r+v*w,h,v*r-u*w];
  let y=2.67+.23*sin(time*1.63+j),height=1.5+.32*cos(j*5);
  lathe(P(15.2,0),P(15.2,height),[[0,.81],[.16,.77],[.23,.52],[.82,.4],[.94,.59],[1,.58]],plate,8);
  for(let h of [.16,.88,1])rod(P(15.2,h*height),P(15.2,h*height+.08),.623,.625,trim,0,8);
  rod(P(15.2,height),P(15.2,y),.021,.049,light,1.6);
  for(let s of [-1,1]){
   let A=P(15.2,y-.65),B=P(15.2,y,.39*s),C=P(15.2,y+.92),D=P(14.87,y);
   triangle(A,B,D,plate);triangle(B,C,D,trim);rod(B,C,.024,.012,light,1.65);
   let tip=P(15.2,y+1.24),edge=P(15.2,y,.68*s);
   rod(edge,tip,.026,.02,trim);rod(edge,P(15.2,y-.92),.03,.016,trim)
  }
  halo(P(15.2,y),1.6,light,.55);
  for(let k=0;k<6;k++){
   let t=(time*.25+k*.167)%1;
   rod(P(15.2+.42*sin(k),y+t*3,.43*cos(k)),P(15.2+.42*sin(k),y+t*3+.13,.43*cos(k)),.031*(1-t),0,light,1.74,3)
  }
 }
}
function warningMesh(t){
 const burst=t.burst,cast=t.cast||burst;
 if(!cast)return;
 const live=!!t.cast,progress=live?1-cast.left/cast.duration:1-burst.age/.58;
 const color=live?(cast.left<.28?'#ffdd76':'#ff5030'):houses[t.index+1][1];
 const fill=live?4.36+1.77*progress:3+3.8*progress;
 for(const q of cast.zones){
  let at=(a,r,h=.064)=>[q.x+sin(a)*r,h,q.z+cos(a)*r];
  if(q.r){
   ring(q.x,q.z,q.r,color,.075,54,.066);
   if(q.inner)ring(q.x,q.z,q.inner,color,.075,54,.066);
   if(live)ring(q.x,q.z,q.inner+progress*(q.r-q.inner),color,.078,54,.047);
   for(let i=0;i<54;i++){
    let a=TAU*i/54,b=TAU*(i+1)/54;
    quad(at(a,q.r),at(b,q.r),at(b,q.inner),at(a,q.inner),color,fill);
    if(!live&&i%2===0){
     let h=progress*(1.2+.65*sin(i*23));
     triangle(at(a,q.r),at(b,q.r),at(b,q.r+.25,h),color,3+6*progress);
     if(i%6===0)halo(at(a,q.r,h),.6,color,.48*progress)
    }
   }
  }else{
   let P=(u,v,h=.07)=>offset3([q.x,h,q.z],frameAxes(q.yaw),u,0,v);
   let a=q.width,b=q.length;
   quad(P(-a,-b),P(a,-b),P(a,b),P(-a,b),color,fill);
   for(let s of [-1,1]){
    rod(P(s*a,-b),P(s*a,b),.044,.044,color,1.56);
    if(live)rod(P(s*a*progress,-b),P(s*a*progress,b),.018,.018,color,1.45);
    else for(let i=-b;i<b;i+=1.5){
     let A=P(s*a*.81,i),B=P(s*a*.56,i+.42,progress*(1.32+.58*cos(i*8)));
     rod(A,B,.162,0,color,1.52,5);halo(B,.45,color,progress*.37)
    }
   }
  }
 }
 if(!live)halo([me.x,.63,me.z],1.65,color,.23*progress)
}
function dashTrail(t){
 if(!t.roll)return;
 const F=frameAxes(atan2(t.dx,t.dz));
 for(let j=0;j<11;j++){
  let point=(p,u)=>offset3([p.x,.32+j*.109,p.z],F,.27*sin(j*4),0,u);
  rod(point(t.start,0),point(me,-.08),.002,.021,'#9ef5ff',1.46,3)
 }
 halo([me.x,1,me.z],1.28,'#8ef8ff',.32)
}

// The gate is a vertical astrolabe behind the guardian. Its rings move independently.
function sunGate(i){
 const [,fire,metal,gold]=houses[i+1];
 const P=(a,r,z=0)=>[sin(a)*r,2.18+cos(a)*r,-2.8+z];
 for(let j=0;j<96;j++){
  let a=j*TAU/96+time*.049,b=a+TAU/96;
  quad(P(a,1.85),P(a,1.94),P(b,1.94),P(b,1.85),metal);
  rod(P(a,1.95),P(b,1.95),.015,.015,gold,1.12,4);
  rod(P(a,1.83),P(b,1.83),.008,.008,fire,1.64,3);
  if(j%2===0)rod(P(a,1.95),P(a,j%8===0?2.27:2.028),.024,0,fire,1.34,4);
  if(j%8===0){
   let u=a-time*.108;
   for(let s of [-1,1]){
    let B=P(u+s*.05,1.55,.061);
    triangle(P(u,1.26),B,P(u,1.79),s>0?gold:fire,1.16)
   }
   halo(P(u,1.51),.28,fire,.48)
  }
 }
}
