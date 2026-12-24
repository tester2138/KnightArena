// Keep the bounded atlas resident across camera rotations and tile crossings.
let realmDraw,realmKey,realmBuffer,realmRelease;
function prepareTerritories(){
 const sites=w.war.lairs,key=JSON.stringify(sites);
 if(realmKey===key)return;
 realmRelease?.();
 const parcels=[];
 if(!realmBuffer)realmBuffer=gl.createBuffer();
 let seed=110971;
 const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const column=(x,z,y,h,r,R,c,g=-2,n=7)=>rod([x,y,z],[x,y+h,z],r,R,c,g,n);
 const icon=(x,z,y,h,r,c,g)=>{
  column(x,z,y,h*.46,0,r,c,g,5);column(x,z,y+h*.46,h*.54,r,0,c,g,5)
 };
 const polar=(a,r,x,z,y)=>[x+cos(a)*r,y,z+sin(a)*r];
 function grass(x,z,h,angle,tint,tuft,bottom=0){
  const dx=cos(angle)*h,dz=sin(angle)*h;
  const pt=(i,j)=>vertex([x+(2*i-1)*dx,bottom-.04+j*h,z+(2*i-1)*dz],[.004+i*.492,.004+tuft*.5+(1-j)*.492,tint],[1,1,1],tuft?-6:-7);
  pt(0,0);pt(1,0);pt(1,1);pt(1,1);pt(0,1);pt(0,0)
 }
 function shrine(x,z,b){
  const {id,light,base,trim}=b;
  const marble=id===5?'#c2e6fc':id===4||id===6?'#d0ad76':id===1?'#678a7f':'#64556a';
  const P=(a,r,y)=>polar(a,r,x,z,y);
  // A celestial instrument suspended above the eclipse court. The lowest
  // orbit clears the chase camera and the largest boss's attack silhouette.
  if(id===10){
   for(let j=0;j<3;j++){
    const tilt=j*TAU/3;
    const orbit=t=>P(tilt+Math.atan2(sin(t)*.53,cos(t)),11*hypot(cos(t),.53*sin(t)),23+9*sin(t));
    for(let k=0;k<48;k++){
     const t=TAU*k/48,A=orbit(t);
     rod(A,orbit(t+TAU/48),.21,.21,k%4?trim:'#d6aa70',-.18,5);
     if(k%8===0)icon(A[0],A[2],A[1]-.86,1.72,.45,light,.98)
    }
   }
   lathe([x,18,z],[x,28,z],Array.from({length:17},(_,j)=>[j/16,5*sin(j*Math.PI/16)]),'#181631',24,-.25);
   column(x,z,22.88,.24,5.16,5.16,light,1.18,32)
  }
  for(const r of [12.8,13.2,17.8,19.8])ring(x,z,r,r===13.2?light:trim,.047,108,r>17?.14:.081);
  for(let i=0;i<40;i++){
   const a=TAU*i/40;
   const col=i%2?trim:light;
   quad(P(a-.068,14,.037),P(a+.068,14,.037),P(a+.072,17.6,.037),P(a-.072,17.6,.037),marble,-2);
   for(const s of [-1,1]){
    const u=P(a,14.7,.066),m=P(a+s*.034,16.3,.071);
    rod(u,m,.062,.071,col,.87,3);rod(m,P(a,17.11,.066),.059,.081,col,.87,3)
   }
  }
  let i=0;
  for(const [u,v,a] of Wilds.pillars(x,z)){
   const h=5+(i++%2?2:7)+roll()*1.8;
   column(u,v,-.34,1.1,1.37,1.12,marble);
   column(u,v,.72,h-.72,.81,.55,base);
   for(const k of [.91,h-.57,h])column(u,v,k,.23,.98,.98,trim,0);
   column(u,v,h+.23,1,.76,.36,marble);
   icon(u,v,h+1.31,2.63,.53,light,1.2);
   // Crowns are built above existing collision pillars. Preserve the open
   // routes between them, and keep the ground free for combat warnings.
   const tip=(w,y,d=0)=>[u-w*sin(a)+d*cos(a),h+y,v+w*cos(a)+d*sin(a)];
   if(id===1){
    for(const s of [-1,1]){
     let stem=tip(0,.5);
     for(let j=1;j<=5;j++){
      const end=tip(s*(.44*j+sin(j*.62)),.64+j*.89,-.31*j);
      rod(stem,end,.39-.064*j,.33-.064*j,'#bf9960',-3,6);
      if(j<5)rod(end,tip(s*.58*j,j+2.1,-.27*j),.16,.009,'#ffe2b7',-3,5);
      stem=end
     }
    }
   }else if(id===2){
    // Catenary silk and hanging cocoons across alternating high bays.
    const silk=(f,k)=>P(a+f*Math.PI/4,18-1.21*sin(Math.PI*f),9+k-2.39*sin(Math.PI*f));
    for(let j=0;j<8;j++){
     const f=j/8;
     for(const k of [0,1.2,2.4])rod(silk(f,k),silk(f+.125,k),.04,.04,'#c2b4d6',-.18,3);
     rod(silk(f,0),silk(f+.125,2.4),.03,.03,'#b99cae',-.18,3)
    }
    const A=silk(.5,0);
    lathe(plus(A,[0,-1.84,0]),A,[[0,.02],[.35,.48],[.58,.42],[1,.04]],'#ad95aa',6,-.28)
   }else if(id===3||id===9){
    for(let j=-2;j<=2;j++){
     const rise=id===9?9-1.75*Math.abs(j):4.5-1.1*Math.abs(j);
     const end=tip(j*1.2,rise,.3*rise);
     rod(tip(j*.28,.77),end,.53,.04,id===9?'#403337':'#6a4943',-3.4,5);
     rod(tip(j*.3,.77,-.38),end,.092,.024,light,1.18,4)
    }
   }else if(id===5){
    for(let j=-3;j<=3;j++){
     const y=2.7+scenery.sample(j,i)*6;
     const at=f=>tip(j*(.32+f*.59),.71+y*f,-f*f*1.75);
     rod(at(0),at(.71),.54,.36,j%2?'#5497c7':'#9ed7ec',-.17,5);
     rod(at(.71),at(1),.36,0,'#c8f5ff',.71,5);
     rod(tip(j*.46,-.38,-.38),tip(j*.58,-1.39-y*.39,-.58),.21,0,'#99cee4',-.17,4)
    }
   }else if(id===6||id===7||id===4){
    const crest=(t,r)=>tip(cos(t)*r,3+sin(t)*r);
    for(let j=0;j<20;j++){
     const t=j*TAU/20;
     rod(crest(t,1.93),crest(t+TAU/20,1.93),.124,.124,trim,-.17,5);
     if(id===6||id===4&&j%5===0)
      triangle(crest(t,2),crest(t+.29,2),crest(t+.15,2.5+(j%2)*1.19),trim,-.17);
     if(id===7&&Math.abs(sin(t))<.82)
      rod(crest(t,1.93),tip(4.55*Math.sign(cos(t)),3.8+3*sin(t)),.31,.04,trim,-.17,5)
    }
   }else if(id===8){
    for(let j=0;j<12;j++){
     const coil=t=>tip(1.08*cos(t*.46),.2+t*.38,1.08*sin(t*.46));
     rod(coil(j),coil(j+1),.29,.26,trim,-.21,6);
     if(j%2)rod(coil(j),plus(coil(j),[0,.79,0]),.15,0,light,.57,5)
    }
   }
   for(const s of [-1,1]){
    const U=P(a+.021*s,21.3,1.74),V=P(a+.021*s,21.41,h-.74);
    rod(U,V,.06,.04,light,.95,4)
   }
   if(id===5||id===6||id===7){
    const A=(k,r)=>P(a+TAU/16*(1+cos(k)),18,h+.04+sin(k)*r);
    for(let k=0;k<12;k++)rod(A(k*TAU/24,6),A((k+1)*TAU/24,6),.7,.7,marble,-2,6)
   }else if(id===3||id===4||id===8||id===9){
    const m=P(a,19,h+2.35);rod([u,h,v],m,.86,.43,marble);
    rod(m,P(a,16,h+2.97),.45,0,'#ebd9b4')
   }else{
    const A=P(a-.073,18,h*.68),B=P(a+.073,18,h*.68);
    rod(A,B,.21,.21,trim);
    for(const s of [-1,1])triangle([u,h*.68,v],s>0?A:B,P(a+.074*s,18,h*.22),base)
   }

  }
 }
 function landmark(x,z,b,heavy){

  const stone=heavy?'#51454b':'#776952',brass='#dca767';
  const h=heavy?12:4.3;
  for(let i=0;i<3;i++)column(x,z,i*.43,.43,2.91-i*.46,2.74-i*.46,stone,-2,8);
  column(x,z,1.2,h,1.77,1.44,stone,-2,8);
  for(let k=0;k<5;k++)column(x,z,1.28+k*h*.24,.17,1.94-k*.08,1.94-k*.08,brass,-2,8);
  column(x,z,h+1,.54,1.51,2.38,brass);
  column(x,z,h+1.54,.65,2.42,2.32,stone);
  if(heavy){
   for(let i=0;i<8;i++){
    const a=TAU*i/8,u=x+1.81*cos(a),v=z+1.81*sin(a);
    column(u,v,h+2,1.27,.56,.48,stone,0,5);
    rod([u,1.28,v],[u,h+1,v],.16,.09,brass,-2,5)
   }
   // Lantern gallery, inset windows, copper eaves and a wind-torn standard.
   const team=Math.sign(z),glass=team>0?'#94efff':'#ffc072';
   for(let i=0;i<8;i++){
    const a=(i+.5)*TAU/8;
    const point=(r,y,w=0)=>[x+cos(a)*r-sin(a)*w,y,z+sin(a)*r+cos(a)*w];
    for(const y of [4.1,8.9]){
     const r=y<6?1.72:1.57;
     const pane=(w,b,d,col,g)=>{
      const P=(u,v)=>point(r+d,y+v,u);
      quad(P(-w,0),P(w,0),P(w,b),P(-w,b),col,g);
      triangle(P(-w,b),P(w,b),P(0,b+w*1.42),col,g)
     };
     pane(.29,1.29,0,'#312b32',-3);pane(.14,1.1,.03,glass,1.22)
    }
    rod(point(1.35,h+2),point(1.35,h+5),.13,.09,brass,-3,6);
    rod(point(1.35,h+4),point(1.35,h+5,.53),.061,.08,brass,-3,4)
   }
   icon(x,z,h+2.42,2.32,.77,glass,1.65);
   column(x,z,h+4.93,.25,2.29,2.27,brass,-3,8);
   column(x,z,h+5.18,2.82,2.23,.15,team>0?'#274968':'#78353c',-3,8);
   column(x,z,h+7.9,3.28,.105,.062,brass);
   icon(x,z,h+11.1,.75,.23,brass,.52)
  }else icon(x,z,h+2.3,2.82,.8,b.light,1.56);

 }
 function layTile(i,j,buffer){
  idx=0;
  const X=i*96,Z=j*96,x=X+48,z=Z+48;
  seed=(Math.imul(i,219899)+Math.imul(j,827687)+3011087)>>>0;
  for(let u=X;u<X+96;u+=4)for(let v=Z;v<Z+96;v+=4)
   if(u< -96||u>=96||v< -160||v>=160)quad([u,0,v],[u+4,0,v],[u+4,0,v+4],[u,0,v+4],dark,-1);
  // Beyond the playable 400 m square, build two differently scaled mountain
  // chains. Low foothills sit in front of the snow line, separated by mist.
  for(const flip of [false,true]){
   const axis=flip?z:x;
   if(Math.abs(axis)<200)continue;
   for(let k=0;k<13;k++){
    const far=k<4,s=Math.sign(axis);
    const u=(flip?X:Z)+96*(far?(k+roll())/4:(k-4+roll())/9);
    const v=s*(far?268+roll()*24:218+roll()*9);
    const radius=far?33+12*roll():9+6*roll();
    const height=far?34+27*roll()+43*Math.pow(cos(u*.024+s),4):7+19*roll();
    const a=flip?u:v,b=flip?v:u;
    scenery.crag(a,b,radius,height,k+u,far?'#766e67':'#4b5048',far?16:9)
   }
   for(let k=0;k<58;k++){
    const u=(flip?X:Z)+roll()*96,v=Math.sign(axis)*(205+roll()*13);
    scenery.fir(flip?u:v,flip?v:u,4+roll()**2*13,u,.65+.36*roll())
   }
  }
  const site=sites.reduce((a,q)=>hypot(q.x-x,q.z-z)<hypot(a.x-x,a.z-z)?q:a);
  const b=Wilds.get(sites.indexOf(site)+1);
  const owns=(u,v)=>u>=X&&u<X+96&&v>=Z&&v<Z+96;
  for(const {x:u,z:v} of Wilds.outposts)if(owns(u,v))landmark(u,v,b,true);
  for(const [u,v,h] of Wilds.woods)if(owns(u,v)){
   if(v< -65||sin(u+v)>.46)scenery.fir(u,v,h,u+v,.84+roll()*.34);
   else scenery.broadleaf(u,v,h,u+v);
   for(let j=0;j<15;j++){
    const t=j*2.4,r=.48+roll()*2;
    scenery.tuft(u+r*cos(t),0,v+r*sin(t),.48,.25+.5*roll(),t,j%4===0)
   }
  }
  const hardEnd=idx/10;
  // Grass grows in patches. Keep the expensive blade layer out of far and
  // reflected draws, and leave the bridge lanes and attack telegraphs clear.
  const clear=(u,v)=>Math.abs(u)>199||Math.abs(v)>199||Wilds.water(u,v)||Math.abs(v)<12||Math.abs(u)<4||
    Math.abs(Math.abs(u)-146)<5||Math.abs(Math.abs(v)-120)<5||Math.abs(v)>144&&u*v>0&&Math.abs(u)>110||
    Math.abs(Math.abs(u)-32)<5&&Math.abs(v)<78||sites.some(a=>hypot(a.x-u,a.z-v)<21);
  for(let k=0;k<495;k++){
   const a=X+roll()*96,v=Z+roll()*96;
   if(clear(a,v)||Wilds.rise(a,v)>3.1)continue;
   const size=.24+roll()*.49;
   for(let m=0;m<4;m++){
    const u=a+1.8*cos(m*2.4)*roll(),w=v+1.8*sin(m*2.4)*roll();
    if(m&&clear(u,w))continue;
    const h=size*(.53+roll()*.66);
    grass(u,w,h,roll()*TAU,roll(),1,Wilds.rise(u,w))
   }
  }
  if(idx>geometry.length)throw Error('Terrain tile overflow');
  if(idx){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,geometry.subarray(0,idx),gl.STATIC_DRAW)}
  return {i,j,x,z,buffer,start:0,hardEnd,end:idx/10}
 }
 idx=0;
 sites.forEach(({x,z},i)=>{
  const start=idx/10;
  shrine(x,z,Wilds.get(i+1));
  parcels.push({x,z,start,end:idx/10})
 });
 if(idx>geometry.length)throw Error('World mesh overflow');
 gl.bindBuffer(gl.ARRAY_BUFFER,realmBuffer);gl.bufferData(gl.ARRAY_BUFFER,geometry.subarray(0,idx),gl.STATIC_DRAW);
 realmKey=key;idx=0;
 const cache=new Map();
 realmRelease=()=>{
  for(const {buffer} of cache.values())gl.deleteBuffer(buffer);
  cache.clear()
 };
 function stream(){
  if(cache.size===36)return;
  const prior=geometry,count=idx;
  try{
   geometry=new Float32Array(720000);
   for(let i=-3;i<3;i++)for(let j=-3;j<3;j++)
    cache.set(i*128+j,layTile(i,j,gl.createBuffer()))
  }finally{geometry=prior;idx=count}
 }
 realmDraw=(reflected=false)=>{
  stream();
  function drawCell(cell){
   const dx=cell.x-eye[0],dz=cell.z-eye[2];
   if(dx*fw[0]+dz*fw[2]<-92)return;
   const skipGrass=reflected||Math.abs(dx)>130||Math.abs(dz)>130;
   const n=(skipGrass&&cell.hardEnd!=null?cell.hardEnd:cell.end)-cell.start;
   if(!n)return;
   bindGeometry(cell.buffer||realmBuffer);
   gl.drawArrays(gl.TRIANGLES,cell.start,n)
  }
  for(const cell of parcels)drawCell(cell);
  for(const cell of cache.values())drawCell(cell)
 };
 realmDraw.cacheSize=()=>cache.size;
 realmDraw.stream=stream;
 realmDraw.bake=()=>{
  stream();
  draw(realmBuffer,parcels[parcels.length-1].end);
  for(const cell of cache.values())if(cell.hardEnd)draw(cell.buffer,cell.hardEnd)
 }
}
function drawWilds(){
 skyStar();
 // Signal fires flare above nearby battles without revealing individual positions.
 for(const {x,z} of Wilds.outposts){
  if(hypot(x-eye[0],z-eye[2])>138)continue;
  const engaged=w.players.some(p=>p.kind<2&&p.threatTime&&!p.dead&&(p.x-x)**2+(p.z-z)**2<38*38);
  const color=engaged?'#ff913b':z>0?'#8eeaff':'#ffcc79';
  halo([x,15.6,z],engaged?5.4:2.8,color,.5+.09*sin(time*4+x));
  if(engaged)for(let i=0;i<14;i++){
   const u=(time*.43+i/14)%1,a=i*2.4+time;
   const v=[x+cos(a)*(1.46+u),14.8+u*7,z+sin(a)*(1.46+u)];
   rod(v,[v[0]+.1,v[1]+.35,v[2]],.092*(1-u),0,color,1.75,4)
  }
 }
 for(const q of w.players){
  if(q.kind>=4&&(q.x-eye[0])*fw[0]+(q.z-eye[2])*fw[2]<-18)continue;
  if(q.kind===5){
   const d=dist(me,q);
   const base=idx;
   if(d<96&&(!q.dead||q.dead>46.45)&&idx<13500000)mythic(q,d);
   const y=Wilds.rise(q.x,q.z);if(y)for(let i=base+1;i<idx;i+=10)geometry[i]+=y;
   continue
  }
  if(q.kind!==4)continue;
  const d=dist(me,q);
  if(d>117)continue;
  const b=Wilds.get(q.beast),a=w.war.lairs[q.beast-1];
  if((!q.dead||q.dead>50+16*q.beast-1.55)&&idx<13500000)mythic(q,d);
  for(let i=0;i<8;i++){
   const u=(i+.5)*TAU/8,x=a.x+18*cos(u),z=a.z+18*sin(u);
   if((x-eye[0])*fw[0]+(z-eye[2])*fw[2]>22)halo([x,i%3===1?14.5:8,z],3.2,b.light,.44)
  }
  if(q.dead){
   ring(a.x,a.z,3.1,b.light,.05,64,.1);
   for(let i=0;i<12;i++){
    const t=i*TAU/12+time;
    rod([a.x+cos(t)*2,.12,a.z+sin(t)*2],[a.x+cos(t)*1.5,2+sin(t+time),a.z+sin(t)*1.5],.13,0,b.light,.99)
   }
  }
 }
}
