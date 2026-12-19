// The town charter lives in the district crest. Travel still goes through physical gates.
let charter,sendCharter,leaf=0,receipt='',pendingSeal=false;
const tr32=(tr,en)=>kaLocale==='tr'?tr:en;
const inks32=['#ffc469','#65cfff','#eb757a','#8af1be','#c69aff','#efece0'];
const ore32=[tr32('Kor','Ember'),tr32('Aytaşı','Moonstone'),tr32('Ejder özü','Drake heart')];
const pages32=[tr32('Klan','Clan'),tr32('Pazar','Market'),tr32('Ocak','Forge'),tr32('Lig','League'),tr32('Şöhret','Fame')];
// Calendar slot 13 (7 Dec 2026 – 4 Jan 2027) is the launch season.
const season32=slot=>Math.max(1,slot-12);
const rank32=n=>n>=1300?'IV　'+tr32('Elmas','Diamond'):n>=1150?'III　'+tr32('Altın','Gold'):n>=1050?'II　'+tr32('Gümüş','Silver'):'I　'+tr32('Bronz','Bronze');
const title32=n=>n>=100?tr32('Efsane','Legend'):n>=40?tr32('Kale Lordu','Castellan'):n>=10?tr32('Akıncı','Raider'):n?tr32('Muhafız','Guard'):tr32('Yolcu','Wanderer');
const name32=p=>(p.guild?'['+p.guild+'] ':'')+p.name+(p.fame?' · '+title32(p.fame):'');
function setupCharter(){
 $('district').insertAdjacentHTML('beforeend','<button id="crest32" hidden>⚜ '+tr32('Divan','Charter')+' · G</button>');
 document.body.insertAdjacentHTML('beforeend','<dialog id="book32" aria-labelledby="seal32"></dialog>');
 const d=$('book32');
 $('crest32').onclick=()=>openCharter(0);
 d.onkeydown=e=>e.stopPropagation();
 d.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const {page,op,id,price}=b.dataset;
  if(page!=null)return openCharter(+page);
  if(op==='close')return d.close();
  if(op==='walk'){d.close();$('way1').click();return}
  if(op==='quit'&&!b.dataset.sure){b.dataset.sure='1';b.textContent=tr32('Onayla','Confirm');return}
  if(!op||pendingSeal)return;
  const req={op,id:+id,price:+price};
  if(op==='found')Object.assign(req,{name:$('clan32').value,ink:+$('ink32').value});
  if(op==='list')Object.assign(req,{ore:+$('ore32').value,price:+$('price32').value});
  if(op==='temper')Object.assign(req,{tier:+id,level:+price});
  pendingSeal=true;d.querySelector('output').textContent='…';sendCharter(req)
 }
}
function receiveCharter(packet){
 if(packet.realm){
  charter=packet.realm;
  $('crest32').hidden=!inTown()||touring;
  if($('book32').open&&!pendingSeal&&!$('book32').querySelector('input:focus,select:focus'))paintCharter()
 }
 if(packet.receipt){
  pendingSeal=false;
  receipt=packet.receipt==='ok'?tr32('✓ Kaydedildi','✓ Saved'):tr32('İşlem olmadı. Bakiyeyi, adı ve ilanı kontrol et.','Check balance, name or listing and retry.');
  if($('book32').open)paintCharter();
  if(packet.receipt==='ok')tone(660,.3,.05,'sine',990)
 }
}
function openCharter(i){
 if(!charter||touring||!inTown()||crossingGate||forgeOpen())return;
 stopTown();$('say').blur();leaf=i;receipt='';
 const d=$('book32');paintCharter();if(!d.open)d.showModal();d.scrollTop=0
}
function paintCharter(){
 const d=$('book32'),s=charter,p=s.self,clan=s.clans.find(c=>c.id===p.clan);
 const btn=(op,t,id=0,price=0,off=false)=>'<button data-op="'+op+'" data-id="'+id+'" data-price="'+price+'" '+(off?'disabled':'')+'>'+t+'</button>';
 const row=(a,b)=>'<div class="line32"><span>'+a+'</span>'+b+'</div>';
 const date=n=>new Date(n).toLocaleDateString(kaLocale,{day:'numeric',month:'short',timeZone:'UTC'});
 const flag=c=>'<b style="color:'+inks32[c.ink]+'">⚑ '+esc(c.name)+'</b>';
 const coin=tr32('altın','gold'),none=tr32('İlk sen ol.','Be the first.');
 const balance=ore32.map((x,i)=>'<span style="color:'+inks32[i]+'">◆ '+x+' × '+p.ore[i]+'</span>').join('　');
 let body='';
 if(leaf===0){
  body='<h3>'+tr32('Kale tahtı','Castle throne')+'　·　'+(s.king?flag(s.king):tr32('Taç boşta','Unclaimed'))+'</h3><p>'+tr32('Kazanan taraftaki her klan savaş başına 10 puan alır. Pazartesi 00.00 UTC lideri bir hafta surlara sancağını asar.','Each winning clan earns 10 per siege. The Monday 00.00 UTC leader flies its colours for a week.')+'　'+date(s.monday)+'</p>';
  body+=clan?row(flag(clan)+'　'+esc(clan.members.join(' · ')),btn('quit',tr32('Ayrıl','Leave'))):
  '<div class="line32"><input id="clan32" aria-label="'+tr32('Klan adı','Clan name')+'" maxlength="14" placeholder="'+tr32('3–14 harf veya rakam','3–14 letters or digits')+'"><select id="ink32" aria-label="'+tr32('Sancak','Banner')+'">'+['🟡','🔵','🔴','🟢','🟣','⚪'].map((x,i)=>'<option value="'+i+'">'+x+' '+['☀','★','✦','✶','✷','▲'][i]+'</option>').join('')+'</select>'+btn('found',tr32('Klan kur','Found clan'))+'</div>';
  body+=s.clans.map(c=>row(flag(c)+'　'+c.members.length+'/20　·　♛ '+esc(c.chief)+'　·　'+c.points+' P',clan?'':btn('join',tr32('Katıl','Join'),c.id,0,c.members.length>=20))).join('')||none
 }else if(leaf===1){
  body='<h3>'+tr32('İpek Pazarı','Silk Market')+'</h3>'+balance+'<p>'+tr32('Her ilanda bir cevher satarsın. Satıştan gelen altın doğrudan kesene geçer. Çevrimdışıyken de tezgâhın açık kalır. En fazla 3 ilan.','List one stone per slot. Your stall stays open offline. Three slots per seller.')+'</p>'+
  '<div class="line32"><select id="ore32" aria-label="'+tr32('Cevher','Ore')+'">'+ore32.map((x,i)=>'<option value="'+i+'">'+x+'</option>').join('')+'</select><input id="price32" type="number" min="1" max="999" value="3" aria-label="'+coin+'"> '+coin+btn('list',tr32('Tezgâha koy','List'))+'</div>';
  body+=s.offers.map(o=>row(esc(o.name)+'　·　'+ore32[o.ore]+'　·　'+o.price+' '+coin,btn(o.mine?'cancel':'take',o.mine?tr32('Geri al','Reclaim'):tr32('Satın al','Buy'),o.id,o.price,!o.mine&&p.gold<o.price))).join('')||none
 }else if(leaf===2){
  const t=me.skin,n=p.levels[t],i=Math.floor(n/2);
  body='<h3 style="color:'+inks32[i%3]+'">✦ '+catalog[t*6].name+'　+'+n+'</h3>'+balance+
  '<p>'+tr32('Her seviye Arena ve Kale Savaşı’nda +%1 doğrudan vuruş hasarı verir. Düello ve ligde güç eşit. Envanterden silah değiştirerek her silahı ayrı geliştir.','Each level adds 1% direct hit damage in Arena and Siege. Duels and league stay equal. Equip another weapon to temper it separately.')+'</p>'+
  (n===6?'<h3>✦ MAX</h3>':row('◆ '+ore32[i]+' × 1　·　'+n*2+' '+coin,btn('temper',tr32('Geliştir','Temper')+' → +'+(n+1),t,n,!p.ore[i]||p.gold<n*2)))+
  '<p>'+tr32('Arena, düello ve kalede her skor 3 altın, 1 şöhret ve bir cevher kazandırır.','Each elimination in Arena, Duels or Siege grants 3 gold, 1 fame and a stone.')+'</p>'
 }else if(leaf===3){
  body='<h3>3v3　·　'+rank32(p.points)+'　'+p.points+'</h3>'+row(tr32('Sezon ','Season ')+season32(s.season)+'　·　'+date(s.end)+' UTC　·　'+p.wins+' / '+p.games,btn('walk',tr32('Arena’ya yürü','Walk to Arena')))+
  '<p>'+tr32('6 oyuncu, 3 dakika, ilk 9 skor. Zafer +24, yenilgi −20. Maç başladıktan sonra ayrılırsan takımın hükmen kaybeder. Lig her 4 haftada sıfırlanır.','Six players, three minutes, first to nine. Win +24, loss −20. Leaving after the start forfeits for your team. Resets every four weeks.')+'</p>'+
  (s.legend?'♛ '+esc(s.legend):'')+s.top.map((q,i)=>row(i+1+'　'+esc(q.name),rank32(q.points)+'　'+q.points)).join('')
 }else{
  body='<h3>'+tr32('Ebedî üçlü','The Immortal Three')+'</h3><p>'+tr32('Şöhreti en yüksek üç savaşçının heykelleri meydanda yükselir. Lig zaferi +8, kale zaferi +12 şöhret.','The three most renowned fighters stand in the square. League wins grant 8 fame and sieges grant 12.')+'</p>'+
  s.heroes.map((q,i)=>row(['Ⅰ','Ⅱ','Ⅲ'][i]+'　'+esc(q.name),title32(q.fame)+'　'+q.fame)).join('')+
  [1,10,40,100].map(n=>row(title32(n),p.fame>=n?'✓':p.fame+' / '+n)).join('')
 }
 const before=['clan32','ink32','price32','ore32'].map(k=>[k,$(k)?.value]);
 d.innerHTML='<header><strong id="seal32">⚜ '+esc(p.name)+'</strong><span>'+title32(p.fame)+' · '+p.fame+'　⬥ '+p.gold+' '+coin+'</span>'+btn('close','×')+'</header><nav>'+pages32.map((x,i)=>'<button data-page="'+i+'" aria-pressed="'+(i===leaf)+'">'+x+'</button>').join('')+'</nav><section>'+body+'</section><output aria-live="polite">'+(pendingSeal?'…':receipt)+'</output>';
 for(const [k,v] of before)if($(k)&&v!=null)$(k).value=v
}
const idols32=[[-4,-7],[4,-7],[8,-7]];
function flag32(x,z,h,c,scale=1){
 const k=inks32[c.ink],gold='#ffdb86';
 rod([x,h-2.6*scale,z],[x,h+.18*scale,z],.045*scale,.033*scale,gold,.2);
 const P=(i,y)=>[x+i*scale,h+scale*(y+.08*sin(i*4+time*3)*i),z+.14*scale*sin(i*5+time*3)];
 for(let j=0;j<6;j++){
  const a=j*.25,b=a+.25;
  quad(P(a,0),P(b,0),P(b,-1),P(a,-1),k,-.2);
  quad(P(a,0),P(b,0),P(b,-.06),P(a,-.06),gold,.5)
 }
 const M=(i,y)=>{const a=P(i,y);a[2]=z+.2*scale;return a};
 const points=[8,5,4,6,7,3][c.ink];
 for(let j=0;j<points*2;j++){
  const mark=n=>{const a=n*Math.PI/points,r=n%2?.14:.36;return M(.75+r*sin(a),-.5+r*cos(a))};
  triangle(M(.75,-.5),mark(j),mark(j+1),'#ffefba',.45)
 }
}
function monuments32(){
 if(!charter||touring)return;
 if(charter.king)for(const x of [-4.3,4.3])flag32(x,-24,9, charter.king,2.2);
 for(const p of w.players)if(p.guild&&dist(p,me)<14)flag32(p.x-.36,p.z,2.58+jumpY(p),p,.37);
 for(const [i,q] of charter.heroes.entries()){
  const [x,z]=idols32[i],c=['#ecc071','#c0d4ee','#c48051'][i];
  if(hypot(x-me.x,z-me.z)>35)continue;
  const P=(u,y,v=0)=>[x+u,y,z+v],bar=(a,b,r,t=r)=>rod(P(...a),P(...b),r,t,c,-.1,8);
  block(x,0,z,.83,.28,.83,'#415066');block(x,.28,z,.69,.56,.69,'#26344a');block(x,.84,z,.74,.09,.74,c);
  for(const j of [-1,1]){
   bar([j*.29,.93,.14*j],[j*.19,1.95],.17,.22);
   bar([j*.43,2.6],[j*.64,2.12,.16],.24,.14);
   bar([j*.64,2.12,.16],[j*.24,2.28,.46],.14,.12)
  }
  bar([0,1.82],[0,2.65],.35,.51);bar([0,2.65],[0,3.15],.22,.28);bar([0,3.15],[0,3.32],.28,.05);
  block(x,2.98,z+.24,.21,.06,.045,'#1a2734');
  bar([0,1,.49],[0,2.12,.49],.02,.113);bar([-.38,2.12,.49],[.38,2.12,.49],.055);bar([0,2.12,.49],[0,2.53,.49],.06);
  ring(x,z,.4,c,3.6+.07*sin(time*2+i),24,.04)
 }
 for(const [i,o] of charter.offers.slice(0,6).entries()){
  const [x,z]=townPlan.markets[i+1];if(hypot(x-me.x,z-me.z)>32)continue;
  shard([x,3.4,z],[x,4.1+.13*sin(time*2),z],.3,inks32[o.ore],1,time)
 }
}
function titles32(){
 if(!charter||touring)return;
 ctx.save();ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#09111d';
 const tag=(x,y,z,text,c)=>{
  const a=project([x,y,z]);if(!a||a[2]<F/36||a[2]>F/1.6)return;
  ctx.font='bold '+max(11,13*W/innerWidth)+'px system-ui';ctx.fillStyle=c;
  ctx.strokeText(text,a[0],a[1]);ctx.fillText(text,a[0],a[1])
 };
 for(const [i,p] of charter.heroes.entries()){
  const [x,z]=idols32[i];tag(x,4,z,'♛ '+p.name+' · '+p.fame,'#ffdc8e')
 }
 if(charter.king)tag(0,10,-24,'♛ '+charter.king.name,inks32[charter.king.ink]);
 for(const [i,o] of charter.offers.slice(0,6).entries()){
  const [x,z]=townPlan.markets[i+1];tag(x,4.4,z,o.name+' · '+ore32[o.ore]+' · '+o.price+' ♦',inks32[o.ore])
 }
 ctx.restore()
}
function board32(el){
 const m=w.contest,start=Math.ceil(m.start-w.time);
 const text=m.done?(!m.side?tr32('Berabere','Draw'):(m.side===me.team?tr32('Zafer +24','Victory +24'):tr32('Yenilgi −20','Defeat −20'))+(m.reason==='leave'?tr32(' · Hükmen',' · Forfeit'):'')):
 m.start==null?tr32('Oyuncu bekleniyor ','Waiting ')+w.players.length+'/6':start>0?String(start):Math.max(0,180+start)+' s　·　9 ⚔';
 el.hidden=false;el.forts=null;
 const side=me.team?(me.team===1?words[6]:words[7])+' · ':'';
 updateMarkup(el,'<div class="duelScore"><b style="color:'+teamInk(1)+'">'+m.blue+'</b><strong>'+side+'3v3　'+text+'</strong><b style="color:'+teamInk(-1)+'">'+m.red+'</b></div>')
}
