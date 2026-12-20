// Death messages are public. Only a matching durable private receipt removes the pending mark.
const reports=[],receipts=new Set(),knownDeaths=new Set(),salutes=[],streaks=[];
let saluteTimer,streakTimer;
function clearReports(){
 for(const id of ['salute','streakRibbon','feed'])if($(id))$(id).replaceChildren();
 if(!$('salute')){
  $('hud').insertAdjacentHTML('beforeend','<div id="salute" aria-live="polite"></div><div id="streakRibbon"></div>');
  $('nav').insertAdjacentHTML('beforeend','<button id="chronicleBtn">⚔ '+kpText('Geçmiş','History','السجل')+'</button>');
  document.body.insertAdjacentHTML('beforeend','<dialog id="chronicle"><button>×</button><h2>'+kpText('Savaş kaydı','Battle history','سجل القتال')+'</h2><section></section><div></div></dialog>');
  $('chronicleBtn').onclick=()=>{keys={};queue=[];if(phone)releasePad();drawHistory();$('chronicle').showModal()};
  $('chronicle').querySelector('button').onclick=()=>$('chronicle').close()
 }
 $('chronicle').close();knownDeaths.clear();receipts.clear();reports.length=salutes.length=streaks.length=0;
 clearTimeout(saluteTimer);clearTimeout(streakTimer);saluteTimer=streakTimer=0;
 lastMarkup.delete($('feed'))
}
function awardReceipts(rows){
 for(const {killId} of rows)receipts.add(killId);
 while(receipts.size>128)receipts.delete(receipts.values().next().value);
 if($('chronicle')?.open)drawHistory()
}
function reportDeath(e){
 if(knownDeaths.has(e.killId))return;
 knownDeaths.add(e.killId);
 if(knownDeaths.size>256)knownDeaths.delete(knownDeaths.values().next().value);
 reports.unshift({...e,at:performance.now()});if(reports.length>30)reports.pop();
 if(e.from===uid){
  const last=salutes.at(-1);
  if(last?.step===e.step&&last.list.length<3)last.list.push(e);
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
 bar.innerHTML='<span>'+kpText('Öldürdün','Defeated','هزمت')+' · <bdi>'+names+'</bdi>　<b>+'+3*list.length+' KP</b>'+(list.every(e=>receipts.has(e.killId))?'':' ⧖')+'</span>';
 tone(430,.24,.075,'sine',860);saluteTimer=setTimeout(playSalute,780)
}
function nextStreak(){
 const bar=$('streakRibbon');bar.replaceChildren();streakTimer=0;
 if(!streaks.length)return;
 const e=streaks.shift(),name=e.streak===3?kpText('Alev','Flame','لهب'):e.streak===5?kpText('Kartal','Eagle','نسر'):e.streak===7?kpText('Fırtına','Storm','عاصفة'):kpText('Efsane','Legend','أسطورة');
 bar.textContent=e.killer+' · '+e.streak+'  /  '+name;
 streakTimer=setTimeout(nextStreak,2000)
}
function reportLine(e,all){
 const own=e.from===uid,you=kpText('Sen','You','أنت'),assist=e.assists.find(a=>a.id===uid);
 const others=e.assists.filter(a=>a!==assist),names=assist?[assist,...others]:others;
 const pending=receipts.has(e.killId)?'':' ⧖';
 const main=e.lava?'🔥':own?you:esc(e.killer);
 const row='<bdi>'+main+'</bdi> ⚔ <bdi>'+esc(e.victim)+'</bdi>'+(own?' <strong>+3 KP'+pending+'</strong>':'');
 const sub=names.slice(0,all?names.length:2).map(a=>a===assist?'<strong>'+you+' +1 KP'+pending+'</strong>':'<bdi>'+esc(a.name)+'</bdi>').join(', ');
 return '<article>'+row+(sub?'<small>'+kpText('Asist','Assist','مساعدة')+'　'+sub+(!all&&names.length>2?' +'+(names.length-2):'')+'</small>':'')+'</article>'
}
function drawHistory(){
 const t=kpText;
 $('chronicle').querySelector('section').innerHTML='<b dir="ltr">'+cost(wallet.wallet)+'</b>　'+
 [me.kills+' '+t('son vuruş','kills','قتل'),(me.assists||0)+' '+t('asist','assists','مساعدة'),me.deaths+' '+t('ölüm','deaths','وفاة')].join(' · ');
 const pending=reports.some(e=>!receipts.has(e.killId)&&(e.from===uid||e.assists.some(a=>a.id===uid)));
 $('chronicle').querySelector('div').innerHTML=reports.length?reports.map(e=>reportLine(e,true)).join('')+(pending?'<small>⧖ '+kpText('Kaydediliyor','Saving','جارٍ الحفظ')+'</small>':''):'<small>'+kpText('Henüz bir olay yok','No events yet','لا أحداث بعد')+'</small>'
}
function updateReports(){
 const now=performance.now(),limit=phone?(innerHeight<355?1:innerHeight<415?2:3):5;
 updateMarkup($('feed'),reports.slice(0,limit).filter(e=>now-e.at<4000).map(e=>reportLine(e,false)).join(''))
}
