// Original bind-space vertices and up to four influences per vertex.
let actors;
function initActors(source){
 const unpack=(s,T)=>{const b=atob(s),v=new Uint8Array(b.length);for(let i=0;i<b.length;i++)v[i]=b.charCodeAt(i);return new T(v.buffer)};
 actors=source.map(({data,indices,joints,coarse},variant)=>{
 let verts=unpack(data,Float32Array);
 // Keep the same index order. The distant mesh never reads most of the bind pose.
 const low=unpack(coarse,Uint16Array),remap=new Int32Array(verts.length/17).fill(-1);
 let count=0;
 for(let i=0;i<low.length;i++){
  const id=low[i];
  if(remap[id]<0)remap[id]=count++;
  low[i]=remap[id]
 }
 const compact=new Float32Array(count*17);
 for(let i=0;i<remap.length;i++)if(remap[i]>=0)compact.set(verts.subarray(i*17,i*17+17),remap[i]*17);
 const mesh=(verts,indices)=>{
  // Arrange rigid vertices in consecutive runs by joint, then weighted ones.
  // Remap the indices, never the order in which triangles reach the renderer.
  const slots=verts.length/17,order=new Uint16Array(slots),runs=[];
  const buckets=Array.from({length:joints.length+1},()=>[]);
  for(let i=0;i<slots;i++){
   const a=i*17,rigid=verts[a+10]===1&&verts[a+12]===0;
   buckets[rigid?verts[a+9]:joints.length].push(i)
  }
  const sorted=new Float32Array(verts.length);
  let at=0;
  for(let j=0;j<buckets.length;j++){
   const group=buckets[j];
   if(!group.length)continue;
   for(const id of group){
    order[id]=at;
    for(let k=0;k<17;k++)sorted[at*17+k]=verts[id*17+k];
    at++
   }
   if(j<joints.length)runs.push(j*12,at*17)
  }
  for(let i=0;i<indices.length;i++)indices[i]=order[indices[i]];
  verts=sorted;
  const cache=new Float32Array(verts.length/17*6),surface=new Float32Array(verts.length/17*4);
  for(let i=0,d=0;i<verts.length;i+=17,d+=4){
   surface[d]=verts[i+6];surface[d+1]=verts[i+7];surface[d+2]=variant;surface[d+3]=-8-verts[i+8];
   // Precompute offsets into the contiguous array of 3x4 joint transforms.
   for(let j=i+9;j<i+17;j+=2)verts[j]*=12
  }
  // A rigid run uses only xyz and normal. Keep its inner loop contiguous.
  const rigidEnd=runs.at(-1)||0,rigid=new Float32Array(rigidEnd/17*6);
  for(let i=0,j=0;i<rigidEnd;i+=17,j+=6){
   for(let k=0;k<6;k++)rigid[j+k]=verts[i+k]
  }
  for(let j=1;j<runs.length;j+=2)runs[j]=runs[j]/17*6;
  return {verts:verts.slice(rigidEnd),rigid,indices,cache,surface,runs:new Uint32Array(runs)}
 };
 return {...mesh(verts,unpack(indices,Uint16Array)),joints,distant:mesh(compact,low)}
 })
}
function portraitMaps(images){
 try{bakeClassBusts(images)}catch{/* Unsupported pixel reads use the existing class seal. */}
 let faceSize=(typeof phone!=='undefined'&&phone)?2048:4096;
 let face=sheet(faceSize,faceSize),normal=sheet(2048,2048);
 face.scale(faceSize/4096,faceSize/4096);
 for(let c=0;c<8;c++){
 let u=c%4,v=c>>2;
 face.drawImage(images[c+'_0'],1024*u,1024*v,1024,1024);
 if(images[c+'_1'])face.drawImage(images[c+'_1'],1024*u,2048+1024*v,1024,1024);
 normal.drawImage(images[c+'_2'],512*u,512*v,512,512);
 }
 normal.drawImage(images.brown_leather,0,1024,1024,1024);
 // Forged steel: directional polishing lines, hammer marks and fine hairline scratches.
 let grain=normal.createImageData(1024,1024);
 for(let y=0;y<1024;y++){
 let streak=rand()*22;
 for(let x=0;x<1024;x++){
 let i=(x+y*1024)*4,v=83+streak+rand()*69;
 grain.data[i]=grain.data[i+1]=grain.data[i+2]=v;grain.data[i+3]=255
 }}
 normal.putImageData(grain,1024,1024);
 normal.save();normal.beginPath();normal.rect(1024,1024,1024,1024);normal.clip();
 for(let i=0;i<4800;i++){
 let x=1024+rand()*1024,y=1024+rand()*1024;
 normal.strokeStyle=i%3?'#ffffff42':'#0000004d';normal.lineWidth=.3+rand();
 normal.beginPath();normal.moveTo(x,y);normal.lineTo(x+rand()*87,y+rand()*42-21);normal.stroke()
 }
 normal.restore();seed=3289;
 bindMap(6,'faces',face.canvas);bindMap(7,'pores',normal.canvas)
}
const sub=(a,b)=>plus(a,b,-1),length3=a=>hypot(...a);
function frameAxes(yaw,lean=0){
 const X=[cos(yaw),0,-sin(yaw)],Y=norm([sin(yaw)*lean,1,cos(yaw)*lean]);
 return [X,Y,cross(X,Y)]
}
function offset3(origin,axes,x,y,z){
 const a=axes[0],b=axes[1],c=axes[2];
 return [origin[0]+a[0]*x+b[0]*y+c[0]*z,origin[1]+a[1]*x+b[1]*y+c[1]*z,origin[2]+a[2]*x+b[2]*y+c[2]*z]
}
// Rotation taking the old limb to the new direction using the shortest arc.
function swing(axes,from,to){
 let a=norm(offset3([0,0,0],axes,...from)),b=norm(to),k=cross(a,b),d=1+dot(a,b);
 if(d<.00001)return axes;
 return axes.map(v=>{let w=cross(k,v);return plus(plus(v,w),cross(k,w),1/d)})
}
// Skinning completes synchronously before the next actor starts.
const jointTransforms=new Float64Array(12*128);
function skinActor(rig,M,c,far,falling,portrait){
 const mesh=far&&!portrait?rig.distant:rig;
 const v=mesh.verts;let {cache,indices,surface}=mesh;
 let i=0,d=0;
 const runs=mesh.runs,R=mesh.rigid;
 for(let h=0;h<runs.length;h+=2){
  const o=runs[h],end=runs[h+1];
  const a=M[o],b=M[o+1],c=M[o+2],tx=M[o+3],e=M[o+4],f=M[o+5],g=M[o+6],ty=M[o+7],
        r=M[o+8],s=M[o+9],t=M[o+10],tz=M[o+11];
  for(;d<end;d+=6){
   const x=R[d],y=R[d+1],z=R[d+2],nx=R[d+3],ny=R[d+4],nz=R[d+5];
   cache[d]=0+(a*x+b*y+c*z+tx);cache[d+1]=0+(e*x+f*y+g*z+ty);cache[d+2]=0+(r*x+s*y+t*z+tz);
   cache[d+3]=0+(a*nx+b*ny+c*nz);cache[d+4]=0+(e*nx+f*ny+g*nz);cache[d+5]=0+(r*nx+s*ny+t*nz)
  }
 }
 for(;i<v.length;i+=17,d+=6){
 const x=v[i],y=v[i+1],z=v[i+2],nx=v[i+3],ny=v[i+4],nz=v[i+5];
 let X=0,Y=0,Z=0,A=0,B=0,C=0;
 for(let j=i+9;j<i+17;j+=2){
 let w=v[j+1];if(w===0)break;
 const o=v[j]|0;
 X+=w*(M[o+0]*x+M[o+1]*y+M[o+2]*z+M[o+3]);
 Y+=w*(M[o+4]*x+M[o+5]*y+M[o+6]*z+M[o+7]);
 Z+=w*(M[o+8]*x+M[o+9]*y+M[o+10]*z+M[o+11]);
 A+=w*(M[o+0]*nx+M[o+1]*ny+M[o+2]*nz);
 B+=w*(M[o+4]*nx+M[o+5]*ny+M[o+6]*nz);
 C+=w*(M[o+8]*nx+M[o+9]*ny+M[o+10]*nz)
 }
 cache[d]=X;cache[d+1]=Y;cache[d+2]=Z;cache[d+3]=A;cache[d+4]=B;cache[d+5]=C;

 }
 if(portrait){const high=portraitMesh(rig);cache=high.data;indices=high.indices;surface=high.surface}
 if(!falling&&typeof gl!=="undefined"){submitHuman(cache,indices,surface);return}
 for(let i=0;i<indices.length;i++){
 const j=indices[i];for(let k=0;k<6;k++)geometry[idx++]=cache[j*6+k];
 for(let k=0;k<4;k++)geometry[idx++]=surface[j*4+k]
 }
}
function articulate(p,hero,livePose=false){
 let {c,x,z,id}=p;
 const variant=p.guardian?c:p.kind===2?[4,7,3,0][id%4]:p.kind===1?[[4,7,3],[5,6,2],[6,1,5],[7,0,4]][c][Math.floor(((Number(p.botId?.split('-')[1])||id)-1)/4)%3]:c;
 const rig=actors[variant],J=rig.joints,M=jointTransforms;
 const far=!hero&&p!==me&&hypot(x-eye[0],z-eye[2])>10.7;
 const breath=sin(time*2.14+id)*.008;
 let act=attacks[id],motion=pose(p,act);
 const {m,a,k,gait,step,rot,power,sweep,spin,strike,wind,recover}=motion;
 const scale=[1.185,1.2,1.205,1.17][c],limb=(i,j)=>length3(sub(J[i],J[j]))*scale;
 const {rise,drive,brace,vertical}=motion;
 
 const stance=(1-m.run)*(1-power)*(c===1?.27:c===3?.07:.184);
 const pelvis=frameAxes(a+spin-gait*.1+stance+.26*sweep),chest=frameAxes(rot-.44*stance,.022+.22*m.run+drive*(vertical?.47:k===3&&c<2?.52:.274)-brace*(vertical?.21:.085)-m.recoil*1.3);
 const evade=typeof duel!=='undefined'&&duel&&p===me&&duel.roll?sin(Math.PI*duel.roll/.32):0;
 const crouch=.19*evade+motion.load*.042+.012+(c===1?.043:0)+.048*Math.abs(gait)+drive*(vertical?.207:c===1?.161:.096)+brace*.05-rise;
 const recoil=p.blow==null?0:m.recoil*.62;
 const air=p.air?jumpY(p):0,lift=air+(p.team&&typeof floorY==="function"?floorY(p):0);
 const root=offset3([x+recoil*sin(p.blow||0),J[0][1]*scale-crouch+lift,z+recoil*cos(p.blow||0)],pelvis,.041*step+.152*stance,0,.198*drive-.091*brace+.052*motion.load);
 const move=(org,F,from,to)=>offset3(org,F,...sub(J[to],J[from]).map(v=>v*scale));
 const point=(i,pos,F)=>{
 let b=J[i];
 for(let h=0;h<3;h++){
 let u=F[0][h]*scale,v=F[1][h]*scale,w=F[2][h]*scale;
 const start=12*i+h*4;M[start]=u;M[start+1]=v;M[start+2]=w;M[start+3]=pos[h]-u*b[0]-v*b[1]-w*b[2]
 }

 };
 point(0,root,pelvis);
 const waist=plus(move(root,pelvis,0,1),[0,breath,0]);
 const P=(u,y,v)=>offset3(waist,chest,u,y-1.17,v);
 point(1,waist,chest);for(let i of [10,11,42,61])M.copyWithin(i*12,12,24);
 let neck=move(waist,chest,1,12),head=frameAxes(a+spin+(rot-a-spin)*.27+.057*sin(time*1.36+id),.018+.035*sin(time*1.72+id)+.072*power);
 point(12,neck,head);point(13,move(neck,head,12,13),head);
 const blink=max(0,1-Math.abs((time+id*.71)%4.17-.12)/.088);
 for(let j of [16,17,33,34]){
 let t=j===17||j===34?-.014:.005;
 M.copyWithin(j*12,13*12,14*12);
 for(let h=0;h<3;h++)M[j*12+4*h+3]+=t*blink*head[1][h]
 }
 let hands=[],legs=[];
 for(let s of [-1,1]){
 const i=s>0?2:6,j=s>0?43:62;
 let hip=move(root,pelvis,0,i);
 let foot=offset3([x,J[i+2][1]*scale+lift+air*(s>0?.21:.11),z],pelvis,s*(.163+.073*power+.143*stance),max(0,step*s)*.29+rise*(s>0?1.31:.91)+(s>0?.095*sin(Math.PI*strike)*power:0),gait*s*.45+s*(.139+drive*.207+brace*.094)-.043);
 if(c===0&&power>0&&k!==4&&k!==3){
  let planted=offset3([x,foot[1],z],frameAxes(a+.184),s*.19,0,s*.139-.043+(s>0?.22*drive:0));
  foot=mix3(foot,planted,power*(1-m.run))
 }
 let knee=bend(hip,foot,plus(pelvis[2],pelvis[0],s*.15),limb(i,i+1),limb(i+1,i+2));
 point(i,hip,swing(pelvis,sub(J[i+1],J[i]),sub(knee,hip)));
 point(i+1,knee,swing(pelvis,sub(J[i+2],J[i+1]),sub(foot,knee)));
 point(i+2,foot,frameAxes(a+spin+s*.13));
 legs.push({s,hip,knee,foot});
 const shoulder=move(waist,chest,1,j),armed=s===1||c===1;
 let U=s*(c===0?.397:.34),Y=1.112+.07*m.run,V=.234-gait*s*.26;
 if(hero&&!livePose){
 Y+=[.181,.041,.149,.201][c]*(s>0?1:.34);
 V+=(s>0?.099:-.132)+breath;
 U+=s*.028
 }
 if(armed){U+=s*.116*power;Y+=power*.41-sweep*.16*s;V+=power*.34}
 else{Y+=.17*power;V-=power*.27;U-=.13*power}
 if(c===2){
 U=s>0?.351+.179*power:-.317+.403*power;Y=1.16+.532*power;
 V=s>0?.271+.191*power:.161-.133*wind*(1-strike)+.19*strike*power
 }
 if(c===3){
  U+=s*.103;
  const lift=[.09,.17,.44,.13,.28,0,.55][k];
  Y+=power*((s>0?.05:.225)+lift*(1-strike*.81));
  V+=s>0?power*(-.15+.28*strike):.65*power
 }
 if(k===5&&power>0){U*=1-.78*power;V+=(.42-V)*power;Y+=(1.53-Y)*power}
 if((!hero||livePose)&&c<2){Y+=(1-power)*(s>0?.104:.19);V+=(1-power)*.09}
 if(c===1&&k!==5){
 const lead=(k===1||k===4)?s<0?sweep:2*strike*strike*power-power:s*sweep;
 U-=s*power*(.27+.193*lead);
 V+=power*(.104-.184*lead*lead);
 Y+=power*(k===2?.245-.54*strike:.174*s*lead)
 }
 if(c===3&&k!==5){
 Y+=s>0?brace*(k===6?.53:.266)-drive*.24:drive*.27;
 U-=s*.26*drive;V+=s>0?.41*drive:-.23*brace
 }

 hands.push({s,j,shoulder,goal:P(U,Y,V),l1:limb(j,j+1),l2:limb(j+1,j+2)})
 }
 const sword=fitHands(c,P,chest,motion,hands);
 for(let arm of hands){
 const {s,j,shoulder,wrist,l1,l2}=arm;
 const pole=offset3([0,0,0],chest,s*(.71+.24*brace),-.87+.43*drive,-.85);
 let elbow=arm.elbow=bend(shoulder,wrist,pole,l1,l2);
 let fore=swing(chest,sub(J[j+2],J[j+1]),sub(wrist,elbow));
 point(j,shoulder,swing(chest,sub(J[j+1],J[j]),sub(elbow,shoulder)));
 point(j+1,elbow,fore);
 if(arm.axis)wrapGrip(arm,J,point);
 else{
 point(j+2,wrist,fore);
 arm.grip=move(wrist,fore,j+2,j+6);
 for(let digit=0;digit<5;digit++){
 let b=j+3+3*digit;
 for(let h=0;h<3;h++)point(b+h,plus(move(wrist,fore,j+2,b+h),chest[0],-s*.006*h*h),fore)
 }
 }
 }
 skinActor(rig,M,variant,far,p.dead,hero||p===me);
 return {sword,motion,act,P,hands,legs,chest,pelvis,neck,root,head,variant,far}
}

