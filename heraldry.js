// One raster per heraldic design for both canvas labels and DOM cards.
const armsCache=new Map(),nameBoxes=[];
function crest(level=1,small=false){
 const l=Math.max(1,Math.min(20,level||1)),key=l+(small?20:0);
 if(armsCache.has(key))return armsCache.get(key);
 const canvas=document.createElement('canvas');canvas.width=144;canvas.height=120;
 const g=canvas.getContext('2d');g.scale(4,4);g.translate(18,15);
 const family=[2,5,8,11,14,17,19,20].findIndex(n=>l<=n),count=l-[0,2,5,8,11,14,17,19][family];
 const tone=medal(l),ink='#07101a',edge=g.createLinearGradient(0,-13,3,13);
 for(const [n,c] of [[0,'#fffde2'],[.26,tone],[.53,'#56483b'],[.7,tone],[1,'#fff4d0']])edge.addColorStop(n,c);
 function shape(d,fill=edge,stroke=ink,w=.74){
  const p=new Path2D(d);g.fillStyle=fill;g.fill(p);g.strokeStyle=stroke;g.lineWidth=w;g.stroke(p)
 }
 function ring(r,color,width){
  g.beginPath();g.arc(0,0,r,0,TAU);g.strokeStyle=color;g.lineWidth=width;g.stroke()
 }
 if(!small){
  if(family===7){ring(13,ink,2.5);ring(13,tone,1);ring(11,'#ff9d32',1)}
  for(let side of [-1,1]){
   g.save();g.scale(side,1);
   if(family>=2&&family<=4){
    for(let j=family;j>=0;j--){
     g.save();g.translate(0,j*2.9);
     shape('M6 -6 L17 '+(-11+1.45*j)+' Q15 -4 7 -2Z',j%2?tone:edge);
     g.restore()
    }
   }
   if(family===4)shape('M0 -9L15 -14L10 -5L8 4L0 14Z');
   if(family===5)shape('M0 -14L8 -6L17 0L9 4L0 14Z');
   if(family===6)shape('M0 -14L5 -7L14 -11L10 -3L18 0L9 3L12 10L5 8L0 14Z');
   if(family===7)shape('M10 10Q21 3 14 -10Q15 -5 11 -3Q11 -11 5 -14L8 -4L8 9Z','#ff9933',tone);
   g.restore()
  }
 }
 if(family===0&&!small)shape('M0 -13L12 0L0 13L-12 0Z');
 if(family===1&&!small)shape('M0 -13L11 -7V6L0 13L-11 6V-7Z');
 ring(9.2,ink,3);ring(9.2,edge,1.85);
 g.beginPath();g.arc(0,0,8.65,0,TAU);g.fillStyle='#0b1521';g.fill();
 if(!small)for(let i=0;i<count;i++){
  g.save();g.translate((i-(count-1)/2)*3.65,10.2);shape('M0 -2L1.8 0L0 2.6L-1.8 0Z',tone);g.restore()
 }
 g.textAlign='center';g.textBaseline='middle';g.font='bold 12px Arial';g.fillStyle='#fff9df';g.fillText(String(l),0,.6,15);
 const result={canvas,src:canvas.toDataURL()};armsCache.set(key,result);return result
}
const herald=l=>'<img class="crest" alt="'+(l||1)+'" src="'+crest(l).src+'">';
function obscured(q){
 if(!w.war&&!inTown())return false;
 const dx=q.x-eye[0],dz=q.z-eye[2],steps=Math.ceil(hypot(dx,dz)/.63);
 for(let j=2;j<steps-1;j++){
  const x=eye[0]+dx*j/steps,z=eye[2]+dz*j/steps;
  if(w.war?Math.abs(z)>11&&Math.abs(z)<141&&solid(x,z,0):townPlan.blocked(x,z,0))return true
 }
 return false
}
// Recompute in CSS pixels only when the combat panels or the viewport resize.
let hudBounds=[],boundsDirty=true,boundsObserver;
function combatBounds(){
 if(!boundsObserver){
  boundsObserver=new ResizeObserver(()=>{boundsDirty=true});
  for(const id of ['hud','front','stats','victim','feed'])boundsObserver.observe($(id));
  window.addEventListener('resize',()=>{boundsDirty=true})
 }
 if(boundsDirty){
  hudBounds=['front','stats','victim','feed'].map(id=>$(id).getBoundingClientRect()).filter(b=>b.width&&b.height);
  boundsDirty=false
 }
 return hudBounds
}
const labelWidths=new Map();
let labelFont='';
function cachedLabelWidth(text){
 let width=labelWidths.get(text);
 if(width===undefined){
  width=ctx.measureText(text).width;
  if(labelWidths.size>=256)labelWidths.clear();
  labelWidths.set(text,width)
 }
 return width
}
function heraldLabels(city){
 nameBoxes.length=0;
 const scale=W/innerWidth,h=scale*(phone?11:13),now=performance.now(),leader=arenaLeader(w);
 const panels=city?null:combatBounds();
 const priority=q=>q.id===inspectId||q.id===target?-200:q.seat===1?-100:q.seat?-70:dist(q,me);
 const list=visibleOrder.filter(q=>q!==me&&q.id!==uid&&q.kind!==3&&!q.dead&&!q.guardian&&
  (q.id===target||q.id===inspectId||city&&bubbles.has(q.id)||dist(q,me)<=21));
 list.sort((a,b)=>priority(a)-priority(b));
 ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineWidth=2.5*scale;
 const font='600 '+h+'px system-ui';
 if(labelFont!==font){labelWidths.clear();labelFont=font}
 ctx.font=font;
 for(const q of list){
  const chosen=q.id===target||q.id===inspectId,d=dist(q,me),bubble=city&&bubbles.get(q.id);
  if(d>21&&!chosen&&!bubble)continue;
  const a=project([q.x,2.66+floorY(q)+jumpY(q),q.z]);
  if(!a||a[0]<0||a[0]>W||a[1]<0||a[1]>H||obscured(q))continue;
  const large=d<=12||chosen,sz=scale*(phone?(large?25:21):(large?36:32)),bot=q.kind===1?' BOT':'',title=office(q.seat);
  const color=chosen?'#ffcb67':city?'#8adbb7':w.war?teamInk(q.team):'#f25a6b';
  const full=labelFor(q),width=cachedLabelWidth;
  const bh=bubble?h*(1.4+1.25*Math.ceil(width(bubble.text)/(h*15))):0;
  const th=title?1.3*h:0;
  const extra=leader===q||city&&isLaureate(q)?'⚔ ':'';
  let box,text,tw,show;
  const letters=full.length>6?Array.from(full):null;
  const short=letters?.length>6?letters.slice(0,5).join('')+'…':full;
  for(const option of chosen||city||!target?[full,short,'']:[short,'']){
   text=extra+option+bot;show=!!option;
   tw=show?Math.min(width(text),h*14):0;
   const bw=Math.max(sz+tw+h,title?width(title)+h:0,bubble?17*h:0),height=sz*.78+th+bh;
   const x=Math.min(W-bw/2,Math.max(bw/2,a[0]));
   for(let offset of [0,1.35,2.7]){
    const y=Math.max(height,a[1]-offset*h);
    if(panels&&panels.some(r=>x+bw/2>(r.left-2)*scale&&x-bw/2<(r.right+2)*scale&&y>(r.top-3)*scale&&y-height<(r.bottom+3)*scale))continue;
    if(city&&signBounds.some(r=>Math.abs(r.x-x)<(bw+r.w)/2&&y>r.y-r.h&&r.y>y-height))continue;
    if(!nameBoxes.some(r=>Math.abs(r.x-x)<(bw+r.w)/2&&y>r.y-r.h&&r.y>y-height)){
     box={x,y,w:bw,h:height,id:q.id};break
    }
   }
   if(box)break
  }
  if(!box){
   if(chosen&&!city){
    // When the name would sit beneath the siege strip, keep just its pointer.
    const x=a[0];let y=a[1];
    for(const r of panels)if(x>(r.left-6)*scale&&x<(r.right+6)*scale&&y>(r.top-8)*scale&&y<(r.bottom+2)*scale)y=(r.bottom+2)*scale;
    ctx.beginPath();ctx.moveTo(x-5*scale,y);ctx.lineTo(x+5*scale,y);ctx.lineTo(x,y+5*scale);ctx.closePath();
    ctx.strokeStyle='#140b06';ctx.stroke();ctx.fillStyle='#ffcb67';ctx.fill()
   }
   continue
  }
  nameBoxes.push(box);
  const {x,y}=box,cy=y-sz*.39;
  ctx.fillStyle='#060d18bc';ctx.beginPath();ctx.roundRect(x-(sz+tw)/2,y-sz*.68,sz+tw+h*.32,sz*.61,6*scale);ctx.fill();
  ctx.drawImage(crest(q.level,!large).canvas,x-(tw+sz)/2,cy-sz*.417,sz,sz*.834);
  if(chosen){
   ctx.fillStyle='#ffcb67';ctx.beginPath();ctx.moveTo(x-5*scale,y);ctx.lineTo(x+5*scale,y);ctx.lineTo(x,y+5*scale);ctx.fill()
  }
  ctx.strokeStyle='#070b10';
  if(show){
   const tx=x+sz/2;
   ctx.strokeText(text,tx,cy,tw);ctx.fillStyle=q.seat===1?'#ffdb77':chosen?'#fff1c7':'#f2f5ff';ctx.fillText(text,tx,cy,tw);
   ctx.fillStyle='#080c13';ctx.fillRect(tx-tw/2,y-4*scale,tw,4*scale);
   ctx.fillStyle=color;ctx.fillRect(tx-tw/2,y-3*scale,tw*q.hp/(q.maxHP||classes[q.c][2]),2*scale)
  }
  if(title){
   ctx.fillStyle=q.seat===1?'#ffcf61':'#f6e1bb';ctx.strokeText(title,x,y-sz*.83);ctx.fillText(title,x,y-sz*.83)
  }
  if(bubble&&bubble.end>now){
   const top=y-box.h,rows=[''];
   for(const c of bubble.text){if(width(rows.at(-1)+c)>h*15)rows.push('');rows[rows.length-1]+=c}
   ctx.fillStyle='#f6ebd5';ctx.beginPath();ctx.roundRect(x-8.3*h,top,16.6*h,bh-.4*h,.5*h);ctx.fill();
   ctx.fillStyle='#0b1420';rows.forEach((r,i)=>ctx.fillText(r,x,top+h*(1+i*1.25)))
  }
 }
 ctx.restore()
}
