// One world and one coordinate space. Keep the ten landmarks resident and
// a bounded window of deterministic terrain in GPU memory, with a spare ring
// prefetched one tile per frame. No scene transitions on a road crossing.
let realmDraw,realmKey,realmBuffer,realmRelease;
function prepareTerritories(){
 const sites=w.war.lairs,key=JSON.stringify(sites);
 if(realmKey===key)return;
 realmRelease?.();
 const parcels=[];
 let obstructions;
 function obstruct(start,x,z,radius){
  obstructions.push({start,end:idx/10,x,z,radius})
 }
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
   const start=idx/10,h=5+(i++%2?2:7)+roll()*1.8;
   column(u,v,-.34,1.1,1.37,1.12,marble);
   column(u,v,.72,h-.72,.81,.55,base);
   for(const k of [.91,h-.57,h])column(u,v,k,.23,.98,.98,trim,0);
   column(u,v,h+.23,1,.76,.36,marble);
   icon(u,v,h+1.31,2.63,.53,light,1.2);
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
   obstruct(start,u,v,1.6)
  }
 }
 function landmark(x,z,b,heavy){
  const start=idx/10;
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
   column(x,z,h+2,8,.108,.07,stone);
   const f=z>0?'#276da1':'#ab4146';
   for(let i=0;i<8;i++){
    const P=(j,d)=>[x+j*.67,h+9.61-.08*j-d*(2.6-.15*j),z+.55*sin(j*.89)];
    quad(P(i,0),P(i,1),P(i+1,1),P(i+1,0),f,-3)
   }
  }else icon(x,z,h+2.3,2.82,.8,b.light,1.56);
  obstruct(start,x,z,3.3)
 }
 function layTile(i,j,buffer){
  idx=0;obstructions=[];
  const X=i*96,Z=j*96,x=X+48,z=Z+48;
  seed=(Math.imul(i,219899)+Math.imul(j,827687)+3011087)>>>0;
  for(let u=X;u<X+96;u+=4)for(let v=Z;v<Z+96;v+=4)
   if(u< -96||u>=96||v< -160||v>=160)quad([u,0,v],[u+4,0,v],[u+4,0,v+4],[u,0,v+4],dark,-1);
  // Give the distant boundary a mountain silhouette without closing the roads.
  if(Math.abs(x)>200||Math.abs(z)>200){
   for(let k=0;k<11;k++){
    const side=Math.abs(x)>200;
    const a=side?Math.sign(x)*(247+roll()*75):X+roll()*96;
    const v=side?Z+roll()*96:Math.sign(z)*(247+roll()*75);
    const tip=[a+roll()*21,38+roll()*71,v+roll()*16];
    rod([a,-1,v],tip,29,0,'#68586b',-2,9);
    rod(mix3([a,-1,v],tip,.73),tip,8.38,0,'#cfdeeb',-2,9)
   }
  }
  const site=sites.reduce((a,q)=>hypot(q.x-x,q.z-z)<hypot(a.x-x,a.z-z)?q:a);
  const b=Wilds.get(sites.indexOf(site)+1);
  const owns=(u,v)=>u>=X&&u<X+96&&v>=Z&&v<Z+96;
  for(const {x:u,z:v} of Wilds.outposts)if(owns(u,v))landmark(u,v,b,true);
  for(const [u,v,h] of Wilds.woods)if(owns(u,v)){
   const start=idx/10;
   column(u,v,-.2,h*.76,h*.055,h*.019,'#533e37',-3,7);
   const evergreen=v< -65;
   for(let k=0;k<4;k++){
    const y=h*(.28+.155*k);
    if(evergreen)column(u,v,y,h*.38,h*(.27-.038*k),0,k%2?'#2b6258':'#417967',-.58,9);
    else{
     const a=k*2.4+u,top=[u+cos(a)*h*.21,h*(.66+.16*sin(k+u)),v+sin(a)*h*.21];
     rod([u,.36*h,v],top,.24,.07,'#59432b',-3,5);
     for(let j=0;j<4;j++)grass(top[0],top[2],h*.5,j*.86+a,.48,0,top[1]-h*.24)
    }
   }
   obstruct(start,u,v,3.65)
  }
  const clear=(u,v)=>Math.abs(u)>199||Math.abs(v)>199||Wilds.water(u,v)||Math.abs(v)<13||Math.abs(u)<6||
    Math.abs(Math.abs(u)-146)<6||Math.abs(Math.abs(v)-120)<6||Math.abs(v)>144&&u*v>0&&Math.abs(u)>110||
    Math.abs(Math.abs(u)-32)<5&&Math.abs(v)<78||sites.some(a=>hypot(a.x-u,a.z-v)<21);
  const flowers=idx/10;
  for(let k=0;k<570;k++){
   const a=X+roll()*96,v=Z+roll()*96;
   if(clear(a,v))continue;
   grass(a,v,.26+roll()*.67,roll()*TAU,roll(),1)
  }
  if(idx>geometry.length)throw Error('Terrain tile overflow');
  if(idx){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,geometry.subarray(0,idx),gl.STATIC_DRAW)}
  return {i,j,x,z,buffer,start:0,flowers,end:idx/10,obstructions}
 }
 idx=0;
 sites.forEach(({x,z},i)=>{
  const start=idx/10;
  obstructions=[];shrine(x,z,Wilds.get(i+1));
  parcels.push({x,z,start,flowers:idx/10,end:idx/10,obstructions})
 });
 if(idx>geometry.length)throw Error('World mesh overflow');
 gl.bindBuffer(gl.ARRAY_BUFFER,realmBuffer);gl.bufferData(gl.ARRAY_BUFFER,geometry.subarray(0,idx),gl.STATIC_DRAW);
 realmKey=key;idx=0;
 const scratch=new Float32Array(720000),cache=new Map(),reserve=[];
 let focusI,focusJ,pending=[];
 realmRelease=()=>{
  for(const {buffer} of cache.values())gl.deleteBuffer(buffer);
  for(const buffer of reserve)gl.deleteBuffer(buffer);
  cache.clear();reserve.length=0
 };
 function stream(X,Z){
  const I=Math.floor(X/96),J=Math.floor(Z/96);
  if(I!==focusI||J!==focusJ){
   focusI=I;focusJ=J;pending=[];
   for(const [key,cell] of cache)if(Math.max(Math.abs(cell.i-I),Math.abs(cell.j-J))>3){
    reserve.push(cell.buffer);cache.delete(key)
   }
   for(let i=I-3;i<=I+3;i++)for(let j=J-3;j<=J+3;j++){
    const key=i*128+j;
    if(!cache.has(key))pending.push({key,i,j,r:Math.max(Math.abs(i-I),Math.abs(j-J))})
   }
   pending.sort((a,b)=>b.r-a.r)
  }
  if(!pending.length)return;
  const prior=geometry,count=idx;
  try{
   geometry=scratch;
   do{
    const {key,i,j}=pending.pop();
    cache.set(key,layTile(i,j,reserve.pop()||gl.createBuffer()))
   }while(pending.length&&pending.at(-1).r<=2)
  }finally{geometry=prior;idx=count}
 }
 realmDraw=()=>{
  stream(eye[0],eye[2]);
  function drawCell(cell){
   const dx=cell.x-eye[0],dz=cell.z-eye[2],r=dx*dx+dz*dz;
   if(r>81500||dx*fw[0]+dz*fw[2]<-92)return;
   const n=(r>10404?cell.flowers:cell.end)-cell.start;
   if(!n)return;
   bindGeometry(cell.buffer||realmBuffer);
   let from=cell.start;
   if(r<15876)for(const o of cell.obstructions){
    const x=o.x-eye[0],z=o.z-eye[2],forward=x*fw[0]+z*fw[2];
    if(forward< -o.radius||forward>22||Math.abs(x*rt[0]+z*rt[2])>o.radius+forward*.22)continue;
    if(o.start>from)gl.drawArrays(gl.TRIANGLES,from,o.start-from);
    from=o.end
   }
   if(from<cell.start+n)gl.drawArrays(gl.TRIANGLES,from,n+cell.start-from)
  }
  for(const cell of parcels)drawCell(cell);
  for(const cell of cache.values())drawCell(cell)
 };
 realmDraw.cacheSize=()=>cache.size;
 realmDraw.stream=stream
}
function drawWilds(){
 for(const q of w.players){
  if(q.kind>=4&&(q.x-eye[0])*fw[0]+(q.z-eye[2])*fw[2]<-18)continue;
  if(q.kind===5){
   const d=dist(me,q);
   if(d<96&&(!q.dead||q.dead>46.45)&&idx<13500000)mythic(q,d);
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
