'use strict';
const preview = /*PREVIEW*/false;
const $ = id => document.getElementById(id);
/*LANGUAGE*/
const tr = kaLocale==='tr';
const markets=/*MARKETS*/null;
const market=markets[kaMarket];
const copy = tr ? {
 login:'Giriş yap',register:'Kayıt ol',welcome:'Tekrar hoş geldin',
 continue:'Devam et',switch:'Bu cihazdan çıkış yap',tour:'Hesapsız şehri gez',discover:'Oyunu keşfet',
 play:'Karakter seç',create:'Hesap oluştur',nick:'Oyuncu adı',secret:'Şifre',again:'Şifreni tekrar yaz',
 remember:'Bu kişisel cihazda beni hatırla',saved:'Bu tarayıcıda açık bir oturum var.',watch:'Sadece videoyu izle',close:'Giriş kutusunu göster',pause:'Duraklat',start:'Oynat',scene:'Sahne',
 badName:'Adın 1–16 karakter olabilir. Harf, rakam, tire ve alt çizgi kullan.',mismatch:'Şifreler aynı olmalı.',
 error:'Bağlantı kurulamadı. Lütfen tekrar dene.',busy:'Bağlanıyor…',
 test:'Test sürümü · Hesap kaydedilmez.'
} : {
 login:'Log in',register:'Register',welcome:'Welcome back',
 continue:'Continue',switch:'Sign out on this device',tour:'Explore the city as a guest',discover:'Discover the game',
 play:'Choose character',create:'Create account',nick:'Nickname',secret:'Password',again:'Confirm password',
 remember:'Remember me on this private device',saved:'You are signed in on this browser.',watch:'Watch gameplay only',close:'Show sign-in panel',pause:'Pause',start:'Play',scene:'Scene',
 badName:'Use 1–16 letters, numbers, hyphens or underscores.',mismatch:'Your passwords must match.',
 error:'Could not connect. Please try again.',busy:'Connecting…',
 test:'Preview · No account will be saved.'
};
Object.assign(copy,kaUI,{continue:kaUI.resume,switch:kaUI.logout,create:kaUI.register});
if(!tr&&kaLocale!=='en'){
 copy.discover=kaUI.guide||'Dagger Online';
 copy.saved=kaLanguages[kaMarket];
 copy.badName=kaUI.nick+' · 1–16 (A–Z, 0–9, _ , -)';
 copy.test='TEST · '+kaLanguages[kaMarket];
 copy.watch='▶ Dagger Online';copy.close=kaUI.login;copy.pause='Ⅱ';copy.start='▶';copy.scene='Dagger Online';
}
kaSelectEntry($('lang'),()=>busy);
document.querySelector('meta[name=description]').content=market.description;
document.title='Dagger Online · '+copy.play+' | PvP MMORPG';
// A direct visit does not overwrite a saved setting until the player enters.
if(kaPage)for(const type of ['submit','click'])document.addEventListener(type,event=>{
 if(event.target.closest('#tour,#continue')||type==='submit')kaSave(kaPage)
},true);
for (const el of document.querySelectorAll('[data-copy]')) el.textContent = copy[el.dataset.copy];
const stories = [
 ['rewards','rewards',
  ['Play-to-Earn · P2E','Earn crypto in PvP.','A PvP kill earns you 3 Kill Points. An assist earns you 1 KP. Spend your points on gear or request a crypto payout for eligible combat rewards. Our team reviews each request.'],
  ['Play-to-Earn · P2E','PvP’de kripto kazan.','Son vuruşla 3 KP, asistle 1 KP kazan. Puanlarınla ekipman alabilir veya uygun savaş ödüllerin için kripto çekim talebi oluşturabilirsin. Ekibimiz her talebi tek tek inceler.']],
 ['world-pvp','bridge',
  ['World PvP','Hold the bridge.','Two castles face each other across a 400 × 400 metre valley. Take the bridge for a straight fight, or slip along the river and catch the other party on the far bank.'],
  ['World PvP','Köprüyü tut.','400 × 400 metrelik vadide iki kale karşı karşıya. Köprüde rakiple yüzleş ya da nehir kıyısından dolanıp karşı takımı çıkışta yakala.']],
 ['bosses','ice',
  ['World bosses','Hunt the ten.','Iskald waits in the ice. Rhazgar guards his lair with fire. Find all ten bosses, watch the ground for the next strike and interrupt a cast before it hits your party.'],
  ['Boss savaşları','On devin peşine düş.','Iskald buzların arasında bekliyor. Rhazgar inini ateşle koruyor. On bossun izini sür, yerdeki saldırı işaretlerini takip et ve büyüyü partine ulaşmadan kes.']],
 ['arena','arena',
  ['Arena','Watch your back.','A wounded rival is one swing away. A mage is already aiming at you. Take the kill or dodge the spell and turn the fight on the mage.'],
  ['Arena','Arkanı kolla.','Rakibin tek vuruşluk canı kaldı. Bir büyücü ise seni çoktan hedef aldı. Son vuruşu mu yaparsın, yoksa büyüden sıyrılıp büyücüye mi dönersin?']],
 ['duels','duel',
  ['1v1 duels','One rival. One opening.','Step into the courtyard alone. Bait out a dodge, close the gap and land your strongest strike while your rival is still recovering.'],
  ['1v1 düello','Bir rakip. Tek fırsat.','Avluya tek başına çık. Rakibini erken kaçmaya zorla, aradaki mesafeyi kapat ve o toparlanmadan en güçlü darbeyi indir.']],
 ['classes','archer',
  ['Four classes','Choose your weapon.','Charge in as a Warrior, strike from the shadows as an Assassin, keep your distance as an Archer or cover the ground in fire as a Mage. Each class has seven skills.'],
  ['Dört sınıf','Silahını seç.','Savaşçıyla hücum et, Suikastçıyla gölgelerden saldır, Okçuyla mesafeyi koru ya da Büyücüyle meydanı ateşe ver. Her sınıfın yedi ayrı becerisi var.']],
 ['party','party',
  ['Friends & parties','Bring four friends.','Meet in Dawnwatch, add friends and build a party of up to five. In the same PvP battle, a teammate’s kill gives you assist credit even across the map.'],
  ['Arkadaşlar ve parti','Dört arkadaşını çağır.','Gündoğumu’nda buluş, arkadaş ekle ve beş kişiye kadar parti kur. Aynı PvP savaşındaysanız haritanın diğer ucunda olsan bile takım arkadaşının aldığı kill sana asist kazandırır.']],
 ['shop','gear',
  ['Shop & equipment','Forge your look.','Visit Arven in the city and try on a set before you buy. Mix weapons, armour, wings, capes, crowns and auras. Your first weapon upgrade costs 200 KP.'],
  ['Mağaza ve ekipman','Tarzını kuşan.','Şehirde Arven’e uğra. Satın almadan önce setleri dene. Silah, zırh, kanat, pelerin, taç ve aurayı dilediğin gibi eşleştir. İlk silah yükseltmesi 200 KP.']],
 ['ranks','eclipse',
  ['Rankings','Take the crown.','Check the daily and weekly boards after a night in the Arena. Spend points freely on your next set. Your lifetime rank still counts every KP you earned.'],
  ['Sıralama','Tahtı ele geçir.','Arena’dan çıkınca günlük ve haftalık sıralamada yerine bak. Puanlarını yeni setine harcayabilirsin. Genel sıralamada bugüne kadar kazandığın KP sayılır.']]
];
const icon = id => '<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const corners = icon('corner').repeat(4);
$('panel').querySelector('.edges').innerHTML = corners;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const movies = [];
function controls(video,button) {
 const state = {video,visible:false,enabled:!reduced && !navigator.connection?.saveData};
 function draw() {
  button.innerHTML = icon(state.enabled ? 'pause' : 'play');
  button.setAttribute('aria-label', state.enabled ? copy.pause : copy.start);
 }
 state.sync = () => {
  if (!state.visible || !state.enabled || document.hidden) video.pause();
  else {
   if (!video.hasAttribute('src')) video.src = video.dataset.src;
   video.muted = true;
   video.play().catch(err => {
    if (err.name !== 'AbortError') {state.enabled=false;draw();}
   });
  }
 };
 button.onclick = () => {state.enabled=!state.enabled;draw();state.sync();};
 draw();
 movies.push(state);
 const observer = new IntersectionObserver(([item])=>{
  state.visible=item.isIntersecting && item.intersectionRatio>=.02;
  state.sync();
 },{threshold:.02});
 observer.observe(video);
 return state;
}
document.addEventListener('visibilitychange',()=>movies.forEach(m=>m.sync()));
const media = name => '/landing/media/'+name;
const cinema = $('cinema');
const scenes = ['flame','bridge','ice','duel','eclipse'];
const front = cinema.querySelector('video');
const spare = front.cloneNode(false);
spare.removeAttribute('poster');
spare.classList.add('standby');
cinema.append(spare);
let active = front, next = spare, current = 0, pending = null;
let inView = false, autoplay = !reduced && !navigator.connection?.saveData;
const playing = () => autoplay && inView && !document.hidden;
function setClip(video,i) {
 if (video.dataset.clip===String(i) && !video.error) return;
 video.dataset.clip=String(i);
 video.muted=true;
 video.preload='auto';
 video.src=media(scenes[i])+'.mp4';
}
function drawControls() {
 $('pauseHero').innerHTML=icon(autoplay?'pause':'play');
 $('pauseHero').setAttribute('aria-label',autoplay?copy.pause:copy.start);
 for (const [i,b] of Array.from($('chapters').children).entries())
  b.setAttribute('aria-current',i===current);
}
function run(video) {
 video.play().catch(err=>{
  if (err.name==='AbortError'||(video!==active&&pending===null))return;
  if (video.error)video.poster=media(scenes[Number(video.dataset.clip)])+'.jpg';
  autoplay=false;
  syncReel();
 });
}
function queueNext() {
 if(!playing()||pending!==null||navigator.connection?.saveData)return;
 setClip(next,(current+1)%scenes.length);
}
function reveal(video) {
 if(video!==next || pending===null || Number(video.dataset.clip)!==pending)return;
 current=pending;
 pending=null;
 active.pause();
 active.classList.add('standby');
 next.classList.remove('standby');
 [active,next]=[next,active];
 drawControls();
 if(playing())queueNext();
}
function cut(i) {
 if(i===current && !active.ended) {
  pending=null;
  next.pause();
  if(playing())run(active);
  return;
 }
 pending=i;
 setClip(next,i);
 if(playing())run(next);
 else if(next.readyState>=2)reveal(next);
}
function syncReel() {
 drawControls();
 if(!playing()) {
  active.pause();next.pause();
  if(pending!==null&&next.readyState>=2)reveal(next);
  return;
 }
 if(pending!==null){run(next);return;}
 if(active.ended){cut((current+1)%scenes.length);return;}
 setClip(active,current);
 run(active);
}
for(const video of [front,spare]){
 video.onended=()=>{if(video===active && pending===null && playing())cut((current+1)%scenes.length);};
 video.onloadeddata=()=>{if(!playing())reveal(video);};
 video.onplaying=()=>{
  if(video===active){queueNext();return;}
  if(pending===null){video.pause();return;}
  // Hold the last frame until the new clip has a decoded frame on screen.
  if(video.requestVideoFrameCallback)video.requestVideoFrameCallback(()=>reveal(video));
  else requestAnimationFrame(()=>reveal(video));
 };
}
scenes.forEach((name,i)=>{
 const btn=document.createElement('button');
 btn.setAttribute('aria-label',copy.scene+' '+(i+1));
 btn.onclick=()=>cut(i);
 $('chapters').append(btn);
});
$('pauseHero').onclick=()=>{autoplay=!autoplay;syncReel();};
new IntersectionObserver(([entry])=>{
 inView=entry.intersectionRatio>=.02;
 syncReel();
},{threshold:.02}).observe(cinema);
document.addEventListener('visibilitychange',syncReel);
drawControls();
$('watch').setAttribute('aria-label',copy.watch);
$('watch').onclick=()=>{
 const watching=$('home').classList.toggle('watching');
 $('watch').innerHTML=icon(watching?'close':'expand');
 $('watch').setAttribute('aria-label',watching?copy.close:copy.watch);
};
document.addEventListener('keydown',e=>{
 if (e.key==='Escape' && $('home').classList.contains('watching')) $('watch').click();
});
$('features').replaceChildren();
const localStories=tr||kaLocale==='en'?stories:[
 [ 'rewards','rewards',['Play-to-Earn · P2E','PvP · KP',kaUI.kill+' +3 KP · '+kaUI.assist+' +1 KP. '+kaUI.payout]],
 [ 'world-pvp','bridge',['400 × 400 m','World PvP',market.stories[1]]],
 [ 'duels','duel',['Dawnwatch',kaUI.duel||'1v1',market.stories[2]]],
 [ 'party','party',['PvP',kaUI.party||'Dagger Online',market.stories[3]]],
 [ 'shop','gear',['Arven',kaUI.shop||'Dagger Online',market.stories[0]]]
];
for (const [id,name,en,turkish] of localStories) {
 const [tag,title,body]=tr?turkish:en;
 const section=document.createElement('section');
 section.className='story';
 section.id=id;
 section.innerHTML='<article><div class="kicker"></div><h2></h2><p></p></article>'+
 '<figure><video muted playsinline loop preload="none" poster="'+media(name)+'.jpg" data-src="'+media(name)+'.mp4" aria-label="'+tag+'"></video><div class="edges" aria-hidden="true">'+corners+'</div><button class="round"></button></figure>';
 section.querySelector('.kicker').textContent=tag;
 section.querySelector('h2').textContent=title;
 section.querySelector('p').textContent=body;
 $('features').append(section);
 controls(section.querySelector('video'),section.querySelector('button'));
}

