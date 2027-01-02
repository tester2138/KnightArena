const $=id=>document.getElementById(id),canvas=$("view"),overlay=$("overlay"),ctx=overlay.getContext("2d"),gl=canvas.getContext("webgl",{alpha:true,stencil:true,antialias:!phone,premultipliedAlpha:false});
if(!gl){$("error").textContent="WebGL açılamadı. Chrome'da grafik hızlandırmayı etkinleştir.";throw Error("WebGL")}
let shadowCount=0,W,H,F,eye,fw,rt,up,time=0;
const renderLimit=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),...gl.getParameter(gl.MAX_VIEWPORT_DIMS));
let qualityScale=1;
function resize(){
 const [width,height]=renderSize(screenPrefs.width);
 if(W===width&&H===height)return;
 W=canvas.width=overlay.width=width;H=canvas.height=overlay.height=height;
 gl.viewport(0,0,W,H)
}
resize();addEventListener('resize',resize);
const gradients=gl.getExtension('OES_standard_derivatives')&&gl.getExtension('EXT_shader_texture_lod');
const sunCapable=gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)>=9;
const mirrorCapable=!phone&&gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)>=10;
// Static scenery and animated characters have disjoint, expensive materials.
// Keep the attribute layout identical so the passes can share vertex buffers.
function sceneProgram(actors){
const program=gl.createProgram();
for(let [type,src] of [[gl.VERTEX_SHADER,`
attribute vec3 pos,norm,col;attribute float glow;
uniform float valleyPass,castShadow,cityPass;uniform vec3 eye,rt,fw,up;uniform vec2 focal;
uniform float clock;uniform vec3 sunBox;
varying vec3 surface,wp,N;varying float depth,mat;
void main(){
 wp=pos;
 if(glow== -5.)wp+=eye;
 if(glow< -5.5 && glow> -7.5 && castShadow<.5){
  float tip=glow< -6.5?1.-norm.y:clamp((.995-norm.y)*2.,0.,1.);
  float gust=sin(clock*1.85+pos.x*.72+pos.z*.4)+.42*sin(clock*3.1+pos.z*.33);
  wp.xz+=vec2(.075,.032)*gust*tip*tip;
  if(glow> -6.5&&valleyPass>.5){
   float far=smoothstep(29.,51.,length(pos.xz-eye.xz));
   wp.y-=far*1.14*tip;
  }
 }
 if(castShadow>2.5){
 gl_Position=vec4((pos.xz+vec2(.88,.64)*pos.y-sunBox.xy)/sunBox.z*2.,.99-pos.y*.106,1.);
 N=norm;surface=col;depth=0.;mat=glow;return;
 }
 if(castShadow>1.5){
 gl_Position=vec4((pos.xz+vec2(.88,.64)*pos.y)/(valleyPass>.5?216.:cityPass>.5?98.:72.),.99-pos.y/36.,1.);
 N=norm;surface=col;depth=0.;mat=glow;return;
 }
 if(castShadow>.5){wp.xz+=vec2(.88,.64)*wp.y;wp.y=.006;}
 vec3 d=wp-eye;

 float z=dot(d,fw);
 gl_Position=vec4(dot(d,rt)*focal.x,dot(d,up)*focal.y,z*(valleyPass>.5?1.00026:1.0006)-.17,z);
 if(glow== -5.)gl_Position.z=z*.999997;
 if(glow< -5.5 && glow> -6.5 && valleyPass<.5)gl_Position.y-=smoothstep(32.,68.,z)*.56*focal.y;
 N=norm;surface=col;depth=z;mat=castShadow>.5?22.:glow;
}`],[gl.FRAGMENT_SHADER,`
${gradients?'#extension GL_OES_standard_derivatives : enable\n#extension GL_EXT_shader_texture_lod : enable\n#define GRADIENTS':''}
${actors?'#define ACTORS':''}
precision highp float;
varying vec3 surface,wp,N;varying float depth,mat;
uniform float valleyPass,winter,cityPass,duelPass;
uniform vec3 eye,lightPos,lightTint;
uniform vec4 eclipse;
uniform float reflection;
${mirrorCapable?'#define MIRROR':''}
#ifdef MIRROR
uniform vec2 screenSize;uniform vec3 rt,fw;uniform float waterWeight;
uniform sampler2D polish;
#endif
uniform float clock,mosaicTime;
uniform sampler2D noiseMap;
float noise2D(vec2 p){return texture2D(noiseMap,p/256.).r;}
float fb(vec2 p){return noise2D(p)*.49+noise2D(p*2.1)*.28+noise2D(p*4.4)*.15+noise2D(p*9.1)*.08;}
vec2 panorama(vec3 r){
 return vec2(.5+atan(-r.x,-r.z)*.159155,.5-asin(clamp(r.y,-1.,1.))*.31831);
}
uniform sampler2D groundMap,bumpMap,skyMap,plants,shade,faces,pores;
uniform float ready,castShadow;
uniform vec3 sunBox;
${sunCapable?'#define SUN_MAP':''}
#ifdef SUN_MAP
uniform sampler2D actorSun;
float movingCover(vec3 p){
 if(sunBox.z<.1)return 1.;
 vec2 q=(p.xz+vec2(.88,.64)*p.y-sunBox.xy)/sunBox.z+.5;
 float weight=1.-smoothstep(.39,.495,max(abs(q.x-.5),abs(q.y-.5)));
 if(weight<.01)return 1.;
 float shadow=0.;
 float y=p.y+.012+sunBox.z*.0011;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
 vec2 h=texture2D(actorSun,q+vec2(float(i),float(j))/1536.).rg;
 shadow+=smoothstep(y,y+.027,dot(h,vec2(16.,16./255.)));
 }
 return 1.-weight*shadow*.048;
}
#endif
vec2 tile(vec2 p,vec2 offset){return offset+(.0078125+.484375*fract(p));}
vec3 tex(sampler2D m,vec2 p,vec2 offset){
 #ifdef GRADIENTS
 return texture2DGradEXT(m,tile(p,offset),dFdx(p)*.41,dFdy(p)*.41).rgb;
 #else
 return texture2D(m,tile(p,offset),-.35).rgb;
 #endif
}
// Tangents of four travelling waves. Fine ripples attenuate with distance,
// leaving broad swells and the silhouette of the far bank at grazing angles.
vec3 waterSurface(vec2 p,float shore,vec3 V,vec3 L,vec3 sky,vec3 sun,float night){
 float canal=cityPass;
 float current=valleyPass*(1.-smoothstep(10.,16.,abs(p.y)));
 float t=clock*(1.-.43*canal);
 vec2 drift=vec2(t*(.065+.36*current),.026*t);
 vec2 q=p-drift;
 float wind=noise2D(q*.19);
 vec4 phase=vec4(dot(q,vec2(.94,1.42)),dot(q,vec2(2.71,-.86)),dot(p,vec2(-1.78,5.3)),dot(q,vec2(4.23,10.9)));
 phase+=vec4(-1.64,-2.12,3.85,-4.24)*t+wind*vec4(.62,1.35,2.6,3.1);
 vec4 wave=cos(phase);
 float close=1.-smoothstep(8.,48.,depth);
 vec2 slope=vec2(.015,.023)*wave.x+vec2(.019,-.006)*wave.y+
            close*(vec2(-.007,.022)*wave.z+vec2(.005,.013)*wave.w);
 vec2 fine=tex(bumpMap,q*vec2(.073,.36)-vec2(.013,.087)*t,vec2(.5,0.)).xy-.5;
 vec2 crossWind=tex(bumpMap,vec2(q.x+.4*q.y,q.y-.4*q.x)*vec2(.19,.095)+.041*t,vec2(.5,0.)).xy-.5;
 slope=(slope+(fine+crossWind)*(.032+.081*close))*(.65+wind)*(.83+.5*current);
 // Impact waves radiate out from the two high falls and the city fountain.
 vec2 centre=canal>.5?vec2(-7.,3.):sign(p.y)*vec2(89.68,84.95);
 vec2 radial=p-centre;
 float dist=length(radial);
 float crest=dist*(canal>.5?18.:6.7)-t*5.7+wind;
 float wake=exp(-abs(dist-(canal>.5?1.84:3.6))*(canal>.5?2.4:.48));
 slope+=radial/max(.1,dist)*wake*(.095*cos(crest)+.057*wave.w);
 vec3 n=normalize(vec3(slope.x,1.,slope.y));
 vec3 ray=reflect(-V,n);
 float nv=clamp(dot(n,V),0.,1.);
 float fresnel=.043+.925*pow(1.-nv,4.5);
 float shallows=1.-smoothstep(.0,4.1,shore+.16*wave.x);
 float path=max(0.,shore)*(.34+.68*(1.-nv));
 vec3 scatter=mix(vec3(.024,.207,.221),vec3(.031,.375,.32),shallows);
 vec2 bed=p+(.05+.5*(1.-shallows))*slope-.21*V.xz;
 vec3 pebble=tex(groundMap,bed*.32,vec2(.5,0.))*vec3(.98,1.23,.94);
 // Two independently advected contour fields focus sunlight on the stones.
 float filaments=abs(noise2D(bed*3.1+.19*t+crossWind)-noise2D(bed*3.6-.27*t+fine.yx));
 float caustic=1.-smoothstep(.01,.11,filaments);
 pebble+=sun*caustic*(.082+.16*wind)*close;
 vec3 body=mix(scatter,pebble,exp(-path*vec3(1.5,.68,.85))*.84);
 body*=.82+.3*wind;
 vec3 reflected=mix(sky,texture2D(skyMap,panorama(ray),1.7).rgb,.55-.47*night);
 #ifdef MIRROR
 if(screenSize.x>0.&&reflection<.5&&wp.y<.09){
  vec2 uv=gl_FragCoord.xy/screenSize;
  vec2 bend=vec2(dot(slope,rt.xz),dot(slope,fw.xz));
  vec2 st=uv+clamp(bend*vec2(.115,.25)*(.45+.55*close),vec2(-.028),vec2(.028));
  float guard=smoothstep(0.,.034,min(min(st.x,1.-st.x),min(st.y,1.-st.y)));
  float fade=guard*(1.-smoothstep(35.,60.,depth))*waterWeight;
  vec3 scene=texture2D(polish,st).rgb;
  reflected=mix(reflected,scene,fade);
  fresnel+=.2*fade*(1.-fresnel);
 }
 #endif
 vec3 water=mix(body,reflected,fresnel);
 float nh=clamp(dot(n,normalize(V+L)),0.,1.);
 water+=sun*(.73*pow(nh,620.)+.137*pow(nh,56.));
 float wavefront=shore+.117*wave.z+.51*(wind-.5);
 float lace=noise2D(q*5.+fine*1.8+.18*t);
 float bubbles=smoothstep(.43,.77,lace*.7+.35*noise2D(p*1.15+wave.y*.18));
 float foam=(1.-smoothstep(.02,.34,abs(wavefront-.19)))*bubbles;
 foam+=.29*bubbles*(1.-smoothstep(.016,.15,abs(wavefront-.68+lace*.2)));
 if(valleyPass>.5){
  vec2 delta=(p-vec2(90.,84.)*sign(p.y));
  vec2 axis=vec2(.946,.324*sign(p.y));
  vec2 local=vec2(dot(delta,axis),dot(delta,vec2(-axis.y,axis.x))-1.38);
  float surge=length(local*vec2(.18,.45))+.47*(lace-.5);
  foam+=1.-smoothstep(.74,1.31,surge);
 }
 foam+=wake*smoothstep(.18,.91,lace+.35*sin(crest))*.76;
 return mix(water,vec3(.8,.91,.87),min(.9,foam));
}
// Analytical pixel coverage for thin inlaid metal, also on WebGL without derivatives.
float insetLine(float distanceToLine,float halfWidth,float footprint){
 float aa=max(.001,footprint*.55);
 return (1.-smoothstep(max(0.,halfWidth-aa),halfWidth+aa,distanceToLine))*min(1.,2.*halfWidth/(halfWidth+aa));
}
float cover(vec3 p){
 vec2 q=(p.xz+vec2(.88,.64)*p.y)/(valleyPass>.5?432.:cityPass>.5?196.:144.)+.5;
 if(max(abs(q.x-.5),abs(q.y-.5))>.497||p.y>62.)return 1.;
 vec2 x=vec2(.00039,0.);
 vec4 heights=vec4(texture2D(shade,q+x).r,texture2D(shade,q-x).r,texture2D(shade,q+x.yx).r,texture2D(shade,q-x.yx).r);
 vec4 s=smoothstep(vec4(p.y+.22),vec4(p.y+.72),heights*64.);
 return 1.-.54*dot(s,vec4(.25));
}
void main(){
 if(castShadow>2.5){
 float h=clamp(wp.y*.0625,0.,1.)*255.;
 gl_FragColor=vec4(floor(h)/255.,fract(h),0.,1.);return;
 }
 // Stencil projection is submitted before the character material pass.
 // Return its translucent ink before any packed dyes can reach the framebuffer.
 if(castShadow>.5&&castShadow<1.5){gl_FragColor=vec4(.045,.07,.11,.47);return;}
 if(reflection>.5){
  if(abs(mat+3.6)<.04||wp.y<-.012)discard;
  #ifndef ACTORS
  if(mat<-.5&&mat> -1.5){
   // Only the exposed slopes need to appear above the reflected shoreline.
   if(valleyPass<.5||wp.y<.042)discard;
   vec3 hill=vec3(.34,.38,.22)*(.86-.34*surface.r)*(1.-.68*eclipse.w);
   gl_FragColor=vec4(mix(hill,vec3(.39,.49,.57),smoothstep(22.,185.,depth)),1.);return;
  }
  #endif
 }
 #ifdef ACTORS
 // Hero skills. One camera-facing patch, depth-tested with the weapon.
 // N.z is negative while energy gathers, then advances with contact time.
 if(mat>33.5){
  float id=floor(mat+.5)-34.,role=floor(id/7.),skill=mod(id,7.);
  float t=abs(N.z),charge=1.-step(0.,N.z);
  vec2 q=N.xy;
  float r=length(q);
  if(r>1.)discard;
  float a=atan(q.y,q.x+.00001)+.39*skill;
  float sweep=mix(t,1.-t,charge);
  float pulse=noise2D(q*5.7+vec2(.31*id,-3.7*sweep));
  float ray=cos((4.+mod(skill,3.))*a);
  float scale=.39+.41*sweep;
  float value=0.;
  if(role<.5){
   // The flare of a struck edge and a broken circular shock front.
   value=exp(-abs(sin(a+.42)*r)*38.)+.45*pow(abs(ray),14.);
   value+=.61*exp(-39.*abs(r-scale*.63))*(.24+pulse);
  }else if(role<1.5){
   // Counter-rotating hooked slashes surrounding a dark violet core.
   float curl=cos((3.+mod(skill,2.))*a+5.*r-4.*sweep);
   value=pow(max(0.,curl),8.)+.7*exp(-52.*abs(r-.24-pulse*.07));
  }else if(role<2.5){
   // Split vanes and a narrow shaft of wind.
   float u=abs(sin(a)*r);
   value=exp(-47.*u)+.8*exp(-41.*abs(u-.18*abs(cos(a))*r-.031));
   value+=.48*pow(abs(cos(3.*a+r*3.-sweep*4.)),17.);
  }else if(skill==1.||skill==3.||skill==5.){
   float facet=abs(cos(3.*a));
   value=pow(facet,27.)+.85*exp(-72.*abs(r*(1.+.14*facet)-scale*.68));
  }else if(skill==2.){
   value=pow(abs(sin(2.*a+2.1*pulse)),19.)*1.48;
  }else{
   float blaze=r+(.5-pulse)*.47+.05*ray;
   value=.89*exp(-6.*abs(blaze-.29))+.72*pow(abs(ray),17.);
  }
  float core=exp(-r*10.);
  float light=core+.72*value*(1.-smoothstep(.0,.89,r))*(.62+.74*pulse);
  float life=mix(1.-smoothstep(.02,1.,t),smoothstep(0.,.98,t),charge);
  vec3 tint=mix(surface*.83,vec3(1.,.984,.86),clamp(core*1.41+.47*light,0.,1.));
  gl_FragColor=vec4(tint,min(.94,light*life)*smoothstep(.38,1.51,depth));return;
 }
 // Hexagonal glacier lances. Local UVs provide veins without a new texture.
 if(mat>31.5){
  float s=N.x,h=N.y,facet=surface.x;
  float veil=noise2D(vec2(s*.91,h*5.3)+surface.y);
  float seam=abs(fract(h*3.1+veil*.83+s*.17)-.5);
  float edge=1.-smoothstep(.0,.12,min(s,1.-s));
  float crack=1.-smoothstep(.008,.032,seam);
  float shine=pow(max(0.,facet),5.);
  vec3 glass=mix(vec3(.042,.19,.46),vec3(.39,.81,.95),.14+.57*facet+.29*veil);
  glass+=vec3(.55,.83,1.)*(.46*edge+.28*crack+.64*shine+.31*h*h);
  gl_FragColor=vec4(glass,N.z*(.59+.2*facet+.16*edge));return;
 }
 // Soft turbulent plumes. The same camera-facing patch carries flame, venom,
 // powdered ice and eclipse dust with independent density and updraft.
 if(mat>29.5){
  vec2 st=N.xy;
  float hot=step(30.5,mat);
  float seed=dot(surface.xy,vec2(7.,5.))+fract(mat)*19.;
  vec2 uv=st*vec2(2.21,1.81)+vec2(seed,-clock*(1.34+hot*1.41));
  float eddy=fb(uv+fb(uv*.74+vec2(clock*.69,seed))*1.86);
  float density=.93-dot(st,st)+1.31*(eddy-.51)-max(0.,st.y)*.22;
  float a=smoothstep(.05,1.14,density)*(1.-smoothstep(.71,1.,length(st)));
  vec3 ember=mix(surface*.21,surface*1.42,smoothstep(.22,.96,density));
  ember=mix(ember,vec3(1.,.81,.34),hot*smoothstep(.69,1.11,density));
  ember+=vec3(1.,.92,.81)*smoothstep(1.07,1.32,density)*.86;
  float flamelet=smoothstep(.46,.72,eddy+.12*sin(uv.x*6.+clock*3.+eddy*8.));
  ember+=hot*vec3(.68,.44,.08)*flamelet;
  a*=mix(1.,.54+.39*flamelet,hot);
  gl_FragColor=vec4(ember,min(.92,a*N.z)*smoothstep(1.,4.,depth));return;
 }
 // Hunt decals. Normal.xy is local disc position, z the safe radius.
 // The leading edge moves through exactly the annulus tested by the server.
 if(mat>27.5){
  float dist=length(N.xy),hole=N.z,t=clamp(mat-28.,0.,1.);
  if(dist>1.||dist<hole)discard;
  float d=(dist-hole)/(1.-hole);
  float rim=1.-smoothstep(0.,.044,1.-d);
  if(hole>.001)rim+=1.-smoothstep(0.,.043,d);
  float crest=exp(-32.*abs(d-t));
  float spoke=abs(fract(atan(N.y,N.x+.00001)*3.1831+.5)-.5);
  float tooth=(1.-smoothstep(.0,.038,spoke+(.954-d)*.99))*
    smoothstep(.86,.95,d)*(1.-smoothstep(.95,.977,d));
  float pulse=.5+.5*sin(22.*d-clock*6.);
  vec3 glow=mix(surface,vec3(1.,.94,.83),.62*crest+.35*tooth+.17*rim);
  float alpha=.116+.11*t+.053*pulse+.13*(1.-smoothstep(t,t+.05,d))+.32*crest+.77*rim+.39*tooth;
  gl_FragColor=vec4(glow,min(.95,alpha));return;
 }
 // Radial falloff in camera space. Occluded sparks don't leak through bodies.
 if(mat>26.5){
  float d=length(N.xy);
  float falloff=exp(-4.6*d)*(1.-smoothstep(.67,1.,d));
  gl_FragColor=vec4(mix(surface,vec3(1.,.98,.89),exp(-17.*d)),min(1.,N.z*falloff));return;
 }
 // Depth-tested soft light around the winter lanterns.
 if(mat>25.5){
  float d=length(N.xy);
  float glow=(exp(-d*4.)*.7+exp(-d*13.))*(1.-smoothstep(.68,1.,d));
  gl_FragColor=vec4(surface,glow*N.z);return;
 }
 // Energy ribbons carry longitudinal distance, lateral distance and life in N.
 if(mat>24.){
  vec2 st=N.xy;
  float flow=fb(vec2(st.x*12.-clock*5.,st.y*4.+clock*.6));
  float y=st.y+.21*(flow-.5)*(1.-st.y);
  float core=exp(-abs(y-.82)*39.);
  float strand=exp(-abs(y-.54-.09*sin(st.x*19.+flow*6.))*67.);
  core+=strand*(.22+.59*flow);
  float filament=pow(.5+.5*sin(y*61.+flow*12.-clock*4.),6.);
  float veil=smoothstep(.01,.82,y)*(1.-smoothstep(.82,1.,y));
  vec3 fire=mix(surface*1.28,vec3(1.,.985,.89),min(1.,core*1.85+filament*.18));
  gl_FragColor=vec4(fire,min(1.,(core*1.6+veil*(.24+filament*.66+flow*.57))*N.z));return;
 }
 if(mat>20.){gl_FragColor=vec4(.045,.07,.11,.47);return;}
 if(mat>13.5){
 vec2 u=N.xy;
 float seed=N.z;
 bool flame=mat>16.;
 vec2 air=u*vec2(3.4,2.4)+vec2(seed*5.4,-clock*(flame?8.:1.7));
 float swirl=fb(air+fb(air*.63)*3.1);
 float dens=1.-smoothstep(.08,1.,dot(u,u)+.76*(swirl-.48));
 if(flame){
 float heat=clamp(1.-.52*(u.y+1.)-.41*abs(u.x)+1.53*(swirl-.5),0.,1.);
 vec3 fire=mix(vec3(.57,.091,.018),surface,smoothstep(.04,.45,heat));
 fire=mix(fire,vec3(1.,.94,.58),smoothstep(.45,.89,heat));
 gl_FragColor=vec4(fire,dens*(mat-17.)*smoothstep(.04,.49,heat));
 }else gl_FragColor=vec4(surface*(.47+.79*swirl),dens*swirl*(mat-14.));
 return;
 }
 #endif
 vec4 leaf=vec4(1.);
 if(mat< -5.5&&mat> -7.5){
 leaf=texture2D(plants,N.xy,-.86);
 if(leaf.a<(mat< -6.5?.46:.26))discard;
 // Restore blade colour lost to transparent texels in distant mip levels.
 if(mat> -6.5){
  leaf.rgb=min(vec3(1.),leaf.rgb/max(.43,leaf.a));
  // Break up the straight edge of each tuft where it meets the soil.
  float root=(.996-N.y)*2.;
  if(root<.17&&root<.135*noise2D(wp.xz*18.))discard;
 }
 }
 if(castShadow>1.5){gl_FragColor=vec4(clamp(wp.y/64.,0.,1.));return;}
 vec3 V=normalize(eye-wp),L=normalize(vec3(-.88,1.,-.64)),sun=vec3(1.,.865,.66);
 float shine=max(0.,dot(-V,L));
 vec3 mist=mix(vec3(.565,.653,.699),vec3(1.,.831,.618),pow(shine,4.));
 mist+=vec3(.091,.027,-.033)*cityPass;
 mist+=vec3(.024,.005,-.021)*(1.-valleyPass-cityPass);
 mist=mix(mist,vec3(.5,.682,.704)+vec3(.46,.19,.09)*pow(shine,4.),duelPass*.57);
 sun=mix(vec3(1.09,.84,.575),vec3(1.04,.928,.762),valleyPass);
 float twilight=eclipse.w;
 float frostvale=valleyPass*(1.-smoothstep(26.,95.,length(eye.xz-vec2(-4.,-166.))));
 float cinder=valleyPass*(1.-smoothstep(27.,103.,length(eye.xz-vec2(177.,-92.))));
 float voidsky=valleyPass*(1.-smoothstep(27.,103.,length(eye.xz-vec2(-177.,92.))));
 twilight=max(twilight,max(.9*voidsky,.79*frostvale));
 mist=mix(mist,vec3(.098,.118,.195)+.18*eclipse.rgb,twilight);
 sun=mix(sun,vec3(.57,.63,.86)+.23*eclipse.rgb,twilight);
 mist=mix(mist,vec3(.28,.17,.39),voidsky);
 mist=mix(mist,vec3(.64,.27,.19),cinder);
 mist=mix(mist,vec3(.31,.55,.67),frostvale);
 vec3 c=surface;float alpha=1.;
 #ifndef ACTORS
 if(mat< -4.5&&mat> -5.5){
 // Only the sky above the photographic horizon is visible. Near and
 // distant ridges are geometry, so the skyline has parallax as the player moves.
 vec3 ray=normalize(vec3(-V.x,max(.013,-V.y*1.08+.038),-V.z));
 vec3 vault=texture2D(skyMap,panorama(ray)).rgb;
 float horizon=pow(max(0.,1.-ray.y),3.);
 float dawn=pow(max(0.,dot(ray,normalize(vec3(-.88,.36,-.64)))),8.);
 vec3 air=mix(vec3(.94,.826,.7),vec3(.26,.53,.72),smoothstep(.0,.53,ray.y));
 vec2 plane=ray.xz/(.21+ray.y);
 float vapor=fb(plane*2.71+clock*vec2(.014,.004));
 air=mix(air,vec3(.994,.941,.867),.72*smoothstep(.46,.68,vapor));
 c=mix(air,vault*vec3(.96,1.,1.045),ready*.75*smoothstep(.08,.32,ray.y));
 c=mix(c,mist,.62*horizon);
 c+=vec3(.36,.196,.091)*dawn+sun*.28*pow(shine,36.);
 float disc=length(ray-L);
 c+=sun*(.87*(1.-smoothstep(.014,.019,disc))+.31*exp(-disc*14.));
 if(twilight>0.){
  vec3 moon=normalize(vec3(.235,.414,-1.));
  float d=length(ray-moon);
  vec3 dusk=c*vec3(.16,.23,.39)+.07*eclipse.rgb;
  dusk+=pow(noise2D(floor(panorama(ray)*vec2(3100.,1550.))+.5),60.)*.47*smoothstep(.0,.4,ray.y);
  dusk+=eclipse.rgb*(.27*exp(-6.*d)+.65*exp(-50.*abs(d-.074)));
  dusk=mix(vec3(.021,.018,.049),dusk,smoothstep(.069,.073,d));
  dusk+=vec3(1.,.84,.56)*exp(-480.*abs(d-.073));
  if(winter>.5||frostvale>.4){
   // Sample curtains in cylindrical coordinates so the sky stays fixed during camera orbit.
   float az=atan(ray.x,-ray.z),y=ray.y;
   vec3 aurora=vec3(0.);
   for(int j=0;j<3;j++){
    float i=float(j),s=az*3.+clock*.058+i*1.83;
    float u=y-.263-.078*i-.063*sin(s*2.)-.053*cos(s*5.+clock*.091);
    float folds=fb(vec2(68.*sin(s)+u*5.,2.*cos(s)+clock*.19));
    float curtain=smoothstep(-.023,.013,u)*exp(-max(0.,u)*11.);
    aurora+=mix(vec3(.039,.88,.76),vec3(.49,.18,.93),clamp(i*.31+u*3.,0.,1.))*curtain*(.27+folds*.83);
   }
   dusk+=aurora;
   dusk+=vec3(.73,.88,.99)*(1.-smoothstep(.069,.074,d))*(.52+.56*fb(ray.xy*44.));
  }
  c=mix(c,dusk,twilight);
 }
 c=mix(c,c*vec3(1.08,.51,.35)+vec3(.45,.10,.017)*horizon,cinder);
 c+=vec3(.36,.12,.69)*voidsky*pow(horizon,1.36);
 gl_FragColor=vec4(c,1.);return;
 }
 #endif
 vec3 n=normalize(N);if(dot(n,V)<0.)n=-n;
 #ifndef ACTORS
 // Tower windows carry local nave coordinates in N. Leaded panes, a rotating
 // rose and slow clouds share the existing noise map, including in reflections.
 // Frosted lantern glass: hot centre, bronze edges and cooler daylight.
 if(abs(mat+4.15)<.01){
  float h=clamp((wp.y-3.1)/.58,0.,1.);
  float face=abs(dot(normalize(N),V));
  float wick=exp(-12.*(h-.44)*(h-.44))*(.55+.45*face);
  vec3 lamp=mix(vec3(.59,.285,.098),vec3(1.,.875,.59),.21+.76*wick);
  lamp*=.82+.24*twilight+.12*face;
  lamp+=vec3(.08,.068,.04)*smoothstep(.64,.98,face);
  gl_FragColor=vec4(mix(lamp,mist,.48*smoothstep(15.,80.,depth)),1.);return;
 }
 if(abs(mat+4.43)<.012){
  vec2 pane=N.xy;
  float offset=N.z;
  vec2 q=vec2(pane.x,(pane.y-.62)*2.38);
  float radius=length(q),a=atan(q.y,q.x+.00001);
  float spoke=abs(cos(a*5.+.16*clock+offset));
  float petal=abs(radius-.21-.46*spoke);
  float tracery=min(abs(radius-.79),min(abs(radius-.16),petal));
  vec2 tile=fract(vec2(pane.x+pane.y*2.4,pane.x-pane.y*2.4)*2.7);
  vec2 border=min(tile,1.-tile);
  float paneAA=.00042*depth;
  #ifdef GRADIENTS
  paneAA=max(.001,max(fwidth(pane.x),fwidth(pane.y)*2.4));
  #endif
  float lead=1.-(1.-smoothstep(.0,.055+paneAA*2.,min(border.x,border.y)))*.055/(.055+paneAA*2.);
  float ash=noise2D(pane*vec2(3.3,4.5)+vec2(offset,-clock*.46));
  float hot=.29+.52*ash+.19*sin(offset+pane.y*5.-clock*.91);
  vec3 glass=mix(vec3(.039,.034,.086),surface*.92,hot*(.43+.57*lead));
  glass+=surface*.32*exp(-3.2*abs(pane.x));
  glass=mix(glass,vec3(.081,.042,.063),.93*(1.-smoothstep(.032,.066,tracery)));
  glass+=mix(surface,vec3(1.,.94,.75),.46)*(.55*exp(-tracery/(.018+paneAA))*.018/(.018+paneAA)+.32*exp(-9.*radius));
  glass/=1.+.76*max(0.,max(glass.r,max(glass.g,glass.b))-.74);
  gl_FragColor=vec4(mix(glass,mist,smoothstep(22.,101.,depth)*.24),1.);return;
 }
 // The reflection is already filtered by the water waves or the rough marble.
 // Keep the silhouettes and lighting, omit subpixel grooves and wet highlights.
 if(reflection>.5){
  vec3 tint=surface;
  if(mat< -5.5)tint*=leaf.rgb*(.58+.46*N.z);
  else if(abs(mat+3.4)<.04)tint=mix(tint,vec3(.92,.96,1.),smoothstep(32.,48.,wp.y)*max(0.,n.y));
  else if(abs(mat+4.25)<.04)tint=vec3(.56,.79,.81);
  else if(abs(mat+3.8)<.04||mat>.5)tint*=1.21;
  else tint*=vec3(.58,.64,.71)+sun*.55*max(0.,dot(n,L));
  tint*=mix(vec3(1.),vec3(.32,.38,.57),twilight*step(mat,.5));
  gl_FragColor=vec4(mix(tint,mist,1.-exp(-.008*max(0.,depth-8.))),1.);return;
 }
 #endif
 float occlusion=mat>0.?1.:cover(wp);
 // Large slow patches of cloud shade also cross rooftops and foliage.
 if(mat<-.5&&mat> -7.5){
  float cloud=noise2D((wp.xz+wp.y*vec2(.88,.64))*.028+clock*vec2(.021,.009));
  occlusion*=.82+.18*smoothstep(.22,.61,cloud);
 }
 #ifdef ACTORS
 // UVs follow the moving body. The constant per-patch dye is packed in RGB555.
 // Suit panels, from the skin out. Filter thread-scale detail as it
 // recedes. The ornament stays registered to the animated mesh.
 if(mat< -29.5){
  vec2 uv=surface.xy;
  vec3 dye=mod(floor(floor(surface.z+.5)/vec3(1024.,32.,1.)),32.)/31.;
  float nv=clamp(dot(n,V),0.,1.),rim=1.-nv;
  float nearField=1.-smoothstep(2.,9.,depth);
  float thread=nearField;
  #ifdef GRADIENTS
  thread*=1.-smoothstep(.002,.014,max(fwidth(uv.x),fwidth(uv.y)));
  #endif
  float grain=texture2D(pores,vec2(.001,.501)+.498*fract(uv*vec2(3.,1.5))).r-.5;
  float grain2=noise2D(uv*vec2(91.,72.))-.5;
  float nl=max(0.,dot(n,L));
  vec3 fill=vec3(.36,.45,.61)+sun*(nl*.87+.1);
  vec3 H=normalize(V+L);
  float nh=clamp(dot(n,H),0.,1.);
  if(mat< -37.5){
   float shaft=abs(uv.x-.5)*2.;
   float barbs=sin(uv.y*252.-shaft*26.+grain2*1.7);
   float rachis=1.-smoothstep(.0,.094,shaft);
   float sheen=pow(clamp(dot(n,H),0.,1.),16.)*(.37+.15*barbs*thread);
   vec3 iridescence=mix(vec3(.19,.33,.56),vec3(.45,.23,.16),nv);
   c=dye*(.34+.64*uv.y+.17*nl+.1*barbs*thread)+sun*sheen;
   c+=iridescence*rim*rim+vec3(.9,.79,.61)*rachis*.45;
  }else if(mat> -30.5||abs(mat+33.)<.5){
   bool blade=mat< -32.5;
   float t=uv.y;
   float ridge=cos(uv.x*75.39822);
   float score=sin(t*113.+6.*sin(uv.x*4.2+2.*sin(t*24.))+grain2*1.6);
   float bevel=blade?1.-smoothstep(.02,.19,uv.x):smoothstep(.8,.99,ridge);
   float edge=blade?abs(uv.x-.76):abs(abs(t-.5)-.36+.039*ridge);
   float wire=(1.-smoothstep(.006,.021,edge))*nearField;
   float inlay=blade?1.-smoothstep(.01,.05,abs(abs(fract(t*9.)-.5)+abs(uv.x-.76)-.142)):
    smoothstep(.43,.89,cos(uv.x*150.7964+sin(t*51.)))*smoothstep(.35,.46,abs(t-.5));
   wire=max(wire,inlay*thread);
   float relief=blade?.017*score:.054*sin(uv.x*75.39822);
   vec3 tangent=normalize(cross(n,abs(n.y)>.97?vec3(1.,0.,0.):vec3(0.,1.,0.)));
   vec3 polished=normalize(n+tangent*(relief*nearField+grain2*.037*thread)+vec3(.03,.065,-.02)*grain);
   vec3 R=reflect(-V,polished);
   float shineLine=1.-smoothstep(.0,.087,abs(R.y-.29));
   vec3 env=texture2D(skyMap,panorama(R),blade?.82:1.65).rgb;
   vec3 alloy=mix(dye,vec3(.89,.63,.31),wire*.88);
   alloy=mix(alloy,vec3(.79,.86,.96),bevel*(blade?.69:.11));
   float sheen=pow(max(0.,dot(polished,H)),blade?138.:76.);
   float fresnel=.18+.74*rim*rim*rim;
   c=alloy*(fill*.5+env*.95+.07)*(1.+grain*.59+grain2*.12+thread*score*(blade?.11:.025));
   c+=env*fresnel*.54+sun*sheen*.47+vec3(.37,.39,.44)*shineLine*(.23+.56*bevel);
   c+=vec3(.75,.51,.23)*wire*.34;
   if(blade)c+=vec3(.53,.69,.87)*bevel*pow(max(0.,1.-abs(R.x-.27+t*.42)),18.);
  }else if(mat> -31.5){
   float seam=abs(abs(uv.y-.5)-.374);
   float stitch=(1.-smoothstep(.012,.033,seam))*smoothstep(.32,.58,sin(uv.x*276.46))*nearField;
   float wax=pow(nh,24.)*(.22+grain*.64);
   c=dye*fill*(.91+.56*grain2+1.13*grain)+vec3(.81,.64,.52)*(wax+rim*rim*.12);
   c=mix(c,vec3(.73,.49,.25)*fill,stitch*.81);
  }else{
   vec2 st=uv*vec2(289.,169.);
   float twill=sin(st.x+st.y)*sin(st.x-st.y);
   float damask=cos(uv.x*75.39822+1.7*sin(uv.y*24.))*sin(uv.y*42.);
   float braid=abs(abs(uv.y-.5)-.403+.021*sin(uv.x*113.097));
   float gilt=(1.-smoothstep(.003,.017,braid))*.81;
   if(mat< -33.5){
    // Four embroidered seals. Polar petals, an inner compass and a split tail.
    vec2 p=(uv-vec2(.5,.457))*vec2(2.96,4.3);
    float r=length(p),a=atan(p.y,p.x+.00001),order=floor(-mat+.5)-34.;
    float rays=cos((4.+order)*a-1.5708*order);
    float curve=.48+.21*rays+.073*cos(2.*(4.+order)*a);
    float crest=min(abs(r-curve),min(abs(r-.395),abs(r-.296-.082*rays)));
    crest=min(crest,abs(abs(p.x)+abs(p.y)*.72-.145));
    if(p.y>.55&&p.y<1.51)crest=min(crest,abs(abs(p.x)-.16*(1.51-p.y)));
    float border=min(abs(abs(uv.x-.5)-.398),abs(uv.y-.86));
    gilt=max(1.-smoothstep(.012,.034,crest),1.-smoothstep(.004,.014,border));
   }
   vec3 silk=dye*(.94+.15*damask+.43*grain+.15*grain2+.12*twill*thread);
   c=silk*fill+vec3(.23,.21,.24)*rim*rim*.73+sun*pow(nh,13.)*.068;
   c=mix(c,vec3(.87,.606,.28)*(fill*.81+.15+.23*twill*thread),gilt*(.43+.57*nearField));
  }
  c*=mix(.54,1.,occlusion)*(.7+.3*smoothstep(.02,.61,wp.y));
 }else if(mat< -19.5){
  float key=floor(surface.z+.5);
  vec3 dye=mod(floor(key/vec3(1024.,32.,1.)),32.)/31.;
  vec2 uv=surface.xy;
  float weave=noise2D(uv*vec2(23.,31.)),grain=noise2D(uv*102.);
  float scales=step(-20.5,mat);
  float fur=1.-step(.45,abs(mat+21.));
  float shell=1.-step(.45,abs(mat+22.));
  float plate=1.-step(.45,abs(mat+23.));
  float crystal=1.-step(.45,abs(mat+24.));
  float wing=1.-step(.45,abs(mat+25.));
  float bone=1.-step(.45,abs(mat+26.));
  float feather=1.-step(.45,abs(mat+27.));
  float veins=fb(uv*.91),streak=noise2D(uv*vec2(67.,2.)+veins*4.);
  float u=fract(uv.x+.5*mod(floor(uv.y),2.))-.5;
  float lip=fract(uv.y+.97*u*u);
  float ridge=smoothstep(.48,.96,lip)*(1.-smoothstep(.96,1.,lip));
  float border=1.-smoothstep(.006,.095,lip);
  float bars=sin(uv.y*22.+3.*sin(uv.x*6.))+sin(uv.y*31.+uv.x*3.);
  float groove=scales*(ridge-.67*border)*(1.-smoothstep(25.,58.,depth));
  // Attachment-space microrelief. Fade at distance to avoid sparkling on
  // tiny scales, and reuse noise already sampled for the surface.
  float detail=1.-smoothstep(19.,43.,depth);
  float quill=abs(fract(uv.x*.42)-.5);
  float barbs=sin(uv.y*11.+quill*13.+weave*2.);
  float bevel=1.-smoothstep(.014,.087,abs(fract(uv.y*.43)-.5));
  float fracture=1.-smoothstep(.005,.046,abs(veins*.77+.23*weave-.49));
  float facets=(plate*bevel+.62*crystal*fracture+.43*shell*ridge+.29*feather*barbs)*detail;
  float filament=fur+feather;
  vec3 tangent=cross(n,abs(n.y)>.96?vec3(1.,0.,0.):vec3(0.,1.,0.));
  n=normalize(n+tangent*(groove*u*.84+(streak-.5)*(.08+.36*filament))+
    cross(tangent,n)*(.22*groove+.047*(grain-.5)+.034*bone*bars+.27*facets));
  float nv=clamp(dot(n,V),0.,1.),nl=dot(n,L),rim=pow(1.-nv,3.);
  float wrap=.44+.53*max(0.,.26+nl*.74)+.21*n.y;
  float spec=max(0.,dot(normalize(L+V),n));
  float glint=pow(spec,12.)*.16+pow(spec,57.)*(.18+.58*plate+.3*shell);
  vec3 sheen=mix(vec3(1.,.78,.51),vec3(.39,.82,1.),shell+crystal);
  c=dye*(.68+.44*veins+.15*weave+.13*grain+groove*.55+
    filament*.62*(streak-.54)+.094*bone*bars);
  c*=vec3(.74,.81,.95)*wrap+vec3(.35,.25,.16)*max(nl,0.);
  c+=dye*wing*(.14+.68*max(-nl,0.)+.16*bars);
  c+=shell*vec3(.08,.22,.21)*pow(1.-nv,1.62);
  c+=crystal*dye*(.19+.7*smoothstep(.32,.83,veins));
  c+=sheen*(glint+rim*(.14+.26*plate+.3*crystal))*(.78+.36*grain);
  c+=vec3(.41,.59,.94)*pow(max(0.,dot(n,normalize(vec3(.55,.6,.65)))),5.)*(.28+rim*.85);
  c+=detail*(crystal*fracture*vec3(.18,.39,.52)+plate*bevel*vec3(.19,.13,.06)*(.37+spec)
    +shell*rim*(.55+.45*sin(6.28*(nv+veins)))*vec3(.11,.32,.37)
    +dye*feather*(.23*barbs+.41*(1.-smoothstep(.0,.05,quill)))
    +dye*fur*(.25*streak+.13)*pow(1.-nv,2.)+wing*dye*.27*fracture);
  c+=sheen*spec*rim*(.11+.19*filament);
  c*=mix(.64,1.,occlusion)*(.65+.35*smoothstep(.0,.74,wp.y));
 }else if(mat< -7.5){
 float part=-mat-8.;
 float role=floor(surface.z+.5);
 vec2 st=vec2((mod(role,4.)+.002+.996*clamp(surface.x,0.,1.))*.25,(floor(role*.25)+.002+.996*clamp(surface.y,0.,1.))*.25);
 if(part<1.5){
 vec4 base=texture2D(faces,st+vec2(0.,part>.5?.5:0.),-.46);
 if(part>.5&&base.a<.38)discard;
 c=base.rgb;
 if(part<.5){
 vec3 b=texture2D(pores,st).xyz*2.-1.;
 #ifdef GRADIENTS
 vec3 px=dFdx(wp),py=dFdy(wp);
 vec2 tx=dFdx(surface.xy),ty=dFdy(surface.xy);
 vec3 T=cross(py,n)*tx.x+cross(n,px)*ty.x;
 vec3 Bn=cross(py,n)*tx.y+cross(n,px)*ty.y;
 float inv=inversesqrt(max(1.e-18,max(dot(T,T),dot(Bn,Bn))));
 n=normalize(n+.53*(T*b.x+Bn*b.y)*inv);
 #else
 n=normalize(n+.15*vec3(b.x,b.y,0.));
 #endif
 }
 }else{
 c=part<2.5?vec3(.129,.081,.068):part<3.5?(role<.5?vec3(.145,.165,.189):role<1.5?vec3(.17,.102,.17):role<2.5?vec3(.111,.201,.15):vec3(.101,.154,.24)):part<4.5?vec3(.137,.109,.098):vec3(.09,.063,.054);
 c*=.72+.52*noise2D(surface.xy*340.);
 }
 float nl=dot(n,L),rim=pow(1.-clamp(dot(n,V),0.,1.),3.);
 float front=max(0.,dot(n,V));
 float light=max(0.,(nl+.31)/1.31);
 vec3 bounce=vec3(.26,.305,.375)+vec3(.37,.319,.284)*front+.11*n.y;
 c*=bounce+sun*light*.85*occlusion;
 if(part<.5){
 float soft=pow(max(0.,dot(n,normalize(vec3(-.64,.24,.81)))),3.);
 c*=vec3(.98,.99,1.025)+.09*soft;
 c+=vec3(.085,.033,.018)*soft*(1.-light);
 float poresFine=noise2D(surface.xy*530.)-.5;
 c*=1.+.048*poresFine;
 float gloss=pow(max(0.,dot(n,normalize(V+L))),58.);
 c+=vec3(.106,.093,.086)*gloss*(1.+poresFine)*occlusion;
 // Soft red transmission across the light terminator and cool sky fill.
 float terminator=1.-smoothstep(.0,.46,abs(nl+.08));
 c+=vec3(.054,.014,.008)*terminator*(.3+.7*front)*occlusion;
 c+=vec3(.017,.024,.039)*max(.0,n.y)*(1.-light);
 c=mix(vec3(.34),c,1.065);
 c+=vec3(.091,.027,.013)*pow(max(0.,dot(V,-L)),3.)*rim;
 }else if(part<1.5){
 float streak=pow(max(0.,dot(n,normalize(vec3(-.48,.54,.68)))),6.);
 float strands=noise2D(surface.xy*vec2(381.,39.));
 float lobe=dot(n,normalize(L+V));
 float satin=exp(-19.*(lobe-.48)*(lobe-.48));
 c*=.86+.27*strands;
 c+=(vec3(.122,.093,.073)*streak+vec3(.079,.085,.11)*satin)*(.23+strands)*occlusion;
 }
 if(part<.5){
 float scatter=max(.0,dot(n,normalize(vec3(.72,.41,.65))));
 c*=.91+.19*scatter; c+=vec3(.025,.032,.041)*front*(1.-light);
 c+=vec3(.074,.043,.029)*pow(scatter,8.);
 }
 if(part<.5)c+=vec3(.061,.018,.011)*(1.-light)*front;
 c+=sun*pow(max(0.,dot(normalize(L+V),n)),part<1.5?34.:14.)*.13;
 c+=vec3(.57,.71,.82)*rim*(part<1.5?.21:.094);
 c*=.78+.22*occlusion;
 if(part<1.5){
  float key=clamp(dot(n,normalize(vec3(.43,.51,.71))),0.,1.);
  c*=vec3(.93,.95,1.)+.16*key;
  c+=vec3(.93,.77,.54)*rim*.37*max(0.,dot(n,normalize(vec3(.68,.52,-.56))));
 }
 }else
 #endif
 if(mat>2.9){
 alpha=clamp((mat-3.)*.1,0.,1.);
 }else if(mat>0.)c*=mat;
 else if(mat< -5.5){
 c*=leaf.rgb*(.4+.66*N.z+.31*(1.-N.y))*mix(.26,1.,occlusion);
 c*=mix(vec3(.65,.79,.88),vec3(1.12,1.04,.89),occlusion);
 if(valleyPass>.5&&mat< -6.5){
  float rose=1.-smoothstep(22.,64.,length(wp.xz-vec2(90.,84.)));
  float amber=1.-smoothstep(19.,59.,length(wp.xz-vec2(-95.,49.)));
  c=mix(c,c.g*vec3(1.96,1.03,1.41),rose);
  c=mix(c,c.g*vec3(1.91,1.22,.32),amber);
 }
 if(mat< -6.5){
  c*=vec3(.89,1.17,.91)*(.74+.64*(1.-N.y));
  if(N.x>.5)c=c.g*vec3(.54,.88,.72)*(.84+.27*N.z);
  c+=vec3(.26,.154,.048)*pow(shine,4.)*leaf.g*occlusion;
 }
 else{
  float blade=clamp((.995-N.y)*2.,0.,1.);
  float undergrowth=noise2D(wp.xz*.18);
  c*=vec3(.89,.99,.83)*(.82+.34*blade)*(.78+.46*undergrowth);
  c+=sun*vec3(.23,.31,.105)*pow(shine,3.)*blade*occlusion;
  if(valleyPass>.5){
   float dry=1.-smoothstep(32.,62.,length(wp.xz-vec2(-172.,-56.)));
   dry=max(dry,1.-smoothstep(19.,70.,length(wp.xz-vec2(4.,166.))));
   c=mix(c,vec3(1.4,1.03,.55)*c.g,dry);
   c=mix(c,vec3(.55,.75,.98)*(.36+.59*blade),frostvale);
  }
 }
 float autumn=smoothstep(.42,.73,noise2D(wp.xz*.063+wp.y*.014));
 c=mix(c,c.g*vec3(1.46,.85,.32),autumn*(mat< -6.5?.65:.18));
 c+=sun*pow(shine,4.)*.13*leaf.g;
 if(surface.g<.7&&N.x<.5){
  float lightness=.32+.61*leaf.g+.18*N.z+.12*noise2D(wp.xy*9.);
  vec3 petals=mix(vec3(.51,.082,.126),vec3(1.,.84,.78),smoothstep(.48,1.03,lightness));
  c=petals*mix(vec3(1.),vec3(1.,.57,.17),step(.4,surface.g))*(.82+.22*N.z);
 }
 if(winter>.5){
  float dust=fb(wp.xz*1.87+wp.y*1.34);
  float snow=smoothstep(.37,.93,dust*.63+leaf.g*.41+.27*(.57-N.y));
  c=mix(vec3(.025,.088,.16)+leaf.g*.15,vec3(.81,.99,1.13),snow)*occlusion*(.49+.63*leaf.g+.28*N.z);
  if(mat> -6.5){
   float tip=clamp((.995-N.y)*2.,0.,1.);
   float frost=smoothstep(.24,.67,dust*.47+leaf.g*.19+tip*.68);
   c=mix(vec3(.31,.43,.52),vec3(.86,.995,1.08),frost)*(.47+.53*occlusion)*(.85+.25*N.z);
  }
 }
 #ifndef ACTORS
 }else if(mat<-.5&&mat> -1.5){
 vec2 p=wp.xz;float r=length(p);
 float land=fb(p*.54),patch=fb(p*.148);
 float rut=0.,exposed=0.,verge=0.;
 float path=min(abs(p.x),abs(p.y))+.48*sin(r*.68)+2.7*(land-.5);
 if(valleyPass>.5)path=50.;
 float grass=smoothstep(1.15,2.95,path+1.45*(patch-.5));
 float plaza=1.-smoothstep(8.9,10.4,r+land*.92);
 if(valleyPass>.5){
  vec2 a=abs(p);
  float road=min(abs(a.y-120.),min(a.x,abs(a.x-146.)+max(0.,a.y-120.)));
  road=min(road,abs(a.x-clamp((120.-a.y)*.72727,0.,32.))+max(0.,a.y-120.));
  vec2 home=abs(p-vec2(146.,152.)*sign(p.y));
  road=min(road,home.x+max(0.,120.-a.y));
  // Parallel cart ruts follow the actual roads and soften into gravel.
  float tread=abs(road-1.14+.16*(patch-.5)+.034*(land-.5));
  rut=(1.-smoothstep(.063,.24,tread))*(1.-smoothstep(3.,6.,home.x)*.34)*smoothstep(.13,.56,patch);
  verge=1.-smoothstep(.4,2.1,abs(road-3.35+.93*(land-.5)));
  exposed=smoothstep(.16,.37,surface.g+.23*(land-.47)+.17*(patch-.48))+.34*surface.r;
  exposed=clamp(exposed,0.,1.)*smoothstep(1.,4.,road);
  grass=smoothstep(2.35,5.3,road+land+patch);
  grass*=.68+.32*smoothstep(.14,.58,abs(road-1.8)+.16*land);
  plaza=max(plaza,(1.-smoothstep(24.,29.,home.x))*(1.-smoothstep(10.,19.,abs(a.y-163.))));
 }
 if(cityPass>.5){
  float street=min(abs(p.x),abs(abs(p.x)-18.));
  street=min(street,abs(abs(p.x)-max(0.,(13.-p.y)*.49)));
  street=min(street,abs(p.y-8.));
  street=min(street,min(abs(abs(p.x)-26.),abs(abs(p.x)-36.)));
  street=min(street,min(abs(p.y-33.),abs(p.y-62.)));
  if(p.x>32.)street=min(street,abs(p.x-45.));
  if(p.y>40.)street=min(street,abs(abs(p.x)-37.));
  street+=.57*(patch-.5)+.55*(land-.5);
  plaza=max(plaza,1.-smoothstep(2.21,3.13,street));
  grass=smoothstep(2.87,3.92,street+.36*(land-.5));
 }
 vec2 a=p*.231,b=p*.139+land*.018,d=p*.202;
 if(cityPass>.5)d=p*.25+.014*vec2(land,patch);
 vec2 off=vec2(.5,0.),upoff=vec2(0.,.5);
 // Match the atlas order: the path is stone and dirt, the verge is living grass.
 vec3 earth=tex(groundMap,a,off)*vec3(1.23,1.14,1.01);
 vec3 moss=tex(groundMap,b,vec2(0.))*vec3(.87,1.025,.79);
 vec3 stone=tex(groundMap,d,upoff)*vec3(.93,.97,1.02);
 // A rotated second scale breaks long stretches of repeated ground.
 vec2 turn=vec2(.8*p.x-.6*p.y,.6*p.x+.8*p.y);
 float turf=smoothstep(.38,.68,patch+.21*(land-.5));
 moss=mix(moss,tex(groundMap,turn*.061,vec2(0.))*vec3(.68,.96,.72),turf*.69);
 earth=mix(earth,tex(groundMap,turn*.107,off)*vec3(1.26,1.14,1.06),turf*.48);
 // Gravel shows through turf on the windward side. Sunken tracks catch
 // light along the lip and retain a darker, damp core.
 if(valleyPass>.5){
  vec3 shale=earth*vec3(.78,.91,1.02)*(.55+.51*land+.29*patch);
  grass*=1.-exposed;
  earth=mix(earth,shale,exposed);
  earth*=1.-.29*rut-.16*verge+.081*land;
  moss*=mix(vec3(.56,.84,.72),vec3(1.05,1.01,.74),turf);
 }else if(cityPass<.5){
  // Paved ring and interrupted causeways, with a soft verge of crushed stone.
  float ringRoad=min(abs(r-13.1),abs(r-35.6));
  float width=min(min(abs(p.x),abs(p.y)),min(abs(abs(p.x)-abs(p.y))*.707+max(0.,r-36.),ringRoad));
  verge=1.-smoothstep(.25,1.27,abs(width-1.44)+.39*(land-.5));
  grass=smoothstep(1.4,2.32,width+.76*(land-.5)+.72*(patch-.5));
  moss*=mix(vec3(.6,.88,.79),vec3(1.11,1.06,.8),smoothstep(.25,.7,patch));
  earth*=vec3(.88,.79,.67)*(.86+.28*patch);
  plaza=max(plaza,1.-smoothstep(.69,1.61,width+.51*(patch-.5)));
 }
 c=mix(mix(earth,moss,grass),stone,plaza);
 c*=1.-.15*verge*(.42+land);
 if(valleyPass>.5){
  float rim=smoothstep(90.,148.,max(abs(p.x),abs(p.y)*.68)+patch*21.);
  vec3 tint=mix(vec3(.72,1.19,1.07),vec3(1.18,.67,.67),smoothstep(-110.,154.,p.x));
  float ash=smoothstep(104.,192.,abs(p.x)+land*12.);
  vec3 biome=mix(tint,mix(vec3(.66,.56,.86),vec3(.82,.61,.51),step(0.,p.x)),ash);
  float meadow=fb(p*.018);
  c=mix(c,c*biome+vec3(.018,.024,.054),rim*.81);
  c*=mix(vec3(.78,.88,.69),vec3(1.29,1.13,.94),meadow);
  float ice=1.-smoothstep(21.,69.,length(p-vec2(-4.,-166.))+patch*9.);
  float sand=1.-smoothstep(18.,60.,length(p-vec2(-172.,-56.))+patch*9.);
  float sunfield=1.-smoothstep(20.,73.,length(p-vec2(4.,166.))+patch*9.);
  c=mix(c,vec3(.52,.74,.92)*(.69+land*.49)*(.71+.29*grass),ice);
  c=mix(c,earth*vec3(1.61,1.4,.94)*(.69+.31*grass),sand);
  c=mix(c,c*vec3(1.83,1.2,.51),sunfield);
  // Worn flagstones and fine gold seams mark the approaches to the heart.
  float court=1.-smoothstep(14.,23.,length(vec2(p.x,abs(p.y)-22.))+patch*3.);
  vec2 slab=p*vec2(.64,.91);slab.x+=.5*mod(floor(slab.y),2.);
  vec2 edge=abs(fract(slab)-.5);
  float joint=smoothstep(.455,.498,max(edge.x,edge.y));
  c=mix(c,stone*(1.32-.49*joint+.14*noise2D(floor(slab))),court*.89);
  c+=vec3(.41,.27,.1)*court*(1.-smoothstep(.03,.12,abs(abs(p.x)-4.65)));
  float border=200.-max(abs(p.x),abs(p.y));
  c+=vec3(.28,.61,.92)*(1.-smoothstep(.1,.61,abs(border)))*(.74+.18*sin(clock*3.));
 }
 vec3 B=mix(mix(tex(bumpMap,a,off),tex(bumpMap,b,vec2(0.)),grass),tex(bumpMap,d,upoff),plaza)*2.-1.;
 vec3 slope=valleyPass>.5?normalize(N):vec3(0.,1.,0.);
 float relief=mix(.42,.87,max(exposed,verge))*(1.-.56*smoothstep(14.,56.,depth));
 n=normalize(slope+vec3(relief*B.x,0.,-relief*B.y));
 if(valleyPass>.5)c*=1.-.34*surface.r-.086*exposed;
 // Local mineral flecks and broken clods below foot level. Fade before
 // subpixel detail can alias, including on devices without texture gradients.
 if(depth<22.&&cityPass<.5){
  float grit=noise2D(p*26.+B.xy*.33);
  float gravel=smoothstep(.37,.76,land+.28*verge);
  c*=1.+(grit-.5)*(.12+.26*gravel)*(1.-smoothstep(9.,22.,depth));
  c+=vec3(.08,.079,.061)*gravel*smoothstep(.84,.95,grit)*(1.-smoothstep(8.,21.,depth));
 }
 if(cityPass<.5&&valleyPass<.5){
  // A worn ring of eight radiating causeways leads to the arena dais.
  float radius=r+(land-.5)*.37;
  float spoke=abs(abs(p.x)-abs(p.y))*.707;
  float border=min(abs(radius-13.1),abs(radius-35.6));
  float cut=min(border,spoke+max(0.,radius-36.));
  float paved=1.-smoothstep(.92,1.74,cut+patch*.4);
  c=mix(c,stone*vec3(1.02,.91,.75)*(.58+.77*land),paved);
  n=normalize(mix(n,vec3(.65*B.x,1.,-.65*B.y),paved));
  float seam=1.-smoothstep(.018,.065,abs(border-.82));
  c+=vec3(.32,.19,.061)*seam*(.48+.52*patch);
 }
 float footprint=clamp(depth*.003,.009,.65);
 #ifdef GRADIENTS
 footprint=clamp(fwidth(r),.005,.68);
 #endif
 float circle=min(abs(r-9.),abs(r-9.32));
 c=mix(c,vec3(.85,.63,.29),insetLine(circle,.032,footprint));
 c*=.72+.37*land+.26*patch;
 c*=.92+.16*noise2D(p*.047);
 c*=vec3(.36,.43,.53)+sun*max(dot(n,L),0.)*1.05;
 c+=sun*.21*pow(max(0.,dot(reflect(-L,n),V)),19.)*(1.-grass*(1.-plaza));
 float wet=smoothstep(.46,.63,land*.43+patch*.57+B.x*.072+.098*rut)*(1.-grass*(1.-plaza));
 wet*=1.-exposed;
 if(cityPass<.5&&valleyPass<.5){
  float angle=atan(p.y,p.x),arc=abs(fract(angle*5.092958)-.5);
  float rim=min(abs(r-13.1),abs(r-35.6));
  float key=(1.-smoothstep(.86,1.,rim))*(1.-smoothstep(.012,.07,arc));
  c*=1.-.37*key;
  // Octagonal lantern wells light the stone from the edge of the ring.
  float bearing=abs(fract(angle*1.27323954+.5)-.5)*.785398;
  float poolRange=length(vec2(bearing*r,r-(duelPass>.5?22.:46.8)));
  c+=vec3(1.,.47,.108)*(.038+twilight*.37)*(.8+.19*patch)/(1.+.24*poolRange*poolRange);
 }
 vec3 mirror=reflect(-V,normalize(vec3(B.x*.19,1.,-B.y*.19)));
 float fres=.155+.62*pow(1.-abs(V.y),4.);
 c=mix(c,c*.67+texture2D(skyMap,panorama(mirror),3.).rgb*fres*.67,wet);
 float band=abs(r-4.47);
 c=mix(c,vec3(.69,.46,.21),insetLine(band,.032,footprint));
 if(r<9.68&&valleyPass<.5){
  float phi=atan(p.y,p.x), sector=abs(fract(phi*2.54648+.5)-.5);
  float joint=min(abs(fract(r*.82+.12)-.5),sector*r*.322);
  float vein=fb(p*2.3+land*.82);
  float sunburst=abs(r-(2.24+1.22*abs(cos(phi*8.))));
  float arc=abs(r-3.97+.27*cos(phi*16.));
  float ink=min(min(abs(r-1.04),abs(r-4.46)),min(arc,sunburst));
  float filigree=min(abs(ink-.094),min(abs(r-4.63),abs(r-8.78)));
  float stroke=footprint;
  #ifdef GRADIENTS
  stroke=max(stroke,min(.7,fwidth(ink)));
  #endif
  float inlay=max(insetLine(ink,.037,stroke),insetLine(filigree,.016,stroke));
  float petals=1.-smoothstep(-stroke*.5,stroke*.5,r-2.24-1.22*abs(cos(phi*8.)));
  vec3 marble;
  vec3 courtStone=mix(vec3(.51,.525,.53),vec3(.28,.46,.437),duelPass);
  marble=mix(courtStone,duelPass>.5?vec3(.061,.165,.181):vec3(.116,.174,.214),max(petals,smoothstep(3.98-stroke,3.98+stroke,r)*(1.-smoothstep(4.64-stroke,4.64+stroke,r))));
  if(duelPass>.5){
   float lotus=abs(r-6.56-1.26*abs(cos(phi*6.)));
   inlay=max(inlay,insetLine(min(lotus,abs(lotus-.11)),.029,stroke));
  }
  marble*=.54+.53*vein+.57*stone.r;
  marble*=1.+.13*(noise2D(p*41.)-.5)*(1.-smoothstep(.02,.12,footprint));
  marble+=.074*insetLine(abs(vein-.46),.019,footprint*.43);
  marble*=1.-.45*insetLine(joint,.012,footprint);
  marble=mix(marble,vec3(.8,.55,.255)*(.82+.32*patch),inlay);
  if(winter>.5){
   marble=mix(marble*vec3(.38,.69,.96),vec3(.43,1.35,1.65),inlay);
   marble+=vec3(.32,.74,.87)*exp(-abs(vein-.46)*126.)*.41;
  }
  marble*=vec3(.37,.45,.54)+sun*(.29+.51*max(0.,dot(n,L)));
  marble+=sun*pow(max(0.,dot(n,normalize(L+V))),38.)*(.16+.39*inlay);
  #ifdef MIRROR
  if(screenSize.x>0.&&cityPass<.5){
   vec2 pixel=gl_FragCoord.xy/screenSize;
   vec3 image=texture2D(polish,pixel+B.xy*(.005+.009*vein)).rgb;
   float gloss=.137+.41*pow(1.-abs(V.y),3.)+.075*patch;
   marble=mix(marble,image,gloss*(1.-inlay*.6));
  }
  #endif
  c=mix(c,marble,1.-smoothstep(8.86,9.68,r));
 }
 if(winter>.5){
  float bank=smoothstep(8.88,10.25,r+land*.88)*smoothstep(.21,.65,land*.61+grass*.39+patch*.29);
  c=mix(c*vec3(.78,.89,1.),vec3(.77,.88,1.02)*(.74+.37*n.y+.13*patch),bank);
  c+=vec3(.32,.59,.86)*bank*pow(noise2D(p*142.),21.);
 }
 if(valleyPass>.5){
  float bank=7.8+1.24*sin(.17*p.x)+.58*cos(.39*p.x)-abs(p.y);
  vec2 q=p*sign(p.y);
  float lake=20.*(1.-length((q-vec2(90.,84.))/vec2(28.,20.)));
  lake=max(lake,14.*(1.-length((q-vec2(-95.,49.))/vec2(21.,14.))));
  float shore=max(lake,bank)+.43*(land-.5)+.19*(noise2D(p*2.41)-.5);
  if(shore> -2.4){
   vec3 pool=waterSurface(p,shore,V,L,mist,sun,twilight);
   c=mix(c,earth*vec3(.78,.76,.66)*(.7+land*.46),smoothstep(-2.4,-.3,shore));
   c=mix(c,pool,smoothstep(-.08,.08,shore));
   occlusion=mix(occlusion,.43+.57*occlusion,smoothstep(.0,.85,shore));
  }
 }
 if(cityPass>.5&&r>9.32){
  // Chipped stone shoulders and two narrow drainage courses.
  float lane=min(abs(p.x),abs(abs(p.x)-18.));
  lane=min(lane,min(abs(p.y-8.),abs(p.y-33.)));
  float curb=abs(lane-2.36+.048*(land-.5));
  float wear=.55+.45*smoothstep(.22,.63,patch);
  float trim=(1.-smoothstep(.096,.125,curb))*plaza*wear;
  c=mix(c,c*vec3(1.24,1.19,1.03),trim);
  c*=1.-.37*(insetLine(abs(curb-.12),.02,footprint))*plaza*wear;
  c*=.92+.15*smoothstep(.12,.78,patch);
 }
 c*=mix(vec3(.26,.36,.46),vec3(1.),smoothstep(.25,1.,occlusion)*.82+.18);
 if(cityPass>.5){
  vec2 baked=texture2D(noiseMap,(p-vec2(0.,22.))/144.+.5).gb;
  c*=1.-.47*baked.x;
  vec3 lamp=vec3(1.,.46,.108);
  if(p.y< -18.)lamp=p.x< -9.?vec3(.22,.75,1.):p.x>9.?vec3(1.,.13,.083):lamp;
  // Let the normals and damp stone break up the warm pool of light.
  float lightPool=baked.y*(.064+.32*twilight);
  c+=lamp*lightPool*(.76+.42*land+.48*wet)*(.68+.32*n.y);
  c+=vec3(.14,.099,.047)*baked.y*plaza*wet*(1.-abs(V.y));
  c*=1.+.13*plaza*(B.z-.65)*(1.-smoothstep(8.,26.,depth));
 }else if(valleyPass>.5){
  c*=1.-.48*texture2D(noiseMap,p/432.+.5).a;
 }
 }else if(abs(mat+3.6)<.04){
  vec2 p=wp.xz;
  float side=abs(p.x)>41.?min(abs(p.x)-41.,65.-abs(p.x)):min(abs(p.x)-5.,41.-abs(p.x));
  float bank=min(side,2.7-abs(p.y-45.));
  if(p.y<24.)bank=min(4.9-abs(p.x+45.),5.7-abs(p.y-10.));
  if(wp.y>.1)bank=wp.y>1.?1.23-length(p-vec2(-7.,3.)):2.07-length(p-vec2(-7.,3.));
  c=waterSurface(p,bank,V,L,mist,sun,twilight)*mix(.55,1.,occlusion);
 }else if(abs(mat+3.8)<.04){
  // Leaded diamond glass with a different interior behind each window.
  vec2 uv=vec2(abs(n.x)>abs(n.z)?wp.z:wp.x,wp.y);
  vec2 diamond=abs(fract(vec2(uv.x+uv.y*.64,uv.x-uv.y*.64)*3.25)-.5);
  float lead=smoothstep(.412,.493,max(diamond.x,diamond.y));
  float flame=noise2D(floor(wp.xz*.63)+.5);
  vec3 glass=texture2D(skyMap,panorama(reflect(-V,n)),2.4).rgb;
  c=mix(glass*vec3(.34,.46,.53),surface*(.63+.46*flame+.024*sin(clock*4.+flame*27.)),smoothstep(.2,.84,flame+twilight*.48));
  c*=1.-.72*lead*(1.-smoothstep(8.,31.,depth));
 }else if(abs(mat+4.)<.04){
  // A recessed veil lit from within. Its vertical current stays behind the gate crest.
  vec2 p=vec2(wp.x-18.*floor(wp.x/18.+.5),wp.y-3.);
  float radius=length(p*vec2(.98,.68));
  float drift=fb(p*vec2(.95,.58)-vec2(0.,clock*.33));
  float curtain=fb(p*vec2(4.2,.57)+drift*2.8-vec2(0.,clock*.47));
  float rim=smoothstep(1.45,2.84,radius);
  c=surface*(.087+.52*drift*curtain+rim*(.21+.6*curtain));
  c+=surface*.64*pow(max(0.,curtain+rim*.12),5.);
  c+=vec3(.18,.19,.22)*exp(-abs(2.44-radius+.41*(drift-.5))*17.);
 }else if(abs(mat+3.4)<.04){
  // Continuous, warped layers cross facet boundaries. Erosion cuts channels
  // through the snow, with moss on lower shelves and a dark wet waterline.
  float seam=fb(wp.xz*.093+.011*wp.y);
  vec2 uv=wp.xz+vec2(.17,-.13)*wp.y+seam*2.2;
  float ravine=fb(uv*.64+seam*2.);
  float strata=noise2D(vec2((wp.x+wp.z)*.14,wp.y*.83+seam*4.7+ravine*1.8));
  vec2 rockUV=(wp.xz+vec2(.42,-.79)*wp.y)*mix(.47,.086,smoothstep(.0,4.,wp.y))+.064*seam;
  vec3 stone=tex(groundMap,rockUV,vec2(.5,0.));
  vec3 grain=tex(bumpMap,rockUV,vec2(.5,0.))*2.-1.;
  n=normalize(n+vec3(grain.x,grain.y,-grain.x)*.42+
    vec3(.8*(strata-.5),.86*(ravine-.5),.72*(seam-.5)));
  float snow=smoothstep(.3,.57,n.y+.66*(ravine-.5))*smoothstep(29.,43.,wp.y+30.*(seam-.5)+13.*(ravine-.5)+18.*winter);
  float moss=smoothstep(.29,.78,n.y+.67*(ravine-.5))*(1.-smoothstep(3.,22.,wp.y));
  c=mix(surface*(.42+stone*1.27),vec3(.174,.254,.146)*(.4+seam),moss*.74);
  c*=.52+.62*ravine+.31*strata;
  c=mix(c,vec3(.85,.917,.982)*(.56+.52*ravine+.22*strata),snow);
  c*=(vec3(.42,.49,.61)+sun*.87*max(0.,dot(n,L)))*occlusion;
  c*=.61+.39*smoothstep(.01,.34,wp.y);
 }else if(valleyPass>.5&&abs(mat+4.25)<.01){
  vec2 axis=vec2(.946,.324*sign(wp.z));
  float across=dot(wp.xz-vec2(90.,84.)*sign(wp.z),axis);
  float fall=sqrt(max(.1,22.-wp.y));
  vec2 flow=vec2(across*3.2+.22*sin(fall*4.-clock*3.),-fall*1.88+clock*2.6);
  float ribbon=fb(flow);
  float foam=1.-smoothstep(.2,3.3,wp.y+ribbon);
  float threads=fb(vec2(flow.x*4.9+ribbon*1.8,wp.y*.39+clock*3.2));
  ribbon=.59*ribbon+.41*threads;
  float fray=smoothstep(2.21,3.09,abs(across)-.123*(19.8-wp.y));
  if(threads<.16+fray*.51)discard;
  c=mix(vec3(.087,.29,.345),vec3(.74,.862,.876),smoothstep(.23,.78,ribbon));
  c+=.11*pow(max(0.,sin(flow.x*5.+ribbon*3.)),5.);
  c=mix(c,vec3(.83,.93,.94),.62*foam+.29*smoothstep(.53,.8,ribbon));
  c*=.66+.33*occlusion;
 #endif
 }else if(mat< -1.5){
 vec2 uv=vec2(abs(n.z)>abs(n.x)?wp.x:wp.z,-wp.y);
 if(abs(n.y)>.84)uv=wp.xz;
 bool deck=valleyPass>.5&&abs(wp.z)<=11.01&&abs(n.y)>.9;
 if(deck)uv=wp.xz;
 if(mat> -2.5){
 vec2 t=uv*.216;
 vec3 b=tex(bumpMap,t,vec2(.5))*2.-1.;
 c*=tex(groundMap,t,vec2(.5))*2.18;
 float patina=noise2D(uv*.37);
 c*=.85+.25*patina;
 c*=.61+.39*smoothstep(-.15,1.8,wp.y+.35*patina);
 if(abs(n.y)<.65){
  // Variable ashlar courses with a recessed grout bed and worn, bevelled edges.
  float weather=fb(uv*.72);
  vec2 course=uv*vec2(.81,1.61)+.042*b.xy+.045*(weather-.5);
  float row=floor(course.y);
  course.x*=.81+.38*noise2D(vec2(34.5,row+.5));
  course.x+=.5*mod(row,2.)+.29*noise2D(vec2(13.5,row+.5));
  vec2 joint=fract(course)-.5;
  vec2 width=vec2(.5)-abs(joint);
  float seam=min(width.x*1.71,width.y),near=1.-smoothstep(23.,83.,depth);
  float mortar=(1.-smoothstep(.006,.04,seam))*near;
  float block=noise2D(floor(course)+.5);
  vec2 bevel=sign(joint)*(1.-smoothstep(vec2(.01),vec2(.071,.105),width))*near;
  n=normalize(n+.47*vec3(bevel.x*abs(n.z),-bevel.y,bevel.x*abs(n.x)));
  float leak=noise2D(uv*vec2(2.63,.21)+.48*weather);
  c*=1.01-.43*mortar+.38*(block-.5)+.27*(leak-.5)+.16*weather;
  c*=mix(vec3(.86,.91,1.),vec3(1.12,1.,.85),block);
  float moss=smoothstep(.39,.77,weather+.21*mortar+.27*(leak-.5))*(1.-smoothstep(.0,5.3,wp.y));
  c=mix(c,c*vec3(.38,.73,.29),moss);
 }
 // Carved seams in the Tower pavement carry a travelling pulse.
 // Keep the original stone normal, albedo, texture resolution and shadows.
 // Floor codes -2.10 to -2.40, with half a step for interpolation.
 if(mat< -2.075&&mat> -2.425){
  float tier=floor((-mat-2.)*20.+.5)-1.;
  vec3 tint=tier<1.5?vec3(1.,.36,.055):tier<2.5?vec3(.16,.93,.58):
   tier<3.5?vec3(.27,.68,1.):tier<4.5?vec3(1.,.18,.024):
   tier<5.5?vec3(.56,.24,1.):tier<6.5?vec3(.97,.055,.15):vec3(1.,.72,.19);
  float radius=length(wp.xz);
  float a=atan(wp.z,wp.x+.0001);
  // Filter in world units before repeating the pattern. At grazing angles
  // widen narrow lines while conserving their integrated brightness.
  float dr=clamp(depth*.002,.012,.65),ds=dr;
  #ifdef GRADIENTS
  dr=clamp(fwidth(radius),.012,.65);
  vec2 tangent=vec2(-wp.z,wp.x)/max(.001,radius);
  ds=clamp(abs(dot(dFdx(wp.xz),tangent))+abs(dot(dFdy(wp.xz),tangent)),.012,.65);
  #endif
  float row=floor(radius/3.);
  float count=24.*(1.+floor(row/3.));
  float sector=a*(count/6.2831853)-.5*mod(row,2.);
  float across=abs(fract(sector+.5)-.5)*radius*(6.2831853/count);
  float radial=abs(fract(radius/3.+.5)-.5)*3.;
  float seam=max((1.-smoothstep(0.,.044+dr,radial))*.044/(.044+dr),
                 (1.-smoothstep(0.,.038+ds,across))*.038/(.038+ds));
  float band=min(min(abs(radius-4.),abs(radius-8.)),min(abs(radius-22.),min(abs(radius-38.),abs(radius-48.))));
  float brass=(1.-smoothstep(.0,.093+dr,abs(band-.16)))*.093/(.093+dr);
  float core=(1.-smoothstep(.0,.065+dr,band))*.065/(.065+dr);
  float pulse=.5+.5*cos(1.4*radius-1.25*clock+.42*sin(12.*a));
  float vein=abs(noise2D(wp.xz*.42+.23*b.xy)-.48);
  float lava=(1.-smoothstep(.0,.085,vein))*(1.-smoothstep(.04,.29,dr));
  float forge=1.-step(.35,abs(tier-4.));
  float aura=.24*exp(-.27*abs(radius-48.))+.12*exp(-.68*abs(radius-8.));
  c*=(1.02-.11*lava)*(1.-.52*seam);
  c=mix(c,vec3(.62,.39,.185)*(.86+.24*patina),.82*brass);
  c+=tint*(core*(.56+.2*pulse)+.095*exp(-band*3.)+lava*(.09+.38*forge)*pulse+aura*(.81+.19*sin(clock+a*24.)));
  c+=vec3(.22,.19,.16)*core;
  // The 24 window bays cast elongated pools across the hand-cut stone.
  float arcDist=abs(sin(12.*a))*radius/12.;
  float spill=1./(1.+.078*(50.-radius)*(50.-radius)+.34*arcDist*arcDist);
  c+=tint*spill*(.36+.32*patina+.11*b.x);
  // Three orders of engraved lozenges. The border, recessed core and bevel
  // share the slab texture, shadow and pixel footprint instead of flat decals.
  float order=min(abs(radius-8.),min(abs(radius-22.),abs(radius-38.)));
  if(order<2.75){
   float width=radius*.054;
   float edge=(order/2.35+arcDist/max(.24,width)-1.)*width;
   float aa=min(.46,ds+dr*width/2.35);
   float body=1.-smoothstep(-.5*aa,.5*aa,edge);
   float rim=insetLine(abs(edge),.052,aa);
   float etch=insetLine(abs(edge+.17),.022,aa);
   float ridge=insetLine(arcDist,.027,ds);
   vec3 alloy=mix(vec3(.58,.395,.205),tint,.36)*(.71+.32*patina+.14*b.x);
   c=mix(c,c*.52+alloy*.42,body);
   c+=alloy*(rim*.88+body*(etch*.54+ridge*.37));
  }
  float marker=clamp(floor((radius-12.)*.25),0.,tier-1.)*4.+14.24;
  float mark=max(abs(radius-marker)-.24,arcDist-.047);
  c+=tint*.41*(1.-smoothstep(-ds,ds,mark))*(.05/(.05+ds));
  // The travelling filigree used to use subpixel fire ribbons.
  if(radius>3.6&&radius<7.5){
   vec2 phase=(tier+4.)*(1.57079633-a+vec2(.16,-.16)*mosaicTime);
   vec2 dist=abs(radius-vec2(5.1,6.02)-.45*sin(phase));
   float width=.103+dr+.42*ds;
   float ribbon=(1.-smoothstep(0.,width,min(dist.x,dist.y)))*.103/width;
   c+=mix(tint,vec3(1.,.85,.53),.28)*ribbon*.64;
  }
 }
 if(deck){
  vec2 bond=uv*vec2(.69,1.22);
  bond.x+=.5*mod(floor(bond.y),2.);
  vec2 gap=abs(fract(bond)-.5);
  float seam=smoothstep(.455,.5,max(gap.x,gap.y));
  c*=(1.12+.19*noise2D(floor(bond))-.49*seam);
  n=normalize(n+vec3(b.x,0.,b.y)*.27);
 }
 if(!deck)n=normalize(n+vec3(b.x*abs(n.z),b.y,b.x*abs(n.x))*.52);
 }else if(abs(mat+3.2)<.04){
  vec2 slate=vec2(uv.x*2.61,-wp.y*3.39);
  slate.x+=.5*mod(floor(slate.y),2.);
  vec2 cell=fract(slate);
  float scale=1.-smoothstep(17.,54.,depth);
  float lip=smoothstep(.04,.18,cell.y)-smoothstep(.84,1.,cell.y);
  float gap=1.-smoothstep(.01,.073,min(cell.x,1.-cell.x));
  c*=.86+.36*noise2D(floor(slate)+.5)+scale*(.17*lip-.32*gap-.22*smoothstep(.91,1.,cell.y));
  c+=vec3(.11,.145,.164)*pow(max(0.,dot(V,reflect(-L,n))),7.);
 }else{
  float grain=fb(uv*vec2(9.,.67));
  c*=.69+.58*grain+.063*sin(105.*uv.x+grain*16.);
 }
 if(winter>.5)c=mix(c,vec3(.75,.88,1.),smoothstep(.18,.84,n.y+.27*noise2D(uv*6.)));
 c*=(vec3(.42,.5,.61)+sun*max(dot(n,L),0.)*.9)*mix(.23,1.,occlusion);
 c+=sun*pow(max(0.,dot(n,normalize(L+V))),23.)*.09*occlusion;
 }else{
 vec2 uv=(wp.xy+wp.z*vec2(.55,.93));
 // Suppress subpixel metal sparkle without blurring silhouettes.
 float micro=1.-smoothstep(2.,19.,depth);
 float scratch=(noise2D(uv*290.)-.5)*micro;
 float bevel=(noise2D(uv*49.)-.5)*micro;
 float metal=mat<-.1?0.:smoothstep(.095,.27,max(c.r,c.b));
 float brush=texture2D(pores,vec2(.501)+.498*fract(uv*vec2(1.58,1.31))).r-.5;
 float grain=texture2D(pores,vec2(.001,.501)+.498*fract(uv*1.39)).r;
 c*=mix(.43+grain*2.11,1.+brush*.72,metal);
 float weave=sin(uv.x*1509.)*sin(uv.y*1511.);
 c*=mix(1.+.055*weave*micro,.91+.16*grain,metal);
 float rough=clamp(mix(.81,.205,metal)+bevel*.10+brush*.16,.225+.12*(1.-micro),.88);
 n=normalize(n+vec3(scratch,.3*bevel+brush*2.,-scratch)*.067);
 vec3 R=reflect(-V,n),halfDir=normalize(L+V);
 float nv=clamp(dot(n,V),0.,1.),nl=max(.0,dot(n,L)),nh=max(.0,dot(n,halfDir));
 float rim=pow(1.-nv,4.);
 float d=rough*rough;d*=d;
 float den=nh*nh*(d-1.)+1.;
 float spec=d/(3.14159*den*den+.0001);
 vec3 env=texture2D(skyMap,panorama(R),rough*4.).rgb;
 vec3 fresnel=mix(vec3(.035),c*vec3(.83,.79,.75),metal);
 fresnel+= (1.-fresnel)*rim;
 float visK=(rough+1.)*(rough+1.)*.125;
 float vis=1./max(.04,4.*mix(nv,1.,visK)*mix(nl,1.,visK));
 float vh=clamp(dot(V,halfDir),0.,1.);
 vec3 directF=mix(vec3(.035),c,metal);
 directF+=(1.-directF)*pow(1.-vh,5.);
 vec3 diffuse=c*.82*(vec3(.38,.46,.62)+sun*nl*.96);
 c=diffuse*(1.-.43*metal)+env*fresnel*(.23+1.08*metal)+sun*min(vec3(.79),directF*spec*nl*vis*.86);
 c+=vec3(.55,.77,1.)*rim*.26;
 if(mat<-.29){
  float nap=pow(1.-nv,2.);
  c+=vec3(.162,.147,.128)*nap+.032*pow(nl,2.);
  c*=.89+.18*noise2D(uv*167.);
 }
 c+=vec3(.77,.83,.92)*metal*.42*pow(max(0.,dot(R,normalize(vec3(.64,.37,-.71)))),16.);
 float strip=pow(max(0.,1.-abs(R.y-.32)),13.);
 c+=strip*metal*vec3(.31,.288,.254);
 c+=vec3(.08,.055,.039)*pow(1.-nv,2.)*(1.-metal);
 c*=.83+.17*smoothstep(.05,.42,wp.y);
 c*=(1.+scratch*.19+bevel*.08)*(.64+.36*occlusion)*(.67+.33*smoothstep(.0,.7,wp.y));
 }
 #ifdef ACTORS
 // Keep colour in gold highlights when the sky and specular lobe coincide.
 if((mat>-.5&&mat<=0.)||mat< -29.5){
  float peak=max(max(c.r,c.g),c.b);
  c/=1.+.66*max(0.,peak-.72);
 }
 #endif
 if(mat< -7.5||mat>-.5&&mat<=0.){
 float edge=pow(1.-max(0.,dot(n,V)),3.);
 c+=edge*max(0.,dot(n,normalize(vec3(.65,.59,-.6))))*vec3(.69,.41,.18);
 }
 #ifdef SUN_MAP
 if(mat<=0.&&(mat> -4.5||mat< -7.5)){
 float sh=movingCover(wp); if(mat< -7.5&&mat> -8.5)sh=mix(1.,sh,.23);
 c*=mix(vec3(.94,1.,1.08),vec3(1.),sh)*sh;
 }
 #endif
 if(valleyPass>.5&&abs(wp.x)<82.&&abs(wp.z)<13.&&wp.y<5.){
  float heat=(1.-smoothstep(5.,13.,abs(wp.z)))*(1.-smoothstep(.0,5.,wp.y));
  c+=vec3(.02,.145,.19)*heat*(.86+.14*sin(clock*3.+wp.x))*(.56+.44*max(0.,-n.y));
 }
 vec3 delta=lightPos-wp;
 c+=lightTint*.36/(1.+dot(delta,delta)*.76);
 if(mat<-.5&&mat> -1.5){
  vec3 reflected=reflect(-V,vec3(0.,1.,0.));
  float flare=pow(max(.0,dot(reflected,normalize(delta))),18.);
  c+=lightTint*flare*(.45+.62*noise2D(wp.xz*21.))/(1.+dot(delta,delta)*.1);
 }
 float veil=exp(-abs(wp.y-1.8)*.28)*(.42+.58*noise2D(wp.xz*.089+clock*.026));
 float fog=1.-exp(-max(0.,depth-5.)*(.0061+.009*veil)*(valleyPass>.5?.61:1.));
 fog*=.71+.29*smoothstep(12.,64.,depth);
 if(valleyPass>.5)fog=mix(fog,1.,smoothstep(195.,355.,length(wp.xz-eye.xz)));
 if(abs(mat+3.4)<.04){
  float altitude=smoothstep(5.,45.,wp.y);
  fog=min(.955,fog*(.97-.27*altitude)+.082*smoothstep(16.,53.,depth));
  mist=mix(mist,vec3(.41,.571,.716),.32*altitude*(1.-twilight));
 }
 if(cityPass>.5&&mat<-.5){
  float distanceFog=smoothstep(23.,84.,depth);
  fog+=distanceFog*(1.-fog)*.33;
 }
 // Thin drifting strata separate near trunks from the valley walls.
 float bandMist=exp(-abs(wp.y-4.3-1.38*sin(wp.x*.09+clock*.094))*.44);
 fog+=(1.-fog)*smoothstep(24.,94.,depth)*bandMist*.24;
 mist+=vec3(.12,.081,.04)*pow(shine,4.)*veil;
 if(mat<=0.){
 c*=vec3(1.03,.99,.953);if(mat<-.5&&mat> -7.5)c=mix(vec3(dot(c,vec3(.27,.6,.13))),c,.78);
 c+=vec3(.003,.019,.036)*(1.-smoothstep(.03,.42,c.g));
 }
 if(mat<=0.&&twilight>0.&&abs(mat+3.8)>.04&&abs(mat+4.)>.04){
  float terrain=mat<-.5&&mat> -7.5?1.:0.;
  float band=exp(-2.8*abs(length(wp.xz)-14.));
  c*=mix(vec3(1.),mix(vec3(.88,.88,1.03),vec3(.49,.57,.76),terrain),twilight);
  if(cityPass>.5&&mat<-.5&&mat> -1.5){
   float pool=texture2D(noiseMap,(wp.xz-vec2(0.,22.))/144.+.5).b;
   c+=vec3(.082,.048,.018)*pool*twilight;
  }
  c+=twilight*eclipse.rgb*(.14*band+.12*pow(1.-clamp(dot(n,V),0.,1.),3.)*(1.-terrain));
 }
 c=mix(c,mist,fog);
 c=mix(c,1.-.22*exp(-(c-.78)/.22),step(vec3(.78),c));
 gl_FragColor=vec4(c,alpha);
}
`]]){
 let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(program,s);gl.deleteShader(s)}
['pos','norm','col','glow'].forEach((a,i)=>gl.bindAttribLocation(program,i,a));
gl.linkProgram(program);
if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
return program
}
const prog=sceneProgram(false),figures=sceneProgram(true);
gl.useProgram(prog);gl.enable(gl.DEPTH_TEST);
// Locations live for the lifetime of a linked program. Avoid querying WebGL during passes.
const locations=new WeakMap(),hasStencil=gl.getContextAttributes().stencil;
function uniformFor(program,key){
 let uniforms=locations.get(program);
 if(!uniforms){uniforms=new Map();locations.set(program,uniforms)}
 if(!uniforms.has(key))uniforms.set(key,gl.getUniformLocation(program,key));
 return uniforms.get(key)
}
// Sampler assignments are permanent, even as the bound shadow map changes.
gl.useProgram(figures);
['noiseMap','groundMap','bumpMap','skyMap','plants','shade','faces','pores','actorSun'].forEach((name,i)=>{
 if(i<8||sunCapable)gl.uniform1i(uniformFor(figures,name),i)
});
gl.useProgram(prog);
let lightFrame;
const actorBox=new Float32Array(3);
function figurePass(reflected=false){
 const U=k=>uniformFor(figures,k),city=showTown(),s=reflected?-1:1;
 gl.useProgram(figures);
 gl.uniform1f(U('reflection'),reflected?1:0);
 gl.uniform1f(U('valleyPass'),inValley()?1:0);
 gl.uniform1f(U('cityPass'),city?1:0);
 gl.uniform1f(U('duelPass'),!city&&!inValley()&&inCourt()?1:0);
 gl.uniform1f(U('winter'),frostActive()?1:0);
 gl.uniform4fv(U('eclipse'),lightFrame.sky);
 gl.uniform3fv(U('lightPos'),lightFrame.pos);
 gl.uniform3fv(U('lightTint'),lightFrame.color);
 gl.uniform3fv(U('sunBox'),actorBox);
 gl.uniform3f(U('eye'),eye[0],eye[1]*s+(city&&reflected?.096:0),eye[2]);
 gl.uniform3f(U('up'),up[0],up[1]*s,up[2]);
 gl.uniform3f(U('fw'),fw[0],fw[1]*s,fw[2]);
 gl.uniform3fv(U('rt'),rt);gl.uniform2f(U('focal'),2*F/W,2*F/H);
 gl.uniform1f(U('clock'),time);
 if(typeof spireMotion!=='undefined'&&w?.mode==='tower')gl.uniform1f(U('mosaicTime'),time*(spireMotion?.matches?.21:1))
}
let geometry=new Float32Array(15000000),idx=0,staticBuffer=gl.createBuffer(),dynamic=gl.createBuffer(),staticCount;
const palette={};
function rgb(c){if(!palette[c])palette[c]=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255);return palette[c]}
function triangle(a,b,c,color,g=0){
 let x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2],nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u,co=rgb(color);
 let j=idx;idx+=30;
 geometry[j]=a[0];geometry[j+1]=a[1];geometry[j+2]=a[2];
 geometry[j+10]=b[0];geometry[j+11]=b[1];geometry[j+12]=b[2];
 geometry[j+20]=c[0];geometry[j+21]=c[1];geometry[j+22]=c[2];
 for(let k=0;k<3;k++,j+=10){
  geometry[j+3]=nx;geometry[j+4]=ny;geometry[j+5]=nz;
  geometry[j+6]=co[0];geometry[j+7]=co[1];geometry[j+8]=co[2];geometry[j+9]=g
 }
}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{let d=hypot(a[0],a[1],a[2])||1;return [a[0]/d,a[1]/d,a[2]/d]},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
// Both primitives emit synchronously. Reuse their unit circles and scratch points.
const circles=[],halfCircles=[];
function unitCircle(n,half=false){
 const table=half?halfCircles:circles;
 if(table[n])return table[n];
 const pair=new Float64Array((n+1)*2);
 for(let i=0;i<=n;i++){
  const angle=(i+(half?.5:0))*TAU/n;
  pair[i*2]=cos(angle);pair[i*2+1]=sin(angle)
 }
 return table[n]=pair
}
const rodPoints=Array.from({length:4},()=>[0,0,0]);
function rod(a,b,r,s,c,g=0,n=5,cap=true){
 const d=norm([b[0]-a[0],b[1]-a[1],b[2]-a[2]]);
 const u=norm(cross(d,Math.abs(d[1])>.98?[0,0,1]:[0,1,0])),v=cross(d,u),circle=unitCircle(n,true);
 let A=rodPoints[0],B=rodPoints[1],C=rodPoints[2],D=rodPoints[3];
 for(let i=0;i<=n;i++){
  const x=circle[i*2],y=circle[i*2+1];
  for(let k=0;k<3;k++){
   const m=u[k]*x+v[k]*y;
   C[k]=a[k]+m*r;D[k]=b[k]+m*s
  }
  if(i){triangle(A,C,B,c,g);if(s){triangle(B,C,D,c,g);if(cap)triangle(B,D,b,c,g)}}
  const prevA=A,prevB=B;A=C;B=D;C=prevA;D=prevB
 }
}
let seed=3289;function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const dark="#162039",steel="#506281",gold="#d89e53",light="#ffdf95",stone="#303c58",pillars=[];
let texture=gl.createTexture(),noisePixels=new Uint8Array(65536);
for(let i=0;i<65536;i++)noisePixels[i]=rand()*256;
gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,256,256,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,noisePixels);gl.generateMipmap(gl.TEXTURE_2D);
gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
const quad=(a,b,c,d,col,g=0)=>{triangle(a,b,c,col,g);triangle(a,c,d,col,g)};
let sceneryStart,sceneryEnd,drawArena;
// Two crossed quads per tuft, in spray() order. Keep the original static
// buffer for the shadow bake and for WebGL implementations without uint indices.
function meadowDraw(start,end,extent=51){
 if(start===end||(end-start)%12||!gl.getExtension?.('OES_element_index_uint'))return null;
 const grouped=extent>51;
 const n=(end-start)/12,centers=new Float32Array(n*2),indices=new Uint32Array(n*12);
 const groups=[];
 for(let i=0;i<n;i++){
  const k=10*(start+i*12);
  const x=centers[2*i]=(geometry[k]+geometry[k+10])*.5;
  const z=centers[2*i+1]=(geometry[k+2]+geometry[k+12])*.5;
  // Guard the bounds and material contract if the mesh ever changes.
  if(Math.abs(x)>extent||Math.abs(z)>extent)return null;
  for(let j=0;j<120;j+=10){
   if(Math.abs(geometry[k+j]-x)>.9||Math.abs(geometry[k+j+2]-z)>.9||
      Math.abs(geometry[k+j+1])>1||geometry[k+j+9]!==-6)return null;
  }
 }
 // A conservative parent per patch. Keep a single draw and original
 // triangle order, including when the camera sweeps across a patch boundary.
 const step=grouped?32:n;
 for(let first=0;first<n;first+=step){
  const last=min(n,first+step);
  let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
  for(let i=first;i<last;i++){
   const x=centers[i*2],z=centers[i*2+1];
   l=min(l,x);r=max(r,x);b=min(b,z);t=max(t,z)
  }
  groups.push({first,last,x:(l+r)/2,z:(b+t)/2,w:(r-l)/2,h:(t-b)/2})
 }
 // The symmetric vertical bound includes both the main and reflected views.
 const view={buffer:gl.createBuffer(),planes:new Float64Array(16),count:-1};
 if(!view.buffer)return null;
 const next=new Float64Array(16);
 function plane(i,v,f){
  const x=next[i]=fw[0]+v[0]*f,y=next[i+1]=fw[1]+v[1]*f,z=next[i+2]=fw[2]+v[2]*f;
  // Include the full height (also reflected), wind, and vertical grass sink.
  next[i+3]=-x*eye[0]-y*eye[1]-z*eye[2]+Math.abs(x)+Math.abs(y)+Math.abs(z)+(i===12?.56*Math.abs(f):0)
 }
 return function drawMeadow(){
  const p=view.planes;
  plane(0,rt,2*F/W);plane(4,rt,-2*F/W);plane(8,up,2*F/H);plane(12,up,-2*F/H);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,view.buffer);
  // Reuse only while the maximum plane drift over the entire meadow is
  // smaller than the extra margin used when the list was built.
  let refresh=view.count<0;
  for(let j=0;j<16&&!refresh;j+=4)
   refresh=extent*(Math.abs(p[j]-next[j])+Math.abs(p[j+2]-next[j+2]))+Math.abs(p[j+3]-next[j+3])>.95;
  if(refresh){
   p.set(next);
   let k=0,firstChange=indices.length,endChange=0;
   for(const group of groups){
    let complete=grouped,outside=false;
    if(grouped)for(let j=0;j<16;j+=4){
     const d=group.x*p[j]+group.z*p[j+2]+p[j+3];
     const margin=group.w*Math.abs(p[j])+group.h*Math.abs(p[j+2])+1e-6;
     if(d+margin< -1){outside=true;break}
     if(d-margin< -1)complete=false
    }
    if(outside)continue;
    for(let i=group.first;i<group.last;i++){
     if(!complete){
      const x=centers[i*2],z=centers[i*2+1];
      if(x*p[0]+z*p[2]+p[3]<-1||x*p[4]+z*p[6]+p[7]<-1||
         x*p[8]+z*p[10]+p[11]<-1||x*p[12]+z*p[14]+p[15]<-1)continue
     }
     const b=start+i*12;
     if(indices[k]===b&&k<view.count){k+=12;continue}
     if(k<firstChange)firstChange=k;
     for(let a=b;a<b+12;a++)indices[k++]=a;
     endChange=k
    }
   }
   if(k){
    if(!grouped||!gl.bufferSubData)gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices.subarray(0,k),gl.DYNAMIC_DRAW);
    else if(!view.capacity||view.capacity<k){
     view.capacity=Math.min(indices.length,Math.ceil(k*1.25));
     gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,view.capacity*4,gl.DYNAMIC_DRAW);
     gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,0,indices.subarray(0,k))
    }else if(endChange>firstChange){
     gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,firstChange*4,indices.subarray(firstChange,endChange))
    }
   }
   view.count=k
  }
  if(view.count)gl.drawElements(gl.TRIANGLES,view.count,gl.UNSIGNED_INT,0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,faceBuffer)
 }
}
// Partition in original triangle order. Never reorder foliage or change the shadow bake.
// Wind displaces x by < .1. Grass sink affects clip y only, so reject on x planes only.
function staticRanges(buffer,count,limit=count,extent=51){
 const ranges=[];
 const meadow=meadowDraw(limit,count,extent),stop=meadow?limit:count;
 const partition=extent>51&&!meadow?count:limit;
 const valley=extent>51,step=valley?192:768;
 for(let start=0;start<partition;start+=step){
  const end=min(start+step,partition);
  let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
  for(let i=start*10;i<end*10;i+=10){
   const x=geometry[i],y=geometry[i+1],z=geometry[i+2];
   x0=min(x,x0);x1=max(x,x1);y0=min(y,y0);y1=max(y,y1);z0=min(z,z0);z1=max(z,z1)
  }
  ranges.push({start,end,x:(x0+x1)/2,y:(y0+y1)/2,z:(z0+z1)/2,
   dx:(x1-x0)/2+.2,dy:(y1-y0)/2+.2,dz:(z1-z0)/2+.2})
 }
 // The valley sky follows the eye. Always submit its first block.
 // Cache the ordered runs for an unchanged camera, including the viewport.
 if(valley){
  const multi=gl.getExtension?.('WEBGL_multi_draw');
  const starts=new Int32Array(ranges.length+1),sizes=new Int32Array(ranges.length+1);
  // Conservative parent boxes never include the camera-following sky.
  for(let i=1;i<ranges.length;i+=12){
   const end=min(i+12,ranges.length);
   let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
   for(let j=i;j<end;j++){
    const r=ranges[j];
    x0=min(x0,r.x-r.dx);x1=max(x1,r.x+r.dx);
    y0=min(y0,r.y-r.dy);y1=max(y1,r.y+r.dy);
    z0=min(z0,r.z-r.dz);z1=max(z1,r.z+r.dz)
   }
   ranges[i].parent={x:(x0+x1)/2,y:(y0+y1)/2,z:(z0+z1)/2,dx:(x1-x0)/2+.001,dy:(y1-y0)/2+.001,dz:(z1-z0)/2+.001,end}
  }
  function view(starts,sizes,reflected){
  let size=0,ex,ey,ez,fx,fy,fz,rx,rz,aspect,vertical;
  return function valleyView(){
   const f=2*F/W,h=2*F/H;
   if(ex!==eye[0]||ey!==eye[1]||ez!==eye[2]||fx!==fw[0]||fy!==fw[1]||fz!==fw[2]||
      rx!==rt[0]||rz!==rt[2]||aspect!==f||vertical!==h){
    ex=eye[0];ey=eye[1];ez=eye[2];fx=fw[0];fy=fw[1];fz=fw[2];rx=rt[0];rz=rt[2];aspect=f;vertical=h;
    size=0;
    const outside=(x,y,z,r,a,b,c,pad)=>x*a+y*b+z*c+r.dx*Math.abs(a)+r.dy*Math.abs(b)+r.dz*Math.abs(c)+pad<0;
    const culled=r=>{
     const x=r.x-ex,y=(reflected?-r.y:r.y)-ey,z=r.z-ez;
     return outside(x,y,z,r,fx+rx*f,fy,fz+rz*f,0)||outside(x,y,z,r,fx-rx*f,fy,fz-rz*f,0)||
        outside(x,y,z,r,fx+up[0]*h,fy+up[1]*h,fz+up[2]*h,0)||
        outside(x,y,z,r,fx-up[0]*h,fy-up[1]*h,fz-up[2]*h,.56*h)
    };
    let first=0;
    for(let i=1;i<ranges.length;i++){
     const r=ranges[i];
     if(r.parent&&culled(r.parent)){
      if(r.start>first){starts[size]=first;sizes[size++]=r.start-first}
      i=r.parent.end-1;first=ranges[i].end
     }else if(culled(r)){
      if(r.start>first){starts[size]=first;sizes[size++]=r.start-first}
      first=r.end
     }
    }
    if(first<stop){starts[size]=first;sizes[size++]=stop-first}
   }
   bindGeometry(buffer);
   if(multi&&size)multi.multiDrawArraysWEBGL(gl.TRIANGLES,starts,0,sizes,0,size);
   else for(let j=0;j<size;j++)gl.drawArrays(gl.TRIANGLES,starts[j],sizes[j]);
   if(meadow&&!reflected)meadow()
  }
  }
  const main=view(starts,sizes,false);
  let reflectedView;
  return (reflected=false)=>{
   if(!reflected)return main();
   if(!reflectedView)reflectedView=view(new Int32Array(starts.length),new Int32Array(sizes.length),true);
   reflectedView()
  }
 }
 return function renderStatic(reflected=false){
  const f=2*F/W,ax=fw[0]+rt[0]*f,az=fw[2]+rt[2]*f,bx=fw[0]-rt[0]*f,bz=fw[2]-rt[2]*f;
  let first=0;
  bindGeometry(buffer);
  for(const r of ranges){
   const x=r.x-eye[0],z=r.z-eye[2],y=(reflected?-r.y:r.y)-eye[1];
   const height=y*fw[1]+r.dy*Math.abs(fw[1]);
   // Support point of the entire box against z + clipX and z - clipX.
   if(x*ax+z*az+height+r.dx*Math.abs(ax)+r.dz*Math.abs(az)<0||
      x*bx+z*bz+height+r.dx*Math.abs(bx)+r.dz*Math.abs(bz)<0){
    if(r.start>first)gl.drawArrays(gl.TRIANGLES,first,r.start-first);
    first=r.end
   }
  }
  if(first<stop)gl.drawArrays(gl.TRIANGLES,first,stop-first);
  if(meadow&&!reflected)meadow()
 }
}
function arena(){
 const polar=(r,a,y)=>[sin(a)*r,y,cos(a)*r];
 for(let i=0;i<96;i++){
 let a=i*TAU/96,b=(i+1)*TAU/96;
 triangle([0,0,0],polar(55,a,0),polar(55,b,0),dark,-1);
 quad(polar(145,a,-12),polar(145,b,-12),polar(145,b,130),polar(145,a,130),dark,-5);
 triangle(polar(145,a,130),polar(145,b,130),[0,150,0],dark,-5);
 }
 sceneryStart=idx/10;
 for(let i=0;i<40;i++){
 let a=i*TAU/40,b=(i+1)*TAU/40,gate=i%10===0;
 let wall=(r,h,H,c)=>quad(polar(r,a,h),polar(r,b,h),polar(r,b,H),polar(r,a,H),c,-2);
 if(!gate&&i%10!==4&&i%10!==5&&i%10!==6){wall(54,-1,4.5,"#766f61");wall(53.8,4.5,4.9,"#ab9270")}
 if(i%10===5||i%10===6)continue;
 let column=(angle,r,y,Y,w,W,c,n=10)=>rod(polar(r,angle,y),polar(r,angle,Y),w,W,c,-2,n);
 let tall=gate||i%10===1,h=tall?16:6+rand()*2;
 column(a,54,0,h,tall?3:1.35,tall?2.4:1.1,"#706961");
 for(let j of [1,h-1,h])column(a,54,j,j+.38,tall?2.9:1.42,tall?2.95:1.5,"#a49272");
 if(tall){
 column(a,54,h+.4,h+7,2.93,.14,"#344156");column(a,54,h+7,h+8,.13,0,gold);
 for(let k=0;k<4;k++){
 let t=a+(k-1.5)*.009;column(t,51.58,3,13,.19,.19,"#c1ab83",6)}
 for(let side of [-1,1])quad(polar(51,a,12),polar(51,a+side*.021,12),polar(51,a+side*.021,6.5),polar(51,a,5.5),i%20<10?"#982924":"#214179",-3);
 }
 if(gate){
 for(let k=0;k<18;k++){
 let P=(j,d)=>polar(53.6,a+(b-a)*(.5+cos(j*Math.PI/18)*d),7+sin(j*Math.PI/18)*d*9);
 quad(P(k,.5),P(k+1,.5),P(k+1,.37),P(k,.37),k%2?"#b9a884":"#8e8065",-2)}
 wall(54,11.4,13.5,"#6a635d");
 }
 if(i%3===2){column(a,50,0,2.65,.63,.36,"#655741");column(a,50,2.65,3,.37,.78,"#ce9652");pillars.push(polar(50,a,3))}
 }
 citadel(polar);forest(polar);
 if(idx>geometry.length)throw Error("Orman kapasitesi");
 gl.bindBuffer(gl.ARRAY_BUFFER,staticBuffer);gl.bufferData(gl.ARRAY_BUFFER,geometry.subarray(0,idx),gl.STATIC_DRAW);staticCount=idx/10;drawArena=staticRanges(staticBuffer,staticCount,sceneryEnd);idx=0
}

