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
 `,'',document.head);
 function notify(text){
  toast??=make('div','','huntNotice');toast.setAttribute('role','status');
  toast.hidden=false;toast.textContent=text;clearTimeout(timer);timer=setTimeout(()=>toast.hidden=true,3100)
 }

 function fill(){
  const top=book.scrollTop;
  book.replaceChildren();
  const header=make('header',tr('Av koleksiyonu','Hunt collection')+'  ·  '+Object.keys(inventory).length+' / '+HuntItems.all.length,'',book);
  make('button','✕','',header).onclick=()=>book.close();
  make('p',tr('Yerdeki eşyaya 3,5 m içinde dokun. İlk alan kazanır. Silahlar sınıfa özeldir. Görünümleri şehirde kuşanabilirsin.','Tap a drop within 3.5 m. First pickup wins. Equip matching weapon skins in town.'),'',book);
  const sorted=HuntItems.all.slice().sort((a,b)=>Number(!!inventory[b.code])-Number(!!inventory[a.code]));
  for(const e of sorted){
   const owned=inventory[e.code]||0,on=look.includes(e.code);
   const row=make('div','','huntRow'+(owned?'':' locked'),book);
   row.style.setProperty('--gem',huntTint(e));
   make('i',e.code,'',row);
   const info=make('span','','',row);
   make('strong',e.name+(owned?' × '+owned:''),'',info);
   const who=e.c<0?tr('Ortak','Shared'):['Warrior','Assassin','Archer','Mage'][e.c];
   make('small',who+' · '+(globalThis.lootGuide?.source(e.code)||e.enemy)+(e.slot===3?tr(' · Tam set',' · Full set'):''),'',info);
   if(owned&&e.slot>=0&&(e.c<0||me.c===e.c)){
    const b=make('button',on?tr('Çıkar','Remove'):tr('Kuşan','Equip'),'',row);
    b.disabled=!inTown()&&!send;
    b.onclick=()=>{b.disabled=true;post({wearHunt:e.code})}
   }
  }
  book.scrollTop=top
 }
 function open(){
  if(!enabled)return false;
  if(!book){book=make('dialog','','huntBook');book.id='huntBook'}
  fill();if(!book.open)book.showModal();return true
 }
 function post(data){if(send)send(data);else if(enabled)marketSend(data)}
 function join(on,preview=null){
  if(!on)globalThis.lootGuide?.reset();
  enabled=on;send=preview;book?.close();inventory={};look=[];
  if(toast)toast.hidden=true;
  for(const d of drops.values())d.btn.remove();drops.clear()
 }
 function update(a){
  inventory=a.loot||{};look=a.huntLook||[];
  globalThis.lootGuide?.sync();
  if(book?.open)fill()
 }
 function receive(msg){
  if(!enabled)return;
  if(msg.huntStatus){
   const label=drops.get(msg.drop);
   if(label)label.btn.disabled=false;
   const answers={closer:tr('Biraz yaklaş · 3,5 m','Move closer · 3.5 m'),gone:tr('Ganimet artık yerde değil','Drop no longer available'),invalid:tr('Bu işlem şu anda yapılamıyor','Unavailable right now'),failed:tr('Kaydedilemedi. Tekrar dene.','Save failed. Try again.'),worn:tr('Görünüm güncellendi','Appearance updated')};
   if(msg.huntStatus==='taken'){
    notify('✦ '+(HuntItems.byCode.get(msg.item)?.name||'')+' · '+tr('Envantere eklendi','Added to inventory'));
    if(!mute)tone(610,.34,.038,'sine',1040)
   }else if(answers[msg.huntStatus])notify(answers[msg.huntStatus]);
   if(book?.open)fill();return
  }
  const incoming=new Set(msg.ground.map(d=>d.id));
  for(const [id,d] of drops)if(!incoming.has(id)){d.btn.remove();drops.delete(id)}
  for(const raw of msg.ground){
   const e=HuntItems.byCode.get(raw.code);if(!e||drops.has(raw.id))continue;
   const btn=make('button','','huntLabel');
   btn.style.setProperty('--gem',huntTint(e));
   make('strong','✦ '+e.name,'',btn);
   const note=make('small','','',btn);
   const d={...raw,e,note,btn,expires:performance.now()+raw.until-msg.clock};
   drops.set(d.id,d);
   btn.onclick=ev=>{
    ev.stopPropagation();if(btn.disabled||!drops.has(d.id))return;
    btn.disabled=true;post({pickup:d.id});
    setTimeout(()=>{btn.disabled=false},1600)
   };
   btn.onpointerdown=ev=>ev.stopPropagation();
   if(w.mode==='trial'){
    btn.style.left='50%';btn.style.top='calc(100% - 18px)';
    note.textContent=tr('Yerden al','Pick up');
   }else btn.hidden=true
  }
 }
 function draw(){
  if(!drops.size)return;
  const used=[];
  for(const d of drops.values()){
   if(w.mode==='trial')continue;
   const {e,btn,x,z}=d,y=w.war?floorY({x,z,kind:5}):0,dist=Math.hypot(me.x-x,me.z-z);
   const a=dist<45?project([x,y+.88,z]):null;
   if(!a||me.dead||a[0]<0||a[0]>W||a[1]<0||a[1]>H){btn.hidden=true;continue}
   const color=huntTint(e),f=time*2.6,g=e.grade;
   const C=(xx,yy,zz)=>[x+xx,y+yy,z+zz];
   // Support each object just above the ground on a luminous, rotating plinth.
   const P=(u,b=0,c=0)=>C(.48*(u*cos(f*.42)-b*sin(f*.42)),.31+.049*sin(f)+.48*c,.48*(u*sin(f*.42)+b*cos(f*.42)));
   if(e.slot===3&&dist<15)huntCuirass(e,C,f);
   else if(e.slot===0&&dist<15)huntWeapon(e,P,dist<7,.24);
   else if((e.slot===2||e.slot===-1)&&dist<15){
    const spin=f*.41;
    huntInsignia(e,(a,b,c)=>C(.21*(a*cos(spin)+c*sin(spin)),.42+.21*b+.035*sin(f),.21*(c*cos(spin)-a*sin(spin))),dist<7)
   }
   else {rod(C(0,.09,0),C(0,.36,0),0,.17,color,1.45,6);rod(C(0,.36,0),C(0,.59,0),.17,.001,color,1.25,6)}
   for(let i=0;i<12;i++){
    const pt=j=>C(.49*cos(j*TAU/12+f*.22),.065,.49*sin(j*TAU/12+f*.22));
    rod(pt(i),pt(i+.84),.011,.011,color,1.6,3)
   }
   rod(C(0,.06,0),C(0,.91+g*.21,0),.014,.001,color,1.72,4);
   halo(C(0,.36,0),.39,color,.35);
   let left=Math.max(99,Math.min(innerWidth-99,a[0]*innerWidth/W)),top=Math.max(67,a[1]*innerHeight/H);
   for(const p of used)if(Math.abs(left-p.left)<204&&Math.abs(top-p.top)<55)top=p.top-56;
   if(top<55)top=Math.min(innerHeight-16,used[0].top+56);
   used.push({left,top});
   btn.style.transform='translate('+Math.round(left)+'px,'+Math.round(top)+'px) translate(-50%,-100%)';
   btn.hidden=false;d.note.textContent=(dist>3.5?Math.ceil(dist)+' m':tr('Yerden al','Pick up'))+' · '+Math.max(0,Math.ceil((d.expires-performance.now())/1000))+'s'
  }
 }
 return {join,receive,draw,update,open,owned:k=>inventory[k]||0,worn:k=>look.includes(k),canWear:()=>enabled&&(inTown()||!!send),wear:code=>post({wearHunt:code})}
})();
