// Publish an offline field guide from the same tables as the simulation.
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/arena.js','utf8');
const {classes,contactDelay,range,size,damage,cooldownFor,awakened,chainWindow}=vm.runInNewContext(source+'\n;({classes,contactDelay,range,size,damage,cooldownFor,awakened,chainWindow})');
const names=['kiyamet','gece','bin-ok','goktasi'];
const bonus=['+32 hasar. En az bir isabette 0,7 saniye koruma kazanırsın.','+24 hasar. Hedefin canı %45 veya altındaysa bonus +78 olur.','Hedef uzaktayken daha güçlü. Mesafeye göre +19 ile +51 arasında hasar verir.','+24 hasar. Kaç kişiye vurursan vur, isabette bir kez 65 can yenilersin.'];
const moves=['Hedefe yaklaşır veya 7 m ileri atılırsın.','Hedefe sıçrar veya 7 m ileri atılırsın.','2,85 m alanda 1,6 sn sabitleme ve 3 × 15 zehir.','3,45 m alanda 1,1 sn donma ardından 1,5 sn yavaşlama.'];
const fmt=x=>x.toLocaleString('tr-TR');
const cards=classes.map(([name,,,,hue,skills],c)=>{
 const rows=skills.map((skill,k)=>{
  const r=range({c},k),area=size({c},k);
  const note=k===5?'115 can yeniler. 1,65 sn boyunca %70 korur.':k===3?moves[c]:
   (area?(c<2?'Kendi çevrende':'Hedefte')+' · '+fmt(area)+' m yarıçap':'Tek hedef')+
   (k===2?' · 0,65 sn boyunca %48 yavaşlatır. Hedef başına 10 sn ara.':'');
  return '<tr><td>'+(k+1)+'</td><td>'+skill+'<small>'+note+'</small></td><td>'+(damage[c][k]||'—')+'</td><td>'+(k===5||area&&c<2?'—':r+' m')+'</td><td>'+(k===5?'Anlık':fmt(contactDelay(c,k))+' sn')+'</td><td>'+fmt(cooldownFor(c,k))+' sn</td></tr>'
 }).join('');
 return '<article style="--accent:'+hue+'"><a href="'+names[c]+'.png"><img alt="'+name+' · '+skills[6]+'" src="'+names[c]+'.png"></a><section><small>'+name+'　/　'+skills[6]+'</small><h2>'+awakened[c]+'</h2><p>'+bonus[c]+'</p><table><thead><tr><th>Tuş</th><th>Yetenek</th><th>Hasar</th><th>Menzil</th><th>Temas</th><th>Bekleme</th></tr></thead><tbody>'+rows+'</tbody></table></section></article>'
}).join('');
fs.writeFileSync(__dirname+'/renders/v13/index.html',`<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Dagger Online · V13 · Vuruş Sanatı</title><style>
body{background:radial-gradient(ellipse at 25% 0,#1b3443,transparent 46%),#090e14;margin:40px auto;width:min(94%,1360px);font:16px/1.55 system-ui;color:#d2d6de}
header{display:flex;align-items:center;justify-content:space-between;gap:18px}a{color:#ffe1a9;text-decoration:none}header a{white-space:nowrap;border:1px solid #a88b54;padding:9px 16px}
h1,h2{font:normal clamp(26px,4vw,49px) Georgia;color:#fff2d6;margin:6px 0}h2{font-size:30px}
small{letter-spacing:.13em;color:var(--accent,#eac985);text-transform:uppercase}
p{max-width:890px}main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px;margin-top:28px}
article{background:#0e151e;border:1px solid #88714580}img{width:100%;display:block}section{padding:22px;overflow:auto}
table{border-collapse:collapse;font-size:13px;width:100%}td,th{text-align:right;border-top:1px solid #ffffff21;padding:9px 4px;white-space:nowrap}
th{color:#e7c690;font-weight:500}td:first-child{color:var(--accent)}td:nth-child(2),th:nth-child(2){text-align:left;white-space:normal;padding-left:14px}td small{display:block;letter-spacing:0;font-size:11px;color:#a5acbc;text-transform:none}
@media(max-width:1060px){main{grid-template-columns:minmax(0,1fr)}section{padding:14px}}
</style>
<header><div><small>Dagger Online　/　V13</small><h1>Vuruş Sanatı</h1></div><a href="../../KnightArena.html">Oyunu aç ↗</a></header>
<p>1, 2 ve 3 arasından iki farklı yetenekle ${fmt(chainWindow)} saniye içinde isabet ettir. Sonra ${fmt(chainWindow)} saniyen var. Altın çerçeveli 5 veya 7 ile zinciri bitir. Aynı tuşu tekrarlamak süreyi uzatmaz. Bitiriş ıskalarsa zincir harcanır.</p>
<p>Her kareyi sınıf seçiminde <b>Kuzey Işıkları → 7 → Zincirli → Vuruş anı</b> ile görebilirsin. Görseli büyütmek için üzerine tıkla.</p>
<main>${cards}</main><p>Tabloda oyuncuların temel değerleri var. Kritik vuruş, zincir bonusu ve kalkan sonucu değiştirir. Alanlar saldırı başladığında sabitlenir. Temas süresi saldırı komutundan isabet kontrolüne kadar geçen süredir. Kalkan yeni kapan ve donma etkilerini önler. Kontrol sonrası 10 sn direnç kazanılır. Hareket becerilerinde konum hemen değişir, yakın dövüş hasarı temas anında hesaplanır.</p></html>`)

