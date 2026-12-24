// Kül Hisarı. The outer ring is scenery only. The original playable radius stays clear.
function citadel(polar){
 scenery.peaks(false);
 // A mountain monastery above the outer ring. Leave the southern and
 // northern approaches open so the distant peaks still read between the towers.
 for(let i=0;i<16;i++){
  const a=i*TAU/16,r=67+6*cos(i*3.2),main=i%4===0;
  const P=(u,y,d)=>[(r+d)*sin(a)+u*cos(a),y,(r+d)*cos(a)-u*sin(a)];
  if(i%2){
   for(let k=-3;k<=3;k++){
    const [x,,z]=P(k*2.76,0,1.6*sin(7*k));
    scenery.fir(x,z,10+12*scenery.sample(i,k),i*37+k)
   }
   continue
  }
  const width=main?9.1:5.7,h=main?12.3:8.6;
  const column=(u,d,y,height,w,col,mat=-3)=>rod(P(u,y,d),P(u,y+height,d),w,w*.88,col,mat,8);
  rod(P(0,-1,0),P(0,h,0),width*1.1,width*.9,'#62584b',-2,8);
  for(let floor=0;floor<(main?3:2);floor++){
   const y=h+floor*5.4,b=width-floor*1.38;
   const g=main?'#7d3226':'#3b494b';
   for(const side of [-1,1]){
    for(let k=-3;k<=3;k++){
     const u=b*.244*k;
     column(u,side*b*.6,y,4.82,.23,g);
     if(k===3)continue;
     const Q=(x,H)=>P(u+x*b*.244,y+H,side*b*.588);
     quad(Q(0,.48),Q(1,.48),Q(1,3.93),Q(0,3.93),'#e7af64',-3.8)
    }
    for(const k of [-1,1])scenery.lantern(P,k*b*.81,y+4.23,side*b*.79,1.42)
   }
   for(const v of [0,3.88,4.3])rod(P(0,y+v,0),P(0,y+v+.33,0),b,b,'#743b26',-3,8);
   scenery.roof(P,y+4.46,b*1.18,b*.92,3.47,'#213d43')
  }
  const y=h+(main?18.97:13.57);
  column(0,0,y,2.5,.12,'#d8a654',-.14);
  rod(P(0,y+2.45,0),P(0,y+4.8,0),.42,0,'#bf924f',-.1,7)
 }
 // Worn metal compass set into the centre court.
 for(let i=0;i<32;i++){
 let a=i*TAU/32,R=i%4===0?8.8:i%2?6.49:7.72;
 let P=(r,t)=>polar(r,a+t,.013),A=P(5.14,0),B=P(R,0);
 for(let s of [-1,1]){
 let C=P(5.8,s*.031);
 triangle(A,C,B,s===1?'#b79351':'#735134');
 
 let t=s*.086;
 quad(P(8.85,t),P(8.9,t),P(8.9,0),P(8.85,0),'#d6ac68')
 }}
 for(let j=0;j<1700;j++){
 let a=j*2.39997,r=3+42*((j*.6721)%1),P=(u,v,y)=>polar(r+u,a+v/r,y);
 let t=.087+.051*sin(j*9);
 triangle(P(-t,0,.014),P(0,.056,.027),P(t,.05*sin(j),.017),['#82552c','#b07433','#c09c47','#5e4629'][j%4],-.3)
 }
}
function atmosphere(menu){
 seasons();
 const shadowStart=idx;
 contactShadows(menu);
 if(!menu&&w?.war)liftSpells(shadowStart);
 // Draw spray after the opaque pass so it never casts a rectangular shadow.
 if(!menu&&inValley())for(const [x,z,rx] of worldLand.lakes){
  if(rx<24||hypot(x-eye[0],z-eye[2])>62)continue;
  const side=Math.sign(z);
  for(let j=0;j<26;j++){
   const t=(time*.71+j*.618)%1,u=4.54*sin(j*2.4),v=1.41+cos(j*5.1)*(1.12+t*1.93);
   const C=[x+.946*u-.324*side*v,.07+t*(1.46+.54*cos(j)),z+.324*side*u+.946*v];
   plume(C,1.2+t,.83+t*.54,.59*sin(t*Math.PI),j,false,'#daf3fb')
  }
 }
 if(frostActive())return;
 let n=menu?150:260;
 for(let i=1;i<n;i++){
 let r=menu?2+9*((i*.732)%1):6+29*((i*.791)%1),a=i*2.4+time*.048;
 let x=(menu?0:me.x)+sin(a)*r+.37*sin(time*1.7+i),z=(menu?0:me.z)+cos(a)*r;
 let h=(i*7.43+time*(.27+.15*cos(i)))%6;
 if(!menu&&inValley())h+=worldLand.rise(x,z);
 let A=[x,h,z],q=project(A);
 if(!q||q[2]>H*.66||q[0]<0||q[0]>W||q[1]<0||q[1]>H)continue;
 let w=(menu?.013:.029)*(.68+.32*cos(i+time*2));
 let B=[x+w,h+w*1.71,z],C=[x-w,h+w*.4,z+w];
 triangle(A,B,C,'#ffca74',1.37);
 if(i%3===0)halo(A,w*12,'#ff9635',.45)
 }
}
// Attack sound design. A filtered gust leads into a metal, string or resonance transient.
let windSample;
function battleSound(e,hit){
 if(mute||!audio||(!e.mine&&!e.hurt))return;
 const t=audio.currentTime,ultimate=e.k===6,c=e.c;
 if(!windSample){
 windSample=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
 let samples=windSample.getChannelData(0);
 for(let i=0;i<samples.length;i++)samples[i]=random()*2-1
 }
 let d=hit?ultimate?.67:.195:contactDelay(c,e.k);
 let node=audio.createBufferSource(),filter=audio.createBiquadFilter(),vol=audio.createGain();
 node.buffer=windSample;filter.type='bandpass';filter.Q.value=hit?.7:1.7;
 filter.frequency.value=hit?[2300,3900,1700,860][c]:280;
 filter.frequency.exponentialRampToValueAtTime(hit?116:[1550,3000,5200,1100][c],t+d);
 vol.gain.value=.0001;vol.gain.exponentialRampToValueAtTime(hit?.36:.18,t+(hit?.006:d*.62));
 vol.gain.exponentialRampToValueAtTime(.0001,t+d);
 node.connect(filter);filter.connect(vol);vol.connect(audio.destination);node.start();node.stop(t+d);
 timbre(e,hit);
 if(hit&&e.k!==5)tone(ultimate?163:105,ultimate?.66:.22,.092,'sine',35)
}
function beatFX(e){
 if(e.fired)return;
 e.fired=true;battleSound(e,true);
 if(e.show)return;
 if(e.mine&&e.spots.length){
 combo=(time-comboTime>1.62?0:combo)+e.spots.length;comboTime=time;
 push=max(push,e.k===6?.39:e.c===0?.2:.115)
 }
 if(e.hurt)trauma=max(trauma,e.spots.some(b=>b.id===uid&&b.blocked)?.12:e.k===6?.73:.37);
 if(e.mine||e.hurt){
  const hard=e.k===6||e.boost||e.spots.some(v=>v.crit);
  shaking=max(shaking,hard?.135:e.spots.length?[.08,.039,.029,.051][e.c]:.013);
  if(e.mine&&e.spots.length&&hard&&!net)impactHold=max(impactHold,e.k===6?.066:.042)
 }
}
function missile(A,D,c,dagger=false){
 const B=plus(A,D,-.8),S=norm(cross(D,[1,.31,0])),E=plus(A,D,-.162);
 rod(B,E,.012,.014,'#967047',0,5);
 rod(E,A,dagger?.088:.043,0,c,1.55,5);
 for(let s of [-1,1]){
 let q=plus(B,S,.046*s);
 triangle(B,q,plus(B,D,.19),dagger?'#f9cb84':c,1.45)
 }
 rod(B,plus(B,D,-.89),.031,0,c,5.4,4)
}
function incoming(e,u,col){
 let {c,k,tx:x,tz:z}=e;
 let A=[e.x,1.47,e.z],T=[x,1.16,z];
 if(k===5||k===3)return;
 if(c<2){
 let q=[A[0]+.56*sin(e.yaw),1.12+.58*sin(u*3.14),A[2]+.56*cos(e.yaw)];
 halo(q,.71*u,col,.35*u);return
 }
 if(c===3&&k===6){
 // Tumbling rock core with a broken corona and a long, tapering wake.
 let h=(e.show?5:12)*(1-u),Q=[x+h*.34,h+.32,z-h*.18],r=e.show?.61:1.15;
 let a=norm([.34,1,-.18]);
 for(let i=0;i<15;i++){
 let b=i*2.4+u*4,v=sin(i*71+u*2);
 let q=plus(Q,[cos(b),v,sin(b)],r*.69);
 rod(q,plus(q,a,r*(2.9+1.51*v)),r*.32,0,i%3?col:'#ffda64',7.4,5);
 rod(plus(q,a,-r*.23),plus(q,a,r*.44),r*.36,r*.12,'#392221',0,5)
 }
 rod(plus(Q,a,-r*.72),plus(Q,a,r*.54),r*.62,r*.82,'#c4431b',1.2,8);
 halo(Q,r*2.7,'#ff8025',.84);return
 }
 if(k===4||k===6||c===3&&k===2){
 for(let i=0;i<3;i++){
 let a=i*2.094+u*3,q=plus(T,[sin(a),1-u,cos(a)],.77);
 halo(q,.7*u,col,.51*u)
 }return
 }
 if(u<.68)return;
 let v=min(1,(u-.68)/.32);
 // Projectiles emerge ahead of the bow or staff, even with a target at point blank range.
 let reach=min(.9,hypot(x-e.x,z-e.z)*.54);
 let start=e.origin||plus(A,[sin(e.yaw),.16,cos(e.yaw)],reach);
 let q=mix3(start,T,v);
 q[1]+=.28*sin(v*Math.PI);
 let dir=norm(sub(T,start));
 if(c===2){
 missile(q,dir,col);
 let side=norm([cos(e.yaw),0,-sin(e.yaw)]);
 for(let sign of [-1,1]){
  let P=(s,r)=>plus(plus(q,dir,-s*min(1.5,v*1.7)),plus([0,cos(s*8+v*4),0],side,sin(s*8+v*4)),r*sign);
  for(let j=0;j<18;j++)energyStrip(P,j/18,(j+1)/18,.02,.07+.009*j,col,(1-j/18)*v)
 }
 if(k===1)for(let i=0;i<3;i++){
 let b=i*2.094+u*8,Q=plus(q,[sin(b),cos(b),0],.085);
 rod(Q,plus(Q,dir,-1.6),.045,0,'#e6fff9',6.7,4)
 }
 }else{
 let r=k===0?.201:.11;
 rod(plus(q,dir,.27),plus(q,dir,-.18),0,r,col,1.8,6);
 rod(plus(q,dir,-.18),plus(q,dir,-1.37),r,0,col,6.9,6);
 for(let i=0;i<9;i++){
 let a=i*2.399+u*7;
 let B=plus(q,[sin(a),cos(a),.11],r);
 rod(B,plus(B,dir,-(.25+.062*i)),.035,0,k===0?'#ffb643':'#edffff',1.63,3)
 }}
 halo(q,.87,col,.67)
}
// Swept ribbons with a sharpened leading edge. The arc is a continuation of the weapon trail.
function slash(e,t,c){
 const {k,yaw,x,z}=e;
 let count=e.c===1?[1,2,2,1,3,0,3][k]:k===4?3:1;
 for(let i=0;i<count;i++){
 let v=(t-i*.042)/.62;if(v<0||v>=1)continue;
 let big=k===6,reverse=(i%2===1)!==(k===1)?-1:1;
 let R=(e.c===0?2:1.42)*(1+.24*v)*(k===4||big?1+.56*v:1);
 let h=1.19+.26*sin(i*4.91),slope=k===4?.21:k===1?.07:.57;
 let P=(u,r)=>{
 let a=reverse*((u-.49)*3.41+v*1.52),d=R*r;
 if(e.c===0&&(k===2||big)){
 let q=u*2.73-.29+v*.62;
 return [x+sin(yaw)*d*sin(q),max(.052,h+d*cos(q)),z+cos(yaw)*d*sin(q)]
 }
 let b=yaw+a+i*(big?1.26:.21);
 return [x+sin(b)*d,h-sin(a)*slope*reverse+.22*cos(a+i),z+cos(b)*d]
 };
 for(let j=0;j<31;j++){
 let u=j/31,w=(j+1)/31,b=Math.sqrt(sin(u*Math.PI)),life=(1-v)**2*b;
 if(life<.014)continue;
 energyStrip(P,u,w,1-.43*b,1+.095*b,c,Math.sqrt(life));
 if(j%7===0)halo(P(u,1),.41,c,.32*life)
 }}
}
function groundKind(x,z){
 const r=hypot(x,z);
 if(r<9.35)return 'stone';
 return min(Math.abs(x),Math.abs(z))+.48*sin(r*.68)<2.2?'soil':'grass'
}
function fracture(e,t,col){
 if(groundKind(e.tx,e.tz)!=='stone')return;
 let r=e.rad||1.67,n=e.k===6?19:9;
 for(let i=0;i<n;i++){
 let a=i*2.4,w=.052*(1-t),d=r*(.7+.28*sin(i*3.3));
 let P=(j,s)=>{
 let b=a+.09*sin(j*9+i);
 let D=d*j*.125*min(1,.41+3*t);
 return [e.tx+sin(b)*D+cos(b)*w*s,.038,e.tz+cos(b)*D-sin(b)*w*s]
 };
 for(let j=0;j<8;j++){
 quad(P(j,-1),P(j+1,-1),P(j+1,1),P(j,1),'#241b1a',3+8*(1-t));
 quad(P(j,0),P(j+1,0),P(j+1,.47),P(j,.47),col,3+8*(1-t)**2)
 }
 let p=P(6,0);p[1]+=max(0,t*(5+3*sin(i*11)-10*t));
 if(p[1]>.05){
  let spin=i+t*14,d=[cos(spin),sin(spin),sin(i)],r=.046+.032*cos(i*17)**2;
  let A=plus(p,d,-r*.64),B=plus(p,d,r*1.38);
  lathe(A,B,[[0,r*.09],[.19,r*.87],[.58,r],[.78,r*.66],[1,r*.11]],i%2?'#664e46':'#837164',5,-.25);
  if(e.c===3)rod(p,B,r*.37,.004,'#ff9934',1.29,3)
 }
 }
}
function stormBolt(x,z,t){
 for(let i=0;i<4;i++){
 let A=[x,.17,z],a=i*2.399;
 for(let j=1;j<=17;j++){
 let v=j*.64,b=a+Math.floor(t*13)*2;
 let B=[x+cos(a)*v*.15+sin(j*14+b)*.41,v,z+sin(a)*v*.16+.38*cos(j*7+b)];
 let r=i===0?.054:.022;
 rod(A,B,r*3,r*3,'#9866ff',5.2,4);rod(A,B,r,r,'#f9efff',1.69,4);
 if(j%4===1)rod(B,plus(B,[sin(j+b),-1,cos(j+b)]),r,0,'#e6cdff',1.8,3);
 A=B
 }}
}
function aftermath(e,t,col){
 let {c,k,tx:x,tz:z,rad}=e;
 if(k===5||k===3)return;
 if(c<2)slash(e,t,col);
 if((c===0&&(k===2||k===4||k===6))||(c===3&&k>=4))groundBurst(e,t);
 if((c===0&&(k===2||k===6))||(c===3&&k===6))fracture(e,t,col);
 if(c===3){
 if(k===2&&t<.41)stormBolt(x,z,t);
 if(k===4||k===6)firestorm(x,z,col,t,rad,k===6);
 if(k===1)for(let i=0;i<17;i++){
 let b=i*2.4,d=.17+.89*t,v=(.95+.59*sin(i*7))*(1-t);
 let A=[x+sin(b)*d,.05,z+cos(b)*d],B=plus(A,[.38*sin(b),1.39,.38*cos(b)],v);
 rod(A,B,v*.117,0,i%3?'#73cbfc':'#dcfffc',9.2,5);rod(A,B,.029*v,0,'#dfffff',1.65,4)
 }
 }
 if(c===2&&k===2)for(let i=0;i<20;i++){
 let b=i*2.4+3*t;halo([x+sin(b)*t,1.98*t+.29*cos(i)+.14,z+cos(b)*t],.43,'#96ff39',.37*(1-t))
 }
 if(c===2&&rad||c===1&&k===4){
 for(let i=0;i<(k===6?68:25);i++){
 let v=(t-i*.618%1*.73)*4.7;if(v<0||v>1.48)continue;
 let a=i*2.4,d=rad*Math.sqrt((i*.461)%1),h=max(.079,(1-v)*9);
 let A=[x+sin(a)*d+.27*h,h,z+cos(a)*d-.15*h];
 missile(A,norm([-.27,-1,.15]),col,c===1);
 if(v>1)halo(A,.49,col,.61)
 }}
}

