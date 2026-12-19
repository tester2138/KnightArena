// The pass has its own immutable geometry and shadow map. Only moving
// standards, gate leaves, fire and damage are rebuilt during combat.
let drawValley,passShadow,shadingPass=false,standards=[],beacons=[];
const inValley=()=>scouting||typeof w!=='undefined'&&!!w?.war&&!forgeOpen();
function setValley(on){
 const city=showTown(),pass=city?'city':on;
 if(shadingPass===pass)return;
 shadingPass=pass;
 gl.uniform1f(uniformFor(prog,'cityPass'),city?1:0);
 gl.uniform1f(uniformFor(prog,'valleyPass'),on?1:0);
 gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,city?townShadow:on?passShadow:arenaShadow)
}
const hues=t=>t===1?['#124493','#338bd0','#a5ebff']:['#84172a','#c43a31','#ffbc7d'];
function block(x,y,z,a,b,d,col,m=-2){
 const p=[x-a,y,z-d],q=[x+a,y,z-d],r=[x+a,y,z+d],s=[x-a,y,z+d];
 const P=[x-a,y+b,z-d],Q=[x+a,y+b,z-d],R=[x+a,y+b,z+d],S=[x-a,y+b,z+d];
 quad(p,q,Q,P,col,m);quad(r,s,S,R,col,m);quad(q,r,R,Q,col,m);quad(s,p,P,S,col,m);
 quad(P,Q,R,S,col,m);quad(s,r,q,p,col,m)
}
function masonry(){
 const ash='#8b8981',cream='#c7b895',shade='#545660',brass='#bb8641',pitch='#33292b';
 function post(x,z,y,h,r,R,c,g=-2,n=14){rod([x,y,z],[x,y+h,z],r,R,c,g,n)}
 function standard(x,z,y,t,s=1){
  post(x,z,y,6*s,.086*s,.07*s,brass,-.2,6);
  post(x,z,y+6*s,.48*s,.22*s,0,cream,1,6);
  standards.push([x,z,y+5.7*s,t,s])
 }
 function brazier(x,z,y){
  post(x,z,y,1.4,.42,.24,shade);post(x,z,y+1.4,.45,.23,.64,brass,-.3);
  post(x,z,y+1.85,.08,.63,.62,'#ff9030',1.8);
  beacons.push([x,z,y+1.89])
 }
 function turret(x,z,h,r,t,roof=true){
  const [blue,edge]=hues(t);
  post(x,z,-.6,h+.6,r*1.12,r,ash);
  for(const [y,w,k,c] of [[0,1.23,1.2,shade],[1.15,1.16,.28,cream],[h*.45,1.09,.32,cream],[h-2,1.065,.42,shade],[h-.6,1.16,.7,cream],[h,1.17,1.05,ash],[h+1,1.2,.26,cream]])
   post(x,z,y,k,r*w,r*w,c);
  const ring=(a,d,y)=>[x+sin(a)*d,y,z+cos(a)*d];
  for(let i=0;i<14;i++){
   const a=i*TAU/14;
   const [u,,v]=ring(a,r*1.06,h+1);
   block(u,h+1,v,.36,1.2,.36,cream);
   const lo=ring(a,1.014*r,h-2),hi=ring(a,r*1.099,h-.22);
   rod(lo,hi,.25,.49,cream,-2,5);
   for(let j=0;j<2;j++){
    const y=h*(.26+j*.38),d=r*(1.12-.12*y/h)+.04;
    const v1=ring(a-.064,d,y),v2=ring(a+.064,d,y),v3=ring(a+.064,d,y+1.7),v4=ring(a-.064,d,y+1.7);
    const c=(i+j)%4?'#181925':'#ffb248',m=(i+j)%4?-.25:1.35;
    quad(v1,v2,v3,v4,c,m);triangle(v3,v4,ring(a,d,y+2.2),c,m)
   }
  }
  if(roof){
   post(x,z,h+1.22,r*2.75,r*1.04,.08,'#273449',-3);
   for(let i=0;i<4;i++)post(x,z,h+1.24+i*r*.53,.19,r*(1.1-.186*i),r*(1.07-.186*i),i?blue:brass,-.14);
   for(let i=0;i<7;i++)rod(ring(i*TAU/7,1.05*r,h+1.22),[x,h+1.22+r*2.75,z],.069,.028,brass,-.1,4)
  }
  standard(x,z,h+1.3+(roof?r*2.75:0),t,r*.34);
  const face=z-t*(r*1.1+.15);
  block(x,h*.26,face,r*.29,h*.55,.08,blue,-3);
  for(const s of [-1,1])block(x+s*r*.28,h*.26,face-t*.095,.055,h*.55,.046,brass,1);
  const center=[x,h*.54,face-t*.17];
  for(let i=0;i<4;i++){
   const at=k=>plus(center,[sin(k*TAU/4)*r*.22,cos(k*TAU/4)*r*.44,0]);
   rod(at(i),at(i+1),.075,.075,cream,1.1,4)
  }
  post(x,z,h-2.1,.16,r*1.09,r*1.09,edge,1.12)
 }
 function arch(x,z,b,r,thickness,team){
  const P=(a,w,d)=>[x+cos(a)*w,b+sin(a)*w,z+d];
  for(let i=0;i<22;i++){
   const a=i*Math.PI/22,A=a+Math.PI/22,H=r+thickness;
   for(let s of [-1,1]){
    const d=s*(1.25+(i%2)*.08);
    quad(P(a,r,d),P(A,r,d),P(A,H,d),P(a,H,d),i%2?cream:'#a09279');
    rod(P(a,r+.14,d),P(A,r+.14,d),.13,.13,brass,1,5)
   }
   quad(P(a,r,-1.35),P(A,r,-1.35),P(A,r,1.35),P(a,r,1.35),shade);
   if(team){
    const B=v=>[x+cos(v)*H,b+H,z];
    for(let s of [-1,1])quad(P(a,H,s),P(A,H,s),plus(B(A),[0,0,s]),plus(B(a),[0,0,s]),ash)
   }
  }
 }
 for(const t of [1,-1]){
  const z=t*valley.gate,[cloth]=hues(t);
  for(const s of [-1,1]){
   block(s*45,-1,z,39.5,14,1.5,ash);
   block(s*45,0,z,39.5,1.6,1.9,shade);
   for(let j=0;j<16;j++){
    const u=s*(8+j*4.9);
    block(u,1.62,z,2.38,.32,1.93,cream);
    block(u,10.3,z,2.38,.65,1.73,cloth,-3)
   }
   for(const y of [1,9,12.6,13])block(s*45,y,z,39.5,.38,1.85,y===9?shade:cream);
   for(let i=0;i<32;i++)block(s*(6.6+i*2.45),13.2,z,.66,1.52,1.47,ash);
   for(let i=0;i<7;i++){
    const x=s*(16+10*i);
    block(x,-.25,z,1,13,2.1,shade);
    block(x,0,z,1.24,3,2.45,ash);block(x,11,z,1.31,1.35,2.43,cream);
    if(i%2===0)standard(x,z,13,t);
    block(x,3,z-2.21*t,.83,7,.08,cloth,-3)
   }
   turret(10*s,z,20,4.1,t);
   turret(31*s,z,16,5.6,t,false);
   turret(62*s,z,19,5,t);
   block(30*s,0,131*t,1.4,14,13,ash);
   turret(29*s,144*t,24,5,t);
   turret(15*s,149*t,29,5,t);
   for(const face of [-1,1]){
    brazier(s*5.72,z+face*3.5,0);
    block(s*5.95,0,z+face*1.52,.51,8,.4,cream)
   }
   for(const u of [86,63,36]){
    const x=s*(u===86?9:7);
    block(x,0,t*u,.64,1.7,.64,shade);standard(x,t*u,1.7,t,.83)
   }
  }
  block(0,0,t*144,30,18,2,ash);
  block(0,17,t*147,12,12,4,shade);
  turret(0,t*154,37,7,t);
  arch(0,z,7,5.5,1.2,t);
  block(0,13.67,z,10,3.6,1.45,ash);
  for(const y of [14,17])block(0,y,z,10,.35,1.68,cream);
  for(let i=-4;i<=4;i++)block(1.48*i,17.3,z,.42,1.1,1.37,cream);
  for(const s of [-1,1]){
   block(0,13.43,z+s*1.82,2,4,.18,cloth,-3);
   for(const h of [-1,1])rod([h*1.54,16.8,z+s*2.06],[0,14,z+s*2.06],.15,.15,brass,1.18,5);
   block(0,14.5,z+s*2.08,.11,2.52,.07,cream,1)
  }
  for(let i=-3;i<=3;i++){
   block(i*3.2,.008,t*130,1.55,.018,10,'#99948b',-2)
  }
  for(let i=-1;i<=1;i++){
   const center=32*i,zz=21*t;
   arch(center,zz,6,5.8,1.06,0);
   for(const s of [-1,1]){
    const x=center+6.39*s;
    post(x,zz,0,6,.98,.79,ash);
    for(const y of [0,1.1,5.62])post(x,zz,y,.48,1.14,1.12,cream);
    standard(x,zz,6,t,.77);brazier(x,zz-2*t,0)
   }
  }
 }
}
function wilds(){
 let n=19247;const noise=()=>((n=n*16807%2147483647)/2147483647);
 function spray(x,y,z,width,height,a,tuft,tint){
  const X=cos(a)*width/2,Z=sin(a)*width/2;
  const put=(u,v)=>vertex([x+(2*u-1)*X,y+v*height,z+(2*u-1)*Z],
   [.004+(tuft===2?.5:0)+u*.492,.004+(tuft?.5:0)+(1-v)*.492,tint],[1,1,1],tuft?-6:-7);
  put(0,0);put(1,0);put(1,1);put(1,1);put(0,1);put(0,0)
 }
 function oak(x,z,h){
  const top=[x+.6,h*.79,z];
  rod([x,-.24,z],top,.045*h,.017*h,'#513a2d',-3,7);
  for(let i=0;i<6;i++){
   const a=i*2.4+x,b=h*(.12+.19*noise());
   const tip=[x+cos(a)*b,h*(.6+.38*noise()),z+sin(a)*b];
   rod([x,h*(.32+i*.049),z],tip,.23,.06,'#544233',-3,5);
   for(let j=0;j<6;j++)spray(tip[0]+noise()-.5,tip[1]-h*.17+noise(),tip[2]+noise()-.5,h*.62,h*.53,a+j*1.24,0,.21+.56*noise())
  }
 }
 for(let s of [-1,1])for(let j=-14;j<15;j++){
  let z=j*11;
  for(let i=0;i<4;i++){
   const x=s*(89+noise()*17),h=5+noise()*23;
   rod([x,-2,z],[x+s*3,h,z+4],11,3+noise()*4,'#777472',-2,8);
   oak(s*(83+noise()*9),z+noise()*9,10+noise()*13)
  }
 }
 for(let j=-11;j<=11;j++)for(const s of [-1,1]){
  const z=j*10;
  for(let k=0;k<4;k++){
   const x=s*(11+noise()*65);
   if(Math.abs(z)<=13||hypot(Math.abs(x)-51,Math.abs(z)-49)<15||Math.abs(Math.abs(x)-laneAt(z))<6||Math.abs(z)<12&&Math.abs(x)<18)continue;
   oak(x,z+noise()*7,7+noise()*10);
   for(let q=0;q<9;q++)spray(x+noise()*5-2.5,-.1,z+noise()*6,2.9,1+noise()*1.3,q,0,.47)
  }
 }
 const grassStart=idx/10;
 // Emit contiguous patches to keep distant fields cullable.
 for(let a=-8;a<8;a++)for(let b=-11;b<11;b++){
  for(let j=0;j<76;j++){
   const x=10*(a+noise()),z=10*(b+noise());
   if(Math.abs(z)<8.9||Math.abs(x)<4||Math.abs(Math.abs(x)-laneAt(z))<3||hypot(x,z)<10)continue;
   const h=.29+.55*noise(),kind=noise()<.05?2:1;
   for(let k=0;k<2;k++)spray(x,-.05,z,h*1.8,h,j*2.4+k*1.57,kind,.29+.5*noise())
  }
 }
 return grassStart
}
function prepareValley(){
 if(drawValley)return;
 const buffer=gl.createBuffer();idx=0;
 const d=152;
 for(let i=0;i<4;i++){
  const P=(k,y)=>[[d,y,d],[-d,y,d],[-d,y,-d],[d,y,-d]][k%4];
  quad(P(i,-60),P(i+1,-60),P(i+1,d),P(i,d),dark,-5);
  triangle(P(i,d),P(i+1,d),[0,d,0],dark,-5)
 }
 // Tessellate the ground so near-plane clipping stays stable at the two ends.
 for(let z=-168;z<168;z+=12)for(let x=-108;x<108;x+=12)
  quad([x,0,z],[x+12,0,z],[x+12,0,z+12],[x,0,z+12],dark,-1);
 const first=idx/10;
 masonry();riverCrossings();const grassStart=wilds();
 if(idx>geometry.length)throw Error('Valley mesh overflow');
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,geometry.subarray(0,idx),gl.STATIC_DRAW);
 const scene=staticRanges(buffer,idx/10,grassStart,111);
 gl.uniform1f(uniformFor(prog,'valleyPass'),1);
 passShadow=bakeShadows(buffer,first,idx/10);
 gl.uniform1f(uniformFor(prog,'valleyPass'),0);
 gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,arenaShadow);
 drawValley=()=>{scene()};
 idx=0
}
// Keep all geometry needed by either pass. Project bounds in light space
// independently: a standard behind the player may still cast a visible shadow.
const detailRuns=[],millHubs=new Map();
let detailCount=0,detailActive=false;
function detailMask(x,y,z,dx,dy,dz){
 if(!detailActive)return 3;
 const a=x-eye[0],b=y-eye[1],c=z-eye[2];
 let mask=1;
 for(let i=0;i<4;i++){
  const axis=i<2?rt:up,k=(i%2?-2:2)*F/(i<2?W:H);
  const u=fw[0]+axis[0]*k,v=fw[1]+axis[1]*k,w=fw[2]+axis[2]*k;
  if(a*u+b*v+c*w+dx*Math.abs(u)+dy*Math.abs(v)+dz*Math.abs(w)<-.05){mask=0;break}
 }
 // Without a moving light map, stencil projection still needs all casters.
 if(!movingSun)return hasStencil?3:mask;
 const playing=me&&!forgeOpen(),pad=(playing?9:2.325)+.1;
 if(Math.abs(x+.88*y-(playing?me.x+.78:1))<=pad+dx+.88*dy&&
    Math.abs(z+.64*y-(playing?me.z+.55:.7))<=pad+dz+.64*dy)mask|=2;
 return mask
}
function recordDetail(start,mask,mesh){
 if(!detailActive||!mask||(!mesh&&idx===start))return;
 const last=detailRuns[detailCount-1];
 if(!mesh&&last&&!last.mesh&&last.mask===mask&&last.end===start){last.end=idx;return}
 const r=detailRuns[detailCount++]??={};
 r.start=start;r.end=idx;r.mask=mask;r.mesh=mesh
}
function fixedDetail(entry,start,mask){
 if(!detailActive){geometry.set(entry.data,start);idx=start+entry.data.length;return}
 idx=start;
 if(!mask)return;
 if(!entry.buffer){
  entry.buffer=gl.createBuffer();
  if(!entry.buffer){geometry.set(entry.data,start);idx+=entry.data.length;recordDetail(start,mask);return}
  gl.bindBuffer(gl.ARRAY_BUFFER,entry.buffer);
  gl.bufferData(gl.ARRAY_BUFFER,entry.data,gl.STATIC_DRAW)
 }
 recordDetail(start,mask,entry)
}
function drawCasters(pass){
 if(!detailActive)return draw(dynamic,shadowCount/10);
 let first=0,end=0;
 const flush=()=>{if(end>first)draw(dynamic,(end-first)/10,first/10);first=end};
 for(let i=0;i<detailCount;i++){
  const r=detailRuns[i];
  if(!(r.mask&pass))continue;
  if(r.mesh){flush();draw(r.mesh.buffer,r.mesh.data.length/10);continue}
  if(end!==r.start){flush();first=r.start}
  end=r.end
 }
 flush()
}
// Cache the exact vertex stream per gate. Screen-space light still follows the camera.
const gateMeshes=new Map();
function portcullis(t,ally,q){
 const damage=q?1-q.hp/q.maxHP:0;
 let pattern=damage===1?65536:0;
 if(!ally&&damage<1)for(let j=-7;j<=7;j++)
  if(damage>Math.abs(sin(j*38.1))*.79+.015)pattern|=1<<(j+7);
 const id=ally?2*t:t;
 const start=idx,mask=detailMask(0,6.5,t*(valley.gate-1.25),6.5,7,3.5);
 let entry=gateMeshes.get(id);
 if(!entry||entry.pattern!==pattern){
  const lights=[];
  if(entry?.buffer)gl.deleteBuffer(entry.buffer);
  gateShape(t,ally,q,lights);
  entry={pattern,lights,data:geometry.slice(start,idx)};
  gateMeshes.set(id,entry)
 }
 fixedDetail(entry,start,mask);
 for(const pos of entry.lights)halo(pos,1.28,'#f46226',.6);
 if(!ally&&damage<1&&q?.hit)halo([0,5.76,t*(valley.gate-1.25)-.32*t-t*.2-t],5.5,'#ffae50',q.hit*6)
}
function gateShape(t,ally,q,lights){
 const z=t*(valley.gate-1.25),face=z-.32*t;
 const [cloth,edge,ink]=hues(t),iron='#272b33',bronze='#b58144';
 const damage=q?1-q.hp/q.maxHP:0;
 for(let j=-7;j<=7;j++){
  const x=.74*j,h=7+Math.sqrt(Math.max(0,30.25-x*x));
  if(ally){
   rod([x,h+.58,z],[x,h-.67,z],.14,.09,iron,-3,6);
   rod([x,h-.67,z],[x,h-1.08,z],.15,0,bronze,.1,5);
   continue
  }
  if(damage===1){
   rod([x,.1,z],[x+.7*sin(j*34),.27,z+2.6*cos(j)*t],.37,.18,'#54301e',-3,6);
   continue
  }
  block(x,0,z,.363,h,.26,j%3?'#583522':'#653b24',-3);
  block(x-.32,0,face,.037,h,.035,iron,-3);
  for(let y=1;y<h;y+=3.1){
   block(x,y,face,.37,.32,.11,iron,-3);
   block(x,y+.1,face-.13*t,.068,.13,.035,bronze,1.04)
  }
  if(damage>Math.abs(sin(j*38.1))*.79+.015){
   const y=1.1+Math.abs(sin(j*14))*5;
   for(let k=0;k<6;k++)rod([x+.21*sin(k*2),y+k*.47,face-.16*t],[x+.21*sin(k*2+2),y+(k+1)*.47,face-.16*t],.084,.04,'#f06b25',1.48,4);
   lights.push([x,y,face-.34*t])
  }
 }
 if(ally||damage===1)return;
 const c=[0,5.76,face-t*.2];
 rod(c,plus(c,[0,0,-t*.36]),2.58,2.28,bronze,.5,24);
 rod(plus(c,[0,0,-t*.34]),plus(c,[0,0,-t*.44]),2.21,2.1,cloth,.18,24);
 for(let i=0;i<8;i++){
  const spike=k=>[sin(k*Math.PI/4)*(k%2?.74:1.98),cos(k*Math.PI/4)*(k%2?.74:1.98),-t*.5];
  triangle(plus(c,spike(i)),plus(c,spike(i+1)),plus(c,[0,0,-t*.97]),i%2?ink:edge,1.22)
 }

}
const clothPoints=Array.from({length:9},()=>Array.from({length:4},()=>[0,0,0]));
const hem=[0,.05,.95,1];
let cinders;
const clothProfiles=new WeakMap();
function clothProfile(flag){
 const [x,z,y,t,s]=flag,[tint,edge]=hues(t);
 const columns=Array.from({length:9},(_,i)=>{
  const u=i/8;
  return {u,X:x+3.4*s*u,ys:hem.map(v=>y-s*(v*(2.23-.8*u)+u*.56)),color:(i-1)%3?edge:tint}
 });
 clothProfiles.set(flag,columns);return columns
}
function warDetails(team){
 detailCount=0;detailActive=typeof eye!=='undefined'&&!!eye&&typeof movingSun!=='undefined';
 recordDetail(0,3);
 const sparks=idx;
 // Small jets of cinders along the channel, with no per-frame particle allocation pool.
 if(!cinders){
  cinders=[];
  for(let j=0;j<132;j++){
   const x=81*sin(j*18.31),z=5.5*cos(j*7.47);
   if(!onDeck(x,z))cinders.push({x,z,speed:.37+.13*sin(j),phase:j*.391})
  }
 }
 for(const {x,z,speed,phase} of cinders){
  if(typeof eye==="undefined"||Math.abs(x-eye[0])>44||Math.abs(z-eye[2])>42)continue;
  const t=(time*speed+phase)%1,y=.05+2.48*t;
  rod([x+.36*t,y,z],[x+.36*t+.024,y+.1,z],.034*(1-t),0,'#ff7322',2.45,3)
 }
 recordDetail(sparks,3);
 sails();
 for(const t of [1,-1]){
  const gate=team&&w.players.find(q=>q.kind===3&&q.team===t);
  portcullis(t,team===t,gate)
 }
 for(const flag of standards){
  const [x,z,y,t,s]=flag,start=idx,mask=detailMask(x+1.7*s,y-1.2*s,z,1.8*s,1.4*s+.25,.8*s);
  if(!mask)continue;
  const columns=clothProfiles.get(flag)||clothProfile(flag);
  const P=(u,v)=>[x+3.4*s*u,y-s*(v*(2.23-.8*u)+u*.56)+u*.18*sin(u*4+time*3+x),z+u*s*.74*sin(time*3+x-u*6)];
  for(let i=0;i<=8;i++){
   const {u,X,ys,color}=columns[i],row=clothPoints[i],wave=u*.18*sin(u*4+time*3+x),Z=z+u*s*.74*sin(time*3+x-u*6);
   for(let j=0;j<4;j++){
    const pt=row[j];pt[0]=X;pt[1]=ys[j]+wave;pt[2]=Z
   }
   if(!i)continue;
   const a=clothPoints[i-1];
   quad(a[0],row[0],row[1],a[1],light,-3);
   quad(a[1],row[1],row[2],a[2],color,-3);
   quad(a[2],row[2],row[3],a[3],gold,-3)
  }
  quad(P(.14,.5),P(.38,.12),P(.64,.5),P(.38,.88),light,1.32);
  recordDetail(start,mask)
 }
 for(const [x,z,y] of beacons){
  const a=sin(time*8+z+x),start=idx,mask=detailMask(x,y+.6,z,.7,1.2,.7);
  if(mask){
  rod([x,y,z],[x+a*.21,y+1.17+.32*a,z],.44,0,'#ff8425',1.9,7);
  rod([x,y,z],[x-.16,y+.65-.14*a,z],.33,0,'#ffda77',1.7,6);
  recordDetail(start,mask)
  }
  halo([x,y+.4,z],2.15,'#ff8423',.64+a*.1)
 }
}
function scoutValley(){
 const t=allegiance||1;
 camera(15*t,12,t*118,(t===1?0:Math.PI)+.18+.065*sin(time*.22),.06,59);
 warDetails(0);shadowCount=idx;finish()
}
function wallDistance(d,a){
 const dz=-cos(yaw)*cos(a);
 if(Math.abs(dz)<.001)return d;
 for(const t of [1,-1]){
  const hit=(t*valley.gate-me.z)/dz;
  if(hit<0||hit>d+2)continue;
  const x=me.x-hit*sin(yaw)*cos(a);
  if(t!==me.team||Math.abs(x)>4.9)d=min(d,max(1.35,hit-2.15))
 }
 return d
}
function distantFighter(p){
 if(p===me||dist(me,p)<62&&idx<11000000&&humanFloats<1260000&&humanCount<900000)return false;
 if(idx<11800000&&!p.dead){
  const [body,armor]=hues(p.team),{x,z}=p;
  const stride=p.run?.31*sin(time*14+p.id):0;
  for(const s of [-1,1])rod([x+s*.15,0,z+s*stride],[x,.93,z],.09,.134,body,-3,5);
  rod([x,.74,z],[x,1.57,z],.17,.31,armor,-3,6);
  rod([x,1.57,z],[x,1.85,z],.15,.105,'#a69681',0,6)
 }
 return true
}