const attrs=['pos','norm','col','glow'].map(a=>gl.getAttribLocation(prog,a));
function bindGeometry(buffer){
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 attrs.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,i===3?1:3,gl.FLOAT,false,40,i*12)});
}
function draw(buffer,count,start=0){
 if(!count)return;
 bindGeometry(buffer);
 gl.drawArrays(gl.TRIANGLES,start,count)}
function camera(x,y,z,yaw,pitch,distance){
 detailActive=false;setValley(inValley());
 F=H*1.02;fw=[sin(yaw)*cos(pitch),-sin(pitch),cos(yaw)*cos(pitch)];rt=[-cos(yaw),0,sin(yaw)];up=cross(rt,fw);
 eye=[x-fw[0]*distance,y-fw[1]*distance,z-fw[2]*distance];
 gl.uniform3fv(uniformFor(prog,'eye'),eye);gl.uniform3fv(uniformFor(prog,'fw'),fw);
 gl.uniform3fv(uniformFor(prog,'rt'),rt);gl.uniform3fv(uniformFor(prog,'up'),up);
 gl.uniform2f(uniformFor(prog,'focal'),2*F/W,2*F/H);gl.uniform1f(uniformFor(prog,'clock'),time);
 let shade=skyStage();
 gl.uniform1f(uniformFor(prog,'winter'),frostActive()?1:0);
 gl.uniform1f(uniformFor(prog,'duelPass'),!showTown()&&!inValley()&&inCourt()?1:0);
 gl.uniform4fv(uniformFor(prog,'eclipse'),shade);
 lightFrame=illuminate();lightFrame.sky=shade;idx=0;ctx.clearRect(0,0,W,H)}