// Refine only exposed skin after skinning, sharing the same curved edge across triangles.
function portraitMesh(rig){
 const src=rig.cache;
 if(!rig.portrait){
  const pairs=[],edges=new Map(),out=[],ix=rig.indices;
  function edge(a,b){
   const key=Math.min(a,b)*65536+Math.max(a,b);
   if(!edges.has(key)){
    edges.set(key,src.length/6+pairs.length/2);
    pairs.push(a*6,b*6)
   }
   return edges.get(key)
  }
  for(let i=0;i<ix.length;i+=3){
   const a=ix[i],b=ix[i+1],c=ix[i+2];
   if(rig.surface[a*4+3]!==-8||rig.surface[b*4+3]!==-8||rig.surface[c*4+3]!==-8){out.push(a,b,c);continue}
   const u=edge(a,b),v=edge(b,c),w=edge(c,a);
   out.push(a,u,w,u,b,v,w,v,c,u,v,w)
  }
  const surface=new Float32Array(rig.surface.length+pairs.length*2);
  surface.set(rig.surface);
  for(let i=0,j=rig.surface.length;i<pairs.length;i+=2,j+=4){
   const a=pairs[i]/6*4,b=pairs[i+1]/6*4;
   for(let k=0;k<4;k++)surface[j+k]=(surface[a+k]+surface[b+k])*.5
  }
  rig.portrait={pairs:new Uint32Array(pairs),indices:new Uint16Array(out),surface,data:new Float32Array(src.length+pairs.length*3)}
 }
 const {pairs,data}=rig.portrait;
 data.set(src);
 for(let i=0,j=src.length;i<pairs.length;i+=2,j+=6){
  const a=pairs[i],b=pairs[i+1];
  let pa=0,pb=0;
  for(let k=0;k<3;k++){
   const delta=src[b+k]-src[a+k];
   pa+=delta*src[a+k+3];pb+=delta*src[b+k+3]
  }
  for(let k=0;k<6;k++)data[j+k]=(src[a+k]+src[b+k])*.5;
  // Interpolated unit normals are bounded. Avoid a scaled hypot per edge.
  const x=data[j+3],y=data[j+4],z=data[j+5],len=Math.sqrt(x*x+y*y+z*z);
  if(len<.001)continue;
  const curve=Math.max(-.002,Math.min(.002,(pb-pa)*.085));
  for(let k=0;k<3;k++){
   data[j+k+3]/=len;
   data[j+k]+=curve*data[j+k+3]
  }
 }
 return rig.portrait
}
