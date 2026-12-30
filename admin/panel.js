'use strict';
const $=id=>document.getElementById(id);
const fmt=n=>n.toLocaleString('tr-TR');
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const names=['Savaşçı','Suikastçı','Okçu','Büyücü'];
const ranges=[['0 KP',0],['1 – 199',1],['200 – 999',200],['1.000 – 9.999',1000],['10.000 +',10000]];
const group=n=>ranges.findLastIndex(([,min])=>n>=min);
const sum=(items,key)=>items.reduce((total,r)=>total+r[key],0);
const normalize=s=>s.toLowerCase().replace(/i\u0307|ı/g,'i');
const size=10;
let all=[],shown=[],filtered=[],page=0,bucket=-1,epoch=0,timer;
const fail=code=>({429:'Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar dene.',401:'Kullanıcı adı veya şifre hatalı.',403:'Bu adresten erişim kapalı.'})[code]||'Bağlantı kurulamadı. Tekrar dene.';
async function api(action,payload={}){
 const response=await fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({action,...payload}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(45000)});
 if(!response.ok)throw response.status;
 return response.json();
}
function lock(message=''){
 epoch++;Analytics.reset();
 clearTimeout(timer);
 $('detail').close();
 $('dashboard').hidden=true;
 $('body').replaceChildren();
 for(const key of ['summary','rows','buckets','classes','page','count','testCount','status','stamp'])$(key).replaceChildren();
 all=[];shown=[];filtered=[];bucket=-1;page=0;
 $('query').value='';$('tests').checked=false;$('sort').value='wallet';$('clear').hidden=true;
 $('login').reset();$('error').textContent=message;$('gate').hidden=false;
}
function expiry(r){
 clearTimeout(timer);
 timer=setTimeout(()=>lock('Oturum süresi doldu. Tekrar giriş yap.'),Math.max(0,r.until-r.at));
}
$('login').onsubmit=async e=>{
 e.preventDefault();
 const submit=e.target.querySelector('button');
 submit.disabled=true;$('error').textContent='Giriş kontrol ediliyor…';
 try{
  await api('login',{name:$('user').value,password:$('pass').value});
  $('pass').value='';$('error').textContent='';await Analytics.update();
 }catch(code){$('pass').value='';$('error').textContent=fail(code)}
 finally{submit.disabled=false}
};
$('logout').onclick=async()=>{
 lock('Çıkış yapılıyor…');
 const id=epoch;
 try{await api('logout');if(id===epoch)$('error').textContent=''}
 catch(code){if(id===epoch)$('error').textContent=code===401?'':'Çıkış doğrulanamadı. Tarayıcı çerezlerini temizle.'}
};
async function refresh(initial=false,name=null){
 const id=++epoch;
 $('reload').disabled=true;
 $('status').textContent='Hesaplar okunuyor…';
 const rows=[],seen=new Set();
 let cursor=null,at;
 try{
  do{
   const data=name?await api('lookup',{name}):await api('page',{cursor});
   if(id!==epoch)return;
   if(data.preview!==!!$('demo')||seen.has(data.cursor))throw 503;
   if(at&&Math.floor(at/86400000)!==Math.floor(data.at/86400000))throw 503;
   seen.add(data.cursor);
   expiry(data);
   $('gate').hidden=true;$('dashboard').hidden=false;
   at=data.at;
   rows.push(...data.rows);
   cursor=data.cursor;
   if(cursor)$('status').textContent=fmt(rows.length)+' hesap okundu…';
  }while(cursor);
  const unique=new Set();
  for(const row of rows){
   if(unique.has(normalize(row.name)))throw 503;
   unique.add(normalize(row.name));
   for(const k of ['wallet','play','spent','kills','assists','week','today'])row[k]=sum(row.chars,k);
  }
  all=rows;$('query').value='';bucket=-1;$('tests').checked=!!name;
  $('book').hidden=!rows.length;if(!rows.length)$('extra').replaceChildren();
  $('stamp').textContent='Son okuma '+new Date(at).toLocaleTimeString('tr-TR');
  $('status').textContent=!rows.length?'Hesap bulunamadı.':name?'Aranan hesap gösteriliyor.':'Tüm hesaplar yüklendi.';
  if(rows.length)render();
 }catch(code){
  if(id!==epoch)return;
  if(code===401)return lock(initial?'':'Oturum süresi doldu. Tekrar giriş yap.');
  if($('dashboard').hidden)return lock(fail(code));
  $('status').textContent=fail(code)+(all.length?' Önceki değerler gösteriliyor.':'');
 }finally{if(id===epoch)$('reload').disabled=false}
}
function metric(icon,title,value,caption){
 return '<article><div><svg class="icon"><use href="#'+icon+'"/></svg>'+title+'</div><strong>'+fmt(value)+'</strong><small>'+caption+'</small></article>';
}
function render(){
 shown=all.filter(a=>$('tests').checked||!a.test);
 Analytics.audit(shown);
 const chars=shown.flatMap(a=>a.chars),wallet=sum(shown,'wallet');
 $('testCount').textContent='('+fmt(all.length-all.filter(a=>!a.test).length)+')';
 $('summary').innerHTML=[
  metric('people','Kayıtlı hesap',shown.length,fmt(shown.filter(a=>a.chars.length).length)+' hesapta karakter var'),
  metric('shield','Karakter',chars.length,fmt(sum(chars,'kills'))+' öldürme · '+fmt(sum(chars,'assists'))+' asist'),
  metric('coin','Toplam KP bakiyesi',wallet,'Hesap başına '+fmt(shown.length?Math.round(wallet/shown.length):0)+' KP'),
  metric('chart','Oyunda kazanılan KP',sum(shown,'play'),fmt(sum(shown,'spent'))+' KP harcandı')
 ].join('');
 const counts=ranges.map((_,i)=>shown.filter(r=>group(r.wallet)===i).length);
 $('buckets').innerHTML=ranges.map(([label],i)=>'<button data-bucket="'+i+'" aria-pressed="'+(bucket===i)+'"><span>'+label+'</span><svg width="100%" height="8" aria-hidden="true"><rect width="'+100*counts[i]/Math.max(1,...counts)+'%" height="8" rx="4"/></svg><b>'+fmt(counts[i])+'</b></button>').join('');
 let start=0;
 const split=names.map((_,i)=>chars.filter(c=>c.c===i).length);
 const arcs=split.map((n,i)=>{
  const pct=n*100/(chars.length||1);
  const line='<circle class="c'+i+'" cx="60" cy="60" r="52" pathLength="100" stroke-dasharray="'+pct+' '+(100-pct)+'" stroke-dashoffset="-'+start+'"/>';
  start+=pct;return n?line:'';
 }).join('');
 $('classes').innerHTML='<div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/>'+arcs+'</svg><b>'+fmt(chars.length)+'</b></div><div>'+names.map((name,i)=>'<p class="c'+i+'"><i></i>'+name+'<b>'+fmt(split[i])+'</b></p>').join('')+'</div>';
 filter();
}
function filter(){
 page=0;
 const k=$('sort').value,q=normalize($('query').value.trim());
 filtered=shown.filter(a=>(bucket<0||group(a.wallet)===bucket)&&normalize(a.name).includes(q));
 filtered.sort((a,b)=>(k==='name'?0:k==='low'?a.wallet-b.wallet:b[k]-a[k])||a.name.localeCompare(b.name,'tr'));
 $('clear').hidden=bucket<0;
 $('clear').textContent=bucket<0?'':ranges[bucket][0]+' ×';
 $('count').textContent=fmt(filtered.length);
 table();
}
function table(){
 const start=page*size;
 $('rows').innerHTML=filtered.slice(start,start+size).map((a,i)=>
  '<button class="row" data-index="'+(i+start)+'"><b dir="auto">'+esc(a.name)+(a.test?' <small>Test</small>':'')+'</b><span>'+a.chars.length+' / 3</span><span>'+fmt(a.kills)+' / '+fmt(a.assists)+'</span><span>'+fmt(a.play)+'</span><span>'+fmt(a.spent)+'</span><b>'+fmt(a.wallet)+' KP</b><span>›</span></button>'
 ).join('')||'<p class="empty">Bu seçimde hesap bulunamadı.</p>';
 $('prev').disabled=!page;$('next').disabled=start+size>=filtered.length;
 $('pager').hidden=filtered.length<=size;
 $('page').textContent=(page+1)+' / '+Math.ceil(filtered.length/size);
}
function openAccount(a){
 const stats=[['wallet','Bakiye'],['play','Oyunda kazanılan'],['spent','Harcanan'],['paid','Satın alınan'],['gift','Hediye'],['legacy','Devreden'],['held','Bloke'],['today','Bugün kazanılan'],['week','Bu hafta kazanılan']];
 $('body').innerHTML='<div class="eyebrow">Hesap ayrıntıları</div><h2 id="title" dir="auto">'+esc(a.name)+'</h2><strong>'+fmt(a.wallet)+' KP</strong><small>Toplam bakiye</small>'+
 [1,2,3].map(slot=>{
  const c=a.chars.find(x=>x.slot===slot);
  if(!c)return '<p class="vacant">'+slot+'. yuva · Boş</p>';
  return '<article><h3 class="c'+c.c+'"><i></i>'+slot+'. '+names[c.c]+' · Sv. '+c.level+(c.review?' · İnceleme':'')+'</h3><dl>'+
   stats.map(([k,t])=>'<div><dt>'+t+'</dt><dd>'+fmt(c[k])+' KP</dd></div>').join('')+
   '</dl><small>'+fmt(c.kills)+' öldürme · '+fmt(c.assists)+' asist · '+fmt(c.hunts)+' av · '+fmt(c.items)+' eşya</small></article>';
 }).join('')+'<small>Gün ve hafta hesaplamaları UTC saatine göre yapılır.</small>';
 $('detail').showModal();$('detail').scrollTop=0;
}
$('close').onclick=()=>$('detail').close();
$('rows').onclick=e=>{const b=e.target.closest('button');if(b)openAccount(filtered[b.dataset.index])};
$('buckets').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 const i=Number(b.dataset.bucket);
 bucket=bucket===i?-1:i;render();$('accounts').scrollIntoView({block:'nearest'});
};
$('clear').onclick=()=>{bucket=-1;render()};
$('prev').onclick=()=>{page--;table()};
$('next').onclick=()=>{page++;table()};
$('query').oninput=filter;$('sort').onchange=filter;$('tests').onchange=render;
Analytics.init();
addEventListener('pagehide',()=>lock());
addEventListener('pageshow',e=>{if(e.persisted)Analytics.update(true,true)});
if(location.hostname==='daggeronline.com')location.replace('https://admin.daggeronline.com/');
else Analytics.update(true,true);
