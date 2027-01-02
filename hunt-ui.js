// DOM labels are projected from the same terrain point used by the 3D pickup.
globalThis.daggerHunt=(()=>{
 const drops=new Map(),tr=(a,b)=>kaLocale==='tr'?a:b;
 let enabled=false,inventory={},look=[],send=null,book,toast,timer;
 const make=(tag,text,cls,parent=document.body)=>{
  const el=document.createElement(tag);el.className=cls;el.textContent=text;parent.append(el);return el
 };
 make('style',`
 .huntLabel,.huntNotice{position:fixed;left:0;top:0;z-index:7600;transform:translate(-50%,-100%);font:600 14px/1.26 system-ui;letter-spacing:.01em;white-space:nowrap;text-align:center;background:linear-gradient(120deg,#0a111ff5,#1e2434f2);border:1px solid var(--gem,#ecc981);color:#ffebc9;box-shadow:0 2px 18px #000b;border-radius:6px;padding:8px 13px;min-height:46px;pointer-events:auto;touch-action:manipulation}
 .huntLabel strong,.huntRow strong{color:var(--gem);font:600 16px Georgia,serif}.huntLabel small,.huntRow small{display:block;font:12px/1.45 system-ui;color:#ccd9e8}.huntLabel:after{content:"◆";position:absolute;left:50%;bottom:-9px;color:var(--gem);transform:translateX(-50%)}.huntLabel:hover{box-shadow:0 0 18px var(--gem)}
 .huntNotice{top:24%;left:50%;z-index:8200;pointer-events:none;max-width:92vw;white-space:normal;min-height:0}
 .huntBook{margin:auto;background:linear-gradient(125deg,#1c2333,#0a111c);color:#f9e9ce;border:1px solid #cda873;box-shadow:0 12px 80px #010308;border-radius:12px;width:min(660px,94vw);max-height:86dvh;padding:0;font:15px/1.5 system-ui;overflow:auto;overscroll-behavior:contain}.huntBook::backdrop{background:#030814bf}.huntBook header{display:flex;align-items:center;gap:12px;padding:16px;background:#101624;position:sticky;top:0;z-index:2;font:20px Georgia,serif}.huntBook button{background:#242d40;border:1px solid #b99b6f;color:#f4dbae;padding:8px 13px;font:14px system-ui;border-radius:5px;margin-left:auto}.huntBook button:disabled{opacity:.45}.huntBook p{color:#a8bccf;margin:10px 18px;font:13px/1.5 system-ui}.huntRow{display:flex;align-items:center;gap:10px;padding:11px 16px;border-top:1px solid #384150}.huntRow i{font:12px monospace;text-align:center;padding:10px 6px;border:1px solid var(--gem);color:var(--gem);background:#050a12;border-radius:5px}.huntRow.locked{opacity:.68}.huntRow span{flex:1}.huntRow small{font-size:12px}.huntLabel[hidden],.huntNotice[hidden]{display:none!important}
 .huntRow i{display:grid;place-items:center;container-type:size;width:52px;height:62px;flex:none;padding:2px}
 .gearPrint{container-type:size;display:grid;place-items:center;flex:none;width:clamp(40px,3.6vw,58px);height:clamp(40px,3.6vw,58px)}
 .huntRow i .lgPlate{flex:none}
 .huntLabel{max-width:min(94vw,218px);box-sizing:border-box}
 .huntLabel strong{display:block;overflow:hidden;text-overflow:ellipsis}
 .huntLabel[data-urgent=true]{border-color:#ff9260}
 .huntLabel[data-urgent=true] small{color:#ffb990}
 @media(prefers-reduced-motion:no-preference){
  @keyframes huntAppear{from{opacity:.2;filter:brightness(2)}to{opacity:1;filter:none}}
  .huntLabel,.huntRow.worn i{animation:huntAppear .42s ease-out}
 }
 `,'',document.head);
 // Cosmetic effects only. The server owns the pickup race and wardrobe.
 const pending=new Map(),effects=[];
 const reduced=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 let equipped=null,initialized=false,trialTimer;
 function effect(kind,color,from){
  if(reduced())return;
  if(effects.length>=6)effects.shift();
  effects.push({kind,color,from,start:performance.now()})
 }
 function drawEffects(now,actor=me){
  if(!effects.length)return;
  if(actor.dead||reduced()){effects.length=0;return}
  const ground=w.war?floorY(actor):0;
  for(let i=effects.length-1;i>=0;i--){
   const {kind,color,from,start}=effects[i],pickup=kind==='take',remove=kind==='remove';
   const u=(now-start)/(pickup?470:690);
   if(u>=1){effects.splice(i,1);continue}
   const h=u*u*(3-2*u),strength=Math.sin(Math.PI*u);
   if(pickup){
    // A short comet follows the collector even if they keep moving.
    const path=t=>[from[0]+(actor.x-from[0])*t,from[1]+(ground+1.38-from[1])*t+.54*sin(Math.PI*t),from[2]+(actor.z-from[2])*t];
    let A=path(h);
    halo(A,.29,color,.8*strength);
    for(let j=1;j<=7;j++){
     const B=path(Math.max(0,h-j*.045));
     if(h>(j-1)*.045)rod(A,B,.042*(8-j)/7,.042*(7-j)/7,j===1?'#fff6da':color,1.8,4);
     A=B
    }
    continue
   }
   const y=ground+.13+(remove?1-h:h)*2.08,r=.29+.26*strength;
   const point=a=>[actor.x+r*cos(a),y,actor.z+r*sin(a)];
   for(let j=0;j<16;j++){
    const a=j*TAU/16+h*2.5,A=point(a);
    rod(A,point(a+.32),.012*strength,.004,color,1.6,3);
    if(j%2===0)rod(A,plus(A,[0,remove?1:-1,0],.24*strength),.018*strength,0,color,1.9,3)
   }
   halo([actor.x,y,actor.z],.49,color,strength*.55)
  }
 }
 function countdown(d,now){
  const left=Math.ceil((d.expires-now)/1000);
  if(left<=0){
   d.btn.remove();drops.delete(d.id);
   if(!drops.size)clearInterval(trialTimer);
   return 0
  }
  return left
 }
 function notify(text){
  toast??=make('div','','huntNotice');toast.setAttribute('role','status');
  toast.hidden=false;toast.textContent=text;clearTimeout(timer);timer=setTimeout(()=>toast.hidden=true,3100)
 }

 function fill(){
  const top=book.scrollTop;
  book.replaceChildren();
  const header=make('header',tr('Av koleksiyonu','Hunt collection')+'  ·  '+Object.keys(inventory).length+' / '+HuntItems.all.length,'',book);
  make('button','✕','',header).onclick=()=>book.close();
  make('p',tr('Ganimet 90 saniye yerde kalır. 3,5 metre içinde ilk dokunan alır. Sınıfına uygun eşyaları şehirde kuşanabilirsin.','Drops last 90 seconds. The first player to tap within 3.5 m wins. Equip items for your class in town.'),'',book);
  const sorted=HuntItems.all.slice().sort((a,b)=>Number(!!inventory[b.code])-Number(!!inventory[a.code]));
  for(const e of sorted){
   const owned=inventory[e.code]||0,on=look.includes(e.code);
   const row=make('div','','huntRow'+(owned?'':' locked'),book);
   row.style.setProperty('--gem',huntTint(e));
   const icon=make('i',e.code,'',row);
   const image=globalThis.lootGuide?.thumbnail(e.code);
   if(image)icon.innerHTML=image;
   if(on)row.classList.add('worn');
   const info=make('span','','',row);
   make('strong',e.name+(owned?' × '+owned:''),'',info);
   const who=e.c<0?tr('Ortak','Shared'):['Warrior','Assassin','Archer','Mage'][e.c];
   make('small',who+' · '+(globalThis.lootGuide?.source(e.code)||e.enemy)+(e.slot===3?tr(' · Tam set',' · Full set'):''),'',info);
   if(owned&&e.slot>=0&&(e.c<0||me.c===e.c)){
    const b=make('button',on?tr('Çıkar','Remove'):tr('Kuşan','Equip'),'',row);
    b.disabled=!inTown()&&!send;
    b.onclick=()=>{b.disabled=true;wear(e.code)}
   }
  }
  book.scrollTop=top
 }
 function open(){
  if(!enabled)return false;
  if(!book){book=make('dialog','','huntBook');book.id='huntBook'}
  fill();if(!book.open)book.showModal();return true
 }
 function wear(code){
  const item=HuntItems.byCode.get(code);
  if(item&&item.slot>=0)post({wearHunt:code,expectedSlot:look[item.slot]||''})
 }
 function post(data){if(send)send(data);else if(enabled)marketSend(data)}
 function join(on,preview=null){
  if(!on)globalThis.lootGuide?.reset();
  effects.length=0;pending.clear();clearInterval(trialTimer);
  initialized=false;equipped=null;
  enabled=on;send=preview;book?.close();inventory={};look=[];
  if(toast)toast.hidden=true;
  for(const d of drops.values())d.btn.remove();drops.clear()
 }
 function update(a){
  const next=a.huntLook||[],gear=a.gear;
  let changed;
  if(initialized){
   const slot=next.findIndex((code,i)=>(code||'')!==(look[i]||''));
   if(slot>=0){
    changed=next[slot]||look[slot];
    const item=HuntItems.byCode.get(changed);
    if(item)effect(next[slot]?'wear':'remove',huntTint(item))
   }else if(gear&&equipped&&gear.some((id,i)=>id!==equipped[i]))effect('wear','#ffda8b')
  }
  initialized=true;equipped=gear?.slice();
  inventory=a.loot||{};look=next.slice();
  globalThis.lootGuide?.sync(changed);
  if(book?.open)fill()
 }
 function receive(msg){
  if(!enabled)return;
  if(msg.huntStatus){
   const label=drops.get(msg.drop),request=pending.get(msg.drop);
   pending.delete(msg.drop);
   if(label)label.btn.disabled=false;
   const answers={closer:tr('Biraz yaklaş · 3,5 m','Move closer · 3.5 m'),gone:tr('Ganimet artık yerde değil','Drop no longer available'),invalid:tr('Bu işlem şu anda yapılamıyor','Unavailable right now'),failed:tr('Kaydedilemedi. Tekrar dene.','Save failed. Try again.'),worn:tr('Görünüm güncellendi','Appearance updated')};
   if(msg.huntStatus==='gone'&&label){
    label.btn.remove();drops.delete(msg.drop);if(!drops.size)clearInterval(trialTimer)
   }
   if(msg.huntStatus==='taken'){
    if(request&&request.e.code===msg.item){
     effect('take',huntTint(request.e),request.origin);
     label?.btn.remove();drops.delete(msg.drop);if(!drops.size)clearInterval(trialTimer)
    }
    notify('✦ '+(HuntItems.byCode.get(msg.item)?.name||'')+' · '+tr('Envantere eklendi','Added to inventory'));
    if(!mute)tone(610,.34,.038,'sine',1040)
   }else if(answers[msg.huntStatus])notify(answers[msg.huntStatus]);
   if(book?.open)fill();return
  }
  const now=performance.now();
  if(!msg.ground.length)clearInterval(trialTimer);
  const incoming=new Set(msg.ground.map(d=>d.id));
  for(const [id,d] of drops)if(!incoming.has(id)){d.btn.remove();drops.delete(id)}
  for(const raw of msg.ground){
   const e=HuntItems.byCode.get(raw.code);if(!e)continue;
   const ttl=raw.until-msg.clock;
   const old=drops.get(raw.id);
   if(old){old.expires=Math.min(old.expires,now+ttl);continue}
   if(!(ttl>0))continue;
   const btn=make('button','','huntLabel');
   btn.style.setProperty('--gem',huntTint(e));
   make('strong','✦ '+e.name,'',btn);
   const note=make('small','','',btn);
   const d={...raw,e,note,btn,born:now-Math.max(0,90000-ttl),expires:now+ttl};
   drops.set(d.id,d);
   btn.onclick=ev=>{
    ev.stopPropagation();if(btn.disabled||!drops.has(d.id))return;
    if(!countdown(d,performance.now()))return;
    const request={e,origin:[d.x,(w.war?floorY({...d,kind:5}):0)+.44,d.z]};
    pending.set(d.id,request);
    setTimeout(()=>{if(pending.get(d.id)===request)pending.delete(d.id)},15000);
    btn.disabled=true;post({pickup:d.id});
    setTimeout(()=>{btn.disabled=false},1600)
   };
   btn.onpointerdown=ev=>ev.stopPropagation();
   if(w.mode==='trial'){
    btn.style.left='50%';btn.style.top='calc(100% - 18px)';
    // The combat frame can stop on the victory screen.
    const tick=()=>{
     const left=countdown(d,performance.now());
     if(left)note.textContent=tr('Yerden al','Pick up')+' · '+left+'s'
    };
    clearInterval(trialTimer);trialTimer=setInterval(tick,250);tick();
   }else btn.hidden=true
  }
 }
 function draw(){
  if(!drops.size&&!effects.length)return;
  const now=performance.now();
  drawEffects(now);
  const still=reduced();
  const used=[];
  for(const d of drops.values()){
   const seconds=countdown(d,now);
   if(!seconds||w.mode==='trial')continue;
   const {e,btn,x,z}=d,y=w.war?floorY({x,z,kind:5}):0,dist=Math.hypot(me.x-x,me.z-z);
   const a=dist<45?project([x,y+.88,z]):null;
   if(!a||me.dead||a[0]<0||a[0]>W||a[1]<0||a[1]>H){btn.hidden=true;continue}
   const color=huntTint(e),f=still?0:time*2.6,g=e.grade;
   const age=still?1:(now-d.born)/1000;
   const fall=Math.min(1,age/.45),bounce=Math.min(1,Math.max(0,(age-.45)/.22));
   const lift=.94*(1-fall*fall)+.14*sin(Math.PI*bounce);
   const C=(xx,yy,zz)=>[x+xx,y+yy,z+zz];
   const object=(x,y,z)=>C(x,y+lift,z);
   // Support each object just above the ground on a luminous, rotating plinth.
   const P=(u,b=0,c=0)=>object(.48*(u*cos(f*.42)-b*sin(f*.42)),.31+.049*sin(f)+.48*c,.48*(u*sin(f*.42)+b*cos(f*.42)));
   if(e.slot===3&&dist<15)huntCuirass(e,object,f);
   else if(e.slot===0&&dist<15)huntWeapon(e,P,dist<7,.24);
   else if((e.slot===2||e.slot===-1)&&dist<15){
    const spin=f*.41;
    huntInsignia(e,(a,b,c)=>object(.21*(a*cos(spin)+c*sin(spin)),.42+.21*b+.035*sin(f),.21*(c*cos(spin)-a*sin(spin))),dist<7)
   }
   else if(e.slot===1&&dist<15){
    const pt=(u,h)=>object(u*cos(f*.42),h,u*sin(f*.42));
    for(const side of [-1,1])for(let j=0;j<7;j++){
     const tip=pt(side*(.52-.034*j),.74-.102*j+.04*sin(f+j*.45));
     triangle(pt(0,.32),pt(.19*side,.53-.046*j),tip,'#674896');
     rod(pt(.085*side,.38),tip,.018,0,color,1.43,3)
    }
   }
   else {rod(object(0,.09,0),object(0,.36,0),0,.17,color,1.45,6);rod(object(0,.36,0),object(0,.59,0),.17,.001,color,1.25,6)}
   if(age>=.45&&age<.84){
    const t=(age-.45)/.39;
    ring(x,z,.16+.65*t,color,y+.061,18,.046*(1-t));
    halo(C(0,.19,0),.69,color,.71*(1-t))
   }
   for(let i=0;i<12;i++){
    const pt=j=>C(.49*cos(j*TAU/12+f*.22),.065,.49*sin(j*TAU/12+f*.22));
    rod(pt(i),pt(i+.84),.011,.011,color,1.6,3)
   }
   rod(C(0,.06,0),C(0,.91+g*.21,0),.014,.001,color,1.72,4);
   halo(object(0,.36,0),.39,color,.35);
   const edge=Math.min(111,innerWidth/2);
   let left=Math.max(edge,Math.min(innerWidth-edge,a[0]*innerWidth/W)),top=Math.max(67,a[1]*innerHeight/H);
   for(const p of used)if(Math.abs(left-p.left)<222&&Math.abs(top-p.top)<55)top=p.top-56;
   if(top<55)top=Math.min(innerHeight-16,used[0].top+56);
   used.push({left,top});
   btn.style.transform='translate('+Math.round(left)+'px,'+Math.round(top)+'px) translate(-50%,-100%)';
   btn.hidden=false;btn.dataset.urgent=seconds<=10;d.note.textContent=(dist>3.5?Math.ceil(dist)+' m':tr('Yerden al','Pick up'))+' · '+seconds+'s'
  }
 }
 return {join,receive,draw,drawEffects,update,open,owned:k=>inventory[k]||0,worn:k=>look.includes(k),canWear:()=>enabled&&(inTown()||!!send),wear}
})();
