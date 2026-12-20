async function accountRequest(body){
 const r=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(25000)});
 const data=await r.json();
 if(!r.ok)throw Error((data.error&&kaText(data.error))||'Yeniden dene.');
 return data
}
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
 const tour=document.createElement('button');
 tour.type='button';tour.id='tour';tour.textContent='◇　'+tourName;form.append(tour);
 tour.onclick=()=>{if(!busy&&!start.disabled)startTour()};
 $('mode').setAttribute('role','status');
 let registering=false,picking=false,busy=false;
 function mode(create){
  registering=create;picking=false;form.hidden=false;
  menu.classList.remove('picking');
  $('pass').type='password';$('pass').autocomplete=create?'new-password':'current-password';
  $('repeatLabel').hidden=!create;$('repeatPass').required=create;
  $('loginTab').setAttribute('aria-pressed',!create);$('joinTab').setAttribute('aria-pressed',create);
  $('gateSubmit').textContent=create?'KARAKTERİNİ SEÇ':townCopy[1];
  $('gateHelp').textContent=create?'Her hesabın tek bir karakteri var. Sonraki adımda sınıfını seçeceksin.':townCopy[2];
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
 return async(resume=false)=>{
  if(busy||!resume&&(registering!==picking||!nick.value||!$('pass').value))throw Error('Hesap bilgilerini tamamla.');
  busy=true;main.inert=true;form.hidden=resume||picking;
  try{
   $('mode').textContent='Hesap kontrol ediliyor…';
   let data;
   try{
    data=await accountRequest(resume?{action:'resume'}:{name:nick.value,password:$('pass').value,action:registering?'register':'login',c:selected})
   }catch(e){if(registering)mode(true);throw e}
   if(!data.ticket){$('mode').textContent='';return false}
   mode(false);chooseClass(data.c);nick.value=data.name;loadBook();
   const choice={mode:'city'};
   $('mode').textContent=townCopy[8];
   for(let attempt=0;;attempt++){
    try{await enterWorld(window.arenaSocket,data.ticket,choice);break}
    catch(e){
     // Retry one transient connection failure with a fresh ticket.
     // Do not repeat registration, retry a full room or replay a purchase.
     const transient=[1001,1005,1006,1011,1012,4001].includes(e.code);
     if(e.code===4002?attempt>=2:!transient||attempt>0)throw e;
     await new Promise(done=>setTimeout(done,750*(attempt+1)));
     data=await accountRequest({action:'resume'});
     if(!data.ticket)throw e
    }
   }
   $('pass').value=$('repeatPass').value='';return true;
  }finally{form.hidden=picking;main.inert=false;busy=false}
 }
}
function changeGamePassword(){
 if(!online||!inTown()||touring)return;
 const t=kpText,d=document.createElement('dialog');d.id='passwordChange';
 const title=t('Şifreyi değiştir','Change password','تغيير كلمة المرور');
 d.innerHTML='<form><h2>'+title+'</h2><p>'+t('En az 12 karakter kullan. Değiştirince yeniden giriş yapman gerekir.','Use at least 12 characters. You will need to sign in again.','استخدم 12 حرفًا على الأقل ثم سجّل الدخول مجدداً.')+'</p>'+
  '<input readonly hidden name="username" autocomplete="username">'+
  [t('Mevcut şifre','Current password','كلمة المرور الحالية'),t('Yeni şifre','New password','كلمة المرور الجديدة'),t('Yeni şifre tekrar','Confirm password','تأكيد كلمة المرور')].map((v,i)=>'<label>'+v+'<input type="password" required maxlength="1024" minlength="'+(i?12:1)+'" autocomplete="'+(i?'new':'current')+'-password"></label>').join('')+
  '<p role="status"></p><button type="button">'+t('Vazgeç','Cancel','إلغاء')+'</button><button type="submit">'+title+'</button></form>';
 const [username,old,next,repeat]=d.querySelectorAll('input'),note=d.querySelector('[role=status]');
 const [cancel,submit]=d.querySelectorAll('button');username.value=me.name;
 cancel.onclick=()=>d.close();d.onclose=()=>{d.querySelector('form').reset();d.remove()};
 d.oncancel=e=>{if(submit.disabled)e.preventDefault()};
 d.onkeydown=d.onkeyup=e=>e.stopPropagation();
 d.onsubmit=async e=>{
  e.preventDefault();if(submit.disabled)return;
  if(next.value!==repeat.value||next.value===old.value||next.value.trim().length<12){
   note.textContent=t('Farklı bir şifre seç ve iki alana aynı şifreyi yaz.','Choose a different password and enter it twice.','اختر كلمة مرور مختلفة وأدخلها مرتين.');return
  }
  cancel.disabled=submit.disabled=true;note.textContent='…';
  try{
   const response=await accountRequest({action:'password',name:me.name,password:old.value,next:next.value});
   if(!response.changed)throw Error();
   d.close();location.reload()
  }catch{
   note.textContent=t('Değişiklik doğrulanamadı. Şifreni ve bağlantını kontrol et.','Change not confirmed. Check your password and connection.','تعذر تأكيد التغيير. تحقق من كلمة المرور والاتصال.');
   cancel.disabled=submit.disabled=false
  }
 };
 document.body.append(d);d.showModal();old.focus()
}
