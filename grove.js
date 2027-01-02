// Photo materials are packed in the standalone page. The gutters keep mip levels separate.
function bindMap(unit,name,img){
 gl.activeTexture(gl.TEXTURE0+unit);
 const map=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,map);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
 gl.generateMipmap(gl.TEXTURE_2D);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 // Only oblique ground surfaces benefit enough to justify the extra samples.
 if(name==='groundMap'||name==='bumpMap'){
  const ext=gl.getExtension('EXT_texture_filter_anisotropic');
  if(ext&&!globalThis.daggerCompact){
   const limit=gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT);
   gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(limit,phone?2:4))
  }
 }
 gl.uniform1i(uniformFor(prog,name),unit);
 // The atlas is already resident on the GPU. Release its staging surface.
 if(img instanceof HTMLCanvasElement){img.width=0;img.height=0}
 return map
}
function sheet(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')
}
// Android WebView can reject long data URLs. Decode the packed bytes directly
// and retain only the resolution used in the mobile atlases.
async function androidMaps(src,maps){
 const keys=Object.keys(src);
 async function worker(){
  while(keys.length){
   const key=keys.pop(),url=src[key],split=url.indexOf(',');
   const type=url.slice(5,url.indexOf(';'));
   const raw=atob(url.slice(split+1)),bytes=new Uint8Array(raw.length);
   for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
   const blob=new Blob([bytes],{type});
   const width=key==='alps_field'?2048:/^[0-7]_[0-2]$/.test(key)?512:1024;
   try{
    maps[key]=await createImageBitmap(blob,{resizeWidth:width,resizeQuality:'medium'});
   }catch(err){
    const local=URL.createObjectURL(blob);
    try{
     const img=new Image();img.src=local;
     await img.decode();maps[key]=img
    }catch(e){throw Error(key+' · '+e.message)}
    finally{URL.revokeObjectURL(local)}
   }
  }
 }
 await Promise.all([worker(),worker()])
}
async function loadMaterials(src){
 const maps={};
 $('start').disabled=true;
 const oldMode=$('mode').textContent;$('mode').textContent='Kül Hisarı hazırlanıyor…';
 try{
 if(/Android/i.test(navigator.userAgent))await androidMaps(src,maps);
 else await Promise.all(Object.entries(src).map(async([key,url])=>{
 let img=new Image();img.src=url;await img.decode();maps[key]=img}));
 for(let [unit,kind] of ['diff','nor_gl'].entries()){
 let a=sheet(2048,2048);
 ['grass_path_2','rocky_terrain_02','cobblestone_floor_08','stone_wall_02'].forEach((file,i)=>{
 let x=(i%2)*1024,y=(i>>1)*1024,img=maps[file+'_'+kind];
 a.save();a.beginPath();a.rect(x,y,1024,1024);a.clip();
 for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)a.drawImage(img,x+16+992*j,y+16+992*k,992,992);
 a.restore()});
 bindMap(unit+1,unit?'bumpMap':'groundMap',a.canvas)
 }
 bindMap(3,'skyMap',maps.alps_field);
 gl.uniform1f(uniformFor(prog,'ready'),1);
 portraitMaps(maps);foliage(maps);landscapeLight();
 for(const key of Object.keys(maps)){if(maps[key].close)maps[key].close();else maps[key].removeAttribute('src');delete maps[key]}
 arena();arenaShadow=bakeShadows();prepareLens();movingSun=makeSunMap();cloister=courtGeometry(24,16);rampart=courtGeometry(52,32);mirrorPass=makeMirror();$('start').disabled=false;$('mode').textContent=oldMode;
 requestAnimationFrame(frame);if(window.arenaSocket)startSession(true)
 }catch(e){$('error').textContent='Sahne yüklenemedi · '+e.message;throw e}
}
// The red channel keeps the original noise samples. Other channels store
// soft occlusion and lamp irradiance at ground level, without extra samplers.
function landscapeLight(){
 const atlas=new Uint8Array(256*256*4);
 for(let i=0;i<65536;i++)atlas[i*4]=noisePixels[i];
 function spot(channel,x,z,w,d,intensity=1){
  const world=channel===3,scale=world?256/432:256/144;
  const a=x*scale+127.5,b=(z-(world?0:22))*scale+127.5;
  const rx=w*scale,rz=d*scale;
  for(let j=max(0,Math.floor(b-rz));j<=min(255,b+rz);j++){
   for(let i=max(0,Math.floor(a-rx));i<=min(255,a+rx);i++){
    const r=max(0,1-((i-a)/rx)**2-((j-b)/rz)**2);
    const k=(i+j*256)*4+channel;
    atlas[k]=max(atlas[k],Math.round(255*r*r*intensity))
   }
  }
 }
 for(const [x,z] of townPlan.houses){
  spot(1,x,z,7.8,8.3);
  for(const k of [-1,1])spot(2,x+3.7*k,z,2.9,4,.36)
 }
 for(const [x,z] of townPlan.markets){
  spot(1,x,z,4.2,2.6);
  for(const k of [-1,1])spot(2,x+2.34*k,z+1.16,2.4,2.4,.63)
 }
 for(const [x,z] of townPlan.trees)spot(1,x,z,3.86,3.86);
 for(const [x,z] of townPlan.lamps){
  spot(2,x,z,6.4,6.4,.39);spot(2,x,z,3.8,3.8,.96);spot(1,x,z,1.37,1.37)
 }
 for(const [x,z,a,b] of townPlan.pools)for(const side of [-1,1])
  for(let u=-a;u<=a;u+=4)spot(2,x+u,z+side*b,2.2,2.2,.61);
 for(const g of townPlan.gates)spot(2,g.x,g.z,5.62,5.62);
 spot(1,-7,3,4.68,4.68);
 for(const [x,z,h] of Wilds.woods)spot(3,x,z,h*.38+1,h*.38+1);
 for(const {x,z} of Wilds.outposts)spot(3,x,z,6,6);
 for(const lair of Wilds.beasts)for(const [x,z] of Wilds.pillars(lair.x,lair.z))spot(3,x,z,4,4);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
 gl.generateMipmap(gl.TEXTURE_2D)
}
let arenaShadow;
function bakeShadows(buffer=staticBuffer,start=sceneryStart,end=sceneryEnd,extra){
 const size=phone?1024:2048,fb=gl.createFramebuffer(),dep=gl.createRenderbuffer(),map=gl.createTexture();
 gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,map);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.bindRenderbuffer(gl.RENDERBUFFER,dep);
 gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,size,size);
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,dep);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,map,0);
 gl.bindTexture(gl.TEXTURE_2D,null);
 gl.viewport(0,0,size,size);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 let pass=uniformFor(prog,'castShadow');
 gl.uniform1f(pass,2);draw(buffer,end-start,start);extra?.();
 gl.uniform1f(pass,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 gl.deleteRenderbuffer(dep);gl.deleteFramebuffer(fb);
 gl.bindTexture(gl.TEXTURE_2D,map);gl.uniform1i(uniformFor(prog,'shade'),5);
 gl.viewport(0,0,W,H);return map
}
// Branchlets, blades and flowers share one alpha-cut atlas.
function foliage(maps){
 const a=sheet(1024,1024);
 const branch=sheet(1024,1024);
 branch.drawImage(maps.leaves_alpha,0,0);
 let mask=branch.getImageData(0,0,1024,1024);
 branch.drawImage(maps.leaves_diff,0,0);
 let pixels=branch.getImageData(0,0,1024,1024);
 for(let i=0;i<pixels.data.length;i+=4)pixels.data[i+3]=mask.data[i];
 branch.putImageData(pixels,0,0);
 a.save();a.beginPath();a.rect(0,0,512,512);a.clip();
 for(let i=0;i<237;i++){
 let t=i*2.399,r=rand()**.67*(164+18*sin(5*t));
 let x=256+sin(t)*r,y=255+cos(t)*r;
 a.save();a.translate(x,y);a.rotate(t+rand()*2.6);
 let size=32+rand()*62;
 a.drawImage(branch.canvas,545,50,318,577,-size*.28,-size*.74,size*.56,size);
 a.restore()
 }
 a.restore();
 // Different blade silhouettes for meadow and flowering verge. Clip the
 // atlas edges so that a seed head cannot bleed into the neighbouring fir.
 a.save();a.beginPath();a.rect(0,512,1024,512);a.clip();
 for(let k=0;k<2;k++)for(let i=0;i<76;i++){
 let x=68+rand()*370+512*k,y=1038-rand()*32,h=(88+rand()*344)*(.43+.57*sin((x%512)/162)),w=2+rand()*3,d=(rand()-.5)*106;
 if(i%11===3)h*=1.17;
 d+=16*sin(x*.033);
 let g=a.createLinearGradient(x,y,x,y-h);
 g.addColorStop(0,'#26321d');g.addColorStop(.55,['#63713b','#7b8840','#839442','#416242'][i%4]);g.addColorStop(1,['#c6c978','#94ad62','#e3d896'][i%3]);
 a.fillStyle=g;a.beginPath();a.moveTo(x-w,y);a.quadraticCurveTo(x+d*.21,y-h*.73,x+d,y-h);a.quadraticCurveTo(x+d*.22+w,y-h*.71,x+w,y);a.fill();
 if(!k&&i%13===1){
  for(let m=0;m<9;m++){
   a.fillStyle=m%2?'#b6a761':'#d7c084';
   a.beginPath();a.ellipse(x+d+m*1.2+(m%2)*5,y-h-m*3.6,2.5,7,m%2?.54:-.41,0,TAU);a.fill()
  }
 }
 if(k&&i%7===0){
 a.fillStyle=['#fff6d1','#e9ad40','#bc9ddd','#fcc693'][i%4];for(let j=0;j<6;j++){
 a.beginPath();a.ellipse(x+d+cos(j)*8,y-h+sin(j)*8,8,4,j,0,TAU);a.fill()}
 }}
 a.restore();
 // The spare quarter holds a drooping needle spray. Sample the original
 // branch photograph at varied scales so a whole pine fits in 36 triangles.
 a.save();a.beginPath();a.rect(512,0,512,512);a.clip();
 for(let i=0;i<92;i++){
  const t=i/92,b=1-t,s=i%2?1:-1;
  const extent=218*b**.72*(.57+.43*scenery.sample(i,9));
  for(let j=0;j<=4;j++){
   const u=j/4,x=768+s*u*extent,y=401-356*t+u*b*58+u*u*37;
   a.save();a.translate(x,y);a.rotate(s*(1.57+.39*u+.33*scenery.sample(i,j)));
   a.drawImage(branch.canvas,545,50,318,577,-29*b-9,-74*b-25,58*b+18,97*b+33);
   a.restore()
  }
 }
 a.restore();bindMap(4,'plants',a.canvas)
}
function forest(polar){

 function spray(x,y,z,w,h,a,type,tone){
 let X=cos(a)*w*.5,Z=sin(a)*w*.5;
 let A=[x-X,y,z-Z],B=[x+X,y,z+Z],C=[x+X,y+h,z+Z],D=[x-X,y+h,z-Z];
 let u=type===2?.5:0,v=type?.5:0;
 let put=(p,i,j)=>{for(let q of [p[0],p[1],p[2],u+.004+i*.492,v+.004+j*.492,tone,1,1,1,type?-6:-7])geometry[idx++]=q};
 put(A,0,1);put(B,1,1);put(C,1,0);put(C,1,0);put(D,0,0);put(A,0,1)
 }
 for(let i=0;i<114;i++){
 let a=i*TAU/114,r=50.7+rand()*10,h=5+rand()*11;
 if(Math.abs(sin(2*a-.16))<.23||sin(7*a)>.87)continue;
 let [x,,z]=polar(r,a,0),top=[x+rand(),h*.71,z+.6];
 rod([x,-.1,z],top,h*.048,h*.012,'#514233',-3,8);
 for(let j=0;j<9;j++){
 let b=j*2.4+i,R=h*(.14+rand()*.19),y=h*(.58+rand()*.37);
 let p=[x+sin(b)*R,y,z+cos(b)*R];
 rod([x+.27,h*(.26+j*.038),z+.25],p,.17,.03,'#443321',-3,4);
 for(let sign of [-1,1]){
  let angle=b+sign*.84;
  let tip=plus(p,[sin(angle)*h*.14,h*(.057+.046*sin(j*7+i)),cos(angle)*h*.14]);
  rod(p,tip,.064,.014,'#594434',-3,4);
  spray(tip[0],tip[1]-h*.054,tip[2],h*.29,h*.235,angle,0,.41+.44*j/9)
 }
 for(let k=0;k<5;k++)spray(p[0]+rand()-.5,y-h*.18+rand()*1.4,p[2]+rand()-.5,h*.53,h*.51,b+k*1.25,0,.1+.86*j/9+rand()*.21)
 }}
 for(let j=0;j<230;j++){
 let a=rand()*TAU,r=49.5+rand()*2,h=.2+rand()**2*2.2;
 if(Math.abs(sin(2*a-.16))<.14)continue;
 let rim=Array.from({length:9},(_,i)=>[sin(TAU*i/9)*(1+rand()*.56),cos(TAU*i/9)*(1+rand()*.31),.48+rand()*.29]);
 let P=(i,t)=>{let [u,v,y]=rim[i%9];return plus(polar(r,a,0),[h*u*[1,.87,.45][t],[-.07,h*y,h*(.85+y*.17)][t],h*v*[1.17,1,.6][t]])};
 for(let i=0;i<9;i++){
 for(let t=0;t<2;t++)quad(P(i,t),P(i+1,t),P(i+1,t+1),P(i,t+1),'#777565',-3.4);
 triangle(P(i,2),P(i+1,2),polar(r,a,h),'#807969',-3.4)
 }
 for(let k=0;k<5;k++)spray(...polar(r-1,a+.019*sin(k),-.28),2.4,1.14+rand(),k*1.74,0,.44)
 }

 // Walkable meadow, with handmade standards and palisades on the perimeter.
 for(let i=0;i<4;i++){
 let theta=i*TAU/4;
 for(let sign of [-1,1]){
 let pole=(x,y,z)=>polar(49.85+z,theta+sign*(x+3.48)/50,y);
 rod(pole(0,0,0),pole(0,8,0),.085,.067,'#472f1c',-3,8);
 rod(pole(0,7.82,0),pole(0,8.53,0),.165,0,gold);
 rod(pole(-.16,7.69,0),pole(2,7.69,0),.06,.05,gold);
 let banner=(u,v)=>pole(.13+u*1.69,7.61-4.68*v+.44*v*Math.abs(2*u-1),-.15*sin(u*8+v*4)-.28*v);
 for(let j=0;j<12;j++)for(let k=0;k<16;k++){
 let x=j/12,y=k/16;
 quad(banner(x,y),banner(x+1/12,y),banner(x+1/12,y+1/16),banner(x,y+1/16),j===0||j===11||k===15?gold:i%2?'#183956':'#84232a',-.25)}
 for(let u of [-1,1]){
 let B=(x,y)=>plus(banner(.5+x*u,y),polar(-.055,theta,0));
 rod(B(0,.23),B(.25,.42),.044,.032,gold);rod(B(.25,.42),B(0,.61),.032,.016,gold);
 rod(B(0,.28),B(0,.81),.06,.016,gold)
 }
 for(let j=0;j<42;j++){
 let a=theta+sign*(.49+j*.0093),h=1.5+rand()*.43;
 rod(polar(51,a,0),polar(50.75,a,h),.24,.21,'#996f49',-3,6);
 rod(polar(50.75,a,h),polar(50.69,a,h+.52),.21,0,'#e4c38c',-3,6)
 }
 }}
 sceneryEnd=idx/10;
 for(let j=0;j<25700;j++){
 let r=Math.sqrt(105+rand()*2390),a=rand()*TAU,[x,,z]=polar(r,a,0);
 const path=min(Math.abs(x),Math.abs(z),Math.abs(r-13.1),Math.abs(r-35.6),
  .707*Math.abs(Math.abs(x)-Math.abs(z))+max(0,r-36));
 const patch=.47+.22*sin(x*.52-z*.13)+.18*cos(z*.91)+.13*cos(x*1.67+z*.38);
 const fringe=path+.41*sin(x*2.6)*cos(z*1.73);
 if(fringe<1.21+rand()*.61||rand()>.48+.84*patch)continue;
 const h=(.22+.55*rand())*(.44+patch*.84)*min(1,(fringe-.87)*.78);
 const t=patch>.54&&rand()<.22?2:1;
 for(let k=0;k<2;k++)spray(x,-.032,z,h*1.73,h,a+k*1.57,t,.42+.36*rand())
 }
}