// Camera-facing sheets share a soft turbulent density field in the fragment program.
function plume(A,w,h,power,seed,flame=false,dust="#b59b78"){
 if(power<.015)return;
 let C=rgb(flame?'#ff7622':dust),g=(flame?17:14)+min(1,power);
 for(let [x,y] of [[-1,-1],[1,-1],[1,1],[1,1],[-1,1],[-1,-1]]){
 let P=plus(plus(A,rt,x*w),up,y*h);
 vertex(P,[x,y,seed],C,g)
 }
}
function groundBurst(e,t){
 let fire=e.c===3,ultimate=e.k===6,R=e.rad||1.47;
 let life=(1-t)**1.54,N=ultimate?28:16;
 for(let i=0;i<N;i++){
 let a=2.4*i+.24*t,u=.77+.21*sin(i*23.41);
 let r=R*(.41+.69*Math.sqrt(t))*u;
 let size=(ultimate?.89:.58)*u*(.47+t);
 let A=[e.tx+r*sin(a),.19+size*.43+t*.61,e.tz+r*cos(a)];
 let angle=i*2.4,flight=t*(ultimate?1.12:.83),speed=(ultimate?4.8:3.2)*u;
 let origin=R*u*.3,kind=groundKind(e.tx+sin(angle)*origin,e.tz+cos(angle)*origin),stone=kind==='stone',grass=kind==='grass';
 plume(A,size*1.62,size,(grass?.21:stone?.36:.61)*life,i,false,stone?'#c9bfb0':grass?'#a89a61':'#ad8051');
 let height=flight*(speed-4.905*flight);
 if(height>0){
  let dist=origin+R*u*.69*flight;
  let O=[e.tx+sin(angle)*dist,height+.025,e.tz+cos(angle)*dist];
  let rot=angle+flight*(grass?19:11);
  if(grass){
   let axis=[sin(rot)*.15,.11*cos(rot),.09*cos(angle)],crosswise=[.032*cos(rot),.026*sin(rot),-.025*sin(angle)];
   quad(plus(O,axis,-1),plus(O,crosswise),plus(O,axis),plus(O,crosswise,-1),fire?'#c89038':i%2?'#8b9238':'#627632',-.25)
  }else{
   const axis=[cos(rot),sin(rot),cos(angle)*.66],w=(stone?.068:.044)*u;
   rod(plus(O,axis,-w),plus(O,axis,w),w,w*.44,stone?'#968c80':'#644628',-.25,4)
  }
 }
 if(fire){
 let h=(ultimate?1.62:1.04)*(.93+.41*sin(i*31.8+time*13))*life;
 plume([A[0],h*.69,A[2]],.53*u,h,life*.76,i,true)
 }
 }
}

