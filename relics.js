// Longitudinal sections in grip space. The shelf uses the very same facets as the held object.
const relicLibrary=new Map();
function relic(c,t,side,detail=true){
 const key=[c,t,side,+detail].join('/');
 if(relicLibrary.has(key))return relicLibrary.get(key);
 const [,glint,body,edge,leather]=houses[t],white='#fffae3',steel='#adbfcf',dark='#201923';
 const facets=[],seams=[],stones=[];
 const point=(x,y,z=0)=>[x,y,z];
 const rib=(a,b,w=.009,col=edge,e=0,end=w)=>seams.push([a,b,w,col,e,end]);
 function jewel(x,y,r,col=glint,z=0){stones.push([[x,y,z],r,col])}
 function path(nodes,w=.01,col=edge,e=0){
  for(let i=1;i<nodes.length;i++)rib(nodes[i-1],nodes[i],w,col,e)
 }
 function arc(x,y,r,h=r,col=edge,a=0,b=TAU,tilt=0,depth=0,w=.011){
  let n=detail?30:12,cs=cos(tilt),sn=sin(tilt),p=[];
  for(let i=0;i<=n;i++){
   let q=a+(b-a)*i/n,u=r*cos(q),v=h*sin(q);
   p.push([x+u*cs-v*sn,y+u*sn+v*cs,depth*sin(q)])
  }
  path(p,w,col,col===glint?1.32:0)
 }
 // Forged convex ridge, two separately lit bevels and an inlaid spine.
 function edgework(profile,tint=body,lip=edge,thick=.026){
  const rows=profile.map(([x,y,w])=>[[x,y-w,0],[x,y+w,0],[x,y,Math.min(thick,w*.78)],[x,y,-Math.min(thick,w*.78)]]);
  for(let i=1;i<rows.length;i++){
   let a=rows[i-1],b=rows[i];
   for(let j of [0,1])for(let h of [2,3]){
    facets.push([a[j],a[h],b[h],b[j],j?tint:lip])
   }
   for(let j of [0,1])rib(a[j],b[j],detail?.004:.006,j?edge:steel,.25);
   if(detail)for(let j of [2,3])rib(a[j],b[j],.004,glint,1.45)
  }
 }
 function shaft(lo,hi){
  rib([lo,0],[hi,0],.022,dark,0,.018);
  if(detail){
   for(let x=lo+.02;x<hi-.01;x+=.037)
    rib([x,0],[x+.014,0],.023,Math.abs(x)<.15?'#674132':body);
   for(let x of [lo+.02,-.085,.079,hi-.035])rib([x,0],[x+.021,0],.027,edge);
   for(let sign of [-1,1])rib([.11,.019*sign],[hi,.019*sign],.003,edge)
  }
  jewel(lo,0,.032,edge)
 }
 if(c===3){
  shaft(-.96,.985);
  edgework([[-.96,0,0],[-.84,0,.038],[-.69,0,0]]);
  if(detail)for(let j=0;j<3;j++){
   let last;
   for(let i=0;i<=18;i++){
    const a=j*TAU/3+i*.39,w=.027+.011*sin(i*.35);
    let q=point(.52+i*.025,w*cos(a),w*sin(a));if(last)rib(last,q,.004,j?edge:glint,j?0:1);last=q
   }
  }
  for(let s of [-1,1]){
   edgework([[.78,0,0],[.916,s*.038,.027],[.98,s*.044,0]]);
   switch(t){
    case 1:edgework([[.92,0,.03],[1.04,.096*s,.024],[1.18,.083*s,.012],[1.23,.034*s,0]]);break;
    case 2:for(let j=0;j<3;j++)edgework([[.93,0,.014],[1.065,s*(.09+.039*j),.032],[1.33-.084*j,s*(.08+.075*j),0]],j?steel:glint,edge);break;
    case 3:path([[.92,0],[1.03,.105*s],[1.16,.153*s],[1.26,.058*s],[1.35,.039]],.018);
     for(let j=0;j<3;j++)edgework([[.93+j*.094,.05*s,.01],[1+j*.097,.138*s,.035],[1.075+j*.09,s*(.205-.028*j),0]],body,glint);break;
    case 4:edgework([[1.02,-.04,.032],[1.08,-.13*s,.043],[1.19,-.167*s,.025],[1.3,-.098*s,0]],body,edge);break;
    case 6:edgework([[.91,0,.02],[1.105,s*.17,.05],[1.084,s*.067,.038],[1.35,s*.162,0]],steel,body);break;
    case 7:for(let j=0;j<3;j++){
     const a=1.02+j*.074,b=s*(.08+j*.032);
     path([[.95,0],[a,b],[a+.035,b+s*.065],[a+.112,b+s*.055]],.013,body);
     jewel(a+.12,b+s*.055,.019,edge)
    }break;
    case 8:arc(1.11,0,.21,.085,s<0?edge:glint,0,TAU,s*.72,.063,.008);break;
    case 9:path([[.935,s*.124],[1.11,s*.079],[1.286,s*.124]],.013);
     rib([1.11+s*.174,-.146],[1.11+s*.174,.146],.023,edge);
     edgework([[1.11,0,.012],[1.11+.081*s,0,.079],[1.11+.154*s,0,.091]],'#197e7e',glint);break;
    case 10:arc(1.11,0,.208,.208,edge,s*1.57-.84,s*1.57+.84);
     for(let i=0;i<4;i++)edgework([[.94+.061*i,.087*s,.012],[1+.063*i,s*(.153+i*.018),.024],[1.2+.043*i,s*(.24-.022*i),0]],white,edge);break
   }
  }
  if(t===4){arc(1.14,.016,.155,.123,glint,1.17,5.1);rib([1.25,.13],[1.11,.104],.004);jewel(1.1,.104,.026)}
  if(t===5||t===10){
   arc(1.11,0,.157);arc(1.11,0,t===5?.124:.086,undefined,glint);
   for(let i=0;i<16;i++){
    let a=i*TAU/16,R=r=>[1.11+cos(a)*r,sin(a)*r];
    rib(R(.154),R(i%2?.193:.25),.021,edge,0,.001)
   }
  }else if(t!==9)jewel(1.11,0,t===7?.079:t===1?.059:.048,t===7?white:glint);
  if(t===8)for(let i=0;i<7;i++)jewel(1.11+.177*cos(i*.898),.177*sin(i*.898),.014,white)
 }else if(c===2){
  // x follows the left forearm's bow axis, y is forward in the bow plane.
  const bends=[[],[.06,.13,.12,.04,-.1,-.22],[.057,.18,.13,-.035,-.17,-.23],[.14,.166,.074,.068,-.089,-.23],[.065,.092,-.035,-.13,-.088,-.23],[.13,.14,.08,-.018,-.16,-.23],[.076,.204,.06,.11,-.112,-.23],[.038,.128,.175,.04,-.085,-.227],[.038,.145,.07,.036,-.21,-.23],[.1,.11,.11,-.15,-.14,-.23],[.086,.186,.153,.083,-.175,-.23]][t];
  rib([-.106,0],[.106,0],.023,dark);
  for(let s of [-1,1]){
   const nodes=bends.map((v,i)=>[s*(.221+.14*i),v,i===5?.008:.034-.002*i]);
   edgework([[.088*s,0,.019],...nodes],body,edge);
   if([3,5,7,10].includes(t))arc(.375*s,.11,.18,.09,edge,0,TAU,.37*s);
   if([8,9].includes(t))arc(.673*s,-.043,.119,.119,edge);
   const count=[0,2,5,4,2,6,3,5,3,2,7][t];
   for(let i=0;i<count;i++){
    let a=nodes[i%4],f=.096+.061*cos(i*.65);
    edgework([[a[0],a[1],.016],[a[0]+s*.076,a[1]+f,.02],[a[0]+s*(.17+.032*i),a[1]+f*(t===6?.35:1.5),0]],i%2?edge:body,t===10?white:glint)
   }
   jewel(.22*s,bends[0],.042);
   if(t===8)for(let i=1;i<=3;i++)jewel(nodes[i][0],nodes[i][1],.028,white)
  }
 }else{
  const short=c===1,L=short?.632:1.36,f=short?(side<0?.89:1):1;
  shaft(short?-.103:-.258,.152*L);
  const mirror=short?side:1;
  const blade=profile=>edgework(profile.map(([x,y,w])=>[x*L*f,y*mirror*(short?.62:1),w*(short?.56:1)]),side<0&&short?edge:body,steel);
  if(!short&&t>=6&&t<10){
   shaft(.15,1.156);
   if(t===6){
    for(let s of [-1,1]){
     edgework([[.934,.244*s,.04],[1.02,.168*s,.12],[1.235,.185*s,.128],[1.324,.265*s,.05]],body,edge,.072);
     rib([1.003,.28*s],[1.256,.28*s],.058,steel);rib([1.01,.211*s],[1.25,.211*s],.018,glint,1.5)
    }
    edgework([[.94,0,.02],[1.117,0,.158],[1.28,0,.085],[1.36,0,0]]);jewel(1.12,0,.087)
   }
   if(t===7)for(let s of [-1,1]){
    edgework([[.784,s*.32,0],[1.034,s*.185,.128],[1.216,s*.19,.11],[1.337,s*.256,0]],body,steel,.041);
    arc(1.08,s*.116,.126,.096,edge)
   }
   if(t===8){blade([[.58,0,.006],[.79,0,.107],[1,0,0]]);for(let s of [-1,1])arc(.993,0,.14,.077,s===1?edge:glint,0,TAU,s*.66,.06)}
   if(t===9){
    edgework([[.62,.455,0],[.97,.354,.057],[1.212,.145,.109],[1.254,-.053,.081],[1.13,-.225,0]],body,steel);
    arc(1.11,0,.154);arc(1.11,0,.118,.118,glint);jewel(1.11,0,.049)
   }
  }else{
   let profiles=[null,[[.1,0,.041],[.212,0,.096],[.812,0,.054],[1,0,0]],
    [[.105,0,.053],[.34,.026,.086],[.68,.013,.056],[.816,.04,.081],[1,.003,0]],
    [[.11,0,.036],[.35,.067,.097],[.63,.038,.089],[1,-.041,0]],
    [[.103,0,.03],[.468,-.092,.093],[.84,-.022,.064],[1,.151,0]],
    [[.11,0,.089],[.29,0,.112],[.355,0,.066],[.802,0,.066],[1,0,0]],
    [[.116,0,.044],[.456,.086,.077],[.433,-.032,.056],[1,.037,0]],
    [[.11,0,.038],[.49,-.051,.119],[.69,.026,.087],[1,.132,0]],
    [[.117,0,.034],[.337,.024,.11],[1,-.059,0]],
    [[.12,0,.044],[.56,0,.069],[side<0?.79:1,0,0]],
    [[.102,0,.064],[.27,0,.142],[.415,0,.07],[.809,0,.081],[1,0,0]]];
   blade(profiles[t]);
   if([2,5,10].includes(t))for(let s of [-1,1])blade([[.19,s*.055,.015],[.345,s*.107,.031],[t===10?.84:.54,s*.091,0]]);
   if([3,7].includes(t))for(let i=0;i<4;i++)blade([[.26+i*.115,.058,.016],[.22+i*.13,.163,0]]);
   if(t===4||t>=8)arc(.24*L,0,.09*f,.09*f,edge);
   for(let s of [-1,1]){
    let scale=short?.57:1,dir=(t===4||t===7?-1:1);
    const n=t===10?5:t===5?4:t===3?3:1;
    for(let i=0;i<n;i++){
     let base=.118*L+.026*i,y=s*scale*(.235-.029*i);
     edgework([[base-.055*scale,0,.015],[base,y*.57,.032*scale],[base+dir*scale*(.085+.038*i),y,0]],i%2?body:edge,edge)
    }
   }
   jewel(L*.141,0,short?.036:.058)
  }
 }
 const mesh={facets,seams,stones};relicLibrary.set(key,mesh);return mesh
}
// Build once in grip coordinates. The two bow limbs bend independently
// about the grip. Cofactor normals follow their shear during a draw.
const forgedParts=new WeakMap();
function forgePart(shape,detail){
 const start=idx,ends=new Set();
 for(const [a,b,d,e,col] of shape.facets)
  suitQuad(a,b,d,e,col,-33,0,a[0],1,d[0]);
 for(const [a] of shape.seams)ends.add(a);
 for(const [a,b,w,col,g,end] of shape.seams)
  rod([a[0],a[1],a[2]||0],[b[0],b[1],b[2]||0],w,end,col,g,detail?6:3,!ends.has(b));
 for(const [[x,y,z],w,col] of shape.stones)
  lathe([x-w,y,z],[x+w,y,z],[[0,0],[.41,w],[.68,w*.84],[1,0]],col,detail?9:5,1.32);
 // A saturated frame must never poison a future frame's cached geometry.
 if(idx>geometry.length){idx=start;return null}
 const part=geometry.slice(start,idx);idx=start;
 forgedParts.set(shape,part);return part
}
function drawRelic(c,t,s,detail,T){
 const shape=relic(c,t,s,detail);
 const part=forgedParts.get(shape)||forgePart(shape,detail);
 if(!part||idx+part.length>geometry.length)return;
 const O=T(0,0,0),X=sub(T(1,0,0),O),Y=sub(T(0,1,0),O),Z=sub(T(0,0,1),O);
 const left=c===2?sub(O,T(-1,0,0)):X;
 const U=cross(Y,Z),V=cross(Z,X),W=cross(X,Y);
 const lv=c===2?cross(Z,left):V,lw=c===2?cross(left,Y):W;
 geometry.set(part,idx);
 for(let i=0,j=idx;i<part.length;i+=10,j+=10){
  const x=part[i],y=part[i+1],z=part[i+2],nx=part[i+3],ny=part[i+4],nz=part[i+5];
  const A=x<0?left:X,B=x<0?lv:V,C=x<0?lw:W;
  for(let k=0;k<3;k++){
   geometry[j+k]=O[k]+x*A[k]+y*Y[k]+z*Z[k];
   geometry[j+3+k]=nx*U[k]+ny*B[k]+nz*C[k]
  }
 }
 idx+=part.length;
 if(detail)for(const [a,w,col] of shape.stones)if(w>.036)halo(T(...a),w*2.4,col,.21)
}
// Die-struck clasps, carved outlines and recessed enamel follow the articulated chest.
function houseArms(p,r,t,near){
 const [,light,steel,gold,cloth]=houses[t],{P}=r;
 const R=[.091,.063,.074,.082][p.c],Y=[1.46,1.414,1.442,1.44][p.c];
 const Q=(u,v,d=0)=>P(u*R,Y+v*R,.252-.026*u*u+d);
 const stroke=(a,b,w=.004,col=gold)=>rod(a,b,w,w,col,0,near?5:3);
 const petals=[0,4,6,3,5,8,4,7,8,12,10][t],turn=p.c*.25;
 const polar=(a,d,z)=>Q(d*sin(a+turn),d*cos(a+turn),z);
 const core=Q(0,0,.031);
 for(let i=0;i<petals;i++){
  let a=TAU*i/petals,b=a+TAU/petals;
  let edge=polar(a,1,.003),next=polar(b,1,.003);
  triangle(edge,next,core,i%2?cloth:steel);
  stroke(edge,next,.005);
  if(t<3)continue;
  let tip=polar((a+b)/2,t===9?1.21:1.6-.18*(i%2),-.005);
  triangle(edge,next,tip,i%2?gold:steel);
  if(near)stroke(core,tip,.0028,light)
 }
 if(near){
  for(let s of [-1,1])for(let i=0;i<(t>=5?3:1);i++){
   const x=s*(.68+.24*i),v=.18-.3*i;
   const a=Q(x,v),b=Q(1.65*s,v+.29),d=Q(2.32*s,v+(p.c===2?1.44:.81));
   stroke(a,b,.006);stroke(b,d,.005)
  }
  lathe(Q(0,-.37,.035),Q(0,.37,.035),[[0,0],[.47,R*.31],[1,0]],light,8,1.36)
 }
}
