// Death messages are public. Only a matching durable private receipt removes the pending mark.
const reports=[],receipts=new Set(),knownDeaths=new Set(),salutes=[],streaks=[];
let saluteTimer,streakTimer,accountHistory=false;
function clearReports(){
 for(const id of ['salute','streakRibbon','feed'])if($(id))$(id).replaceChildren();
 if(!$('salute')){
  $('hud').insertAdjacentHTML('beforeend','<div id="salute" aria-live="polite"></div><div id="streakRibbon"></div>');
  $('nav').insertAdjacentHTML('beforeend','<button id="chronicleBtn">⚔ '+kpText('Geçmiş','History','السجل')+'</button>');
  document.body.insertAdjacentHTML('beforeend','<dialog id="chronicle"><button>×</button><h2>'+kpText('Savaş kaydı','Battle history','سجل القتال')+'</h2><section></section><div></div></dialog>');
  $('chronicleBtn').onclick=()=>{keys={};queue=[];if(phone)releasePad();notifyInput?.();accountHistory=inTown();drawHistory();$('chronicle').showModal()};
  $('chronicle').querySelector('button').onclick=()=>$('chronicle').close()
 }
 $('chronicle').close();knownDeaths.clear();receipts.clear();reports.length=salutes.length=streaks.length=0;
 clearTimeout(saluteTimer);clearTimeout(streakTimer);saluteTimer=streakTimer=0;
 lastMarkup.delete($('feed'))
}
function awardReceipts(rows){
 for(const {killId} of rows)receipts.add(killId);
 if(typeof wallet!=='undefined'&&Array.isArray(wallet.recent)){
  for(const e of wallet.recent)receipts.add(e.killId)
 }
 while(receipts.size>128)receipts.delete(receipts.values().next().value);
 if($('chronicle')?.open)drawHistory()
}
function reportDeath(e){
 if(knownDeaths.has(e.killId))return;
 knownDeaths.add(e.killId);
 if(knownDeaths.size>256)knownDeaths.delete(knownDeaths.values().next().value);
 reports.unshift({...e,at:performance.now(),clock:new Date().toLocaleTimeString(kaLocale,{hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit'})});if(reports.length>30)reports.pop();
 if(e.from===uid){
  const last=salutes.at(-1);
  if(last&&last.step===e.step&&last.list.length<3)last.list.push(e);
  else salutes.push({step:e.step,list:[e]});
  if(!saluteTimer)saluteTimer=setTimeout(playSalute,0);
  huntVictory(e.to)
 }
 if([3,5,7,10].includes(e.streak)||e.streak>10&&e.streak%5===0){
  streaks.push(e);if(!streakTimer)nextStreak()
 }
 if($('chronicle')?.open)drawHistory()
}
function playSalute(){
 const bar=$('salute');bar.replaceChildren();saluteTimer=0;
 if(!salutes.length)return;
 const {list}=salutes.shift(),names=list.map(e=>esc(e.victim)).join(', ');
 bar.innerHTML='<span>'+kpText('Öldürdün','Defeated','هزمت')+' · <bdi>'+names+'</bdi>　<b>+'+list.reduce((sum,e)=>sum+shareOf(e),0)+' KP</b>'+(list.every(e=>receipts.has(e.killId))?'':' ⧖')+'</span>';
 tone(430,.24,.075,'sine',860);saluteTimer=setTimeout(playSalute,780)
}
function nextStreak(){
 const bar=$('streakRibbon');bar.replaceChildren();streakTimer=0;
 if(!streaks.length)return;
 const e=streaks.shift(),name=e.streak===3?kpText('Alev','Flame','لهب'):e.streak===5?kpText('Kartal','Eagle','نسر'):e.streak===7?kpText('Fırtına','Storm','عاصفة'):kpText('Efsane','Legend','أسطورة');
 bar.textContent=e.killer+' · '+e.streak+'  /  '+name;
 streakTimer=setTimeout(nextStreak,2000)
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