function contactShadows(menu){
 for(let p of menu?[{x:0,z:0}]:w.players){
 if(p.dead||(!menu&&hypot(eye[0]-p.x,eye[2]-p.z)>18))continue;
 // The flat stencil projection would detach from raised terrain. On hardware
 // without the moving light texture, let liftSpells conform this soft footprint
 // to the same triangles as the feet, including joints in the bridge deck.
 if(!menu&&w?.war&&!movingSun&&p.kind!==3){
  const scale=p.kind===5?1.6:1;
  for(let i=0;i<3;i++){
   const R=(1.12-i*.17)*scale,side=(.43-i*.088)*scale;
   const pt=(u,v)=>[p.x+.81*u-.59*v,.022+i*.001,p.z+.59*u+.81*v];
   for(let j=0;j<12;j++){
    const edge=a=>pt(scale*.79+R*cos(a),side*sin(a));
    triangle(pt(scale*.79,0),edge(j*TAU/12),edge((j+1)*TAU/12),'#0e131e',4.3)
   }
  }
 }
 for(let i=0;i<5;i++){
 let R=.59-i*.099;
 for(let j=0;j<16;j++){
 let P=a=>[p.x+sin(a)*R,.009+i*.0005,p.z+cos(a)*R*.79];
 triangle([p.x,.009+i*.0005,p.z],P(TAU*j/16),P(TAU*(j+1)/16),'#181416',3.97)
 }
 }
 }
}