function project(p){
 const x=p[0]-eye[0],y=p[1]-eye[1],z=p[2]-eye[2],depth=x*fw[0]+y*fw[1]+z*fw[2];
 if(depth<.2)return null;
 return [W*.5+F*(x*rt[0]+y*rt[1]+z*rt[2])/depth,H*.5-F*(x*up[0]+y*up[1]+z*up[2])/depth,F/depth]
}
const halos=new Map();
function halo(p,r,c,alpha=.6){
 let q=project(p);if(!q)return;
 let [x,y,f]=q,R=min(r*f,H*.43);
 if(R<1.6||x<-R||x>W+R||y<-R||y>H+R||alpha<.022)return;
 let sprite=halos.get(c);
 if(!sprite){
 let a=sheet(128,128),g=a.createRadialGradient(64,64,0,64,64,64);
 g.addColorStop(0,c);g.addColorStop(.28,c+'77');g.addColorStop(1,c+'00');
 a.fillStyle=g;a.fillRect(0,0,128,128);sprite=a.canvas;halos.set(c,sprite)
 }
 ctx.globalCompositeOperation='lighter';ctx.globalAlpha=alpha*min(1,H*.21/R);
 ctx.drawImage(sprite,x-R,y-R,2*R,2*R);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
}
function ring(x,z,r,c,h=.035,n=40,width=.035){
 // Reuse exact unit vectors and the shared edge of adjacent segments.
 const circle=unitCircle(n),outer=r+width;
 let a=rodPoints[0],b=rodPoints[1],u=rodPoints[2],v=rodPoints[3];
 for(let i=0;i<=n;i++){
  const dx=circle[2*i+1],dz=circle[2*i];
  u[0]=x+dx*r;u[1]=h;u[2]=z+dz*r;
  v[0]=x+dx*outer;v[1]=h;v[2]=z+dz*outer;
  if(i){triangle(a,b,u,c,1.2);triangle(u,b,v,c,1.2)}
  const oldA=a,oldB=b;a=u;b=v;u=oldA;v=oldB
 }
}
const tint=p=>p.skin?houses[p.skin][1]:classes[p.c][4];
// Share each skinned vertex across indexed triangles. Split batches at the
// 16-bit boundary so the offline build can run on WebGL 1 without extensions.
const humanData=new Float32Array(1440000),humanSurface=new Float32Array(960000),humanIndices=new Uint16Array(1060000);
const vertexBuffer=gl.createBuffer(),surfaceBuffer=gl.createBuffer(),faceBuffer=gl.createBuffer(),batches=[];
let humanFloats=0,humanCount=0,lastIndices,lastSurface;
// The poses change every frame, but their triangle order usually stays constant.
// Cache by slot, index identity and both offsets (including 16-bit batch boundaries).
const indexLayout=[];
let layoutSize=0,layoutDirty=false;
function submitHuman(data,indices,surface){
 let batch=batches.at(-1);
 if(!batch||(humanFloats-batch.offset+data.length)/6>65535){
 batch={offset:humanFloats,start:humanCount,count:0};batches.push(batch)
 }
 let base=(humanFloats-batch.offset)/6;
 humanData.set(data,humanFloats);humanFloats+=data.length;
 const slot=indexLayout[layoutSize],offset=(humanFloats-data.length)/6*4;
 if(!slot||slot.surface!==surface||slot.offset!==offset||slot.indices!==indices||slot.base!==base||slot.start!==humanCount){
  humanSurface.set(surface,offset);
  indexLayout[layoutSize]={indices,base,start:humanCount,surface,offset};layoutDirty=true;
  if(base===0)humanIndices.set(indices,humanCount);
  else for(let i=0;i<indices.length;i++)humanIndices[humanCount+i]=base+indices[i]
 }
 layoutSize++;humanCount+=indices.length;
 batch.count+=indices.length;lastIndices=indices;lastSurface=surface
}
function uploadHumans(){
 gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer);
 gl.bufferData(gl.ARRAY_BUFFER,humanData.subarray(0,humanFloats),gl.STREAM_DRAW);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,faceBuffer);
 if(layoutDirty){
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,humanIndices.subarray(0,humanCount),gl.STREAM_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER,surfaceBuffer);
  gl.bufferData(gl.ARRAY_BUFFER,humanSurface.subarray(0,humanFloats/6*4),gl.DYNAMIC_DRAW)
 }
 indexLayout.length=layoutSize;layoutSize=0;layoutDirty=false
}
function drawHumans(){
 // UV, variant and material share the index layout. Only xyz + normals move.
 for(let batch of batches){
 const base=batch.offset/6;
 gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer);
 gl.vertexAttribPointer(attrs[0],3,gl.FLOAT,false,24,base*24);
 gl.vertexAttribPointer(attrs[1],3,gl.FLOAT,false,24,base*24+12);
 gl.bindBuffer(gl.ARRAY_BUFFER,surfaceBuffer);
 gl.vertexAttribPointer(attrs[2],3,gl.FLOAT,false,16,base*16);
 gl.vertexAttribPointer(attrs[3],1,gl.FLOAT,false,16,base*16+12);
 gl.drawElements(gl.TRIANGLES,batch.count,gl.UNSIGNED_SHORT,batch.start*2)
 }
}
