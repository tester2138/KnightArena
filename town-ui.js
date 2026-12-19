const townCopy=({
 tr:'Gündoğumu|ŞEHRE GİR|Şehri keşfet ve savaşa katılmak için bir kapıya yürü.|Şehre dön|Şehir sohbeti|Mesaj yaz…|Gönder|Şehirde kal|Geçiş yapılıyor…|Biraz yavaşla|Kapıya tekrar yaklaş|Yürü|Zıpla|Sohbet|Kamerayı çevir',
 en:'Dawnwatch|ENTER CITY|Explore the city and walk to a gate to join a battle.|Return to city|City chat|Write a message…|Send|Stay in town|Travelling…|Slow down a moment|Approach the gate again|Walk|Jump|Chat|Rotate camera',
 es:'Alborada|ENTRAR|Explora la ciudad y camina a una puerta para luchar.|Volver a la ciudad|Chat local|Escribe un mensaje…|Enviar|Quedarme|Viajando…|Espera un momento|Vuelve a la puerta|Andar|Saltar|Chat|Girar cámara',
 fr:'Aurore|ENTRER EN VILLE|Explore la ville et approche une porte pour combattre.|Retour en ville|Discussion|Écris un message…|Envoyer|Rester ici|Voyage…|Patiente un instant|Retourne à la porte|Marcher|Sauter|Discussion|Caméra',
 pt:'Alvorada|ENTRAR NA CIDADE|Explore a cidade e vá até um portão para lutar.|Voltar à cidade|Chat da cidade|Escreva uma mensagem…|Enviar|Ficar aqui|Viajando…|Espere um pouco|Volte ao portão|Andar|Pular|Chat|Girar câmera',
 ru:'Рассвет|ВОЙТИ В ГОРОД|Исследуй город и подойди к воротам для боя.|В город|Чат города|Напиши сообщение…|Отправить|Остаться|Переход…|Подожди немного|Подойди к воротам|Идти|Прыжок|Чат|Камера',
 ar:'الفجر|دخول المدينة|استكشف المدينة واقترب من بوابة للقتال.|العودة إلى المدينة|دردشة المدينة|اكتب رسالة…|إرسال|البقاء|انتقال…|تمهل قليلاً|اقترب من البوابة|المشي|القفز|دردشة|الكاميرا',
 zh:'黎明城|进城|探索城市，走近城门加入战斗。|返回城市|城市聊天|输入消息…|发送|留在城里|前往中…|请稍候|请重新靠近城门|步行|跳跃|聊天|转动视角',
 hi:'प्रभात|शहर में जाएँ|शहर घूमें और युद्ध के लिए किसी द्वार तक जाएँ।|शहर लौटें|शहर की चैट|संदेश लिखें…|भेजें|यहीं रहें|यात्रा…|थोड़ा रुकें|द्वार के पास जाएँ|चलें|कूदें|चैट|कैमरा',
 bn:'ভোর|শহরে প্রবেশ|শহর ঘুরুন এবং লড়াইয়ের জন্য ফটকে যান।|শহরে ফিরুন|শহরের চ্যাট|বার্তা লিখুন…|পাঠান|এখানে থাকুন|যাত্রা…|একটু অপেক্ষা করুন|ফটকে ফিরে যান|হাঁটুন|লাফান|চ্যাট|ক্যামেরা',
 ur:'سحر|شہر میں داخل ہوں|شہر گھومیں اور جنگ کے لیے دروازے پر جائیں۔|شہر واپسی|شہر کی چیٹ|پیغام لکھیں…|بھیجیں|یہیں رہیں|سفر…|کچھ دیر رکیں|دروازے کے قریب جائیں|چلیں|چھلانگ|چیٹ|کیمرہ',
 id:'Fajar|MASUK KOTA|Jelajahi kota dan dekati gerbang untuk bertarung.|Kembali ke kota|Obrolan kota|Tulis pesan…|Kirim|Tetap di kota|Berpindah…|Tunggu sebentar|Dekati gerbang lagi|Jalan|Lompat|Obrolan|Putar kamera'
})[kaLocale].split('|');
const tourName=({tr:'Şehri keşfet',en:'Explore the city',de:'Stadt erkunden',ar:'استكشف المدينة',zh:'探索城市',hi:'शहर देखें',es:'Explorar la ciudad',fr:'Explorer la ville',bn:'শহর দেখুন',pt:'Explorar a cidade',ru:'Осмотреть город',ur:'شہر دیکھیں',id:'Jelajahi kota'})[kaLocale];
let touring=false;
function startTour(){
 cancelDemo();touring=true;
 game=world('city');w=game.w;me=game.add(tourName,selected);uid=me.id;
 game.spawn(me);yaw=me.yaw;resetRoom();prepareTown();
 $('menu').hidden=true;$('hud').classList.add('touring');
 $('identity').textContent=tourName;$('exit').textContent=kaText('Giriş yap');
 exitWorld=()=>{
  $('passage').close();stopTown();touring=false;exitWorld=null;
  $('hud').hidden=true;$('hud').classList.remove('peace','touring');
  me=w=uid=game=null;poses.clear();ribbons.clear();pitch=.208;zoom=6.78;
  $('menu').hidden=false
 }
}
function tourTick(dt){
 const steps=Math.max(1,Math.ceil(dt/.025)),input={[uid]:townControl()};
 for(let i=0;i<steps;i++)game.tick(dt/steps,input)
}
const townNames=[words[4],words[2],words[3]],bubbles=new Map();
let travelTo,sendTown,atGate,crossingGate=false;
function townIcon(i){
 const paths=['M5 3L25 23M27 3L7 23M5 3L6 8 22 24M27 3L26 8 10 24M18 26L26 18M6 18L14 26M23 22L29 28M9 22L3 28','M16 2L20 10 30 16 20 21 16 30 12 21 2 16 12 10ZM16 10L21 16 16 22 11 16Z','M3 28V8H7V12H11V5H15V9H18V5H22V12H26V8H29V28H20V22A4 4 0 0 0 12 22V28Z'];
 return '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+paths[i]+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>'
}
function townSetup(){
 const layer=document.createElement('div');layer.id='town';
 layer.innerHTML='<div id="district">'+townIcon(2)+'<div><strong>'+townCopy[0]+'</strong><div id="identity"></div></div></div>'+
 townPlan.gates.map((g,i)=>'<button type="button" class="waymark" id="way'+i+'" style="--ink:'+g.color+'">'+townIcon(i)+'<b>'+townNames[i]+'</b><span></span></button>').join('')+
 '<form id="talk"><button type="button" id="fold">'+townCopy[4]+'　<span>−</span></button><div id="talkLog" role="log" aria-live="polite"></div><div id="compose"><input id="say" dir="auto" maxlength="160" autocomplete="off" aria-label="'+townCopy[4]+'" placeholder="'+townCopy[5]+'"><button aria-label="'+townCopy[6]+'">➤</button></div></form>'+
 '<div id="townKeys">WASD　'+townCopy[11]+'　 ·　 Space　'+townCopy[12]+'<span>　 ·　 Enter　'+townCopy[13]+'</span>'+'　 ·　 Q / E　'+townCopy[14]+'</div>';
 $('hud').append(layer);
 document.body.insertAdjacentHTML('beforeend','<dialog id="passage" aria-labelledby="gateTitle"></dialog><div id="travelling" hidden>'+townCopy[8]+'</div>');
 for(const [i,g] of townPlan.gates.entries()){
  const marker=$('way'+i);
  marker.title=townCopy[11]+' · '+townNames[i];
  marker.onclick=()=>{
   marker.blur();
   if(!inTown()||crossingGate)return;
   const cancel=walkRoute?.gate===g;
   stopTown();atGate=null;
   if(!cancel){walkToGate(g);notifyInput?.()}
  }
 }
 addEventListener('blur',()=>{walkRoute=null});
 const input=$('say'),form=$('talk');
 $('fold').onclick=()=>{
  const folded=form.classList.toggle('folded');
  $('fold').querySelector('span').textContent=folded?'+':'−';
  if(!folded)$('talkLog').scrollTop=$('talkLog').scrollHeight
 };
 input.onfocus=stopTown;
 input.onkeydown=e=>{
  e.stopPropagation();
  if(e.key==='Escape'){input.blur();e.preventDefault()}
 };
 form.onsubmit=e=>{
  e.preventDefault();
  const text=input.value.trim();
  if(text&&inTown()&&sendTown){sendTown(text);input.value=''}
  input.blur()
 };
 $('passage').onkeydown=e=>e.stopPropagation();
 $('passage').onclose=stopTown
}
function stopTown(){
 walkRoute=null;
 keys={};queue=[];jumpQueued=false;stopOrbit();
 if(phone)releasePad();
 notifyInput?.()
}
function townBusy(on){
 crossingGate=on;$('travelling').hidden=!on;
 if(on)stopTown()
}
function resetRoom(){
 if(!$('town'))townSetup();
 clearFight();stopOrbit();townBusy(false);if(phone)releasePad();
 duel=null;panel='';atGate=walkRoute=null;pendingBuy=waiting=walkView=radarBounds=null;
 jumpQueued=false;pressure=pursuit.blend=pursuit.distance=0;pitch=inTown()?.153:.208;zoom=inTown()?7.45:6.78;
 for(const id of ['front','panel','forge','duelUI','victim','hunt'])$(id).hidden=true;
 $('hud').classList.remove('warring','duelling','open');
 $('hud').classList.toggle('peace',inTown());
 $('exit').textContent=inTown()?words[19]:townCopy[3];
 $('passage').close();$('say').blur();$('say').value='';bubbles.clear();$('talkLog').replaceChildren();
 if(inTown()){
  $('identity').textContent=me.name+'　·　'+me.np+' NP';
  const tip=document.createElement('div');tip.className='arrival';tip.textContent=townCopy[2];$('talkLog').append(tip);
  for(let i=0;i<3;i++)$('way'+i).hidden=true
 }
}
function townKey(e){
 if(crossingGate||$('passage').open||e.target===$('say'))return;
 const k=e.code;
 if(walkRoute&&k==='Escape'){stopTown();return}
 if(touring&&k==='Escape'){exitWorld();return}
 if(!touring&&k==='Enter'&&e.target.tagName!=='BUTTON'){
  e.preventDefault();if($('talk').classList.contains('folded'))$('fold').click();$('say').focus();return
 }
 if(k==='Space'){e.preventDefault();if(!e.repeat)requestJump();return}
 if(e.repeat)return;
 if(k==='KeyF')$('meter').hidden=!$('meter').hidden;
 if(k==='KeyM')$('sound').click();
 if(/^Key[WASDQE]$/.test(k)){keys[k]=true;notifyInput?.()}
}
function townControl(){
 const paused=crossingGate||$('passage').open||document.activeElement===$('say');
 const x=paused?0:+!!keys.KeyD-!!keys.KeyA+pad.x,z=paused?0:+!!keys.KeyW-!!keys.KeyS+pad.z;
 const jump=!paused&&jumpQueued;jumpQueued=false;
 if(paused||x||z||keys.KeyQ||keys.KeyE||drag)walkRoute=null;
 if(walkRoute){
  const step=autoWalk();
  if(step)return {...step,jump}
 }
 return {x:z*sin(yaw)-x*cos(yaw),z:z*cos(yaw)+x*sin(yaw),yaw,jump}
}
function townMessage({id,name,text}){
 const log=$('talkLog'),nearEnd=log.scrollHeight-log.scrollTop-log.clientHeight<25;
 const row=document.createElement('div'),speaker=document.createElement('bdi'),body=document.createElement('bdi');
 speaker.textContent=name;body.textContent=text;
 row.append(speaker,'  ',body);log.append(row);
 while(log.childElementCount>60)log.firstChild.remove();
 if(nearEnd||id===uid)log.scrollTop=log.scrollHeight;
 bubbles.set(id,{text,end:performance.now()+5600})
}
function openGate(g){
 const d=$('passage'),i=townPlan.gates.indexOf(g);
 const options=i===0?'<select aria-label="'+words[4]+'"><option value="-1">PvP · '+words[17]+'</option>'+guardians.map(([name],j)=>'<option value="'+j+'">'+words[18]+' '+(j+1)+' · '+name+'</option>').join('')+'</select>':
 i===1?'<p>'+words[5]+'</p>':'<p>'+words[8]+'　·　+500 NP</p><div id="townTeams">'+[1,-1].map((t,j)=>'<button data-team="'+t+'" style="--side:'+teamInk(t)+'">'+words[6+j]+'</button>').join('')+'</div>';
 d.style.setProperty('--ink',g.color);
 d.innerHTML=townIcon(i)+'<small>'+townCopy[0]+'</small><h2 id="gateTitle">'+townNames[i]+'</h2>'+options+'<button id="joinGate">'+words[11]+'</button><button id="stay">'+townCopy[7]+'</button>';
 let team=0;const submit=$('joinGate');submit.disabled=i===2&&!touring;
 if(touring){
  d.querySelector('select')?.remove();d.querySelector('#townTeams')?.remove();
  if(i===2)d.querySelector('p').textContent=words[9];
  submit.textContent=kaText('Giriş yap')
 }
 for(const b of d.querySelectorAll('[data-team]'))b.onclick=()=>{
  team=+b.dataset.team;submit.disabled=false;
  for(const el of d.querySelectorAll('[data-team]'))el.setAttribute('aria-pressed',el===b)
 };
 $('stay').onclick=()=>d.close();
 submit.onclick=()=>{
  if(touring){exitWorld();return}
  const stage=Number(d.querySelector('select')?.value??-1);
  d.close();travelTo?.({mode:stage>=0?'trial':g.mode,stage,team})
 };
 $('say').blur();stopTown();d.showModal();tone(392,.53,.045,'sine',784)
}
function townHud(){
 if(time>noticeEnd)updateText($('notice'),'');
 const g=townPlan.gateAt(me);
 if(!townPlan.gateAt(me,.65))atGate=null;
 if(g&&atGate!==g&&!crossingGate&&!$('passage').open&&!displayDialog?.open){
  atGate=g;openGate(g)
 }
}
function townFrame(dt){
 if(walkRoute?.heading!=null){
  const gap=walkRoute.heading-yaw;
  yaw+=atan2(sin(gap),cos(gap))*(1-Math.exp(-dt*6))
 }
 // Shorten the camera boom at solid walls, then raise it above the shoulder.
 let boom=zoom;
 for(let d=.12;d<zoom;d+=.16){
  if(townPlan.blocked(me.x-sin(yaw)*d*cos(pitch),me.z-cos(yaw)*d*cos(pitch),.14)){
   boom=max(.18,d-.18);break
  }
 }
 const close=max(0,1-boom/3);
 camera(me.x,1.68+jumpY(me)*.5+.48*close,me.z,yaw,pitch+.12*close,boom);
 for(const p of fighterOrder()){
  if(p===me&&boom<1.68)continue;
  const a=project([p.x,1.32+jumpY(p),p.z]);
  if(!a||p!==me&&a[2]>F/1.8||a[0]<-2*a[2]||a[0]>W+2*a[2]||a[1]<-3*a[2]||a[1]>H+3*a[2])continue;
  if(!distantFighter(p))animateCharacter(p)
 }
 shadowCount=idx;townMotion();atmosphere(false);finish();
 townLabels();townRadar();
 for(const [i,g] of townPlan.gates.entries()){
  const mark=$('way'+i),a=project([g.x,7.8,g.z]),distance=dist(g,me);
  if(mark.classList.contains('walking')!==(walkRoute?.gate===g))mark.classList.toggle('walking',walkRoute?.gate===g);
  mark.hidden=!a||a[0]<0||a[0]>W||me.z<g.z||distance<2.1;
  if(mark.hidden)continue;
  const x=max(78,min(innerWidth-78,a[0]*innerWidth/W)),y=max(phone?56:86,min(innerHeight*.7,a[1]*innerHeight/H));
  mark.style.transform='translate(-50%,-100%) translate('+Math.round(x)+'px,'+Math.round(y)+'px)';
  updateText(mark.lastChild,Math.ceil(distance)+' m')
 }
}
function townLabels(){
 const now=performance.now(),h=max(11,(phone?11:13)*W/innerWidth);
 ctx.save();ctx.textAlign='center';ctx.font='600 '+h+'px system-ui';ctx.lineWidth=3;
 for(const [id,b] of bubbles)if(now>b.end||!find(id))bubbles.delete(id);
 const occupied=[];
 for(const p of visibleOrder){
  const b=bubbles.get(p.id);
  if(!b&&(p===me||dist(p,me)>21))continue;
  const a=project([p.x,2.68+jumpY(p),p.z]);
  if(!a||a[0]<0||a[0]>W||a[1]<-h*3||a[1]>H||a[2]>F/1.6)continue;
  let x=a[0],y=max(h*1.5,a[1]);
  if(!b){
   if(occupied.some(q=>Math.abs(q.x-x)<h*6&&Math.abs(q.y-y)<h*1.55))continue;
   occupied.push({x,y});
   ctx.strokeStyle='#080d16c9';ctx.strokeText(p.name,x,y);ctx.fillStyle='#fff4db';ctx.fillText(p.name,x,y);
   continue
  }
  if(b.h!==h){
   const rows=[''];let line=0,width=0;
   for(const ch of b.text){
    const advance=ctx.measureText(ch).width;
    if(width+advance>h*16){rows.push('');line++;width=0}
    rows[line]+=ch;width+=advance
   }
   b.rows=rows;b.h=h;b.width=max(...rows.map(t=>ctx.measureText(t).width))+2*h
  }
  const height=(b.rows.length*1.35+.8)*h;
  x=max(b.width/2+4,min(W-b.width/2-4,x));y=max(height+h,y);
  ctx.globalAlpha=min(1,(b.end-now)/720);
  ctx.fillStyle='#fff4d9';ctx.beginPath();ctx.roundRect(x-b.width/2,y-height-h*.6,b.width,height,.62*h);ctx.fill();
  ctx.beginPath();ctx.moveTo(x-h*.5,y-h*.67);ctx.lineTo(x,y);ctx.lineTo(x+h*.5,y-h*.67);ctx.fill();
  ctx.fillStyle='#20232a';b.rows.forEach((row,i)=>ctx.fillText(row,x,y-height+h*(.77+1.35*i)));
  ctx.globalAlpha=1
 }
 ctx.restore()
}
function townRadar(){
 const r=phone?min(H*.098,42*W/innerWidth):min(W*.071,H*.104),k=r/43;
 const x=W-r-(phone?12:30)*W/innerWidth,y=phone?r+13*W/innerWidth:H-r-28*W/innerWidth;
 ctx.save();ctx.translate(x,y);
 ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fillStyle='#09151cdd';ctx.fill();ctx.strokeStyle='#edc68a';ctx.lineWidth=1.5;ctx.stroke();ctx.clip();
 ctx.scale(k,k);
 ctx.strokeStyle='#e7bd803a';ctx.lineWidth=2.1;
 for(const g of townPlan.gates){ctx.beginPath();ctx.moveTo(0,13);ctx.lineTo(g.x,g.z);ctx.stroke()}
 ctx.strokeStyle='#dec39888';ctx.lineWidth=.8;ctx.strokeRect(-34,-31,68,62);
 ctx.fillStyle='#e3c58744';
 for(const [u,v,a,b] of townPlan.walls)ctx.fillRect(u-a,v-b,a*2,b*2);
 for(const g of townPlan.gates){
  ctx.save();ctx.translate(g.x,g.z);ctx.rotate(Math.PI*.25);ctx.fillStyle=g.color;ctx.fillRect(-2.65,-2.65,5.3,5.3);ctx.restore()
 }
 for(const p of w.players)if(p.id!==uid){
  ctx.fillStyle='#eacb94';ctx.beginPath();ctx.arc(p.x,p.z,1.24,0,TAU);ctx.fill()
 }
 ctx.translate(me.x,me.z);ctx.rotate(-yaw);ctx.fillStyle='#9effea';ctx.strokeStyle='#092123';
 ctx.beginPath();ctx.moveTo(0,5);ctx.lineTo(-3,-3);ctx.lineTo(0,-2);ctx.lineTo(3,-3);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()
}
