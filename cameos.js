// Bake the four class busts from the bind poses while loading. No WebGL readback,
// additional scene, external portrait files or texture work during a battle.
const classBusts=[];
function bakeClassBusts(maps){
 const size=128,texels=512,ctx=sheet(size,size),sample=sheet(texels,texels);
 function pixels(source){
  if(!source)return null;
  sample.clearRect(0,0,texels,texels);
  sample.drawImage(source,0,0,texels,texels);
  return sample.getImageData(0,0,texels,texels).data
 }
 for(let c=0;c<4;c++){
  const cloth=[[65,85,111],[78,47,87],[35,91,74],[47,66,115]][c];
  const {joints,rigid,verts,indices,surface}=actors[c],head=joints[13];
  const textures=[pixels(maps[c+'_0']),pixels(maps[c+'_1'])];
  const img=ctx.createImageData(size,size),out=img.data;
  const depth=new Float32Array(size*size).fill(-10),points=new Float32Array(surface.length);
  const yaw=[-.24,.26,-.19,.18][c],cs=Math.cos(yaw),sn=Math.sin(yaw);
  for(let p=0;p<points.length;p+=4){
   const at=p/4*6,src=at<rigid.length?rigid:verts,i=at<rigid.length?at:(at-rigid.length)/6*17;
   const x=src[i]-head[0],z=src[i+2]-head[2]-.05;
   points[p]=size*(.5+(cs*x+sn*z)/.354);
   points[p+1]=size*(.56-(src[i+1]-head[1])/.354);
   points[p+2]=cs*z-sn*x;
   points[p+3]=.57+.66*Math.max(0,-.47*src[i+3]+.52*src[i+4]+.71*src[i+5])
  }
  for(let i=0;i<indices.length;i+=3){
   const a=indices[i]*4,b=indices[i+1]*4,d=indices[i+2]*4;
   const ax=points[a],ay=points[a+1],bx=points[b],by=points[b+1],dx=points[d],dy=points[d+1];
   if(Math.min(ay,by,dy)>=size)continue;
   const left=Math.max(0,Math.floor(Math.min(ax,bx,dx))),right=Math.min(size,Math.ceil(Math.max(ax,bx,dx)));
   const top=Math.max(0,Math.floor(Math.min(ay,by,dy))),base=Math.min(size,Math.ceil(Math.max(ay,by,dy)));
   const det=(by-dy)*(ax-dx)+(dx-bx)*(ay-dy);
   if(Math.abs(det)<.00001)continue;
   const part=-8-surface[a+3],map=textures[part];

   for(let y=top;y<base;y++)for(let x=left;x<right;x++){
    const u=((by-dy)*(x+.5-dx)+(dx-bx)*(y+.5-dy))/det;
    const v=((dy-ay)*(x+.5-dx)+(ax-dx)*(y+.5-dy))/det,t=1-u-v;
    if(u<0||v<0||t<0)continue;
    const pos=y*size+x,z=u*points[a+2]+v*points[b+2]+t*points[d+2];
    if(z<=depth[pos])continue;
    const light=u*points[a+3]+v*points[b+3]+t*points[d+3];
    const s=u*surface[a]+v*surface[b]+t*surface[d],r=u*surface[a+1]+v*surface[b+1]+t*surface[d+1];
    const uv=4*(Math.min(511,Math.max(0,s*512|0))+texels*Math.min(511,Math.max(0,r*512|0)));
    if(part===1&&(!map||map[uv+3]<98))continue;
    for(let j=0;j<3;j++)out[pos*4+j]=(map?map[uv+j]:cloth[j])*light;
    out[pos*4+3]=255;depth[pos]=z
   }
  }
  ctx.putImageData(img,0,0);
  document.documentElement.style.setProperty('--bust-'+c,'url("'+ctx.canvas.toDataURL()+'")');
  classBusts[c]=true
 }
}
function cameo(c,level){
 return '<span aria-hidden="true" class="cameo" style="--class:var(--bust-'+c+');--ring:'+medal(level)+'">'+(classBusts[c]?'':sigil(c,0,medal(level)))+'</span>'
}
