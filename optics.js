// Off-screen scene colour and depth. The original framebuffer path remains
// available on devices without packed depth/stencil textures.
function optics(){
 const depthExt=gl.getExtension('WEBGL_depth_texture');
 if(!depthExt)return null;
 const target=gl.createFramebuffer(),color=gl.createTexture(),depth=gl.createTexture();
 const program=gl.createProgram(),buffer=gl.createBuffer();
 let width=0,height=0;
 const shader=(type,src)=>{
 let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
 gl.attachShader(program,s)
 };
 shader(gl.VERTEX_SHADER,`
 attribute vec2 xy;
 varying vec2 uv;
 void main(){uv=xy*.5+.5;gl_Position=vec4(xy,0.,1.);}`);
 shader(gl.FRAGMENT_SHADER,`
 precision highp float;
 varying vec2 uv;
 uniform vec2 px;
 uniform sampler2D scene,depthMap;
 uniform float lens;
 float zAt(vec2 v){return .085/(1.0003-texture2D(depthMap,v).r);}
 vec3 sampleRGB(vec2 p){return texture2D(scene,p).rgb;}
 float luma(vec3 c){return dot(c,vec3(.25,.65,.1));}
 void main(){
 float z=zAt(uv);
 vec2 dx=vec2(px.x,0.),dy=vec2(0.,px.y);
 vec3 c=sampleRGB(uv),l=sampleRGB(uv-dx),r=sampleRGB(uv+dx),u=sampleRGB(uv+dy),b=sampleRGB(uv-dy);
 vec3 average=(l+r+u+b)*.25;
 // Resolve stepped silhouettes along the edge, not across its normal.
 // Thin isolated highlights also need coverage when opposing taps agree.
 vec2 gradient=vec2(luma(r-l),luma(u-b));
 float edge=max(abs(gradient.x),abs(gradient.y));
 float contrast=abs(luma(c-average));
 float line=smoothstep(.085,.39,contrast);
 if(edge>.065){
  vec2 along=vec2(-gradient.y,gradient.x)*(px*.84/edge);
  vec3 pair=.5*(sampleRGB(uv-along)+sampleRGB(uv+along));
  c=mix(c,pair,.63*smoothstep(.065,.26,edge));
 }
 c=mix(c,average,.32*line-.055*(1.-smoothstep(.018,.08,contrast))*(1.-smoothstep(.04,.14,edge)));
 // Opposing samples cancel the contribution of sloping planar surfaces.
 float shade=0.;
 vec2 axis=vec2(.932,.362);
 for(int i=0;i<6;i++){
 // The occlusion weight is exactly zero from 27 m. Keep rotating the
 // axis for the following bloom pass, even when no depth taps are needed.
 if(z<27.){
 float radius=.024+.029*float(i);
 vec2 offset=axis*px*clamp(radius/(px.y*z),1.4,36.);
 float a=(z-zAt(uv+offset))/radius,d=(z-zAt(uv-offset))/radius;
 float occ=max(0.,clamp(a,-1.,1.)+clamp(d,-1.,1.)-.105);
 shade+=occ*(1.-smoothstep(1.,2.7,max(abs(a),abs(d))));
 }
 axis=mat2(.362,.932,-.932,.362)*axis;
 }
 c*=1.-min(.42,shade*.134)*(1.-smoothstep(12.,27.,z));
 // Keep the combat view in focus. In the selection view defocus only distant scenery.
 float blur=smoothstep(10.,37.,z)*lens*.65;
 vec3 haze=vec3(0.),scatter=vec3(0.);
 float total=0.;
 for(int i=0;i<16;i++){
 // Half as many taps when the focus blur is disabled in combat.
 if(i>=8&&lens==0.)break;
 float t=(float(i)+.5)/(lens>0.?16.:8.);
 axis=mat2(-.73737,.67549,-.67549,-.73737)*axis;
 vec2 q=uv+axis*px*sqrt(t)*(4.+blur*5.);
 vec3 s=sampleRGB(q);
 // Combat keeps the entire frame in focus. Only the haze uses depth.
 if(lens>0.){
 float valid=step(min(6.,z*.6),zAt(q));
 haze+=s*valid;total+=valid;
 }
 scatter+=s*smoothstep(.73,.99,luma(s))*(1.-t);
 }
 c=mix(c,haze/max(1.,total),blur*.95);
 c+=scatter*(lens>0.?.021:.042);
 float y=luma(c);
 c=mix(vec3(y),c,1.055);
 c=c*(.91+.17*smoothstep(.04,.69,c));
 c+=vec3(.009,.017,.024)*(1.-smoothstep(.05,.48,y));
 c+=vec3(.038,.018,.001)*smoothstep(.32,.86,y);
 // Preserve colour ratios on bright stained glass and enchanted metal.
 float peak=max(c.r,max(c.g,c.b));
 float high=max(0.,peak-.76);
 c*=(min(peak,.76)+high/(1.+high*3.1))/max(.0001,peak);
 c*=1.-.085*smoothstep(.24,.71,length(uv-.5));
 gl_FragColor=vec4(c,1.);
 }`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 let loc=gl.getAttribLocation(program,'xy');
 let units=[0,1].map(i=>{gl.activeTexture(gl.TEXTURE0+i);return gl.getParameter(gl.TEXTURE_BINDING_2D)});
 function resizeTarget(){
 width=W;height=H;
 for(let [i,tex] of [color,depth].entries()){
 gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex);
 const format=i?gl.DEPTH_STENCIL:gl.RGBA;
 gl.texImage2D(gl.TEXTURE_2D,0,format,W,H,0,format,i?depthExt.UNSIGNED_INT_24_8_WEBGL:gl.UNSIGNED_BYTE,null);
 for(let p of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,i?gl.NEAREST:gl.LINEAR);
 for(let p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,i?gl.DEPTH_STENCIL_ATTACHMENT:gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
 gl.bindTexture(gl.TEXTURE_2D,units[i])
 }
 }
 return {
 begin(){
 gl.bindFramebuffer(gl.FRAMEBUFFER,target);
 // No attachments change until the next resize.
 if(width===W&&height===H)return true;
 resizeTarget();
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){gl.bindFramebuffer(gl.FRAMEBUFFER,null);return false}
 return true
 },
 present(){
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
 gl.useProgram(program);
 attrs.forEach(a=>gl.disableVertexAttribArray(a));
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,8,0);
 gl.uniform2f(uniformFor(program,'px'),1/W,1/H);
 gl.uniform1f(uniformFor(program,'lens'),me&&!forgeOpen()?0:1);
 for(let [i,tex] of [color,depth].entries()){
 gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.uniform1i(uniformFor(program,i?'depthMap':'scene'),i)
 }
 gl.drawArrays(gl.TRIANGLES,0,3);
 units.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)});
 gl.disableVertexAttribArray(loc);gl.useProgram(prog);gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND)
 }}
}
let lensPass=null;
function prepareLens(){
 try{lensPass=optics()}catch(e){console.warn('Kamera efektleri devre dışı',e)}
}

