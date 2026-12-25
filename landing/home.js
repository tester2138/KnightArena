'use strict';
const preview = /*PREVIEW*/false;
const $ = id => document.getElementById(id);
let lang = navigator.language.toLowerCase().startsWith('tr') ? 'tr' : 'en';
try {
 const saved = localStorage.getItem('ka.locale');
 if (saved) lang = saved === 'tr' ? 'tr' : 'en';
} catch {}
const tr = lang === 'tr';
const copy = tr ? {
 login:'Giriş yap',register:'Kayıt ol',choose:'Karakter sınıfı · Seçimin kalıcıdır',welcome:'Tekrar hoş geldin',
 continue:'Devam et',switch:'Başka hesap kullan',tour:'Hesapsız şehri gez',discover:'Oyunu keşfet',
 play:'Oyuna gir',create:'Karakter oluştur',nick:'Oyuncu adı',secret:'Şifre',again:'Şifreni tekrar yaz',
 show:'Şifreyi göster',watch:'Sadece videoyu izle',close:'Giriş kutusunu göster',pause:'Duraklat',start:'Oynat',scene:'Sahne',
 badName:'Adın 1–16 karakter olabilir. Harf, rakam, tire ve alt çizgi kullan.',mismatch:'Şifreler aynı olmalı.',
 error:'Bağlantı kurulamadı. Lütfen tekrar dene.',busy:'Bağlanıyor…',
 classes:['Savaşçı','Suikastçı','Okçu','Büyücü'],test:'Test sürümü · Hesap kaydedilmez.'
} : {
 login:'Log in',register:'Register',choose:'Choose your class · This choice is permanent',welcome:'Welcome back',
 continue:'Continue',switch:'Use another account',tour:'Explore the city as a guest',discover:'Discover the game',
 play:'Enter game',create:'Create character',nick:'Nickname',secret:'Password',again:'Confirm password',
 show:'Show password',watch:'Watch gameplay only',close:'Show sign-in panel',pause:'Pause',start:'Play',scene:'Scene',
 badName:'Use 1–16 letters, numbers, hyphens or underscores.',mismatch:'Your passwords must match.',
 error:'Could not connect. Please try again.',busy:'Connecting…',
 classes:['Warrior','Assassin','Archer','Mage'],test:'Preview · No account will be saved.'
};
document.documentElement.lang = lang;
$('lang').value = lang;
$('lang').onchange = e => {
 try { localStorage.setItem('ka.locale', e.target.value); } catch { return; }
 location.reload();
};
for (const el of document.querySelectorAll('[data-copy]')) el.textContent = copy[el.dataset.copy];
const stories = [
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
 ['rewards','rewards',
  ['Play-to-Earn · P2E','Make every hit count.','Earn 3 Kill Points for a PvP kill and 1 KP for an assist. Bosses carry their own bounties. Spend your KP on gear in the city.'],
  ['Play-to-Earn · P2E','Her vuruşun bir değeri var.','PvP’de son vuruş sana 3 Kill Point, asist ise 1 KP kazandırır. Her bossun ayrı bir ödülü var. Biriktirdiğin KP ile şehirde ekipman al.']],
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
const hero = $('cinema').querySelector('video');
const scenes = ['flame','bridge','ice','duel','eclipse'];
let current = 0;
hero.dataset.src=media(scenes[0])+'.mp4';
const reel = controls(hero,$('pauseHero'));
function cut(i) {
 current = i;
 const src = media(scenes[i]);
 hero.poster=reel.enabled?'':src+'.jpg';
 hero.src=src+'.mp4';
 for(const [j,btn] of Array.from($('chapters').children).entries())btn.setAttribute('aria-current',j===i);
 reel.sync();
}
scenes.forEach((name,i)=>{
 const btn=document.createElement('button');
 btn.setAttribute('aria-label',copy.scene+' '+(i+1));
 btn.setAttribute('aria-current',i===0);
 btn.onclick=()=>cut(i);
 $('chapters').append(btn);
});
hero.onplaying=()=>{ $('cinema').classList.add('playing'); };
hero.onerror=()=>{hero.poster=media(scenes[current])+'.jpg';};
hero.onended=()=>cut((current+1)%scenes.length);
$('watch').setAttribute('aria-label',copy.watch);
$('watch').onclick=()=>{
 const watching=$('home').classList.toggle('watching');
 $('watch').innerHTML=icon(watching?'close':'expand');
 $('watch').setAttribute('aria-label',watching?copy.close:copy.watch);
};
document.addEventListener('keydown',e=>{
 if (e.key==='Escape' && $('home').classList.contains('watching')) $('watch').click();
});
for (const [id,name,en,turkish] of stories) {
 const [tag,title,body]=tr?turkish:en;
 const section=document.createElement('section');
 section.className='story';
 section.id=id;
 section.innerHTML='<article><div class="kicker">'+tag+'</div><h2>'+title+'</h2><p>'+body+'</p></article>'+
 '<figure><video muted playsinline loop preload="none" poster="'+media(name)+'.jpg" data-src="'+media(name)+'.mp4" aria-label="'+tag+'"></video><div class="edges" aria-hidden="true">'+corners+'</div><button class="round"></button></figure>';
 $('features').append(section);
 controls(section.querySelector('video'),section.querySelector('button'));
}

const entry=$('entry');
const statusLine=$('status');
const nick=$('nick'),password=$('secret'),repeat=$('again');
const role=$('role');
let registering=false,busy=false;
for (const input of [nick,password,repeat]) {
 input.placeholder=copy[input.id];
 input.setAttribute('aria-label',input.placeholder);
}
copy.classes.forEach((name,i)=>role.add(new Option(name,i)));
$('show').setAttribute('aria-label',copy.show);
$('show').onclick=()=>{
 const show=password.type==='password';
 password.type=show?'text':'password';
 $('show').setAttribute('aria-pressed',show);
};
function mode(create) {
 if(busy)return;
 registering=create;
 $('home').classList.toggle('registering',create);
 $('login').setAttribute('aria-pressed',!create);
 $('register').setAttribute('aria-pressed',create);
 $('repeat').hidden=$('choice').hidden=!create;
 repeat.required=create;
 repeat.value='';
 password.type='password';
 $('show').setAttribute('aria-pressed',false);
 password.autocomplete=create?'new-password':'current-password';
 $('submit').textContent=create?copy.create:copy.play;
 statusLine.textContent=preview?copy.test:'';
 if(preview) {
  // Only a visual rehearsal. Never accept credentials on a preview host.
  for (const field of [nick,password,repeat]) field.readOnly=true;
  nick.value='Voyager';
  password.value=repeat.value='preview';
 }
}
$('login').onclick=()=>mode(false);
$('register').onclick=()=>mode(true);
mode(false);
function profile(user){
 entry.hidden=!!user;
 $('return').hidden=!user;
 $('player').textContent=user?.name||'';
 $('className').textContent=copy.classes[user?.c]||'';
}
$('continue').onclick=()=>location.assign('/game');
entry.addEventListener('submit',async event=>{
 event.preventDefault();
 if(busy)return;
 if(preview){
  try {sessionStorage.setItem('demoClass',registering?role.value:'2');} catch {}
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
 const data=await request(registering?'register':'login',{name,password:password.value,c:Number(role.value)});
 if(data?.ticket){
  password.value=repeat.value='';
  profile(data);
  location.assign('/game');
 }
});
/*ACCOUNT*/