const entry=$('entry');
const statusLine=$('status');
const nick=$('nick'),password=$('secret'),repeat=$('again');
let registering=false,busy=false;
for (const input of [nick,password,repeat]) {
 input.placeholder=copy[input.id];
 input.setAttribute('aria-label',input.placeholder);
}
function mode(create) {
 if(busy)return;
 registering=create;
 $('home').classList.toggle('registering',create);
 $('login').setAttribute('aria-pressed',!create);
 $('register').setAttribute('aria-pressed',create);
 $('repeat').hidden=!create;
 repeat.required=create;
 repeat.value='';
 password.type='password';
 password.autocomplete=create?'new-password':'current-password';
 $('submit').textContent=create?copy.create:copy.play;
 statusLine.textContent=preview?copy.test:'';
 if(preview) {
  // Only a visual rehearsal. Never accept credentials on a preview host.
  for (const field of [nick,password,repeat]) {
   field.readOnly=true;
   field.required=false;
   field.autocomplete='off';
   field.value='';
  }
 }
}
$('login').onclick=()=>mode(false);
$('register').onclick=()=>mode(true);
mode(false);
function profile(active){
 entry.hidden=active;
 $('return').hidden=!active;
 if(active){
  nick.value=password.value=repeat.value='';
  $('home').classList.remove('registering');
 }
}
$('continue').onclick=()=>location.assign('/game');
entry.addEventListener('submit',async event=>{
 event.preventDefault();
 if(busy)return;
 if(preview){
  try {
   if($('remember').checked)localStorage.setItem('demoRemember','1');
   else localStorage.removeItem('demoRemember');
  }catch{}
  try {sessionStorage.setItem('rosterPreview',registering?'new':'existing');} catch {}
  location.assign('/game');
  return;
 }
 const name=nick.value.trim().normalize('NFC');
 if(!/^[\p{L}\p{N}_-][\p{L}\p{N}\p{M}_-]{0,15}$/u.test(name)){
  statusLine.textContent=copy.badName;
  return;
 }
 if(registering && password.value!==repeat.value){
  statusLine.textContent=copy.mismatch;
  return;
 }
 const data=await request(registering?'register':'login',{name,password:password.value,remember:$('remember').checked,landing:true});
 if(data?.active){
  password.value=repeat.value='';
  profile(true);
  location.assign('/game');
 }
});
if(preview){
 // Visual rehearsal only. This flag never identifies or authenticates a player.
 const demo=()=>{
  try{profile(localStorage.getItem('demoRemember')==='1');}catch{}
 };
 demo();
 addEventListener('pageshow',demo);
 $('switch').onclick=()=>{
  try{localStorage.removeItem('demoRemember');sessionStorage.removeItem('rosterPreview');}catch{}
  entry.reset();profile(false);mode(false);
 };
}
/*ACCOUNT*/
