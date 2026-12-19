function accountMenu(){
 const menu=$('menu'),main=menu.querySelector('main'),start=$('start'),nick=$('nick');
 menu.classList.add('accountMenu');
 nick.value='';
 const form=document.createElement('form');
 form.id='gate';
 form.innerHTML=`<nav><button type="button" id="loginTab">Giriş yap</button><button type="button" id="joinTab">Hesap aç</button></nav>
 <label>Nick<input id="handle" required maxlength="16" autocapitalize="off" spellcheck="false" dir="auto" autocomplete="username" placeholder="Savaşçı adın"></label>
 <label>Şifre<input id="pass" required type="password" autocomplete="current-password" placeholder="Şifren"></label>
 <label hidden id="repeatLabel">Şifre tekrar<input id="repeatPass" type="password" autocomplete="new-password" placeholder="Şifreni tekrar yaz"></label>
 <p id="gateHelp"></p>
 <button id="gateSubmit" type="submit"></button></form>`;
 kaMarkup(form);main.querySelector('.brand').after(form);
 start.after(Object.assign(document.createElement('button'),{id:'backGate',textContent:'← Hesap bilgilerine dön'}));
 $('mode').setAttribute('role','status');
 let registering=false,picking=false,busy=false;
 function mode(create){
  registering=create;picking=false;form.hidden=false;
  menu.classList.remove('picking');
  $('pass').type='password';$('pass').autocomplete=create?'new-password':'current-password';
  $('repeatLabel').hidden=!create;$('repeatPass').required=create;
  $('loginTab').setAttribute('aria-pressed',!create);$('joinTab').setAttribute('aria-pressed',create);
  $('gateSubmit').textContent=create?'KARAKTERİNİ SEÇ':'ARENAYA GİR';
  $('gateHelp').textContent=create?'Her hesabın tek bir karakteri var. Sonraki adımda sınıfını seçeceksin.':'Kayıtlı karakterinle doğrudan savaşa katıl.';
  $('mode').textContent=''
 }
 $('loginTab').onclick=()=>mode(false);$('joinTab').onclick=()=>mode(true);
 $('backGate').onclick=()=>{if(!busy)mode(true)};
 form.onsubmit=e=>{
  e.preventDefault();if(busy)return;
  const name=$('handle').value.trim().normalize('NFC');
  if(!/^[\p{L}\p{N}_-][\p{L}\p{N}\p{M}_-]{0,15}$/u.test(name))return $('mode').textContent='Nick için harf, rakam, tire veya alt çizgi kullan.';
  if(registering&&$('pass').value!==$('repeatPass').value)return $('mode').textContent='Şifreler eşleşmiyor.';
  nick.value=name;
  if(!registering){start.click();return}
  picking=true;form.hidden=true;menu.classList.add('picking');
  main.querySelector('.rule').textContent=name+' · Sınıfını seç';
  start.textContent='KARAKTERİ OLUŞTUR';
  $('mode').textContent='Bu seçim kalıcıdır. Her hesapta tek karakter açılır.'
 };
 mode(false);
 return async()=>{
  if(busy||registering!==picking||!nick.value||!$('pass').value)throw Error('Hesap bilgilerini tamamla.');
  busy=true;main.inert=true;
  try{
   $('mode').textContent='Hesap kontrol ediliyor…';
   const r=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:nick.value,password:$('pass').value,action:registering?'register':'login',c:selected}),signal:AbortSignal.timeout(25000)});
   const data=await r.json();
   if(!r.ok){if(registering)mode(true);throw Error((data.error&&kaText(data.error))||'Yeniden dene.')}
   mode(false);chooseClass(data.c);nick.value=data.name;loadBook();
   const issued=Date.now(),choice=await chooseBattle(data.name);
   if(Date.now()-issued>90000){
    const fresh=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'login',name:data.name,password:$('pass').value}),signal:AbortSignal.timeout(25000)});
    if(!fresh.ok)throw Error('Giriş süren doldu. Tekrar giriş yap.');
    data.ticket=(await fresh.json()).ticket
   }
   $('mode').textContent='Arenaya bağlanılıyor… İlk bağlantı bir dakika sürebilir.';
   await enterWorld(window.arenaSocket,data.ticket,choice);
   $('pass').value=$('repeatPass').value='';
  }finally{main.inert=false;busy=false}
 }
}