// Crowned decks share the server's walkable footprint and height function.
const mills=[];
function riverCrossings(){
 const wood='#78422a',brass='#d59c4f',limestone='#ada290';
 for(const x of crossings){
  const span=x?4:7,stone=x?wood:limestone,mat=x?-3:-2;
  for(let j=-22;j<22;j++){
   const z=j*.5,y=deckHeight(z),h=deckHeight(z+.5);
   const v=(u,k,d=0)=>[x+u,(k?h:y)+d,z+k*.5];
   const n=x?1:7;
   for(let i=0;i<n;i++){
    const a=span*(2*i/n-1),b=span*(2*(i+1)/n-1);
    quad(v(a,0),v(a,1),v(b,1),v(b,0),x?(j%3?wood:'#aa6542'):limestone,mat)
   }
   for(const side of [-1,1]){
    const u=span*side;
    quad(v(u,0),v(u,1),v(u,1,-.67),v(u,0,-.67),'#514136',mat);
    if(Math.abs(z+.25)>10)continue;
    const a=u-.17*side,b=u+.17*side;
    for(const w of [a,b])quad(v(w,0),v(w,1),v(w,1,.64),v(w,0,.64),stone,mat);
    quad(v(a,0,.64),v(a,1,.64),v(b,1,.64),v(b,0,.64),'#cfaa79',mat);
    rod(v(u,0,1),v(u,1,1),.095,.095,brass,-3,6);
    if(j%4===0){
     block(x+u,y-.14,z,.24,1.38,.24,stone,mat);
     block(x+u,y+1.24,z,.28,.11,.28,brass,-3);
     if(j%12===0||j===-20)block(x+u,y+1.35,z,.13,.32,.13,'#ffa339',1.85)
    }
   }
  }
  for(const side of [-1,1]){
   block(x+span*side,deckHeight(10)-.14,10,.24,1.38,.24,stone,mat);
   block(x+span*side,deckHeight(10)+1.24,10,.28,.11,.28,brass,-3)
  }
 }
 for(let j=-40;j<=40;j++)for(const bank of [-1,1]){
  const x=j*2+sin(j*87);
  if(Math.abs(x)<9||Math.abs(Math.abs(x)-32)<6)continue;
  const z=bank*(6.8+sin(x*.22)*1.15);
  rod([x,-.3,z],[x+.31,.22+.36*cos(j*18),z+.25],.9,.37,'#746f64',-2,7)
 }
 for(const t of [-1,1]){
  const x=51,z=49*t;
  const tower=(y,h,r,R,c,m)=>rod([x,y,z],[x,y+h,z],r,R,c,m,22);
  tower(0,13,4.7,3.02,'#dad0af',-2);
  tower(10,.6,4.2,4.2,wood,-3);
  tower(13,5,4.6,.19,hues(t)[0],-3);
  for(let i=0;i<12;i++){
   const a=i*TAU/12;
   for(const y of [3,7,11]){
    const r=4.74-y*.128;
    block(x+r*cos(a),y,z+r*sin(a),.32,1.3,.32,i%3?'#251d1a':'#ffbc62',i%3?0:1.5)
   }
  }
  mills.push([x-4.88,10,z]);
  for(let j=0;j<11;j++){
   const a=j*TAU/11,X=-50+cos(a)*10,Z=z+sin(a)*10,h=4+7*Math.abs(cos(3*a));
   rod([X,0,Z],[X,h,Z],1.28,.94,limestone,-2,12);
   for(const y of [0,1,h])block(X,y,Z,1.37,.46,1.37,'#917c63');
   if(j%3===0)beacons.push([X,Z,h+.5])
  }
  for(let i=0;i<6;i++){
   const r=3.6-i*.43;
   block(-50,i*.39,z,r,.39,r,limestone)
  }
  rod([-50,2,z],[-50,13,z],1.54,.69,'#364351',-2,6);
  rod([-50,13,z],[-50,16,z],.74,0,brass,1.4,6)
 }
}
function sails(){
 for(const [x,y,z] of mills){
  const start=idx,mask=detailMask(x+2,y,z,4,10,10);
  if(!mask)continue;
  let hub=millHubs.get(z);
  if(!hub){
   rod([x+5,y,z],[x-.5,y,z],.66,.47,'#663721',-3,12);
   hub={data:geometry.slice(start,idx)};millHubs.set(z,hub)
  }
  fixedDetail(hub,start,mask);
  const blades=idx;
  for(let i=0;i<4;i++){
   const a=i*TAU/4+time*.41,C=cos(a),S=sin(a);
   const P=(d,s)=>[x,y+C*d-S*s,z+S*d+C*s];
   rod(P(.23,0),P(8.7,0),.19,.1,'#542f1d',-3,6);
   for(let j=2;j<9;j++){
    quad(P(j,0),P(j+1,0),P(j+1,1.74),P(j,1.74),j===8?hues(Math.sign(z))[1]:'#f4dbae',.12);
    rod(P(j,0),P(j,1.79),.045,.045,'#724529',-3,4)
   }
  }
  recordDetail(blades,mask)
 }
}

