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
let prog=gl.createProgram();
for(let [type,src] of [[gl.VERTEX_SHADER,`
attribute vec3 pos,norm,col;attribute float glow;
uniform float valleyPass,castShadow,cityPass;uniform vec3 eye,rt,fw,up;uniform vec2 focal;
uniform float clock;uniform vec3 sunBox;
varying vec3 surface,wp,N;varying float depth,mat;
void main(){
 wp=pos;
 if((valleyPass>.5||cityPass>.5)&&glow== -5.)wp+=eye;
 if(glow< -5.5 && glow> -7.5 && castShadow<.5)wp.x+=sin(clock*1.85+pos.x+pos.z*.4)*(glow< -6.5?.093:.064)*(1.-norm.y);
 if(castShadow>2.5){
 gl_Position=vec4((pos.xz+vec2(.88,.64)*pos.y-sunBox.xy)/sunBox.z*2.,.99-pos.y*.22,1.);
 N=norm;surface=col;depth=0.;mat=glow;return;
 }
 if(castShadow>1.5){
 gl_Position=vec4((pos.xz+vec2(.88,.64)*pos.y)/(valleyPass>.5?190.:cityPass>.5?98.:72.),.99-pos.y/(valleyPass>.5?40.:21.),1.);
 N=norm;surface=col;depth=0.;mat=glow;return;
 }
 if(castShadow>.5){wp.xz+=vec2(.88,.64)*wp.y;wp.y=.006;}
 vec3 d=wp-eye;

 float z=dot(d,fw);
 gl_Position=vec4(dot(d,rt)*focal.x,dot(d,up)*focal.y,z*(valleyPass>.5?1.00026:1.0006)-.17,z);
 if(valleyPass>.5&&glow== -5.)gl_Position.z=z*.999997;
 if(glow< -5.5 && glow> -6.5)gl_Position.y-=smoothstep(32.,68.,z)*.56*focal.y;
 N=norm;surface=col;depth=z;mat=castShadow>.5?22.:glow;
}`],[gl.FRAGMENT_SHADER,`
${gradients?'#extension GL_OES_standard_derivatives : enable\n#extension GL_EXT_shader_texture_lod : enable\n#define GRADIENTS':''}
precision highp float;
varying vec3 surface,wp,N;varying float depth,mat;
uniform float valleyPass,winter,cityPass;
uniform vec3 eye,lightPos,lightTint;
uniform vec4 eclipse;
uniform float reflection;
${mirrorCapable?'#define MIRROR':''}
#ifdef MIRROR
uniform vec2 screenSize;
uniform sampler2D polish;
#endif
uniform float clock;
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
 shadow+=smoothstep(y,y+.027,dot(h,vec2(8.,8./255.)));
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
float cover(vec3 p){
 vec2 q=(p.xz+vec2(.88,.64)*p.y)/(valleyPass>.5?380.:cityPass>.5?196.:144.)+.5;
 if(valleyPass>.5&&max(abs(q.x-.5),abs(q.y-.5))>.497)return 1.;
 vec2 x=vec2(.00039,0.);
 vec4 heights=vec4(texture2D(shade,q+x).r,texture2D(shade,q-x).r,texture2D(shade,q+x.yx).r,texture2D(shade,q-x.yx).r);
 vec4 s=step(vec4((p.y+.24)/40.),heights);
 return 1.-.59*dot(s,vec4(.25));
}
void main(){
 if(castShadow>2.5){
 float h=clamp(wp.y*.125,0.,1.)*255.;
 gl_FragColor=vec4(floor(h)/255.,fract(h),0.,1.);return;
 }
 if(reflection>.5&&((mat<-.5&&mat> -1.5)||wp.y<-.012))discard;
 // Soft turbulent plumes. The same camera-facing patch carries flame, venom,
 // powdered ice and eclipse dust with independent density and updraft.
 if(mat>29.5){
  vec2 st=N.xy;
  float hot=step(30.5,mat);
  float seed=dot(surface.xy,vec2(7.,5.));
  vec2 uv=st*vec2(2.21,1.81)+vec2(seed,-clock*(1.34+hot*1.41));
  float eddy=fb(uv+fb(uv*.74+vec2(clock*.69,seed))*1.86);
  float density=.93-dot(st,st)+1.31*(eddy-.51)-max(0.,st.y)*.22;
  float a=smoothstep(.05,1.14,density)*(1.-smoothstep(.71,1.,length(st)));
  vec3 ember=mix(surface*.21,surface*1.42,smoothstep(.22,.96,density));
  ember=mix(ember,vec3(1.,.81,.34),hot*smoothstep(.69,1.11,density));
  ember+=vec3(1.,.92,.81)*smoothstep(1.07,1.32,density)*.86;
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
  float core=exp(-abs(y-.82)*33.);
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
 vec4 leaf=vec4(1.);
 if(mat< -5.5&&mat> -7.5){
 leaf=texture2D(plants,N.xy,-.86);
 if(leaf.a<(mat< -6.5?.46:.26))discard;
 }
 if(castShadow>1.5){gl_FragColor=vec4(wp.y/40.);return;}
 vec3 V=normalize(eye-wp),L=normalize(vec3(-.88,1.,-.64)),sun=vec3(1.,.865,.66);
 float shine=max(0.,dot(-V,L));
 vec3 mist=mix(vec3(.41,.51,.56),vec3(1.,.83,.57),pow(shine,5.));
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
 if(mat< -4.5&&mat> -5.5){
 vec3 ray=normalize(vec3(-V.x,-V.y*1.06+.089,-V.z));
 c=mix(mist,texture2D(skyMap,panorama(ray)).rgb,ready);
 // Keep the photographed valley floor out of the skydome. Wind moves only the cloud layer.
 if(valleyPass>.5){
  vec2 plane=ray.xz/(.24+max(0.,ray.y));
  float vapor=fb(plane*2.8+clock*vec2(.013,.006));
  float high=smoothstep(.04,.82,ray.y);
  vec3 air=mix(vec3(.96,.79,.63),vec3(.17,.49,.79),smoothstep(.04,.48,ray.y));
  air=mix(air,vec3(.065,.21,.49),high);
  c=mix(air,vec3(1.,.93,.82),.68*smoothstep(.42,.69,vapor)*smoothstep(.08,.24,ray.y));
  c+=vec3(1.,.69,.37)*.43*pow(shine,12.);
 }
 float horizon=pow(1.-max(0.,ray.y),4.);
 c=mix(c*vec3(.75,.86,.94),mist,.15+horizon*.24)+sun*(.021+pow(shine,18.)*.38);
 c+=vec3(.35,.16,.045)*horizon*max(0.,-ray.z);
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
 vec3 n=normalize(N);if(dot(n,V)<0.)n=-n;
 float occlusion=mat>0.?1.:cover(wp);
 // UVs follow the moving body. The constant per-patch dye is packed in RGB555.
 if(mat< -19.5){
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
  float filament=fur+feather;
  vec3 tangent=cross(n,abs(n.y)>.96?vec3(1.,0.,0.):vec3(0.,1.,0.));
  n=normalize(n+tangent*(groove*u*.84+(streak-.5)*(.08+.36*filament))+
    cross(tangent,n)*(.22*groove+.047*(grain-.5)+.034*bone*bars));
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
  c*=mix(.64,1.,occlusion)*(.65+.35*smoothstep(.0,.74,wp.y));
 }else if(mat< -7.5){
 float part=-mat-8.;
 float role=floor(surface.z+.5);
 vec2 st=vec2((mod(role,4.)+.002+.996*clamp(surface.x,0.,1.))*.25,(floor(role*.25)+.002+.996*clamp(surface.y,0.,1.))*.25);
 if(part<1.5){
 vec4 base=texture2D(faces,st+vec2(0.,part>.5?.5:0.));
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
 n=normalize(n+.41*(T*b.x+Bn*b.y)*inv);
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
 c+=vec3(.092,.079,.068)*gloss*(1.+poresFine)*occlusion;
 c+=vec3(.091,.027,.013)*pow(max(0.,dot(V,-L)),3.)*rim;
 }else if(part<1.5){
 float streak=pow(max(0.,dot(n,normalize(vec3(-.48,.54,.68)))),6.);
 c+=vec3(.086,.065,.049)*streak*(.38+noise2D(surface.xy*vec2(345.,46.)));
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
 }else if(mat>2.9){
 alpha=clamp((mat-3.)*.1,0.,1.);
 }else if(mat>0.)c*=mat;
 else if(mat< -5.5){
 c*=leaf.rgb*(.46+.61*N.z+.32*(1.-N.y))*occlusion;
 if(valleyPass>.5&&mat< -6.5){
  float rose=1.-smoothstep(22.,64.,length(wp.xz-vec2(90.,84.)));
  float amber=1.-smoothstep(19.,59.,length(wp.xz-vec2(-95.,49.)));
  c=mix(c,c.g*vec3(1.96,1.03,1.41),rose);
  c=mix(c,c.g*vec3(1.91,1.22,.32),amber);
 }
 if(mat< -6.5)c*=vec3(.93,1.24,.96)*(.69+.63*(1.-N.y));
 else c*=vec3(1.09,1.11,.87)*(1.03+.19*sin(.81*wp.x+wp.z));
 float autumn=smoothstep(.31,.72,fb(wp.xz*.11+wp.y*.022));
 c=mix(c,c.g*vec3(1.46,.85,.32),autumn*(mat< -6.5?.81:.31));
 c+=sun*pow(shine,4.)*.13*leaf.g;
 if(surface.g<.7){
  float lightness=.32+.61*leaf.g+.18*N.z+.12*noise2D(wp.xy*9.);
  vec3 petals=mix(vec3(.51,.082,.126),vec3(1.,.84,.78),smoothstep(.48,1.03,lightness));
  c=petals*mix(vec3(1.),vec3(1.,.57,.17),step(.4,surface.g))*(.82+.22*N.z);
 }
 if(winter>.5){
  float dust=fb(wp.xz*1.87+wp.y*1.34);
  float snow=smoothstep(.37,.93,dust*.63+leaf.g*.41+.27*(.57-N.y));
  c=mix(vec3(.025,.088,.16)+leaf.g*.15,vec3(.81,.99,1.13),snow)*occlusion*(.49+.63*leaf.g+.28*N.z);
 }
 }else if(mat<-.5&&mat> -1.5){
 vec2 p=wp.xz;float r=length(p);
 float land=fb(p*.54),patch=fb(p*.148);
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
  plaza=max(plaza,1.-smoothstep(2.7,3.2,street));
 }
 vec2 a=p*.231,b=p*.139+land*.018,d=p*.202;
 vec2 off=vec2(.5,0.),upoff=vec2(0.,.5);
 vec3 earth=tex(groundMap,a,vec2(0.))*vec3(1.16,1.09,1.);
 vec3 moss=tex(groundMap,b,off)*vec3(1.01,1.14,.85);
 vec3 stone=tex(groundMap,d,upoff)*vec3(.93,.97,1.02);
 c=mix(mix(earth,moss,grass),stone,plaza);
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
 vec3 B=mix(mix(tex(bumpMap,a,vec2(0.)),tex(bumpMap,b,off),grass),tex(bumpMap,d,upoff),plaza)*2.-1.;
 n=normalize(vec3(B.x,max(.3,B.z),-B.y));
 float circle=min(abs(r-9.),abs(r-9.32));
 c=mix(c,vec3(.85,.63,.29),1.-smoothstep(.014,.05,circle));
 c*=.72+.37*land+.26*patch;
 c*=.78+.23*smoothstep(.2,.54,fb(.12*p+vec2(.02*clock,0.)));
 c*=vec3(.38,.44,.53)+sun*max(dot(n,L),0.)*1.18;
 c+=sun*.21*pow(max(0.,dot(reflect(-L,n),V)),19.)*(1.-grass*(1.-plaza));
 float wet=smoothstep(.49,.66,land*.43+patch*.57+B.x*.072)*(1.-grass*(1.-plaza));
 vec3 mirror=reflect(-V,normalize(vec3(B.x*.19,1.,-B.y*.19)));
 float fres=.08+.61*pow(1.-abs(V.y),4.);
 c=mix(c,c*.67+texture2D(skyMap,panorama(mirror),3.).rgb*fres*.67,wet);
 float band=abs(r-4.47);
 c=mix(c,vec3(.69,.46,.21),1.-smoothstep(.01,.054,band));
 if(r<9.68){
  float phi=atan(p.y,p.x), sector=abs(fract(phi*2.54648+.5)-.5);
  float joint=min(abs(fract(r*.82+.12)-.5),sector*r*.322);
  float vein=fb(p*2.3+land*.82);
  float sunburst=abs(r-(2.24+1.22*abs(cos(phi*8.))));
  float arc=abs(r-3.97+.27*cos(phi*16.));
  float ink=min(min(abs(r-1.04),abs(r-4.46)),min(arc,sunburst));
  float filigree=min(abs(ink-.094),min(abs(r-4.63),abs(r-8.78)));
  float inlay=1.-smoothstep(.015,.033,ink);
  inlay=max(inlay,1.-smoothstep(.006,.018,filigree));
  float petals=1.-smoothstep(.0,.04,r-2.24-1.22*abs(cos(phi*8.)));
  vec3 marble=mix(vec3(.51,.525,.53),vec3(.102,.197,.231),max(petals,step(3.98,r)*step(r,4.64)));
  marble*=.57+.75*vein+.28*stone.r;
  marble+=.11*(1.-smoothstep(.0,.033,abs(vein-.46)));
  marble*=.38+.62*smoothstep(.0,.018,joint);
  marble=mix(marble,vec3(.91,.647,.304)*(.8+.42*patch),inlay);
  if(winter>.5){
   marble=mix(marble*vec3(.38,.69,.96),vec3(.43,1.35,1.65),inlay);
   marble+=vec3(.32,.74,.87)*exp(-abs(vein-.46)*126.)*.41;
  }
  marble*=vec3(.41,.49,.6)+sun*(.31+.52*n.y);
  #ifdef MIRROR
  if(screenSize.x>0.){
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
  float shore=max(lake,bank);
  if(shore> -2.4){
   vec2 flow=p*vec2(.43,1.27)-vec2(clock*.41,clock*.09);
   float surf=fb(flow+patch*.42);
   float wave=sin(8.*surf+1.7*p.y+clock*1.8);
   float crest=pow(max(0.,wave),8.);
   vec3 pool=mix(vec3(.035,.24,.36),vec3(.08,.64,.65),surf+.17*wave);
   float ripple=sin(6.*shore+clock*2.2+surf*4.);
   pool+=vec3(.19,.37,.4)*(1.-smoothstep(.0,.12,abs(ripple)))*(1.-smoothstep(.1,2.2,shore));
   pool+=vec3(.25,.45,.5)*(1.-smoothstep(.1,3.3,shore));
   pool+=vec3(.79,.95,1.)*(.41*crest*smoothstep(.48,.81,surf)+.6*(1.-smoothstep(.03,.37,abs(shore+.18*wave))));
   c=mix(c,vec3(.68,.61,.42)*(.62+land),smoothstep(-2.4,-.3,shore));
   c=mix(c,pool,smoothstep(-.08,.08,shore));
  }
 }
 if(cityPass>.5&&r>9.32&&plaza>.4){
  vec2 tile=p*vec2(.72,1.24);
  tile.x+=.5*mod(floor(tile.y),2.);
  vec2 seam=abs(fract(tile)-.5);
  c*=1.23-.37*smoothstep(.456,.499,max(seam.x,seam.y))+.18*noise2D(floor(tile));
 }
 c*=occlusion;
 }else if(valleyPass>.5&&abs(mat+4.25)<.01){
  vec2 flow=vec2(dot(wp.xz,vec2(.89,.45))*3.2,wp.y*.24+clock*2.);
  float ribbon=fb(flow);
  float foam=1.-smoothstep(.2,3.3,wp.y+ribbon);
  c=mix(vec3(.055,.36,.45),vec3(.69,.96,1.),smoothstep(.21,.8,ribbon)+.28*foam);
  c+=.16*pow(max(0.,sin(flow.x*5.+ribbon*3.)),5.);
 }else if(mat< -1.5){
 vec2 uv=vec2(abs(n.z)>abs(n.x)?wp.x:wp.z,-wp.y);
 bool deck=valleyPass>.5&&abs(wp.z)<=11.01&&abs(n.y)>.9;
 if(deck)uv=wp.xz;
 if(mat> -2.5){
 vec2 t=uv*.216;
 vec3 b=tex(bumpMap,t,vec2(.5))*2.-1.;
 c*=tex(groundMap,t,vec2(.5))*2.45;
 if((valleyPass>.5||cityPass>.5)&&abs(n.y)<.65){
  vec2 course=uv*vec2(.76,1.57);
  course.x+=.5*mod(floor(course.y),2.);
  vec2 joint=abs(fract(course)-.5);
  float mortar=smoothstep(.435,.497,max(joint.x,joint.y))*(1.-smoothstep(23.,78.,depth));
  c*=1.15-.48*mortar+.23*(noise2D(floor(course))-.5);
  float moss=smoothstep(.37,.78,fb(uv*.72))*(1.-smoothstep(.0,4.2,wp.y));
  c=mix(c,c*vec3(.5,.83,.32),moss);
 }
 if(deck){
  vec2 bond=uv*vec2(.69,1.22);
  bond.x+=.5*mod(floor(bond.y),2.);
  vec2 gap=abs(fract(bond)-.5);
  float seam=smoothstep(.455,.5,max(gap.x,gap.y));
  c*=(1.12+.19*noise2D(floor(bond))-.49*seam);
  n=normalize(n+vec3(b.x,0.,b.y)*.27);
 }
 n=normalize(n+vec3(b.x*abs(n.z),b.y,b.x*abs(n.x))*.84);
 }else c*=.63+.67*fb(uv*vec2(6.,.7));
 if(winter>.5)c=mix(c,vec3(.75,.88,1.),smoothstep(.18,.84,n.y+.27*noise2D(uv*6.)));
 c*=(vec3(.43,.5,.61)+sun*max(dot(n,L),0.)*.89)*occlusion;
 }else{
 vec2 uv=(wp.xy+wp.z*vec2(.55,.93));
 float scratch=noise2D(uv*290.)-.5;
 float bevel=noise2D(uv*49.)-.5;
 float metal=mat<-.1?0.:smoothstep(.095,.27,max(c.r,c.b));
 float brush=texture2D(pores,vec2(.501)+.498*fract(uv*vec2(1.58,1.31))).r-.5;
 float grain=texture2D(pores,vec2(.001,.501)+.498*fract(uv*1.39)).r;
 c*=mix(.43+grain*2.11,1.+brush*.72,metal);
 float weave=sin(uv.x*1509.)*sin(uv.y*1511.);
 c*=mix(1.+.085*weave,.91+.16*grain,metal);
 float rough=clamp(mix(.81,.205,metal)+bevel*.12+brush*.22,.16,.88);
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
 c=diffuse*(1.-.43*metal)+env*fresnel*(.23+1.08*metal)+sun*min(vec3(1.3),directF*spec*nl*vis*.94);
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
 float fog=1.-exp(-max(0.,depth-6.)*(.0064+.014*veil)*(valleyPass>.5?.64:1.));
 if(valleyPass>.5)fog=mix(fog,1.,smoothstep(165.,280.,length(wp.xz-eye.xz)));
 if(mat<=0.){
 c*=vec3(1.03,.99,.953);if(mat<-.5&&mat> -7.5)c=mix(vec3(dot(c,vec3(.27,.6,.13))),c,.78);
 c+=vec3(.003,.019,.036)*(1.-smoothstep(.03,.42,c.g));
 }
 if(mat<=0.&&twilight>0.){
  float terrain=mat<-.5&&mat> -7.5?1.:0.;
  float band=exp(-2.8*abs(length(wp.xz)-14.));
  c*=mix(vec3(1.),mix(vec3(.88,.88,1.03),vec3(.49,.57,.76),terrain),twilight);
  c+=twilight*eclipse.rgb*(.14*band+.12*pow(1.-clamp(dot(n,V),0.,1.),3.)*(1.-terrain));
 }
 c=mix(c,mist,fog);
 c=mix(c,1.-.22*exp(-(c-.78)/.22),step(vec3(.78),c));
 gl_FragColor=vec4(c,alpha);
}
`]]){
 let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(prog,s)}
gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);gl.enable(gl.DEPTH_TEST);
// Locations live for the lifetime of a linked program. Avoid querying WebGL during passes.
const locations=new WeakMap(),hasStencil=gl.getContextAttributes().stencil;
function uniformFor(program,key){
 let uniforms=locations.get(program);
 if(!uniforms){uniforms=new Map();locations.set(program,uniforms)}
 if(!uniforms.has(key))uniforms.set(key,gl.getUniformLocation(program,key));
 return uniforms.get(key)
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
function rod(a,b,r,s,c,g=0,n=5){
 const d=norm([b[0]-a[0],b[1]-a[1],b[2]-a[2]]);
 const u=norm(cross(d,Math.abs(d[1])>.98?[0,0,1]:[0,1,0])),v=cross(d,u),circle=unitCircle(n,true);
 let A=rodPoints[0],B=rodPoints[1],C=rodPoints[2],D=rodPoints[3];
 for(let i=0;i<=n;i++){
  const x=circle[i*2],y=circle[i*2+1];
  for(let k=0;k<3;k++){
   const m=u[k]*x+v[k]*y;
   C[k]=a[k]+m*r;D[k]=b[k]+m*s
  }
  if(i){triangle(A,C,B,c,g);if(s){triangle(B,C,D,c,g);triangle(B,D,b,c,g)}}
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
  let size=0,ex,ey,ez,fx,fy,fz,rx,rz,aspect,vertical;
  return function valleyView(){
   const f=2*F/W,h=2*F/H;
   if(ex!==eye[0]||ey!==eye[1]||ez!==eye[2]||fx!==fw[0]||fy!==fw[1]||fz!==fw[2]||
      rx!==rt[0]||rz!==rt[2]||aspect!==f||vertical!==h){
    ex=eye[0];ey=eye[1];ez=eye[2];fx=fw[0];fy=fw[1];fz=fw[2];rx=rt[0];rz=rt[2];aspect=f;vertical=h;
    size=0;
    const outside=(x,y,z,r,a,b,c,pad)=>x*a+y*b+z*c+r.dx*Math.abs(a)+r.dy*Math.abs(b)+r.dz*Math.abs(c)+pad<0;
    const culled=r=>{
     const x=r.x-ex,y=r.y-ey,z=r.z-ez;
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
   if(meadow)meadow()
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
  if(meadow)meadow()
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
 gl.uniform4fv(uniformFor(prog,'eclipse'),shade);
 illuminate();idx=0;ctx.clearRect(0,0,W,H)}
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
