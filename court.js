// Two concentric settings: the duelling cloister and the distant rampart.
// Both are outside the corresponding playable radius, including follow cameras.
let cloister, rampart, mirrorPass;
const inCourt=()=>!me||!!duel||typeof w!=='undefined'&&w?.mode==='duel'||forgeOpen();
function courtGeometry(radius,n){
 const near=radius<40,block='#b2a68b',ivory='#ebd5af',darkAsh='#424653',gilt='#ca944e';
 const half=radius*sin(Math.PI/n),step=TAU/n;
 const trunk=(A,B,w,r)=>rod(A,B,w,r,'#4e352e',-3,7);
 function blooms(P,a){
  let s=a%2?1:-1;
  let root=P(0,0,0),low=P(s*.58,1.54,0),fork=P(s*.33,3.3,.08);
  trunk(root,low,.55,.39);trunk(low,fork,.42,.26);
  for(let j=0;j<11;j++){
   const u=j*2.4+a,R=1.45+1.33*sin(j*18.31)**2;
   let A=P(.33*s+R*.53*sin(u),3.65+.94*cos(j),R*.48*cos(u));
   let B=P(.33*s+R*sin(u),4.47+1.48*cos(j),R*cos(u));
   trunk(j%2?fork:low,A,.18,.105);trunk(A,B,.11,.042);
   for(let k=0;k<6;k++){
    let b=u+2.4*k,D=plus(B,[sin(b),.62*cos(k*11),cos(b)],1.08);
    if(k%2===0)trunk(A,D,.061,.009);
    for(let side of [0,1]){
     let t=b+side*1.52,W=[1.37*sin(t),.18*cos(k),1.37*cos(t)],H=[.29*cos(b),1.03+.31*sin(j),.43*sin(b)];
     let point=(x,y)=>vertex(plus(plus(D,W,x),H,y),[.25+.24*x,.25-.24*y,.42+.19*sin(j+k)],a%3?[1,.16,.21]:[1,.58,.3],-7);
     point(-1,-1);point(1,-1);point(1,1);point(1,1);point(-1,1);point(-1,-1)
    }
   }
  }
 }
 for(let i=0;i<n;i++){
  let theta=(i+.5)*step;
  const P=(x,y,z=0)=>[(radius+z)*sin(theta)+x*cos(theta),y,(radius+z)*cos(theta)-x*sin(theta)];
  function pier(x,z,scale){
   let Q=h=>P(x,h*scale,z);
   lathe(Q(-.18),Q(7),[[0,1.05],[.085,1.05],[.12,.84],[.15,.84],[.18,.61],[.78,.52],[.82,.76],[.9,.82],[.92,1.03],[1,1.03]],block,12,-2);
   for(let h of [.61,1.01,5.63,6.35,6.86])rod(Q(h),Q(h+.094),h>6?.99:h<1.1?.91:.69,h>6?1.04:h<1.1?.91:.74,h===1.01||h===6.35?gilt:ivory,0,12);
   for(let j=-2;j<=2;j++){
    let A=h=>P(x+.57*sin(.61*j),h*scale,z-.57*cos(.61*j));
    rod(A(1.1),A(5.72),.102,.071,ivory,-2,6)
   }
   rod(Q(7),Q(7.63),.79,.58,block,-2,8);
   rod(Q(7.63),Q(10.5),.61,.027,darkAsh,-3,8);
   rod(Q(10.32),Q(11.18),.099,0,gilt)
  }
  pier(0,0,1);
  // Oxidised metal brackets, candle glass and vertical brocade standards.
  if(i%3!==1){
   const cloth=i%4<2?'#7c1825':'#173e52';
   let banner=(x,y)=>P(x*.68,6.17-3.88*y-.62*(1-Math.abs(x))*y,-1.12-.084*sin(7*x+3*y)-.14*y*y);
   rod(P(-.91,6.21,-1.21),P(.91,6.21,-1.21),.061,.061,gilt);
   for(let j=0;j<10;j++)for(let k=0;k<10;k++){
    let x=j*.2-1,y=k*.1;
    quad(banner(x,y),banner(x+.2,y),banner(x+.2,y+.1),banner(x,y+.1),j===0||j===9||k===9?gilt:cloth,-.23)
   }
   let rune=(x,y)=>plus(banner(x,y),[-sin(theta),0,-cos(theta)],.064);
   for(let s of [-1,1]){
    rod(rune(0,.23),rune(s*.56,.39),.028,.028,ivory);
    rod(rune(s*.56,.39),rune(0,.59),.028,.028,gilt);
    rod(rune(.39*s,.31),rune(0,.73),.017,.009,gilt)
   }
   rod(rune(0,.16),rune(0,.82),.033,.011,ivory);
  }
  for(let s of [-1,1]){
   let Q=(h,x=0)=>P(1.08*s+x,h,-.42);
   rod(Q(0),Q(1.52),.29,.16,darkAsh,-2,7);
   rod(Q(1.52),Q(1.66),.16,.34,gilt);
   rod(Q(1.66),Q(2.1),.18,.138,'#ffab44',1.83,8);
   rod(Q(2.1),Q(2.54),.27,.017,darkAsh,0,6);
   for(let side of [-1,1])rod(Q(1.65,.18*side),Q(2.12,.14*side),.02,.016,gilt)
  }
  if(i%4===0||i===n/2-2)blooms((x,y,z)=>P(x+half*.64,y,z-2.96),i/4);
  const center=theta+step*.5;
  function arch(t,b,h=0){
   let x=half*cos(t)*b,z=radius*cos(step*.5)+h;
   return [z*sin(center)+x*cos(center),5.66+sin(t)*half*b+.88*(1-Math.abs(cos(t))),z*cos(center)-x*sin(center)]
  }
  for(let j=0;j<24;j++){
   let a=j*Math.PI/24,b=(j+.987)*Math.PI/24;
   let A=arch(a,.89),B=arch(b,.89),C=arch(b,1.06),D=arch(a,1.06);
   quad(A,B,C,D,j%3?block:ivory,-2);
   quad(A,B,arch(b,.89,.69),arch(a,.89,.69),darkAsh,-2);
   for(let m of [.853,.91,1.06])rod(arch(a,m,-.084),arch(b,m,-.084),.072,.072,m===.91?gilt:ivory,-2,5)
  }
  const chain=y=>[radius*sin(center),y,radius*cos(center)];
  rod(chain(7.59),chain(5.66+half+.85),.039,.039,gilt);
  for(let j=0;j<8;j++){
   let q=j*TAU/8,F=(a,r)=>[radius*sin(center)+r*cos(a)*cos(center),6.63+r*sin(a),radius*cos(center)-r*cos(a)*sin(center)];
   rod(F(q,1),F(q+TAU/8,1),.043,.043,gilt);
   rod(F(q,1),F(q+.39,.39),.037,.033,ivory)
  }
 }
 if(idx>geometry.length)throw Error('Avlu geometrisi kapasitesi');
 const mesh=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,mesh);
 gl.bufferData(gl.ARRAY_BUFFER,geometry.subarray(0,idx),gl.STATIC_DRAW);
 const renderCourt=staticRanges(mesh,idx/10);idx=0;return renderCourt
}
function seasons(){
 const inner=inCourt(),x=inner?0:me.x,z=inner?0:me.z;
 const snow=frostActive(),n=snow?780:inner?160:96;
 // Backlight falling snow from the brass lamps at each pier.
 if(snow){
  const count=inner?16:32,r=(inner?24:52)-.42;
  for(let j=0;j<count;j++)for(let s of [-1,1]){
   let a=(j+.5)*TAU/count,point=[r*sin(a)+1.08*s*cos(a),1.87,r*cos(a)-1.08*s*sin(a)];
   let power=.89+.09*sin(time*5+j);
   const color=rgb('#ffaf52');
   for(let [u,v] of [[-1,-1],[1,-1],[1,1],[1,1],[-1,1],[-1,-1]]){
    let glow=plus(plus(point,rt,u*2.43),up,v*2.43);
    vertex(plus(glow,fw,-.21),[u,v,power],color,26)
   }
  }
 }
 for(let i=0;i<n;i++){
  let f=(time*(.105+.034*cos(i))+i*.618)%1,a=i*2.399,spin=3*time+a;
  let R=(inner?11:16)*(.13+.86*((i*.31415)%1));
  let C=[x+sin(a)*R+1.27*sin(5*f+a),7.1*(1-f),z+cos(a)*R+2.2*f+.36*cos(11*f+i)];
  let u=[.041*cos(spin),.026*sin(spin),.039*sin(spin)],v=[-.024*sin(spin),.016*cos(spin*2),.019*cos(spin)];
  let color=i%3?'#ffb4b7':'#ffe5c6';
  if(snow){
   let w=.004+.014*(.5+.5*cos(i*2.62));
   u=rt.map(e=>e*w);v=up.map(e=>e*w*1.41);color='#caf6ff';
   if(hypot(...sub(C,eye))<1.4)continue
  }
  quad(plus(C,u),plus(C,v),plus(C,u,-1),plus(C,v,-1),color,snow?9.6:.85+.21*sin(spin))
 }
}