// Six seconds of uncontested ground control, marked by a rising ring.
function bridgeArt(){
 for(const p of w.contest){
  const {x,owner,meter,clash}=p;
  if(Math.abs(me.z)>96)continue;
  const ink=bridgeInk(owner),accent=clash?'#ffb347':bridgeInk(Math.sign(meter));
  const side=x?3.36:6.29;
  for(const dir of [-1,1]){
   const u=x+dir*side;
   rod([u,1.54,0],[u,5.8,0],.102,.064,'#bd9250',-.45,6);
   for(const z of [-5,5]){
    const v=x+dir*(side-.05);
    rod([x,deckHeight(z)+.08,z],[v,deckHeight(z)+.08,z],.043,.043,ink,1.4,5)
   }
   const y=6.56+.16*sin(time*2+x),angle=time*1.4+x;
   shard([u,y-.63,0],[u,y+.66,0],.41,ink,1,angle);
   ring(u,0,.56,accent,y-.14,24,.05);
   halo([u,y,0],1.56,ink,.55);
   for(let j=0;j<8;j++){
    const vertex=(i,h)=>[u+dir*i*.34,5.75-h-.18*sin(i*.4),.34*sin(time*3-i*.87)*i/8];
    const hem=i=>1.37+.6*(1-i/8);
    quad(vertex(j,0),vertex(j+1,0),vertex(j+1,hem(j+1)),vertex(j,hem(j)),ink,-.25);
    quad(vertex(j,.1),vertex(j+1,.1),vertex(j+1,.17),vertex(j,.17),'#ffe1a2',1.2)
   }
  }
  if(meter||clash){
   const h=clash?5.3:1.6+.62*Math.abs(meter);
   for(const s of [-1,1])ring(x+s*side,0,.4,accent,h,20,.1)
  }
 }
}
