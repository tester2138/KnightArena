async function accountRequest(body){
 const r=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(25000)});
 const data=await r.json();
 if(!r.ok)throw Object.assign(Error((data.error&&kaText(data.error))||'Yeniden dene.'),{status:r.status});
 return data
}
async function joinCharacter(data,request){
 for(let attempt=0;;attempt++){
  if(!data.ticket)throw Error('Session expired');
  chooseClass(data.c);$('nick').value=data.name;loadBook();
  try{await enterWorld(window.arenaSocket,data.ticket,{mode:'city'});return}
  catch(e){
   const transient=[1001,1005,1006,1011,1012,4001].includes(e.code);
   if(e.code===4002?attempt>=2:!transient||attempt>0)throw e;
   await new Promise(done=>setTimeout(done,750*(attempt+1)));
   data=await accountRequest({action:'resume',...request})
  }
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
 const [cancel,submit]=d.querySelectorAll('button');username.value=loginName;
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
   const response=await accountRequest({action:'password',name:loginName,password:old.value,next:next.value});
   if(!response.changed)throw Error();
   d.close();location.reload()
  }catch{
   note.textContent=t('Değişiklik doğrulanamadı. Şifreni ve bağlantını kontrol et.','Change not confirmed. Check your password and connection.','تعذر تأكيد التغيير. تحقق من كلمة المرور والاتصال.');
   cancel.disabled=submit.disabled=false
  }
 };
 document.body.append(d);d.showModal();old.focus()
}
