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
const stories = /*STORIES*/[];
const icon = id => '<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const corners = icon('corner').repeat(4);
$('panel').querySelector('.edges').innerHTML = corners;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const movies = [];
const mobile = matchMedia('(max-width: 960px)');
const limited = () => !!navigator.connection?.saveData || /^(slow-)?2g$/.test(navigator.connection?.effectiveType);
const posterFor = name => media(name)+(mobile.matches?'-960.webp':'.jpg');
function controls(video,button) {
 const state = {video,visible:false,enabled:!reduced && !limited()};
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
  if(item.isIntersecting && !video.poster) video.poster=posterFor(video.dataset.still);
  state.visible=item.isIntersecting && item.intersectionRatio>=.15;
  state.sync();
 },{threshold:[0,.15]});
 observer.observe(video);
 return state;
}
document.addEventListener('visibilitychange',()=>movies.forEach(m=>m.sync()));
const media = name => '/landing/media/'+name;
const cinema = $('cinema');
const scenes = ['flame','bridge','ice','duel','eclipse'];
const front = cinema.querySelector('video');
front.poster=posterFor(scenes[0]);
const spare = front.cloneNode(false);
spare.removeAttribute('poster');
spare.classList.add('standby');
cinema.append(spare);
let active = front, next = spare, current = 0, pending = null;
let inView = false, autoplay = !reduced && !limited();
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
  if (video.error)video.poster=posterFor(scenes[Number(video.dataset.clip)]);
  autoplay=false;
  syncReel();
 });
}
function queueNext() {
 if(!playing()||pending!==null||limited())return;
 // Keep the second download away from first paint. The last frame stays until decoding finishes.
 if(!Number.isFinite(active.duration) || active.duration-active.currentTime>(mobile.matches?1.3:2))return;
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
 video.ontimeupdate=()=>{if(video===active && !video.paused)queueNext();};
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
 '<figure><video muted playsinline loop preload="none" data-still="'+name+'" data-src="'+media(name)+'.mp4" aria-label="'+tag+'"></video><div class="edges" aria-hidden="true">'+corners+'</div><button class="round"></button></figure>';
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