// Orthographic light-space height field for moving actors, distinct from the baked grove.
// The moving height map only uses position. Use identical projection and
// packing, with the scene's position attribute so both meshes keep their layout.
function heightProgram(){
 const program=gl.createProgram();
 if(!program)return null;
 for(const [type,src] of [[gl.VERTEX_SHADER,`
 attribute vec3 pos;
 uniform vec3 sunBox;
 varying float height;
 void main(){
  height=pos.y;
  gl_Position=vec4((pos.xz+vec2(.88,.64)*pos.y-sunBox.xy)/sunBox.z*2.,.99-pos.y*.106,1.);
 }`],[gl.FRAGMENT_SHADER,`
 precision highp float;
 varying float height;
 void main(){
  float h=clamp(height*.0625,0.,1.)*255.;
  gl_FragColor=vec4(floor(h)/255.,fract(h),0.,1.);
 }`]]){
  const shader=gl.createShader(type);
  if(!shader){gl.deleteProgram(program);return null}
  gl.shaderSource(shader,src);gl.compileShader(shader);
  gl.attachShader(program,shader);gl.deleteShader(shader)
 }
 gl.bindAttribLocation(program,attrs[0],'pos');
 gl.linkProgram(program);
 if(gl.getProgramParameter(program,gl.LINK_STATUS))return program;
 gl.deleteProgram(program);return null
}
function makeSunMap(){
 if(!sunCapable)return null;
 const side=1536,fb=gl.createFramebuffer(),z=gl.createRenderbuffer(),map=gl.createTexture();
 gl.activeTexture(gl.TEXTURE0+8);gl.bindTexture(gl.TEXTURE_2D,map);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,side,side,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 for(let p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST);
 for(let p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,map,0);
 gl.bindRenderbuffer(gl.RENDERBUFFER,z);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,side,side);
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,z);
 let ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.uniform1i(uniformFor(prog,'actorSun'),8);
 if(!ok)return null;
 const heightOnly=heightProgram();
 return ()=>{
  gl.activeTexture(gl.TEXTURE0+8);let playing=me&&!forgeOpen(),span=playing?18:4.65;
 let x=playing?me.x+.78:1,z=playing?me.z+.55:.7;
 let snap=v=>Math.round(v*side/span)*span/side;
 const lift=playing&&inValley()?floorY(me):0;
 x=snap(x+.88*lift);z=snap(z+.64*lift);
 actorBox[0]=x;actorBox[1]=z;actorBox[2]=span;
 gl.uniform3fv(uniformFor(prog,'sunBox'),actorBox);
 gl.bindTexture(gl.TEXTURE_2D,null);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,side,side);
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 if(heightOnly){
  gl.useProgram(heightOnly);
  gl.uniform3f(uniformFor(heightOnly,'sunBox'),x,z,span)
 }else gl.uniform1f(uniformFor(prog,'castShadow'),3);
 drawCasters(2);drawHumans();
 if(heightOnly)gl.useProgram(prog);
 else gl.uniform1f(uniformFor(prog,'castShadow'),0);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);
 gl.bindTexture(gl.TEXTURE_2D,map)
 }
}
let movingSun;
