// Death messages are public. Only a matching durable private receipt removes the pending mark.
const reports=[],receipts=new Set(),knownDeaths=new Set(),salutes=[];
let saluteTimer,accountHistory=false;
function clearReports(){
 for(const id of ['salute','feed'])if($(id))$(id).replaceChildren();
 if(!$('salute')){
  $('hud').insertAdjacentHTML('beforeend','<div id="salute" aria-live="polite"></div>');
  $('nav').insertAdjacentHTML('beforeend','<button id="chronicleBtn">⚔ '+kpText('Geçmiş','History','السجل')+'</button>');
  document.body.insertAdjacentHTML('beforeend','<dialog id="chronicle"><button>×</button><h2>'+kpText('Savaş kaydı','Battle history','سجل القتال')+'</h2><section></section><div></div></dialog>');
  $('chronicleBtn').onclick=()=>{keys={};queue=[];if(phone)releasePad();notifyInput?.();accountHistory=inTown();drawHistory();$('chronicle').showModal()};
  $('chronicle').querySelector('button').onclick=()=>$('chronicle').close()
 }
 $('chronicle').close();knownDeaths.clear();receipts.clear();reports.length=salutes.length=0;
 clearTimeout(saluteTimer);saluteTimer=0;activeSalute=null;burstCount=0;lastFinish=-Infinity;
 lastMarkup.delete($('feed'))
}
function awardReceipts(rows){
 for(const {killId} of rows)receipts.add(killId);
 if(typeof wallet!=='undefined'&&Array.isArray(wallet.recent)){
  for(const e of wallet.recent)receipts.add(e.killId)
 }
 while(receipts.size>128)receipts.delete(receipts.values().next().value);
 paidSalute();
 if($('chronicle')?.open)drawHistory()
}
// PvP streak is authoritative. Burst timing uses simulation timestamps, never network arrival.
let burstCount=0,lastFinish=-Infinity,activeSalute=null;
function commendation(e){
 if(e.hunt){
  const boss=!e.tower&&e.hunt>=12;
  return {count:0,burst:0,boss,title:boss?(e.from!=null&&e.from!==uid?'BOSS ASSIST':'BOSS SLAYER'):kpText('AV BAŞARILI','HUNT COMPLETE','صيد ناجح'),tier:boss?2:0}
 }
 const count=e.pvpStreak??e.streak??0;
 if(count>1&&e.step>=lastFinish&&e.step-lastFinish<=4000)burstCount++;
 else burstCount=1;
 lastFinish=count?e.step:-Infinity;
 const tier=count>=15?5:Math.floor(count/3);
 const title=['','KILLING SPREE','UNSTOPPABLE','DOMINATING','LEGENDARY','GODLIKE'][tier];
 const burst=['','','DOUBLE KILL','TRIPLE KILL','QUADRA KILL','PENTA KILL'][burstCount]||(burstCount>5?burstCount+'× MULTI KILL':'');
 const milestone=count>=3&&count<=15&&count%3===0;
 const headline=milestone?title:burst||(e.bounty?'KINGSLAYER':'');
 return {count,burst:burstCount,tier,milestone,personal:!headline,
  title:headline||kpText('SON VURUŞ','KILLING BLOW','الضربة القاضية'),
  combo:milestone?burst:''}
}
function reportDeath(e){
 if(knownDeaths.has(e.killId))return;
 knownDeaths.add(e.killId);
 if(knownDeaths.size>256)knownDeaths.delete(knownDeaths.values().next().value);
 reports.unshift({...e,at:performance.now(),clock:new Date().toLocaleTimeString(kaLocale,{hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit'})});if(reports.length>30)reports.pop();
 if(!e.lava&&(e.from===uid||(!e.tower&&e.hunt>=12&&shareOf(e)>0))){
  const medal=commendation(e),last=salutes.at(-1);
  // Show every name from an area attack. Never bury a milestone under the next hit.
  if(last&&!medal.boss&&!last.medal.boss&&last.step===e.step&&last.list.length<3&&!!last.list[0].hunt===!!e.hunt){
   last.list.push(e);
   if(last.medal.milestone&&last.medal.tier===medal.tier){
    medal.combo=medal.title;medal.title=last.medal.title;medal.milestone=true
   }
   last.medal=medal
  }else salutes.push({step:e.step,list:[e],medal});
  if(!saluteTimer)saluteTimer=setTimeout(playSalute,0);
  if(e.from===uid)huntVictory(e.to)
 }
 if($('chronicle')?.open)drawHistory()
}
const victorySigil='<svg viewBox="0 0 280 66" aria-hidden="true" fill="currentColor">'+
 '<path d="M2 20L111 28L126 43L60 35L83 33L31 27L54 26Z M278 20L169 28L154 43L220 35L197 33L249 27L226 26Z"/>'+
 '<path opacity=".64" d="M47 37L114 43L130 53L85 48L96 46Z M233 37L166 43L150 53L195 48L184 46Z"/>'+
 '<path d="M140 1L169 30L140 63L111 30Z" fill="#190f17" stroke="currentColor" stroke-width="2"/>'+
 '<path d="M140 6L163 30L140 56L117 30Z" fill="none" stroke="currentColor"/>'+
 '<path d="M140 10L145 21L142 36L151 33L149 38L142 40L142 46L140 50L138 46L138 40L131 38L129 33L138 36L135 21Z"/>'+
 '<path fill="#fff8da" d="M140 11L144 21L140 34Z M104 13L107 20L104 24L101 20Z M176 13L179 20L176 24L173 20Z"/></svg>';
// Ten heraldic silhouettes, indexed by the stable encounter id. Only local
// atlas data can select colours or paths. Server-provided names are escaped.
const wardenCrests=[
 'M0 15L-5 9L-6 1L-14 -4L-16 -16L-10 -7L-7 -16L-7 -4L0 0L7 -4L7 -16L10 -7L16 -16L14 -4L6 1L5 9Z',
 'M0 -14L6 -7L13 -12L8 -3L16 0L7 3L13 12L4 7L0 16L-4 7L-13 12L-7 3L-16 0L-8 -3L-13 -12L-6 -7Z',
 'M-15 -12H15V-1L10 -4H3V14H-3V-4H-10L-15 -1Z',
 'M-11 -10L-3 -5L-8 -1L-5 7L4 7L9 1L5 -8L1 -5L4 -16L14 -5L13 6L4 14L-8 11L-15 -1Z',
 'M0 -18L3 -6L13 -10L7 -1L15 5L5 5L0 18L-5 5L-15 5L-7 -1L-13 -10L-3 -6Z',
 'M0 16L-7 7L-16 1L-8 2L-18 -11L-3 -2L0 -14L3 -2L18 -11L8 2L16 1L7 7Z',
 'M0 -16L6 -10L0 -4L-6 -10ZM-2 -2L-14 -8L-12 7L-2 15ZM2 -2L14 -8L12 7L2 15Z',
 'M0 16L-14 1L-12 -10L-6 -5L-10 0L-3 6L-4 -9L0 -16L4 -9L3 6L10 0L6 -5L12 -10L14 1Z',
 'M0 16L-5 6L-16 10L-12 -4L-3 -13L-8 1L0 -5L8 1L3 -13L12 -4L16 10L5 6Z',
 'M5 -15A16 16 0 1 0 15 4A14 14 0 1 1 5 -15ZM6 -11L8 -5L14 -3L8 -1L6 6L4 -1L-2 -3L4 -5Z'
];
function wardenSeal(b){
 const crest=wardenCrests[(b?.id||1)-1];
 const wing='<path d="M29 2L64 -4L130 -11L82 -1L99 0L40 7L49 9L31 11Z M35 14L76 9L45 16Z M57 -8L63 -12L69 -10L63 -7Z"/>';
 return '<svg viewBox="-135 -34 270 69" fill="currentColor" aria-hidden="true">'+wing+'<g transform="scale(-1 1)">'+wing+'</g>'+
  '<path d="M0 -32L32 0L0 32L-32 0Z" stroke="currentColor" fill="#100c18"/><circle r="23" stroke="currentColor" fill="none"/>'+
  '<circle r="26" stroke="currentColor" stroke-dasharray="1 4.1" fill="none"/><path d="'+crest+'"/></svg>'
}
function paidSalute(){
 if(!activeSalute)return;
 const mark=$('salute').querySelector('sup');
 if(mark)mark.hidden=activeSalute.list.every(e=>receipts.has(e.killId))
}
function playSalute(){
 const bar=$('salute');bar.replaceChildren();saluteTimer=0;
 activeSalute=salutes.shift();
 if(!activeSalute)return;
 const {list,medal}=activeSalute,{count,burst,tier,title}=medal;
 const names=list.map(e=>'<bdi>'+esc(e.victim)+'</bdi>').join('  ·  ');
 const species=medal.boss&&Wilds.beasts.find(v=>v.name===list[0].victim);
 const duration=medal.boss?2650:salutes.length>1?1050:tier||burst>1?1950:1530;
 const points=list.reduce((sum,e)=>sum+shareOf(e),0);
 const streak=count>1?kpText('SERİ ×'+count,'STREAK ×'+count,'سلسلة '+count):'';
 const detail=[medal.combo,streak&&burst!==count?streak:'',list.some(e=>e.bounty)&&title!=='KINGSLAYER'?'♛':''].filter(Boolean).join(' · ');
 const personal=medal.personal&&list.length===1;
 const chain=detail?'<small dir="auto">'+detail+'</small>':'';
 const label=medal.boss?'<div class="edict">'+title+'</div><strong>'+names+'</strong>':personal?'<div class="blow">'+title+(detail?' · '+detail:'')+'</div><strong>'+names+'</strong>':
  '<strong dir="auto">'+title+'</strong><div class="fallen">'+names+chain+'</div>';
 // One plaque per displayed group. The hourglass is removed exclusively by
 // the durable account receipt, independently of the entrance animation.
 const reward='<div class="spoils" dir="ltr"><div class="bounty" aria-label="+'+points+' KP">'+
  '<i aria-hidden="true">✦</i><em>+'+points+'</em><div>KILL POINTS</div>'+
  '<i aria-hidden="true">✦</i><sup>⧖</sup></div></div>';
 const enamel=species?';--metal:'+species.light+';--fire:'+species.trim:'';
 bar.innerHTML='<div class="glory tier'+tier+(medal.boss?' warden':personal?' single':'')+'" style="--life:'+duration+'ms'+enamel+'">'+
  (medal.boss?wardenSeal(species):victorySigil)+label+reward+'</div>';
 paidSalute();
 if(!document.hidden){
  const base=[392,440,494,523,587,659][tier];
  tone(base,.39,.055,'triangle',base*1.5);
  tone(base*2,.58,.027,'sine',base*2);
  if(tier||burst>1)tone(base*3,.73,.019,'sine',base*3)
 }
 saluteTimer=setTimeout(playSalute,duration)
}
function shareOf(e){
 return e.from===uid?(e.hunt||3):e.assists.some(a=>a.id===uid)?1:0
}
function reportLine(e,all){
 const t=kpText,share=shareOf(e),own=e.from===uid;
 const role=e.assists.some(a=>a.id===uid&&a.party)?t('Parti asisti','Party assist','مساعدة الفريق'):own?t('Son vuruş','Final hit','الضربة الأخيرة'):t('Asist','Assist','مساعدة');
 const pending=share&&!receipts.has(e.killId);
 const reward=share?'<strong>'+role+' <bdi dir="ltr">+'+share+' KP</bdi>'+(pending?' ⧖':'')+'</strong>':'';
 const killer=e.lava?'🔥':own?t('Sen','You','أنت'):esc(e.killer);
 const line='<div class="versus"><bdi>'+killer+'</bdi> ⚔ <bdi>'+esc(e.victim)+'</bdi></div>';
 const helpers=e.assists,extra=helpers.length-1;
 const assists=helpers.length?'<small>'+t('Asist','Assist','مساعدة')+' · '+
  helpers.slice(0,all?helpers.length:1).map(a=>'<bdi>'+esc(a.name)+'</bdi>').join(', ')+(!all&&extra?' +'+extra:'')+'</small>':'';
 if(!all)return '<article>'+(reward||line)+(reward?'<small>'+line+'</small>':assists)+'</article>';
 return '<article><time dir="ltr">'+e.clock+'</time>'+line+assists+reward+
  (pending?'<small>'+t('Kaydediliyor','Saving','جارٍ الحفظ')+'</small>':'')+'</article>'
}
function drawHistory(){
 const t=kpText;
 const d=$('chronicle'),list=d.querySelector('div'),scroll=list.scrollTop;
 let earned=0,pending=0;
 for(const e of reports){if(receipts.has(e.killId))earned+=shareOf(e);else pending+=shareOf(e)}
 d.querySelector('section').innerHTML=t('Bu oda','This room','هذه الغرفة')+' · <bdi dir="ltr">+'+cost(earned)+'</bdi>'+
 (pending?' · ⧖ <bdi dir="ltr">+'+cost(pending)+'</bdi>':'')+
 '<br>'+[me.kills+' '+t('son vuruş',me.kills===1?'kill':'kills','قتل'),(me.assists||0)+' '+t('asist',me.assists===1?'assist':'assists','مساعدة'),me.deaths+' '+t('ölüm',me.deaths===1?'death':'deaths','وفاة')].join(' · ');
 list.innerHTML=reports.length?reports.map(e=>reportLine(e,true)).join(''):'<small>'+t('Henüz bir olay yok','No events yet','لا أحداث بعد')+'</small>';
 const history=typeof wallet==='undefined'?[]:wallet.recent||[];
 if(history.length){
  const title=t('Son 30 kazanç','Last 30 awards','آخر 30 مكافأة');
  const sum=history.reduce((a,r)=>a+r.amount,0);
  const header=d.querySelector('section');
  const local=header.innerHTML;
  header.innerHTML='<button type="button" aria-pressed="'+!accountHistory+'">'+t('Bu oda','This room','هذه الغرفة')+'</button><button type="button" aria-pressed="'+accountHistory+'">'+title+'</button><br>'+
   (accountHistory?title+' · <bdi dir="ltr">+'+cost(sum)+'</bdi>':local);
  header.onclick=e=>{
   if(e.target.tagName!=='BUTTON')return;
   accountHistory=e.target!==header.firstElementChild;list.scrollTop=0;drawHistory()
  };
  const rows=history.map(r=>'<article><time dir="ltr">'+new Date(r.at).toLocaleTimeString(kaLocale)+'</time>'+
   '<bdi>'+esc(r.killer||'—')+'</bdi> ⚔ <bdi>'+esc(r.fallen||'—')+'</bdi><small>'+region(r.mode)+' · '+(r.match||1)+' · '+esc((r.room||'').slice(0,6))+'</small><strong>'+
   (r.source==='party'?t('Parti asisti','Party assist','مساعدة الفريق'):r.reason==='hunt'?t('Av','Hunt','صيد'):r.amount===3?t('Son vuruş','Final hit','الضربة الأخيرة'):t('Asist','Assist','مساعدة'))+' <bdi dir="ltr">+'+cost(r.amount)+'</bdi> ✓</strong></article>').join('');
  if(accountHistory)list.innerHTML=rows
 }
 list.scrollTop=scroll
}
const feedLines=new WeakMap();
function updateReports(){
 const now=performance.now(),limit=phone||innerWidth<=1024||w.mode!=='siege'?2:3;
 let html='';
 for(let i=0;i<limit&&i<reports.length;i++){
  const e=reports[i];
  if(now-e.at>=4000)continue;
  const paid=receipts.has(e.killId);
  let cached=feedLines.get(e);
  if(!cached||cached.paid!==paid||cached.uid!==uid){
   cached={paid,uid,line:reportLine(e,false)};feedLines.set(e,cached)
  }
  html+=cached.line
 }
 updateMarkup($('feed'),html)
}
