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
  if(w.mode==='tower'){
   const meter=$('spireMeter');
   if(meter)for(const node of [meter,...meter.querySelectorAll('button:not([hidden]),output:not([hidden])')])hudBounds.push(node.getBoundingClientRect())
  }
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
// Paint the metalwork once per office. Reuse the raster at all world distances.
const courtInsignia=new Map();
function titleRibbon(seat){
 if(courtInsignia.has(seat))return courtInsignia.get(seat);
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
 const sovereign=seat===1,chief=seat<=3;
 const name=office(seat).split(' ').slice(1).join(' ').toLocaleUpperCase(kaLocale);
 const font='bold '+(sovereign?16:13)+'px Georgia, serif';
 g.font=font;
 const half=Math.max(sovereign?38:31,Math.ceil(g.measureText(name).width/2)+14);
 const width=(half+30)*2,height=sovereign?42:34;
 canvas.width=width*3;canvas.height=height*3;
 g.scale(3,3);g.translate(width/2,height-13);
 const grad=(from,to,colors)=>{
  const fill=g.createLinearGradient(0,from,0,to);
  colors.forEach((v,i)=>fill.addColorStop(i/(colors.length-1),v));return fill
 };
 const edge=grad(-14,11,chief?['#ffde80','#fff9cf','#db872a','#9b4b15','#ffe99c']:['#d4feff','#fff','#789abf','#4a586d','#fdf0ba']);
 const field=grad(-10,10,sovereign?['#a22e19','#480e17','#280818']:chief?['#4e3069','#17122b','#2e1e45']:['#22466b','#0a1a32','#12263f']);
 const curve=(path,fill,stroke='#1a0e09',line=1)=>{
  const shape=new Path2D(path);g.fillStyle=fill;g.fill(shape);g.strokeStyle=stroke;g.lineWidth=line;g.stroke(shape)
 };
 g.lineJoin='round';
 for(const sign of [-1,1]){
  g.save();g.scale(sign,1);g.translate(half-4,0);
  for(let j=0;j<(sovereign?4:3);j++){
   g.save();g.translate(0,4-j*3);g.scale(.68+j*.105,1);
   curve('M0 6L0 -1 Q15 0 31 -10 Q25 1 9 4L14 5L1 8Z',edge);
   g.restore()
  }
  g.restore()
 }
 const path='M-'+half+' 0l9 -10H'+(half-9)+'l9 10 -9 10H-'+(half-9)+'Z';
 curve(path,field,'#180c0a',4);curve(path,field,edge,1.7);
 for(const x of [-half+7,half-7]){
  g.save();g.translate(x,0);curve('M0 -4L3 0L0 4L-3 0Z',sovereign?'#ff6c32':'#53dafa',edge);g.restore()
 }
 g.save();g.translate(0,-10);g.scale(sovereign?1:.68,sovereign?1:.68);
 if(chief){
  curve('M-10 0L-15 -13L-7 -8L0 -18L7 -8L15 -13L10 0Z',grad(-17,0,['#ffffdd','#ffcd53','#a25719','#fff2ae']));
  curve('M0 -14L3 -8L0 -4L-3 -8Z',sovereign?'#ef2812':'#7ddfff');
  curve('M-10 -3H10V0H-10Z','#ffe79e')
 }else curve('M-11 -3L-4 -5L0 -12L4 -5L11 -3L0 2Z',edge);
 g.restore();g.font=font;g.textAlign='center';g.textBaseline='middle';
 g.fillStyle='#100710';g.fillText(name,0,2);g.fillStyle=chief?'#fff3b2':'#e2f6ff';g.fillText(name,0,.5);
 const badge={canvas,width,height};courtInsignia.set(seat,badge);return badge
}
function heraldLabels(city){
 nameBoxes.length=0;
 const scale=W/innerWidth,h=scale*(phone?11:13),now=performance.now(),leader=arenaLeader(w);
 const panels=city?null:combatBounds();
 const priority=q=>q.id===inspectId||q.id===target?-200:q.seat===1?-100:q.seat?-70:dist(q,me);
 const list=visibleOrder.filter(q=>(q.seat||q!==me&&q.id!==uid)&&q.kind!==3&&!q.dead&&!q.guardian&&
  (q.id===target||q.id===inspectId||city&&bubbles.has(q.id)||dist(q,me)<=21));
 list.sort((a,b)=>priority(a)-priority(b));
 ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineWidth=2.5*scale;
 const font='600 '+h+'px system-ui';
 if(labelFont!==font){labelWidths.clear();labelFont=font}
 ctx.font=font;
 for(const q of list){
  const chosen=q.id===target||q.id===inspectId,d=dist(q,me),bubble=city&&bubbles.get(q.id);
  if(d>21&&!chosen&&!bubble)continue;
  const spireMob=w.mode==='tower'&&q.kind===5;
  const a=project([q.x,(spireMob?spireNameHeight(q):q.kind>=2?2.66:2.38)+floorY(q)+jumpY(q),q.z]);
  if(!a||a[0]<0||a[0]>W||a[1]<0||a[1]>H||obscured(q))continue;
  const large=d<=12||chosen,sz=scale*(phone?(large?25:21):(large?36:32)),title=office(q.seat);
  const joined=partyMate(q),side=q.id===uid?'ally':plateSide(q,joined),tone=plateTones[side];
  const badge=title&&titleRibbon(q.seat),factor=scale*(phone?.79:.97);
  const color=tone.bar;
  const full=labelFor(q),width=cachedLabelWidth;
  const bh=bubble?h*(1.4+1.25*Math.ceil(width(bubble.text)/(h*15))):0;
  const th=badge?badge.height*factor+scale:0;
  // At the city gates a phone has little room between signs and heads.
  // Keep the crown below the sign when it fits without touching the face.
  const offsets=city&&badge?[0,1.35,2.7,-Math.min(2.25,a[2]*.69/h)]:[0,1.35,2.7];
  const extra=leader===q||city&&isLaureate(q)?'⚔ ':'';
  let box,text,tw,show;
  const letters=full.length>6?Array.from(full):null;
  const short=letters?.length>6?letters.slice(0,5).join('')+'…':full;
  const options=chosen||city||!target||spireMob&&large?[full,short,'']:[short,''];
  // When even a raised ribbon cannot fit, retain the office insignia and HP.
  let compact=false;
  for(const option of badge?[...options,full,short]:options){
   if(badge&&!option){compact=true;continue}
   text=(compact?badges[q.seat]+' ':'')+(joined&&side!=='party'?'◈ ':'')+tone.mark+' '+extra+option;show=!!option;
   tw=show?Math.min(width(text),h*14):0;
   const bw=Math.max(sz+tw+h,badge&&!compact?badge.width*factor:0,bubble?17*h:0),height=sz*.78+(compact?0:th)+bh;
   const x=Math.min(W-bw/2,Math.max(bw/2,a[0]));
   for(const offset of offsets){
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
  ctx.fillStyle='#050c18e0';ctx.beginPath();ctx.roundRect(x-(sz+tw)/2,y-sz*.68,sz+tw+h*.32,sz*.61,6*scale);ctx.fill();
  ctx.drawImage(crest(q.level,!large).canvas,x-(tw+sz)/2,cy-sz*.417,sz,sz*.834);
  if(chosen){
   ctx.fillStyle='#ffcb67';ctx.beginPath();ctx.moveTo(x-5*scale,y);ctx.lineTo(x+5*scale,y);ctx.lineTo(x,y+5*scale);ctx.fill()
  }
  ctx.strokeStyle='#070b10';
  if(show){
   const tx=x+sz/2;
   ctx.strokeText(text,tx,cy,tw);ctx.fillStyle=tone.ink;ctx.fillText(text,tx,cy,tw);
   ctx.fillStyle='#080c13';ctx.fillRect(tx-tw/2,y-5*scale,tw,5*scale);
   const fill=tw*Math.min(1,Math.max(0,q.hp/(q.maxHP||classes[q.c][2])));
   ctx.fillStyle=color;ctx.fillRect(tx-tw/2,y-4*scale,fill,3*scale);
   ctx.fillStyle='#ffffff77';ctx.fillRect(tx-tw/2,y-4*scale,fill,scale);
   if(joined&&side!=='party'){ctx.fillStyle=plateTones.party.bar;ctx.fillRect(tx-tw/2,y-6*scale,tw,scale)}
  }
  if(badge&&!compact)ctx.drawImage(badge.canvas,x-badge.width*factor/2,y-sz*.78-th,badge.width*factor,badge.height*factor);
  if(bubble&&bubble.end>now){
   const top=y-box.h,rows=[''];
   for(const c of bubble.text){if(width(rows.at(-1)+c)>h*15)rows.push('');rows[rows.length-1]+=c}
   ctx.fillStyle='#f6ebd5';ctx.beginPath();ctx.roundRect(x-8.3*h,top,16.6*h,bh-.4*h,.5*h);ctx.fill();
   ctx.fillStyle='#0b1420';rows.forEach((r,i)=>ctx.fillText(r,x,top+h*(1+i*1.25)))
  }
 }
 ctx.restore()
}
