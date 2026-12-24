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
   post(x,z,h+1.22,r*2.75,r*1.04,.08,'#273449',-3.2);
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
  const z=t*valley.gate,[cloth]=hues(t),start=idx,f=standards.length,b=beacons.length;
  for(const s of [-1,1]){
   block(18*s,-.4,z,12.6,14,1.96,ash);
   for(const y of [0,3,11,13.5])block(18*s,y,z,12.6,.39,2.12,cream);
   for(let j=0;j<9;j++){
    const u=s*(6.7+j*2.76);
    block(u,13.8,z,.79,1.67,1.94,ash);
    if(j%2)block(u,1,z,.64,12,2.41,shade)
   }
   standard(s*21,z,14,t);
   turret(10*s,z,21,4.1,t);
   turret(31*s,z,18,5.6,t,t<0);
   block(30*s,0,z+13*t,1.4,14,13,ash);
   for(let k=0;k<11;k++)block(30*s,14,z+2.45*t*k,1.43,1.36,.71,cream);
   turret(29*s,z+26*t,24,5,t);
   turret(15*s,z+31*t,29,5,t);
   for(const face of [-1,1]){
    brazier(s*5.72,z+face*3.5,0);
    block(s*5.95,0,z+face*1.52,.51,8,.4,cream)
   }
  }
  // Recessed lancet bays, deep stone sills and a timber hoarding occupy
  // the wall thickness on both sides, above the walkable ramp.
  for(const s of [-1,1])for(const side of [-1,1]){
   const wall=(u,y,d)=>[s*u,y,z+side*(1.97+d)];
   for(let j=0;j<4;j++){
    const x=16.25+j*2.42;
    for(const y of [4.26,8.24]){
     const P=(u,v,w)=>wall(x+u,y+v,w);
     const pane=(a,h,d,c,m)=>{
      quad(P(-a,0,d),P(a,0,d),P(a,h,d),P(-a,h,d),c,m);
      triangle(P(-a,h,d),P(a,h,d),P(0,h+a*1.35,d),c,m)
     };
     pane(.61,1.78,.07,pitch,-3);pane(.43,1.69,.13,(j+t)%3?'#efa349':'#5b5046',-3.8);
     for(const f of [-1,1]){
      rod(P(.59*f,-.1,.19),P(.59*f,1.8,.19),.142,.12,cream,-2,6);
      rod(P(.59*f,1.8,.19),P(0,2.61,.19),.12,.16,cream,-2,6)
     }
     rod(P(0,0,.16),P(0,2.26,.16),.044,.048,pitch,-3,4);
     rod(P(-.47,1.15,.16),P(.47,1.15,.16),.045,.045,pitch,-3,4);
     block(s*x,y-.16,z+side*2.23,.89,.21,.24,cream)
    }
    const B=(u,h,d)=>wall(x+u,h,d);
    rod(B(0,10.53,.26),B(0,12.35,1.42),.18,.21,pitch,-3,6);
    rod(B(0,12.35,1.42),B(0,13.7,1.42),.102,.12,pitch,-3,6);
    if(j%2===0)scenery.lantern(B,0,12.38,1.49,1.17)
   }
   for(const h of [12.23,13.48])rod(wall(14.7,h,1.43),wall(25.41,h,1.43),.136,.124,pitch,-3,6);
   for(let j=0;j<16;j++){
    const u=14.8+j*.66;
    quad(wall(u,12.29,.15),wall(u+.656,12.29,.15),wall(u+.656,12.29,1.55),wall(u,12.29,1.55),j%3?pitch:'#593b29',-3);
    quad(wall(u,14.32,0),wall(u+.656,14.32,0),wall(u+.656,13.67,1.81),wall(u,13.67,1.81),'#324557',-3.2)
   }
  }
  block(0,0,z+26*t,30,18,2,ash);
  block(0,17,z+29*t,12,12,4,shade);
  turret(0,z+36*t,37,7,t);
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
   block(i*3.2,.008,z+12*t,1.55,.018,10,'#99948b',-2)
  }
  for(let k=start;k<idx;k+=10)geometry[k]+=t*worldLand.keepX;
  for(let k=f;k<standards.length;k++)standards[k][0]+=t*worldLand.keepX;
  for(let k=b;k<beacons.length;k++)beacons[k][0]+=t*worldLand.keepX;
  for(const center of worldLand.bridges||crossings){
   const zz=21*t;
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
function reedBed(x,z,seed){
 const S=i=>scenery.sample(i,seed);
 for(let j=0;j<10;j++){
  const a=j*2.4,r=.54*S(j),u=x+cos(a)*r,v=z+sin(a)*r,h=.27+.64*S(j+11);
  const dx=.043*cos(a),dz=.043*sin(a),k=.03+.33*S(j+26);
  const P=(w,y)=>[u+w*dx+y*y*k,h*y-.02,v+w*dz+y*y*dz*7];
  const tint=j%3?'#74844a':'#b2aa65';
  quad(P(-1,0),P(1,0),P(.66,.6),P(-.66,.6),tint,-.32);
  triangle(P(-.66,.6),P(.66,.6),P(0,1),tint,-.32);
  if(j%5===0){
   const top=[u+.14,h+.14,v+.02];
   rod([u,0,v],top,.013,.009,'#8c8350',-3,3);
   rod(top,[u+.17,h+.32,v+.02],.027,.018,'#77432b',-3,4)
  }
 }
 scenery.tuft(x,.012,z,.78,.53,seed);
 scenery.tuft(x+.48,0,z+.22,.56,.35,seed+1,true)
}
function wilds(){
 // Detached clusters preserve stretches of open gravel between the reeds.
 for(const [x,z,u,v] of worldLand.lakes||[]){
  for(let j=0;j<43;j++){
   const a=TAU*(j+.63*scenery.sample(j,x))/43,S=i=>scenery.sample(i+j*31,z);
   const at=(t,r)=>[x+cos(t)*(u+r),z+sin(t)*(v+r)];
   const [X,Z]=at(a,.68*S(0)-.29);
   if(S(1)>.34)reedBed(X,Z,j+x);
   if(S(2)<.26)continue;
   for(let k=0;k<4;k++){
    const [A,B]=at(a+.031*k,-1.23+S(k+4)*1.71);
    const radius=(.23+.71*S(k+9))*(1-.19*k);
    scenery.crag(A,B,radius,radius*(.23+.47*S(k+16)),x+j+k,k%2?'#6d6962':'#646461',6)
   }
  }
  for(let j=0;j<112;j++){
   const a=j*2.4,r=.89+.21*sin(j*9.8),X=x+cos(a)*u*r,Z=z+sin(a)*v*r;
   if(r<.97&&j%3===0){
    rod([X,.018,Z],[X,.037,Z],.34,.32,'#42715a',-.21,9);
    for(let k=0;k<6;k++)rod([X,.038,Z],[X+.15*cos(k),.18,Z+.15*sin(k)],.08,.015,j%2?'#ec8da4':'#ffdd98',-.21,4)
   }
  }
 }
 return idx/10
}
// Shared vertices give continuous lighting across patches. The whole playable
// surface fits in a single WebGL 1 index buffer without 32-bit index support.
function valleySurface(){
 const {stride:n,pitch:step,edge,relief}=worldLand.terrain,g=relief();
 const vertices=gl.createBuffer(),indices=gl.createBuffer();
 if(n*n>65535)throw Error('Relief index overflow');
 const mesh=new Float32Array(n*n*10),faces=new Uint16Array((n-1)**2*6);
 let end=0;
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=j*n+i,y=g[k],x=i*step-edge,z=j*step-edge,ptr=k*10;
  // The spare colour channels store local concavity and the slope of the
  // underlying triangle. Retain creases when the interpolated normal softens.
  const l=g[k-1]||0,r=g[k+1]||0,b=g[k-n]||0,t=g[k+n]||0;
  const nx=(l-r)/(2*step),nz=(b-t)/(2*step);
  const cavity=Math.max(0,Math.min(1,((l+r+b+t)*.25-y)*2.8));
  mesh.set([x,y,z,nx,1,nz,cavity,Math.sqrt(nx*nx+nz*nz),0,-1],ptr);
  if(i+1<n&&j+1<n){
   faces[end++]=k;faces[end++]=k+n+1;faces[end++]=k+1;
   faces[end++]=k;faces[end++]=k+n;faces[end++]=k+n+1
  }
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,vertices);gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,faces,gl.STATIC_DRAW);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,faceBuffer);
 return ()=>{
  bindGeometry(vertices);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
  gl.drawElements(gl.TRIANGLES,end,gl.UNSIGNED_SHORT,0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,faceBuffer)
 }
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
 const surface=valleySurface();
 // Broken stone compass roses with twin signal spires. All four approaches stay clear.
 for(const {x,z} of worldLand.overlooks||[]){
  const y=worldLand.rise(x,z),ink=hues(Math.sign(z)),gold='#daa458';
  rod([x,y-.24,z],[x,y+.025,z],4,3.85,'#82786c',-2,32);
  for(let i=0;i<32;i++){
   const a=i*Math.PI/16,u=cos(a),v=sin(a),r=i%8?1.62:2.96;
   const at=(d,h,w)=>[x+u*d-v*w,y+h,z+v*d+u*w];
   rod(at(3.53,.06,-.32),at(3.53,.06,.32),.052,.052,gold,-3,5);
   if(i%4)continue;
   triangle(at(0,.08,0),at(.63,.08,.35),at(r,.08,0),gold,-3);
   triangle(at(0,.08,0),at(r,.08,0),at(.63,.08,-.35),ink[0],-3)
  }
  for(const t of [-1,1]){
   const u=x+t*2.5,v=z-t*2.5;
   const post=(b,h,r,R,c,g=-2)=>rod([u,y+b,v],[u,y+b+h,v],r,R,c,g,8);
   post(-.32,.76,.64,.48,'#534c50');post(.44,2.12,.41,.26,'#c6b38d');
   post(2.56,.16,.48,.51,gold,-3);post(2.72,.62,.27,.04,ink[2],1.8);
   for(const k of [-1,1])rod([u+k*.34,y+2.7,v],[u+k*.22,y+3.58,v],.084,.01,gold,-3,6)
  }
 }
 const first=idx/10;
 for(const {x,z} of worldLand.outposts||[])standards.push([x,z,23,Math.sign(z),1.27]);
 masonry();riverCrossings();const grassStart=wilds();
 if(idx>geometry.length)throw Error('Valley mesh overflow');
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,geometry.subarray(0,idx),gl.STATIC_DRAW);
 const scene=staticRanges(buffer,idx/10,grassStart,111);
 gl.uniform1f(uniformFor(prog,'valleyPass'),1);
 passShadow=bakeShadows(buffer,first,idx/10,()=>{surface();realmDraw?.bake()});
 gl.uniform1f(uniformFor(prog,'valleyPass'),0);
 gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,arenaShadow);
 drawValley=(reflected=false)=>{surface();scene(reflected);if(!scouting&&w.war?.open)realmDraw?.(reflected)};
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
 const start=idx,mask=detailMask(t*worldLand.keepX,6.5,t*(valley.gate-1.25),6.5,7,3.5);
 let entry=gateMeshes.get(id);
 if(!entry||entry.pattern!==pattern){
  const lights=[];
  if(entry?.buffer)gl.deleteBuffer(entry.buffer);
  gateShape(t,ally,q,lights);
  for(let k=start;k<idx;k+=10)geometry[k]+=t*worldLand.keepX;
  for(const p of lights)p[0]+=t*worldLand.keepX;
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
  rod([x+.36*t,y,z],[x+.36*t+.024,y+.1,z],.034*(1-t),0,'#9fffee',1.5,3)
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
  // A low bed of coals casts the shadow. Flare and embers are transparent
  // and are emitted after the opaque casters in finish().
  rod([x,y,z],[x+a*.055,y+.12+.045*a,z],.44,.24,'#ff8425',1.19,7);
  recordDetail(start,mask)
  }
  halo([x,y+.4,z],2.15,'#ff8423',.64+a*.1)
 }
}
function scoutValley(){
 const t=allegiance||1;
 camera((worldLand.keepX+15)*t,12,t*valley.gate,(t===1?0:Math.PI)+.18+.065*sin(time*.22),.06,59);
 warDetails(0);shadowCount=idx;finish()
}
let boomReach=Infinity;
function wallDistance(d,a,offset,y,dt,heading){
 const dx=-sin(heading)*cos(a)-cos(yaw)*offset/d;
 const dz=-cos(heading)*cos(a)+sin(yaw)*offset/d;
 const safe=cameraClearance(me.x,me.z,dx,dz,d,y,sin(a),me.team);
 boomReach=boomReach>=safe?safe:boomReach+(safe-boomReach)*(1-Math.exp(-dt*6));
 return boomReach
}
function distantFighter(p){
 if(p===me||dist(me,p)<62&&idx<11000000&&humanFloats<1260000&&humanCount<900000)return false;
 if(idx<11800000&&!p.dead){
  const [body,armor]=hues(p.team),{x,z}=p;
  const base=idx;
  const stride=p.run?.31*sin(time*14+p.id):0;
  for(const s of [-1,1])rod([x+s*.15,0,z+s*stride],[x,.93,z],.09,.134,body,-3,5);
  rod([x,.74,z],[x,1.57,z],.17,.31,armor,-3,6);
  rod([x,1.57,z],[x,1.85,z],.15,.105,'#a69681',0,6);
  const y=floorY(p);if(y)for(let i=base+1;i<idx;i+=10)geometry[i]+=y
 }
 return true
}