// Render from below the marble plane with the camera basis reflected about Y.
// Omit the court floor itself and exclude particles from the reflection.
// Only the inlaid floor (radius 9.68) samples polish. Project a circumscribed
// polygon, clipping its edges in front of the near plane before dividing by z.
function polishBounds(width,height){
 let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
 function include(x,y,z){
  const u=.5+x*F/(W*z),v=.5+y*F/(H*z);
  left=min(left,u);right=max(right,u);bottom=min(bottom,v);top=max(top,v)
 }
 const near=.08,r=9.72/cos(Math.PI/16);
 let a,b,c;
 for(let i=0;i<=16;i++){
  const x=r*cos(i*TAU/16)-eye[0],y=-eye[1],z=r*sin(i*TAU/16)-eye[2];
  const u=x*rt[0]+z*rt[2],v=x*up[0]+y*up[1]+z*up[2],d=x*fw[0]+y*fw[1]+z*fw[2];
  if(d>=near)include(u,v,d);
  if(i&&(d>=near)!==(c>=near)){
   const t=(near-c)/(d-c);
   include(a+(u-a)*t,b+(v-b)*t,near)
  }
  a=u;b=v;c=d
 }
 if(left>1.01||right<-.01||bottom>1.01||top<-.01)return null;
 // The maximum bump offset is .014 UV. Also cover filtering and fragment quads.
 const x=max(0,Math.floor(width*(left-.02))-2),y=max(0,Math.floor(height*(bottom-.02))-2);
 return [x,y,min(width,Math.ceil(width*(right+.02))+2)-x,min(height,Math.ceil(height*(top+.02))+2)-y]
}
function makeMirror(){
 if(!mirrorCapable)return;
 const target=gl.createFramebuffer(),depth=gl.createRenderbuffer(),color=gl.createTexture();
 const U=k=>uniformFor(prog,k);
 const width=768,height=448;
 gl.activeTexture(gl.TEXTURE0+9);gl.bindTexture(gl.TEXTURE_2D,color);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 for(let key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
 gl.bindFramebuffer(gl.FRAMEBUFFER,target);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,color,0);
 gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,width,height);
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
 const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.uniform1i(U('polish'),9);
 if(!ok)return;
 const basis=s=>{for(let [name,v] of Object.entries({eye,up,rt,fw}))gl.uniform3f(U(name),v[0],v[1]*s,v[2])};
 return ()=>{
  const center=!showTown()&&!inValley()&&(inCourt()||hypot(me.x,me.z)<20);
  const rect=center&&polishBounds(width,height);
  gl.uniform2f(U('screenSize'),rect?W:0,H);
  if(!rect)return;
  gl.activeTexture(gl.TEXTURE0+9);gl.bindTexture(gl.TEXTURE_2D,null);
  gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.viewport(0,0,width,height);
  gl.clearColor(.14,.19,.28,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.SCISSOR_TEST);gl.scissor(...rect);
  gl.uniform1f(U('reflection'),1);basis(-1);
  drawArena(true);(inCourt()?cloister:rampart)(true);
  drawHumans();draw(dynamic,shadowCount/10);
  gl.disable(gl.SCISSOR_TEST);
  basis(1);gl.clearColor(0,0,0,0);gl.uniform1f(U('reflection'),0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);gl.bindTexture(gl.TEXTURE_2D,color);
 }
}
