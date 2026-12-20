// One static buffer, ordered in 64 m parcels. Outside the central valley we
// submit only nearby parcels in front of the camera, including their tallest spires.
let realmDraw,realmKey,realmBuffer;
function prepareTerritories(){
 const sites=w.war.lairs,key=JSON.stringify(sites);
 if(realmKey===key)return;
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
 function flora(x,z,b,h){
  const {id,base,light,trim}=b;
  if(id===5||id===10||id===9){
   for(let i=-1;i<=1;i++){
    const m=[x+i*h*.13,h*(.36+.17*roll()),z+i],v=[x+i*h*.3,h*(1-.37*Math.abs(i)),z+i*1.24];
    rod([x,-.37,z],m,h*.13,h*.11,base,-2,5);
    rod(m,v,h*.12,0,trim,0,5);rod(mix3(m,v,.67),v,h*.047,0,light,.82,5)
   }
  }else if(id===4||id===7){
   const cap=h*(roll()>.47?.75:.35);
   column(x,z,-.36,cap,h*.33,h*.18,'#b48158');
   column(x,z,cap-.51,.33,h*.205,h*.225,'#ffcd80')
  }else if(id===1||id===8){
   column(x,z,0,h*.73,h*.047,h*.018,'#503935',-3,5);
   for(let j=0;j<4;j++){
    const y=h*(.19+j*.16);
    column(x,z,y,h*.39,h*(.265-.039*j),0,j%2?'#2d6455':'#39684f',-.45,8)
   }
  }else{
   column(x,z,0,h*.8,h*.051,h*.009,'#573a36',-3,5);
   for(let j=0;j<4;j++){
    const a=j*2.4,x1=x+cos(a)*h*.19,z1=z+sin(a)*h*.19,y=h*(.6+roll()*.32);
    rod([x,h*.35,z],[x1,y,z1],.23,.07,'#573a36',-3,4);
    for(let k=0;k<4;k++)grass(x1,z1,h*.48,a+k*.94,id===6?.91:.28,0,y-h*.18);
    icon(x1,z1,y*.78,.43,.14,light,1.3)
   }
  }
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
  for(let i=0;i<12;i++){
   const start=idx/10,a=(i+.5)*TAU/12,[u,,v]=P(a,22,0),h=[5,6,7].includes(id)?7:i%3===1?12:5+roll()*3;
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
    const A=(k,r)=>P(a+TAU/24*(1+cos(k)),22,h+.04+sin(k)*r);
    for(let k=0;k<12;k++)rod(A(k*TAU/24,6),A((k+1)*TAU/24,6),.7,.7,marble,-2,6)
   }else if(id===3||id===4||id===8||id===9){
    const m=P(a,19,h+2.35);rod([u,h,v],m,.86,.43,marble);
    rod(m,P(a,16,h+2.97),.45,0,'#ebd9b4')
   }else{
    const A=P(a-.073,22,h*.68),B=P(a+.073,22,h*.68);
    rod(A,B,.21,.21,trim);
    for(const s of [-1,1])triangle([u,h*.68,v],s>0?A:B,P(a+.074*s,22,h*.22),base)
   }
   obstruct(start,u,v,1.6)
  }
  // The two entrances have different vistas, with a clear lane to the altar.
  for(const side of [-1,1]){
   const k=z+side*59;
   for(let j=-4;j<=4;j++){
    const u=x+j*8.6,v=k+cos(j*3)*6,h=11+11*roll(),start=idx/10;
    if(id===1){
     const root=[u,-.5,v],fork=[u+1,h*.48,v];
     rod(root,fork,1.84,.97,'#675043',-3,7);
     for(let i=-2;i<=2;i++){
      const top=[u+i*3.7,h+.86*i,v+sin(i+j)*3];
      rod(fork,top,1,.19,'#675043',-3);
      for(let m=0;m<6;m++)grass(top[0],top[2],7,m*1.21,.49,0,top[1]-2.65);
      icon(top[0],top[2],top[1]-4,.95,.32,light,1.74)
     }
    }else if(id===2){
     column(u,v,0,h,.92,.49,'#301b3c',-3);
     const A=(d,i)=>[u+3.1+d*4.21*cos(i),h*.45+5.28*d*sin(i),v+sin(i)*.4];
     for(let i=0;i<10;i++){
      const a=i*TAU/10;
      rod(A(0,a),A(1.12,a),.063,.026,'#f8deff',.76,3);
      for(let r=.32;r<=1;r+=.31)rod(A(r,a),A(r,a+TAU/10),.035,.035,'#f9d8ff',.68,3)
     }
     column(u,v,h-1,2.21,5.47,.42,'#933779',0,9)
    }else if(id===3||id===9){
     const H=id===9?h*2.3:h;
     const peak=[u+1,H,v];
     rod([u,-1,v],peak,8.41,2.17,'#433239',-2,7);
     column(u+1,v,H-.31,1,2.42,2,light,1.41);
     for(let m=-1;m<=1;m++){
      const low=[u+m*3.72,0,v-side*8.3],a=[u+m,H,v-side*2.13];
      rod(low,a,.19,.28,m?'#ff5d1e':light,1.24,4)
     }
    }else if(id===4){
     column(u,v,0,h*.64,3,2.47,'#cd8a4e');
     column(u,v,h*.64,3,2.83,0,trim);
     const root=[u,0,v+side*12],m=[u+3,9,v+side*9];
     rod(root,m,1.31,.77,'#ffebb9');rod(m,[u+4,14,v],.81,0,'#ffebb9')
    }else if(id===5||id===7){
     const a=[u,.1,v],e=[u+3,h*1.85,v+1];
     rod(a,e,6,.28,base,-2,6);
     rod([u+1,.1,v-side*5],e,.92,.15,light,.85);
     for(let m=0;m<5;m++)icon(u-3+m*1.4,v-side*5,m,12+6*sin(m),1.03,trim,.81)
    }else if(id===6||id===10){
     const y=h*.83,a=u+j*1.84;
     column(a,v,y-6,6,0,5,base);
     column(a,v,y,1,5,5,trim);
     column(a,v,y+1,9,1.82,1.23,marble);
     icon(a,v,y+10,5,1.11,light,1.25);
     for(let n=0;n<4;n++)icon(a+2*sin(n),v+2*cos(n),2.7*n,1.14,.36,trim,.91)
    }else{
     const P=(r,k)=>[u+4*sin(r),h*k,v+3*cos(r)];
     for(let n=0;n<9;n++){
      const a=n*.51;
      rod(P(a,n/9),P(a+.51,(n+1)/9),1.21,1.02,base,-3);
      icon(P(a,0)[0],P(a,0)[2],n*h/9,1.3,.38,light,1.36)
     }
    }
    obstruct(start,u,v,6)
   }
  }

  // Monument beyond the circle. The approach is clear from either faction's landing.
  for(const s of [-1,1]){
   const a=x+39*s;
   for(let j=0;j<5;j++){
    const start=idx/10,v=z+(j-2)*4,h=32-6*Math.abs(j-2);
    column(a,v,-.61,h,3.8,1.34,marble);
    column(a,v,h-.6,.6,1.8,1.82,trim);
    column(a,v,h,7,1.43,0,base,0);
    icon(a,v,h+6,2.5,.61,light,1.1);obstruct(start,a,v,4.4)
   }
  }
 }
 idx=0;
 // Each tile owns its floor and skyline. Keep a single material pass.
 for(let i=-8;i<8;i++)for(let j=-8;j<8;j++){
  obstructions=[];
  const X=i*64,Z=j*64,x=X+32,z=Z+32,start=idx/10;
  for(let u=X;u<X+64;u+=16)for(let v=Z;v<Z+64;v+=16)
   if(u< -96||u>=96||v< -160||v>=160)quad([u,0,v],[u+16,0,v],[u+16,0,v+16],[u,0,v+16],dark,-1);
  if(Math.abs(x)>480-1||Math.abs(z)>480-1){
   for(let k=0;k<9;k++){
    const h=26+roll()*64,a=Math.abs(x)>=480?Math.sign(x)*(512+roll()*16):X+64*roll(),b=Math.abs(z)>=480?Math.sign(z)*(521+roll()*16):Z+64*roll();
    const tip=[a+roll()*9,h,b+roll()*6];
    rod([a,-1,b],tip,23,0,'#635b67',-2,8);rod(mix3([a,-1,b],tip,.74),tip,6.31,0,'#b4c8dd',-2,8)
   }
  }
  const site=sites.reduce((a,q)=>hypot(q.x-x,q.z-z)<hypot(a.x-x,a.z-z)?q:a);
  const b=Wilds.get(sites.indexOf(site)+1);
  for(let k=0;k<12;k++){
   const u=X+roll()*64,v=Z+roll()*64;
   if(Math.abs(u)<91&&Math.abs(v)<155||sites.some(a=>hypot(u-a.x,v-a.z)<40)||Math.abs(Math.abs(u)-163)<6||Math.abs(Math.abs(v)-99)<6)continue;
   const start=idx/10;flora(u,v,b,4+roll()*11);obstruct(start,u,v,2.61)
  }
  const flowers=idx/10;
  if([1,2,3,6,8].includes(b.id))for(let k=0;k<160;k++){
   const a=X+roll()*64,v=Z+roll()*64;
   if(Math.abs(a)<82&&Math.abs(v)<126||hypot(site.x-a,site.z-v)<20)continue;
   grass(a,v,.25+roll()*.63,roll()*TAU,roll(),1)
  }
  parcels.push({x,z,start,flowers,end:idx/10,obstructions})
 }
 sites.forEach(({x,z},i)=>{
  const start=idx/10;
  obstructions=[];shrine(x,z,Wilds.get(i+1));
  parcels.push({x,z,start,flowers:idx/10,end:idx/10,obstructions})
 });
 if(idx>geometry.length)throw Error('World mesh overflow');
 gl.bindBuffer(gl.ARRAY_BUFFER,realmBuffer);gl.bufferData(gl.ARRAY_BUFFER,geometry.subarray(0,idx),gl.STATIC_DRAW);
 realmKey=key;idx=0;
 realmDraw=()=>{
  bindGeometry(realmBuffer);
  for(const cell of parcels){
   const dx=cell.x-eye[0],dz=cell.z-eye[2],r=dx*dx+dz*dz;
   if(r>64000||dx*fw[0]+dz*fw[2]<-85)continue;
   const n=(r>10404?cell.flowers:cell.end)-cell.start;
   if(!n)continue;
   let from=cell.start;
   if(r<15876)for(const o of cell.obstructions){
    const x=o.x-eye[0],z=o.z-eye[2],forward=x*fw[0]+z*fw[2];
    if(forward< -o.radius||forward>22||Math.abs(x*rt[0]+z*rt[2])>o.radius+forward*.22)continue;
    if(o.start>from)gl.drawArrays(gl.TRIANGLES,from,o.start-from);
    from=o.end
   }
   if(from<cell.start+n)gl.drawArrays(gl.TRIANGLES,from,n+cell.start-from)
  }
 }
}
function drawWilds(){
 for(const q of w.players){
  if(q.kind!==4)continue;
  const d=dist(me,q);
  if(d>117)continue;
  const b=Wilds.get(q.beast),a=w.war.lairs[q.beast-1];
  if((!q.dead||q.dead>50+16*q.beast-1.55)&&idx<13500000)mythic(q,d);
  for(let i=0;i<12;i++){
   const u=(i+.5)*TAU/12,x=a.x+22*cos(u),z=a.z+22*sin(u);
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