// Crowned decks share the server's walkable footprint and height function.
const mills=[];
// Fallen sky gates stand entirely within the deep-water collision footprints.
function skyGates(){
 for(const [x,z,rx] of worldLand.lakes||[]){
  const tall=rx>24,s=tall?1:.68,turn=(tall?.33:-.64)*Math.sign(z);
  const stone=tall?'#62747a':'#846d70',metal='#bf904e',gem=tall?'#73efd9':'#ffaf73';
  const at=(a,h,d=0)=>[x+s*(a*cos(turn)-d*sin(turn)),s*h,z+s*(a*sin(turn)+d*cos(turn))];
  const post=(a,h,d,r,R,l,c,m=-2)=>rod(at(a,h,d),at(a,h+l,d),s*r,s*R,c,m,8);
  for(const k of [-1,1]){
   const a=9*k;
   post(a,-.5,0,3.6,2.6,2.2,stone);
   post(a,1.7,0,2.26,1.36,10,stone);
   for(const h of [2,3,10,11.4])post(a,h,0,h<5?2.46:1.93,h<5?2.38:2,.37,metal,-3);
   for(const d of [-1,1]){
    rod(at(a,3.3,2*d),at(a,9.9,1.5*d),s*.16,s*.11,gem,1.23,6);
    post(a,1.3,3*d,.86,.76,.5,metal,-3);
    post(a,1.8,3*d,.7,0,2.4,gem,1.25)
   }
   post(a,11.8,0,1.52,.85,4.3,stone);
   post(a,16.1,0,.96,0,4.5,metal,-3);
   // Broken piers trail away from the main span.
   for(let i=0;i<3;i++){
    const d=(i-1)*5.1,h=2.7+3.2*(1+sin(i*7+x*k));
    post(k*(14+i),-.3,d,1.66,1.1,h,stone);
    post(k*(14+i),h-.3,d,1.34,1.26,.42,metal,-3)
   }
  }
  for(let j=0;j<24;j++){
   if(!tall&&j>=7&&j<14)continue;
   const a=j*Math.PI/24+.005,b=(j+1)*Math.PI/24-.005;
   const P=(angle,r,d)=>at(r*cos(angle),11.6+r*sin(angle),d);
   for(const side of [-1,1]){
    const d=side*1.24;
    quad(P(a,8,d),P(b,8,d),P(b,10,d),P(a,10,d),j%3?stone:'#b3a993',-2);
    quad(P(a,8.23,d*1.02),P(b,8.23,d*1.02),P(b,8.42,d*1.02),P(a,8.42,d*1.02),metal,-3);
    quad(P(a,8,-d),P(a,8,d),P(a,10,d),P(a,10,-d),stone,-2)
   }
   for(const r of [8,10])quad(P(a,r,1.24),P(b,r,1.24),P(b,r,-1.24),P(a,r,-1.24),stone,-2);
   if(j%3===1)rod(P(a,10,0),P(a,12.3,0),.47*s,0,metal,-3,5)
  }
  // Separate jets arc outward from the lip and split near the pool.
  if(tall){
   for(let i=-11;i<=11;i++){
    const speed=.68+scenery.sample(i,x)*1.46;
    const P=(k,t)=>at((i+k)*(.26+.21*t*t)+.16*t*sin(i),19.82-19.81*t*t,
     .31*sin(i*2)+speed*t+.12*k);
    for(let j=0;j<7;j++){
     const a=j/7,b=(j+1)/7;
     quad(P(-.56,a),P(.56,a),P(.56,b),P(-.56,b),gem,-4.25)
    }
   }
  }
 }
}
// Broken bronze zodiac above the stone crossing. The footing is in the river.
function crownSpan(){
 const bronze='#b77939',edge='#f2c478',slate='#384653';
 const P=(a,r,d=0)=>[cos(a)*r,1.6+sin(a)*r,d];
 for(const side of [-1,1]){
  const x=side*13.5;
  for(const [y,h,r,R,c] of [[-.6,2.1,3,2.6,slate],[1.5,.4,2.8,2.8,bronze],[1.9,4.5,2.3,1.6,slate],[6.4,.48,2,2,edge],[6.88,7,1.7,0,slate]])
   rod([x,y,0],[x,y+h,0],r,R,c,-2,8);
  for(const z of [-1.72,1.72])rod([x,2,z],[x,6.38,z],.18,.14,edge,1.4,6)
 }
 for(let i=0;i<36;i++){
  const a=i*Math.PI/36,b=(i+1)*Math.PI/36;
  if(i===6||i===29||i===17||i===18)continue;
  for(const z of [-.78,.78]){
   quad(P(a,12,z),P(a,13.6,z),P(b,13.6,z),P(b,12,z),i%3?slate:bronze,-2);
   for(const r of [12.05,13.52])rod(P(a,r,z),P(b,r,z),.11,.11,edge,-3,5);
   const middle=(a+b)/2;
   rod(P(middle,12.52,z*1.13),P(middle,13.16,z*1.13),.14,.03,'#ffe6a0',1.32,5)
  }
  for(const r of [12,13.6])quad(P(a,r,-.78),P(a,r,.78),P(b,r,.78),P(b,r,-.78),slate,-2);
  if(i%2===0)rod(P(a,13.52),P(a,15.5+4*sin(a)**6),.53,0,bronze,-3,6)
 }
 for(const k of [-1,1])for(const d of [-1,1]){
  for(let i=0;i<14;i++){
   const C=j=>[k*(5.7+6.2*j/14),13.2-6.8*j/14-1.47*sin(j*Math.PI/14),d*.9];
   rod(C(i),C(i+1),.07,.07,bronze,-3,4);
   if(i%4===1){
    const [x,y,z]=C(i);
    rod([x,y,z],[x,y-.84,z],.038,.038,bronze,-3,4);
    rod([x,y-.84,z],[x,y-1.63,z],.23,.04,'#ffe28b',1.7,5)
   }
  }
 }
}
function skyStar(){
 const point=w.contest.find(b=>b.star);
 if(!point)return;
 const x=point.x,ink=point.clash?'#ff9253':bridgeInk(point.owner);
 const y=(x?8.6:9.3)+.24*sin(time*1.58),r=x?2.35:2.96;
 const a=time*.43;
 for(let i=0;i<2;i++){
  const tilt=i?-.63:.63;
  const at=u=>[x+r*cos(u)*cos(tilt),y+r*sin(u),r*cos(u)*sin(tilt)];
  for(let j=0;j<32;j++){
   const u=j*TAU/32+a*(i?-1:1);
   if(j%8<7)rod(at(u),at(u+TAU/32),.102,.102,i?'#ffd180':ink,1.12,4);
   if(!(j%8)){
    const p=at(u);
    shard([p[0],p[1]-.55,p[2]],[p[0],p[1]+.55,p[2]],.37,ink,1,a)
   }
  }
 }
 shard([x,y-r*.78,0],[x,y+r*.8,0],r*.45,ink,1,a);
 halo([x,y,0],r*2.4,ink,.72);
 if(hypot(x-me.x,me.z)<65)for(let i=0;i<22;i++){
  const u=(time*.28+i/22)%1,v=a*3+i*2.4,h=2+(y-2)*u,k=(x?3:5.7)*(1-u);
  const p=[x+cos(v)*k,h,k*sin(v)];
  rod(p,[p[0],h+.21,p[2]],.05,0,ink,1.8,3)
 }
}
function riverCrossings(){
 crownSpan();
 skyGates();
 const wood='#78422a',brass='#d59c4f',limestone='#ada290';
 for(const x of worldLand.bridges||crossings){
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
 for(let j=-100;j<=100;j++)for(const bank of [-1,1]){
  const x=j*2+sin(j*87+bank*3);
  if((worldLand.bridges||crossings).some(b=>Math.abs(x-b)<(b?6:9)))continue;
  const z=bank*((worldLand.bank?.(x)||8)-.46);
  const seed=j+bank*313,density=scenery.sample(seed);
  if(density>.46){
   const r=.34+.78*scenery.sample(seed,6);
   scenery.crag(x,z,r,r*(.24+.35*density),seed,'#69665c',7);
   scenery.crag(x+.64,z+.57*bank,r*.45,r*.18,seed+1,'#928579',5)
  }
  if(density<.33||density>.91)reedBed(x-.26,z+.57*bank,seed)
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
  if(Math.abs(me.z)>96||Math.abs(me.x-x)>120)continue;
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
